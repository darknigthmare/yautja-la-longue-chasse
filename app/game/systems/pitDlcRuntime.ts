import { PIT_DLC_CATALOGUE, getPitDlcPack, getPitDlcStagePack } from './pitDlcCatalogue';

export type PitDlcAvailability = { status: 'installed' | 'missing' | 'invalid'; reason?: string };
export interface PitDlcSnapshot {
  phase: 'loading' | 'ready' | 'error'; packs: Readonly<Record<string, PitDlcAvailability>>; revision: number;
}
export const PIT_DLC_INITIAL_SNAPSHOT: PitDlcSnapshot = { phase: 'loading', packs: {}, revision: 0 };
let snapshot = PIT_DLC_INITIAL_SNAPSHOT;
let pending: Promise<PitDlcSnapshot> | null = null;
const subscribers = new Set<() => void>();
const root = '/game/dlc/the-pit';
export const getPitDlcSnapshot = () => snapshot;
export function subscribePitDlc(listener: () => void): () => void {
  subscribers.add(listener); return () => { subscribers.delete(listener); };
}
function publish(next: PitDlcSnapshot) { snapshot = next; subscribers.forEach(listener => listener()); return next; }
export function isPitDlcPackAvailable(id: string): boolean {
  const pack = getPitDlcPack(id);
  return snapshot.phase === 'ready' && !!pack && snapshot.packs[pack.id]?.status === 'installed';
}
/** The current roster remains included. Only the added pack scenes require installation. */
export function isPitDlcArenaAvailable(id: string): boolean {
  const pack = getPitDlcStagePack(id);
  return !pack || isPitDlcPackAvailable(pack.id);
}
export function getPitDlcBlockReason(arenas: readonly string[]): string | null {
  const required = [...new Set(arenas.flatMap(id => getPitDlcStagePack(id)?.id ?? []))];
  if (!required.length) return null;
  if (snapshot.phase === 'loading') return 'Vérification des packs…';
  if (snapshot.phase === 'error') return 'Les packs sont indisponibles. Actualise leur détection.';
  const unavailable = required.filter(id => !isPitDlcPackAvailable(id));
  return unavailable.length ? `Pack absent ou incomplet : ${unavailable.map(id => getPitDlcPack(id)?.title ?? id).join(', ')}.` : null;
}
export function parsePitDlcStatus(value: unknown): Record<string, PitDlcAvailability> {
  const object = value as { schemaVersion?: unknown; gameId?: unknown; contentVersion?: unknown; packs?: unknown } | null;
  if (!object || object.schemaVersion !== 1 || object.gameId !== 'yautja-the-pit'
      || object.contentVersion !== PIT_DLC_CATALOGUE.contentVersion || !Array.isArray(object.packs)) throw Error('Invalid pack status');
  const result: Record<string, PitDlcAvailability> = {};
  for (const pack of PIT_DLC_CATALOGUE.packs) {
    const entries = object.packs.filter(item => item && typeof item === 'object' && item.id === pack.id);
    const entry = entries.length === 1 ? entries[0] : null;
    result[pack.id] = entry && ['installed', 'missing', 'invalid'].includes(entry.status)
      ? { status: entry.status } : { status: 'missing' };
  }
  return result;
}
async function checkedFetch(fetcher: typeof fetch, url: string, method: 'GET' | 'HEAD' = 'GET'): Promise<Response> {
  return fetcher(url, { method, cache: 'no-store', signal: AbortSignal.timeout(15000) });
}
/** Recheck the real manifest and panorama without downloading every fighter bitmap. */
export function refreshPitDlc(fetcher: typeof fetch = fetch): Promise<PitDlcSnapshot> {
  if (pending) return pending;
  const revision = snapshot.revision + 1;
  publish({ ...snapshot, phase: 'loading', revision });
  pending = (async () => {
    try {
      const response = await checkedFetch(fetcher, `${root}/status.json`);
      if (!response.ok) throw Error('Status unavailable');
      const packs = parsePitDlcStatus(await response.json());
      await Promise.all(PIT_DLC_CATALOGUE.packs.map(async pack => {
        if (packs[pack.id].status !== 'installed') return;
        try {
          const manifestResponse = await checkedFetch(fetcher, `${root}/${pack.id}/manifest.json`);
          if (!manifestResponse.ok) { packs[pack.id] = { status: 'missing' }; return; }
          const bytes = await manifestResponse.arrayBuffer();
          if (bytes.byteLength > 2 * 1024 * 1024) throw Error('Manifest too large');
          const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2, '0')).join('');
          if (digest !== pack.manifestSha256) throw Error('Manifest changed');
          const panorama = await checkedFetch(fetcher, `${root}/${pack.id}/assets/stages/panorama.png`, 'HEAD');
          if (!panorama.ok) { packs[pack.id] = { status: 'missing' }; return; }
          const length = panorama.headers.get('content-length');
          if (length !== null && Number(length) !== pack.panoramaBytes) throw Error('Panorama changed');
        } catch { packs[pack.id] = { status: 'invalid', reason: 'Pack incomplet ou incompatible' }; }
      }));
      return publish({ phase: 'ready', packs, revision });
    } catch { return publish({ phase: 'error', packs: {}, revision }); }
    finally { pending = null; }
  })();
  return pending;
}
