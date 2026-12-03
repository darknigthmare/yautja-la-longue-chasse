import { readFile, mkdir, rename, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPitDlcService, readPitDistribution, verifyPitCampaignAssets } from '../desktop/pit-dlc.mjs';
import { gitObjectIdV1, readNativeAssetOriginV1 } from './native-asset-origin-v1.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));

async function writeChanged(file, bytes) {
  try {
    if ((await readFile(file)).equals(bytes)) return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const temporary = file + '.' + randomUUID() + '.tmp';
  await writeFile(temporary, bytes);
  await rename(temporary, file);
}

// A source-light checkout keeps JSON local and serves rasters from a pinned Git
// tree. Rescanning its filesystem would incorrectly lock every external bitmap.
async function retainedPackStatus(gameRoot, campaignAssets, catalogue, origin) {
  const entries = new Map(origin.entries.map(entry => [entry.path, entry.blob]));
  async function readRetained(name) {
    const bytes = await readFile(path.join(gameRoot, name));
    if (gitObjectIdV1('blob', bytes) !== entries.get(name)) {
      throw new Error('The PIT · fichier différent de la version source : ' + name);
    }
    return bytes;
  }
  async function verifyManifest(pack, directory) {
    const manifest = await readRetained(directory + '/' + pack.id + '/manifest.json');
    if (createHash('sha256').update(manifest).digest('hex') !== pack.manifestSha256 ||
        JSON.parse(manifest).files.some(file => !entries.has(directory + '/' + pack.id + '/' + file.path))) {
      throw new Error('The PIT · ressources du personnage absentes de la version source : ' + pack.id);
    }
  }
  for (const asset of campaignAssets) {
    if (!entries.has(asset.path)) throw new Error('The PIT · ressource de campagne absente de la version source : ' + asset.path);
  }
  const catalogueBytes = Buffer.from(JSON.stringify(catalogue, null, 2) + '\n');
  if (!(await readRetained('dlc/the-pit/catalogue.json')).equals(catalogueBytes)) {
    throw new Error('The PIT · le catalogue publié diffère du catalogue du jeu.');
  }
  const status = JSON.parse(await readRetained('dlc/the-pit/status.json'));
  const states = new Map(status.packs?.map(entry => [entry.id, entry.status]));
  if (status.schemaVersion !== 1 || states.size !== catalogue.packs.length || states.size !== status.packs.length) {
    throw new Error('The PIT · état des packs incomplet.');
  }
  for (const pack of catalogue.packs) {
    const state = states.get(pack.id);
    if (state === 'missing' || state === 'invalid') continue;
    if (state !== 'installed') throw new Error('The PIT · état absent : ' + pack.id);
    await verifyManifest(pack, 'dlc/the-pit');
  }
  return status.packs;
}

// Both web build pipelines ship a snapshot of the same scan that Electron
// performs live. A partial installation is a supported configuration.
export async function preparePitDlcWeb(root = project) {
  const gameRoot = path.join(root, 'public/game');
  const directory = path.join(gameRoot, 'dlc/the-pit');
  const { campaignAssets, optional } = await readPitDistribution(root);
  const origin = readNativeAssetOriginV1(root);
  if (origin) return retainedPackStatus(gameRoot, campaignAssets, optional, origin);
  await verifyPitCampaignAssets(gameRoot, campaignAssets);
  await mkdir(directory, { recursive: true });
  const { schemaVersion, packs, error } = await createPitDlcService({
    dlcRoot: directory,
    catalogue: optional,
  }).scan();
  if (error) throw new Error(error);
  await writeChanged(path.join(directory, 'catalogue.json'), Buffer.from(JSON.stringify(optional, null, 2) + '\n'));
  const status = Buffer.from(JSON.stringify({ schemaVersion, packs }, null, 2) + '\n');
  await writeChanged(path.join(directory, 'status.json'), status);
  return packs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const packs = await preparePitDlcWeb();
  if (packs) console.log('The PIT · ' + packs.filter(pack => pack.status === 'installed').length + ' / ' + packs.length + ' packs installés.');
}
