import manifest from '../data/reserveOriginalFaunaActionsV7.json';
import type { ReserveLivingPoseFrameV5 } from './reserveHuntArtPresentationV5';

export type ReserveFaunaAttackPhaseV7 = 'windup' | 'strike' | 'recovery';
export interface ReserveFaunaActionInputV7 {
  pose: string; reducedMotion?: boolean;
  attackAgeTicks?: number; attackPhase?: ReserveFaunaAttackPhaseV7; attackWindupTicks?: number;
  impactAgeTicks?: number; deathAgeTicks?: number;
}
export interface ReserveFaunaActionAtlasV7 {
  src: string; artisticStatus: string; sha256: string;
  attack: readonly ReserveLivingPoseFrameV5[]; hurt: readonly ReserveLivingPoseFrameV5[];
  fall: readonly ReserveLivingPoseFrameV5[]; dead: readonly ReserveLivingPoseFrameV5[];
}
export interface ReserveFaunaMotionAtlasV7 {
  src: string; fps: number; artisticStatus: string; sha256: string;
  walk: readonly ReserveLivingPoseFrameV5[];
  restrained: ReserveLivingPoseFrameV5; stasis: ReserveLivingPoseFrameV5;
}
export interface ReserveOriginalFaunaActionsV7 {
  id: string; sourceSprite: string; sourceRect: readonly [number, number, number, number]; nativeFacing: -1 | 1;
  actions: ReserveFaunaActionAtlasV7 | null; motion: ReserveFaunaMotionAtlasV7 | null;
}
export interface ReserveFaunaActionSelectionV7 {
  frame: ReserveLivingPoseFrameV5; frameIndex: number; clip: 'attack' | 'hurt' | 'fall' | 'dead';
  animated: boolean; artisticStatus: string;
}

export const RESERVE_FAUNA_ACTION_TIMING_V7 = Object.freeze({
  impactTicks: 6, impactFrameTicks: 3, fallTicks: 16, fallFrameTicks: 4,
  settleTicks: 6, attackFrameTicks: 4,
});

type Row = Record<string, unknown>;
const row = (value: unknown): Row | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : null;
const positive = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
const rectangle = (value: unknown): value is [number, number, number, number] => Array.isArray(value) && value.length === 4
  && value.every(n => Number.isInteger(n) && n >= 0) && value[2] > 0 && value[3] > 0;
const sourcePath = (value: unknown): value is string => typeof value === 'string'
  && /^\/game\/reserve-v[57]\/endgame\/[a-z0-9-]+\.png$/.test(value);
const age = (value: number | undefined) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;

/** Incomplete measurement rows are deliberately unavailable. A generated path
 * alone never authorizes guessed image dimensions, crop windows or pivots. */
function sheet(raw: Row | null, artisticStatus: string) {
  if (!raw || !sourcePath(raw.src) || !positive(raw.sourceWidth) || !positive(raw.sourceHeight)
    || !positive(raw.referenceBodyWidth) || !positive(raw.referenceBodyHeight)
    || typeof raw.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(raw.sha256)) return null;
  const { src, sourceWidth, sourceHeight, referenceBodyWidth, referenceBodyHeight, sha256 } = raw;
  const frames = row(raw.frames);
  if (!frames) return null;
  const frame = (value: unknown): ReserveLivingPoseFrameV5 | null => {
    const candidate = row(value), rect = candidate?.rect, pivot = candidate?.pivot;
    if (!rectangle(rect) || rect[0] + rect[2] > sourceWidth || rect[1] + rect[3] > sourceHeight
      || !Array.isArray(pivot) || pivot.length !== 2 || !pivot.every(n => typeof n === 'number' && Number.isFinite(n))
      || pivot[0] < 0 || pivot[0] > rect[2] || pivot[1] < 0 || pivot[1] > rect[3]) return null;
    return Object.freeze({ src, sourceWidth, sourceHeight, referenceBodyWidth, referenceBodyHeight,
      rect: Object.freeze([...rect]) as unknown as readonly [number, number, number, number],
      pivot: Object.freeze([...pivot]) as unknown as readonly [number, number] });
  };
  const clip = (name: string, count: number) => {
    const values = frames[name];
    if (!Array.isArray(values) || values.length !== count) return null;
    const selected = values.map(frame);
    return selected.every(value => value !== null) ? Object.freeze(selected) as readonly ReserveLivingPoseFrameV5[] : null;
  };
  return { src, sha256, artisticStatus, frame, clip, frames };
}

const rawEntries: unknown = (manifest as unknown as { entries?: unknown }).entries;
export const RESERVE_ORIGINAL_FAUNA_ACTIONS_V7: readonly ReserveOriginalFaunaActionsV7[] = Object.freeze(
  (Array.isArray(rawEntries) ? rawEntries : []).flatMap(value => {
    const raw = row(value);
    if (!raw || typeof raw.id !== 'string' || !sourcePath(raw.sourceSprite) || !rectangle(raw.sourceRect)
      || raw.nativeFacing !== 1 && raw.nativeFacing !== -1) return [];
    const artisticStatus = typeof raw.artisticStatus === 'string' ? raw.artisticStatus : 'human-review-pending';
    const actionSheet = sheet(raw, artisticStatus), motionRaw = row(raw.motion), motionSheet = sheet(motionRaw, artisticStatus);
    const attack = actionSheet?.clip('attack', 4), hurt = actionSheet?.clip('hurt', 2);
    const fall = actionSheet?.clip('fall', 4), dead = actionSheet?.clip('dead', 2);
    const actions = actionSheet && attack && hurt && fall && dead ? Object.freeze({ src: actionSheet.src,
      sha256: actionSheet.sha256, artisticStatus, attack, hurt, fall, dead }) : null;
    const walk = motionSheet?.clip('walk', 4), restrained = motionSheet?.frame(motionSheet.frames.restrained);
    const stasis = motionSheet?.frame(motionSheet.frames.stasis);
    const motion = motionSheet && motionRaw && positive(motionRaw.fps) && walk && restrained && stasis
      ? Object.freeze({ src: motionSheet.src, sha256: motionSheet.sha256, artisticStatus,
        fps: motionRaw.fps, walk, restrained, stasis }) : null;
    return [Object.freeze({ id: raw.id, sourceSprite: raw.sourceSprite,
      sourceRect: Object.freeze([...raw.sourceRect]) as unknown as readonly [number, number, number, number],
      nativeFacing: raw.nativeFacing, actions, motion } as ReserveOriginalFaunaActionsV7)];
  }),
);
const bySource = new Map(RESERVE_ORIGINAL_FAUNA_ACTIONS_V7.map(entry => [entry.sourceSprite, entry]));

/** Both the identity URL and its registered V5 cell must match. A portrait or
 * another crop of a similarly named creature cannot borrow these actions. */
export function reserveOriginalFaunaActionsV7(sourceSprite: string, sourceRect: readonly number[] | undefined) {
  const entry = bySource.get(sourceSprite);
  return entry && sourceRect?.length === 4 && entry.sourceRect.every((value, index) => sourceRect[index] === value) ? entry : undefined;
}

/** Pure, non-looping action sampling. In particular a living restrained/stasis
 * request can never enter this death/fall branch. A missing death age means a
 * previously settled corpse, not a new death to replay after loading a save. */
export function selectReserveOriginalFaunaActionV7(entry: ReserveOriginalFaunaActionsV7 | undefined,
  input: ReserveFaunaActionInputV7): ReserveFaunaActionSelectionV7 | null {
  const atlas = entry?.actions;
  if (!atlas) return null;
  const timing = RESERVE_FAUNA_ACTION_TIMING_V7;
  const pick = (clip: ReserveFaunaActionSelectionV7['clip'], index: number, offset: number, animated: boolean) => ({
    frame: atlas[clip][index], frameIndex: offset + index, clip, animated, artisticStatus: atlas.artisticStatus,
  });
  if (input.pose === 'dead') {
    const elapsed = age(input.deathAgeTicks);
    if (input.reducedMotion || elapsed === null) return pick('dead', 1, 10, false);
    if (elapsed < timing.fallTicks) return pick('fall', Math.floor(elapsed / timing.fallFrameTicks), 6, true);
    const settled = elapsed >= timing.fallTicks + timing.settleTicks;
    return pick('dead', settled ? 1 : 0, 10, !settled);
  }
  if (input.pose === 'hurt') {
    const elapsed = age(input.impactAgeTicks);
    const recovered = input.reducedMotion || elapsed !== null && elapsed >= timing.impactFrameTicks;
    return pick('hurt', recovered ? 1 : 0, 4, !recovered && elapsed !== null);
  }
  if (input.pose !== 'attack') return null;
  const elapsed = age(input.attackAgeTicks);
  if (input.attackPhase === 'strike') return pick('attack', 2, 0, false);
  if (input.attackPhase === 'recovery') return pick('attack', 3, 0, false);
  if (input.attackPhase === 'windup') {
    const duration = positive(input.attackWindupTicks) ? input.attackWindupTicks : timing.attackFrameTicks * 2;
    return pick('attack', !input.reducedMotion && elapsed !== null && elapsed >= duration / 2 ? 1 : 0, 0,
      !input.reducedMotion && elapsed !== null && elapsed < duration / 2);
  }
  const index = input.reducedMotion || elapsed === null ? 0 : Math.min(3, Math.floor(elapsed / timing.attackFrameTicks));
  return pick('attack', index, 0, !input.reducedMotion && elapsed !== null && index < 3);
}
