import { PIT_DLC_CATALOGUE, getPitDlcPack, getPitDlcStagePack } from './pitDlcCatalogue';
import fighterAssets from './pitDlcFighterAssets.json';
import { isPitVersusFighterId } from './pitRosterExpansion';
import { PIT_FIRST_EDITION_ARENA_IDS } from './pitFirstEdition';
import { getPitCharacterStageAssociation } from './pitCharacterStages';
import { PIT_EXTENSION_ARENA_IDS } from './pitArenaExtensions';

export type PitDlcAvailability = { status: 'installed' | 'missing' | 'invalid'; reason?: string };
export interface PitDlcSnapshot {
  phase: 'loading' | 'ready' | 'error'; packs: Readonly<Record<string, PitDlcAvailability>>; revision: number;
}
export const PIT_DLC_INITIAL_SNAPSHOT: PitDlcSnapshot = { phase: 'loading', packs: {}, revision: 0 };
let snapshot = PIT_DLC_INITIAL_SNAPSHOT;
let pending: Promise<PitDlcSnapshot> | null = null;
const subscribers = new Set<() => void>();
const root = '/game/dlc/the-pit';
const packAssetPaths = new Map(Object.entries(fighterAssets).map(([id, paths]) => [id, new Set<string>(paths)]));
const baseArenaIds = new Set<string>([...PIT_FIRST_EDITION_ARENA_IDS, ...PIT_EXTENSION_ARENA_IDS]);
// The first eight arenas are included with the game. A later shared setting
// remains available while any one of its fighters' packs is installed.
const nativeOwners = new Map<string, string[]>();
for (const pack of PIT_DLC_CATALOGUE.packs) {
  const arena = pack.runtimeArenaId ?? getPitCharacterStageAssociation(pack.fighterId)?.stageId;
  if (!arena || !PIT_EXTENSION_ARENA_IDS.some(id => id === arena)) continue;
  const owners = nativeOwners.get(arena) ?? [];
  owners.push(pack.id);
  nativeOwners.set(arena, owners);
}
function packInstalled(id: string): boolean {
  return snapshot.phase === 'ready' && snapshot.packs[id]?.status === 'installed';
}
export const getPitDlcSnapshot = () => snapshot;
export function subscribePitDlc(listener: () => void): () => void {
  subscribers.add(listener); return () => { subscribers.delete(listener); };
}
function publish(next: PitDlcSnapshot) { snapshot = next; subscribers.forEach(listener => listener()); return next; }
export function isPitDlcFighterAvailable(id: string): boolean {
  const pack = getPitDlcPack(id);
  return pack ? packInstalled(pack.id) : isPitVersusFighterId(id);
}
export function isPitDlcArenaAvailable(id: string): boolean {
  const pack = getPitDlcStagePack(id);
  if (pack) return packInstalled(pack.id);
  if (!baseArenaIds.has(id)) return false;
  const owners = nativeOwners.get(id);
  return !owners || owners.some(packInstalled);
}
export function getPitDlcBlockReason(fighters: readonly string[], arenas: readonly string[]): string | null {
  const requiresPack = fighters.some(id => getPitDlcPack(id)) || arenas.some(id => getPitDlcStagePack(id) || nativeOwners.has(id));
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
  return `${root}/${pack.id}/assets${sourcePath}`;
}
function parseStatus(value: unknown): Record<string, PitDlcAvailability> {
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) || value.schemaVersion !== 1
    || !('packs' in value) || !Array.isArray(value.packs)) throw new Error('Invalid status');
  const result: Record<string, PitDlcAvailability> = {};
  for (const pack of PIT_DLC_CATALOGUE.packs) {
    const matches = value.packs.filter(item => item && typeof item === 'object' && item.id === pack.id);
    const entry = matches.length === 1 ? matches[0] : null;
    result[pack.id] = entry && ['installed', 'missing', 'invalid'].includes(entry.status)
      ? { status: entry.status, reason: typeof entry.reason === 'string' ? entry.reason.slice(0, 240) : undefined }
      : { status: 'missing' };
  }
  return result;
}
async function checkedFetch(fetcher: typeof fetch, url: string): Promise<Response> {
  // On the PC, checking all installed files on a slow drive can take longer than a network request.
  const signal = typeof location !== 'undefined' && location.protocol === 'yautja:' ? undefined : AbortSignal.timeout(15000);
  return fetcher(url, { cache: 'no-store', signal, headers: { Accept: 'application/json' } });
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
      const packs = parseStatus(await response.json());
      if (typeof location === 'undefined' || location.protocol !== 'yautja:') {
        const installed = PIT_DLC_CATALOGUE.packs.filter(pack => packs[pack.id].status === 'installed');
        // Grant each transfer its timeout once it receives a worker. Starting
        // 201 timeouts together can expire queued manifests on a slow connection.
        let index = 0;
        async function verifyNext() {
          while (index < installed.length) {
            const pack = installed[index++];
            packs[pack.id] = await verifyWebManifest(pack, fetcher);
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
