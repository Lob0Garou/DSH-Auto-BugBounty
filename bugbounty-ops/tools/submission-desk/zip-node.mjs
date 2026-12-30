// Bounded ZIP inventory/create/extract, in pure Node.
//
// The previous implementation shelled out to Python. That helper is unavailable here:
// `python` is not on PATH, and the file sandbox denies both piped stdio and
// `os.tmpdir()`, so every package build died with an opaque EPERM. Node's zlib is
// built in, so the archive work happens in-process and no external program is needed.
//
// Safety rules are unchanged from the Python version: no absolute or traversing
// paths, no duplicate or case-colliding names, no file/directory collisions, no
// symlinks, no encrypted entries, and hard caps on entry count and total bytes.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { sha256 } from './case.mjs';

const MAX_FILES = 5000;
const MAX_BYTES = 256 * 1024 * 1024;

const WIN_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\..*)?$/i;

function namesSafe(names) {
  const seen = new Set();
  for (const name of names) {
    const parts = String(name).split('/');
    for (const part of parts) {
      if (!name || name.includes('\\') || name.includes(':') || name.startsWith('/')) throw new Error('unsafe archive path');
      if (part === '' || part === '.' || part === '..' || part.trimEnd() !== part) throw new Error('unsafe archive path');
      if (WIN_RESERVED.test(part)) throw new Error('unsafe archive path');
      for (const ch of part) if (ch.codePointAt(0) < 32) throw new Error('unsafe archive path');
    }
    const normalized = name.toLowerCase();
    if (seen.has(normalized)) throw new Error('duplicate or case-colliding archive name');
    seen.add(normalized);
  }
  for (const name of seen) {
    const parts = name.split('/');
    for (let i = 1; i < parts.length; i++) {
      if (seen.has(parts.slice(0, i).join('/'))) throw new Error('archive file/directory collision');
    }
  }
}

// --- ZIP reading -----------------------------------------------------------

function readCentralDirectory(buffer) {
  // Locate End Of Central Directory: signature 0x06054b50, scanned from the tail
  // because the comment field has variable length.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0 && i >= buffer.length - 22 - 0xffff; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip archive');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  if (count === 0xffff || offset === 0xffffffff) throw new Error('zip64 is not supported');
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('corrupt central directory');
    const flags = buffer.readUInt16LE(offset + 8);
    const method = buffer.readUInt16LE(offset + 10);
    const crc = buffer.readUInt32LE(offset + 16);
    const csize = buffer.readUInt32LE(offset + 20);
    const usize = buffer.readUInt32LE(offset + 24);
    const nlen = buffer.readUInt16LE(offset + 28);
    const elen = buffer.readUInt16LE(offset + 30);
    const clen = buffer.readUInt16LE(offset + 32);
    const external = buffer.readUInt32LE(offset + 38);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nlen);
    entries.push({ name, flags, method, crc, csize, usize, external, localOffset });
    offset += 46 + nlen + elen + clen;
  }
  return entries;
}

function extractEntry(buffer, entry) {
  if (entry.flags & 1) throw new Error('encrypted entries require explicit external inspection');
  if (buffer.readUInt32LE(entry.localOffset) !== 0x04034b50) throw new Error('corrupt local header');
  const nlen = buffer.readUInt16LE(entry.localOffset + 26);
  const elen = buffer.readUInt16LE(entry.localOffset + 28);
  const start = entry.localOffset + 30 + nlen + elen;
  const raw = buffer.subarray(start, start + entry.csize);
  if (entry.method === 0) return Buffer.from(raw);
  if (entry.method === 8) return zlib.inflateRawSync(raw);
  throw new Error('unsupported compression method');
}

export function inspectArchive(archivePath, dest = null) {
  const buffer = fs.readFileSync(archivePath);
  const entries = readCentralDirectory(buffer);
  if (entries.length > MAX_FILES) throw new Error('archive exceeds local resource limits');
  if (entries.reduce((n, e) => n + e.usize, 0) > MAX_BYTES) throw new Error('archive exceeds local resource limits');

  const files = [];
  for (const entry of entries) {
    const isDir = entry.name.endsWith('/');
    const mode = (entry.external >>> 16) & 0xffff;
    const fmt = mode & 0o170000;
    if (fmt === 0o120000) throw new Error('unsupported archive entry type');
    if (mode && fmt !== 0 && fmt !== 0o100000 && fmt !== 0o040000) throw new Error('unsupported archive entry type');
    if (isDir) continue;

    const data = extractEntry(buffer, entry);
    if (data.length !== entry.usize) throw new Error('archive size mismatch');
    if (data.length > MAX_BYTES) throw new Error('archive exceeds local resource limits');
    files.push({ path: entry.name, size: data.length, digest: sha256(data) });
    if (dest) {
      const target = path.resolve(dest, ...entry.name.split('/'));
      const root = path.resolve(dest);
      if (target !== root && !target.startsWith(root + path.sep)) throw new Error('extraction escapes destination');
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, data, { flag: 'wx' });
    }
  }
  namesSafe(files.map(f => f.path));
  return files;
}

// --- ZIP writing -----------------------------------------------------------

function dosDateTime(date = new Date()) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() / 2) & 0x1f);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let b = 0; b < 8; b++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createArchive(archivePath, files) {
  namesSafe(files.map(f => f.path));
  if (files.length > MAX_FILES) throw new Error('archive exceeds local resource limits');
  let total = 0;
  for (const f of files) {
    const stat = fs.lstatSync(f.source);
    if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('source is not a regular file');
    total += stat.size;
  }
  if (total > MAX_BYTES) throw new Error('archive exceeds local resource limits');

  const { time, day } = dosDateTime();
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const f of files) {
    const data = fs.readFileSync(f.source);
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const stored = deflated.length < data.length;
    const payload = stored ? deflated : data;
    const method = stored ? 8 : 0;
    const crc = crc32(data);
    const nameBytes = Buffer.from(f.path, 'utf8');

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(payload.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(payload.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0o100644 << 16 >>> 0, 38);
    central.writeUInt32LE(offset, 42);

    locals.push(local, nameBytes, payload);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + payload.length;
  }

  const centralBuffer = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  fs.writeFileSync(archivePath, Buffer.concat([...locals, centralBuffer, eocd]), { flag: 'wx' });
  return inspectArchive(archivePath);
}
