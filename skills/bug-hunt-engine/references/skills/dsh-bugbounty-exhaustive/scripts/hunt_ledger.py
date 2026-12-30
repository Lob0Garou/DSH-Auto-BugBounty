"""Offline coverage ledger. This program never connects to a target or executes tests."""
import argparse
import hashlib
import itertools
import json
import re
import sqlite3
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit

BASE = Path(__file__).resolve().parents[1]
FINAL = {'confirmed', 'not_reproduced', 'documented', 'not_applicable'}

# Every command emits UTF-8 JSON. Without this, Windows consoles and any parent
# process capturing the pipe decode with the ANSI code page and either mangle the
# accented corpus text or fail outright (`UnicodeDecodeError` on `cards`).
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding='utf-8')
    except (AttributeError, ValueError):
        pass


def dump(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def required(obj, *keys):
    for key in keys:
        if not isinstance(obj.get(key), str) or not obj[key].strip():
            raise ValueError(f'Nonempty string required: {key}')


def manifest():
    return json.loads((BASE/'references/corpus-manifest.json').read_text(encoding='utf-8'))


def catalog():
    raw = (BASE/'references/catalog.json').read_bytes()
    info = manifest()
    if sha(raw) != info['catalog_sha256']:
        raise ValueError('Catalog hash mismatch')
    cards = json.loads(raw)
    expected = [method for corpus in info['corpora'] for method in corpus['ids']]
    if ([c['id'] for c in cards] != expected or len(set(expected)) != len(expected)
            or len(cards) != info['cards']):
        raise ValueError('Expected every ID from every declared corpus exactly once')
    declared = {corpus['id']: set(corpus['ids']) for corpus in info['corpora']}
    if any(c['id'] not in declared.get(c.get('corpus'), set()) for c in cards):
        raise ValueError('Catalog corpus membership mismatch')
    return cards


def normalize_id(value):
    if re.fullmatch(r'[mM]\d{4}', value):
        return value.upper()
    if re.fullmatch(r'\d{1,4}', value):
        return f'{int(value):03d}'
    raise ValueError('Use an original numeric ID or an explicit M0001-style method ID')


def extend_campaign(source_path, output_path):
    """Copy a compatible old ledger and append obligations; never write the source."""
    source = Path(source_path).resolve(strict=True)
    output = Path(output_path).resolve()
    if not source.is_file() or output == source or output.parent != source.parent:
        raise ValueError('Extension requires a different output filename in the same evidence directory')
    if output.exists() or output.is_symlink():
        raise ValueError('Extension output already exists; refusing to overwrite it')
    cards, info = catalog(), manifest()
    previous = info['extension_from']
    old = sqlite3.connect(source.as_uri()+'?mode=ro', uri=True)
    old.row_factory = sqlite3.Row
    new = None
    try:
        old_hash = old.execute("SELECT value FROM meta WHERE key='catalog_hash'").fetchone()[0]
        if old_hash != previous['campaign_catalog_hash']:
            raise ValueError('Unknown or already-current source catalog; explicit extension refused')
        if old.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise ValueError('Source database integrity check failed')
        old_ids = set(previous['ids'])
        surfaces = list(old.execute('SELECT id FROM surfaces'))
        for surface in surfaces:
            baseline = list(old.execute("SELECT id,methods FROM tasks WHERE surface=? AND layer='baseline'", (surface['id'],)))
            actual = [json.loads(row['methods']) for row in baseline]
            if len(actual) != len(old_ids) or any(len(ids) != 1 for ids in actual):
                raise ValueError('Incomplete legacy baseline; repair or review it before extension')
            if {ids[0] for ids in actual} != old_ids:
                raise ValueError('Legacy baseline IDs differ from the compatible catalog')
            if any(row['id'] != surface['id']+':'+json.loads(row['methods'])[0] for row in baseline):
                raise ValueError('Legacy task identities are inconsistent')
        for row in old.execute('SELECT methods FROM tasks'):
            if not set(json.loads(row['methods'])).issubset(old_ids):
                raise ValueError('Unexpected method IDs in legacy task history')
        with output.open('xb'):
            pass
        new = sqlite3.connect(output)
        old.backup(new)
        new.execute('PRAGMA foreign_keys = ON')
        added = 0
        with new:
            for surface in surfaces:
                for card in cards:
                    if card['id'] in old_ids:
                        continue
                    new.execute('INSERT INTO tasks(id,surface,layer,methods,state) VALUES(?,?,?,?,?)',
                                (surface['id']+':'+card['id'], surface['id'], 'baseline', dump([card['id']]), 'pending'))
                    added += 1
            new.execute('UPDATE surfaces SET review=NULL')
            new.execute("UPDATE meta SET value=? WHERE key='catalog_hash'", (sha(dump(cards).encode()),))
            new.execute('INSERT INTO events(at,action,payload) VALUES(?,?,?)',
                        (datetime.now(timezone.utc).isoformat(), 'catalog-extension',
                         dump(dict(from_catalog_hash=old_hash, to_catalog_hash=sha(dump(cards).encode()),
                                   source_database=source.name, added_obligations=added,
                                   surface_reviews_invalidated=len(surfaces)))))
        if new.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise ValueError('Extended database integrity check failed; do not use the output')
        return dict(output=str(output), source_opened_read_only=True, added_obligations=added,
                    surfaces=len(surfaces), baseline_per_surface=len(cards))
    finally:
        if new is not None:
            new.close()
        old.close()


def origin(url):
    parsed = urlsplit(url)
    if parsed.scheme not in {'http', 'https'} or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError('Expected HTTP(S) URL without credentials')
    host = parsed.hostname.lower()
    if ':' in host:
        host = f'[{host}]'
    port = parsed.port or (443 if parsed.scheme == 'https' else 80)
    return f'{parsed.scheme}://{host}:{port}'


class Campaign:
    def __init__(self, path):
        self.path = Path(path).resolve()
        if not self.path.is_file():
            raise ValueError('Campaign does not exist; initialize it first')
        self.conn = sqlite3.connect(self.path)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute('PRAGMA foreign_keys = ON')
        self.config = json.loads(self.conn.execute("SELECT value FROM meta WHERE key='config'").fetchone()[0])
        if self.conn.execute("SELECT value FROM meta WHERE key='catalog_hash'").fetchone()[0] != sha(dump(catalog()).encode()):
            self.conn.close()
            raise ValueError('Campaign catalog differs; use extend-catalog --db OLD --out NEW in the same directory, or the original bundle')

    @classmethod
    def create(cls, path, config):
        required(config, 'campaign_id', 'authorization_ref')
        if not isinstance(config.get('allowed_origins'), list) or not config['allowed_origins']:
            raise ValueError('Explicit allowed_origins required; wildcard discovery is not authorization')
        for value in config['allowed_origins']:
            parsed = urlsplit(value)
            origin(value)
            if parsed.path not in {'', '/'} or parsed.query or parsed.fragment or '*' in value:
                raise ValueError('allowed_origins must be exact origins, without paths or wildcards')
        limits = config.get('limits', {})
        for key in ['max_surfaces', 'max_mixed_tasks', 'max_chain_length']:
            if type(limits.get(key)) is not int or limits[key] < 1:
                raise ValueError(f'Positive integer required: limits.{key}')
        if limits['max_chain_length'] < 2:
            raise ValueError('Mixed methods require max_chain_length >= 2')
        cards = catalog()
        path = Path(path).resolve()
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('xb'):
            pass
        conn = sqlite3.connect(path)
        try:
            with conn:
                conn.executescript('''
                    CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);
                    CREATE TABLE surfaces(id TEXT PRIMARY KEY, url TEXT NOT NULL,
                        context TEXT NOT NULL, parent TEXT REFERENCES surfaces(id),
                        reason TEXT NOT NULL, review TEXT);
                    CREATE TABLE tasks(seq INTEGER PRIMARY KEY AUTOINCREMENT,
                        id TEXT UNIQUE NOT NULL, surface TEXT NOT NULL REFERENCES surfaces(id),
                        layer TEXT NOT NULL, methods TEXT NOT NULL, state TEXT NOT NULL,
                        kind TEXT, reason TEXT, oracle TEXT, prerequisites TEXT,
                        evidence TEXT NOT NULL DEFAULT '[]', details TEXT NOT NULL DEFAULT '{}');
                    CREATE TABLE events(seq INTEGER PRIMARY KEY AUTOINCREMENT,
                        at TEXT NOT NULL, action TEXT NOT NULL, payload TEXT NOT NULL);
                    CREATE INDEX tasks_by_surface_layer ON tasks(surface, layer);
                ''')
                for key, value in [('config', dump(config)), ('catalog_hash', sha(dump(cards).encode())),
                                   ('schema', '1')]:
                    conn.execute('INSERT INTO meta VALUES (?, ?)', (key, value))
        finally:
            conn.close()
        return cls(path)

    def close(self):
        self.conn.close()

    def event(self, action, payload):
        self.conn.execute('INSERT INTO events(at, action, payload) VALUES (?, ?, ?)',
                          (datetime.now(timezone.utc).isoformat(), action, dump(payload)))

    def surface_row(self, surface):
        row = self.conn.execute('SELECT * FROM surfaces WHERE id=?', (surface,)).fetchone()
        if row is None:
            raise ValueError(f'Unknown surface: {surface}')
        return row

    def task_row(self, task):
        row = self.conn.execute('SELECT * FROM tasks WHERE id=?', (task,)).fetchone()
        if row is None:
            raise ValueError(f'Unknown task: {task}')
        return row

    def artifacts(self, paths):
        if not isinstance(paths, list) or not paths:
            raise ValueError('At least one local redacted evidence artifact required')
        result = []
        for item in paths:
            if not isinstance(item, str):
                raise ValueError('Evidence paths must be strings')
            path = (self.path.parent/item).resolve()
            if not path.is_relative_to(self.path.parent) or not path.is_file():
                raise ValueError('Evidence must be a file inside the campaign directory')
            result.append(dict(path=path.relative_to(self.path.parent).as_posix(), sha256=sha(path.read_bytes())))
        return result

    def evidence_valid(self, refs):
        try:
            return bool(refs) and self.artifacts([r['path'] for r in refs]) == refs
        except (ValueError, OSError, KeyError):
            return False

    def add_surface(self, spec):
        required(spec, 'url', 'reason')
        url = spec['url']
        parsed = urlsplit(url)
        if origin(url) not in {origin(x) for x in self.config['allowed_origins']}:
            raise ValueError('Surface origin is not explicitly allowed')
        if parsed.fragment:
            raise ValueError('Use a canonical URL without fragments; put relevant context in context')
        path = parsed.path or '/'
        for _ in range(4):
            decoded = unquote(path)
            if decoded == path:
                break
            path = decoded
        if '\\' in path or any(part in {'.', '..'} for part in path.split('/')):
            raise ValueError('Normalize ambiguous paths and review scope before recording')
        if any(path.startswith(p) for p in self.config.get('excluded_path_prefixes', [])):
            raise ValueError('Surface is under an excluded path prefix')
        context = spec.get('context')
        if not isinstance(context, dict) or not context:
            raise ValueError('Nonempty context object required; use labels, never session secrets')
        identity = dump(dict(url=url, context=context))
        sid = 's-'+sha(identity.encode())[:20]
        if self.conn.execute('SELECT 1 FROM surfaces WHERE id=?', (sid,)).fetchone():
            return sid
        if self.conn.execute('SELECT count(*) FROM surfaces').fetchone()[0] >= self.config['limits']['max_surfaces']:
            with self.conn:
                self.event('deferred-surface', spec)
            raise ValueError('Surface cap reached; candidate preserved as deferred, campaign incomplete')
        parent = spec.get('parent')
        if parent:
            self.surface_row(parent)
        with self.conn:
            self.conn.execute('INSERT INTO surfaces VALUES (?, ?, ?, ?, ?, NULL)',
                              (sid, url, dump(context), parent, spec['reason']))
            for card in catalog():
                self.conn.execute('INSERT INTO tasks(id,surface,layer,methods,state) VALUES(?,?,?,?,?)',
                                  (sid+':'+card['id'], sid, 'baseline', dump([card['id']]), 'pending'))
            if parent:
                self.conn.execute('UPDATE surfaces SET review=NULL WHERE id=?', (parent,))
            self.event('surface', dict(id=sid, **spec))
        return sid

    def tasks(self, surface=None, layer=None):
        query, args = 'SELECT * FROM tasks WHERE 1=1', []
        for key, val in [('surface', surface), ('layer', layer)]:
            if val is not None:
                query += f' AND {key}=?'
                args.append(val)
        rows = []
        for row in self.conn.execute(query+' ORDER BY seq', args):
            obj = dict(row)
            for key in ['methods', 'evidence', 'details']:
                obj[key] = json.loads(obj[key])
            rows.append(obj)
        return rows

    def assess(self, spec):
        required(spec, 'task_id', 'state', 'kind', 'reason')
        row = self.task_row(spec['task_id'])
        state, kind = spec['state'], spec['kind']
        if state not in {'ready', 'not_applicable', 'blocked'} or kind not in {'test', 'procedure'}:
            raise ValueError('Assessment state/kind is invalid')
        if row['layer'] == 'mixed' and kind != 'test':
            raise ValueError('Mixed candidates cannot be relabeled as procedures')
        if state == 'ready':
            required(spec, 'oracle', 'prerequisites')
            if row['layer'] == 'mixed':
                required(spec, 'hypothesis', 'compatibility')
        evidence = self.artifacts(spec.get('evidence', [])) if state == 'not_applicable' else []
        with self.conn:
            self.conn.execute('''UPDATE tasks SET state=?,kind=?,reason=?,oracle=?,prerequisites=?,
                evidence=?,details=? WHERE id=?''', (state, kind, spec['reason'], spec.get('oracle'),
                spec.get('prerequisites'), dump(evidence), dump(spec), row['id']))
            self.conn.execute('UPDATE surfaces SET review=NULL WHERE id=?', (row['surface'],))
            self.event('assessment', dict(**spec, artifact_hashes=evidence))

    def record(self, spec):
        required(spec, 'task_id', 'state', 'reason', 'observed')
        row = self.task_row(spec['task_id'])
        if row['state'] != 'ready':
            raise ValueError('Assess as ready with an oracle before recording a result')
        state = spec['state']
        if state not in {'confirmed', 'not_reproduced', 'inconclusive', 'documented'}:
            raise ValueError('Invalid result state')
        if state == 'documented' and row['kind'] != 'procedure':
            raise ValueError('Technical tests cannot be completed as documented')
        if row['kind'] == 'procedure' and state in {'confirmed', 'not_reproduced'}:
            raise ValueError('Procedures are documented, not vulnerability tests')
        refs = self.artifacts(spec.get('evidence', []))
        if state in {'confirmed', 'not_reproduced'}:
            controls = spec.get('controls', {})
            paths = set(spec['evidence'])
            if not controls.get('baseline') in paths or not controls.get('negative') in paths:
                raise ValueError('Baseline and negative controls must refer to supplied artifacts')
            if row['layer'] == 'mixed':
                methods = json.loads(row['methods'])
                if spec.get('methods') != methods:
                    raise ValueError('Mixed result must state the exact ordered methods')
                if any(controls.get(f'component_{i+1}') not in paths for i in range(len(methods))):
                    raise ValueError('Mixed results require individual component controls')
        if state == 'confirmed' and spec.get('reproduced') is not True:
            raise ValueError('Confirmation requires an independently reproduced observation')
        with self.conn:
            self.conn.execute('UPDATE tasks SET state=?,reason=?,evidence=?,details=? WHERE id=?',
                              (state, spec['reason'], dump(refs), dump(spec), row['id']))
            self.conn.execute('UPDATE surfaces SET review=NULL WHERE id=?', (row['surface'],))
            self.event('result', dict(**spec, artifact_hashes=refs))

    def add_mix(self, spec):
        required(spec, 'surface_id', 'hypothesis', 'preconditions', 'oracle')
        sid = spec['surface_id']
        self.surface_row(sid)
        methods = spec.get('methods', [])
        if not isinstance(methods, list) or len(methods) < 2 or not all(isinstance(m, str) for m in methods):
            raise ValueError('A chain requires at least two string method IDs')
        if len(set(methods)) < 2:
            raise ValueError('A mixed task needs at least two distinct methods')
        for method in methods:
            row = self.task_row(sid+':'+method)
            if row['kind'] != 'test' or row['state'] in {'pending', 'not_applicable', 'blocked'}:
                raise ValueError('Assess every component as an applicable technical test first')
        if len(methods) > self.config['limits']['max_chain_length']:
            with self.conn:
                self.event('deferred-mix', spec)
            raise ValueError('Chain length cap reached; candidate preserved as deferred')
        try:
            with self.conn:
                return self._insert_mix(sid, methods, spec)
        except ValueError:
            with self.conn:
                self.event('deferred-mix', spec)
            raise

    def _insert_mix(self, sid, methods, details, check_cap=True):
        tid = sid+':mix-'+sha(dump(methods).encode())[:20]
        if self.conn.execute('SELECT 1 FROM tasks WHERE id=?', (tid,)).fetchone():
            return tid
        if check_cap and self.conn.execute("SELECT count(*) FROM tasks WHERE layer='mixed'").fetchone()[0] >= self.config['limits']['max_mixed_tasks']:
            raise ValueError('Mixed task cap reached; unmaterialized candidates remain incomplete')
        self.conn.execute('''INSERT INTO tasks(id,surface,layer,methods,state,kind,details)
            VALUES(?,?,?,?,'pending','test',?)''', (tid, sid, 'mixed', dump(methods), dump(details)))
        self.conn.execute('UPDATE surfaces SET review=NULL WHERE id=?', (sid,))
        self.event('mixed-candidate', dict(task_id=tid, methods=methods, details=details))
        return tid

    def applicable_methods(self, sid):
        return [t['methods'][0] for t in self.tasks(sid, 'baseline')
                if t['kind'] == 'test' and t['state'] not in {'pending', 'not_applicable', 'blocked'}]

    def generate_pairs(self, sid):
        self.surface_row(sid)
        created = 0
        existing = {tuple(t['methods']) for t in self.tasks(sid, 'mixed')}
        count = self.conn.execute("SELECT count(*) FROM tasks WHERE layer='mixed'").fetchone()[0]
        remaining = self.config['limits']['max_mixed_tasks']-count
        capped = False
        with self.conn:
            for pair in itertools.permutations(self.applicable_methods(sid), 2):
                if pair in existing:
                    continue
                if remaining <= 0:
                    capped = True
                    break
                self._insert_mix(sid, list(pair), {'candidate_only': True,
                    'requirement': 'Assess causal compatibility, prerequisites and oracle before execution'}, check_cap=False)
                remaining -= 1
                created += 1
            self.event('pair-expansion', dict(surface_id=sid, created=created, capped=capped))
        return dict(created=created, capped=capped)

    def review(self, spec):
        required(spec, 'surface_id', 'reason')
        sid = spec['surface_id']
        self.surface_row(sid)
        required(spec, 'branch_review', 'higher_order_review')
        refs = self.artifacts(spec.get('evidence', []))
        with self.conn:
            self.conn.execute('UPDATE surfaces SET review=? WHERE id=?',
                              (dump(dict(**spec, artifact_hashes=refs)), sid))
            self.event('surface-review', spec)

    def resolve_deferred(self, spec):
        required(spec, 'reason')
        seq = spec.get('event_seq')
        row = self.conn.execute("SELECT * FROM events WHERE seq=? AND action IN ('deferred-surface','deferred-mix')", (seq,)).fetchone()
        if row is None:
            raise ValueError('Unknown deferred candidate event')
        candidate = json.loads(row['payload'])
        refs = self.artifacts(spec.get('evidence', []))
        if row['action'] == 'deferred-surface':
            sid = 's-'+sha(dump(dict(url=candidate['url'], context=candidate['context'])).encode())[:20]
            materialized = self.conn.execute('SELECT 1 FROM surfaces WHERE id=?', (sid,)).fetchone()
        else:
            tid = candidate['surface_id']+':mix-'+sha(dump(candidate['methods']).encode())[:20]
            materialized = self.conn.execute('SELECT 1 FROM tasks WHERE id=?', (tid,)).fetchone()
        if not materialized:
            if spec.get('disposition') != 'not_applicable':
                raise ValueError('Add the candidate first, or justify not_applicable with evidence')
        with self.conn:
            self.event('deferred-resolved', dict(**spec, artifact_hashes=refs))

    def status(self):
        tasks = self.tasks()
        cards = catalog()
        corpus_of = {card['id']: card['corpus'] for card in cards}
        expected_ids = set(corpus_of)
        states = Counter(t['state'] for t in tasks)
        validity_cache = {}

        def valid(refs):
            key = dump(refs)
            if key not in validity_cache:
                validity_cache[key] = self.evidence_valid(refs)
            return validity_cache[key]

        invalid = sum(t['state'] in FINAL and not valid(t['evidence']) for t in tasks)
        unreviewed, missing_pairs, invalid_mix, invalid_baseline = 0, 0, 0, 0
        surfaces = list(self.conn.execute('SELECT * FROM surfaces'))
        pair_expected = pair_materialized = cross_expected = cross_materialized = 0
        for surface in surfaces:
            expected = expected_ids
            baseline = [t for t in tasks if t['surface'] == surface['id'] and t['layer'] == 'baseline']
            actual = {t['methods'][0] for t in baseline if len(t['methods']) == 1}
            invalid_baseline += len(expected.symmetric_difference(actual)) + len(baseline)-len(actual)
            review = json.loads(surface['review']) if surface['review'] else None
            if not review or not valid(review['artifact_hashes']):
                unreviewed += 1
            applicable = set(self.applicable_methods(surface['id']))
            mixes = [t for t in tasks if t['surface'] == surface['id'] and t['layer'] == 'mixed']
            pairs = {tuple(t['methods']) for t in mixes if len(t['methods']) == 2
                     and set(t['methods']).issubset(applicable)}
            missing_pairs += len(applicable)*(len(applicable)-1)-len(pairs)
            pair_expected += len(applicable)*(len(applicable)-1)
            pair_materialized += len(pairs)
            corpus_sizes = Counter(corpus_of[method] for method in applicable)
            cross_expected += len(applicable)*(len(applicable)-1)-sum(n*(n-1) for n in corpus_sizes.values())
            cross_materialized += sum(corpus_of[a] != corpus_of[b] for a, b in pairs)
            invalid_mix += sum(not set(t['methods']).issubset(applicable) for t in mixes
                               if t['state'] in {'confirmed', 'not_reproduced'})
        events = list(self.conn.execute('SELECT * FROM events ORDER BY seq'))
        deferred = {e['seq'] for e in events if e['action'] in {'deferred-surface', 'deferred-mix'}}
        resolved = set()
        for event in events:
            if event['action'] == 'deferred-resolved':
                item = json.loads(event['payload'])
                if valid(item['artifact_hashes']):
                    resolved.add(item['event_seq'])
        outstanding = sorted(deferred-resolved)
        pending = sum(count for state, count in states.items() if state not in FINAL)
        complete = bool(surfaces) and not any([pending, invalid, invalid_mix, invalid_baseline,
                                             unreviewed, missing_pairs, outstanding])
        coverage = {}
        for corpus in manifest()['corpora']:
            baseline = [t for t in tasks if t['layer'] == 'baseline' and len(t['methods']) == 1
                        and corpus_of.get(t['methods'][0]) == corpus['id']]
            coverage[corpus['id']] = dict(expected=corpus['count']*len(surfaces), total=len(baseline),
                states=dict(Counter(t['state'] for t in baseline)),
                completed_technical_tests=sum(t['kind'] == 'test' and t['state'] in {'confirmed','not_reproduced'} for t in baseline),
                documented_procedures=sum(t['state'] == 'documented' for t in baseline),
                excluded=sum(t['state'] == 'not_applicable' for t in baseline))
        return dict(complete=complete, total=len(tasks), surfaces=len(surfaces), states=dict(states),
                    incomplete_tasks=pending, invalid_evidence=invalid, invalid_mixed_dependencies=invalid_mix,
                    invalid_baseline_obligations=invalid_baseline,
                    unreviewed_surfaces=unreviewed, unmaterialized_ordered_pairs=missing_pairs,
                    deferred_candidate_events=outstanding,
                    corpus_coverage=coverage,
                    ordered_pair_coverage=dict(expected=pair_expected, materialized=pair_materialized,
                        expected_cross_corpus=cross_expected, materialized_cross_corpus=cross_materialized),
                    meaning='Local ledger closure only; evidence semantics and live execution require agent review')


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    cards = sub.add_parser('cards')
    cards.add_argument('--id')
    cards.add_argument('--offset', type=int, default=0)
    cards.add_argument('--limit', type=int, default=25)
    cards.add_argument('--full', action='store_true')
    cards.add_argument('--corpus', choices=[c['id'] for c in manifest()['corpora']])
    extension = sub.add_parser('extend-catalog')
    extension.add_argument('--db', required=True)
    extension.add_argument('--out', required=True)
    init = sub.add_parser('init')
    init.add_argument('--db', required=True)
    init.add_argument('--config', required=True)
    for cmd in ['surface', 'assess', 'record', 'mix', 'review', 'resolve-deferred']:
        p = sub.add_parser(cmd)
        p.add_argument('--db', required=True)
        p.add_argument('--file', required=True)
    for cmd in ['status', 'next', 'pairs', 'export', 'events', 'limits']:
        p = sub.add_parser(cmd)
        p.add_argument('--db', required=True)
        if cmd == 'limits':
            p.add_argument('--file', required=True)
        if cmd == 'pairs':
            p.add_argument('--surface', required=True)
        if cmd in {'next', 'export'}:
            p.add_argument('--surface')
            p.add_argument('--layer', choices=['baseline', 'mixed'])
            p.add_argument('--corpus', choices=[c['id'] for c in manifest()['corpora']])
        if cmd == 'next':
            p.add_argument('--limit', type=int, default=25)
    args = parser.parse_args()
    if args.command == 'cards':
        values = catalog()
        if args.corpus:
            values = [c for c in values if c['corpus'] == args.corpus]
        if args.id:
            values = [c for c in values if c['id'] == normalize_id(args.id)]
            if not values:
                raise ValueError('Unknown card')
        else:
            values = values[args.offset:args.offset+args.limit]
        if not args.full:
            values = [{k:c[k] for k in ['id', 'corpus', 'title', 'category', 'source_file', 'source_start_line']} for c in values]
        print(dump(values))
        return
    if args.command == 'extend-catalog':
        print(dump(extend_campaign(args.db, args.out)))
        return
    campaign = Campaign.create(args.db, read_json(args.config)) if args.command == 'init' else Campaign(args.db)
    try:
        cmd = args.command
        if cmd in {'surface', 'assess', 'record', 'mix', 'review', 'resolve-deferred'}:
            method = {'surface':'add_surface', 'mix':'add_mix', 'resolve-deferred':'resolve_deferred'}.get(cmd, cmd)
            with campaign.conn:
                result = getattr(campaign, method)(read_json(args.file))
        elif cmd == 'pairs':
            result = campaign.generate_pairs(args.surface)
        elif cmd == 'events':
            result = [dict(row) for row in campaign.conn.execute('SELECT * FROM events ORDER BY seq')]
        elif cmd in {'next', 'export'}:
            result = campaign.tasks(args.surface, args.layer)
            if args.corpus:
                wanted = {c['id'] for c in catalog() if c['corpus'] == args.corpus}
                result = [t for t in result if any(method in wanted for method in t['methods'])]
            if cmd == 'next':
                result = [t for t in result if t['state'] in {'pending', 'ready'}][:args.limit]
        elif cmd == 'limits':
            spec = read_json(args.file)
            required(spec, 'reason')
            for key, value in spec.get('limits', {}).items():
                if key not in campaign.config['limits'] or type(value) is not int or value < campaign.config['limits'][key]:
                    raise ValueError('Only explicit increases to existing limits are accepted')
                campaign.config['limits'][key] = value
            with campaign.conn:
                campaign.conn.execute("UPDATE meta SET value=? WHERE key='config'", (dump(campaign.config),))
                campaign.event('limits', spec)
            result = campaign.config['limits']
        else:
            result = campaign.status()
        print(dump(result if result is not None else {'saved':True}))
        if cmd == 'status' and not result['complete']:
            sys.exit(2)
    finally:
        campaign.close()


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, sqlite3.Error, KeyError, TypeError) as error:
        print(dump({'error':str(error)}), file=sys.stderr)
        sys.exit(1)
