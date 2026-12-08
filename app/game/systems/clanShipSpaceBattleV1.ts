import battleData from "../data/clanShipSpaceBattleV1.json";
import {
  CLAN_SHIP_SPACE_ORDERS, actClanShipSpaceEncounter,
  type ClanShipSpaceEncounter, type ClanShipSpaceOrder,
} from "./clanShipSpaceEncounter";

/**
 * Clan Ship — piloted space battle V1.
 *
 * Real-time counterpart of the turn-based order table in
 * `clanShipSpaceEncounter.ts` (same fiction: scan, close the range, disable,
 * board). The player pilots the clan's escort against one hostile ship in a
 * seeded debris field, may board it, and may be boarded.
 *
 * Pure deterministic simulation: every function returns a new state, time is
 * a fixed step (`tickSeconds`) and all randomness comes from the seeded
 * generator stored in the state. All tuning and ship classes live in
 * `data/clanShipSpaceBattleV1.json` (original designs of this game).
 *
 * Rules shared with the rest of the game: the cloak drops when the ship opens
 * fire; escape pods and disabled hulls are never legitimate targets, and each
 * shot against them leaves a dishonour mark in the result.
 *
 * The second half of this module is the bridge to the saved operations state:
 * the save validates an encounter by replaying its order journal, so a
 * real-time result is translated into a legal sequence of existing orders.
 */

export type SpaceBattleConfigV1 = typeof battleData;
export type SpaceBattleEnemyClassV1 = SpaceBattleConfigV1["enemyClasses"][number];
export const SPACE_BATTLE_CONFIG_V1: SpaceBattleConfigV1 = battleData;

/** Hand-off contract consumed by the on-foot boarding level. `hullLeft` is an integer 0–100. */
export type SpaceBattleResultV1 =
  | { outcome: "victory" | "defeat" | "retreat"; dishonour: number; hullLeft: number }
  | { outcome: "boarding-attack"; targetShipClassId: string; seed: number; dishonour: number; hullLeft: number }
  | { outcome: "boarding-defence"; attackerShipClassId: string; seed: number; dishonour: number; hullLeft: number };
export type SpaceBattleBoardingResultV1 = Extract<SpaceBattleResultV1, { seed: number }>;
export type SpaceBattleOutcomeV1 = SpaceBattleResultV1["outcome"];

/** Hostile behaviour states. `disabled` and `destroyed` are terminal for the hull. */
export type SpaceBattleEnemyAiStateV1 = "approach" | "orbit" | "search" | "board" | "flee" | "disabled" | "destroyed";

export interface SpaceBattleInputV1 {
  /** −1 (reverse) … 1 (forward). */ thrust: number;
  /** −1 (port) … 1 (starboard). */ turn: number;
  /** −1 … 1 lateral translation. */ strafe: number;
  firePlasma: boolean; fireLance: boolean;
  /** Held actions. */ scan: boolean; grapple: boolean; retreat: boolean;
  /** Edge-triggered by the shell: true for exactly one step. */ toggleCloak: boolean;
}
export const SPACE_BATTLE_IDLE_INPUT_V1: Readonly<SpaceBattleInputV1> = Object.freeze({
  thrust: 0, turn: 0, strafe: 0, firePlasma: false, fireLance: false, scan: false, grapple: false, retreat: false, toggleCloak: false,
});

export interface SpaceBattlePlayerV1 {
  x: number; y: number; vx: number; vy: number; angle: number;
  hull: number; shield: number; energy: number; lastHitAt: number;
  cloaked: boolean; cloakReadyAt: number; plasmaReadyAt: number; lanceReadyAt: number; lanceFlashUntil: number;
}
export interface SpaceBattleEnemyV1 {
  classId: string; x: number; y: number; vx: number; vy: number; angle: number;
  hull: number; shield: number; lastHitAt: number; state: SpaceBattleEnemyAiStateV1;
  fireReadyAt: number; orbitDir: 1 | -1; lastSeenX: number; lastSeenY: number; lastSeenAt: number;
  grappleReadyAt: number; disabledAt: number | null; fleeFarSeconds: number;
}
export interface SpaceBattleProjectileV1 { id: number; owner: "player" | "enemy"; x: number; y: number; vx: number; vy: number; life: number; damage: number; /** Time of firing: a shot already in flight when a hull is disabled leaves no mark. */ firedAt: number }
export interface SpaceBattleRockV1 { id: number; x: number; y: number; r: number; shape: number }
export interface SpaceBattlePodV1 { id: number; x: number; y: number; vx: number; vy: number; alive: boolean }
export interface SpaceBattleEventV1 { t: number; kind: "info" | "hit" | "honour" | "boarding" | "outcome"; text: string }
export interface SpaceBattleMarkV1 { t: number; reason: "pod" | "disabled-hull" }

export interface SpaceBattleStateV1 {
  version: 1; seed: number; rngState: number; tick: number; time: number;
  player: SpaceBattlePlayerV1; enemy: SpaceBattleEnemyV1;
  scan: { progress: number; level: 0 | 1 | 2; active: boolean };
  /** Seconds of uninterrupted grapple by each side, and whether the line currently holds. */
  grapple: { player: number; enemy: number; playerLatched: boolean; enemyLatched: boolean };
  retreatCharge: number; disabledIdleSeconds: number;
  projectiles: SpaceBattleProjectileV1[]; rocks: SpaceBattleRockV1[]; pods: SpaceBattlePodV1[];
  serial: number; marks: SpaceBattleMarkV1[]; lastHullMarkAt: number;
  events: SpaceBattleEventV1[];
  outcome: SpaceBattleOutcomeV1 | null; outcomeReason: string | null;
}

const C = SPACE_BATTLE_CONFIG_V1;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const finite = (v: number) => (Number.isFinite(v) ? v : 0);

/** Mulberry32 step: returns [value in 0..1, next state]. */
export function spaceBattleRandomV1(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

/** Stable 32-bit seed from a text key (FNV-1a), for callers that own an identifier rather than a number. */
export function spaceBattleSeedFromTextV1(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Looks a hostile class up by id; unknown ids fall back to the first class. */
export function spaceBattleEnemyClassV1(classId: string): SpaceBattleEnemyClassV1 {
  return C.enemyClasses.find(c => c.id === classId) ?? C.enemyClasses[0];
}

/** Returns the list of problems found in a raw configuration (empty when valid). */
export function validateSpaceBattleConfigV1(raw: unknown): string[] {
  const problems: string[] = [];
  const c = raw as Partial<SpaceBattleConfigV1> | null;
  const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  const nonNeg = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const unit = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  const text = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  const need = (ok: boolean, message: string) => { if (!ok) problems.push(message); };
  if (!c || typeof c !== "object") return ["configuration absente"];
  need(c.version === 1, "version");
  need(pos(c.tickSeconds) && c.tickSeconds! <= 0.05, "tickSeconds");
  need(pos(c.timeLimitSeconds), "timeLimitSeconds");
  need(!!c.arena && pos(c.arena.radius) && pos(c.arena.spawnDistance) && c.arena.spawnDistance < c.arena.radius && pos(c.arena.viewRadius) && pos(c.arena.edgePush), "arena");
  const bands = c.rangeBands ?? [];
  need(bands.length >= 2 && bands.at(-1)?.max === null, "rangeBands: la dernière bande doit être ouverte");
  bands.forEach((b, i) => {
    need(text(b.id) && text(b.label), `rangeBands[${i}]: id/label`);
    if (i < bands.length - 1) need(pos(b.max) && (i === 0 || (b.max as number) > (bands[i - 1].max as number)), `rangeBands[${i}]: max croissant`);
  });
  const p = c.player;
  need(!!p && text(p.classId) && text(p.label) && pos(p.radius) && pos(p.hull) && pos(p.shield) && pos(p.energy) && pos(p.thrust) && pos(p.turnRate) &&
    pos(p.maxSpeed) && nonNeg(p.dragPerSecond) && pos(p.shieldRegenPerSecond) && pos(p.shieldRegenDelaySeconds) && pos(p.energyRegenPerSecond) &&
    unit(p.reverseFactor) && unit(p.strafeFactor), "player");
  const w = c.weapons;
  need(!!w && pos(w.plasma.damage) && pos(w.plasma.speed) && pos(w.plasma.cooldownSeconds) && nonNeg(w.plasma.energyCost) && pos(w.plasma.lifeSeconds) && pos(w.plasma.radius), "weapons.plasma");
  need(!!w && pos(w.lance.damage) && pos(w.lance.range) && pos(w.lance.cooldownSeconds) && nonNeg(w.lance.energyCost) && pos(w.lance.arcRadians), "weapons.lance");
  need(!!c.cloak && c.cloak.dropsOnFire === true && pos(c.cloak.drainPerSecond) && nonNeg(c.cloak.relockSeconds) && nonNeg(c.cloak.minEnergyToEngage) && pos(c.cloak.detectRange),
    "cloak: le camouflage doit tomber au tir");
  need(!!c.scan && pos(c.scan.range) && pos(c.scan.level1Seconds) && pos(c.scan.level2Seconds) && c.scan.level2Seconds > c.scan.level1Seconds &&
    typeof c.scan.weakPointHullMultiplier === "number" && c.scan.weakPointHullMultiplier >= 1, "scan");
  const b = c.boarding;
  need(!!b && pos(b.grappleRange) && pos(b.holdSeconds) && pos(b.enemyGrappleRange) && pos(b.enemyHoldSeconds) && [0, 1, 2].includes(b.requiredScanLevel) &&
    unit(b.enemyMinHullRatio) && unit(b.enemyTetherThrustFactor) && nonNeg(b.tetherPerSecond) && nonNeg(b.lanceKnockback) && nonNeg(b.enemyGrappleRecoverSeconds), "boarding");
  need(!!c.retreat && pos(c.retreat.chargeSeconds), "retreat");
  need(!!c.collision && unit(c.collision.restitution) && nonNeg(c.collision.safeSpeed) && nonNeg(c.collision.damagePerSpeed) && nonNeg(c.collision.ramDamagePerSpeed), "collision");
  need(!!c.field && Number.isInteger(c.field.rockCount) && c.field.rockCount >= 0 && pos(c.field.rockMinRadius) && c.field.rockMaxRadius >= c.field.rockMinRadius && pos(c.field.clearRadius), "field");
  need(!!c.honour && pos(c.honour.disabledVictorySeconds) && Number.isInteger(c.honour.victoryRefusedAtMarks) && c.honour.victoryRefusedAtMarks >= 1 &&
    nonNeg(c.honour.markCooldownSeconds) && pos(c.honour.podRadius) && Array.isArray(c.honour.code) && c.honour.code.length > 0 && c.honour.code.every(text), "honour");
  need(!!c.enemyAi && pos(c.enemyAi.orbitBandFactor) && unit(c.enemyAi.orbitSpeedFactor) && pos(c.enemyAi.fleeEscapeDistance) && pos(c.enemyAi.fleeEscapeSeconds) && pos(c.enemyAi.boardSpeedFactor) && nonNeg(c.enemyAi.searchLoseSeconds), "enemyAi");
  const d = c.boardingDefencePlaceholder;
  need(!!d && unit(d.baseChance) && unit(d.hullBonus) && unit(d.dishonourPenalty), "boardingDefencePlaceholder");
  const classes = c.enemyClasses ?? [];
  need(classes.length > 0, "enemyClasses: au moins une classe");
  need(new Set(classes.map(k => k.id)).size === classes.length, "enemyClasses: identifiants uniques");
  need(classes.some(k => k.boards), "enemyClasses: au moins une classe d’abordage");
  for (const k of classes) {
    need(text(k.id) && text(k.label) && text(k.description) && text(k.silhouette), `${k.id}: textes`);
    need(pos(k.radius) && pos(k.hull) && pos(k.shield) && pos(k.maxSpeed) && pos(k.accel) && pos(k.orbitRadius) && pos(k.fireRange) && pos(k.shotDamage) &&
      pos(k.shotCooldownSeconds) && pos(k.shotSpeed) && nonNeg(k.shotSpreadRadians) && pos(k.shieldRegenPerSecond), `${k.id}: valeurs`);
    need(unit(k.fleeBelowHullRatio) && unit(k.disabledBelowHullRatio) && k.disabledBelowHullRatio > 0, `${k.id}: seuils de coque`);
    need(!k.fleeBelowHullRatio || k.fleeBelowHullRatio > k.disabledBelowHullRatio, `${k.id}: la fuite précède la mise hors de combat`);
    need(typeof k.boards === "boolean" && Number.isInteger(k.pods) && k.pods >= 1, `${k.id}: abordage/capsules`);
    // A grapple must be able to finish before the target's shields come back.
    if (b) need(k.shieldRegenDelaySeconds > b.holdSeconds, `${k.id}: l’abordage doit pouvoir aboutir avant le retour des boucliers`);
  }
  if (b && p) need(p.shieldRegenDelaySeconds > b.enemyHoldSeconds, "player: l’abordage adverse doit pouvoir aboutir");
  need(Array.isArray(c.controlsHelp) && c.controlsHelp.length > 0 && c.controlsHelp.every(h => text(h.action) && text(h.keyboard) && text(h.gamepad) && text(h.touch)), "controlsHelp");
  return problems;
}

/** Creates a fresh battle. The hostile class comes from the seed unless `enemyClassId` names one. */
export function createSpaceBattleStateV1(seed: number, options: { enemyClassId?: string; initialHullPercent?: number } = {}): SpaceBattleStateV1 {
  if (options.initialHullPercent !== undefined &&
      (!Number.isSafeInteger(options.initialHullPercent) || options.initialHullPercent < 0 ||
        options.initialHullPercent > 100)) throw new TypeError('Intégrité de coque initiale invalide.');
  let rng = (Math.floor(finite(seed)) | 0) ^ 0x51ab3c;
  const next = () => { const [v, s] = spaceBattleRandomV1(rng); rng = s; return v; };
  const classPick = C.enemyClasses[Math.floor(next() * C.enemyClasses.length)];
  const cls = C.enemyClasses.find(k => k.id === options.enemyClassId) ?? classPick;
  const bearing = next() * TAU;
  const ex = Math.cos(bearing) * C.arena.spawnDistance, ey = Math.sin(bearing) * C.arena.spawnDistance;
  const rocks: SpaceBattleRockV1[] = [];
  for (let attempt = 0; attempt < C.field.rockCount * 12 && rocks.length < C.field.rockCount; attempt++) {
    const a = next() * TAU, d = Math.sqrt(next()) * C.arena.radius * 0.95;
    const r = C.field.rockMinRadius + next() * (C.field.rockMaxRadius - C.field.rockMinRadius);
    const x = Math.cos(a) * d, y = Math.sin(a) * d, shape = Math.floor(next() * 1e6);
    if (Math.hypot(x, y) < C.field.clearRadius + r || Math.hypot(x - ex, y - ey) < C.field.clearRadius + r) continue;
    if (rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + 60)) continue;
    rocks.push({ id: rocks.length, x, y, r, shape });
  }
  return {
    version: 1, seed, rngState: rng, tick: 0, time: 0,
    // Only the route's receipt-bound battle passes initialHullPercent. Legacy
    // battles retain their historical full-hull start. No service is implied.
    player: { x: 0, y: 0, vx: 0, vy: 0, angle: bearing,
      hull: options.initialHullPercent === undefined ? C.player.hull :
        C.player.hull * options.initialHullPercent / 100,
      shield: C.player.shield, energy: C.player.energy, lastHitAt: -999,
      cloaked: false, cloakReadyAt: 0, plasmaReadyAt: 0, lanceReadyAt: 0, lanceFlashUntil: 0 },
    enemy: { classId: cls.id, x: ex, y: ey, vx: 0, vy: 0, angle: bearing + Math.PI, hull: cls.hull, shield: cls.shield, lastHitAt: -999, state: "approach",
      fireReadyAt: 1.5, orbitDir: next() < 0.5 ? 1 : -1, lastSeenX: 0, lastSeenY: 0, lastSeenAt: 0, grappleReadyAt: 0, disabledAt: null, fleeFarSeconds: 0 },
    scan: { progress: 0, level: 0, active: false },
    grapple: { player: 0, enemy: 0, playerLatched: false, enemyLatched: false },
    retreatCharge: 0, disabledIdleSeconds: 0,
    projectiles: [], rocks, pods: [], serial: 0, marks: [], lastHullMarkAt: -999,
    events: [{ t: 0, kind: "info", text: `Contact : ${cls.label}. Analysez-le avant de vous engager.` }],
    outcome: null, outcomeReason: null,
  };
}

/** Distance between the two ships, hull centre to hull centre. */
export function spaceBattleDistanceV1(state: SpaceBattleStateV1): number {
  return Math.hypot(state.enemy.x - state.player.x, state.enemy.y - state.player.y);
}

/** Current range band (data-driven thresholds). */
export function spaceBattleRangeBandV1(state: SpaceBattleStateV1): SpaceBattleConfigV1["rangeBands"][number] {
  const d = spaceBattleDistanceV1(state);
  return C.rangeBands.find(b => b.max === null || d <= b.max) ?? C.rangeBands[C.rangeBands.length - 1];
}

/** True when the hostile can currently see the player (uncloaked, or inside the cloak's detection range). */
export function spaceBattlePlayerDetectableV1(state: SpaceBattleStateV1): boolean {
  return !state.player.cloaked || spaceBattleDistanceV1(state) <= C.cloak.detectRange;
}

export type SpaceBattleGrappleBlockV1 = "target-lost" | "shields-up" | "scan-required" | "out-of-range";
/** Whether the player's grapple can hold right now, and the first missing condition otherwise. */
export function spaceBattlePlayerGrappleCheckV1(state: SpaceBattleStateV1): { ok: boolean; reason: SpaceBattleGrappleBlockV1 | null; message: string } {
  if (state.enemy.state === "destroyed") return { ok: false, reason: "target-lost", message: "Aucune coque à saisir." };
  if (state.enemy.shield > 0) return { ok: false, reason: "shields-up", message: "Boucliers adverses actifs : abattez-les d’abord." };
  if (state.scan.level < C.boarding.requiredScanLevel) return { ok: false, reason: "scan-required", message: "Analyse complète requise pour la solution d’abordage." };
  if (spaceBattleDistanceV1(state) > C.boarding.grappleRange) return { ok: false, reason: "out-of-range", message: "Hors de portée de grappin." };
  return { ok: true, reason: null, message: "Grappin en prise : maintenez." };
}

/** Whether the hostile's grapple can hold on the player right now. */
export function spaceBattleEnemyGrappleCheckV1(state: SpaceBattleStateV1): boolean {
  const e = state.enemy;
  return e.state === "board" && state.player.shield <= 0 && state.time >= e.grappleReadyAt &&
    spaceBattleDistanceV1(state) <= C.boarding.enemyGrappleRange && spaceBattlePlayerDetectableV1(state);
}

/** Explicit hostile state selection. Order matters: terminal states first, then morale, perception, opportunity. */
export function spaceBattleNextEnemyStateV1(state: SpaceBattleStateV1): SpaceBattleEnemyAiStateV1 {
  const e = state.enemy, cls = spaceBattleEnemyClassV1(e.classId), ratio = e.hull / cls.hull;
  if (e.hull <= 0 || e.state === "destroyed") return "destroyed";
  if (e.state === "disabled" || ratio <= cls.disabledBelowHullRatio) return "disabled";
  if (e.state === "flee" || ratio <= cls.fleeBelowHullRatio) return "flee";
  if (!spaceBattlePlayerDetectableV1(state)) return state.time - e.lastSeenAt >= C.enemyAi.searchLoseSeconds ? "search" : e.state === "board" ? "approach" : e.state;
  if (cls.boards && state.player.shield <= 0 && ratio > C.boarding.enemyMinHullRatio) return "board";
  return spaceBattleDistanceV1(state) <= cls.orbitRadius * C.enemyAi.orbitBandFactor ? "orbit" : "approach";
}

/** Dishonour marks recorded so far. */
export function spaceBattleDishonourV1(state: SpaceBattleStateV1): number { return state.marks.length; }

/** Seconds left before the contact window closes. */
export function spaceBattleTimeLeftV1(state: SpaceBattleStateV1): number { return Math.max(0, C.timeLimitSeconds - state.time); }

type Body = { x: number; y: number; vx: number; vy: number };

function pushEvent(s: SpaceBattleStateV1, kind: SpaceBattleEventV1["kind"], text: string) {
  s.events = [...s.events.slice(-29), { t: s.time, kind, text }];
}
function finish(s: SpaceBattleStateV1, outcome: SpaceBattleOutcomeV1, reason: string) {
  if (s.outcome) return;
  // Honour (user decision 2026-12-05): past the threshold a victory is not recognised by the clan.
  if (outcome === "victory" && s.marks.length >= C.honour.victoryRefusedAtMarks) {
    outcome = "retreat";
    reason = `${reason} Le clan refuse cette victoire : ${s.marks.length} marques de déshonneur.`;
  }
  s.outcome = outcome; s.outcomeReason = reason;
  pushEvent(s, "outcome", reason);
}
/** Shields absorb first; the remainder reaches the hull (scaled by `hullMultiplier`). */
function damage(target: { hull: number; shield: number; lastHitAt: number }, amount: number, time: number, hullMultiplier = 1) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  target.hull = Math.max(0, target.hull - (amount - absorbed) * hullMultiplier);
  target.lastHitAt = time;
}
function mark(s: SpaceBattleStateV1, reason: SpaceBattleMarkV1["reason"]) {
  if (reason === "disabled-hull") {
    if (s.time - s.lastHullMarkAt < C.honour.markCooldownSeconds) return;
    s.lastHullMarkAt = s.time;
  }
  s.marks = [...s.marks, { t: s.time, reason }];
  pushEvent(s, "honour", reason === "pod" ? "Capsule de survie détruite : marque de déshonneur." : "Tir sur une coque désemparée : marque de déshonneur.");
}
function dropCloak(s: SpaceBattleStateV1, why: string) {
  if (!s.player.cloaked) return;
  s.player.cloaked = false;
  s.player.cloakReadyAt = s.time + C.cloak.relockSeconds;
  pushEvent(s, "info", why);
}
/** Resolves a circle/rock contact: push out, bounce, and return the impact speed. */
function collideRock(body: Body, radius: number, rock: SpaceBattleRockV1): number {
  const dx = body.x - rock.x, dy = body.y - rock.y, d = Math.hypot(dx, dy), min = radius + rock.r;
  if (d >= min || d === 0) return 0;
  const nx = dx / d, ny = dy / d, into = -(body.vx * nx + body.vy * ny);
  body.x = rock.x + nx * min; body.y = rock.y + ny * min;
  if (into <= 0) return 0;
  body.vx += nx * into * (1 + C.collision.restitution); body.vy += ny * into * (1 + C.collision.restitution);
  return into;
}

/** Advances the battle by one fixed step. Returns the same object once an outcome is set. */
export function stepSpaceBattleV1(prev: SpaceBattleStateV1, rawInput: Partial<SpaceBattleInputV1> = SPACE_BATTLE_IDLE_INPUT_V1): SpaceBattleStateV1 {
  if (prev.outcome) return prev;
  const dt = C.tickSeconds;
  const input: SpaceBattleInputV1 = { ...SPACE_BATTLE_IDLE_INPUT_V1, ...rawInput };
  const s: SpaceBattleStateV1 = {
    ...prev, tick: prev.tick + 1, time: (prev.tick + 1) * dt,
    player: { ...prev.player }, enemy: { ...prev.enemy }, scan: { ...prev.scan }, grapple: { ...prev.grapple },
    projectiles: prev.projectiles.map(p => ({ ...p })), pods: prev.pods.map(p => ({ ...p })),
  };
  const p = s.player, e = s.enemy, cls = spaceBattleEnemyClassV1(e.classId);
  const random = () => { const [v, n] = spaceBattleRandomV1(s.rngState); s.rngState = n; return v; };

  // --- Player: cloak, helm, weapons -------------------------------------
  if (input.toggleCloak) {
    if (p.cloaked) dropCloak(s, "Camouflage coupé.");
    else if (s.time >= p.cloakReadyAt && p.energy >= C.cloak.minEnergyToEngage) { p.cloaked = true; pushEvent(s, "info", "Camouflage engagé."); }
  }
  if (p.cloaked) {
    p.energy = Math.max(0, p.energy - C.cloak.drainPerSecond * dt);
    if (p.energy <= 0) dropCloak(s, "Réserve vide : le camouflage tombe.");
  } else p.energy = Math.min(C.player.energy, p.energy + C.player.energyRegenPerSecond * dt);

  const tethered = prev.grapple.enemyLatched ? C.boarding.enemyTetherThrustFactor : 1;
  const thrust = clamp(finite(input.thrust), -1, 1), strafe = clamp(finite(input.strafe), -1, 1);
  p.angle += clamp(finite(input.turn), -1, 1) * C.player.turnRate * dt;
  const hx = Math.cos(p.angle), hy = Math.sin(p.angle);
  const forward = (thrust >= 0 ? thrust : thrust * C.player.reverseFactor) * C.player.thrust * tethered;
  const lateral = strafe * C.player.strafeFactor * C.player.thrust * tethered;
  p.vx += (hx * forward - hy * lateral) * dt; p.vy += (hy * forward + hx * lateral) * dt;
  const drag = Math.max(0, 1 - C.player.dragPerSecond * dt);
  p.vx *= drag; p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > C.player.maxSpeed) { p.vx *= C.player.maxSpeed / speed; p.vy *= C.player.maxSpeed / speed; }
  p.x += p.vx * dt; p.y += p.vy * dt;

  const enemyAlive = e.state !== "destroyed";
  const wasDisabled = e.state === "disabled";
  if (input.firePlasma && s.time >= p.plasmaReadyAt && p.energy >= C.weapons.plasma.energyCost) {
    p.energy -= C.weapons.plasma.energyCost; p.plasmaReadyAt = s.time + C.weapons.plasma.cooldownSeconds;
    if (C.cloak.dropsOnFire) dropCloak(s, "Tir : le camouflage tombe.");
    s.serial += 1;
    s.projectiles.push({ id: s.serial, owner: "player", x: p.x + hx * C.player.radius, y: p.y + hy * C.player.radius,
      vx: p.vx + hx * C.weapons.plasma.speed, vy: p.vy + hy * C.weapons.plasma.speed, life: C.weapons.plasma.lifeSeconds, damage: C.weapons.plasma.damage, firedAt: s.time });
  }
  const weakPoint = s.scan.level >= 2 ? C.scan.weakPointHullMultiplier : 1;
  if (input.fireLance && s.time >= p.lanceReadyAt && p.energy >= C.weapons.lance.energyCost) {
    p.energy -= C.weapons.lance.energyCost; p.lanceReadyAt = s.time + C.weapons.lance.cooldownSeconds; p.lanceFlashUntil = s.time + C.weapons.lance.flashSeconds;
    if (C.cloak.dropsOnFire) dropCloak(s, "Lances : le camouflage tombe.");
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.angle), Math.cos(Math.atan2(dy, dx) - p.angle)));
    if (enemyAlive && d <= C.weapons.lance.range + cls.radius && off <= C.weapons.lance.arcRadians / 2) {
      if (wasDisabled) mark(s, "disabled-hull");
      damage(e, C.weapons.lance.damage, s.time, weakPoint);
      pushEvent(s, "hit", "Les lances mordent la coque adverse.");
      if (C.boarding.lanceBreaksEnemyGrapple && s.grapple.enemy > 0) {
        s.grapple.enemy = 0; e.grappleReadyAt = s.time + C.boarding.enemyGrappleRecoverSeconds;
        if (d > 0) { e.vx += (dx / d) * C.boarding.lanceKnockback; e.vy += (dy / d) * C.boarding.lanceKnockback; }
        pushEvent(s, "boarding", "Les lances tranchent les grappins adverses.");
      }
    }
  }

  // --- Scan --------------------------------------------------------------
  const dist0 = Math.hypot(e.x - p.x, e.y - p.y);
  s.scan.active = input.scan && enemyAlive && s.scan.level < 2 && dist0 <= C.scan.range && p.energy > 0;
  if (s.scan.active) {
    p.energy = Math.max(0, p.energy - C.scan.drainPerSecond * dt);
    s.scan.progress = Math.min(C.scan.level2Seconds, s.scan.progress + dt);
    const level = s.scan.progress >= C.scan.level2Seconds - 1e-9 ? 2 : s.scan.progress >= C.scan.level1Seconds - 1e-9 ? 1 : 0;
    if (level > s.scan.level) {
      s.scan.level = level;
      pushEvent(s, "info", level === 2 ? "Point faible révélé : solution d’abordage calculée." : `Signature identifiée : ${cls.label}.`);
    }
  }

  // --- Hostile: decide, steer, fire ----------------------------------------
  const detectable = !p.cloaked || dist0 <= C.cloak.detectRange;
  if (detectable) { e.lastSeenX = p.x; e.lastSeenY = p.y; e.lastSeenAt = s.time; }
  const nextState = spaceBattleNextEnemyStateV1(s);
  if (nextState !== e.state) {
    if (nextState === "disabled") {
      e.disabledAt = s.time; e.shield = 0;
      for (let i = 0; i < cls.pods; i++) {
        const a = random() * TAU; s.serial += 1;
        s.pods.push({ id: s.serial, x: e.x + Math.cos(a) * cls.radius, y: e.y + Math.sin(a) * cls.radius,
          vx: e.vx * 0.3 + Math.cos(a) * C.honour.podSpeed, vy: e.vy * 0.3 + Math.sin(a) * C.honour.podSpeed, alive: true });
      }
      pushEvent(s, "honour", `${cls.label} désemparé : ses capsules de survie quittent le bord. Il n’est plus une cible.`);
    } else if (nextState === "flee") pushEvent(s, "info", `${cls.label} rompt le combat et cherche à fuir.`);
    else if (nextState === "board") pushEvent(s, "boarding", `${cls.label} fonce pour vous aborder : vos boucliers sont tombés.`);
    else if (nextState === "search") pushEvent(s, "info", "Le contact a perdu votre trace.");
    e.state = nextState;
  }
  if (e.state !== "destroyed") {
    const tx = e.state === "search" || !detectable ? e.lastSeenX : p.x, ty = e.state === "search" || !detectable ? e.lastSeenY : p.y;
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    let wx = 0, wy = 0;
    if (e.state === "approach" || e.state === "search") { const k = d > 40 ? cls.maxSpeed : 0; wx = ux * k; wy = uy * k; }
    else if (e.state === "orbit") {
      const radial = clamp((d - cls.orbitRadius) / 120, -1, 1);
      const k = C.enemyAi.orbitSpeedFactor;
      wx = (-uy * e.orbitDir * k + ux * radial) * cls.maxSpeed; wy = (ux * e.orbitDir * k + uy * radial) * cls.maxSpeed;
    } else if (e.state === "board") {
      const k = cls.maxSpeed * C.enemyAi.boardSpeedFactor;
      if (d > C.boarding.enemyGrappleRange * 0.7) { wx = ux * k; wy = uy * k; } else { wx = p.vx; wy = p.vy; }
    } else if (e.state === "flee") { wx = -ux * cls.maxSpeed; wy = -uy * cls.maxSpeed; }
    if (e.state !== "disabled") {
      for (const rock of s.rocks) {
        const rx = e.x - rock.x, ry = e.y - rock.y, rd = Math.hypot(rx, ry), reach = rock.r + cls.radius + 90;
        if (rd < reach && rd > 0) { const k = (1 - rd / reach) * cls.maxSpeed * 1.6; wx += (rx / rd) * k; wy += (ry / rd) * k; }
      }
      const ax = wx - e.vx, ay = wy - e.vy, al = Math.hypot(ax, ay), cap = cls.accel * dt;
      if (al > cap) { e.vx += (ax / al) * cap; e.vy += (ay / al) * cap; } else { e.vx = wx; e.vy = wy; }
      e.angle = e.state === "flee" || e.state === "search" ? Math.atan2(e.vy, e.vx) : Math.atan2(dy, dx);
    } else { const slow = Math.max(0, 1 - 0.5 * dt); e.vx *= slow; e.vy *= slow; e.angle += 0.15 * dt; }
    // The player's grapple line holds the target against the hunter's hull.
    if (prev.grapple.playerLatched) { const k = Math.min(1, C.boarding.tetherPerSecond * dt); e.vx += (p.vx - e.vx) * k; e.vy += (p.vy - e.vy) * k; }
    e.x += e.vx * dt; e.y += e.vy * dt;
    const armed = e.state === "approach" || e.state === "orbit" || e.state === "board";
    if (armed && detectable && s.grapple.enemy <= 0 && dist0 <= cls.fireRange && s.time >= e.fireReadyAt) {
      e.fireReadyAt = s.time + cls.shotCooldownSeconds;
      const lead = (dist0 / cls.shotSpeed) * C.enemyAi.leadFactor;
      const aim = Math.atan2(p.y + p.vy * lead - e.y, p.x + p.vx * lead - e.x) + (random() * 2 - 1) * cls.shotSpreadRadians;
      s.serial += 1;
      s.projectiles.push({ id: s.serial, owner: "enemy", x: e.x + Math.cos(aim) * cls.radius, y: e.y + Math.sin(aim) * cls.radius,
        vx: Math.cos(aim) * cls.shotSpeed, vy: Math.sin(aim) * cls.shotSpeed, life: (cls.fireRange / cls.shotSpeed) * 1.25, damage: cls.shotDamage, firedAt: s.time });
    }
  }

  // --- Projectiles -----------------------------------------------------------
  const kept: SpaceBattleProjectileV1[] = [];
  for (const shot of s.projectiles) {
    shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
    if (shot.life <= 0) continue;
    if (s.rocks.some(rock => Math.hypot(shot.x - rock.x, shot.y - rock.y) <= rock.r)) continue;
    if (shot.owner === "player") {
      const pod = s.pods.find(o => o.alive && Math.hypot(shot.x - o.x, shot.y - o.y) <= C.honour.podRadius + C.weapons.plasma.radius);
      if (pod) { pod.alive = false; mark(s, "pod"); continue; }
      if (e.state !== "destroyed" && Math.hypot(shot.x - e.x, shot.y - e.y) <= cls.radius + C.weapons.plasma.radius) {
        if (e.state === "disabled" && e.disabledAt !== null && shot.firedAt > e.disabledAt) mark(s, "disabled-hull");
        damage(e, shot.damage, s.time, weakPoint);
        continue;
      }
    } else if (Math.hypot(shot.x - p.x, shot.y - p.y) <= C.player.radius + C.weapons.plasma.radius) {
      const hadShield = p.shield > 0;
      damage(p, shot.damage, s.time);
      if (hadShield && p.shield <= 0) pushEvent(s, "hit", "Boucliers tombés !");
      continue;
    }
    kept.push(shot);
  }
  s.projectiles = kept;

  // --- Collisions and arena edge -------------------------------------------
  for (const rock of s.rocks) {
    const hitP = collideRock(p, C.player.radius, rock);
    if (hitP > C.collision.safeSpeed) damage(p, (hitP - C.collision.safeSpeed) * C.collision.damagePerSpeed, s.time);
    if (e.state !== "destroyed") {
      const hitE = collideRock(e, cls.radius, rock);
      if (hitE > C.collision.safeSpeed && e.state !== "disabled") damage(e, (hitE - C.collision.safeSpeed) * C.collision.damagePerSpeed, s.time);
    }
  }
  if (e.state !== "destroyed") {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy), min = C.player.radius + cls.radius;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d, closing = (p.vx - e.vx) * nx + (p.vy - e.vy) * ny, overlap = (min - d) / 2;
      p.x -= nx * overlap; p.y -= ny * overlap; e.x += nx * overlap; e.y += ny * overlap;
      if (closing > 0) {
        const j = closing * (1 + C.collision.restitution) / 2;
        p.vx -= nx * j; p.vy -= ny * j; e.vx += nx * j; e.vy += ny * j;
        if (closing > C.collision.safeSpeed) {
          const ram = (closing - C.collision.safeSpeed) * C.collision.ramDamagePerSpeed;
          damage(p, ram, s.time);
          // Bumping a drifting wreck while closing to grapple is clumsy, not dishonourable.
          if (e.state !== "disabled") damage(e, ram, s.time);
          pushEvent(s, "hit", "Collision de coques.");
        }
      }
    }
  }
  for (const [body, free] of [[p, false], [e, e.state === "flee"]] as [Body, boolean][]) {
    const r = Math.hypot(body.x, body.y);
    if (!free && r > C.arena.radius) {
      const k = Math.min(1, (r - C.arena.radius) / C.arena.edgePush) * 520 * dt;
      body.vx -= (body.x / r) * k; body.vy -= (body.y / r) * k;
    }
  }
  for (const pod of s.pods) { pod.x += pod.vx * dt; pod.y += pod.vy * dt; }

  // --- Grapples ----------------------------------------------------------------
  const check = spaceBattlePlayerGrappleCheckV1(s);
  s.grapple.playerLatched = input.grapple && check.ok;
  if (s.grapple.playerLatched) {
    if (s.grapple.player === 0) pushEvent(s, "boarding", "Grappin en prise : tenez la ligne.");
    if (C.cloak.dropsOnGrapple) dropCloak(s, "Grappin lancé : le camouflage tombe.");
    s.grapple.player += dt;
  } else s.grapple.player = 0;
  s.grapple.enemyLatched = spaceBattleEnemyGrappleCheckV1(s);
  if (s.grapple.enemyLatched) {
    if (s.grapple.enemy === 0) pushEvent(s, "boarding", "Grappins adverses sur la coque ! Dégagez-vous, camouflez-vous ou frappez aux lances.");
    s.grapple.enemy += dt;
  } else s.grapple.enemy = 0;

  // --- Shields ---------------------------------------------------------------------
  if (s.time - p.lastHitAt >= C.player.shieldRegenDelaySeconds) p.shield = Math.min(C.player.shield, p.shield + C.player.shieldRegenPerSecond * dt);
  if (e.state !== "disabled" && e.state !== "destroyed" && !s.grapple.playerLatched && s.time - e.lastHitAt >= cls.shieldRegenDelaySeconds)
    e.shield = Math.min(cls.shield, e.shield + cls.shieldRegenPerSecond * dt);

  // --- Outcomes (order: death, boarding, kill, surrender, escape, clock) -------------
  s.retreatCharge = input.retreat ? s.retreatCharge + dt : 0;
  if (e.state === "flee") e.fleeFarSeconds = Math.hypot(e.x - p.x, e.y - p.y) >= C.enemyAi.fleeEscapeDistance ? e.fleeFarSeconds + dt : 0;
  if (e.state === "disabled") s.disabledIdleSeconds = input.scan || input.grapple ? s.disabledIdleSeconds : s.disabledIdleSeconds + dt;
  if (p.hull <= 0) finish(s, "defeat", "La Lame de chasse est détruite.");
  else if (s.grapple.enemy >= C.boarding.enemyHoldSeconds - 1e-9) finish(s, "boarding-defence", `${cls.label} a jeté ses équipes sur votre coque : aux postes de défense.`);
  else if (e.hull <= 0) {
    e.state = "destroyed";
    finish(s, "victory", wasDisabled ? `${cls.label} désemparé a été achevé.` : `${cls.label} est détruit.`);
  } else if (s.grapple.player >= C.boarding.holdSeconds - 1e-9) finish(s, "boarding-attack", `Grappins verrouillés sur ${cls.label} : l’équipe d’abordage s’élance.`);
  else if (e.state === "disabled" && s.disabledIdleSeconds >= C.honour.disabledVictorySeconds) finish(s, "victory", `${cls.label} amène ses feux. Le clan laisse dériver l’épave.`);
  else if (s.retreatCharge >= C.retreat.chargeSeconds - 1e-9) finish(s, "retreat", "Saut de repli : contact rompu.");
  else if (e.state === "flee" && e.fleeFarSeconds >= C.enemyAi.fleeEscapeSeconds) finish(s, "retreat", `${cls.label} s’est échappé : contact perdu.`);
  else if (s.time >= C.timeLimitSeconds) finish(s, "retreat", "La fenêtre de contact s’est refermée.");
  return s;
}

/** Maps a resolved battle onto the hand-off contract (`null` while the battle runs). */
export function spaceBattleResultV1(state: SpaceBattleStateV1): SpaceBattleResultV1 | null {
  if (!state.outcome) return null;
  const dishonour = state.marks.length;
  const hullLeft = clamp(Math.round((state.player.hull / C.player.hull) * 100), 0, 100);
  if (state.outcome === "boarding-attack") return { outcome: "boarding-attack", targetShipClassId: state.enemy.classId, seed: state.seed, dishonour, hullLeft };
  if (state.outcome === "boarding-defence") return { outcome: "boarding-defence", attackerShipClassId: state.enemy.classId, seed: state.seed, dishonour, hullLeft };
  return { outcome: state.outcome, dishonour, hullLeft };
}

// ---------------------------------------------------------------------------
// Bridge to the saved operations state (no save-format change)
// ---------------------------------------------------------------------------

export type SpaceEncounterTargetV1 = "victory" | "defeat" | "withdrawn";

/**
 * PLACEHOLDER — to be replaced by the on-foot boarding level.
 *
 * Until that level exists, a boarding outcome is resolved abstractly:
 * - `boarding-attack` succeeds, like the turn-based `board` order;
 * - `boarding-defence` is one seeded roll: the boarders are repelled (victory)
 *   with a chance that grows with the hull left and shrinks with dishonour,
 *   otherwise the ship is taken (defeat).
 * The boarding agent replaces the body by launching the level with
 * `result.seed` and the ship class id, and returning its real outcome.
 */
export function resolveBoardingPlaceholderV1(result: SpaceBattleBoardingResultV1): { outcome: "victory" | "defeat"; chance: number | null; roll: number | null } {
  if (result.outcome === "boarding-attack") return { outcome: "victory", chance: null, roll: null };
  const d = C.boardingDefencePlaceholder;
  const chance = clamp(d.baseChance + d.hullBonus * clamp(result.hullLeft, 0, 100) / 100 - d.dishonourPenalty * Math.max(0, result.dishonour), 0.05, 0.95);
  const [roll] = spaceBattleRandomV1((Math.floor(finite(result.seed)) | 0) ^ 0x2f6e2b1);
  return { outcome: roll < chance ? "victory" : "defeat", chance, roll };
}

/**
 * Shortest legal order sequence that takes a saved turn-based encounter to
 * `target`. The save validates an encounter by replaying its order journal,
 * so a real-time result can only be recorded as orders the table accepts.
 * Bounded breadth-first search, then greedy best-first, over
 * `actClanShipSpaceEncounter`; `null` when no sequence is found.
 */
export function planSpaceEncounterOrdersV1(
  encounter: ClanShipSpaceEncounter, target: SpaceEncounterTargetV1,
  options: { allowedOrders?: readonly ClanShipSpaceOrder[]; requireBoard?: boolean } = {},
): ClanShipSpaceOrder[] | null {
  if (encounter.status !== "active") return null;
  const allowed = (order: ClanShipSpaceOrder) => !options.allowedOrders || options.allowedOrders.includes(order);
  if (target === "withdrawn") return allowed("withdraw") ? ["withdraw"] : null;
  const orders = CLAN_SHIP_SPACE_ORDERS.filter(order => order !== "withdraw" && allowed(order));
  const key = (st: ClanShipSpaceEncounter, boarded: boolean) => [st.turn, st.formationIntegrity, st.energy, st.hostileIntegrity, st.hostileDrive,
    st.range, st.scanLevel, st.assetIntegrity, st.objectiveProgress, boarded ? 1 : 0].join("|");
  type Node = { state: ClanShipSpaceEncounter; path: ClanShipSpaceOrder[]; boarded: boolean };
  const expand = (node: Node, visit: (next: Node) => boolean): ClanShipSpaceOrder[] | null => {
    for (const order of orders) {
      const result = actClanShipSpaceEncounter(node.state, { type: order, expectedTurn: node.state.turn });
      if (!result.accepted || !result.changed) continue;
      const next: Node = { state: result.state, path: [...node.path, order], boarded: node.boarded || order === "board" };
      if (result.state.status === target && (!options.requireBoard || next.boarded)) return next.path;
      if (result.state.status === "active" && !visit(next)) continue;
    }
    return null;
  };
  // 1. Bounded breadth-first search: the shortest sequence when it is short.
  const seen = new Set([key(encounter, false)]);
  let frontier: Node[] = [{ state: encounter, path: [], boarded: false }];
  let visited = 0;
  while (frontier.length && visited < 3000) {
    const nextFrontier: Node[] = [];
    for (const node of frontier) {
      const found = expand(node, next => {
        const k = key(next.state, next.boarded);
        if (seen.has(k)) return false;
        seen.add(k); visited += 1; nextFrontier.push(next);
        return true;
      });
      if (found) return found;
    }
    frontier = nextFrontier;
  }
  // 2. Greedy best-first for long objectives (recovery needs about ten orders).
  const score = (st: ClanShipSpaceEncounter, boarded: boolean) => target === "victory"
    ? st.scanLevel * 12 + st.range * 6 + (100 - st.hostileDrive) * 0.3 + (100 - st.hostileIntegrity) * 0.2 + st.objectiveProgress * 30 +
      (boarded ? 20 : 0) + st.energy + st.formationIntegrity * 0.15 + st.assetIntegrity * 0.15 - st.turn * 2
    : (100 - st.formationIntegrity) + (100 - st.assetIntegrity) + st.turn * 4;
  const greedySeen = new Set([key(encounter, false)]);
  const open: (Node & { score: number })[] = [{ state: encounter, path: [], boarded: false, score: 0 }];
  for (let guard = 0; open.length && guard < 6000; guard++) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].score > open[best].score) best = i;
    const [node] = open.splice(best, 1);
    const found = expand(node, next => {
      const k = key(next.state, next.boarded);
      if (greedySeen.has(k)) return false;
      greedySeen.add(k); open.push({ ...next, score: score(next.state, next.boarded) });
      return true;
    });
    if (found) return found;
  }
  return null;
}

/** True when a piloted battle can still be recorded as a win on this saved encounter. */
export function spaceEncounterPilotableV1(encounter: ClanShipSpaceEncounter, allowedOrders?: readonly ClanShipSpaceOrder[]): boolean {
  return planSpaceEncounterOrdersV1(encounter, "victory", { allowedOrders }) !== null;
}

/**
 * Translates a piloted battle result into the order sequence the operations
 * state will accept: victory/defeat/retreat map onto the turn-based
 * victory/defeat/withdrawn transitions; boarding outcomes go through
 * `resolveBoardingPlaceholderV1` (attack prefers a path using the existing
 * `board` order). A would-be victory at or above the dishonour threshold is
 * recorded as a withdrawal. Falls back to `withdraw` if the target is unreachable.
 */
export function spaceBattleEncounterOrdersV1(
  encounter: ClanShipSpaceEncounter, result: SpaceBattleResultV1, options: { allowedOrders?: readonly ClanShipSpaceOrder[] } = {},
): { target: SpaceEncounterTargetV1; orders: ClanShipSpaceOrder[]; placeholder: ReturnType<typeof resolveBoardingPlaceholderV1> | null } | null {
  if (encounter.status !== "active") return null;
  const placeholder = "seed" in result ? resolveBoardingPlaceholderV1(result) : null;
  const resolved = placeholder ? placeholder.outcome : (result.outcome as "victory" | "defeat" | "retreat");
  let target: SpaceEncounterTargetV1 = resolved === "retreat" ? "withdrawn" : resolved;
  if (target === "victory" && result.dishonour >= C.honour.victoryRefusedAtMarks) target = "withdrawn";
  const allowedOrders = options.allowedOrders;
  let orders = target === "victory" && result.outcome === "boarding-attack"
    ? planSpaceEncounterOrdersV1(encounter, "victory", { allowedOrders, requireBoard: true }) : null;
  orders ??= planSpaceEncounterOrdersV1(encounter, target, { allowedOrders });
  if (!orders) { target = "withdrawn"; orders = planSpaceEncounterOrdersV1(encounter, "withdrawn", { allowedOrders }) ?? ["withdraw"]; }
  return { target, orders, placeholder };
}
