/**
 * The Isles V1 · the naval cordon of ARGOS that keeps groups of islands closed (docs/campagne/MODE_THE_ISLES_20261121.md,
 * section 14.1, redrawn on the plan of ISLES_ARCHIPEL_ZONES_20261128.md; decision of 6 December 2026: order A, the one of
 * the Hale arc). Data: app/game/data/islesCordonV1.json; no value of play lives in this code.
 *
 * Pure and deterministic. The opened stage is derived, never trusted alone:
 * 1. the stage kept in the profile (a stage once opened stays open, even when the reputation falls after a fault);
 * 2. the stages whose gate is met, in order (reputation, sabotage done, mission done);
 * 3. the flags of the world (the end of the Hale arc: `cordonDown`, `ironhookEarly`);
 * 4. old saves: the island of each mission already done, and each lair held, opens at least its stage, so nobody who
 *    played before the cordon existed finds a mission of his own past behind it.
 * A closed island is not a wall: entering it sets the alert to `closedAlert` at once, and `responder` (the army) answers,
 * whatever the island's own service (decision of 6 December 2026).
 * Sabotage points are placed by hand in the data (`point`, metres of the world) with the simple props around them (`props`).
 * In a room, every hunter follows the stage of the host, the eldest of the presence (the one who gives the clock); alone,
 * his own (islesCordonRoomStageV1).
 */

export interface IslesCordonStageV1 {
  stage: number; label: string; islands: string[];
  /** What opens this stage, once the previous one is open. Absent on the first stage. */
  opens?: {reputation?: number; sabotage?: string; mission?: string};
}

/** A simple original volume around a sabotage point: a buoy, a relay box, a mast, a dam... */
export interface IslesCordonPropV1 {
  id: string; kind: string;
  /** x, z in metres of the world. */
  at: [number, number];
  /** Length, width, height in metres. */
  size: [number, number, number];
  color: string;
  /** Radians, around the vertical (the length lies along the facing). */
  facing?: number;
  /** Metres above the ground (a lamp on its mast). */
  lift?: number;
  /** Stands in the water (a buoy), else on dry ground. */
  wet?: boolean;
  /** Shown only while the sabotage is not done (its warning lamp). */
  live?: boolean;
  /** Stands on the crest of a dam wall of the terrain (its sluice gates), not on the ground. */
  onDam?: boolean;
}

export interface IslesCordonSabotageV1 {
  label: string; island: string;
  /** The zone the point belongs to (reachable on foot from it). */
  zone: string;
  /** Placed by hand: x, z in metres of the world, on dry walkable ground. */
  point: [number, number];
  radius: number; seconds: number; prompt: string; done: string;
  props?: IslesCordonPropV1[];
}

export interface IslesCordonRulesV1 {
  closedAlert: number;
  /** The service that answers on a closed island (islesPeopleV1 `alert.responders`). */
  responder: string;
  stages: IslesCordonStageV1[];
  flags: Record<string, number>;
  missionFloor: boolean;
  lairStages: Record<string, number>;
  sabotages: Record<string, IslesCordonSabotageV1>;
  text: {closed: string; enter: string; opened: string; next: string; reputation: string; sabotage: string; mission: string; all: string};
}

/** What the profile keeps of the cordon (islesSaveV1 `cordon`). */
export interface IslesCordonSaveV1 { stage: number; sabotages: string[]; flags: string[] }

/** What the opened stage is derived from. */
export interface IslesCordonProgressV1 {
  reputation: number;
  missions: Record<string, "done">;
  lairs?: readonly string[];
  cordon?: IslesCordonSaveV1 | null;
  /** Island of each mission (missions of the Hale arc and the siege). */
  missionIslands?: Readonly<Record<string, string>>;
}

export function islesCordonLastStageV1(rules: IslesCordonRulesV1): number {
  return rules.stages.reduce((max, item) => Math.max(max, item.stage), 1);
}

/** The stage an island belongs to; an island the cordon does not name (the sea, a bonus island) is always open (1). */
export function islesCordonIslandStageV1(rules: IslesCordonRulesV1, islandId: string): number {
  return rules.stages.find(item => item.islands.includes(islandId))?.stage ?? 1;
}

/** Whether a gate is met. */
function gateMet(stage: IslesCordonStageV1, progress: IslesCordonProgressV1): boolean {
  const gate = stage.opens;
  if (!gate) return true;
  if (gate.reputation !== undefined && progress.reputation < gate.reputation) return false;
  if (gate.sabotage !== undefined && !(progress.cordon?.sabotages ?? []).includes(gate.sabotage)) return false;
  if (gate.mission !== undefined && progress.missions[gate.mission] !== "done") return false;
  return true;
}

/** The opened stage (1 to the last) and why: `kept`, `gates`, `flag`, `missions` or `lairs` (the largest reason wins). */
export function islesCordonStageV1(rules: IslesCordonRulesV1, progress: IslesCordonProgressV1): {stage: number; by: string} {
  const last = islesCordonLastStageV1(rules), clamp = (n: number) => Math.min(last, Math.max(1, Math.floor(n)));
  let stage = 1, by = "start";
  const raise = (to: number, why: string) => { const n = clamp(to); if (n > stage) { stage = n; by = why; } };
  raise(progress.cordon?.stage ?? 1, "kept");
  for (const flag of progress.cordon?.flags ?? []) if (rules.flags[flag] !== undefined) raise(rules.flags[flag], "flag");
  if (rules.missionFloor && progress.missionIslands) {
    for (const [mission, state] of Object.entries(progress.missions)) {
      const island = progress.missionIslands[mission];
      if (state === "done" && island) raise(islesCordonIslandStageV1(rules, island), "missions");
    }
  }
  for (const lair of progress.lairs ?? []) if (rules.lairStages[lair] !== undefined) raise(rules.lairStages[lair], "lairs");
  // From the stage reached, the next gates in order, as long as each is met.
  for (const item of [...rules.stages].sort((a, b) => a.stage - b.stage)) {
    if (item.stage <= stage) continue;
    if (item.stage === stage + 1 && gateMet(item, progress)) raise(item.stage, "gates"); else break;
  }
  return {stage, by};
}

export function islesCordonOpenV1(rules: IslesCordonRulesV1, stage: number, islandId: string): boolean {
  return islesCordonIslandStageV1(rules, islandId) <= stage;
}

/** Islands still closed at a stage, in the order of the data. */
export function islesCordonClosedV1(rules: IslesCordonRulesV1, stage: number): string[] {
  return rules.stages.filter(item => item.stage > stage).flatMap(item => item.islands);
}

/** The gate of the next stage, as one line of the HUD (`names` gives an island's and a mission's name). */
export function islesCordonNextTextV1(rules: IslesCordonRulesV1, stage: number, progress: IslesCordonProgressV1,
  names: {island?: (id: string) => string; mission?: (id: string) => string} = {}): string {
  const next = rules.stages.find(item => item.stage === stage + 1);
  if (!next) return rules.text.all;
  const parts: string[] = [], gate = next.opens ?? {};
  if (gate.reputation !== undefined) parts.push((progress.reputation >= gate.reputation ? "✓ " : "") + rules.text.reputation.replace("{n}", String(gate.reputation)));
  if (gate.sabotage !== undefined) {
    const s = rules.sabotages[gate.sabotage];
    parts.push(((progress.cordon?.sabotages ?? []).includes(gate.sabotage) ? "✓ " : "") + rules.text.sabotage.replace("{label}", s ? s.label + " (" + (names.island?.(s.island) ?? s.island) + ")" : gate.sabotage));
  }
  if (gate.mission !== undefined) parts.push((progress.missions[gate.mission] === "done" ? "✓ " : "") + rules.text.mission.replace("{title}", names.mission?.(gate.mission) ?? gate.mission));
  return rules.text.next + " (" + next.islands.filter(id => islesCordonIslandStageV1(rules, id) === next.stage).slice(0, 4).map(id => names.island?.(id) ?? id).join(", ")
    + (next.islands.length > 4 ? "…" : "") + ") : " + parts.join(" + ");
}

/** The hunter changed island: entering a closed one (from another island, the sea or a travel) raises the alert, and the
 * army (`responder`) answers instead of the island's own service. */
export function islesCordonEnterV1(rules: IslesCordonRulesV1, stage: number, from: string | null, to: string): {alert: number; service: string; text: string} | null {
  if (!to || to === from || islesCordonOpenV1(rules, stage, to)) return null;
  return {alert: rules.closedAlert, service: rules.responder, text: rules.text.enter};
}

/** A stage opened: the islands it adds, joined for the log. */
export function islesCordonOpenedTextV1(rules: IslesCordonRulesV1, from: number, to: number, island: (id: string) => string = id => id): string | null {
  if (to <= from) return null;
  const islands = rules.stages.filter(item => item.stage > from && item.stage <= to).flatMap(item => item.islands)
    .filter(id => islesCordonIslandStageV1(rules, id) > from).map(island);
  return rules.text.opened.replace("{islands}", [...new Set(islands)].join(", "));
}

/** The cordon kept in the profile, with the stage reached, a sabotage done and flags added. Pure: a new object. */
export function islesCordonSaveV1(previous: IslesCordonSaveV1 | null | undefined, change: {stage?: number; sabotage?: string; flags?: readonly string[]}): IslesCordonSaveV1 {
  const base = previous ?? {stage: 1, sabotages: [], flags: []};
  return {
    stage: Math.max(base.stage, change.stage ?? 1),
    sabotages: change.sabotage && !base.sabotages.includes(change.sabotage) ? [...base.sabotages, change.sabotage] : base.sabotages.slice(),
    flags: [...new Set([...base.flags, ...(change.flags ?? [])])],
  };
}

/** The sabotages one may do now: their island open, not done yet, the gate they serve still ahead. */
export function islesCordonSabotagesOpenV1(rules: IslesCordonRulesV1, stage: number, done: readonly string[]): string[] {
  return Object.keys(rules.sabotages).filter(id => !done.includes(id) && islesCordonOpenV1(rules, stage, rules.sabotages[id].island));
}

/** The sabotage under the hunter's hands: G held seconds, reset when he lets go or walks away. */
export interface IslesCordonSabotageStateV1 { id: string | null; seconds: number }

export function createIslesCordonSabotageV1(): IslesCordonSabotageStateV1 { return {id: null, seconds: 0}; }

/**
 * One step of the sabotages. `pointOf` gives where a sabotage stands (the mode lands it on walkable ground). Returns the
 * state, the sabotage near the hunter with its progress (for the prompt) and the sabotage done this step, if any.
 */
export function stepIslesCordonSabotageV1(rules: IslesCordonRulesV1, state: IslesCordonSabotageStateV1, ctx: {
  stage: number; done: readonly string[]; hunter: {x: number; z: number}; held: boolean; dt: number;
  pointOf: (id: string) => {x: number; z: number} | null;
}): {state: IslesCordonSabotageStateV1; near: {id: string; progress: number; prompt: string} | null; done: string | null} {
  const near = islesCordonSabotagesOpenV1(rules, ctx.stage, ctx.done).find(id => {
    const at = ctx.pointOf(id);
    return at !== null && Math.hypot(at.x - ctx.hunter.x, at.z - ctx.hunter.z) <= rules.sabotages[id].radius;
  });
  if (!near) return {state: createIslesCordonSabotageV1(), near: null, done: null};
  const rule = rules.sabotages[near];
  const seconds = ctx.held ? (state.id === near ? state.seconds : 0) + ctx.dt : 0;
  if (seconds >= rule.seconds) return {state: createIslesCordonSabotageV1(), near: {id: near, progress: 1, prompt: rule.prompt}, done: near};
  return {state: {id: near, seconds}, near: {id: near, progress: seconds / rule.seconds, prompt: rule.prompt}, done: null};
}

/** The missions that may START now: those of an open island, plus the one under way (it is never cut by the cordon). */
export function islesCordonMissionsV1<M extends {id: string; island: string}, R extends {list: M[]}>(rules: IslesCordonRulesV1, missions: R, stage: number,
  current: string | null): R {
  return {...missions, list: missions.list.filter(item => item.id === current || islesCordonOpenV1(rules, stage, item.island))};
}

/** Where a sabotage stands: its point placed by hand in the data; null for an unknown sabotage or a point that is not two numbers. */
export function islesCordonSabotagePointV1(rules: IslesCordonRulesV1, id: string): {x: number; z: number} | null {
  const point = rules.sabotages[id]?.point;
  return Array.isArray(point) && point.length === 2 && point.every(Number.isFinite) ? {x: point[0], z: point[1]} : null;
}

/** A prop of a sabotage, as the mode shows it. */
export interface IslesCordonPropViewV1 {
  id: string; sabotage: string; kind: string; x: number; z: number; size: [number, number, number]; color: string; facing: number;
  lift: number; wet: boolean; live: boolean; onDam: boolean;
}

/** The props of every sabotage, in the order of the data; the `live` ones (lamps) go out once their sabotage is done. */
export function islesCordonSabotagePropsV1(rules: IslesCordonRulesV1, done: readonly string[]): IslesCordonPropViewV1[] {
  return Object.entries(rules.sabotages).flatMap(([id, sabotage]) => (sabotage.props ?? [])
    .filter(prop => !(prop.live && done.includes(id)))
    .map(prop => ({id: "cordon:" + id + ":" + prop.id, sabotage: id, kind: prop.kind, x: prop.at[0], z: prop.at[1], size: prop.size, color: prop.color,
      facing: prop.facing ?? 0, lift: prop.lift ?? 0, wet: !!prop.wet, live: !!prop.live, onDam: !!prop.onDam})));
}

/** What a room says of the cordon: the host's stage (islesRealtimeV1 `cordon`). */
export interface IslesCordonRoomMessageV1 { type: string; from: string; stage?: number }

/**
 * The stage a hunter of a room follows: the one the host (the eldest of the presence, `hunters[0]`, the one who gives the clock)
 * last told; null when this hunter is the host, alone, or the host has not spoken yet (then his own stage). `held` is the last
 * stage heard, kept from one call to the next; a stage heard from a hunter who is no longer the host is dropped. Pure.
 */
export function islesCordonRoomStageV1(held: {from: string; stage: number} | null, messages: readonly IslesCordonRoomMessageV1[],
  ctx: {self: string; hunters: readonly {id: string}[]}, last = Infinity): {held: {from: string; stage: number} | null; stage: number | null} {
  const host = ctx.hunters[0]?.id ?? null;
  if (!host || host === ctx.self) return {held: null, stage: null};
  let kept = held && held.from === host ? held : null;
  for (const message of messages) {
    if (message.type === "cordon" && message.from === host && Number.isInteger(message.stage)) kept = {from: host, stage: message.stage as number};
  }
  return {held: kept, stage: kept ? Math.min(last, Math.max(1, kept.stage)) : null};
}
