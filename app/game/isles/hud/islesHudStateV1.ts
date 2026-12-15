/**
 * Frame-to-frame state of The Isles HUD (ISLES-HUD-AAA): contextual memory,
 * transition banner queue and undirected damage pulses. Pure: the component
 * keeps the returned value as React state and renders from it.
 */
import {islesHudBannerFromLineV1, islesHudMissionChangeBannerV1, islesHudNewLinesV1, type IslesHudBannerV1} from "./islesHudBannersV1";
import {createIslesHudContextMemoryV1, islesHudContextV1, type IslesHudContextV1, type IslesHudContextMemoryV1, type IslesHudVisibilityModeV1} from "./islesHudContextV1";
import {stepIslesHudNoticesV2, type IslesHudFeedSnapshotV1, type IslesHudNoticeV2} from "./islesHudFeedV1";
import {ISLES_HUD_BIOMASK_V2, ISLES_HUD_TIMING_V1} from "./islesHudTokensV1";

/** One published HUD frame, reduced to what the rules read. Ratios 0..1, null without the channel. */
export interface IslesHudFrameInputV1 {
  feed: IslesHudFeedSnapshotV1 | undefined;
  mode: IslesHudVisibilityModeV1;
  health: number | null; cloak: number | null; cloaked: boolean; stamina: number | null; heat: number | null;
  reloading: boolean; aiming: boolean; alert: number; objective: boolean;
  log: readonly string[]; mission: string | null;
  /** Lines spoken in the room (speaker, text), oldest first. */
  speech?: readonly {name: string; text: string}[];
  /** Short notice of the host (mask, field), turned into a notification when it changes. */
  notice?: string | null;
}

/** A queued banner: shown from `showAt` for the banner duration. */
export interface IslesHudQueuedBannerV1 extends IslesHudBannerV1 { id: number; showAt: number }

/** The HUD's carried state. */
export interface IslesHudStateV1 {
  primed: boolean; serial: number; at: number;
  memory: IslesHudContextMemoryV1 | null; context: IslesHudContextV1 | null;
  log: string[]; mission: string | null; health: number | null;
  banners: IslesHudQueuedBannerV1[];
  /** Health losses with no directed hit (lava, cold, an unknown source). */
  pulses: {id: number; at: number; amount: number}[];
  /** Speech already seen, and the caption on screen. */
  speech: string[];
  caption: {id: number; at: number; speaker: string; text: string} | null;
  /** Notifications of the Bio-mask layout (journal lines that are not banners, host notices), with a fade. */
  notices: IslesHudNoticeV2[];
  notice: string | null;
}

/** The state before the first frame. */
export const createIslesHudStateV1 = (): IslesHudStateV1 =>
  ({primed: false, serial: 0, at: 0, memory: null, context: null, log: [], mission: null, health: null, banners: [], pulses: [], speech: [], caption: null, notices: [], notice: null});

const MAX_BANNERS = 4;

/** Advances the HUD state by one published frame. */
export function advanceIslesHudStateV1(state: IslesHudStateV1, input: IslesHudFrameInputV1): IslesHudStateV1 {
  const feed = input.feed, at = feed?.at ?? state.at, t = ISLES_HUD_TIMING_V1;
  let serial = state.serial;
  const memory = state.memory && at >= state.at ? state.memory : createIslesHudContextMemoryV1(at);
  const context = islesHudContextV1({now: at, mode: input.mode, health: input.health, cloak: input.cloak, cloaked: input.cloaked,
    stamina: input.stamina, heat: input.heat, reloading: input.reloading, aiming: input.aiming,
    sinceIncoming: feed?.sinceIncoming ?? null, sinceOutgoing: feed?.sinceOutgoing ?? null,
    engaged: feed?.engaged ?? 0, searching: feed?.searching ?? 0, alert: input.alert, objective: input.objective}, memory);
  let banners = state.banners.filter(banner => at < banner.showAt + t.bannerSeconds);
  const fresh: IslesHudBannerV1[] = [], plain: string[] = [];
  if (state.primed) {
    const missionBanner = islesHudMissionChangeBannerV1(state.mission, input.mission);
    if (missionBanner) fresh.push(missionBanner);
    for (const line of islesHudNewLinesV1(state.log, input.log)) { const banner = islesHudBannerFromLineV1(line); if (banner) fresh.push(banner); else plain.push(line); }
    if (input.notice && input.notice !== state.notice) plain.push(input.notice);
  }
  for (const banner of fresh) {
    const last = banners[banners.length - 1];
    banners.push({...banner, id: ++serial, showAt: last ? Math.max(at, last.showAt + t.bannerSeconds) : at});
  }
  if (banners.length > MAX_BANNERS) banners = banners.slice(-MAX_BANNERS);
  let pulses = state.pulses.filter(pulse => at - pulse.at <= t.damageSeconds && at >= pulse.at);
  const directed = (feed?.incoming ?? []).some(hit => hit.age <= 0.35);
  if (state.primed && input.health !== null && state.health !== null && input.health < state.health - 1e-4 && !directed)
    pulses = [...pulses, {id: ++serial, at, amount: state.health - input.health}].slice(-4);
  const speech = (input.speech ?? []).map(line => line.name + "\u0000" + line.text);
  let caption = state.caption && at - state.caption.at <= t.captionSeconds && at >= state.caption.at ? state.caption : null;
  const spoken = state.primed ? islesHudNewLinesV1(state.speech, speech) : [];
  if (spoken.length) { const [speaker, text] = spoken[spoken.length - 1].split("\u0000"); caption = {id: ++serial, at, speaker, text}; }
  const fed = stepIslesHudNoticesV2(state.notices, plain, at, serial, ISLES_HUD_BIOMASK_V2);
  serial = fed.serial;
  return {primed: true, serial, at, memory: context.memory, context, log: [...input.log], mission: input.mission, health: input.health, banners, pulses, speech, caption,
    notices: fed.notices, notice: input.notice ?? null};
}

/** The banner on screen at `at`, if any, with its progress 0..1. */
export function islesHudActiveBannerV1(state: IslesHudStateV1, at: number): (IslesHudQueuedBannerV1 & {progress: number}) | null {
  const banner = state.banners.find(item => at >= item.showAt && at < item.showAt + ISLES_HUD_TIMING_V1.bannerSeconds);
  return banner ? {...banner, progress: (at - banner.showAt) / ISLES_HUD_TIMING_V1.bannerSeconds} : null;
}
