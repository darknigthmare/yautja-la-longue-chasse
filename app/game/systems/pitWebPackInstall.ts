import { getPitDlcPack, isPitBaseFighter, PIT_OPTIONAL_DLC_PACKS, type PitDlcPack } from './pitDlcCatalogue';

const prefix = 'yautja.the-pit.web-pack.v1/';
const manifestLimit = 4 * 1024 * 1024;
const fileLimit = 128 * 1024 * 1024;

export function isPitWebPackStorageKey(key: string | null): boolean {
  return key === null || key.startsWith(prefix);
}

function webStorage(): Storage {
  try {
    if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) return window.localStorage;
  } catch {
    // Handles browsers that deny access even to the localStorage getter.
  }
  throw new Error('Le stockage de ce navigateur est indisponible.');
}

export function readInstalledWebPackIds(): ReadonlySet<string> {
  const installed = new Set<string>();
  try {
    const storage = webStorage();
    for (const pack of PIT_OPTIONAL_DLC_PACKS) {
      if (storage.getItem(prefix + pack.id) === pack.manifestSha256) installed.add(pack.id);
    }
  } catch {
    return new Set();
  }
  return installed;
}

function trustedPack(input: PitDlcPack): PitDlcPack {
  const pack = getPitDlcPack(input.id);
  if (!pack || pack.id !== input.id || isPitBaseFighter(pack.fighterId)) {
    throw new Error('Ce contenu ne correspond pas à un pack optionnel de THE PIT.');
  }
  return pack;
}

// Serialize the short compare/write step across tabs without holding a lock during a download.
function changeReceipt(key: string, action: () => void): Promise<void> {
  const locks = window.navigator?.locks;
  return locks ? locks.request(key, action) : Promise.resolve().then(action);
}

async function readAsset(url: string, limit: number, fetcher: typeof fetch): Promise<ArrayBuffer> {
  const response = await fetcher(url, { credentials: 'same-origin', cache: 'no-cache' });
  if (!response.ok || !response.body) throw new Error('Impossible de télécharger ' + url.split('/').pop() + '.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error('La taille du fichier ne correspond pas au pack.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}

async function verifyHash(bytes: ArrayBuffer, expected: string): Promise<void> {
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  if (actual !== expected) throw new Error('L’empreinte SHA-256 du téléchargement diffère de la version du jeu.');
}

interface PackFile { path: string; size: number; sha256: string }

function manifestFiles(bytes: ArrayBuffer, pack: PitDlcPack): PackFile[] {
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  if (manifest.schemaVersion !== 1 || manifest.gameId !== 'yautja-the-pit' ||
      manifest.contentVersion !== 'pit-dlc-v1' || manifest.id !== pack.id || manifest.fighterId !== pack.fighterId ||
      JSON.stringify(manifest.stageIds) !== JSON.stringify(pack.stageIds) || !Array.isArray(manifest.files) ||
      !manifest.files.length || manifest.files.length > 4096) throw new Error('Manifeste de pack incompatible.');
  const seen = new Set<string>();
  for (const file of manifest.files) {
    if (!file || typeof file.path !== 'string' || !file.path.startsWith('assets/') ||
        file.path.split('/').some((part: string) => !part || part.startsWith('.') || /[\\%:#?\u0000-\u001f]/.test(part)) ||
        seen.has(file.path) || !Number.isSafeInteger(file.size) || file.size <= 0 || file.size > fileLimit ||
        typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256)) {
      throw new Error('Ressource invalide dans le manifeste du pack.');
    }
    seen.add(file.path);
  }
  return manifest.files;
}

export async function installPitWebPack(input: PitDlcPack, fetcher: typeof fetch = fetch): Promise<void> {
  const storage = webStorage();
  const pack = trustedPack(input);
  const key = prefix + pack.id;
  const before = storage.getItem(key);
  if (!globalThis.crypto?.subtle) throw new Error('La vérification du pack nécessite HTTPS ou localhost.');
  const folder = '/game/dlc/the-pit/' + pack.id + '/';
  const manifest = await readAsset(folder + 'manifest.json', manifestLimit, fetcher);
  await verifyHash(manifest, pack.manifestSha256);
  for (const file of manifestFiles(manifest, pack)) {
    const bytes = await readAsset(folder + file.path.split('/').map(encodeURIComponent).join('/'), file.size, fetcher);
    if (bytes.byteLength !== file.size) throw new Error('La taille du fichier ne correspond pas au pack.');
    await verifyHash(bytes, file.sha256);
  }
  await changeReceipt(key, () => {
    const current = storage.getItem(key);
    if (current === pack.manifestSha256) return;
    if (current !== before) throw new Error('L’installation a été annulée dans cet onglet ou un autre onglet.');
    storage.setItem(key, pack.manifestSha256);
  });
}

export async function removePitWebPack(input: PitDlcPack): Promise<void> {
  const storage = webStorage();
  const key = prefix + trustedPack(input).id;
  // A fresh tombstone also cancels an in-flight first installation in another tab.
  await changeReceipt(key, () => storage.setItem(key, 'removed/' + crypto.getRandomValues(new Uint32Array(4)).join('-')));
}
