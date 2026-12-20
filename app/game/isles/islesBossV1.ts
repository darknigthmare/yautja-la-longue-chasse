/**
 * The Isles V1 · the two boss fights of the Hale arc (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md: I-MP-07 « La salle »,
 * Rhea Kost in the trophy room of the manor of Halcyon Cay; I-MP-08 « La chasse de Hale », Augustin Hale on the glacier of
 * Frost Isle) and the heat gauge of Frost Isle. Data: app/game/data/islesBossesV1.json; no value of play lives in this code.
 *
 * Pure and deterministic: a fight is a state and `stepIslesBossV1(rules, state, input, dt)` returns the next state and its
 * events. The only randomness (does a shot hit?) comes from a mulberry32 generator kept in the state and seeded at creation,
 * so the same seed and the same inputs give the same fight. The clock of the fight is the sum of the `dt` it is given.
 *
 * A boss goes through its phases in order. A phase ends when the health (a fraction of the maximum) falls to `until.health`,
 * after `until.seconds`, or when the part `until.part` is destroyed (the shoulder gun of Hale). A phase may close the doors and
 * fill the arena with gas (Kost, phase 2): the gas hurts the hunter on the floor, not on a height nor in a shelter, and stops
 * when the phase ends. A disarmed phase (Hale, phase 3) has no attack: it waits for the final choice, made by
 * `islesBossChoiceV1`, by a blow (to finish him) or by walking away (to leave him to the cold).
 */

import type {IslesBossTacticsV1} from "./islesBossTacticsV1";

/** Weapon of a blow given to the boss. */
export type IslesBossWeaponV1 = "blade" | "plasma";

/** The three ends of the fight of Hale. */
export type IslesBossChoiceV1 = "finish" | "cold" | "argos";

/** One attack of a phase: range (and minimum range), damage, seconds between two, chance to hit and its factors. */
export interface IslesBossAttackV1 {
  id: string; label: string;
  range: number; minRange?: number;
  damage: number; cadence: number; accuracy: number;
  /** The chance to hit is multiplied by these when the hunter is camouflaged, and when he moves. */
  cloakedFactor: number; movingFactor: number;
}

/** What the boss sees: the hunter uncamouflaged within `range`; camouflaged and still within `cloakedRange`;
 * camouflaged and moving within `cloakedMovingRange`. */
export interface IslesBossSightV1 { range: number; cloakedRange: number; cloakedMovingRange: number }

/** A shelter from the gas: a circle around the arena origin, offset in metres. */
export interface IslesBossShelterV1 { offset: [number, number]; radius: number; label?: string }

/** The gas of a phase: a circle around the arena origin; it hurts `dps` a second below `safeHeight` over the arena floor. */
export interface IslesBossGasV1 { offset: [number, number]; radius: number; dps: number; safeHeight: number; shelters: IslesBossShelterV1[] }

export interface IslesBossLineV1 { speaker: string; text: string }

export interface IslesBossPhaseV1 {
  id: string; label: string;
  /** Said when the phase starts, and when it ends. */
  text?: string; exitText?: string; line?: IslesBossLineV1;
  until: {health?: number; seconds?: number; part?: string};
  /** The phase closes the doors of the arena while it lasts. */
  doors?: boolean;
  gas?: IslesBossGasV1;
  /** No attack: the boss waits for the final choice. */
  disarmed?: boolean;
  sight: IslesBossSightV1 | null;
  /** Metres a second, and the distance the boss keeps to the hunter when he sees him. */
  speed: number; keepRange: number;
  /** Factor of the damage of a blow to the body, by weapon. */
  damageTaken: Record<IslesBossWeaponV1, number>;
  /** The health does not fall under this fraction during the phase. */
  holdHealth?: number;
  attacks: IslesBossAttackV1[];
}

/** A part one can aim at and destroy (the shoulder gun of Hale). */
export interface IslesBossPartV1 { id: string; label: string; health: number; damageTaken: Record<IslesBossWeaponV1, number> }

export interface IslesBossTrophyV1 { kind: string; label: string; honor: number }

/** What a choice of the end gives: honour, reputation levels (negative: lost), a grave fault, the Bad Blood status, entries of
 * the codex, trophies and flags of the world (cordonDown, ironhookEarly, weaponRecovered). */
export interface IslesBossEffectsV1 {
  honor: number; reputation: number; fault: boolean; badBlood: boolean;
  codex: string[]; trophies: IslesBossTrophyV1[]; flags: string[];
  text?: string; line?: IslesBossLineV1;
}

export interface IslesBossChoiceRulesV1 {
  /** Metres from the boss at which the hunter, walking away, leaves him to the cold. */
  leaveMeters: number;
  /** Given whatever the choice (the weapon returned, the mask). */
  reward: IslesBossEffectsV1;
  options: Record<IslesBossChoiceV1, IslesBossEffectsV1 & {label: string}>;
}

export interface IslesBossDefV1 {
  id: string; label: string; mission: string;
  health: number;
  /** The boss never goes further than this from the origin of its arena. */
  leash: number;
  /** Radius in metres of the body sphere that ranged shots and splashes test (centre 1 m above its feet); absent, the
   * generic 0.55 m of the arsenal. Hale is broader: armour plates and the shoulder gun (ISLES-RETOUR-DU-CHASSEUR). */
  hitRadius?: number;
  parts: IslesBossPartV1[];
  phases: IslesBossPhaseV1[];
  /** Killed: honour, trophy. */
  defeat?: {honor: number; trophy: IslesBossTrophyV1; text?: string};
  /** Spared at the end of its last (disarmed) phase: the choice. */
  choice?: IslesBossChoiceRulesV1;
  /** Combat tactics (Story ISLES-IA-ANIM, islesBossTacticsV1): strafe, dodge, telegraph, stagger, roar. Absent: none. */
  tacticsV1?: IslesBossTacticsV1;
}

/** A source of heat; `model` (islesModelsV1) shows a parked vehicle there, e.g. Hale's helicopter. */
export interface IslesHeatSourceRuleV1 { zone: string; offset: [number, number]; radius: number; label: string; model?: string; facing?: number }

export interface IslesHeatRulesV1 {
  island: string; zones: string[]; blizzardWeather: string[];
  max: number; start: number; low: number;
  lossPerSecond: number; blizzardLossPerSecond: number; gainPerSecond: number; restGainPerSecond: number; damagePerSecond: number;
  sources: IslesHeatSourceRuleV1[];
}

export interface IslesBossesRulesV1 { bosses: Record<string, IslesBossDefV1>; heat: IslesHeatRulesV1 }

export type IslesBossStatusV1 = "fighting" | "awaitingChoice" | "defeated" | "resolved";

export interface IslesBossPointV1 { x: number; y: number; z: number }

/** A fight under way. Positions in metres of the world (y: height of the floor). */
export interface IslesBossStateV1 {
  boss: string; status: IslesBossStatusV1;
  phase: number; health: number; parts: Record<string, number>;
  x: number; y: number; z: number;
  /** Centre of the arena: the gas, the shelters and the leash are measured from it. */
  origin: IslesBossPointV1;
  seconds: number; phaseSeconds: number;
  /** Seconds before each attack of the phase can strike again. */
  cooldowns: Record<string, number>;
  sees: boolean; doorsClosed: boolean; gas: boolean;
  rng: number;
  choice: IslesBossChoiceV1 | null;
  /** Tactics only (all optional): seconds left of a stagger, of the roar of a phase, of a dodge; before the next dodge; of the
   * current strafe; side (+1/-1) of the strafe or dodge; the attack being telegraphed; clock of the last attack; moved this step. */
  stagger?: number; roar?: number; dodge?: number; dodgeReady?: number; strafeLeft?: number; side?: number;
  windup?: string | null; attackAt?: number; moving?: boolean;
}

/** What the world tells the fight each step. */
export interface IslesBossInputV1 {
  hunter: IslesBossPointV1;
  cloaked: boolean; moving: boolean;
  /** Nothing hides the hunter from the boss (walls, rock); true when omitted. */
  lineOfSight?: boolean;
  /** The hunter stands in a shelter from the gas known to the world (besides the height and the shelters of the data). */
  sheltered?: boolean;
  /** Blows given to the boss this step; `target` is "body" (default) or the id of a part. */
  hits: {damage: number; weapon: IslesBossWeaponV1; target?: string}[];
  /** Optional live-host receipt for each actual body-health decrease, using its original hits index.
   * Part-only/blocked hits and final choices produce no receipt. This changes neither state nor events.
   */
  onHitApplied?: (index: number, healthBefore: number, healthAfter: number) => void;
  /** Whether the boss may stand at a point (walls, water); every point when omitted. */
  canStand?: (x: number, z: number) => boolean;
  /** The hunter fired during this step (a boss with tactics may dodge). */
  threatened?: boolean;
  /** ISLES-LOT-AO: the hunter was carried away from a boss that waits for its choice (he fell and rose elsewhere) and has not
   * come back yet: his distance does not « leave the boss to the cold ». Absent or false: the rule as before. */
  carriedAway?: boolean;
}

export type IslesBossEventV1 =
  | {type: "phase"; boss: string; phase: number; id: string; label: string; text?: string}
  | {type: "phaseEnd"; boss: string; phase: number; text?: string}
  | {type: "line"; boss: string; speaker: string; text: string}
  | {type: "doors"; boss: string; closed: boolean}
  | {type: "gas"; boss: string; on: boolean}
  | {type: "spotted"; boss: string}
  | {type: "lost"; boss: string}
  | {type: "attack"; boss: string; attack: string; label: string; hit: boolean; damage: number}
  | {type: "partDestroyed"; boss: string; part: string; label: string}
  | {type: "defeated"; boss: string; honor: number; trophy: IslesBossTrophyV1; text?: string}
  | {type: "choiceAwaited"; boss: string; options: {id: IslesBossChoiceV1; label: string}[]}
  | {type: "choice"; boss: string; choice: IslesBossChoiceV1; effects: IslesBossEffectsV1};

export interface IslesBossStepV1 {
  state: IslesBossStateV1; events: IslesBossEventV1[];
  /** Damage dealt to the hunter this step (attacks and gas). */
  hunterDamage: number;
  /** Receipts after armour and phase limits, indexed into this step's input.
   * Part damage must never be treated as a confirmed wound to the whole body. */
  appliedHitsV284?: {index: number; target: string; healthBefore: number; healthAfter: number}[];
}

/** Next value in [0, 1) of the generator kept in `holder.rng` (mulberry32). */
function draw(holder: {rng: number}): number {
  holder.rng = (holder.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

function defOf(rules: IslesBossesRulesV1, id: string): IslesBossDefV1 {
  const def = rules.bosses[id];
  if (!def) throw new Error("islesBossV1: boss inconnu " + id);
  return def;
}

const readyCooldowns = (phase: IslesBossPhaseV1): Record<string, number> =>
  Object.fromEntries(phase.attacks.map(attack => [attack.id, attack.cadence]));

/** A fight about to start: the boss at `at` (the origin of its arena), full health, first phase, nothing said yet. The events of
 * the first phase are given by the first step. */
export function createIslesBossV1(rules: IslesBossesRulesV1, bossId: string, at: IslesBossPointV1, seed: number): IslesBossStateV1 {
  const def = defOf(rules, bossId);
  return {
    boss: bossId, status: "fighting", phase: -1, health: def.health,
    parts: Object.fromEntries(def.parts.map(part => [part.id, part.health])),
    x: at.x, y: at.y, z: at.z, origin: {...at},
    seconds: 0, phaseSeconds: 0, cooldowns: {}, sees: false, doorsClosed: false, gas: false,
    rng: seed | 0, choice: null,
  };
}

/** The phase now (the first one before the first step). */
export function islesBossPhaseV1(rules: IslesBossesRulesV1, state: IslesBossStateV1): IslesBossPhaseV1 {
  const def = defOf(rules, state.boss);
  return def.phases[Math.max(0, Math.min(def.phases.length - 1, state.phase))];
}

/** Whether the boss sees the hunter at `distance`, by the sight of its phase. */
export function islesBossSeesV1(sight: IslesBossSightV1 | null, distance: number, cloaked: boolean, moving: boolean, lineOfSight = true): boolean {
  if (!sight || !lineOfSight) return false;
  const reach = !cloaked ? sight.range : moving ? sight.cloakedMovingRange : sight.cloakedRange;
  return distance <= reach;
}

/** Whether the gas of a phase hurts the hunter: within its circle, on the floor (under the safe height), out of its shelters. */
export function islesBossGasHurtsV1(gas: IslesBossGasV1, origin: IslesBossPointV1, hunter: IslesBossPointV1, sheltered = false): boolean {
  if (sheltered || hunter.y - origin.y >= gas.safeHeight - 1e-6) return false;
  if (Math.hypot(hunter.x - (origin.x + gas.offset[0]), hunter.z - (origin.z + gas.offset[1])) > gas.radius) return false;
  return !gas.shelters.some(shelter => Math.hypot(hunter.x - (origin.x + shelter.offset[0]), hunter.z - (origin.z + shelter.offset[1])) <= shelter.radius);
}

function enterPhase(def: IslesBossDefV1, s: IslesBossStateV1, index: number, events: IslesBossEventV1[]) {
  const phase = def.phases[index];
  s.phase = index; s.phaseSeconds = 0; s.cooldowns = readyCooldowns(phase);
  events.push({type: "phase", boss: def.id, phase: index, id: phase.id, label: phase.label, ...(phase.text ? {text: phase.text} : {})});
  if (phase.line) events.push({type: "line", boss: def.id, speaker: phase.line.speaker, text: phase.line.text});
  if (phase.doors && !s.doorsClosed) { s.doorsClosed = true; events.push({type: "doors", boss: def.id, closed: true}); }
  if (phase.gas && !s.gas) { s.gas = true; events.push({type: "gas", boss: def.id, on: true}); }
  // Tactics: a new phase (after the first) opens with a roar.
  if (def.tacticsV1 && index > 0 && !phase.disarmed) s.roar = def.tacticsV1.roarSeconds;
  if (phase.disarmed && def.choice) {
    s.status = "awaitingChoice";
    events.push({type: "choiceAwaited", boss: def.id,
      options: (Object.keys(def.choice.options) as IslesBossChoiceV1[]).map(id => ({id, label: def.choice!.options[id].label}))});
  }
}

function leavePhase(def: IslesBossDefV1, s: IslesBossStateV1, events: IslesBossEventV1[]) {
  const phase = def.phases[s.phase];
  if (!phase) return;
  if (phase.exitText) events.push({type: "phaseEnd", boss: def.id, phase: s.phase, text: phase.exitText});
  if (s.gas) { s.gas = false; events.push({type: "gas", boss: def.id, on: false}); }
  if (s.doorsClosed) { s.doorsClosed = false; events.push({type: "doors", boss: def.id, closed: false}); }
}

function phaseOver(def: IslesBossDefV1, s: IslesBossStateV1): boolean {
  const until = def.phases[s.phase].until;
  if (until.health !== undefined && s.health <= until.health * def.health) return true;
  if (until.seconds !== undefined && s.phaseSeconds >= until.seconds) return true;
  return until.part !== undefined && (s.parts[until.part] ?? 0) <= 0;
}

/** The final choice of a boss that waits for it (Hale, phase 3): its effects, the reward of the fight added. Returns the state
 * resolved and the effects; null effects (and the state unchanged) when the boss waits for no choice or the choice is unknown. */
export function islesBossChoiceV1(rules: IslesBossesRulesV1, state: IslesBossStateV1, choice: IslesBossChoiceV1):
  {state: IslesBossStateV1; effects: IslesBossEffectsV1 | null} {
  const def = defOf(rules, state.boss), option = def.choice?.options[choice];
  if (state.status !== "awaitingChoice" || !def.choice || !option) return {state, effects: null};
  const reward = def.choice.reward;
  const effects: IslesBossEffectsV1 = {
    honor: reward.honor + option.honor, reputation: reward.reputation + option.reputation,
    fault: reward.fault || option.fault, badBlood: reward.badBlood || option.badBlood,
    codex: [...reward.codex, ...option.codex], trophies: [...reward.trophies, ...option.trophies], flags: [...reward.flags, ...option.flags],
    ...(option.text ? {text: option.text} : {}), ...(option.line ? {line: option.line} : {}),
  };
  return {state: {...state, status: "resolved", choice}, effects};
}

/** The part a blow goes for (ISLES-RETOUR-DU-CHASSEUR, `parts[].damageTaken` of the boss data): the first part still holding.
 * A blade blow goes for it only when the data lets the blade damage it (Hale's shoulder gun, Petrov's jammer, Mara's
 * bracelet); otherwise it lands on the body. A ranged shot always meets the part first, even one immune to it (Mara's
 * bracelet shrugs plasma off). A status pulse never retargets a part. Unknown definition: the ranged shot keeps meeting the
 * first live part, the blade the body. */
export function islesBossHitTargetV1(defParts: readonly IslesBossPartV1[] | undefined, parts: Readonly<Record<string, number>>,
  weapon: IslesBossWeaponV1, status = false): string | undefined {
  if (status) return undefined;
  if (!defParts) return weapon === "plasma" ? Object.entries(parts).find(([, left]) => left > 0)?.[0] : undefined;
  const part = defParts.find(item => (parts[item.id] ?? 0) > 0);
  if (!part) return undefined;
  return weapon === "plasma" || (part.damageTaken[weapon] ?? 0) > 0 ? part.id : undefined;
}

/** One step of a fight. Order: the clock, the blows given to the boss, the phases, what the boss sees, where it goes, its
 * attacks, the gas; then, while it waits for the choice, a blow finishes it and walking away leaves it to the cold. */
export function stepIslesBossV1(rules: IslesBossesRulesV1, state: IslesBossStateV1, input: IslesBossInputV1, dt: number): IslesBossStepV1 {
  const def = defOf(rules, state.boss), events: IslesBossEventV1[] = [];
  if (state.status === "defeated" || state.status === "resolved") return {state, events, hunterDamage: 0};
  const s: IslesBossStateV1 = {...state, origin: {...state.origin}, parts: {...state.parts}, cooldowns: {...state.cooldowns}};
  const step = Math.max(0, dt);
  if (s.phase < 0) enterPhase(def, s, 0, events);
  else { s.seconds += step; s.phaseSeconds += step; }

  // While it waits for the choice, a blow finishes the boss.
  if (s.status === "awaitingChoice" && input.hits.some(hit => hit.damage > 0)) return resolve(rules, s, "finish", events);

  // Blows: a part while it holds, else the body, by the factors of the weapon; the health is held by the phase.
  let phase = def.phases[s.phase];
  const appliedHitsV284: NonNullable<IslesBossStepV1["appliedHitsV284"]> = [];
  for (const [index, hit] of input.hits.entries()) {
    if (hit.damage <= 0) continue;
    const part = hit.target && hit.target !== "body" ? def.parts.find(item => item.id === hit.target) : undefined;
    if (part) {
      if ((s.parts[part.id] ?? 0) <= 0) continue;
      const healthBefore = s.parts[part.id];
      s.parts[part.id] = Math.max(0, s.parts[part.id] - hit.damage * part.damageTaken[hit.weapon]);
      appliedHitsV284.push({index, target: part.id, healthBefore, healthAfter: s.parts[part.id]});
      if (s.parts[part.id] <= 0) events.push({type: "partDestroyed", boss: def.id, part: part.id, label: part.label});
      continue;
    }
    const healthBefore = s.health;
    s.health = Math.max(0, s.health - hit.damage * phase.damageTaken[hit.weapon]);
    // Tactics: a heavy blow staggers it.
    if (def.tacticsV1 && hit.damage * phase.damageTaken[hit.weapon] >= def.tacticsV1.staggerDamage) s.stagger = def.tacticsV1.staggerSeconds;
    if (phase.holdHealth !== undefined) s.health = Math.max(s.health, phase.holdHealth * def.health);
    // Both receipts report the same native nonlethal floor without changing damage.
    const healthAfter = s.health <= 0 && !def.defeat ? Math.min(1, def.health) : s.health;
    appliedHitsV284.push({index, target: "body", healthBefore, healthAfter});
    if (healthAfter < healthBefore) input.onHitApplied?.(index, healthBefore, healthAfter);
  }
  // A boss without a death (Hale) is never killed by blows: it goes on to its last phase.
  if (s.health <= 0 && !def.defeat) s.health = Math.min(1, def.health);

  // Killed: the fight ends, the doors open, the gas falls.
  if (s.health <= 0) {
    leavePhase(def, s, events);
    s.status = "defeated"; s.sees = false;
    if (def.defeat) events.push({type: "defeated", boss: def.id, honor: def.defeat.honor, trophy: def.defeat.trophy, ...(def.defeat.text ? {text: def.defeat.text} : {})});
    return {state: s, events, hunterDamage: 0, appliedHitsV284};
  }
  // Phases: one may follow another in the same step (a heavy blow).
  while (s.status === "fighting" && s.phase + 1 < def.phases.length && phaseOver(def, s)) {
    leavePhase(def, s, events);
    enterPhase(def, s, s.phase + 1, events);
  }
  phase = def.phases[s.phase];

  const away = Math.hypot(input.hunter.x - s.x, input.hunter.z - s.z);
  if (s.status === "awaitingChoice") {
    // ISLES-LOT-AO: carried away (a fall, a rising elsewhere), the hunter did not walk away: the boss keeps waiting.
    if (def.choice && away >= def.choice.leaveMeters && !input.carriedAway) return {...resolve(rules, s, "cold", events), appliedHitsV284};
    if (s.sees) { s.sees = false; events.push({type: "lost", boss: def.id}); }
    return {state: s, events, hunterDamage: 0, appliedHitsV284};
  }

  const sees = islesBossSeesV1(phase.sight, away, input.cloaked, input.moving, input.lineOfSight ?? true);
  if (sees !== s.sees) events.push({type: sees ? "spotted" : "lost", boss: def.id});
  s.sees = sees;

  // Tactics: a stagger or a roar holds the boss in place, its attacks waiting.
  const tactics = def.tacticsV1;
  let busy = false;
  if (tactics) {
    s.stagger = Math.max(0, (s.stagger ?? 0) - step); s.roar = Math.max(0, (s.roar ?? 0) - step);
    s.dodge = Math.max(0, (s.dodge ?? 0) - step); s.dodgeReady = Math.max(0, (s.dodgeReady ?? 0) - step);
    busy = s.stagger > 0 || s.roar > 0;
    s.moving = false;
  }
  /** Moves the boss by (dx, dz) metres, never past its leash nor where it cannot stand. Returns whether it moved. */
  const move = (dx: number, dz: number): boolean => {
    let x = s.x + dx, z = s.z + dz;
    const fromOrigin = Math.hypot(x - s.origin.x, z - s.origin.z);
    if (fromOrigin > def.leash) { x = s.origin.x + (x - s.origin.x) / fromOrigin * def.leash; z = s.origin.z + (z - s.origin.z) / fromOrigin * def.leash; }
    if (input.canStand && !input.canStand(x, z)) return false;
    const moved = Math.hypot(x - s.x, z - s.z) > 1e-6;
    s.x = x; s.z = z;
    if (tactics && moved) s.moving = true;
    return moved;
  };
  /** Sideways (perpendicular to the hunter) at `speed` metres a second, on the current side; turns back when blocked. */
  const sideways = (speed: number) => {
    if (away < 1e-6) return;
    const side = s.side ?? 1, ux = (input.hunter.z - s.z) / away * side, uz = -(input.hunter.x - s.x) / away * side;
    if (!move(ux * speed * step, uz * speed * step)) s.side = -side;
  };
  if (tactics && !busy && sees && input.threatened && (s.dodgeReady ?? 0) <= 0) {
    s.dodge = tactics.dodgeSeconds; s.dodgeReady = tactics.dodgeCooldown; s.side = -(s.side ?? 1);
  }
  // Movement: toward the hunter it sees, down to the range it keeps, never past its leash.
  if (busy) { /* held in place */ }
  else if (tactics && (s.dodge ?? 0) > 0) sideways(tactics.dodgeMeters / Math.max(0.05, tactics.dodgeSeconds));
  else if (sees && away > phase.keepRange && phase.speed > 0) {
    const stride = Math.min(phase.speed * step, away - phase.keepRange);
    move((input.hunter.x - s.x) / away * stride, (input.hunter.z - s.z) / away * stride);
  } else if (tactics && sees && phase.speed > 0) {
    // At the range it keeps, it circles the hunter instead of standing still, changing side from time to time.
    s.strafeLeft = (s.strafeLeft ?? 0) - step;
    if (s.strafeLeft <= 0) { s.strafeLeft = tactics.strafeSeconds; s.side = -(s.side ?? 1); }
    sideways(Math.min(tactics.strafeSpeed, phase.speed));
  }

  // Attacks: the first one of the phase within range and ready.
  let hunterDamage = 0;
  if (!busy) for (const attack of phase.attacks) s.cooldowns[attack.id] = Math.max(0, (s.cooldowns[attack.id] ?? 0) - step);
  if (tactics) {
    // The telegraph: the attack about to strike, shown before it does (the cadence is unchanged).
    const distance = Math.hypot(input.hunter.x - s.x, input.hunter.z - s.z);
    s.windup = sees && !busy ? phase.attacks.find(item => distance <= item.range && distance >= (item.minRange ?? 0)
      && (s.cooldowns[item.id] ?? 0) > 0 && (s.cooldowns[item.id] ?? 0) <= tactics.telegraphSeconds)?.id ?? null : null;
  }
  if (sees && !busy && !(tactics && (s.dodge ?? 0) > 0)) {
    const distance = Math.hypot(input.hunter.x - s.x, input.hunter.z - s.z);
    const attack = phase.attacks.find(item => distance <= item.range && distance >= (item.minRange ?? 0) && (s.cooldowns[item.id] ?? 0) <= 0);
    if (attack) {
      const chance = attack.accuracy * (input.cloaked ? attack.cloakedFactor : 1) * (input.moving ? attack.movingFactor : 1);
      const hit = draw(s) < chance;
      s.cooldowns[attack.id] = attack.cadence;
      if (hit) hunterDamage += attack.damage;
      if (tactics) { s.attackAt = s.seconds; s.windup = null; }
      events.push({type: "attack", boss: def.id, attack: attack.id, label: attack.label, hit, damage: hit ? attack.damage : 0});
    }
  }
  // Gas: on the floor of the arena, out of a shelter.
  if (s.gas && phase.gas && islesBossGasHurtsV1(phase.gas, s.origin, input.hunter, input.sheltered)) hunterDamage += phase.gas.dps * step;
  return {state: s, events, hunterDamage, appliedHitsV284};
}

function resolve(rules: IslesBossesRulesV1, s: IslesBossStateV1, choice: IslesBossChoiceV1, events: IslesBossEventV1[]): IslesBossStepV1 {
  const out = islesBossChoiceV1(rules, s, choice);
  if (out.effects) {
    if (out.effects.line) events.push({type: "line", boss: s.boss, speaker: out.effects.line.speaker, text: out.effects.line.text});
    events.push({type: "choice", boss: s.boss, choice, effects: out.effects});
  }
  return {state: {...out.state, sees: false}, events, hunterDamage: 0};
}

// ——— Heat gauge of Frost Isle ———

export interface IslesHeatStateV1 { heat: number; low: boolean; empty: boolean }

export type IslesHeatEventV1 = {type: "heatLow"} | {type: "heatEmpty"} | {type: "heatBack"};

export function createIslesHeatV1(rules: IslesHeatRulesV1): IslesHeatStateV1 {
  const heat = Math.min(rules.max, rules.start);
  return {heat, low: heat <= rules.low, empty: heat <= 0};
}

/** Whether the hunter is out in the cold: on the island of the rules, in one of its cold zones, and not inside. */
export function islesHeatExposedV1(rules: IslesHeatRulesV1, islandId: string | null, zoneId: string | null, inside: boolean): boolean {
  return !inside && islandId === rules.island && zoneId !== null && rules.zones.includes(zoneId);
}

/** Whether a type of weather counts as a blizzard for the gauge. */
export function islesHeatBlizzardV1(rules: IslesHeatRulesV1, weatherType: string | null): boolean {
  return weatherType !== null && rules.blizzardWeather.includes(weatherType);
}

/** The sources of heat of the data, in metres (`zoneAt` gives a zone centre); unknown zones are left out. */
export function islesHeatSourcesV1(rules: IslesHeatRulesV1, zoneAt: (zoneId: string) => {x: number; z: number} | null):
  {x: number; z: number; radius: number; label: string; model?: string; facing: number}[] {
  return rules.sources.flatMap(source => {
    const at = zoneAt(source.zone);
    return at ? [{x: at.x + source.offset[0], z: at.z + source.offset[1], radius: source.radius, label: source.label,
      ...(source.model ? {model: source.model} : {}), facing: source.facing ?? 0}] : [];
  });
}

/** Whether the hunter stands within reach of one of the sources. */
export function islesHeatNearSourceV1(sources: {x: number; z: number; radius: number}[], x: number, z: number): boolean {
  return sources.some(source => Math.hypot(x - source.x, z - source.z) <= source.radius);
}

/** One step of the gauge: near a source it rises; out in the cold it falls (faster in a blizzard); elsewhere it rises by the
 * rest rate. Empty out in the cold, it hurts the hunter `damagePerSecond`. Pure. */
export function stepIslesHeatV1(rules: IslesHeatRulesV1, state: IslesHeatStateV1,
  input: {exposed: boolean; blizzard: boolean; nearSource: boolean; dt: number}): {state: IslesHeatStateV1; damage: number; events: IslesHeatEventV1[]} {
  const dt = Math.max(0, input.dt), events: IslesHeatEventV1[] = [];
  const rate = input.nearSource ? rules.gainPerSecond
    : input.exposed ? -(rules.lossPerSecond + (input.blizzard ? rules.blizzardLossPerSecond : 0))
      : rules.restGainPerSecond;
  const before = state.heat, after = Math.max(0, Math.min(rules.max, before + rate * dt));
  // Damage out in the cold, for the part of the step spent with the gauge empty.
  const cold = input.exposed && !input.nearSource;
  const emptySeconds = !cold || after > 0 ? 0 : before <= 0 ? dt : dt - before / -rate;
  const damage = rules.damagePerSecond * Math.max(0, emptySeconds);
  const low = after <= rules.low, empty = after <= 0;
  if (low && !state.low) events.push({type: "heatLow"});
  if (empty && !state.empty) events.push({type: "heatEmpty"});
  if (!low && state.low) events.push({type: "heatBack"});
  return {state: {heat: after, low, empty}, damage, events};
}
