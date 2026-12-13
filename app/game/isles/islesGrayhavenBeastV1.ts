/**
 * The Isles V1 · the beast of the quarantine (docs/campagne/ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md, section 10.6;
 * species `mutant` of islesLivingWorldV1.json; decision of 13 December 2026: an altered animal, with no link to any other
 * creature of the game). Data: app/game/data/islesGrayhavenBeastV1.json; no value of play lives in this code.
 *
 * A brown bear born in the ruins, altered by twenty years of contamination: nearly blind, it hunts by smell and by ear, at
 * night, and goes back by day to a den of a marked area. The camouflage does not hide the hunter from its nose, and the more
 * contaminated he is the further it smells him. It stalks, gathers itself, charges in a straight line (stepping aside makes
 * it miss), mauls at close range (closing in on a prey that steps back), and turns away from fire until it is badly hurt: then it rages and no longer gives ground.
 * It never goes for the Restés (`never`).
 *
 * A state machine with an explicit table (ISLES_GRAYHAVEN_BEAST_TRANSITIONS_V1). Pure and deterministic: its wandering
 * comes from a seeded generator kept in the state.
 */

export interface IslesGrayhavenBeastRulesV1 {
  species: string; label: string; animal: string; look: string;
  health: number; damage: number; speed: number; honor: number; active: string; group: [number, number];
  senses: {sightMeters: number; cloakedSightMeters: number; scentMeters: number; scentPerContamination: number; hearingMovingMeters: number;
    loseMeters: number; loseSeconds: number};
  prowl: {speed: number; radius: number; turnSeconds: [number, number]};
  stalk: {speed: number; untilMeters: number};
  charge: {speed: number; windupSeconds: number; maxSeconds: number; hitMeters: number; damage: number; missRestSeconds: number};
  maul: {rangeMeters: number; damage: number; cadence: number};
  rage: {belowHealth: number; speedFactor: number; damageFactor: number; cadenceFactor: number; text: string};
  retreat: {atDawn: boolean; fireMeters: number; fireSeconds: number; speed: number; healPerSecond: number};
  /** Types of people it never attacks, and the species it feeds on. */
  never: string[]; preys: string[];
  contamination: {immune: boolean; carries: number};
  dens: {id: string; label: string; zone: string; offset: [number, number]}[];
  trophy: {kind: string; label: string; honor: number};
  text: {scent: string; charge: string; retreat: string; dead: string};
}

export type IslesGrayhavenBeastModeV1 = "den" | "prowl" | "stalk" | "windup" | "charge" | "maul" | "rest" | "retreat" | "dead";

/** From a mode, what moves the beast, to which mode. `dead` is reached from any living mode by `killed`. */
export const ISLES_GRAYHAVEN_BEAST_TRANSITIONS_V1: Readonly<Record<IslesGrayhavenBeastModeV1, Readonly<Record<string, IslesGrayhavenBeastModeV1>>>> = {
  den: {night: "prowl", woken: "stalk", killed: "dead"},
  prowl: {sensed: "stalk", dawn: "retreat", fire: "retreat", killed: "dead"},
  stalk: {close: "windup", lost: "prowl", dawn: "retreat", fire: "retreat", killed: "dead"},
  windup: {ready: "charge", fire: "retreat", killed: "dead"},
  charge: {struck: "maul", missed: "rest", killed: "dead"},
  maul: {apart: "stalk", fire: "retreat", killed: "dead"},
  rest: {rested: "stalk", killed: "dead"},
  retreat: {home: "den", woken: "stalk", killed: "dead"},
  dead: {},
};

/** One beast. Plain data: it can be saved or sent as it is. */
export interface IslesGrayhavenBeastStateV1 {
  id: string; den: {id: string; x: number; z: number};
  x: number; z: number; health: number; mode: IslesGrayhavenBeastModeV1;
  /** Seconds in the mode, seconds since the hunter was last sensed, seconds before the next blow or turn. */
  seconds: number; lost: number; wait: number;
  /** Unit direction of the walk or of the charge. */
  dx: number; dz: number;
  enraged: boolean; rng: number;
}

export type IslesGrayhavenBeastEventV1 =
  | {type: "mode"; beast: string; from: IslesGrayhavenBeastModeV1; to: IslesGrayhavenBeastModeV1; text?: string}
  | {type: "attack"; beast: string; attack: "charge" | "maul"; damage: number}
  | {type: "rage"; beast: string; text: string}
  | {type: "dead"; beast: string; honor: number; trophy: {kind: string; label: string; honor: number}; text: string};

/** What the world tells the beast each step. */
export interface IslesGrayhavenBeastInputV1 {
  hunter: {x: number; z: number; cloaked: boolean; moving: boolean};
  /** The gauge of the hunter, 0 to 1 (islesGrayhavenContaminationV1). */
  contamination: number;
  night: boolean;
  /** Damage of the blows given to the beast this step. */
  hits?: readonly number[];
  /** Metres to the nearest fire or flare (null or absent: none). */
  fireMeters?: number | null;
  /** Whether the beast may stand at a point (walls, water); every point when omitted. */
  canStand?: (x: number, z: number) => boolean;
}

function draw(holder: {rng: number}): number {
  holder.rng = (holder.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

/** The beasts of a game night: `group` of them at most (never more than the dens), each in its own den, chosen by the seed
 * of the world and the day, so every hunter of a room finds the same ones with the same ids. */
export function islesGrayhavenBeastSpawnsV1(rules: IslesGrayhavenBeastRulesV1, seed: number, day: number,
  zoneAt: (zoneId: string) => {x: number; z: number} | null): IslesGrayhavenBeastStateV1[] {
  const holder = {rng: (Math.imul(seed >>> 0 ^ 0x51ed270b, 2654435761) ^ Math.imul(Math.floor(day) + 1, 40503)) | 0};
  const dens = rules.dens.flatMap(den => { const c = zoneAt(den.zone); return c ? [{id: den.id, x: c.x + den.offset[0], z: c.z + den.offset[1]}] : []; });
  const count = Math.min(dens.length, rules.group[0] + Math.floor(draw(holder) * (rules.group[1] - rules.group[0] + 1)));
  const out: IslesGrayhavenBeastStateV1[] = [];
  for (let index = 0; index < count; index++) {
    const den = dens.splice(Math.floor(draw(holder) * dens.length), 1)[0];
    out.push({id: "bete:" + Math.floor(day) + ":" + den.id, den, x: den.x, z: den.z, health: rules.health, mode: "den", seconds: 0, lost: 0, wait: 0, dx: 0, dz: 1,
      enraged: false, rng: (holder.rng ^ Math.imul(index + 1, 69069)) | 0});
  }
  return out;
}

/** The living world with the species of the beast taken out of the fauna of `island`: there the beast is played by this module
 * (dens, night, charge), not by the common fauna, so the hunter never meets two of them (a copy; the data is not touched). */
export function islesGrayhavenFaunaWithoutBeastV1<L extends {islands: Record<string, {fauna?: string[]}>}>(living: L, rules: IslesGrayhavenBeastRulesV1, island: string): L {
  const here = living.islands[island];
  if (!here?.fauna?.includes(rules.species)) return living;
  return {...living, islands: {...living.islands, [island]: {...here, fauna: here.fauna.filter(species => species !== rules.species)}}};
}

/** How far the beast senses the hunter now: its nose (further for a contaminated hunter, whatever his camouflage), its ear
 * when he moves, its weak eyes when he is not camouflaged. */
export function islesGrayhavenBeastReachV1(rules: IslesGrayhavenBeastRulesV1, hunter: {cloaked: boolean; moving: boolean}, contamination: number): number {
  const s = rules.senses, gauge = Math.min(1, Math.max(0, Number.isFinite(contamination) ? contamination : 0));
  return Math.max(s.scentMeters + s.scentPerContamination * gauge, hunter.moving ? s.hearingMovingMeters : 0, hunter.cloaked ? s.cloakedSightMeters : s.sightMeters);
}

/** One step of a beast: the blows it takes, what it senses, then the behaviour of its mode. Returns the new state, the events
 * and the damage dealt to the hunter. */
export function stepIslesGrayhavenBeastV1(rules: IslesGrayhavenBeastRulesV1, state: IslesGrayhavenBeastStateV1, input: IslesGrayhavenBeastInputV1, dt: number):
  {state: IslesGrayhavenBeastStateV1; events: IslesGrayhavenBeastEventV1[]; hunterDamage: number} {
  const events: IslesGrayhavenBeastEventV1[] = [];
  if (state.mode === "dead") return {state, events, hunterDamage: 0};
  const s: IslesGrayhavenBeastStateV1 = {...state, den: {...state.den}}, step = Math.max(0, Number.isFinite(dt) ? dt : 0);
  let hunterDamage = 0;
  const go = (move: string, text?: string) => {
    const to = ISLES_GRAYHAVEN_BEAST_TRANSITIONS_V1[s.mode][move];
    if (!to) return false;
    events.push({type: "mode", beast: s.id, from: s.mode, to, ...(text ? {text} : {})});
    s.mode = to; s.seconds = 0; s.wait = 0;
    return true;
  };
  const walk = (tx: number, tz: number, speed: number, stop = 0) => {
    const away = Math.hypot(tx - s.x, tz - s.z);
    if (away <= stop || away <= 1e-6) return away;
    const stride = Math.min(speed * step, away - stop), x = s.x + (tx - s.x) / away * stride, z = s.z + (tz - s.z) / away * stride;
    if (!input.canStand || input.canStand(x, z)) { s.x = x; s.z = z; }
    return Math.hypot(tx - s.x, tz - s.z);
  };
  s.seconds += step;

  // Blows.
  const hurt = (input.hits ?? []).reduce((sum, damage) => sum + Math.max(0, damage), 0);
  if (hurt > 0) {
    s.health = Math.max(0, s.health - hurt);
    if (s.health <= 0) {
      go("killed");
      events.push({type: "dead", beast: s.id, honor: rules.honor, trophy: rules.trophy, text: rules.text.dead});
      return {state: s, events, hunterDamage: 0};
    }
    if (!s.enraged && s.health <= rules.rage.belowHealth * rules.health) { s.enraged = true; events.push({type: "rage", beast: s.id, text: rules.rage.text}); }
    go("woken");
  }
  const speedFactor = s.enraged ? rules.rage.speedFactor : 1, damageFactor = s.enraged ? rules.rage.damageFactor : 1;
  const away = Math.hypot(input.hunter.x - s.x, input.hunter.z - s.z);
  const senses = away <= islesGrayhavenBeastReachV1(rules, input.hunter, input.contamination);
  s.lost = senses ? 0 : s.lost + step;
  // Fire turns it away, unless it rages; the day sends it home, unless it has a prey under its nose.
  const fire = !s.enraged && input.fireMeters !== null && input.fireMeters !== undefined && input.fireMeters <= rules.retreat.fireMeters;
  if (fire && go("fire", rules.text.retreat)) return {state: s, events, hunterDamage: 0};
  if (!input.night && rules.retreat.atDawn && !senses && go("dawn", rules.text.retreat)) return {state: s, events, hunterDamage: 0};

  switch (s.mode) {
    case "den":
      s.health = Math.min(rules.health, s.health + rules.retreat.healPerSecond * step);
      if (input.night && s.seconds >= rules.retreat.fireSeconds) go("night");
      break;
    case "prowl": {
      if (senses) { go("sensed", rules.text.scent); break; }
      s.wait -= step;
      const fromDen = Math.hypot(s.x - s.den.x, s.z - s.den.z);
      if (s.wait <= 0 || fromDen > rules.prowl.radius) {
        const [a, b] = rules.prowl.turnSeconds;
        s.wait = a + draw(s) * (b - a);
        // Back toward the den when it strays, else any way.
        const angle = fromDen > rules.prowl.radius ? Math.atan2(s.den.x - s.x, s.den.z - s.z) + (draw(s) - 0.5) : draw(s) * Math.PI * 2;
        s.dx = Math.sin(angle); s.dz = Math.cos(angle);
      }
      walk(s.x + s.dx * 10, s.z + s.dz * 10, rules.prowl.speed);
      break;
    }
    case "stalk":
      if (s.lost >= rules.senses.loseSeconds || away > rules.senses.loseMeters) { go("lost"); break; }
      if (walk(input.hunter.x, input.hunter.z, rules.stalk.speed * speedFactor, rules.stalk.untilMeters) <= rules.stalk.untilMeters + 1e-6) go("close");
      break;
    case "windup":
      if (away > 1e-6) { s.dx = (input.hunter.x - s.x) / away; s.dz = (input.hunter.z - s.z) / away; }
      if (s.seconds >= rules.charge.windupSeconds) go("ready", rules.text.charge);
      break;
    case "charge": {
      // Straight on: the direction was fixed when it gathered itself.
      const x = s.x + s.dx * rules.charge.speed * speedFactor * step, z = s.z + s.dz * rules.charge.speed * speedFactor * step;
      const blocked = !!input.canStand && !input.canStand(x, z);
      if (!blocked) { s.x = x; s.z = z; }
      if (Math.hypot(input.hunter.x - s.x, input.hunter.z - s.z) <= rules.charge.hitMeters) {
        const damage = Math.round(rules.charge.damage * damageFactor);
        hunterDamage += damage;
        events.push({type: "attack", beast: s.id, attack: "charge", damage});
        go("struck");
        s.wait = rules.maul.cadence;
      } else if (blocked || s.seconds >= rules.charge.maxSeconds) go("missed");
      break;
    }
    case "maul":
      // It closes in on a prey that steps back, and only breaks off beyond the distance it charges from.
      if (away > rules.stalk.untilMeters) { go("apart"); break; }
      s.wait -= step;
      if (walk(input.hunter.x, input.hunter.z, rules.stalk.speed * speedFactor, rules.maul.rangeMeters * 0.8) <= rules.maul.rangeMeters && s.wait <= 0) {
        const damage = Math.round(rules.maul.damage * damageFactor);
        hunterDamage += damage;
        s.wait = rules.maul.cadence * (s.enraged ? rules.rage.cadenceFactor : 1);
        events.push({type: "attack", beast: s.id, attack: "maul", damage});
      }
      break;
    case "rest":
      if (s.seconds >= rules.charge.missRestSeconds) go("rested");
      break;
    case "retreat":
      if (walk(s.den.x, s.den.z, rules.retreat.speed) <= 1) go("home");
      break;
  }
  return {state: s, events, hunterDamage};
}
