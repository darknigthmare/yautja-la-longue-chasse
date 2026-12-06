import rawData from "../data/templeActorsM017.json";
import { stepSoloV70, type SoloV70Environment, type SoloV70Input, type SoloV70Receipt, type SoloV70State } from "./firstHuntSoloV70";

/**
 * R2-M017 (2026-12-06 decision): enemies that perceive, decide and act on their own
 * inside the Temple engine (`FirstHuntSoloV70`), without touching its save contract.
 *
 * « Rampants des conduits » (original creature) live in the Nef (room 7) and the Vanne
 * (room 8) during the drone/quarantine phases only — never where the Blade key is the
 * triad signal. Each tick, every actor:
 *   perceives  a sight cone (range, facing, low height band) and noise (walk, landing, blade);
 *              awareness builds up and decays, with a last known position;
 *   decides    through the explicit `TEMPLE_ACTOR_TRANSITIONS_M017` table;
 *   acts       patrol, stalk, telegraphed lunge, recover, flee — a lunge wounds through the
 *              engine's existing health/hurtTimer/failedAt path, so the saved state stays valid.
 * Actors are transient: rebuilt from a seed keyed on (group, room, roomEnteredAt, attempts)
 * after a reload or a defeat, never written in the save. Pure and deterministic.
 * Tunables: `app/game/data/templeActorsM017.json`.
 */
interface SpawnSpec { id: string; rooms: number[]; phases: string[]; actors: { id: string; x: number; patrol: [number, number]; facing: -1 | 1 }[] }
interface TempleActorsData {
  version: number; seed: number; roomWidth: { min: number; max: number };
  creature: { name: string; health: number; damage: number; hurtTicks: number };
  perception: { sightRange: number; sightHeight: number; closeRange: number; walkNoise: number; landNoise: number; swingNoise: number;
    sightGain: number; sightBase: number; noiseGain: number; decay: number };
  decision: { alertAt: number; huntAt: number; forgetAt: number; alertTicks: number; strikeRange: number; windupTicks: number; windupJitter: number;
    strikeTicks: number; recoverTicks: number; fleeHealth: number; fleeTicks: number; pauseMin: number; pauseMax: number };
  action: { patrolSpeed: number; stalkSpeed: number; strikeSpeed: number; fleeSpeed: number; hitRange: number; hitHeight: number };
  blade: { reach: number; height: number; swingTicks: number; cooldownTicks: number };
  spawns: SpawnSpec[];
}
/** Parsed tuning data. Treat as read-only. */
export const TEMPLE_ACTORS_DATA_M017 = rawData as unknown as TempleActorsData;
const D = TEMPLE_ACTORS_DATA_M017;

export const TEMPLE_ACTOR_MODES_M017 = ["patrol", "alert", "stalk", "windup", "strike", "recover", "flee", "dead"] as const;
export type TempleActorModeM017 = typeof TEMPLE_ACTOR_MODES_M017[number];
/** Explicit transition table. `dead` is reachable from every living mode (blade). */
export const TEMPLE_ACTOR_TRANSITIONS_M017: Record<TempleActorModeM017, readonly TempleActorModeM017[]> = {
  patrol: ["alert", "dead"],
  alert: ["stalk", "patrol", "dead"],
  stalk: ["windup", "patrol", "flee", "dead"],
  windup: ["strike", "recover", "dead"],
  strike: ["recover", "dead"],
  recover: ["stalk", "patrol", "flee", "dead"],
  flee: ["patrol", "dead"],
  dead: [],
};
export const templeActorCanTransitionM017 = (from: TempleActorModeM017, to: TempleActorModeM017) =>
  from === to || TEMPLE_ACTOR_TRANSITIONS_M017[from].includes(to);

export interface TempleActorM017 {
  id: string; x: number; y: number; facing: -1 | 1; hp: number; mode: TempleActorModeM017; modeTicks: number;
  awareness: number; lastKnownX: number | null; homeX: number; patrol: [number, number]; target: 0 | 1; pauseTicks: number;
  lungeDir: -1 | 1; struck: boolean; fled: boolean; windupTicks?: number;
}
/** Transient actor set of one room visit. Never saved. */
export interface TempleActorsM017 {
  key: string; rng: number; actors: TempleActorM017[]; swingTicks: number; swingCooldown: number; previousCommand: boolean;
}
export interface TempleActorPerceptionInputM017 { x: number; y: number; vx: number; landed: boolean; swing: boolean }
export interface TempleActorPerceptionM017 { seen: boolean; heard: boolean; distance: number; dx: number; dy: number }
export type TempleActorEventM017 = "alert" | "windup" | "strike-hit" | "swing" | "wound" | "down";

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** mulberry32 step: returns [value in [0,1), next state]. */
function next(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

const groupFor = (s: Pick<SoloV70State, "room" | "phase">) =>
  D.spawns.find((group) => group.rooms.includes(s.room) && group.phases.includes(s.phase));
const keyFor = (s: SoloV70State, group: SpawnSpec) => `${group.id}:${s.room}:${s.roomEnteredAt}:${s.attempts}`;

/** Actors of the current room visit, or null when this room/phase has none. Seeded, deterministic. */
export function spawnTempleActorsM017(s: SoloV70State): TempleActorsM017 | null {
  const group = groupFor(s);
  if (!group) return null;
  const key = keyFor(s, group);
  let rng = (hash(key) ^ D.seed) >>> 0;
  const actors = group.actors.map((spec): TempleActorM017 => {
    let r: number; [r, rng] = next(rng);
    return { id: spec.id, x: spec.x, y: 430, facing: spec.facing, hp: D.creature.health, mode: "patrol", modeTicks: 0, awareness: 0,
      lastKnownX: null, homeX: spec.x, patrol: [...spec.patrol] as [number, number], target: r < 0.5 ? 0 : 1,
      pauseTicks: Math.round(D.decision.pauseMin + r * (D.decision.pauseMax - D.decision.pauseMin)), lungeDir: spec.facing, struck: false, fled: false };
  });
  return { key, rng, actors, swingTicks: 0, swingCooldown: 0, previousCommand: false };
}

/** Perception of the hunter by one actor: sight cone in a low band, and noise from any side. */
export function perceiveTempleActorM017(actor: TempleActorM017, hunter: TempleActorPerceptionInputM017): TempleActorPerceptionM017 {
  const P = D.perception, dx = hunter.x - actor.x, dy = hunter.y - actor.y, distance = Math.abs(dx);
  const inFront = Math.sign(dx) === actor.facing || distance < P.closeRange;
  const seen = actor.mode !== "dead" && distance < P.sightRange && Math.abs(dy) < P.sightHeight && inFront;
  const noise = Math.max(Math.abs(hunter.vx) > 0 ? P.walkNoise : 0, hunter.landed ? P.landNoise : 0, hunter.swing ? P.swingNoise : 0);
  const heard = actor.mode !== "dead" && noise > 0 && Math.hypot(dx, dy) < noise;
  return { seen, heard, distance, dx, dy };
}

/** Decision: the next mode of an actor from what it perceives. Follows the transition table. */
export function decideTempleActorM017(actor: TempleActorM017, sense: TempleActorPerceptionM017): TempleActorModeM017 {
  const C = D.decision;
  const want = ((): TempleActorModeM017 => {
    switch (actor.mode) {
      case "dead": return "dead";
      case "patrol": return actor.awareness >= C.alertAt ? "alert" : "patrol";
      case "alert":
        if (actor.modeTicks < C.alertTicks) return "alert";
        return actor.awareness >= C.huntAt ? "stalk" : actor.awareness < C.forgetAt ? "patrol" : "alert";
      case "stalk":
        if (actor.hp <= C.fleeHealth && !actor.fled) return "flee";
        if (sense.seen && sense.distance <= C.strikeRange && Math.abs(sense.dy) < D.action.hitHeight) return "windup";
        return actor.awareness < C.forgetAt ? "patrol" : "stalk";
      case "windup": return actor.modeTicks >= (actor.windupTicks ?? C.windupTicks) ? "strike" : "windup";
      case "strike": return actor.modeTicks >= C.strikeTicks ? "recover" : "strike";
      case "recover":
        if (actor.modeTicks < C.recoverTicks) return "recover";
        if (actor.hp <= C.fleeHealth && !actor.fled) return "flee";
        return actor.awareness >= C.huntAt ? "stalk" : "patrol";
      case "flee": return actor.modeTicks >= C.fleeTicks ? "patrol" : "flee";
    }
  })();
  return templeActorCanTransitionM017(actor.mode, want) ? want : actor.mode;
}

/**
 * One tick of every actor against the hunter of `s` (already stepped by the engine).
 * `prior` is the engine state before this tick (landing detection). Returns new objects.
 */
export function stepTempleActorsM017(actorsIn: TempleActorsM017, prior: SoloV70State, sIn: SoloV70State, input: SoloV70Input):
  { actors: TempleActorsM017; state: SoloV70State; events: TempleActorEventM017[] } {
  const events: TempleActorEventM017[] = [];
  const s: SoloV70State = { ...sIn, player: { ...sIn.player } };
  const set: TempleActorsM017 = { ...actorsIn, actors: actorsIn.actors.map((x) => ({ ...x, patrol: [...x.patrol] as [number, number] })) };
  const command = !!input.command && !set.previousCommand;
  set.previousCommand = !!input.command;
  set.swingTicks = Math.max(0, set.swingTicks - 1);
  set.swingCooldown = Math.max(0, set.swingCooldown - 1);
  if (s.failedAt !== null) return { actors: set, state: s, events };
  const a = s.player;
  let swing = false;
  if (command && set.swingCooldown === 0) {
    swing = true; set.swingTicks = D.blade.swingTicks; set.swingCooldown = D.blade.cooldownTicks; events.push("swing");
    for (const actor of set.actors) {
      const dx = actor.x - a.x;
      if (actor.mode === "dead" || Math.abs(dx) > D.blade.reach || Math.abs(actor.y - a.y) > D.blade.height ||
        (Math.abs(dx) > 20 && Math.sign(dx) !== a.facing)) continue;
      actor.hp -= 1; actor.awareness = 1; actor.lastKnownX = a.x;
      if (actor.hp <= 0) { actor.hp = 0; actor.mode = "dead"; actor.modeTicks = 0; events.push("down"); }
      else { events.push("wound"); if (actor.mode === "windup") { actor.mode = "recover"; actor.modeTicks = 0; } }
    }
  }
  const landed = prior.player.vy > 2 && a.vy === 0;
  const hunter: TempleActorPerceptionInputM017 = { x: a.x, y: a.y, vx: a.vx, landed, swing };
  const P = D.perception, A = D.action, C = D.decision;
  for (const actor of set.actors) {
    if (actor.mode === "dead") continue;
    const sense = perceiveTempleActorM017(actor, hunter);
    if (sense.seen) actor.awareness = Math.min(1, actor.awareness + P.sightBase + P.sightGain * (1 - sense.distance / P.sightRange));
    else if (sense.heard) actor.awareness = Math.min(1, actor.awareness + P.noiseGain);
    else actor.awareness = Math.max(0, actor.awareness - P.decay);
    if (sense.seen || sense.heard) actor.lastKnownX = a.x;
    const mode = decideTempleActorM017(actor, sense);
    if (mode !== actor.mode) {
      if (mode === "alert") events.push("alert");
      if (mode === "windup") {
        let r: number; [r, set.rng] = next(set.rng);
        actor.windupTicks = C.windupTicks + Math.round(r * C.windupJitter);
        events.push("windup");
      }
      if (mode === "strike") { actor.lungeDir = a.x >= actor.x ? 1 : -1; actor.struck = false; }
      if (mode === "flee") actor.fled = true;
      if (mode === "patrol" && actor.mode === "flee") actor.awareness = C.forgetAt;
      actor.mode = mode; actor.modeTicks = 0;
    } else actor.modeTicks++;
    // Action.
    const toward = (x: number, speed: number, stop = 0) => {
      const d = x - actor.x;
      if (Math.abs(d) > stop) { actor.facing = d < 0 ? -1 : 1; actor.x += Math.sign(d) * Math.min(speed, Math.abs(d) - stop); }
    };
    if (actor.mode === "patrol") {
      const goal = actor.patrol[actor.target];
      if (Math.abs(goal - actor.x) < 2) {
        if (actor.pauseTicks > 0) actor.pauseTicks--;
        else {
          let r: number; [r, set.rng] = next(set.rng);
          actor.target = actor.target === 0 ? 1 : 0;
          actor.pauseTicks = Math.round(C.pauseMin + r * (C.pauseMax - C.pauseMin));
        }
      } else toward(goal, A.patrolSpeed);
    } else if (actor.mode === "alert" && actor.lastKnownX !== null) actor.facing = actor.lastKnownX < actor.x ? -1 : 1;
    else if (actor.mode === "stalk" && actor.lastKnownX !== null) toward(actor.lastKnownX, A.stalkSpeed, C.strikeRange * 0.6);
    else if (actor.mode === "windup") actor.facing = a.x < actor.x ? -1 : 1;
    else if (actor.mode === "strike") {
      actor.facing = actor.lungeDir; actor.x += actor.lungeDir * A.strikeSpeed;
      if (!actor.struck && !s.hurtTimer && Math.abs(a.x - actor.x) < A.hitRange && Math.abs(a.y - actor.y) < A.hitHeight) {
        actor.struck = true;
        s.health = Math.max(0, s.health - D.creature.damage);
        s.hurtTimer = D.creature.hurtTicks;
        if (!s.health) s.failedAt = s.tick;
        events.push("strike-hit");
      }
    } else if (actor.mode === "flee") toward(a.x < actor.x ? D.roomWidth.max : D.roomWidth.min, A.fleeSpeed);
    actor.x = clamp(actor.x, D.roomWidth.min, D.roomWidth.max);
    if (s.failedAt !== null) break;
  }
  return { actors: set, state: s, events };
}

/**
 * The Temple step with its autonomous actors. `stepSoloV70` runs unchanged; the actors then
 * act on its result. Actors are (re)spawned whenever the room visit key changes.
 */
export function stepSoloV70WithActorsM017(state: SoloV70State, actors: TempleActorsM017 | null, input: SoloV70Input, env: SoloV70Environment):
  { state: SoloV70State; receipts: SoloV70Receipt[]; actors: TempleActorsM017 | null; events: TempleActorEventM017[] } {
  const out = stepSoloV70(state, input, env);
  if (out.state.tick === state.tick) return { ...out, actors, events: [] };
  const group = groupFor(out.state);
  if (!group) return { ...out, actors: null, events: [] };
  const current = actors && actors.key === keyFor(out.state, group) ? actors : spawnTempleActorsM017(out.state);
  if (!current) return { ...out, actors: null, events: [] };
  const acted = stepTempleActorsM017(current, state, out.state, input);
  return { state: acted.state, receipts: out.receipts, actors: acted.actors, events: acted.events };
}

/** Short French label of an actor's mode, for the HUD and QA attributes. */
export const TEMPLE_ACTOR_LABELS_M017: Record<TempleActorModeM017, string> = {
  patrol: "rôde", alert: "aux aguets", stalk: "traque", windup: "BOND ANNONCÉ", strike: "bondit", recover: "se reprend", flee: "fuit", dead: "abattu",
};
