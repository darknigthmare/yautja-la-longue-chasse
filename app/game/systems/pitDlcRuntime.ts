import { isPitWebPackStorageKey, readInstalledWebPackIds } from "./pitWebPackInstall";
import { PIT_DLC_CATALOGUE, PIT_OPTIONAL_DLC_PACKS, PIT_CAMPAIGN_STAGE_IDS, getPitDlcPack, getPitDlcStagePack, isPitBaseFighter, pitPackAssetRoot } from './pitDlcCatalogue';
import fighterAssets from './pitDlcFighterAssets.json';
import { PIT_VERSUS_FIGHTER_IDS, type PitVersusFighterId } from './pitRosterExpansion';
import { PIT_FIRST_EDITION_ARENA_IDS } from './pitFirstEdition';
import { getPitCharacterStageAssociation } from './pitCharacterStages';
import { PIT_EXTENSION_ARENA_IDS } from './pitArenaExtensions';

export type PitDlcAvailability = { status: 'installed' | 'missing' | 'invalid'; reason?: string; webOffered?: boolean; webSelected?: boolean };
export interface PitDlcSnapshot {
  phase: 'loading' | 'ready' | 'error'; packs: Readonly<Record<string, PitDlcAvailability>>; revision: number;
}
export const PIT_DLC_INITIAL_SNAPSHOT: PitDlcSnapshot = { phase: 'loading', packs: {}, revision: 0 };
let snapshot = PIT_DLC_INITIAL_SNAPSHOT;
let pending: Promise<PitDlcSnapshot> | null = null;
const subscribers = new Set<() => void>();
const root = '/game/dlc/the-pit';
export const PIT_BASE_VERSUS_FIGHTER_IDS = PIT_VERSUS_FIGHTER_IDS.filter(isPitBaseFighter);
export const PIT_ORDERED_VERSUS_FIGHTER_IDS = [...PIT_BASE_VERSUS_FIGHTER_IDS, ...PIT_VERSUS_FIGHTER_IDS.filter(id => !isPitBaseFighter(id))];
export function defaultPitOpponent(playerId: PitVersusFighterId): PitVersusFighterId {
  return PIT_BASE_VERSUS_FIGHTER_IDS.find(id => id !== playerId)!;
}
const packAssetPaths = new Map(Object.entries(fighterAssets).map(([id, paths]) => [id, new Set<string>(paths)]));
const baseArenaIds = new Set<string>([...PIT_FIRST_EDITION_ARENA_IDS, ...PIT_EXTENSION_ARENA_IDS]);
// The first eight arenas are included with the game. A later shared setting
// remains available while any one of its fighters' packs is installed.
const nativeOwners = new Map<string, string[]>();
for (const pack of PIT_DLC_CATALOGUE.packs) {
  const arena = pack.runtimeArenaId ?? getPitCharacterStageAssociation(pack.fighterId)?.stageId;
  if (!arena || !PIT_EXTENSION_ARENA_IDS.some(id => id === arena)) continue;
  const owners = nativeOwners.get(arena) ?? [];
  owners.push(pack.fighterId);
  nativeOwners.set(arena, owners);
}
function packInstalled(id: string): boolean {
  return snapshot.phase === 'ready' && snapshot.packs[id]?.status === 'installed';
}
export function isPitDlcPackAvailable(id: string): boolean {
  const pack = getPitDlcPack(id);
  return Boolean(pack && packInstalled(pack.id));
}
export const getPitDlcSnapshot = () => snapshot;
function onWebPackStorageChange(event: StorageEvent) {
  if (isPitWebPackStorageKey(event.key)) void refreshAfterWebPackChange();
}
export function subscribePitDlc(listener: () => void): () => void {
  if (!subscribers.size && typeof window !== 'undefined' && window.location.protocol !== 'yautja:') {
    window.addEventListener('storage', onWebPackStorageChange);
  }
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
    if (!subscribers.size && typeof window !== 'undefined') window.removeEventListener('storage', onWebPackStorageChange);
  };
}
export async function refreshAfterWebPackChange() {
  if (pending) await pending;
  return refreshPitDlc();
}
function publish(next: PitDlcSnapshot) { snapshot = next; subscribers.forEach(listener => listener()); return next; }
export function isPitDlcFighterAvailable(id: string): boolean {
  if (isPitBaseFighter(id)) return true;
  const pack = getPitDlcPack(id);
  return Boolean(pack && packInstalled(pack.id));
}
export function isPitDlcArenaAvailable(id: string): boolean {
  const pack = getPitDlcStagePack(id);
  if (pack) return isPitDlcFighterAvailable(pack.fighterId);
  if (!baseArenaIds.has(id)) return false;
  if (PIT_CAMPAIGN_STAGE_IDS.has(id)) return true;
  const owners = nativeOwners.get(id);
  return !owners || owners.some(isPitDlcFighterAvailable);
}
export function pitEntriesNeedDlcScan(fighters: readonly string[], arenas: readonly string[]): boolean {
  return fighters.some(id => Boolean(getPitDlcPack(id))) || arenas.some(id => {
    const pack = getPitDlcStagePack(id);
    if (pack) return true;
    if (PIT_CAMPAIGN_STAGE_IDS.has(id)) return false;
    return nativeOwners.has(id);
  });
}
export function getPitDlcBlockReason(fighters: readonly string[], arenas: readonly string[]): string | null {
  const requiresPack = pitEntriesNeedDlcScan(fighters, arenas);
  if (requiresPack && snapshot.phase === 'loading') return 'Vérification des contenus installés…';
  if (requiresPack && snapshot.phase === 'error') return 'Les contenus installés n’ont pas pu être vérifiés. Actualise les packs.';
  const unavailable = new Set<string>();
  for (const fighter of fighters) if (!isPitDlcFighterAvailable(fighter)) unavailable.add(getPitDlcPack(fighter)?.title ?? fighter);
  for (const arena of arenas) if (!isPitDlcArenaAvailable(arena)) unavailable.add(getPitDlcStagePack(arena)?.title ?? arena);
  return unavailable.size ? `Contenu indisponible : ${[...unavailable].join(', ')}. Installe ou répare les packs concernés, puis actualise.` : null;
}
export function resolvePitDlcAssetUrl(fighterId: string, sourcePath: string): string {
  // Only redirect the original V43 drawings. Later atlas pages, costumes and
  // illustrated portraits continue to use the current production registry.
  const pack = getPitDlcPack(fighterId);
  if (!pack || !isPitDlcFighterAvailable(fighterId) || !packAssetPaths.get(fighterId)?.has(sourcePath)) return sourcePath;
  return `${pitPackAssetRoot(pack)}${sourcePath}`;
}
export function parsePitDlcStatus(value: unknown): Record<string, PitDlcAvailability> {
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) || value.schemaVersion !== 1
    || ('gameId' in value && value.gameId !== PIT_DLC_CATALOGUE.gameId)
    || ('contentVersion' in value && value.contentVersion !== PIT_DLC_CATALOGUE.contentVersion)
    || !('packs' in value) || !Array.isArray(value.packs)) throw new Error('Invalid status');
  const result: Record<string, PitDlcAvailability> = {};
  for (const pack of PIT_OPTIONAL_DLC_PACKS) {
    const matches = value.packs.filter(item => item && typeof item === 'object' && item.id === pack.id);
    const entry = matches.length === 1 ? matches[0] : null;
    result[pack.id] = entry && ['installed', 'missing', 'invalid'].includes(entry.status)
      ? { status: entry.status, reason: typeof entry.reason === 'string' ? entry.reason.slice(0, 240) : undefined }
      : { status: 'missing' };
  }
  return result;
}
async function checkedFetch(fetcher: typeof fetch, url: string, method: 'GET' | 'HEAD' = 'GET'): Promise<Response> {
  // On the PC, checking all installed files on a slow drive can take longer than a network request.
  const signal = typeof location !== 'undefined' && location.protocol === 'yautja:' ? undefined : AbortSignal.timeout(15000);
  return fetcher(url, { method, cache: 'no-store', signal, headers: { Accept: 'application/json' } });
}
async function verifyWebManifest(pack: typeof PIT_DLC_CATALOGUE.packs[number], fetcher: typeof fetch): Promise<PitDlcAvailability> {
  try {
    const response = await checkedFetch(fetcher, `${root}/${pack.id}/manifest.json`);
    if (response.status === 404 || response.status === 410) return { status: 'missing' };
    if (!response.ok) throw new Error('Manifest unavailable');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 2 * 1024 * 1024) throw new Error('Manifest too large');
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    if (hash !== pack.manifestSha256) throw new Error('Manifest changed');
    const manifest = JSON.parse(new TextDecoder().decode(bytes));
    if (manifest.id !== pack.id || manifest.fighterId !== pack.fighterId || manifest.contentVersion !== PIT_DLC_CATALOGUE.contentVersion) throw new Error('Identity mismatch');
    if (pack.panorama) {
      // The verified manifest is authoritative; the native catalogue stays byte-exact.
      const panorama = Array.isArray(manifest.files)
        ? manifest.files.find((file: { path?: string }) => file.path === 'assets/stages/panorama.png') : undefined;
      if (!panorama || !Number.isSafeInteger(panorama.size) || panorama.size <= 0) throw new Error('Panorama missing from manifest');
      const image = await checkedFetch(fetcher, `${root}/${pack.id}/assets/stages/panorama.png`, 'HEAD');
      if (image.status === 404 || image.status === 410) return { status: 'missing' };
      if (!image.ok) throw new Error('Panorama unavailable');
      const contentLength = image.headers.get('content-length');
      if (contentLength !== null && Number(contentLength) !== panorama.size) throw new Error('Panorama size mismatch');
    }
    return { status: 'installed' };
  } catch {
    return { status: 'invalid', reason: 'Pack incomplet ou incompatible' };
  }
}
/** Native scanner verifies the complete folder. Web builds publish its same scan,
 * then each manifest is fetched again so a removed folder cannot stay installed in cache. */
export function refreshPitDlc(fetcher: typeof fetch = fetch): Promise<PitDlcSnapshot> {
  if (pending) return pending;
  const revision = snapshot.revision + 1;
  publish({ ...snapshot, phase: 'loading', revision });
  pending = (async () => {
    try {
      const response = await checkedFetch(fetcher, `${root}/status.json`);
      if (!response.ok) throw new Error('Status unavailable');
      const packs = parsePitDlcStatus(await response.json());
      if (typeof location === 'undefined' || location.protocol !== 'yautja:') {
        if (typeof window !== 'undefined') {
          const selected = readInstalledWebPackIds();
          for (const { id } of PIT_OPTIONAL_DLC_PACKS) {
            const hosted = packs[id];
            const webOffered = hosted.status === 'installed';
            const webSelected = selected.has(id);
            packs[id] = { ...hosted, webOffered, webSelected, status: webSelected ? hosted.status : 'missing' };
          }
        }
        const installed = PIT_OPTIONAL_DLC_PACKS.filter(pack => packs[pack.id].status === 'installed');
        // Grant each transfer its timeout once it receives a worker. Starting
        // all timeouts together can expire queued manifests on a slow connection.
        let index = 0;
        async function verifyNext() {
          while (index < installed.length) {
            const pack = installed[index++];
            packs[pack.id] = { ...packs[pack.id], ...await verifyWebManifest(pack, fetcher) };
          }
        }
        await Promise.all(Array.from({ length: Math.min(8, installed.length) }, verifyNext));
      }
      return publish({ phase: 'ready', packs, revision });
    } catch {
      return publish({ phase: 'error', packs: {}, revision });
    } finally { pending = null; }
  })();
  return pending;
}
