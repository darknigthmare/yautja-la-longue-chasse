import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = bytes => JSON.parse(bytes.toString('utf8'));

/** Recover only pack additions. The current fighter rigs and rules remain authoritative. */
export async function preparePitDlcPacks(repositoryRoot = root) {
  const catalogue = json(await readFile(join(repositoryRoot, 'app/game/systems/pitDlcCatalogue.generated.json')));
  const publicRoot = join(repositoryRoot, 'public/game/dlc/the-pit');
  await mkdir(publicRoot, { recursive: true });
  const result = { schemaVersion: 1, gameId: catalogue.gameId, contentVersion: catalogue.contentVersion, packs: [] };
  // This historical recovery utility must never remove later native pack manifests.
  for (const pack of catalogue.packs.filter(pack => pack.panorama && !pack.runtimeArenaId)) {
    const source = join(repositoryRoot, 'dlc/the-pit/packs', pack.id);
    const target = join(publicRoot, pack.id);
    let status = 'installed';
    try {
      const bytes = await readFile(join(source, 'manifest.json'));
      const manifest = json(bytes);
      if (hash(bytes) !== pack.manifestSha256 || manifest.id !== pack.id || manifest.fighterId !== pack.fighterId
          || manifest.contentVersion !== catalogue.contentVersion) throw Error('Manifest identity mismatch');
      // These are the new runtime additions. Old V43 movesets are source records only.
      for (const file of manifest.files.filter(entry => entry.path.startsWith('assets/data/') || entry.path === 'assets/stages/panorama.png')) {
        const path = file.path === 'assets/stages/panorama.png' ? join(target, file.path) : join(source, file.path);
        const asset = await readFile(path);
        if (asset.length !== file.size || hash(asset) !== file.sha256) throw Error('Changed pack resource: ' + file.path);
      }
      await mkdir(target, { recursive: true });
      await writeFile(join(target, 'manifest.json'), bytes);
    } catch (error) {
      status = error?.code === 'ENOENT' ? 'missing' : 'invalid';
      // A stale generated descriptor cannot make a removed source pack installed.
      await rm(join(target, 'manifest.json'), { force: true });
    }
    result.packs.push({ id: pack.id, status });
  }
  await writeFile(join(publicRoot, 'status.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await preparePitDlcPacks();
  console.log(`THE PIT: ${result.packs.filter(pack => pack.status === 'installed').length}/${result.packs.length} packs, existing combat recipes preserved.`);
}
