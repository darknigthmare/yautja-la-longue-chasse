/**
 * The Isles · Bible suite · other hunters of the archipelago (docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md, I-IA-12
 * « Yautja IA » and I-IA-13 « Bad Blood IA (Thar-Kesh) », I-PNJ-16). Design numbers and their reasons:
 * docs/campagne/ISLES_SUITE_HUNTERS_20261213.md.
 *
 * Two pure, deterministic systems. Every input of the world (the hunter, his honour, his marked prey, the prey, the zones of
 * the islands, the ground) is given to each step; nothing is read from a global. The only randomness comes from a mulberry32
 * generator kept in the state and seeded at creation: the same seed and the same inputs give the same hunt.
 *
 * 1. Rivals (I-IA-12): two to four Yautja of the common hunting ground, each with a name, a reason to be here and his own
 *    thresholds. State machine: roam → stalk (his own prey) → claim (the hunter's marked prey, once he has seen the mark left
 *    unattended long enough: he warns first, then takes it openly, or leaves his sign by it, and yields when the hunter comes
 *    back) ; greet (he sees an honourable hunter) ; avoid (he sees a dishonoured one). A rival judges only what he perceives:
 *    the hunter in his sight (less when camouflaged), the marks or the scratch on his mask, the mark on a prey within reach.
 * 2. Thar-Kesh, Bad Blood (I-IA-13): dormant until the hunter's progress reaches a threshold, then moves from island to island
 *    on a route, leaving victims (adults only) whose bodies carry clues. Enough clues and the hunter knows where he is; on the
 *    same island and close enough, the final fight starts. The fight reuses the boss engine (islesBossV1): his phases are data
 *    turned into an IslesBossDefV1; his defeat gives honour and his scratched mask.
 *
 * Children (lycéen, enfant) are never prey, victims nor targets: every entry flagged `child` is ignored by both systems.
 */

import {createIslesBossV1, stepIslesBossV1, type IslesBossAttackV1, type IslesBossDefV1, type IslesBossesRulesV1, type IslesBossEventV1,
  type IslesBossInputV1, type IslesBossSightV1, type IslesBossStateV1, type IslesBossStepV1, type IslesBossTrophyV1,
  type IslesBossWeaponV1} from "./islesBossV1";

// ---------------------------------------------------------------------------------------------------------------- shared

/** A zone of an island, as the host knows it (centre in metres of the world, radius in metres). */
export interface IslesSuiteZoneV1 { id: string; island: string; x: number; z: number; radius: number }

/** A prey the rivals may see. `child`: never a prey (always ignored). `human`: rivals never hunt it (Thar-Kesh is another
 * matter, see his victims). */
export interface IslesSuitePreyV1 { id: string; species: string; island: string; x: number; z: number; alive: boolean; child?: boolean; human?: boolean }

/** Next value in [0, 1) of the generator kept in `holder.rng` (mulberry32, as islesBossV1). */
function draw(holder: {rng: number}): number {
  holder.rng = (holder.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

const pick = <T>(holder: {rng: number}, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(draw(holder) * list.length))];
const distance = (a: {x: number; z: number}, b: {x: number; z: number}): number => Math.hypot(b.x - a.x, b.z - a.z);
/** Heading in radians, 0 towards +z, as the Enforcer of islesHunterBadBloodStatusV1. */
const headingTo = (from: {x: number; z: number}, to: {x: number; z: number}, fallback: number): number =>
  from.x === to.x && from.z === to.z ? fallback : Math.atan2(to.x - from.x, to.z - from.z);
const finite = (value: unknown, fallback: number): number => typeof value === "number" && Number.isFinite(value) ? value : fallback;

/** A point drawn in a zone, within `share` of its radius. */
function pointIn(holder: {rng: number}, zone: IslesSuiteZoneV1, share: number): {x: number; z: number} {
  const angle = draw(holder) * Math.PI * 2, meters = Math.sqrt(draw(holder)) * zone.radius * share;
  return {x: zone.x + Math.sin(angle) * meters, z: zone.z + Math.cos(angle) * meters};
}

// ---------------------------------------------------------------------------------------------------------- rival hunters

/** What a rival says or does at each turn of his hunt (French, shown as a subtitle; one is drawn per event). */
export interface IslesSuiteRivalBarksV1 { greet: string[]; avoid: string[]; warn: string[]; claim: string[]; sign: string[]; yield: string[]; kill: string[] }

/** One rival of the roster: who he is, why he hunts here, and his own thresholds. */
export interface IslesSuiteRivalSpecV1 {
  id: string; name: string;
  /** What brings him to the archipelago (shown in the codex; reason of his conduct). */
  motive: string;
  /** Species he hunts for himself; any animal when empty. */
  species: string[];
  /** Islands he hunts on; every island of the zones when empty. */
  islands: string[];
  /** Metres a second when roaming, and when stalking or closing on a prey. */
  speed: number; stalkSpeed: number;
  /** Metres at which he sees an uncamouflaged hunter. */
  sightMeters: number;
  /** Honour read on the hunter's mask from which he greets him. */
  greetHonor: number;
  /** Honour under which he avoids the hunter (a Bad Blood, scratched mask, is always avoided). */
  avoidHonor: number;
  /** Multiplies the seconds before he warns and claims (impatient < 1 < patient). */
  claimFactor: number;
  /** `take`: he takes the prey whose mark lapsed; `sign`: he leaves his sign by it and lets it be. */
  claimStyle: "take" | "sign";
  barks: IslesSuiteRivalBarksV1;
}

/** Rules shared by the rivals. Distances in metres, durations in seconds of play. */
export interface IslesSuiteRivalRulesV1 {
  /** How many rivals walk the archipelago: drawn between the two by the seed. */
  count: [number, number];
  roster: IslesSuiteRivalSpecV1[];
  /** The sight of a rival is multiplied by this when the hunter is camouflaged. */
  cloakedSightFactor: number;
  /** Metres at which a rival notices the mark the hunter left on a prey. */
  markSeenMeters: number;
  /** Seconds after he noticed the mark before he warns (clicks near the prey), then before he claims it. */
  warnAfterSeconds: number; claimAfterSeconds: number;
  /** Metres from his marked prey at which the hunter keeps it: a rival waiting or claiming yields. */
  contestMeters: number;
  /** Metres at which a rival waits by a marked prey while the mark holds. */
  watchMeters: number;
  /** Metres at which a rival greets, seconds the greeting lasts, seconds before he greets the same hunter again. */
  greetMeters: number; greetSeconds: number; greetCooldownSeconds: number;
  /** A rival avoiding a dishonoured hunter keeps away until this far; his pace is multiplied by `avoidSpeedFactor`. */
  avoidMeters: number; avoidSpeedFactor: number;
  /** Metres at which a rival looks for his own prey, metres at which he takes it, seconds he rests after a kill. */
  huntMeters: number; killMeters: number; restSeconds: number;
  /** Metres at which a roaming rival reaches his waypoint; share of the zone radius where waypoints fall. */
  arriveMeters: number; waypointShare: number;
  /** Seconds a rival hunts an island before he sails to another. */
  islandStaySeconds: number;
  /** Seconds a yielded prey is left alone by the rival who yielded. */
  yieldMemorySeconds: number;
}

/** What the rival is doing now, for the renderer and the debug overlay. */
export type IslesSuiteRivalIntentV1 = "roam" | "stalk" | "claim-watch" | "claim-take" | "greet" | "avoid";

/** One rival in the world. */
export interface IslesSuiteRivalStateV1 {
  id: string; island: string;
  x: number; z: number; heading: number;
  intent: IslesSuiteRivalIntentV1;
  /** Prey he stalks or claims. */
  target: string | null;
  waypoint: {x: number; z: number} | null;
  /** The marked prey he has noticed, seconds since, and whether he has warned. */
  mark: {prey: string; seconds: number; warned: boolean} | null;
  /** Seconds left of the greeting, before greeting again, of rest after a kill, on this island. */
  greetSeconds: number; greetCooldown: number; restSeconds: number; islandSeconds: number;
  /** Prey he yielded or signed, with the seconds left before he may notice them again. */
  leave: Record<string, number>;
  /** Prey taken: his own and the claimed ones. */
  takes: number;
}

/** The rivals of the archipelago. */
export interface IslesSuiteRivalsStateV1 { seed: number; rng: number; seconds: number; rivals: IslesSuiteRivalStateV1[] }

/** What the world tells the rivals each step. */
export interface IslesSuiteRivalsInputV1 {
  dt: number;
  /** The hunter: position, island (null at sea or inside), honour, Bad Blood (scratched mask), camouflage. */
  player: {x: number; z: number; island: string | null; honor: number; badBlood: boolean; cloaked?: boolean};
  /** The prey the hunter marked, or null. */
  markedPreyId: string | null;
  prey: IslesSuitePreyV1[];
  zones: IslesSuiteZoneV1[];
  /** Whether a rival may stand at a point (water, walls); every point when omitted. */
  canStand?: (x: number, z: number) => boolean;
}

/** What happened to the rivals this step. `claimed` and `kill` remove the prey (the host kills it and credits the rival);
 * `claimed` also clears the hunter's mark. `text` is the subtitle (bark) to show near the rival. */
export type IslesSuiteRivalEventV1 =
  | {type: "greeting"; rival: string; name: string; text: string}
  | {type: "avoided"; rival: string; name: string; text: string}
  | {type: "warning"; rival: string; name: string; prey: string; text: string}
  | {type: "claimed"; rival: string; name: string; prey: string; text: string}
  | {type: "signed"; rival: string; name: string; prey: string; text: string}
  | {type: "yielded"; rival: string; name: string; prey: string; text: string}
  | {type: "kill"; rival: string; name: string; prey: string; text: string}
  | {type: "travel"; rival: string; name: string; from: string; to: string};

/** One rival as the renderer needs it. */
export interface IslesSuiteRivalViewV1 { id: string; name: string; island: string; x: number; z: number; heading: number; intent: IslesSuiteRivalIntentV1; target: string | null }

export interface IslesSuiteRivalsStepV1 { state: IslesSuiteRivalsStateV1; events: IslesSuiteRivalEventV1[]; view: IslesSuiteRivalViewV1[] }

function specOf(rules: IslesSuiteRivalRulesV1, id: string): IslesSuiteRivalSpecV1 {
  const spec = rules.roster.find(item => item.id === id);
  if (!spec) throw new Error("islesBibleSuiteHuntersV1: rival inconnu " + id);
  return spec;
}

const islandsOf = (zones: IslesSuiteZoneV1[]): string[] => [...new Set(zones.map(zone => zone.island))].sort();
const zonesOf = (zones: IslesSuiteZoneV1[], island: string): IslesSuiteZoneV1[] => zones.filter(zone => zone.island === island);
function allowedIslands(spec: IslesSuiteRivalSpecV1, zones: IslesSuiteZoneV1[]): string[] {
  const all = islandsOf(zones);
  const own = spec.islands.filter(island => all.includes(island));
  return own.length ? own : all;
}

/** The rivals of a new world: their count drawn between `count`, the roster shuffled by the seed, each on one of his islands,
 * at a point of one of its zones. Islands come from `zones`; an empty list gives no rival. */
export function createIslesSuiteRivalsV1(rules: IslesSuiteRivalRulesV1, seed: number, zones: IslesSuiteZoneV1[]): IslesSuiteRivalsStateV1 {
  const holder = {rng: seed | 0};
  const [low, high] = rules.count;
  const count = Math.min(rules.roster.length, low + Math.floor(draw(holder) * (Math.max(low, high) - low + 1)));
  const roster = [...rules.roster];
  for (let i = roster.length - 1; i > 0; i--) { const j = Math.floor(draw(holder) * (i + 1)); [roster[i], roster[j]] = [roster[j], roster[i]]; }
  const rivals: IslesSuiteRivalStateV1[] = [];
  if (zones.length) for (const spec of roster.slice(0, count)) {
    const island = pick(holder, allowedIslands(spec, zones));
    const at = pointIn(holder, pick(holder, zonesOf(zones, island)), rules.waypointShare);
    rivals.push({id: spec.id, island, x: at.x, z: at.z, heading: draw(holder) * Math.PI * 2, intent: "roam", target: null, waypoint: null, mark: null,
      greetSeconds: 0, greetCooldown: 0, restSeconds: 0, islandSeconds: 0, leave: {}, takes: 0});
  }
  return {seed: seed | 0, rng: holder.rng, seconds: 0, rivals};
}

/** Moves `r` towards `to` by `meters`, onto ground `canStand` accepts; returns whether it moved. */
function moveTowards(r: IslesSuiteRivalStateV1, to: {x: number; z: number}, meters: number, stopAt: number, canStand: (x: number, z: number) => boolean): boolean {
  const gap = distance(r, to), move = Math.min(Math.max(0, meters), Math.max(0, gap - stopAt));
  r.heading = headingTo(r, to, r.heading);
  if (move <= 0) return true;
  const x = r.x + (to.x - r.x) / gap * move, z = r.z + (to.z - r.z) / gap * move;
  if (!canStand(x, z)) return false;
  r.x = x; r.z = z;
  return true;
}

/** One step of the rivals: perception first, then the state machine of each (avoid > greet > claim > stalk > roam). */
export function stepIslesSuiteRivalsV1(rules: IslesSuiteRivalRulesV1, state: IslesSuiteRivalsStateV1, input: IslesSuiteRivalsInputV1): IslesSuiteRivalsStepV1 {
  const dt = Math.max(0, finite(input.dt, 0));
  const holder = {rng: state.rng};
  const events: IslesSuiteRivalEventV1[] = [];
  const canStand = input.canStand ?? (() => true);
  const preyById = new Map(input.prey.filter(prey => !prey.child).map(prey => [prey.id, prey]));
  const rivals = state.rivals.map(r => ({...r, leave: {...r.leave}, mark: r.mark ? {...r.mark} : null, waypoint: r.waypoint ? {...r.waypoint} : null}));
  const claimedNow = new Set<string>();
  const bark = (lines: string[], name: string): string => lines.length ? pick(holder, lines) : name;

  for (const r of rivals) {
    const spec = specOf(rules, r.id);
    for (const [id, left] of Object.entries(r.leave)) { if (left - dt <= 0) delete r.leave[id]; else r.leave[id] = left - dt; }
    r.greetCooldown = Math.max(0, r.greetCooldown - dt);
    r.restSeconds = Math.max(0, r.restSeconds - dt);
    r.islandSeconds += dt;
    const player = input.player;
    const toPlayer = player.island === r.island ? distance(r, player) : Infinity;
    const sight = spec.sightMeters * (player.cloaked ? rules.cloakedSightFactor : 1);
    const sees = toPlayer <= sight;
    const dishonoured = player.badBlood || player.honor < spec.avoidHonor;
    const run = spec.speed * dt;

    // Avoid: he saw a dishonoured hunter and keeps away until far enough; he drops whatever he was doing.
    if ((sees && dishonoured) || (r.intent === "avoid" && toPlayer < rules.avoidMeters)) {
      // The bark is said once per encounter (the greeting cooldown), not each time he turns away again.
      if (r.intent !== "avoid" && r.greetCooldown <= 0) events.push({type: "avoided", rival: r.id, name: spec.name, text: bark(spec.barks.avoid, spec.name)});
      if (r.intent !== "avoid") r.greetCooldown = rules.greetCooldownSeconds;
      r.intent = "avoid"; r.target = null; r.mark = null; r.greetSeconds = 0;
      const away = {x: r.x + (r.x - player.x), z: r.z + (r.z - player.z)};
      if (!moveTowards(r, away, run * rules.avoidSpeedFactor, 0, canStand)) r.heading += Math.PI / 2;
      continue;
    }
    if (r.intent === "avoid") r.intent = "roam";

    // Greet: an honourable hunter in sight and near; he stands and faces him for a moment.
    if (r.intent === "greet") {
      r.greetSeconds -= dt;
      if (Number.isFinite(toPlayer)) r.heading = headingTo(r, player, r.heading);
      if (r.greetSeconds > 0) continue;
      r.intent = "roam";
    } else if (sees && !dishonoured && player.honor >= spec.greetHonor && toPlayer <= rules.greetMeters && r.greetCooldown <= 0 && r.intent !== "claim-take") {
      events.push({type: "greeting", rival: r.id, name: spec.name, text: bark(spec.barks.greet, spec.name)});
      r.intent = "greet"; r.greetSeconds = rules.greetSeconds; r.greetCooldown = rules.greetCooldownSeconds;
      r.heading = headingTo(r, player, r.heading);
      continue;
    }

    // Claim: the hunter's marked prey on his island, the mark seen; he waits, warns, then claims unless the hunter comes back.
    const marked = input.markedPreyId ? preyById.get(input.markedPreyId) : undefined;
    const markable = marked && marked.alive && !marked.human && marked.island === r.island && !claimedNow.has(marked.id) && !(marked.id in r.leave);
    if (r.mark && (!markable || r.mark.prey !== marked.id)) {
      r.mark = null;
      if (r.intent === "claim-watch" || r.intent === "claim-take") { r.intent = "roam"; r.target = null; }
    }
    if (markable && !r.mark && distance(r, marked) <= rules.markSeenMeters) {
      r.mark = {prey: marked.id, seconds: 0, warned: false};
      if (r.intent === "stalk") r.target = null;
      r.intent = "claim-watch"; r.target = marked.id;
    }
    if (r.mark && markable) {
      const playerToPrey = player.island === marked.island ? distance(player, marked) : Infinity;
      if (playerToPrey <= rules.contestMeters) {
        // The hunter is back at his prey: a rival who had shown his intent yields it aloud; else he simply lets it be.
        if (r.mark.warned || r.intent === "claim-take") events.push({type: "yielded", rival: r.id, name: spec.name, prey: marked.id, text: bark(spec.barks.yield, spec.name)});
        r.leave[marked.id] = rules.yieldMemorySeconds; r.mark = null; r.intent = "roam"; r.target = null;
        continue;
      }
      r.mark.seconds += dt;
      const factor = Math.max(0.1, spec.claimFactor);
      if (!r.mark.warned && r.mark.seconds >= rules.warnAfterSeconds * factor) {
        r.mark.warned = true;
        events.push({type: "warning", rival: r.id, name: spec.name, prey: marked.id, text: bark(spec.barks.warn, spec.name)});
      }
      if (r.mark.warned && r.mark.seconds >= rules.claimAfterSeconds * factor) r.intent = "claim-take";
      if (r.intent === "claim-take") {
        moveTowards(r, marked, spec.stalkSpeed * dt, 0, canStand);
        if (distance(r, marked) <= rules.killMeters) {
          claimedNow.add(marked.id);
          if (spec.claimStyle === "take") { r.takes += 1; events.push({type: "claimed", rival: r.id, name: spec.name, prey: marked.id, text: bark(spec.barks.claim, spec.name)}); }
          else { r.leave[marked.id] = rules.yieldMemorySeconds; events.push({type: "signed", rival: r.id, name: spec.name, prey: marked.id, text: bark(spec.barks.sign, spec.name)}); }
          r.mark = null; r.intent = "roam"; r.target = null; r.restSeconds = rules.restSeconds;
        }
      } else {
        r.intent = "claim-watch";
        moveTowards(r, marked, spec.speed * dt, rules.watchMeters, canStand);
      }
      continue;
    }

    // Stalk: his own prey (his species, not marked by the hunter, not taken by another rival this step).
    const takenByOthers = new Set(rivals.filter(o => o !== r && o.target).map(o => o.target as string));
    let own = r.target ? preyById.get(r.target) : undefined;
    if (own && (!own.alive || own.island !== r.island || own.id === input.markedPreyId || claimedNow.has(own.id))) own = undefined;
    if (!own && r.restSeconds <= 0) {
      let best: IslesSuitePreyV1 | undefined, bestMeters = rules.huntMeters;
      for (const prey of preyById.values()) {
        if (!prey.alive || prey.human || prey.island !== r.island || prey.id === input.markedPreyId || takenByOthers.has(prey.id) || claimedNow.has(prey.id)) continue;
        if (spec.species.length && !spec.species.includes(prey.species)) continue;
        const meters = distance(r, prey);
        if (meters <= bestMeters) { best = prey; bestMeters = meters; }
      }
      own = best;
    }
    if (own) {
      r.intent = "stalk"; r.target = own.id;
      moveTowards(r, own, spec.stalkSpeed * dt, 0, canStand);
      if (distance(r, own) <= rules.killMeters) {
        claimedNow.add(own.id); r.takes += 1;
        events.push({type: "kill", rival: r.id, name: spec.name, prey: own.id, text: bark(spec.barks.kill, spec.name)});
        r.intent = "roam"; r.target = null; r.restSeconds = rules.restSeconds;
      }
      continue;
    }

    // Roam: waypoints in the zones of his island; after `islandStaySeconds` he sails to another of his islands.
    r.intent = "roam"; r.target = null;
    const islands = allowedIslands(spec, input.zones);
    if (r.islandSeconds >= rules.islandStaySeconds && islands.length > 1) {
      const to = pick(holder, islands.filter(island => island !== r.island));
      const at = pointIn(holder, pick(holder, zonesOf(input.zones, to)), rules.waypointShare);
      events.push({type: "travel", rival: r.id, name: spec.name, from: r.island, to});
      r.island = to; r.x = at.x; r.z = at.z; r.islandSeconds = 0; r.waypoint = null; r.leave = {};
      continue;
    }
    const zones = zonesOf(input.zones, r.island);
    if (!zones.length) continue;
    if (!r.waypoint || distance(r, r.waypoint) <= rules.arriveMeters) r.waypoint = pointIn(holder, pick(holder, zones), rules.waypointShare);
    if (!moveTowards(r, r.waypoint, run, 0, canStand)) r.waypoint = null;
  }

  const next: IslesSuiteRivalsStateV1 = {seed: state.seed, rng: holder.rng, seconds: state.seconds + dt, rivals};
  return {state: next, events, view: islesSuiteRivalsViewV1(rules, next)};
}

/** The rivals as the renderer needs them. */
export function islesSuiteRivalsViewV1(rules: IslesSuiteRivalRulesV1, state: IslesSuiteRivalsStateV1): IslesSuiteRivalViewV1[] {
  return state.rivals.map(r => ({id: r.id, name: specOf(rules, r.id).name, island: r.island, x: r.x, z: r.z, heading: r.heading, intent: r.intent, target: r.target}));
}

/** What the save keeps of the rivals: seed and generator, and for each his island, place and count of prey taken. Intents,
 * marks and timers are of the moment and start again from `roam`. */
export interface IslesSuiteRivalsSaveV1 { seed: number; rng: number; rivals: {id: string; island: string; x: number; z: number; takes: number}[] }

/** The rivals to save. */
export function islesSuiteRivalsSaveV1(state: IslesSuiteRivalsStateV1): IslesSuiteRivalsSaveV1 {
  return {seed: state.seed, rng: state.rng, rivals: state.rivals.map(r => ({id: r.id, island: r.island, x: r.x, z: r.z, takes: r.takes}))};
}

/** The rivals of a save; a missing or broken save gives the rivals of `seed`. Rivals no longer in the roster are dropped. */
export function normalizeIslesSuiteRivalsV1(raw: unknown, rules: IslesSuiteRivalRulesV1, seed: number, zones: IslesSuiteZoneV1[]): IslesSuiteRivalsStateV1 {
  const fresh = createIslesSuiteRivalsV1(rules, seed, zones);
  if (!raw || typeof raw !== "object") return fresh;
  const save = raw as Partial<IslesSuiteRivalsSaveV1>;
  if (!Array.isArray(save.rivals)) return fresh;
  const islands = new Set(islandsOf(zones));
  const rivals: IslesSuiteRivalStateV1[] = [];
  for (const item of save.rivals) {
    if (!item || typeof item.id !== "string" || !rules.roster.some(spec => spec.id === item.id) || rivals.some(r => r.id === item.id)) continue;
    if (typeof item.island !== "string" || !islands.has(item.island)) continue;
    rivals.push({id: item.id, island: item.island, x: finite(item.x, 0), z: finite(item.z, 0), heading: 0, intent: "roam", target: null, waypoint: null, mark: null,
      greetSeconds: 0, greetCooldown: 0, restSeconds: 0, islandSeconds: 0, leave: {}, takes: Math.max(0, Math.floor(finite(item.takes, 0)))});
  }
  if (!rivals.length) return fresh;
  return {seed: finite(save.seed, seed) | 0, rng: finite(save.rng, fresh.rng) | 0, seconds: 0, rivals};
}

// ------------------------------------------------------------------------------------------------- Thar-Kesh, Bad Blood

/** A kind of victim Thar-Kesh leaves: an adult (never a child: entries flagged `child` are ignored), what the hunter sees on
 * the body. `{next}` in the clue is replaced by the label of the island he left for. */
export interface IslesSuiteTharVictimKindV1 { id: string; label: string; clue: string; child?: boolean }

/** An attack of a phase of Thar-Kesh (islesBossV1 shape without the damage, given once for all by `damage`). */
export type IslesSuiteTharAttackV1 = Omit<IslesBossAttackV1, "damage">;

/** A phase of the final fight, in the shape of islesBossV1. */
export interface IslesSuiteTharPhaseV1 {
  id: string; label: string; text?: string; exitText?: string;
  until: {health?: number; seconds?: number};
  sight: IslesBossSightV1; speed: number; keepRange: number;
  damageTaken: Record<IslesBossWeaponV1, number>;
  attacks: IslesSuiteTharAttackV1[];
}

/** Rules of Thar-Kesh. Hours are hours of play of the world clock; distances in metres. */
export interface IslesSuiteTharRulesV1 {
  id: string; name: string;
  /** Progress of the hunter (islands opened, given by the host) from which he appears. */
  unlockProgress: number;
  /** Islands he goes through, in order (he starts at a point of it drawn by the seed). */
  route: string[];
  /** Label of each island for the clues. */
  islandLabels: Record<string, string>;
  /** Hours he stays on an island, victims he leaves there, victims left unfound at most (the oldest go cold). */
  stayHours: number; victimsPerStay: number; maxOpenVictims: number;
  victims: IslesSuiteTharVictimKindV1[];
  /** Metres at which the hunter finds a body. */
  findMeters: number;
  /** Clues found after which the hunter knows where he is (one more per withdrawal of Thar-Kesh). */
  cluesToTrack: number;
  /** Metres at which he turns on the hunter: once tracked, and before (he notices a hunter who stumbles on him). */
  engageMeters: number; ambushMeters: number;
  /** Fight: health, damage of every attack, leash, phases; defeat: honour, trophy, text. */
  health: number; damage: number; leash: number;
  phases: IslesSuiteTharPhaseV1[];
  defeat: {honor: number; trophy: IslesBossTrophyV1; text: string};
  /** Said when he appears in the archipelago, when the hunter tracks him, when the fight opens, when he withdraws. */
  texts: {unlocked: string; tracked: string; confront: string; withdrew: string};
}

/** A body left by Thar-Kesh. */
export interface IslesSuiteTharVictimV1 { id: string; kind: string; label: string; clue: string; island: string; zone: string; x: number; z: number; atHour: number; found: boolean }

export type IslesSuiteTharStatusV1 = "dormant" | "roaming" | "fighting" | "defeated";

/** Thar-Kesh in the world. */
export interface IslesSuiteTharStateV1 {
  status: IslesSuiteTharStatusV1; rng: number;
  routeIndex: number; island: string | null; zone: string | null; x: number; z: number;
  arrivedHour: number;
  victims: IslesSuiteTharVictimV1[];
  cluesFound: number; tracked: boolean;
  /** The fight under way (islesBossV1), and how many he walked away from. */
  fight: IslesBossStateV1 | null; withdrawals: number;
  result: {honor: number; trophy: IslesBossTrophyV1; atHour: number} | null;
}

/** What the world tells Thar-Kesh each step. */
export interface IslesSuiteTharInputV1 {
  worldHours: number;
  progress: number;
  player: {x: number; z: number; island: string | null};
  zones: IslesSuiteZoneV1[];
}

export type IslesSuiteTharEventV1 =
  | {type: "tharUnlocked"; island: string; text: string}
  | {type: "tharMoved"; from: string; to: string}
  | {type: "tharVictim"; victim: IslesSuiteTharVictimV1}
  | {type: "tharVictimCold"; victim: string}
  | {type: "tharClue"; victim: string; clue: string; cluesFound: number}
  | {type: "tharTracked"; island: string; zone: string; text: string}
  | {type: "tharConfront"; island: string; text: string}
  | {type: "tharWithdrew"; text: string}
  | {type: "tharDefeated"; honor: number; trophy: IslesBossTrophyV1; text: string};

/** Thar-Kesh before he appears. */
export function createIslesSuiteTharV1(seed: number): IslesSuiteTharStateV1 {
  return {status: "dormant", rng: seed | 0, routeIndex: 0, island: null, zone: null, x: 0, z: 0, arrivedHour: 0, victims: [],
    cluesFound: 0, tracked: false, fight: null, withdrawals: 0, result: null};
}

/** Thar-Kesh as a boss of islesBossV1: his phases, every attack at his `damage`, his scratched mask as trophy. */
export function islesSuiteTharBossDefV1(rules: IslesSuiteTharRulesV1): IslesBossDefV1 {
  return {id: rules.id, label: rules.name, mission: "bad-blood", health: rules.health, leash: rules.leash, parts: [],
    phases: rules.phases.map(phase => ({...phase, attacks: phase.attacks.map(attack => ({...attack, damage: rules.damage}))})),
    defeat: {honor: rules.defeat.honor, trophy: rules.defeat.trophy, text: rules.defeat.text}};
}

/** The bosses with Thar-Kesh among them (pass the result to the fight functions and to any other use of islesBossV1). */
export function islesSuiteTharBossRulesV1(bosses: IslesBossesRulesV1, rules: IslesSuiteTharRulesV1): IslesBossesRulesV1 {
  return {...bosses, bosses: {...bosses.bosses, [rules.id]: islesSuiteTharBossDefV1(rules)}};
}

const cloneThar = (s: IslesSuiteTharStateV1): IslesSuiteTharStateV1 => ({...s, victims: s.victims.map(v => ({...v})), result: s.result ? {...s.result} : null});

/** Arrival on the route island `index` (or the next one with zones): his place, and the bodies he leaves there. */
function arrive(rules: IslesSuiteTharRulesV1, s: IslesSuiteTharStateV1, index: number, hour: number, zones: IslesSuiteZoneV1[], events: IslesSuiteTharEventV1[]): boolean {
  const holder = {rng: s.rng};
  for (let tries = 0; tries < rules.route.length; tries++) {
    const at = (index + tries) % rules.route.length, island = rules.route[at], own = zonesOf(zones, island);
    if (!own.length) continue;
    const next = rules.route[(at + 1) % rules.route.length];
    const lair = pick(holder, own), point = pointIn(holder, lair, 0.5);
    s.routeIndex = at; s.island = island; s.zone = lair.id; s.x = point.x; s.z = point.z; s.arrivedHour = hour;
    const kinds = rules.victims.filter(kind => !kind.child);
    const spots = [...own];
    for (let i = 0; i < rules.victimsPerStay && kinds.length && spots.length; i++) {
      const zone = spots.splice(Math.floor(draw(holder) * spots.length), 1)[0], kind = pick(holder, kinds), where = pointIn(holder, zone, 0.6);
      const victim: IslesSuiteTharVictimV1 = {id: rules.id + ":" + Math.floor(hour) + ":" + zone.id + ":" + i, kind: kind.id, label: kind.label,
        clue: kind.clue.split("{next}").join(rules.islandLabels[next] ?? next), island, zone: zone.id, x: where.x, z: where.z, atHour: hour, found: false};
      s.victims.push(victim);
      events.push({type: "tharVictim", victim: {...victim}});
    }
    // The oldest bodies nobody found go cold.
    let open = s.victims.filter(v => !v.found);
    while (open.length > rules.maxOpenVictims) {
      const cold = open[0];
      s.victims = s.victims.filter(v => v !== cold);
      events.push({type: "tharVictimCold", victim: cold.id});
      open = open.slice(1);
    }
    s.rng = holder.rng;
    return true;
  }
  s.rng = holder.rng;
  return false;
}

/** One step of Thar-Kesh outside the fight: appearance at the progress threshold, moves along the route every `stayHours`,
 * bodies found by the hunter (clues), tracking, and the start of the final fight. While `fighting` or `defeated` nothing
 * moves here: the fight is stepped by `stepIslesSuiteTharFightV1`. */
export function stepIslesSuiteTharV1(rules: IslesSuiteTharRulesV1, bossRules: IslesBossesRulesV1, state: IslesSuiteTharStateV1, input: IslesSuiteTharInputV1):
  {state: IslesSuiteTharStateV1; events: IslesSuiteTharEventV1[]} {
  const events: IslesSuiteTharEventV1[] = [];
  if (state.status === "fighting" || state.status === "defeated") return {state, events};
  const s = cloneThar(state);
  const hour = finite(input.worldHours, 0);

  if (s.status === "dormant") {
    if (input.progress < rules.unlockProgress || !rules.route.length) return {state, events};
    const holder = {rng: s.rng};
    const start = Math.floor(draw(holder) * rules.route.length);
    s.rng = holder.rng;
    if (!arrive(rules, s, start, hour, input.zones, events)) return {state, events: []};
    s.status = "roaming";
    events.unshift({type: "tharUnlocked", island: s.island as string, text: rules.texts.unlocked});
  }

  // He moves on when his stay is over (several stays at once after a long rest of the world clock count as one move).
  if (hour - s.arrivedHour >= rules.stayHours) {
    const from = s.island as string;
    if (arrive(rules, s, s.routeIndex + 1, hour, input.zones, events)) events.push({type: "tharMoved", from, to: s.island as string});
  }

  // Bodies the hunter comes upon.
  for (const victim of s.victims) {
    if (victim.found || input.player.island !== victim.island || distance(input.player, victim) > rules.findMeters) continue;
    victim.found = true; s.cluesFound += 1;
    events.push({type: "tharClue", victim: victim.id, clue: victim.clue, cluesFound: s.cluesFound});
  }
  if (!s.tracked && s.cluesFound >= rules.cluesToTrack + s.withdrawals && s.island && s.zone) {
    s.tracked = true;
    events.push({type: "tharTracked", island: s.island, zone: s.zone, text: rules.texts.tracked});
  }

  // The fight: he turns on a hunter who tracked him to his island, or who stumbles on him.
  if (s.island && input.player.island === s.island) {
    const meters = distance(input.player, s);
    if (meters <= (s.tracked ? rules.engageMeters : rules.ambushMeters)) {
      s.status = "fighting";
      s.fight = createIslesBossV1(bossRules, rules.id, {x: s.x, y: 0, z: s.z}, s.rng ^ (s.withdrawals + 1));
      events.push({type: "tharConfront", island: s.island, text: rules.texts.confront});
    }
  }
  return {state: s, events};
}

/** One step of the final fight: the boss engine (islesBossV1) with the hunter's input; its defeat closes Thar-Kesh for good
 * (`defeated`, result kept). Returns the boss step (its events and the damage dealt to the hunter) and the events of Thar-Kesh. */
export function stepIslesSuiteTharFightV1(rules: IslesSuiteTharRulesV1, bossRules: IslesBossesRulesV1, state: IslesSuiteTharStateV1, input: IslesBossInputV1, dt: number,
  worldHours: number): {state: IslesSuiteTharStateV1; boss: IslesBossStepV1 | null; events: IslesSuiteTharEventV1[]} {
  if (state.status !== "fighting" || !state.fight) return {state, boss: null, events: []};
  const boss = stepIslesBossV1(bossRules, state.fight, input, dt);
  const s = cloneThar(state);
  s.fight = boss.state;
  s.x = boss.state.x; s.z = boss.state.z;
  const events: IslesSuiteTharEventV1[] = [];
  const defeated = boss.events.find((event): event is Extract<IslesBossEventV1, {type: "defeated"}> => event.type === "defeated");
  if (defeated) {
    s.status = "defeated"; s.fight = null;
    s.result = {honor: defeated.honor, trophy: defeated.trophy, atHour: finite(worldHours, 0)};
    events.push({type: "tharDefeated", honor: defeated.honor, trophy: defeated.trophy, text: defeated.text ?? rules.defeat.text});
  }
  return {state: s, boss, events};
}

/** The hunter fell, fled the fight or left the island: Thar-Kesh breaks off and sails to the next island of his route. The
 * clues found are kept, but he is tracked again only after one more clue per withdrawal; a new fight starts from full health. */
export function withdrawIslesSuiteTharV1(rules: IslesSuiteTharRulesV1, state: IslesSuiteTharStateV1, worldHours: number, zones: IslesSuiteZoneV1[]):
  {state: IslesSuiteTharStateV1; events: IslesSuiteTharEventV1[]} {
  if (state.status !== "fighting") return {state, events: []};
  const s = cloneThar(state), events: IslesSuiteTharEventV1[] = [{type: "tharWithdrew", text: rules.texts.withdrew}];
  const from = s.island as string;
  s.status = "roaming"; s.fight = null; s.withdrawals += 1; s.tracked = false;
  if (arrive(rules, s, s.routeIndex + 1, finite(worldHours, 0), zones, events)) events.push({type: "tharMoved", from, to: s.island as string});
  return {state: s, events};
}

/** What the map and the radio may show: his island and zone only once tracked; the bodies found and not found (an unfound
 * body is drawn only as a vague sign around its zone by the host, if at all). */
export function islesSuiteTharViewV1(state: IslesSuiteTharStateV1): {status: IslesSuiteTharStatusV1; island: string | null; zone: string | null;
  cluesFound: number; victims: {id: string; island: string; zone: string; x: number; z: number; found: boolean; label: string}[]} {
  const known = state.tracked || state.status === "fighting";
  return {status: state.status, island: known ? state.island : null, zone: known ? state.zone : null, cluesFound: state.cluesFound,
    victims: state.victims.map(v => ({id: v.id, island: v.island, zone: v.zone, x: v.x, z: v.z, found: v.found, label: v.label}))};
}

/** What the save keeps of Thar-Kesh: everything but the fight under way (a fight interrupted by a save is withdrawn from). */
export type IslesSuiteTharSaveV1 = Omit<IslesSuiteTharStateV1, "fight">;

/** Thar-Kesh to save. A fight under way is saved as roaming (he will be found again on the same island). */
export function islesSuiteTharSaveV1(state: IslesSuiteTharStateV1): IslesSuiteTharSaveV1 {
  const {fight: _fight, ...rest} = cloneThar(state);
  void _fight;
  return {...rest, status: rest.status === "fighting" ? "roaming" : rest.status};
}

/** Thar-Kesh of a save; a missing or broken save gives a dormant Thar-Kesh of `seed`. */
export function normalizeIslesSuiteTharV1(raw: unknown, rules: IslesSuiteTharRulesV1, seed: number): IslesSuiteTharStateV1 {
  const fresh = createIslesSuiteTharV1(seed);
  if (!raw || typeof raw !== "object") return fresh;
  const save = raw as Partial<IslesSuiteTharSaveV1>;
  const status: IslesSuiteTharStatusV1 = save.status === "roaming" || save.status === "defeated" ? save.status : "dormant";
  if (status === "dormant") return fresh;
  const island = typeof save.island === "string" && rules.route.includes(save.island) ? save.island : null;
  if (status === "roaming" && !island) return fresh;
  const victims = Array.isArray(save.victims) ? save.victims.filter((v): v is IslesSuiteTharVictimV1 => !!v && typeof v.id === "string" && typeof v.island === "string"
    && typeof v.zone === "string" && Number.isFinite(v.x) && Number.isFinite(v.z) && typeof v.clue === "string" && rules.victims.some(kind => kind.id === v.kind && !kind.child))
    .map(v => ({...v, found: v.found === true, atHour: finite(v.atHour, 0)})) : [];
  const result = save.result && typeof save.result === "object" && Number.isFinite(save.result.honor) ? {...save.result} : null;
  return {status, rng: finite(save.rng, seed) | 0,
    routeIndex: Math.max(0, Math.min(rules.route.length - 1, Math.floor(finite(save.routeIndex, 0)))), island, zone: typeof save.zone === "string" ? save.zone : null,
    x: finite(save.x, 0), z: finite(save.z, 0), arrivedHour: finite(save.arrivedHour, 0), victims,
    cluesFound: Math.max(0, Math.floor(finite(save.cluesFound, 0))), tracked: save.tracked === true, fight: null,
    withdrawals: Math.max(0, Math.floor(finite(save.withdrawals, 0))), result};
}

// --------------------------------------------------------------------------------------------------------------- data

/** Rules of both systems. */
export interface IslesSuiteHuntersRulesV1 { rivals: IslesSuiteRivalRulesV1; thar: IslesSuiteTharRulesV1 }

/** Default data (values proposed, reasons in docs/campagne/ISLES_SUITE_HUNTERS_20261213.md). The host may pass another object
 * of the same shape (a JSON file) to every function. Names and motives are original to La Longue Chasse. */
export const ISLES_SUITE_HUNTERS_RULES_V1: IslesSuiteHuntersRulesV1 = {
  rivals: {
    count: [2, 4],
    cloakedSightFactor: 0.35,
    markSeenMeters: 45, warnAfterSeconds: 60, claimAfterSeconds: 120,
    contestMeters: 35, watchMeters: 25,
    greetMeters: 30, greetSeconds: 4, greetCooldownSeconds: 300,
    avoidMeters: 90, avoidSpeedFactor: 1.3,
    huntMeters: 140, killMeters: 3, restSeconds: 240,
    arriveMeters: 6, waypointShare: 0.7,
    islandStaySeconds: 1800, yieldMemorySeconds: 600,
    roster: [
      {id: "kel-vahr", name: "Kel-Vahr", motive: "Vétéran posé aux marais ; il tient le compte des crocodiles de la saison pour l’atelier de son vaisseau, qui en tanne le cuir.",
        species: ["alligator", "crocodile", "crocodile-marin"], islands: ["saltmarsh", "shallows", "verdant"], speed: 2.2, stalkSpeed: 3.2, sightMeters: 70,
        greetHonor: 150, avoidHonor: 0, claimFactor: 1, claimStyle: "take",
        barks: {
          greet: ["Kel-Vahr lève l’avant-bras, lames rentrées, et attend que tu répondes au geste.", "Kel-Vahr incline le masque vers ta ceinture de prises, puis reprend sa route."],
          avoid: ["Kel-Vahr a vu la rayure de ton masque. Il recule sans te quitter des yeux."],
          warn: ["Trois claquements secs près de ta proie : Kel-Vahr attend de voir si tu reviens."],
          claim: ["Kel-Vahr s’est approché de la proie que tu laissais, l’a abattue et en garde le crédit."],
          sign: [], yield: ["Kel-Vahr te voit revenir et s’écarte de ta proie."],
          kill: ["Kel-Vahr a pris un saurien sur la berge."],
        }},
      {id: "ishaan", name: "Ishaa’n", motive: "Jeune chasseuse arrivée avec le dernier vaisseau ; elle veut rapporter une prise que l’Ancien de son groupe n’a jamais tenue.",
        species: ["jaguar", "puma", "sanglier"], islands: [], speed: 2.8, stalkSpeed: 4, sightMeters: 60,
        greetHonor: 400, avoidHonor: 50, claimFactor: 0.75, claimStyle: "take",
        barks: {
          greet: ["Ishaa’n se fige, puis frappe deux fois sa poitrine du poing. Elle a lu les marques de ton masque."],
          avoid: ["Ishaa’n se détourne vite, comme pour ne pas être vue près de toi."],
          warn: ["Un cliquetis impatient près de ta proie : Ishaa’n ne compte pas attendre longtemps."],
          claim: ["Ishaa’n a abattu la proie que tu laissais et emporte son crâne vers son vaisseau."],
          sign: [], yield: ["Ishaa’n grogne en te voyant revenir, puis te laisse la place."],
          kill: ["Ishaa’n a pris un félin à la lisière."],
        }},
      {id: "ruuk-taal", name: "Ruuk-Taal", motive: "Chasseur âgé qui ne chasse plus que pour l’affût ; il observe les autres et compte les erreurs des jeunes.",
        species: ["ours-brun", "ours-polaire", "sanglier"], islands: [], speed: 1.6, stalkSpeed: 2.6, sightMeters: 90,
        greetHonor: 250, avoidHonor: 100, claimFactor: 1.5, claimStyle: "sign",
        barks: {
          greet: ["Ruuk-Taal reste assis sur son rocher et lève lentement la main ouverte."],
          avoid: ["Ruuk-Taal se lève et s’en va sans hâte, le dos tourné vers toi."],
          warn: ["Ruuk-Taal s’est assis en vue de ta proie et la regarde."],
          claim: [], sign: ["Ruuk-Taal a planté une lance brisée près de ta proie : il a vu la marque attendre et te le fait savoir."],
          yield: ["Ruuk-Taal hoche la tête en te voyant revenir et s’éloigne."],
          kill: ["Ruuk-Taal a pris une bête lourde, d’un seul coup."],
        }},
      {id: "sadhren", name: "Sa’dhren", motive: "Solitaire de passage entre deux mondes ; elle refait ses réserves de cuir et ne cherche la compagnie de personne.",
        species: [], islands: ["hollowpine", "highland", "tallgrass", "frost-isle"], speed: 2.4, stalkSpeed: 3.6, sightMeters: 55,
        greetHonor: 600, avoidHonor: 200, claimFactor: 1.2, claimStyle: "take",
        barks: {
          greet: ["Sa’dhren s’arrête à distance, abaisse son canon d’épaule et attend que tu passes."],
          avoid: ["Sa’dhren disparaît sous son camouflage dès qu’elle t’aperçoit."],
          warn: ["Un camouflage bouge près de ta proie : Sa’dhren l’a vue."],
          claim: ["Sa’dhren a pris la proie que tu laissais, sans un bruit."],
          sign: [], yield: ["Sa’dhren se retire de ta proie dès que tu approches."],
          kill: ["Sa’dhren a pris une bête et la dépèce déjà."],
        }},
    ],
  },
  thar: {
    id: "thar-kesh", name: "Thar-Kesh",
    unlockProgress: 6,
    route: ["solana", "hollowpine", "redmesa", "tallgrass", "highland", "saltmarsh"],
    islandLabels: {solana: "Solana", hollowpine: "Hollowpine", redmesa: "Red Mesa", tallgrass: "Tallgrass", highland: "Highland", saltmarsh: "Saltmarsh"},
    stayHours: 18, victimsPerStay: 2, maxOpenVictims: 6,
    victims: [
      {id: "pecheur", label: "un pêcheur", clue: "Le pêcheur n’avait que sa gaffe, restée accrochée au bateau. Coupure nette, aucun combat. Des empreintes lourdes partent vers la côte, cap sur {next}."},
      {id: "garde", label: "un garde de digue", clue: "Le garde avait vidé son chargeur dans le vide : il n’a jamais vu son tueur. Le crâne manque, la colonne a été laissée. Les traces mènent à un canot volé, vers {next}."},
      {id: "sanglier", label: "un sanglier", clue: "Un sanglier tué et abandonné entier, sans prélèvement. Une lame de poignet ébréchée a laissé la même entaille deux fois. Sang luminescent séché : il est blessé et fuit vers {next}."},
      {id: "contrebandier", label: "un contrebandier", clue: "Le contrebandier s’était rendu : ses mains sont encore levées dans la boue. Sur l’arbre, une marque de clan griffée en travers, gravée comme un défi. Le canot manque ; le vent porte vers {next}."},
      {id: "chasseur-humain", label: "un chasseur de crocodiles", clue: "Le chasseur a été traîné hors de son affût, son fusil désarmé à côté de lui. Des brûlures de plasma sur la berge, puis une piste vers le ponton : direction {next}."},
    ],
    findMeters: 6, cluesToTrack: 3,
    engageMeters: 60, ambushMeters: 25,
    health: 560, damage: 28, leash: 260,
    phases: [
      {id: "affut", label: "L’affût", text: "Thar-Kesh t’attendait. Un trait de plasma part de la canopée.", until: {health: 0.6},
        sight: {range: 90, cloakedRange: 30, cloakedMovingRange: 45}, speed: 4.4, keepRange: 26, damageTaken: {blade: 1, plasma: 0.85},
        attacks: [{id: "plasma", label: "canon plasma d’épaule", range: 70, cadence: 2.4, accuracy: 0.55, cloakedFactor: 0.7, movingFactor: 0.7}]},
      {id: "lames", label: "Les lames", text: "Thar-Kesh coupe son canon et vient au contact, lames sorties.", until: {health: 0.25},
        sight: {range: 60, cloakedRange: 22, cloakedMovingRange: 34}, speed: 5.8, keepRange: 2, damageTaken: {blade: 1, plasma: 1},
        attacks: [{id: "lames", label: "lames de poignet", range: 3, cadence: 1.3, accuracy: 0.7, cloakedFactor: 0.85, movingFactor: 0.9}]},
      {id: "accule", label: "Acculé", text: "Blessé, Thar-Kesh frappe sans ordre et se sert de tout ce qu’il a.", until: {},
        sight: {range: 60, cloakedRange: 26, cloakedMovingRange: 38}, speed: 6.4, keepRange: 4, damageTaken: {blade: 1.1, plasma: 1},
        attacks: [
          {id: "lames", label: "lames de poignet", range: 3, cadence: 1.1, accuracy: 0.65, cloakedFactor: 0.85, movingFactor: 0.9},
          {id: "disque", label: "disque lancé", range: 22, minRange: 5, cadence: 3.2, accuracy: 0.5, cloakedFactor: 0.75, movingFactor: 0.7}]},
    ],
    defeat: {honor: 600, trophy: {kind: "masque-raye-thar-kesh", label: "le masque rayé de Thar-Kesh", honor: 0},
      text: "Thar-Kesh tombe. Son masque rayé te revient : il dira aux Îles qui a fini sa traque."},
    texts: {
      unlocked: "Radio des Îles : un corps a été retrouvé sans arme à la main. Les anciens du clan parlent d’un banni, Thar-Kesh.",
      tracked: "Les indices concordent : tu sais où Thar-Kesh s’est posé.",
      confront: "Thar-Kesh t’a vu venir. Il ne fuira pas cette fois.",
      withdrew: "Thar-Kesh rompt le combat et prend la mer. Sa piste est à reprendre.",
    },
  },
};
