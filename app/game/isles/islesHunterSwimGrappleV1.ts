/** The Isles V1 · the long swim (endurance and breath) and the grapple (app/game/data/islesHunterSwimGrappleV1.json; decision
 * of 13 December 2026, answer 34). MODE_THE_ISLES_20261121.md, section 10: swimming reveals the cloak; the grapple crosses a
 * street or a ravine and climbs to a roof.
 * islesMovementV1 already moves a swimming body; this module adds what a long crossing costs: an endurance that wears with the
 * distance, the cold and the weather, a breath for the swim under the surface, and drowning at the end of both.
 * The grapple is a small machine: the hook flies, holds, and the winch carries the hunter along the line.
 * Pure and deterministic: every step takes its time from the caller. */

/** The data file. */
export interface IslesHunterSwimGrappleRulesV1 {
  swim: {
    max: number; drainPerSecond: number; sprintDrainPerSecond: number; sprintSpeedFactor: number; restRegenPerSecond: number; restCap: number; landRegenPerSecond: number;
    tiredAt: number; tiredSpeedFactor: number; exhaustedSpeedFactor: number; loadPerTrophy: number;
    coldFactor: Record<string, number>; weatherFactor: Record<string, number>;
  };
  breath: {max: number; noMaskMax: number; sprintFactor: number; recoverPerSecond: number; exhaustedSurfaceDrain: number; drownDamagePerSecond: number; gaspAt: number;
    diveSpeedFactor: number; diveExposure: number};
  grapple: {minMeters: number; maxMeters: number; hookSpeed: number; reelSpeed: number; cooldownSeconds: number; anchorKinds: string[];
    noiseFireMeters: number; noiseHitMeters: number; revealSeconds: number};
}

/** The swimmer: endurance left, seconds of breath left, whether he is under the surface, and the warnings already given. */
export interface IslesHunterSwimStateV1 { endurance: number; breath: number; submerged: boolean; tired: boolean; exhausted: boolean; gasping: boolean }

/** One step of the swimmer. `swimming`: in deep water (islesMovementV1 `actor.swimming`); `moving`: he strokes; `sprint`: he forces;
 * `dive`: he wants to be under the surface; `masked`: he wears a biomask; `climate` and `weather`: ids of the living world. */
export interface IslesHunterSwimInputV1 { dt: number; swimming: boolean; moving: boolean; sprint: boolean; dive: boolean; masked: boolean; climate: string; weather: string; trophies: number }

export type IslesHunterSwimEventV1 = "tired" | "exhausted" | "dived" | "surfaced" | "gasp" | "drowning";

/** What the step gives: the factor on the swim speed, the damage of drowning, the factor on the humans' sight range. */
export interface IslesHunterSwimStepV1 { state: IslesHunterSwimStateV1; speedFactor: number; damage: number; exposure: number; sprinting: boolean; events: IslesHunterSwimEventV1[] }

/** A rested hunter, on land. */
export function createIslesHunterSwimV1(rules: IslesHunterSwimGrappleRulesV1, masked = true): IslesHunterSwimStateV1 {
  return {endurance: rules.swim.max, breath: masked ? rules.breath.max : rules.breath.noMaskMax, submerged: false, tired: false, exhausted: false, gasping: false};
}

/** Factor on the wear of a swim: the cold of the climate, the weather, and the trophies carried. */
export function islesHunterSwimWearV1(rules: IslesHunterSwimGrappleRulesV1, climate: string, weather: string, trophies: number): number {
  return (rules.swim.coldFactor[climate] ?? 1) * (rules.swim.weatherFactor[weather] ?? 1) * (1 + rules.swim.loadPerTrophy * Math.max(0, Math.floor(Number.isFinite(trophies) ? trophies : 0)));
}

/** Metres a rested hunter can swim at `swimSpeed` (m/s) before exhaustion, in these conditions: for the map and the warnings. */
export function islesHunterSwimRangeV1(rules: IslesHunterSwimGrappleRulesV1, swimSpeed: number, climate: string, weather: string, trophies: number): number {
  const s = rules.swim, wear = s.drainPerSecond * islesHunterSwimWearV1(rules, climate, weather, trophies);
  const fresh = s.max * (1 - s.tiredAt) / wear, tired = s.max * s.tiredAt / wear;
  return swimSpeed * (fresh + tired * s.tiredSpeedFactor);
}

/** Advances the swimmer by `dt` seconds. On land everything comes back. In the water the endurance wears (faster when forcing, in
 * the cold, in a storm, loaded); still at the surface it comes back part of the way. Under the surface the breath runs; at the
 * surface it returns, unless the hunter is exhausted and swallows water. Without breath he drowns: `damage` is to be taken
 * off his health. A hunter out of breath comes up by himself while he still has endurance. */
export function stepIslesHunterSwimV1(state: IslesHunterSwimStateV1, rules: IslesHunterSwimGrappleRulesV1, input: IslesHunterSwimInputV1): IslesHunterSwimStepV1 {
  const s = rules.swim, b = rules.breath, dt = Math.max(0, input.dt), events: IslesHunterSwimEventV1[] = [];
  const breathMax = input.masked ? b.max : b.noMaskMax;
  const next: IslesHunterSwimStateV1 = {...state, breath: Math.min(state.breath, breathMax)};
  if (!input.swimming) {
    if (next.submerged) { next.submerged = false; events.push("surfaced"); }
    next.endurance = Math.min(s.max, next.endurance + s.landRegenPerSecond * dt);
    next.breath = Math.min(breathMax, next.breath + b.recoverPerSecond * dt);
    next.tired = next.endurance <= s.max * s.tiredAt; next.exhausted = next.endurance <= 0; next.gasping = false;
    return {state: next, speedFactor: 1, damage: 0, exposure: 1, sprinting: false, events};
  }
  const sprinting = input.sprint && input.moving && !next.tired;
  const wear = islesHunterSwimWearV1(rules, input.climate, input.weather, input.trophies);
  if (input.moving) next.endurance = Math.max(0, next.endurance - (sprinting ? s.sprintDrainPerSecond : s.drainPerSecond) * wear * dt);
  else if (!next.submerged && next.endurance < s.max * s.restCap) next.endurance = Math.min(s.max * s.restCap, next.endurance + s.restRegenPerSecond * dt);
  const tired = next.endurance <= s.max * s.tiredAt, exhausted = next.endurance <= 0;
  if (tired && !next.tired) events.push("tired");
  if (exhausted && !next.exhausted) events.push("exhausted");
  next.tired = tired; next.exhausted = exhausted;
  // Under the surface by choice while there is breath; out of breath, the hunter comes up, and does not go down again
  // before he has caught his breath (above the gasping share).
  const wants = input.dive && (next.submerged ? next.breath > 0 : next.breath > breathMax * b.gaspAt);
  if (wants && !next.submerged) { next.submerged = true; events.push("dived"); }
  else if (!wants && next.submerged) { next.submerged = false; events.push("surfaced"); }
  if (next.submerged) next.breath = Math.max(0, next.breath - (sprinting ? b.sprintFactor : 1) * dt);
  else if (exhausted) next.breath = Math.max(0, next.breath - b.exhaustedSurfaceDrain * dt);
  else next.breath = Math.min(breathMax, next.breath + b.recoverPerSecond * dt);
  const gasping = next.breath <= breathMax * b.gaspAt && (next.submerged || exhausted);
  if (gasping && !next.gasping && next.breath > 0) events.push("gasp");
  next.gasping = gasping;
  const damage = next.breath <= 0 ? b.drownDamagePerSecond * dt : 0;
  if (damage > 0 && state.breath > 0) events.push("drowning");
  const speedFactor = (exhausted ? s.exhaustedSpeedFactor : tired ? s.tiredSpeedFactor : sprinting ? s.sprintSpeedFactor : 1) * (next.submerged ? b.diveSpeedFactor : 1);
  return {state: next, speedFactor, damage, exposure: next.submerged ? b.diveExposure : 1, sprinting, events};
}

/** A point of the world, metres; y is up. */
export interface IslesHunterGrapplePointV1 { x: number; y: number; z: number }

/** The grapple: at rest, its hook in flight, its winch pulling, or cooling. `progress`: metres done along the line. */
export interface IslesHunterGrappleStateV1 {
  phase: "ready" | "flying" | "reeling" | "cooling";
  from: IslesHunterGrapplePointV1 | null; anchor: IslesHunterGrapplePointV1 | null;
  progress: number;
  /** Second the hook lands (flying) or the grapple is ready again (cooling). */
  untilSeconds: number;
}

export type IslesHunterGrappleEventV1 = "hooked" | "arrived" | "released";

/** A grapple at rest. */
export function createIslesHunterGrappleV1(): IslesHunterGrappleStateV1 { return {phase: "ready", from: null, anchor: null, progress: 0, untilSeconds: 0}; }

const distance = (a: IslesHunterGrapplePointV1, b: IslesHunterGrapplePointV1) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

/** Whether the hook can hold at a point from here, and why not. `kind`: the tile kind of the column aimed at (its top is the
 * anchor); `lineClear`: nothing stands between the hunter and the anchor (the scene's own ray test). */
export function islesHunterGrappleAimV1(rules: IslesHunterSwimGrappleRulesV1, from: IslesHunterGrapplePointV1, target: IslesHunterGrapplePointV1 & {kind: string}, lineClear: boolean):
  {valid: boolean; meters: number; message: string} {
  const g = rules.grapple, meters = distance(from, target);
  if (!g.anchorKinds.includes(target.kind)) return {valid: false, meters, message: "Le crochet ne tient pas là."};
  if (meters < g.minMeters) return {valid: false, meters, message: "Trop près pour le grappin."};
  if (meters > g.maxMeters) return {valid: false, meters, message: "Hors de portée du grappin (" + g.maxMeters + " m)."};
  if (!lineClear) return {valid: false, meters, message: "Quelque chose barre le câble."};
  return {valid: true, meters, message: "Prise possible à " + Math.round(meters) + " m."};
}

/** Fires the hook. Allowed from the ground, from a wall and from the water (to leave it); refused when the grapple is busy or
 * cooling, when the hunter is `busy` (clinging to a vehicle, dead, taking a trophy), or when the aim is not valid.
 * The shot makes a noise and the line betrays the cloak for a moment. */
export function fireIslesHunterGrappleV1(state: IslesHunterGrappleStateV1, rules: IslesHunterSwimGrappleRulesV1,
  input: {timeSeconds: number; from: IslesHunterGrapplePointV1; target: IslesHunterGrapplePointV1 & {kind: string}; lineClear: boolean; busy: boolean}):
  {state: IslesHunterGrappleStateV1; accepted: boolean; message: string; noiseMeters: number; revealSeconds: number} {
  const refuse = (message: string) => ({state, accepted: false, message, noiseMeters: 0, revealSeconds: 0});
  if (state.phase === "flying" || state.phase === "reeling") return refuse("Le grappin est déjà lancé.");
  if (state.phase === "cooling" && input.timeSeconds < state.untilSeconds) return refuse("Le treuil se réarme.");
  if (input.busy) return refuse("Impossible de lancer le grappin maintenant.");
  const aim = islesHunterGrappleAimV1(rules, input.from, input.target, input.lineClear);
  if (!aim.valid) return refuse(aim.message);
  const g = rules.grapple, {x, y, z} = input.target;
  return {state: {phase: "flying", from: {...input.from}, anchor: {x, y, z}, progress: 0, untilSeconds: input.timeSeconds + aim.meters / g.hookSpeed}, accepted: true,
    message: "Grappin lancé.", noiseMeters: g.noiseFireMeters, revealSeconds: g.revealSeconds};
}

/** Advances the grapple. Flying: the hook lands (`hooked`, with the noise of the impact). Reeling: the winch carries the hunter
 * along the line; `position` is where his body is, to be given to the actor; at the end he stands on the anchor (`arrived`).
 * `release` lets go: he keeps the speed of the winch along the line (`velocity`) and falls from where he is. */
export function stepIslesHunterGrappleV1(state: IslesHunterGrappleStateV1, rules: IslesHunterSwimGrappleRulesV1, input: {timeSeconds: number; dt: number; release?: boolean}):
  {state: IslesHunterGrappleStateV1; position: IslesHunterGrapplePointV1 | null; velocity: IslesHunterGrapplePointV1 | null; noiseMeters: number; events: IslesHunterGrappleEventV1[]} {
  const g = rules.grapple, now = input.timeSeconds, still = {state, position: null, velocity: null, noiseMeters: 0, events: [] as IslesHunterGrappleEventV1[]};
  const cooling = (): IslesHunterGrappleStateV1 => ({phase: "cooling", from: null, anchor: null, progress: 0, untilSeconds: now + g.cooldownSeconds});
  if (state.phase === "cooling") return now >= state.untilSeconds ? {...still, state: createIslesHunterGrappleV1()} : still;
  if (state.phase === "ready" || !state.from || !state.anchor) return still;
  const length = distance(state.from, state.anchor);
  const at = (progress: number): IslesHunterGrapplePointV1 => { const t = length > 0 ? progress / length : 1;
    return {x: state.from!.x + (state.anchor!.x - state.from!.x) * t, y: state.from!.y + (state.anchor!.y - state.from!.y) * t, z: state.from!.z + (state.anchor!.z - state.from!.z) * t}; };
  if (state.phase === "flying") {
    if (input.release) return {...still, state: cooling(), events: ["released"]};
    return now >= state.untilSeconds ? {...still, state: {...state, phase: "reeling", progress: 0}, noiseMeters: g.noiseHitMeters, events: ["hooked"]} : still;
  }
  if (input.release) {
    const k = length > 0 ? g.reelSpeed / length : 0;
    return {state: cooling(), position: at(state.progress), noiseMeters: 0, events: ["released"],
      velocity: {x: (state.anchor.x - state.from.x) * k, y: (state.anchor.y - state.from.y) * k, z: (state.anchor.z - state.from.z) * k}};
  }
  const progress = Math.min(length, state.progress + g.reelSpeed * Math.max(0, input.dt));
  if (progress >= length) return {state: cooling(), position: {...state.anchor}, velocity: null, noiseMeters: 0, events: ["arrived"]};
  return {state: {...state, progress}, position: at(progress), velocity: null, noiseMeters: 0, events: []};
}
