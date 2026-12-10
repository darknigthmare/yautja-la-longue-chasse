import rawData from "../data/eliteRitesActionV1.json";
import {
  ELITE_CLAN_RITES_GROUND, ELITE_CLAN_RITES_POSTS, ELITE_CLAN_TRIALS, canWalkEliteClanRites, verifyEliteClanTrial,
  type EliteClanRitePoint, type EliteClanTrialId, type EliteClanTrialReceipt,
} from "./eliteClanRitesV175";
import {
  CLAN_PLASMA_DRILL, TRAINING_DRILL_CONFIGS, createTrainingDrill, getClanHuntCue, startTrainingDrill, stepTrainingDrill,
  submitTrainingDrillAction, trainingDrillCueRemaining, trainingDrillScore, type TrainingDrillAction, type TrainingDrillState,
  type TrainingDrillTraceAction,
} from "./trainingDrill";

/**
 * Elite clan rites (L‑06) played in real time (V1).
 *
 * Real-time counterpart of the grid board of `EliteClanRites.tsx` (`eliteClanRitesV175.ts`): the same
 * arena plan (`ELITE_CLAN_RITES_GROUND`) becomes a continuous floor walked with delta-time movement and
 * wall collision, and each trial is played live at its post with the drill's own reducer
 * (`trainingDrill.ts`). The trace is recorded exactly as the drill runtime records it
 * (`useTrainingDrillRuntimeV94`: one `{ action, elapsedSeconds }` per answered cue, `null` per missed
 * cue), so success is decided by the SAME rule (`verifyEliteClanTrial`) and the caller sends the SAME
 * command as the board (`{ type: "trial", id, trace }` at the post's grid point). No save field changes.
 *
 * Tunables: `app/game/data/eliteRitesActionV1.json`. Pure and deterministic: no Canvas, React or clock.
 *
 * @example
 * let hunter = eliteRitesSpawnV1();
 * hunter = stepEliteRitesWalkV1(hunter, { x: 1, y: 0 }, delta);
 * const post = eliteRitesPostAtV1(hunter); // "blades" when standing on the blades post
 */

interface Data {
  version: number; tileSize: number; walkSpeed: number; bodyHalfSize: number; maxStepSeconds: number; countdownSeconds: number;
  landmarks: Record<string, string>;
  trials: Record<EliteClanTrialId, { giver: string; intro: string; criteria: string }>;
  text: { title: string; walkHint: string; retry: string; done: string };
}
/** Parsed tuning data. Treat as read-only. */
export const ELITE_RITES_ACTION_DATA_V1 = rawData as unknown as Data;
const D = ELITE_RITES_ACTION_DATA_V1;

/** Arena size in world pixels (the board's 9 × 7 tiles). */
export const ELITE_RITES_ARENA_V1 = {
  columns: ELITE_CLAN_RITES_GROUND[0].length, rows: ELITE_CLAN_RITES_GROUND.length, tile: D.tileSize,
  width: ELITE_CLAN_RITES_GROUND[0].length * D.tileSize, height: ELITE_CLAN_RITES_GROUND.length * D.tileSize,
} as const;

/** Hunter position in world pixels (centre of the body). */
export interface EliteRitesHunterV1 { x: number; y: number; facing: -1 | 1 }
export type EliteRitesPostV1 = EliteClanTrialId | "entry";

/** Check the tuning file; empty means usable. */
export function validateEliteRitesActionDataV1(data: unknown = rawData): readonly string[] {
  const d = data as Data;
  const errors: string[] = [];
  if (d.version !== 1) errors.push("version must be 1");
  if (!(d.tileSize >= 48)) errors.push("tileSize must be at least 48");
  if (!(d.walkSpeed > 0)) errors.push("walkSpeed must be positive");
  if (!(d.bodyHalfSize > 0 && d.bodyHalfSize * 2 < d.tileSize)) errors.push("the body must fit inside one tile");
  if (!(d.maxStepSeconds > 0 && d.walkSpeed * d.maxStepSeconds < d.tileSize / 2)) errors.push("one step must not cross half a tile");
  if (!(d.countdownSeconds >= 0)) errors.push("countdownSeconds must not be negative");
  for (const trial of ELITE_CLAN_TRIALS) if (!d.trials?.[trial.id]?.intro?.trim()) errors.push(`trial ${trial.id}: text is missing`);
  return errors;
}

/** Grid point (board coordinates) under a world position. */
export function eliteRitesPointAtV1(position: { x: number; y: number }): EliteClanRitePoint {
  return { column: Math.floor(position.x / D.tileSize), row: Math.floor(position.y / D.tileSize) };
}

/** Centre, in world pixels, of a board grid point. */
export function eliteRitesCentreOfV1(point: EliteClanRitePoint): { x: number; y: number } {
  return { x: (point.column + 0.5) * D.tileSize, y: (point.row + 0.5) * D.tileSize };
}

/** The hunter at the vestibule (the board's entry post). */
export function eliteRitesSpawnV1(): EliteRitesHunterV1 {
  return { ...eliteRitesCentreOfV1(ELITE_CLAN_RITES_POSTS.entry), facing: 1 };
}

const free = (x: number, y: number): boolean => {
  const h = D.bodyHalfSize;
  return [[x - h, y - h], [x + h, y - h], [x - h, y + h], [x + h, y + h]]
    .every(([cx, cy]) => canWalkEliteClanRites(eliteRitesPointAtV1({ x: cx, y: cy })));
};

/**
 * Move the hunter for `deltaSeconds` (clamped to `maxStepSeconds`) along `input` (each axis −1 … 1,
 * diagonals normalised). Axis-separated: blocked on one axis, it still slides along the other. Walls and
 * the chief's and veteran's tiles block, exactly the tiles the board refuses.
 */
export function stepEliteRitesWalkV1(hunter: EliteRitesHunterV1, input: { x: number; y: number }, deltaSeconds: number): EliteRitesHunterV1 {
  const dt = Number.isFinite(deltaSeconds) ? Math.min(D.maxStepSeconds, Math.max(0, deltaSeconds)) : 0;
  const ix = Number.isFinite(input?.x) ? Math.max(-1, Math.min(1, input.x)) : 0;
  const iy = Number.isFinite(input?.y) ? Math.max(-1, Math.min(1, input.y)) : 0;
  const length = Math.hypot(ix, iy);
  if (dt === 0 || length === 0) return hunter;
  const scale = (D.walkSpeed * dt) / Math.max(1, length);
  let { x, y } = hunter;
  if (free(x + ix * scale, y)) x += ix * scale;
  if (free(x, y + iy * scale)) y += iy * scale;
  return { x, y, facing: ix < 0 ? -1 : ix > 0 ? 1 : hunter.facing };
}

/** The post the hunter stands on (same grid identity the board and the register check), or null. */
export function eliteRitesPostAtV1(hunter: { x: number; y: number }): EliteRitesPostV1 | null {
  const point = eliteRitesPointAtV1(hunter);
  for (const [id, post] of Object.entries(ELITE_CLAN_RITES_POSTS)) {
    if (post.column === point.column && post.row === point.row) return id as EliteRitesPostV1;
  }
  return null;
}

/** Tiles reachable on foot from the vestibule (breadth-first over walkable tiles). */
export function eliteRitesReachableV1(): ReadonlySet<string> {
  const seen = new Set<string>();
  const queue: EliteClanRitePoint[] = [ELITE_CLAN_RITES_POSTS.entry];
  while (queue.length) {
    const point = queue.shift()!;
    const key = `${point.column},${point.row}`;
    if (seen.has(key) || !canWalkEliteClanRites(point)) continue;
    seen.add(key);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) queue.push({ column: point.column + dc, row: point.row + dr });
  }
  return seen;
}

// ---------------------------------------------------------------------------
// One trial played live at its post
// ---------------------------------------------------------------------------

export interface EliteRiteTrialSessionV1 {
  id: EliteClanTrialId;
  status: "countdown" | "playing" | "complete";
  countdown: number;
  drill: TrainingDrillState;
  trace: readonly (TrainingDrillTraceAction | null)[];
}

const trialDef = (id: EliteClanTrialId) => ELITE_CLAN_TRIALS.find((trial) => trial.id === id)!;

/** A fresh trial at its post: a short countdown, then the drill of the board version (same discipline, seed and mode). */
export function startEliteRiteTrialV1(id: EliteClanTrialId): EliteRiteTrialSessionV1 {
  const trial = trialDef(id);
  return { id, status: "countdown", countdown: D.countdownSeconds,
    drill: createTrainingDrill(trial.disciplineId, trial.seed, trial.clanPlasma), trace: [] };
}

/** Advance time. A cue whose window runs out is recorded as `null`, as the drill runtime does. */
export function stepEliteRiteTrialV1(session: EliteRiteTrialSessionV1, deltaSeconds: number): EliteRiteTrialSessionV1 {
  const dt = Number.isFinite(deltaSeconds) ? Math.min(0.1, Math.max(0, deltaSeconds)) : 0;
  if (dt === 0 || session.status === "complete") return session;
  if (session.status === "countdown") {
    const countdown = session.countdown - dt;
    return countdown > 0 ? { ...session, countdown } : { ...session, countdown: 0, status: "playing", drill: startTrainingDrill(session.drill) };
  }
  const stepped = stepTrainingDrill(session.drill, dt);
  const missed = Array.from({ length: stepped.cueIndex - session.drill.cueIndex }, () => null);
  return { ...session, drill: stepped, trace: missed.length ? [...session.trace, ...missed] : session.trace,
    status: stepped.status === "complete" ? "complete" : "playing" };
}

/** Answer the current cue. Recorded as `{ action, elapsedSeconds }` when the drill moves on, as the drill runtime does. */
export function actEliteRiteTrialV1(session: EliteRiteTrialSessionV1, action: TrainingDrillAction): EliteRiteTrialSessionV1 {
  if (session.status !== "playing") return session;
  const response = submitTrainingDrillAction(session.drill, action);
  if (response.state.cueIndex === session.drill.cueIndex) return session;
  return { ...session, drill: response.state, trace: [...session.trace, { action, elapsedSeconds: session.drill.cueElapsedSeconds }],
    status: response.state.status === "complete" ? "complete" : "playing" };
}

/** What a finished trial gives: the trace to send, the board's own verdict on it, and the drill score. */
export interface EliteRiteTrialVerdictV1 { trace: readonly (TrainingDrillTraceAction | null)[]; receipt: EliteClanTrialReceipt | null; score: number }

/** The verdict of a finished trial (null while it runs). `receipt` is exactly what `verifyEliteClanTrial` accepts. */
export function eliteRiteTrialVerdictV1(session: EliteRiteTrialSessionV1): EliteRiteTrialVerdictV1 | null {
  if (session.status !== "complete") return null;
  const trace = [...session.trace];
  return { trace, receipt: verifyEliteClanTrial(session.id, trace), score: trainingDrillScore(session.drill) };
}

/** What the arena shows for the current cue (the same information the drill screen shows). */
export interface EliteRiteCueV1 {
  phaseTitle: string;
  /** Readout of the cue; for the blades trial it names the expected gesture, as the drill screen does. */
  prompt: string;
  /** What the drill screen reveals of the expected answer, to stage it in the arena; null where it is hidden. */
  staged: TrainingDrillAction | null;
  actionLabels: Readonly<Record<TrainingDrillAction, string>>;
  remaining: number;
  index: number;
  count: number;
  hits: number;
}

export function eliteRiteCueV1(session: EliteRiteTrialSessionV1): EliteRiteCueV1 | null {
  if (session.status !== "playing") return null;
  const drill = session.drill;
  const expected = drill.sequence[drill.cueIndex];
  const base = { remaining: trainingDrillCueRemaining(drill), index: drill.cueIndex, count: drill.sequence.length, hits: drill.hits };
  if (session.id === "hunt") {
    const cue = getClanHuntCue(drill);
    return { ...base, phaseTitle: cue?.title ?? "", prompt: cue?.label ?? "", staged: null,
      actionLabels: cue?.actionLabels ?? TRAINING_DRILL_CONFIGS["clan-hunt"].actionLabels };
  }
  if (session.id === "plasma") {
    // The plasma cue says where the target is or that a protected silhouette crosses: that is what is staged.
    return { ...base, phaseTitle: CLAN_PLASMA_DRILL.title, prompt: CLAN_PLASMA_DRILL.cueLabels[expected], staged: expected,
      actionLabels: CLAN_PLASMA_DRILL.actionLabels };
  }
  const config = TRAINING_DRILL_CONFIGS[trialDef(session.id).disciplineId];
  return { ...base, phaseTitle: config.title, prompt: config.actionLabels[expected], staged: expected, actionLabels: config.actionLabels };
}
