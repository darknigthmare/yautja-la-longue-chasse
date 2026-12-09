/** V242 · Existing six-pose V8 ecology art, assigned explicitly to regional hunts.
 * No recolouring, new animation or canonical creature is claimed by this binding.
 * A single region owns at most three decoded sheets; changing region releases it.
 */
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import type { HuntRoleV242 } from './systems/homeworldHuntsV242';

export interface HuntCreatureArtV242 {
  readonly sourceId: string; readonly src: string;
  readonly sheetWidth: 1536; readonly sheetHeight: 192;
  readonly frameWidth: 256; readonly frameHeight: 192;
  readonly pivotX: 128; readonly pivotY: 185;
  readonly provenance: 'existing-v8-original-art';
}
const art = (sourceId: string): HuntCreatureArtV242 => Object.freeze({ sourceId,
  src: '/game/sprites/v8/ecology/' + sourceId + '-sheet.png',
  sheetWidth: 1536, sheetHeight: 192, frameWidth: 256, frameHeight: 192, pivotX: 128, pivotY: 185,
  provenance: 'existing-v8-original-art' });
const family = (guard: string, boss: string, giant: string) => Object.freeze({
  guard: art(guard), boss: art(boss), giant: art(giant), 'world-boss': art(giant),
});
export const HUNT_CREATURE_ART_V242: Readonly<Record<HomeworldRegionIdV68, Readonly<Record<HuntRoleV242, HuntCreatureArtV242>>>> = Object.freeze({
  'cold-crown': family('nivalis-k/snow-prowler', 'nivalis-k/rime-claw', 'nivalis-k/glacier-ram'),
  'storm-chain': family('cinder-12/smoke-wyvern', 'cinder-12/smoke-wyvern', 'cinder-12/smoke-wyvern'),
  'leviathan-coast': family('pelagos-m/shellback', 'pelagos-m/armor-crab', 'pelagos-m/leviathan-spawn'),
  'forbidden-reserve': family('mycora-v/spore-hound', 'naraka-delta/iron-croc', 'cinder-12/river-ghost-brute'),
  'luminous-marshes': family('naraka-delta/mire-shell', 'naraka-delta/mud-crusher-crab', 'naraka-delta/delta-hydra-juvenile'),
  'pillar-jungle': family('oseris-iv/amber-jaw-stalker', 'oseris-iv/mist-pouncer', 'oseris-iv/walking-mangrove'),
  'glass-desert': family('serekh-9/burrow-snake', 'serekh-9/glass-scorpion', 'serekh-9/boneback-carrier'),
  'thermal-caves': family('cinder-12/ember-crawler', 'cinder-12/slag-beetle', 'cinder-12/volcanic-ashmaw'),
  'ash-marches': family('cinder-12/hell-hound-stalker', 'cinder-12/basalt-ram', 'cinder-12/volcanic-ashmaw'),
  'first-city-ruins': family('acheron-sigma/stone-crawler', 'acheron-sigma/glyph-serpent', 'acheron-sigma/ancient-guardian'),
});
export const huntCreatureArtV242 = (region: HomeworldRegionIdV68, role: HuntRoleV242): HuntCreatureArtV242 => HUNT_CREATURE_ART_V242[region][role];
export const huntAssetSourcesV242 = (region: HomeworldRegionIdV68): readonly string[] => Object.freeze([...new Set(Object.values(HUNT_CREATURE_ART_V242[region]).map(value => value.src))]);

export interface HuntAssetStateV242 {
  readonly region: HomeworldRegionIdV68 | null;
  readonly status: 'idle' | 'loading' | 'ready' | 'error';
  readonly loaded: number; readonly total: number; readonly failed: readonly string[];
}
type ImageRecord = { image: HTMLImageElement; ready: boolean; failed: boolean; timeout: ReturnType<typeof setTimeout> | null };
const images = new Map<string, ImageRecord>(), listeners = new Set<() => void>();
const empty = (): HuntAssetStateV242 => Object.freeze({ region: null, status: 'idle', loaded: 0, total: 0, failed: Object.freeze([]) });
let state = empty(), generation = 0;
const notify = () => { for (const listener of listeners) listener(); };
const detach = (record: ImageRecord) => {
  if (record.timeout !== null) clearTimeout(record.timeout);
  record.timeout = null; record.image.onload = null; record.image.onerror = null;
};
function publish() {
  if (!state.region) return;
  const entries = [...images.entries()], loaded = entries.filter(([, item]) => item.ready).length;
  const failed = entries.filter(([, item]) => item.failed).map(([source]) => source), total = entries.length;
  const status = failed.length ? 'error' : loaded === total ? 'ready' : 'loading';
  if (state.loaded === loaded && state.total === total && state.status === status && state.failed.join('|') === failed.join('|')) return;
  state = Object.freeze({ region: state.region, status, loaded, total, failed: Object.freeze(failed) }); notify();
}
export const huntAssetsStateV242 = (): HuntAssetStateV242 => state;
export function subscribeHuntAssetsV242(listener: () => void): () => void {
  listeners.add(listener); return () => { listeners.delete(listener); };
}
export function releaseHuntAssetsV242(): void {
  generation++;
  for (const item of images.values()) detach(item);
  images.clear();
  if (state.status !== 'idle') { state = empty(); notify(); }
}
/** Load/decode success requires the declared six-cell format, never a partial sheet. */
export function requestHuntAssetsV242(region: HomeworldRegionIdV68): HuntAssetStateV242 {
  if (state.region === region) return state;
  releaseHuntAssetsV242();
  const sources = huntAssetSourcesV242(region), token = generation;
  state = Object.freeze({ region, status: 'loading', loaded: 0, total: sources.length, failed: Object.freeze([]) });
  if (typeof Image === 'undefined') {
    state = Object.freeze({ region, status: 'error', loaded: 0, total: sources.length, failed: Object.freeze([...sources]) }); notify(); return state;
  }
  let starting = true;
  for (const source of sources) {
    const image = new Image(); image.decoding = 'async';
    const record: ImageRecord = { image, ready: false, failed: false, timeout: null };
    images.set(source, record);
    const finish = (ok: boolean) => {
      if (token !== generation || images.get(source) !== record || record.ready || record.failed) return;
      record.ready = ok && image.naturalWidth === 1536 && image.naturalHeight === 192;
      record.failed = !record.ready; detach(record); if (!starting) publish();
    };
    image.onload = () => {
      if (typeof image.decode === 'function') void image.decode().then(() => finish(true), () => finish(false));
      else finish(true);
    };
    image.onerror = () => finish(false);
    record.timeout = setTimeout(() => finish(false), 15000);
    image.src = source;
  }
  starting = false; publish(); notify(); return state;
}
export function retryHuntAssetsV242(): HuntAssetStateV242 {
  const region = state.region; if (!region) return state;
  releaseHuntAssetsV242(); return requestHuntAssetsV242(region);
}
/** Lookup never begins a load, avoiding an old scene adding images to the active pack. */
export function huntAssetImageV242(source: string): HTMLImageElement | null {
  const record = images.get(source); return record?.ready ? record.image : null;
}
