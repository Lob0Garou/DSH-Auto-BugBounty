import fs from 'node:fs';
import path from 'node:path';

// Repository entries take precedence. A broken authoritative file must not resurrect an old kit copy.
export function campaignFiles(campaignsDir, repositoryCampaignsDir = null) {
  const files = new Map();
  for (const dir of [campaignsDir, repositoryCampaignsDir].filter(Boolean)) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) files.set(name, path.join(dir, name));
  }
  return [...files.values()];
}

export function syncCampaign(source, kitCampaignsDir) {
  const bytes = fs.readFileSync(source);
  const campaign = JSON.parse(bytes);
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(campaign.program || '')) throw new Error('invalid campaign program');
  const destination = path.join(kitCampaignsDir, `${campaign.program}.json`);
  if (path.resolve(source) === path.resolve(destination)) return destination;
  fs.mkdirSync(kitCampaignsDir, { recursive: true });
  if (fs.existsSync(destination) && fs.readFileSync(destination).equals(bytes)) return destination;
  const tmp = `${destination}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, bytes);
  fs.renameSync(tmp, destination);
  return destination;
}
