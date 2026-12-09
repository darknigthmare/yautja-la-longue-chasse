import commandData from "../data/clanWarCommandV1.json";

/**
 * Clan war — Commandement en temps réel V1.
 *
 * Design record: user request of 2026-12-05 (the RTS command mode stays a
 * squad-command mode without avatar — the war chief's seat — but becomes true
 * real time, modelled on `clanWarSiegeV1.ts`). Squad kinds, names and their
 * attack / defence / range / mobility / headcount come from the Bible V6
 * « Unités de guerre » sheet (W3-U); the field, objectives and terrain rules
 * are original to this game.
 *
 * Pure deterministic simulation: every function returns a new state. Time is a
 * fixed tick (`tickSeconds`); positions are map cells (floats, cell centres at
 * +0.5). The map is a pure function of (seed, config) and is NOT stored in the
 * state. Randomness comes from the state's seeded generator (`rngState`) or
 * from an injected `rand`. Gameplay values live in
 * `app/game/data/clanWarCommandV1.json`.
 *
 * Formulas:
 * - speed (cells/s) = (speedBase + mobility × speedPerMobility) × terrain.moveMul
 * - weapon range = contactRange when V6 range ≤ 2, else range × rangeScale + terrain.rangeBonus
 * - damage/s = attack × attackScale × (members alive ÷ members) × defenceK ÷ (defenceK + target defence)
 *              × target terrain.damageTakenMul × (hold ? holdDamageTakenMul : 1) × (1 ± variance)
 * - morale loss = damage ÷ maxHp × morale.damageMul × kind.resolve (× holdLossMul when holding)
 *
 * Honour code (same spirit as the siege): routed squads and unarmed people are
 * never targets, no shot is fired near the unarmed, cloaks drop on contact.
 * `dishonour` = own squads left behind on the field when a general retreat resolves.
 */

export type CommandOutcomeV1 = "victory" | "defeat" | "retreat";
export type CommandSideV1 = "ally" | "rival";
export type CommandOwnerV1 = CommandSideV1 | "none";
export type CommandTerrainV1 = "open" | "cover" | "height" | "choke" | "rock";
export type CommandAiPhaseV1 = "tenir" | "sonde" | "flanc" | "contre-attaque";
/** active: fights · routed: flees, untargetable · down · withdrawn: left by order · yielded: routed rival that left the field (spared). */
export type CommandSquadStatusV1 = "active" | "routed" | "down" | "withdrawn" | "yielded";
export type CommandOrderTypeV1 = "idle" | "move" | "attackMove" | "hold" | "retreat";
export type CommandRandomV1 = () => number;

/** Terrain ids in the order of their cell codes. */
export const COMMAND_TERRAINS_V1: readonly CommandTerrainV1[] = ["open", "cover", "height", "choke", "rock"];
const ROCK = 4;
const AI_PHASES: readonly CommandAiPhaseV1[] = ["tenir", "sonde", "flanc", "contre-attaque"];

export interface CommandTerrainConfigV1 { label: string; moveMul: number; damageTakenMul: number; visionBonus: number; rangeBonus: number }
export interface CommandKindConfigV1 {
  unitId: string; label: string; role: "scout" | "melee" | "ranged"; members: number; attack: number; defense: number;
  range: number; mobility: number; memberHp: number; vision: number; resolve: number; canCloak: boolean;
}
export interface CommandObjectiveConfigV1 { id: string; role: "allyCamp" | "field" | "rivalCamp"; zone?: "mid" | "north" | "south"; label: string; owner: CommandOwnerV1 }
export interface CommandReinforcementConfigV1 { id: string; side: CommandSideV1; kind: string; afterObjectives?: number; atSeconds?: number; label?: string }
/** Shape of `clanWarCommandV1.json`. */
export interface CommandConfigV1 {
  schema: string; source: string; tickSeconds: number; timeLimitSeconds: number;
  map: { width: number; height: number; ridgeFractions: number[]; ridgeThickness: number; gapsPerRidge: number; gapWidth: number;
    coverPatches: number; heightPatches: number; patchRadiusMin: number; patchRadiusMax: number; clearRadius: number };
  terrain: Record<CommandTerrainV1, CommandTerrainConfigV1>;
  stats: { speedBase: number; speedPerMobility: number; attackScale: number; defenceK: number; contactRange: number; rangeScale: number;
    rangedInMeleeMul: number; variance: number; holdDamageTakenMul: number; aggroRange: number; chaseRepathSeconds: number; separation: number; separationPushPerSecond: number };
  perception: { detectCloakRange: number; concealRange: number; revealSeconds: number; ghostSeconds: number };
  cloak: { energyMax: number; drainPerSecond: number; regenPerSecond: number; minEnergyToActivate: number };
  morale: { max: number; damageMul: number; holdLossMul: number; allyDownLoss: number; allyDownRadius: number; regenPerSecond: number;
    calmSeconds: number; routSpeedMul: number; rallySeconds: number; rallyMorale: number; rallyHpFraction: number };
  kinds: Record<string, CommandKindConfigV1>;
  objectives: CommandObjectiveConfigV1[];
  capture: { radius: number; seconds: number; campSeconds: number; decayPerSecond: number };
  allies: { id: string; kind: string }[];
  rivals: { id: string; kind: string; post: string; role: "garrison" | "mobile" }[];
  reinforcements: CommandReinforcementConfigV1[];
  unarmed: { label: string; posts: string[]; min: number; max: number; offset: number; dangerCloseRange: number; evacuationIntervalSeconds: number; evacuationTriggerRange: number };
  ai: { decisionSeconds: number; probeAtSeconds: number; flankAtSeconds: number; counterAttackAtSeconds: number; counterAttackAtObjectives: number;
    probeRetreatHpFraction: number; garrisonLeash: number; phaseLabels: Record<CommandAiPhaseV1, string> };
  retreat: { graceSeconds: number };
  controlGroups: number;
  honourCode: string[];
}

export interface CommandPointV1 { x: number; y: number }
/** Field generated from the seed. `cells[y * width + x]` is an index into `COMMAND_TERRAINS_V1`. */
export interface CommandMapV1 {
  width: number; height: number; cells: number[]; ridgeX: number[];
  /** Chokepoints: the passages cut through each rock ridge. */
  gaps: { ridge: number; x: number; y: number }[];
  objectives: Record<string, CommandPointV1>;
}
export interface CommandOrderV1 { type: CommandOrderTypeV1; x: number; y: number; targetId: string | null }
export interface CommandSquadStateV1 {
  id: string; side: CommandSideV1; kind: string; label: string; unitId: string; x: number; y: number;
  hp: number; maxHp: number; memberHp: number; morale: number; status: CommandSquadStatusV1;
  order: CommandOrderV1; queue: CommandOrderV1[]; path: CommandPointV1[]; chasing: boolean; repathAt: number;
  cloaked: boolean; energy: number;
  /** Currently seen by the opposing side (for a rival: visible to the player). */
  seen: boolean; lastSeen: { x: number; y: number; t: number } | null;
  engaged: boolean; targetId: string | null; heldFire: boolean; lastHitAt: number; revealedUntil: number;
  role: "player" | "garrison" | "mobile"; post: string | null; aiGoal: string; rallyAt: number | null; facing: 1 | -1;
}
export interface CommandObjectiveStateV1 {
  id: string; role: CommandObjectiveConfigV1["role"]; label: string; x: number; y: number;
  owner: CommandOwnerV1; capturer: CommandSideV1 | null; progress: number;
}
/** Unarmed people sheltering near a rival post. Never targetable. */
export interface CommandUnarmedStateV1 { id: string; post: string; x: number; y: number; count: number; timer: number }
export interface CommandEventV1 { t: number; kind: "info" | "good" | "warn" | "honour"; text: string }
export interface CommandHonourLedgerV1 {
  /** Routed rivals who left the field alive. */
  spared: number;
  /** Volleys withheld because unarmed people stood near the target. */
  refusedShots: number;
  /** Attack orders on a routed squad refused by the code. */
  refusedOrders: number;
  /** Cloaks dropped on melee contact. */
  cloakDrops: number;
  /** Always 0: the simulation exposes no way to harm an unarmed person. */
  unarmedHarmed: number;
  /** Always 0: routed squads are never selected or accepted as targets. */
  routedStruck: number;
  /** Own squads still on the field when a general retreat resolved. This is the dishonour count. */
  leftBehind: number;
}
export interface CommandStateV1 {
  version: 1; seed: number; rngState: number; tick: number; time: number;
  outcome: CommandOutcomeV1 | null; outcomeReason: string | null;
  squads: CommandSquadStateV1[]; objectives: CommandObjectiveStateV1[]; unarmed: CommandUnarmedStateV1[];
  /** Fog of war memory: 1 once a cell has been seen by the player's squads. */
  explored: number[];
  groups: Record<string, string[]>; pending: string[];
  ai: { phase: CommandAiPhaseV1; nextDecisionAt: number; probeId: string | null };
  retreatAt: number | null; honour: CommandHonourLedgerV1; fallen: string[]; adversariesDown: number;
  events: CommandEventV1[];
}

export type CommandCommandV1 =
  | { type: "move"; squadIds: string[]; x: number; y: number }
  | { type: "attackMove"; squadIds: string[]; x: number; y: number }
  | { type: "attack"; squadIds: string[]; targetId: string }
  | { type: "hold"; squadIds: string[] }
  | { type: "cloak"; squadIds: string[]; on: boolean }
  | { type: "retreat"; squadIds: string[] }
  | { type: "retreatAll" }
  | { type: "group"; slot: number; squadIds: string[] };
export interface CommandCommandResultV1 { state: CommandStateV1; accepted: boolean; message: string }

const MAX_EVENTS = 40;

/* ------------------------------------------------------------------ data */

/** Validates a raw command configuration. An empty array means the data is usable. */
export function validateCommandConfigV1(raw: unknown): string[] {
  const problems: string[] = [];
  const c = raw as Partial<CommandConfigV1> | null;
  const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  const nonNeg = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const unit = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  const int = (v: unknown) => Number.isInteger(v);
  if (!c || typeof c !== "object") return ["configuration absente"];
  if (c.schema !== "yautja.clan-war-command.v1") problems.push("schéma inattendu");
  if (!pos(c.tickSeconds) || (c.tickSeconds as number) > 0.5) problems.push("tickSeconds doit être dans ]0, 0.5]");
  if (!pos(c.timeLimitSeconds)) problems.push("timeLimitSeconds doit être positif");
  const m = c.map;
  if (!m || !int(m.width) || !int(m.height) || m.width < 24 || m.height < 14 || m.width > 96 || m.height > 64) problems.push("map: dimensions entières entre 24×14 et 96×64");
  if (m && (!Array.isArray(m.ridgeFractions) || m.ridgeFractions.length < 1 || m.ridgeFractions.some((f, i, a) => !(f > 0.2 && f < 0.8) || (i > 0 && f <= a[i - 1] + 0.15))))
    problems.push("map: ridgeFractions croissantes dans ]0.2, 0.8[, espacées de plus de 0.15");
  if (m && (!int(m.ridgeThickness) || m.ridgeThickness < 1 || !int(m.gapsPerRidge) || m.gapsPerRidge < 2 || !int(m.gapWidth) || m.gapWidth < 2 || m.gapsPerRidge * (m.gapWidth + 3) > m.height))
    problems.push("map: crêtes, au moins deux goulets par crête, goulets d'au moins deux cases");
  if (m && (!int(m.coverPatches) || !int(m.heightPatches) || m.coverPatches < 0 || m.heightPatches < 0 || !pos(m.patchRadiusMin) || !(m.patchRadiusMax >= m.patchRadiusMin) || !pos(m.clearRadius)))
    problems.push("map: zones de couvert/hauteur invalides");
  for (const id of COMMAND_TERRAINS_V1) {
    const t = c.terrain?.[id];
    if (!t || !t.label || !nonNeg(t.moveMul) || t.moveMul > 1 || !pos(t.damageTakenMul) || !nonNeg(t.visionBonus) || !nonNeg(t.rangeBonus)) problems.push(`terrain ${id}: valeurs invalides`);
    else if (id !== "rock" && !pos(t.moveMul)) problems.push(`terrain ${id}: moveMul positif requis`);
  }
  const st = c.stats;
  if (!st || !nonNeg(st.speedBase) || !pos(st.speedPerMobility) || !pos(st.attackScale) || !pos(st.defenceK) || !pos(st.contactRange) || !pos(st.rangeScale)
    || !unit(st.rangedInMeleeMul) || !unit(st.variance) || !pos(st.holdDamageTakenMul) || st.holdDamageTakenMul > 1 || !pos(st.aggroRange) || !pos(st.chaseRepathSeconds) || !nonNeg(st.separation) || !nonNeg(st.separationPushPerSecond))
    problems.push("stats: valeurs invalides");
  const p = c.perception;
  if (!p || !pos(p.detectCloakRange) || !pos(p.concealRange) || !nonNeg(p.revealSeconds) || !nonNeg(p.ghostSeconds)) problems.push("perception: valeurs invalides");
  const cl = c.cloak;
  if (!cl || !pos(cl.energyMax) || !pos(cl.drainPerSecond) || !nonNeg(cl.regenPerSecond) || !(cl.minEnergyToActivate >= 0 && cl.minEnergyToActivate <= cl.energyMax)) problems.push("cloak: valeurs invalides");
  const mo = c.morale;
  if (!mo || !pos(mo.max) || !pos(mo.damageMul) || !unit(mo.holdLossMul) || !nonNeg(mo.allyDownLoss) || !nonNeg(mo.allyDownRadius) || !nonNeg(mo.regenPerSecond)
    || !nonNeg(mo.calmSeconds) || !pos(mo.routSpeedMul) || !nonNeg(mo.rallySeconds) || !(mo.rallyMorale > 0 && mo.rallyMorale <= mo.max) || !unit(mo.rallyHpFraction))
    problems.push("morale: valeurs invalides");
  const kinds = c.kinds && typeof c.kinds === "object" ? c.kinds : {};
  for (const [id, k] of Object.entries(kinds)) {
    if (!/^W3-U\d\d$/.test(k.unitId ?? "") || !k.label) problems.push(`type ${id}: unitId W3 et libellé requis`);
    if (!["scout", "melee", "ranged"].includes(k.role)) problems.push(`type ${id}: rôle inconnu`);
    if (!int(k.members) || k.members < 1) problems.push(`type ${id}: members entier ≥ 1`);
    for (const key of ["attack", "defense", "range", "mobility", "memberHp", "vision", "resolve"] as const) if (!pos(k[key])) problems.push(`type ${id}: ${key} positif`);
    if (typeof k.canCloak !== "boolean") problems.push(`type ${id}: canCloak booléen`);
  }
  const objectives = Array.isArray(c.objectives) ? c.objectives : [];
  const objectiveIds = new Set(objectives.map(o => o.id));
  if (objectiveIds.size !== objectives.length) problems.push("objectifs: identifiants dupliqués");
  if (objectives.filter(o => o.role === "allyCamp").length !== 1 || objectives.filter(o => o.role === "rivalCamp").length !== 1) problems.push("objectifs: un camp allié et un bivouac rival requis");
  const fields = objectives.filter(o => o.role === "field");
  if (fields.length < 2) problems.push("objectifs: au moins deux objectifs de terrain requis");
  for (const o of objectives) {
    if (!o.label || !["ally", "rival", "none"].includes(o.owner)) problems.push(`objectif ${o.id}: libellé et propriétaire requis`);
    if (o.role === "field" && !["mid", "north", "south"].includes(o.zone ?? "")) problems.push(`objectif ${o.id}: zone requise`);
  }
  const cap = c.capture;
  if (!cap || !pos(cap.radius) || !pos(cap.seconds) || !pos(cap.campSeconds) || !nonNeg(cap.decayPerSecond)) problems.push("capture: valeurs invalides");
  const allies = Array.isArray(c.allies) ? c.allies : [];
  const rivals = Array.isArray(c.rivals) ? c.rivals : [];
  const reinforcements = Array.isArray(c.reinforcements) ? c.reinforcements : [];
  if (allies.length < 2) problems.push("au moins deux escouades alliées requises");
  if (rivals.length < 2) problems.push("au moins deux escouades rivales requises");
  const ids = new Set<string>();
  for (const q of [...allies, ...rivals, ...reinforcements]) {
    if (!q.id || ids.has(q.id)) problems.push(`escouade ${q.id}: identifiant manquant ou dupliqué`);
    ids.add(q.id);
    if (!kinds[q.kind]) problems.push(`escouade ${q.id}: type inconnu`);
  }
  for (const r of rivals) {
    if (!objectiveIds.has(r.post)) problems.push(`escouade ${r.id}: poste inconnu`);
    if (r.role !== "garrison" && r.role !== "mobile") problems.push(`escouade ${r.id}: rôle inconnu`);
  }
  for (const r of reinforcements) {
    if (r.side === "ally" ? !(int(r.afterObjectives) && (r.afterObjectives as number) >= 1) : r.side === "rival" ? !nonNeg(r.atSeconds) : true) problems.push(`renfort ${r.id}: déclencheur invalide`);
  }
  const u = c.unarmed;
  if (!u || !u.label || !Array.isArray(u.posts) || u.posts.some(id => !objectiveIds.has(id)) || !int(u.min) || !int(u.max) || u.min < 0 || u.max < u.min
    || !nonNeg(u.offset) || !pos(u.dangerCloseRange) || !pos(u.evacuationIntervalSeconds) || !pos(u.evacuationTriggerRange)) problems.push("unarmed: valeurs invalides");
  const ai = c.ai;
  if (!ai || !pos(ai.decisionSeconds) || !nonNeg(ai.probeAtSeconds) || !(ai.flankAtSeconds >= ai.probeAtSeconds) || !(ai.counterAttackAtSeconds >= ai.flankAtSeconds)
    || !int(ai.counterAttackAtObjectives) || !unit(ai.probeRetreatHpFraction) || !pos(ai.garrisonLeash) || AI_PHASES.some(ph => !ai.phaseLabels?.[ph]))
    problems.push("ai: seuils croissants et libellés de phase requis");
  if (!c.retreat || !pos(c.retreat.graceSeconds)) problems.push("retreat: graceSeconds positif requis");
  if (!int(c.controlGroups) || (c.controlGroups as number) < 1 || (c.controlGroups as number) > 9) problems.push("controlGroups entier entre 1 et 9");
  if (!Array.isArray(c.honourCode) || c.honourCode.length === 0) problems.push("honourCode requis");
  return problems;
}

/** Validated gameplay data from `app/game/data/clanWarCommandV1.json`. Throws at load if the data is broken. */
export const COMMAND_CONFIG_V1: CommandConfigV1 = (() => {
  const problems = validateCommandConfigV1(commandData);
  if (problems.length) throw new Error("clanWarCommandV1.json invalide : " + problems.join(" ; "));
  return commandData as unknown as CommandConfigV1;
})();

/* ------------------------------------------------------------------- rng */

function mulberryNext(stateIn: number): [number, number] {
  const state = (stateIn + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, state];
}

/** Seeded generator (mulberry32) returning values in [0, 1). Same seed, same sequence. */
export function createCommandRngV1(seed: number): CommandRandomV1 {
  let state = seed >>> 0;
  return () => { const [value, next] = mulberryNext(state); state = next; return value; };
}

const round = (v: number) => Math.round(v * 1000) / 1000;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const dist = (a: CommandPointV1, b: CommandPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const seedOf = (seed: number) => (Number.isFinite(seed) ? Math.trunc(seed) : 0) >>> 0;

/* ------------------------------------------------------------------- map */

const mapCache = new WeakMap<CommandConfigV1, Map<number, CommandMapV1>>();

/** Generates (and memoises) the field of a seed: ridges cut by chokepoints, cover, heights and objectives. */
export function commandMapV1(seed: number, config: CommandConfigV1 = COMMAND_CONFIG_V1): CommandMapV1 {
  const key = seedOf(seed);
  let perConfig = mapCache.get(config);
  if (!perConfig) { perConfig = new Map(); mapCache.set(config, perConfig); }
  const cached = perConfig.get(key);
  if (cached) return cached;
  const roll = createCommandRngV1(key ^ 0x51ed270b);
  const mc = config.map;
  const W = mc.width, H = mc.height;
  const cells: number[] = new Array(W * H).fill(0);
  const blob = (code: number) => {
    const cx = 5 + roll() * (W - 10), cy = 1 + roll() * (H - 2);
    const r = mc.patchRadiusMin + roll() * (mc.patchRadiusMax - mc.patchRadiusMin);
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++)
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + roll() * 0.7 <= r) cells[y * W + x] = code;
  };
  for (let i = 0; i < mc.coverPatches; i++) blob(1);
  for (let i = 0; i < mc.heightPatches; i++) blob(2);
  const ridgeX: number[] = [];
  const gaps: CommandMapV1["gaps"] = [];
  mc.ridgeFractions.forEach((fraction, ridge) => {
    const x0 = Math.round(W * fraction) + Math.floor(roll() * 3) - 1;
    ridgeX.push(x0);
    let cx = x0;
    for (let y = 0; y < H; y++) {
      if (y % 4 === 3) cx = clamp(cx + Math.floor(roll() * 3) - 1, x0 - 1, x0 + 1);
      for (let t = 0; t < mc.ridgeThickness; t++) cells[y * W + cx + t] = ROCK;
    }
    const band = H / mc.gapsPerRidge;
    for (let g = 0; g < mc.gapsPerRidge; g++) {
      const start = Math.floor(g * band + 1 + roll() * Math.max(0, band - mc.gapWidth - 2));
      for (let y = start; y < start + mc.gapWidth && y < H; y++)
        for (let x = x0 - 1; x <= x0 + mc.ridgeThickness; x++) cells[y * W + x] = 3;
      gaps.push({ ridge, x: x0 + mc.ridgeThickness / 2, y: start + mc.gapWidth / 2 });
    }
  });
  const last = ridgeX[ridgeX.length - 1] + mc.ridgeThickness;
  const first = ridgeX[0] + mc.ridgeThickness;
  const midX = ridgeX.length > 1 ? (first + ridgeX[1]) / 2 : (first + W) / 2;
  const farX = () => clamp(last + 3 + roll() * Math.max(1, W - last - 9), last + 2.5, W - 5.5);
  const objectives: Record<string, CommandPointV1> = {};
  for (const o of config.objectives) {
    if (o.role === "allyCamp") objectives[o.id] = { x: 2.5, y: Math.floor(H / 2) + 0.5 };
    else if (o.role === "rivalCamp") objectives[o.id] = { x: W - 2.5, y: Math.floor(H / 2) + 0.5 };
    else if (o.zone === "mid") objectives[o.id] = { x: Math.floor(midX) + 0.5, y: Math.floor(H * (0.3 + roll() * 0.4)) + 0.5 };
    else if (o.zone === "north") objectives[o.id] = { x: Math.floor(farX()) + 0.5, y: Math.floor(3 + roll() * (H * 0.3 - 3)) + 0.5 };
    else objectives[o.id] = { x: Math.floor(farX()) + 0.5, y: Math.floor(H - 4 - roll() * (H * 0.3 - 3)) + 0.5 };
  }
  for (const point of Object.values(objectives))
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (Math.hypot(x + 0.5 - point.x, y + 0.5 - point.y) <= mc.clearRadius) cells[y * W + x] = 0;
  const map: CommandMapV1 = { width: W, height: H, cells, ridgeX, gaps, objectives };
  perConfig.set(key, map);
  return map;
}

const codeAt = (map: CommandMapV1, x: number, y: number) => {
  const cx = Math.floor(x), cy = Math.floor(y);
  return cx < 0 || cy < 0 || cx >= map.width || cy >= map.height ? ROCK : map.cells[cy * map.width + cx];
};
/** Terrain under a map position (outside the field counts as rock). */
export function commandTerrainAtV1(map: CommandMapV1, x: number, y: number): CommandTerrainV1 { return COMMAND_TERRAINS_V1[codeAt(map, x, y)]; }
const passable = (map: CommandMapV1, x: number, y: number) => codeAt(map, x, y) !== ROCK;

/** True when no rock stands strictly between the two points (line of sight / straight walk). */
export function commandLineClearV1(map: CommandMapV1, x0: number, y0: number, x1: number, y1: number, includeEnd = false): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.ceil(d / 0.4);
  for (let i = 1; i < steps; i++) if (codeAt(map, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps) === ROCK) return false;
  return !includeEnd || codeAt(map, x1, y1) !== ROCK;
}

function nearestPassable(map: CommandMapV1, x: number, y: number): CommandPointV1 {
  x = clamp(x, 0.5, map.width - 0.5); y = clamp(y, 0.5, map.height - 0.5);
  if (passable(map, x, y)) return { x, y };
  for (let r = 1; r < Math.max(map.width, map.height); r++)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const cx = Math.floor(x) + dx, cy = Math.floor(y) + dy;
      if (passable(map, cx, cy)) return { x: cx + 0.5, y: cy + 0.5 };
    }
  return { x, y };
}

/** A* over the cell grid (8 directions, no corner cutting, terrain cost), smoothed. Ends on the exact target. */
export function commandFindPathV1(map: CommandMapV1, config: CommandConfigV1, sx: number, sy: number, tx: number, ty: number): CommandPointV1[] {
  const goal = nearestPassable(map, tx, ty);
  if (commandLineClearV1(map, sx, sy, goal.x, goal.y, true)) return [goal];
  const W = map.width, H = map.height;
  const start = clamp(Math.floor(sy), 0, H - 1) * W + clamp(Math.floor(sx), 0, W - 1);
  const end = Math.floor(goal.y) * W + Math.floor(goal.x);
  const cost = new Float64Array(W * H).fill(Infinity);
  const from = new Int32Array(W * H).fill(-1);
  const closed = new Uint8Array(W * H);
  const mul = COMMAND_TERRAINS_V1.map(id => config.terrain[id].moveMul || 1);
  const open: number[] = [start];
  cost[start] = 0;
  const h = (i: number) => Math.hypot((i % W) - (end % W), Math.floor(i / W) - Math.floor(end / W));
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]] + h(open[i]) < cost[open[best]] + h(open[best])) best = i;
    const current = open.splice(best, 1)[0];
    if (current === end) break;
    if (closed[current]) continue;
    closed[current] = 1;
    const cx = current % W, cy = Math.floor(current / W);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = ny * W + nx;
      if (map.cells[n] === ROCK || closed[n]) continue;
      if (dx && dy && (map.cells[cy * W + nx] === ROCK || map.cells[ny * W + cx] === ROCK)) continue;
      const g = cost[current] + (dx && dy ? 1.4142 : 1) / mul[map.cells[n]];
      if (g < cost[n]) { cost[n] = g; from[n] = current; open.push(n); }
    }
  }
  if (from[end] < 0) return [];
  const raw: CommandPointV1[] = [goal];
  for (let i = from[end]; i >= 0 && i !== start; i = from[i]) raw.push({ x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5 });
  raw.reverse();
  const path: CommandPointV1[] = [];
  let at: CommandPointV1 = { x: sx, y: sy };
  let index = 0;
  while (index < raw.length) {
    let reach = index;
    for (let j = raw.length - 1; j > index; j--) if (commandLineClearV1(map, at.x, at.y, raw[j].x, raw[j].y, true)) { reach = j; break; }
    path.push(raw[reach]);
    at = raw[reach];
    index = reach + 1;
  }
  return path;
}

const SPREAD: readonly [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [2, -1], [-2, -1]];
function spread(map: CommandMapV1, x: number, y: number, count: number): CommandPointV1[] {
  const centre = nearestPassable(map, x, y);
  const out: CommandPointV1[] = [];
  for (const [dx, dy] of SPREAD) {
    if (out.length >= count) break;
    const px = centre.x + dx * 1.1, py = centre.y + dy * 1.1;
    if (px > 0.3 && py > 0.3 && px < map.width - 0.3 && py < map.height - 0.3 && passable(map, px, py)) out.push({ x: px, y: py });
  }
  while (out.length < count) out.push(centre);
  return out;
}

/* ----------------------------------------------------------------- setup */

function event(state: CommandStateV1, kind: CommandEventV1["kind"], text: string) {
  state.events.push({ t: round(state.time), kind, text });
  if (state.events.length > MAX_EVENTS) state.events.splice(0, state.events.length - MAX_EVENTS);
}
const clone = (s: CommandStateV1): CommandStateV1 => ({
  ...s,
  squads: s.squads.map(q => ({ ...q, order: { ...q.order }, queue: q.queue.map(o => ({ ...o })), path: q.path.slice(), lastSeen: q.lastSeen ? { ...q.lastSeen } : null })),
  objectives: s.objectives.map(o => ({ ...o })), unarmed: s.unarmed.map(u => ({ ...u })), explored: s.explored.slice(),
  groups: Object.fromEntries(Object.entries(s.groups).map(([k, v]) => [k, v.slice()])), pending: s.pending.slice(),
  ai: { ...s.ai }, honour: { ...s.honour }, fallen: s.fallen.slice(), events: s.events.slice(),
});

function makeSquad(config: CommandConfigV1, id: string, side: CommandSideV1, kindId: string, at: CommandPointV1, role: CommandSquadStateV1["role"], post: string | null): CommandSquadStateV1 {
  const k = config.kinds[kindId];
  return {
    id, side, kind: kindId, label: k.label, unitId: k.unitId, x: at.x, y: at.y,
    hp: k.members * k.memberHp, maxHp: k.members * k.memberHp, memberHp: k.memberHp, morale: config.morale.max, status: "active",
    order: { type: role === "garrison" ? "hold" : "idle", x: at.x, y: at.y, targetId: null }, queue: [], path: [], chasing: false, repathAt: 0,
    cloaked: false, energy: config.cloak.energyMax, seen: false, lastSeen: null,
    engaged: false, targetId: null, heldFire: false, lastHitAt: -999, revealedUntil: -1,
    role, post, aiGoal: "", rallyAt: null, facing: side === "ally" ? 1 : -1,
  };
}

/** Creates the opening state of a field battle. The seed fixes the map, the unarmed head-count and every later roll. */
export function createCommandStateV1(seed: number, config: CommandConfigV1 = COMMAND_CONFIG_V1): CommandStateV1 {
  const map = commandMapV1(seed, config);
  let rngState = seedOf(seed);
  const roll = () => { const [v, n] = mulberryNext(rngState); rngState = n; return v; };
  const campId = config.objectives.find(o => o.role === "allyCamp")!.id;
  const campSpots = spread(map, map.objectives[campId].x + 1.2, map.objectives[campId].y, config.allies.length);
  const squads = config.allies.map((a, i) => makeSquad(config, a.id, "ally", a.kind, campSpots[i], "player", null));
  const perPost = new Map<string, number>();
  for (const r of config.rivals) {
    const n = perPost.get(r.post) ?? 0;
    perPost.set(r.post, n + 1);
    const spots = spread(map, map.objectives[r.post].x, map.objectives[r.post].y, n + 1);
    squads.push(makeSquad(config, r.id, "rival", r.kind, spots[n], r.role, r.post));
  }
  const unarmed: CommandUnarmedStateV1[] = config.unarmed.posts.map(post => {
    const at = nearestPassable(map, map.objectives[post].x + config.unarmed.offset, map.objectives[post].y + config.unarmed.offset * 0.5);
    return { id: "desarmes-" + post, post, x: at.x, y: at.y, count: config.unarmed.min + Math.floor(roll() * (config.unarmed.max - config.unarmed.min + 1)), timer: 0 };
  });
  const state: CommandStateV1 = {
    version: 1, seed, rngState, tick: 0, time: 0, outcome: null, outcomeReason: null, squads,
    objectives: config.objectives.map(o => ({ id: o.id, role: o.role, label: o.label, x: map.objectives[o.id].x, y: map.objectives[o.id].y, owner: o.owner, capturer: null, progress: 0 })),
    unarmed, explored: new Array(map.width * map.height).fill(0),
    groups: {}, pending: config.reinforcements.map(r => r.id),
    ai: { phase: "tenir", nextDecisionAt: 0, probeId: null },
    retreatAt: null, honour: { spared: 0, refusedShots: 0, refusedOrders: 0, cloakDrops: 0, unarmedHarmed: 0, routedStruck: 0, leftBehind: 0 },
    fallen: [], adversariesDown: 0, events: [],
  };
  event(state, "info", "Le parti de guerre quitte le camp. Prenez les trois objectifs avant l'arrivée de la colonne rivale.");
  perceive(state, map, config, true);
  return state;
}

/* ------------------------------------------------------------ perception */

const onField = (q: CommandSquadStateV1) => q.status === "active" || q.status === "routed";
const visionOf = (map: CommandMapV1, config: CommandConfigV1, q: CommandSquadStateV1) =>
  config.kinds[q.kind].vision + config.terrain[commandTerrainAtV1(map, q.x, q.y)].visionBonus;

function sees(map: CommandMapV1, config: CommandConfigV1, time: number, viewer: CommandSquadStateV1, target: CommandSquadStateV1): boolean {
  const d = dist(viewer, target);
  if (d > visionOf(map, config, viewer)) return false;
  if (target.cloaked && d > config.perception.detectCloakRange) return false;
  if (d > config.perception.concealRange && target.revealedUntil < time && commandTerrainAtV1(map, target.x, target.y) === "cover") return false;
  return commandLineClearV1(map, viewer.x, viewer.y, target.x, target.y);
}

function markVisible(map: CommandMapV1, config: CommandConfigV1, squads: CommandSquadStateV1[], out: number[], onlyUnset: boolean) {
  for (const q of squads) {
    if (q.side !== "ally" || !onField(q)) continue;
    const r = visionOf(map, config, q);
    for (let y = Math.max(0, Math.floor(q.y - r)); y <= Math.min(map.height - 1, Math.floor(q.y + r)); y++)
      for (let x = Math.max(0, Math.floor(q.x - r)); x <= Math.min(map.width - 1, Math.floor(q.x + r)); x++) {
        const i = y * map.width + x;
        if (onlyUnset && out[i]) continue;
        if (Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) <= r && commandLineClearV1(map, q.x, q.y, x + 0.5, y + 0.5)) out[i] = 1;
      }
  }
}

function perceive(s: CommandStateV1, map: CommandMapV1, config: CommandConfigV1, fog: boolean) {
  for (const target of s.squads) {
    if (!onField(target)) { target.seen = false; continue; }
    target.seen = s.squads.some(viewer => viewer.side !== target.side && onField(viewer) && sees(map, config, s.time, viewer, target));
    if (target.seen) target.lastSeen = { x: round(target.x), y: round(target.y), t: s.time };
  }
  if (fog) markVisible(map, config, s.squads, s.explored, true);
}

/** Cells currently in sight of the player's squads (1) or under fog (0). Row-major, like `explored`. */
export function commandVisibleCellsV1(state: CommandStateV1, config: CommandConfigV1 = COMMAND_CONFIG_V1): number[] {
  const map = commandMapV1(state.seed, config);
  const out: number[] = new Array(map.width * map.height).fill(0);
  markVisible(map, config, state.squads, out, false);
  return out;
}

/* ---------------------------------------------------------------- orders */

function setOrder(map: CommandMapV1, config: CommandConfigV1, q: CommandSquadStateV1, type: CommandOrderTypeV1, x: number, y: number, targetId: string | null = null) {
  q.order = { type, x: round(x), y: round(y), targetId };
  q.queue = [];
  q.chasing = false;
  q.repathAt = 0;
  q.path = type === "move" || type === "attackMove" || type === "retreat" ? commandFindPathV1(map, config, q.x, q.y, x, y) : [];
}

const homeOf = (s: CommandStateV1, side: CommandSideV1) => s.objectives.find(o => o.role === (side === "ally" ? "allyCamp" : "rivalCamp"))!;
const fieldObjectives = (s: CommandStateV1) => s.objectives.filter(o => o.role === "field");

/** Applies one order of the war chief. A refused command returns `accepted: false` and a French reason. */
export function applyCommandV1(stateIn: CommandStateV1, command: CommandCommandV1, config: CommandConfigV1 = COMMAND_CONFIG_V1): CommandCommandResultV1 {
  const refuse = (message: string, state: CommandStateV1 = stateIn): CommandCommandResultV1 => ({ state, accepted: false, message });
  if (stateIn.outcome) return refuse("La bataille est résolue.");
  const s = clone(stateIn);
  const map = commandMapV1(s.seed, config);
  const done = (message: string): CommandCommandResultV1 => ({ state: s, accepted: true, message });
  if (command.type === "retreatAll") {
    if (s.retreatAt !== null) return refuse("Le repli général est déjà sonné.");
    s.retreatAt = s.time;
    const camp = homeOf(s, "ally");
    for (const q of s.squads) if (q.side === "ally" && q.status === "active") { q.cloaked = false; setOrder(map, config, q, "retreat", camp.x, camp.y); }
    event(s, "warn", "Repli général : toutes les escouades regagnent le camp.");
    return done(`Repli sonné. Les escouades ont ${config.retreat.graceSeconds} s pour regagner le camp ; celles qui restent sur le champ seront comptées abandonnées.`);
  }
  const wanted = Array.isArray(command.squadIds) ? [...new Set(command.squadIds)] : [];
  if (command.type === "group") {
    if (!Number.isInteger(command.slot) || command.slot < 1 || command.slot > config.controlGroups) return refuse("Groupe de commandement inconnu.");
    const ids = wanted.filter(id => s.squads.some(q => q.id === id && q.side === "ally"));
    s.groups[String(command.slot)] = ids;
    return done(ids.length ? `Groupe ${command.slot} : ${ids.length} escouade${ids.length > 1 ? "s" : ""}.` : `Groupe ${command.slot} vidé.`);
  }
  if (s.retreatAt !== null) return refuse("Le repli général est sonné : plus aucun autre ordre.");
  const squads = wanted.map(id => s.squads.find(q => q.id === id)).filter((q): q is CommandSquadStateV1 => !!q && q.side === "ally" && q.status === "active");
  if (!squads.length) return refuse(wanted.some(id => s.squads.some(q => q.id === id && q.side === "ally" && q.status === "routed")) ? "Cette escouade est en déroute : elle n'écoute plus les ordres avant de s'être ralliée au camp." : "Aucune escouade disponible pour cet ordre.");
  const names = squads.length === 1 ? squads[0].label : `${squads.length} escouades`;
  if (command.type === "move" || command.type === "attackMove") {
    if (!Number.isFinite(command.x) || !Number.isFinite(command.y) || command.x < 0 || command.y < 0 || command.x > map.width || command.y > map.height) return refuse("Destination hors du champ de bataille.");
    const spots = spread(map, command.x, command.y, squads.length);
    squads.forEach((q, i) => setOrder(map, config, q, command.type, spots[i].x, spots[i].y));
    if (squads.some(q => !q.path.length && dist(q, q.order) > 0.6)) return refuse("Aucun passage vers cette destination.");
    return done(command.type === "move" ? `${names} : en marche.` : `${names} : avance au contact.`);
  }
  if (command.type === "attack") {
    const target = s.squads.find(q => q.id === command.targetId && q.side === "rival");
    if (!target || target.status === "down" || target.status === "yielded") return refuse("Cible inconnue.");
    if (target.status === "routed") {
      s.honour.refusedOrders += 1;
      event(s, "honour", `Ordre refusé : ${target.label} est en déroute. Le code interdit de frapper qui rompt le combat.`);
      return refuse("Le code interdit de frapper un adversaire en déroute.", s);
    }
    if (!target.seen) return refuse("Cible hors de vue.");
    for (const q of squads) setOrder(map, config, q, "attackMove", target.x, target.y, target.id);
    return done(`${names} : sus à ${target.label}.`);
  }
  if (command.type === "hold") {
    for (const q of squads) setOrder(map, config, q, "hold", q.x, q.y);
    return done(`${names} : tient la position.`);
  }
  if (command.type === "cloak") {
    const able = squads.filter(q => config.kinds[q.kind].canCloak);
    if (!able.length) return refuse("Cette escouade ne porte pas de camouflage.");
    if (!command.on) { for (const q of able) q.cloaked = false; return done(`${names} : camouflage coupé.`); }
    const ready = able.filter(q => q.energy >= config.cloak.minEnergyToActivate && !q.engaged);
    if (!ready.length) return refuse(able.some(q => q.engaged) ? "Impossible de se camoufler au contact." : "Énergie de camouflage insuffisante.");
    for (const q of ready) q.cloaked = true;
    return done(`${ready.length === 1 ? ready[0].label : ready.length + " escouades"} : camouflage actif (ne capture pas, tombe au contact).`);
  }
  if (command.type === "retreat") {
    const camp = homeOf(s, "ally");
    for (const q of squads) { q.cloaked = false; setOrder(map, config, q, "retreat", camp.x, camp.y); }
    return done(`${names} : repli vers le camp.`);
  }
  return refuse("Ordre inconnu.");
}

/* ------------------------------------------------------------------ rival */

function aiOrder(map: CommandMapV1, config: CommandConfigV1, q: CommandSquadStateV1, goal: string, type: CommandOrderTypeV1, x: number, y: number, via?: CommandPointV1) {
  const arrived = q.order.type === "idle" && dist(q, { x, y }) > 2.5;
  if (q.aiGoal === goal && !arrived) return;
  q.aiGoal = goal;
  if (via) {
    setOrder(map, config, q, "move", via.x, via.y);
    q.queue = [{ type, x, y, targetId: null }];
  } else setOrder(map, config, q, type, x, y);
  if (type === "attackMove" && config.kinds[q.kind].canCloak && q.energy >= config.cloak.energyMax * 0.8 && !q.engaged) q.cloaked = true;
}

function flankGap(map: CommandMapV1, q: CommandSquadStateV1, target: CommandPointV1): CommandPointV1 | undefined {
  let ridge = -1;
  map.ridgeX.forEach((x, i) => { if (x > Math.min(q.x, target.x) && x < Math.max(q.x, target.x) && (ridge < 0 || Math.abs(x - target.x) < Math.abs(map.ridgeX[ridge] - target.x))) ridge = i; });
  if (ridge < 0) return undefined;
  const gaps = map.gaps.filter(g => g.ridge === ridge).sort((a, b) => Math.abs(b.y - target.y) - Math.abs(a.y - target.y));
  return gaps[0] ? { x: gaps[0].x + 0.5, y: gaps[0].y } : undefined;
}

function commandRival(s: CommandStateV1, map: CommandMapV1, config: CommandConfigV1) {
  const ai = config.ai;
  const fields = fieldObjectives(s);
  const allyHeld = fields.filter(o => o.owner === "ally");
  let wanted: CommandAiPhaseV1 = "tenir";
  if (s.time >= ai.probeAtSeconds) wanted = "sonde";
  if (s.time >= ai.flankAtSeconds || allyHeld.length >= 1) wanted = "flanc";
  if (s.time >= ai.counterAttackAtSeconds || allyHeld.length >= ai.counterAttackAtObjectives) wanted = "contre-attaque";
  if (AI_PHASES.indexOf(wanted) > AI_PHASES.indexOf(s.ai.phase)) {
    s.ai.phase = wanted;
    event(s, "warn", `Le chef rival change de posture : ${ai.phaseLabels[wanted].toLowerCase()}.`);
  }
  const phase = s.ai.phase;
  const bivouac = homeOf(s, "rival");
  const camp = homeOf(s, "ally");
  const seenAllies = s.squads.filter(q => q.side === "ally" && q.status === "active" && q.seen);
  const rivals = s.squads.filter(q => q.side === "rival" && q.status === "active");
  for (const g of rivals) {
    if (g.role !== "garrison") continue;
    const post = s.objectives.find(o => o.id === g.post)!;
    if (post.owner === "ally") { g.role = "mobile"; continue; }
    const threat = seenAllies.filter(a => dist(a, post) <= ai.garrisonLeash).sort((a, b) => dist(a, g) - dist(b, g) || a.id.localeCompare(b.id))[0];
    if (threat) aiOrder(map, config, g, "def:" + threat.id + ":" + Math.round(threat.x / 2) + ":" + Math.round(threat.y / 2), "attackMove", threat.x, threat.y);
    else if (dist(g, post) > 2) aiOrder(map, config, g, "post", "move", post.x, post.y);
    else if (g.order.type !== "hold" && g.order.type !== "move") { g.aiGoal = "hold"; setOrder(map, config, g, "hold", g.x, g.y); }
  }
  const mobiles = rivals.filter(q => q.role === "mobile").sort((a, b) => a.id.localeCompare(b.id));
  const nearestHeld = allyHeld.slice().sort((a, b) => dist(a, bivouac) - dist(b, bivouac) || a.id.localeCompare(b.id))[0];
  const open = fields.filter(o => o.owner !== "rival").sort((a, b) => dist(a, bivouac) - dist(b, bivouac) || a.id.localeCompare(b.id))[0];
  const target = nearestHeld ?? open ?? (phase === "contre-attaque" ? camp : fields[0]);
  const stage = (q: CommandSquadStateV1) => aiOrder(map, config, q, "stage", "move", bivouac.x - 1.5, bivouac.y);
  if (phase === "tenir") { mobiles.forEach(stage); return; }
  if (phase === "sonde") {
    let probe = mobiles.find(q => q.id === s.ai.probeId);
    if (probe && probe.hp / probe.maxHp < ai.probeRetreatHpFraction) { s.ai.probeId = null; probe = undefined; }
    if (!probe) {
      probe = mobiles.filter(q => q.hp / q.maxHp >= ai.probeRetreatHpFraction)
        .sort((a, b) => config.kinds[b.kind].mobility - config.kinds[a.kind].mobility || a.id.localeCompare(b.id))[0];
      s.ai.probeId = probe?.id ?? null;
    }
    const known = seenAllies.slice().sort((a, b) => dist(a, bivouac) - dist(b, bivouac) || a.id.localeCompare(b.id))[0];
    const goal = known ? { id: "seen:" + Math.round(known.x / 3) + ":" + Math.round(known.y / 3), x: known.x, y: known.y } : { id: (open ?? fields[0]).id, x: (open ?? fields[0]).x, y: (open ?? fields[0]).y };
    for (const q of mobiles) {
      if (q === probe) aiOrder(map, config, q, "probe:" + goal.id, "attackMove", goal.x, goal.y);
      else stage(q);
    }
    return;
  }
  mobiles.forEach((q, i) => {
    const flank = phase === "flanc" && i % 2 === 0 ? flankGap(map, q, target) : undefined;
    aiOrder(map, config, q, phase + ":" + target.id + (flank ? ":flanc" : ""), "attackMove", target.x, target.y, flank);
  });
}

/* ------------------------------------------------------------------ step */

function moveAlong(map: CommandMapV1, q: CommandSquadStateV1, budget: number) {
  while (budget > 1e-6 && q.path.length) {
    const next = q.path[0];
    const d = Math.hypot(next.x - q.x, next.y - q.y);
    if (d <= budget) { q.x = next.x; q.y = next.y; q.path.shift(); budget -= d; continue; }
    const nx = q.x + ((next.x - q.x) / d) * budget, ny = q.y + ((next.y - q.y) / d) * budget;
    if (!passable(map, nx, ny)) { q.path = []; break; }
    if (Math.abs(next.x - q.x) > 0.05) q.facing = next.x > q.x ? 1 : -1;
    q.x = nx; q.y = ny;
    budget = 0;
  }
}

/** Head-count still standing in a squad. */
export function commandMembersV1(squad: Pick<CommandSquadStateV1, "hp" | "memberHp">): number { return Math.max(0, Math.ceil(squad.hp / squad.memberHp)); }
/** Seconds before the rival relief column ends the battle. */
export function commandTimeLeftV1(state: CommandStateV1, config: CommandConfigV1 = COMMAND_CONFIG_V1): number { return Math.max(0, config.timeLimitSeconds - state.time); }
/** Weapon range of a squad where it stands, in cells. */
export function commandRangeV1(state: CommandStateV1, squad: CommandSquadStateV1, config: CommandConfigV1 = COMMAND_CONFIG_V1): number {
  const k = config.kinds[squad.kind];
  if (k.range <= 2) return config.stats.contactRange;
  return k.range * config.stats.rangeScale + config.terrain[commandTerrainAtV1(commandMapV1(state.seed, config), squad.x, squad.y)].rangeBonus;
}
/** Result handed to the campaign: outcome and dishonour (own squads left behind in a general retreat). */
export function commandResultV1(state: CommandStateV1): { outcome: CommandOutcomeV1; dishonour: number } | null {
  return state.outcome ? { outcome: state.outcome, dishonour: state.honour.unarmedHarmed + state.honour.routedStruck + state.honour.leftBehind } : null;
}
/** Controllable player squads inside a map-space rectangle (box selection). */
export function commandSquadsInBoxV1(state: CommandStateV1, x0: number, y0: number, x1: number, y1: number): string[] {
  const [ax, bx] = x0 < x1 ? [x0, x1] : [x1, x0];
  const [ay, by] = y0 < y1 ? [y0, y1] : [y1, y0];
  return state.squads.filter(q => q.side === "ally" && q.status === "active" && q.x >= ax && q.x <= bx && q.y >= ay && q.y <= by).map(q => q.id);
}
/** Nearest squad to a map point within `radius` (tap selection). Rivals must be in sight. */
export function commandSquadAtV1(state: CommandStateV1, x: number, y: number, radius: number, side: CommandSideV1 = "ally"): string | null {
  let best: string | null = null, bestD = radius;
  for (const q of state.squads) {
    if (q.side !== side || !onField(q) || (side === "rival" && !q.seen)) continue;
    const d = Math.hypot(q.x - x, q.y - y);
    if (d <= bestD) { bestD = d; best = q.id; }
  }
  return best;
}

function finish(s: CommandStateV1, outcome: CommandOutcomeV1, reason: string) {
  s.outcome = outcome;
  s.outcomeReason = reason;
  event(s, outcome === "victory" ? "good" : "warn", reason);
}

/**
 * Advances the battle by one fixed tick. `rand` (optional) replaces the
 * state's own generator for the combat rolls and leaves `rngState` untouched.
 */
export function stepCommandV1(stateIn: CommandStateV1, config: CommandConfigV1 = COMMAND_CONFIG_V1, rand?: CommandRandomV1): CommandStateV1 {
  if (stateIn.outcome) return stateIn;
  const s = clone(stateIn);
  const map = commandMapV1(s.seed, config);
  const dt = config.tickSeconds;
  const st = config.stats;
  const roll = rand ?? (() => { const [v, n] = mulberryNext(s.rngState); s.rngState = n; return v; });
  s.tick += 1;
  s.time = round(s.tick * dt);
  const camp = homeOf(s, "ally"), bivouac = homeOf(s, "rival");

  // Reinforcements.
  const heldNow = fieldObjectives(s).filter(o => o.owner === "ally").length;
  for (const r of config.reinforcements) {
    if (!s.pending.includes(r.id)) continue;
    const due = r.side === "ally" ? heldNow >= (r.afterObjectives ?? 1) : s.time >= (r.atSeconds ?? 0);
    if (!due || (r.side === "ally" && s.retreatAt !== null)) continue;
    s.pending = s.pending.filter(id => id !== r.id);
    const home = r.side === "ally" ? camp : bivouac;
    const at = spread(map, home.x + (r.side === "ally" ? 1.2 : -1.2), home.y + 1.2, 1)[0];
    s.squads.push(makeSquad(config, r.id, r.side, r.kind, at, r.side === "ally" ? "player" : "mobile", r.side === "ally" ? null : bivouac.id));
    if (r.side === "ally") event(s, "good", `Renfort arrivé au camp : ${config.kinds[r.kind].label}.`);
    else event(s, "warn", "Une colonne rivale rejoint le bivouac adverse.");
  }

  perceive(s, map, config, s.tick % 2 === 1);
  if (s.time >= s.ai.nextDecisionAt) { s.ai.nextDecisionAt = round(s.time + config.ai.decisionSeconds); commandRival(s, map, config); }

  // Behaviour: target choice, fire, movement.
  const damage = new Map<string, number>();
  for (const q of s.squads) {
    q.engaged = false;
    if (q.status === "routed") {
      const home = q.side === "ally" ? camp : bivouac;
      if (!q.path.length && dist(q, home) > 1.4) q.path = commandFindPathV1(map, config, q.x, q.y, home.x, home.y);
      const k = config.kinds[q.kind];
      moveAlong(map, q, (st.speedBase + k.mobility * st.speedPerMobility) * config.terrain[commandTerrainAtV1(map, q.x, q.y)].moveMul * config.morale.routSpeedMul * dt);
      continue;
    }
    if (q.status !== "active") continue;
    const k = config.kinds[q.kind];
    const terrain = config.terrain[commandTerrainAtV1(map, q.x, q.y)];
    const speed = (st.speedBase + k.mobility * st.speedPerMobility) * terrain.moveMul;
    const range = k.range <= 2 ? st.contactRange : k.range * st.rangeScale + terrain.rangeBonus;
    let target: CommandSquadStateV1 | null = null;
    if (q.order.type !== "move" && q.order.type !== "retreat") {
      const acquire = q.order.type === "attackMove" ? Math.max(range, st.aggroRange) : range;
      const focus = q.order.targetId ? s.squads.find(f => f.id === q.order.targetId && f.status === "active" && f.seen) : undefined;
      if (focus) target = focus;
      else {
        if (q.order.targetId) q.order.targetId = null;
        let bestD = acquire;
        // Routed squads and unarmed people are never candidates: only active, visible adversaries.
        for (const f of s.squads) {
          if (f.side === q.side || f.status !== "active" || !f.seen) continue;
          const d = dist(q, f);
          if (d <= bestD) { bestD = d; target = f; }
        }
      }
    }
    if (!target) {
      q.heldFire = false;
      q.targetId = null;
      if (q.chasing) { q.chasing = false; q.path = commandFindPathV1(map, config, q.x, q.y, q.order.x, q.order.y); }
    } else {
      const d = dist(q, target);
      const contact = d <= st.contactRange;
      let fire = d <= range && commandLineClearV1(map, q.x, q.y, target.x, target.y);
      if (q.cloaked) {
        if (contact) {
          q.cloaked = false;
          if (q.side === "ally") { s.honour.cloakDrops += 1; event(s, "honour", `${q.label} : le camouflage tombe au contact, armes égales.`); }
        } else fire = false;
      }
      const dangerClose = fire && !contact && s.unarmed.some(u => u.count > 0 && dist(u, target!) <= config.unarmed.dangerCloseRange);
      if (dangerClose) {
        fire = false;
        if (!q.heldFire) {
          q.heldFire = true;
          if (q.side === "ally") { s.honour.refusedShots += 1; event(s, "honour", `${q.label} retient son tir : des désarmés se tiennent près de la cible.`); }
        }
      } else if (fire || contact) q.heldFire = false;
      q.targetId = target.id;
      if (fire) {
        q.engaged = true;
        q.revealedUntil = round(s.time + config.perception.revealSeconds);
        if (Math.abs(target.x - q.x) > 0.05) q.facing = target.x > q.x ? 1 : -1;
        const tk = config.kinds[target.kind];
        const dps = k.attack * st.attackScale * (commandMembersV1(q) / k.members) * (contact && k.role === "ranged" ? st.rangedInMeleeMul : 1);
        const dealt = dps * dt * (st.defenceK / (st.defenceK + tk.defense)) * config.terrain[commandTerrainAtV1(map, target.x, target.y)].damageTakenMul
          * (target.order.type === "hold" ? st.holdDamageTakenMul : 1) * (1 + (roll() * 2 - 1) * st.variance);
        damage.set(target.id, (damage.get(target.id) ?? 0) + dealt);
        continue;
      }
      if (q.order.type === "attackMove") {
        if (!q.chasing || s.time >= q.repathAt) {
          q.chasing = true;
          q.repathAt = round(s.time + st.chaseRepathSeconds);
          q.path = commandFindPathV1(map, config, q.x, q.y, target.x, target.y);
        }
      }
    }
    if (q.order.type === "hold" || q.order.type === "idle") continue;
    moveAlong(map, q, speed * dt);
    if (!q.path.length && !q.chasing) {
      if (q.order.type === "retreat") {
        if (dist(q, q.side === "ally" ? camp : bivouac) <= config.capture.radius && q.side === "ally") {
          q.status = "withdrawn";
          event(s, "info", `${q.label} a regagné le camp et quitte le champ.`);
        }
      } else if (q.queue.length) {
        const next = q.queue.shift()!;
        const rest = q.queue;
        setOrder(map, config, q, next.type, next.x, next.y, next.targetId);
        q.queue = rest;
      } else q.order = { ...q.order, type: "idle" };
    }
  }

  // Soft separation between squads of the same side.
  if (st.separation > 0) for (let i = 0; i < s.squads.length; i++) for (let j = i + 1; j < s.squads.length; j++) {
    const a = s.squads[i], b = s.squads[j];
    if (a.side !== b.side || a.status !== "active" || b.status !== "active") continue;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d >= st.separation) continue;
    const angle = d > 1e-4 ? Math.atan2(b.y - a.y, b.x - a.x) : (i * 2.399) % (Math.PI * 2);
    const push = Math.min(st.separationPushPerSecond * dt, (st.separation - d) / 2);
    const ax = a.x - Math.cos(angle) * push, ay = a.y - Math.sin(angle) * push, bx = b.x + Math.cos(angle) * push, by = b.y + Math.sin(angle) * push;
    if (a.order.type !== "hold" && a.order.type !== "retreat" && passable(map, ax, ay)) { a.x = ax; a.y = ay; }
    if (b.order.type !== "hold" && b.order.type !== "retreat" && passable(map, bx, by)) { b.x = bx; b.y = by; }
  }

  // Damage, morale, rout.
  const mo = config.morale;
  for (const q of s.squads) {
    if (q.status !== "active") continue;
    const k = config.kinds[q.kind];
    const dealt = damage.get(q.id) ?? 0;
    if (dealt > 0) {
      q.hp = round(q.hp - dealt);
      q.lastHitAt = s.time;
      q.morale = round(q.morale - (dealt / q.maxHp) * mo.damageMul * k.resolve * (q.order.type === "hold" ? mo.holdLossMul : 1));
    } else if (s.time - q.lastHitAt > mo.calmSeconds && q.morale < mo.max) q.morale = round(Math.min(mo.max, q.morale + mo.regenPerSecond * dt));
    if (q.hp <= 0) {
      q.hp = 0; q.status = "down"; q.cloaked = false; q.path = []; q.seen = false;
      if (q.side === "ally") { s.fallen.push(q.id); event(s, "warn", `${q.label} est hors de combat.`); }
      else { s.adversariesDown += 1; event(s, "good", `${q.label} adverse : hors de combat.`); }
      for (const other of s.squads) if (other !== q && other.side === q.side && other.status === "active" && dist(other, q) <= mo.allyDownRadius)
        other.morale = round(other.morale - mo.allyDownLoss * config.kinds[other.kind].resolve);
    }
  }
  for (const q of s.squads) {
    if (q.status !== "active" || q.morale > 0) continue;
    q.status = "routed"; q.morale = 0; q.cloaked = false; q.path = []; q.queue = []; q.chasing = false; q.targetId = null; q.rallyAt = null;
    q.order = { type: "retreat", x: q.x, y: q.y, targetId: null };
    event(s, q.side === "ally" ? "warn" : "honour", q.side === "ally" ? `${q.label} rompt le combat et fuit vers le camp.` : `${q.label} adverse rompt le combat : on ne frappe pas qui fuit.`);
  }
  for (const q of s.squads) {
    if (q.status === "active") {
      if (q.cloaked) { q.energy = round(q.energy - config.cloak.drainPerSecond * dt); if (q.energy <= 0) { q.energy = 0; q.cloaked = false; } }
      else if (q.energy < config.cloak.energyMax) q.energy = round(Math.min(config.cloak.energyMax, q.energy + config.cloak.regenPerSecond * dt));
      continue;
    }
    if (q.status !== "routed") continue;
    const home = q.side === "ally" ? camp : bivouac;
    if (dist(q, home) > 1.6) continue;
    if (q.side === "rival") {
      q.status = "yielded"; q.seen = false;
      s.honour.spared += 1;
      event(s, "honour", `${q.label} adverse a quitté le champ, épargnée.`);
    } else if (q.rallyAt === null) q.rallyAt = round(s.time + mo.rallySeconds);
    else if (s.time >= q.rallyAt && s.retreatAt === null) {
      q.status = "active"; q.morale = mo.rallyMorale; q.rallyAt = null;
      q.hp = Math.max(q.hp, round(q.maxHp * mo.rallyHpFraction));
      q.order = { type: "idle", x: q.x, y: q.y, targetId: null };
      event(s, "good", `${q.label} s'est ralliée au camp.`);
    }
  }

  // Unarmed people leave once the fight comes near. They are never hit.
  for (const u of s.unarmed) {
    if (u.count <= 0 || !s.squads.some(q => q.side === "ally" && q.status === "active" && dist(q, u) <= config.unarmed.evacuationTriggerRange)) continue;
    u.timer = round(u.timer + dt);
    if (u.timer >= config.unarmed.evacuationIntervalSeconds) {
      u.timer = 0; u.count -= 1;
      if (u.count === 0) event(s, "honour", `Les désarmés ont quitté ${s.objectives.find(o => o.id === u.post)?.label ?? "le poste"} : le tir y est de nouveau permis.`);
    }
  }

  // Capture.
  for (const o of s.objectives) {
    if (o.role === "rivalCamp") continue;
    const here = (side: CommandSideV1) => s.squads.some(q => q.side === side && q.status === "active" && !q.cloaked && dist(q, o) <= config.capture.radius);
    const ally = here("ally"), rival = here("rival");
    const side: CommandSideV1 | null = ally && !rival ? "ally" : rival && !ally ? "rival" : null;
    if (side && o.owner !== side && !(o.role === "allyCamp" && side === "ally")) {
      if (o.capturer !== side) { o.capturer = side; o.progress = 0; }
      o.progress = round(o.progress + dt);
      if (o.progress >= (o.role === "allyCamp" ? config.capture.campSeconds : config.capture.seconds)) {
        o.owner = side; o.capturer = null; o.progress = 0;
        event(s, side === "ally" ? "good" : "warn", side === "ally" ? `${o.label} est à nous.` : `${o.label} passe au clan rival.`);
      }
    } else if (!ally && !rival || side === o.owner) {
      o.progress = round(Math.max(0, o.progress - config.capture.decayPerSecond * dt));
      if (o.progress === 0) o.capturer = null;
    }
  }

  // Outcome.
  const allies = s.squads.filter(q => q.side === "ally");
  const active = allies.filter(q => q.status === "active");
  const routed = allies.filter(q => q.status === "routed");
  if (s.retreatAt !== null) {
    if (!active.length || s.time >= s.retreatAt + config.retreat.graceSeconds) {
      const left = active.length + routed.filter(q => dist(q, camp) > config.capture.radius).length;
      s.honour.leftBehind = left;
      finish(s, "retreat", left ? `Repli sonné. ${left} escouade${left > 1 ? "s" : ""} abandonnée${left > 1 ? "s" : ""} sur le champ : le clan s'en souviendra.` : "Repli en bon ordre : aucun chasseur laissé derrière.");
    }
    return s;
  }
  const fields = fieldObjectives(s);
  const rivalsLeft = s.squads.some(q => q.side === "rival" && onField(q)) || config.reinforcements.some(r => r.side === "rival" && s.pending.includes(r.id));
  if (camp.owner === "rival") finish(s, "defeat", "Le camp de guerre est tombé aux mains du clan rival.");
  else if (fields.every(o => o.owner === "ally")) finish(s, "victory", "Les trois objectifs sont tenus : le champ est à nous.");
  else if (!rivalsLeft) finish(s, "victory", "Plus un adversaire ne tient le champ.");
  else if (!active.length && !routed.length) {
    if (allies.some(q => q.status === "withdrawn")) finish(s, "retreat", "Le parti de guerre s'est replié au camp.");
    else finish(s, "defeat", "Le parti de guerre est hors de combat.");
  } else if (s.time >= config.timeLimitSeconds) finish(s, "defeat", "La colonne de secours rivale atteint le champ : la bataille est perdue.");
  return s;
}
