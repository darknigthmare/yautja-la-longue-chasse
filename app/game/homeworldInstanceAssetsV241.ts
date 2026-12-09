/** V241 · A single decoded interior pack, independent of simulation and saves. */
import { eliteAssetSourcesV242 } from './systems/homeworldEliteZonesV242';
export const INSTANCE_ART_ROOT_V241 = '/game/homeworld/instances-v241/';
/** Existing continuous materials are reused; the new isolated slabs remain placed props. */
export const INSTANCE_GROUND_TEXTURES_V241 = Object.freeze({ cave: '/game/homeworld/traversal-v231/ground-basalt.webp', clan: '/game/homeworld/traversal-v231/ground-ruins.webp' });
export const INSTANCE_ASSET_IDS_V241 = Object.freeze({
  cave: Object.freeze(['cavern-floor', 'cavern-wall', 'cavern-corner', 'entrance-left', 'entrance-right', 'entrance-lintel',
    'stone-stair', 'stone-bridge', 'stalagmites', 'crystal-cluster', 'thermal-vent', 'ancient-door']),
  clan: Object.freeze(['basalt-plinth', 'rear-wall', 'gate-left', 'gate-right', 'gate-lintel', 'watchtower',
    'side-wall', 'roof-canopy', 'brazier', 'cistern', 'workbench', 'memory-stele']),
});
export type InstanceAssetStatusV241 = 'idle' | 'loading' | 'ready' | 'error';
export interface InstanceAssetStateV241 {
  readonly zoneId: string | null;
  readonly status: InstanceAssetStatusV241;
  readonly loaded: number;
  readonly total: number;
  readonly failed: readonly string[];
}
type ImageRecord = { image: HTMLImageElement; ready: boolean; failed: boolean; timeout: ReturnType<typeof setTimeout> | null };
type Kind = 'cave' | 'clan-hall' | 'capital' | 'elite-wilds';
const listeners = new Set<() => void>();
const activeImages = new Map<string, ImageRecord>();
const exteriorImages = new Map<string, ImageRecord>();
const empty = (): InstanceAssetStateV241 => Object.freeze({ zoneId: null, status: 'idle', loaded: 0, total: 0, failed: Object.freeze([]) });
let state = empty(), activeKind: Kind | null = null, generation = 0;
const releaseImage = (record: ImageRecord) => {
  if (record.timeout !== null) clearTimeout(record.timeout);
  record.timeout = null; record.image.onload = null; record.image.onerror = null;
};
function publish() {
  if (!state.zoneId) return;
  const records = [...activeImages.entries()];
  const failed = records.filter(([, record]) => record.failed).map(([src]) => src);
  const loaded = records.filter(([, record]) => record.ready).length;
  const total = records.length;
  const status: InstanceAssetStatusV241 = failed.length ? 'error' : loaded === total ? 'ready' : 'loading';
  if (state.loaded === loaded && state.total === total && state.status === status && state.failed.join('|') === failed.join('|')) return;
  state = Object.freeze({ zoneId: state.zoneId, status, loaded, total, failed: Object.freeze(failed) });
  for (const listener of listeners) listener();
}
function beginImage(src: string, records: Map<string, ImageRecord>, onChange?: () => void): ImageRecord | null {
  if (typeof Image === 'undefined') return null;
  const image = new Image(); image.decoding = 'async';
  const record: ImageRecord = { image, ready: false, failed: false, timeout: null };
  records.set(src, record);
  const stillOwned = () => records.get(src) === record;
  const finish = (ok: boolean) => {
    if (!stillOwned() || record.ready || record.failed) return;
    record.ready = ok && image.naturalWidth > 0 && image.naturalHeight > 0;
    record.failed = !record.ready; releaseImage(record); onChange?.();
  };
  image.onload = () => {
    if (typeof image.decode === 'function') void image.decode().then(() => finish(true), () => finish(false));
    else finish(true);
  };
  image.onerror = () => finish(false);
  // A stalled asset must leave the retry / return controls reachable.
  record.timeout = setTimeout(() => finish(false), 15000);
  image.src = src;
  return record;
}
/** Stable snapshot suitable for useSyncExternalStore; it never includes gameplay state. */
export const instanceAssetsStateV241 = (): InstanceAssetStateV241 => state;
export function subscribeInstanceAssetsV241(listener: () => void): () => void {
  listeners.add(listener); return () => { listeners.delete(listener); };
}
export function releaseInstanceAssetsV241(): void {
  generation++;
  for (const image of activeImages.values()) releaseImage(image);
  activeImages.clear(); activeKind = null;
  if (state.status !== 'idle') { state = empty(); for (const listener of listeners) listener(); }
}
/** Repeated calls for the same level are idempotent. Every other level owns a fresh bounded pack. */
export function requestInstanceAssetsV241(zoneId: string, kind: Kind): InstanceAssetStateV241 {
  if (state.zoneId === zoneId && activeKind === kind) return state;
  releaseInstanceAssetsV241();
  for (const image of exteriorImages.values()) releaseImage(image);
  exteriorImages.clear();
  activeKind = kind;
  const ids = kind === 'cave' ? INSTANCE_ASSET_IDS_V241.cave : INSTANCE_ASSET_IDS_V241.clan;
  const sources = kind === 'elite-wilds' ? [...eliteAssetSourcesV242(zoneId)]
    : [...ids.map(id => INSTANCE_ART_ROOT_V241 + id + '.webp'), kind === 'cave' ? INSTANCE_GROUND_TEXTURES_V241.cave : INSTANCE_GROUND_TEXTURES_V241.clan];
  state = Object.freeze({ zoneId, status: 'loading', loaded: 0, total: sources.length, failed: Object.freeze([]) });
  const token = generation;
  let starting = true;
  const onChange = () => { if (!starting && token === generation) publish(); };
  if (typeof Image === 'undefined') {
    state = Object.freeze({ zoneId, status: 'error', loaded: 0, total: sources.length, failed: Object.freeze(sources) });
  } else {
    // Publish only after the whole pack exists, including for synchronous cached test images.
    for (const src of sources) beginImage(src, activeImages, onChange);
    starting = false;
    publish();
  }
  for (const listener of listeners) listener();
  return state;
}
export function retryInstanceAssetsV241(): InstanceAssetStateV241 {
  const id = state.zoneId, kind = activeKind;
  if (!id || !kind) return state;
  releaseInstanceAssetsV241(); return requestInstanceAssetsV241(id, kind);
}
/** Interior lookup never starts a second zone's load. Exterior pieces are requested only when drawn. */
export function instanceAssetImageV241(src: string): HTMLImageElement | null {
  if (!activeImages.has(src) && !src.startsWith(INSTANCE_ART_ROOT_V241) && !Object.values(INSTANCE_GROUND_TEXTURES_V241).some(material => material === src)) return null;
  if (state.zoneId) { const image = activeImages.get(src); return image?.ready ? image.image : null; }
  let record = exteriorImages.get(src);
  if (!record) {
    if (exteriorImages.size >= 24) {
      const key = exteriorImages.keys().next().value;
      if (key) { releaseImage(exteriorImages.get(key)!); exteriorImages.delete(key); }
    }
    record = beginImage(src, exteriorImages) ?? undefined;
  }
  return record?.ready ? record.image : null;
}
