/** The Isles V1 · the animals, vehicles and things of the side missions I-AN (app/game/data/islesBibleAnnexActorsV1.json).
 * islesBibleRuntimeV1 places the cast of a side mission when it starts (`spawns`); its people go to islesPeopleV1, and this
 * module gives a body to the rest: zebras that graze and flee, sharks that circle and bite a swimmer, 4×4s and boats that
 * drive their round, a plane on its runway, cages, crates and containers. A weapon can destroy what the data marks as a
 * target: it then counts for the step « destroyed » (or « killed », for a beast) of its side mission. G near a thing uses it
 * (a cage opened, a challenge thrown): it changes colour; the runtime counts the G itself, near the anchor.
 * Pure and deterministic: no clock, no random; the caller gives the time step and the hits. */

/** How an actor moves. */
export type IslesAnnexActorMotionV1 = "static" | "graze" | "circle" | "line";

/** One kind of actor, by the `type` of the cast. */
export interface IslesAnnexActorTypeV1 {
  kind: "animal" | "vehicle" | "prop";
  /** `water`: lives in deep water (islesAnnexActorsToWaterV1). */
  habitat?: "water";
  /** `size`: length, width and height in metres of a thing without a model (islesSceneV1 decor). */
  model?: string; tint?: string; size?: [number, number, number]; color?: string; usedColor?: string; label?: string;
  motion: IslesAnnexActorMotionV1;
  radius?: number; length?: number; speed?: number; fleeSpeed?: number; fleeMeters?: number;
  /** Height above the ground or the sea (a shark swims under it). */
  depth?: number;
  health?: number; target: boolean;
  bite?: {range: number; damage: number; cadence: number};
}

export interface IslesAnnexActorRulesV1 {
  /** Metres within which G uses a thing; metres around its anchor where a water actor looks for water. */
  useMeters: number; waterSearchMeters?: number;
  types: Record<string, IslesAnnexActorTypeV1>;
}

/** A cast member placed by the runtime (IslesBibleSpawnV1). */
export interface IslesAnnexActorSpawnV1 { id: string; annex: string; tag: string; kind: "person" | "animal" | "prop" | "vehicle"; type: string; x: number; z: number }

export interface IslesAnnexActorV1 {
  id: string; annex: string; tag: string; type: string; kind: "animal" | "vehicle" | "prop";
  x: number; z: number; home: {x: number; z: number}; facing: number;
  health: number; destroyed: boolean; used: boolean;
  /** Seconds along its round, and seconds until its next bite. */
  clock: number; biteIn: number;
}

/** What happened to the actors this step: `destroyed` (a thing or a vehicle) or `killed` (a beast) for the runtime. */
export type IslesAnnexActorEventV1 =
  | {type: "destroyed"; tag: string; annex: string}
  | {type: "killed"; kind: "animal"; tag: string; annex: string; by: "hunter"; weapon: "blade" | "plasma"; armed: false}
  | {type: "bite"; id: string; damage: number};

/** Bodies for the spawns this module knows (people and unknown types are left out), each at its point. The phase of its round
 * is spread by its number in the cast so that two 4×4s do not drive one over the other. */
export function createIslesAnnexActorsV1(rules: IslesAnnexActorRulesV1, spawns: readonly IslesAnnexActorSpawnV1[]): IslesAnnexActorV1[] {
  const out: IslesAnnexActorV1[] = [];
  for (const spawn of spawns) {
    const type = rules.types[spawn.type];
    if (spawn.kind === "person" || !type) continue;
    const n = Number(spawn.id.split(":").pop()) || 0;
    out.push({id: spawn.id, annex: spawn.annex, tag: spawn.tag, type: spawn.type, kind: type.kind, x: spawn.x, z: spawn.z, home: {x: spawn.x, z: spawn.z},
      facing: 0, health: type.health ?? 0, destroyed: false, used: false, clock: n * 7, biteIn: 0});
  }
  return out;
}

/** The actors that live in water moved to the nearest point where `isWater` holds, its whole round in water too (the round
 * tried at 8 points), searched on rings of `step` metres up to `waterSearchMeters`; an actor already there, or with no water
 * found, stays. Done once, when the cast is placed. */
export function islesAnnexActorsToWaterV1(actors: readonly IslesAnnexActorV1[], rules: IslesAnnexActorRulesV1, isWater: (x: number, z: number) => boolean,
  step = 8): IslesAnnexActorV1[] {
  const max = rules.waterSearchMeters ?? 400;
  return actors.map(actor => {
    const type = rules.types[actor.type];
    if (type?.habitat !== "water") return actor;
    const fits = (x: number, z: number) => {
      if (!isWater(x, z)) return false;
      const radius = type.motion === "circle" ? type.radius ?? 0 : 0;
      for (let k = 0; k < 8 && radius > 0; k++) if (!isWater(x + Math.cos(k * Math.PI / 4) * radius, z + Math.sin(k * Math.PI / 4) * radius)) return false;
      return true;
    };
    if (fits(actor.home.x, actor.home.z)) return actor;
    for (let r = step; r <= max; r += step) {
      const turns = Math.max(8, Math.round(2 * Math.PI * r / step));
      for (let k = 0; k < turns; k++) {
        const x = actor.home.x + Math.cos(k / turns * 2 * Math.PI) * r, z = actor.home.z + Math.sin(k / turns * 2 * Math.PI) * r;
        if (fits(x, z)) return {...actor, x, z, home: {x, z}};
      }
    }
    return actor;
  });
}

/** Where a moving actor stands after `clock` seconds of its round, and its heading. */
export function islesAnnexActorRoundV1(type: IslesAnnexActorTypeV1, home: {x: number; z: number}, clock: number): {x: number; z: number; facing: number} {
  const speed = type.speed ?? 0;
  if (type.motion === "circle" && (type.radius ?? 0) > 0 && speed > 0) {
    const angle = clock * speed / (type.radius ?? 1);
    // Anticlockwise: the heading is the tangent.
    return {x: home.x + Math.cos(angle) * (type.radius ?? 0), z: home.z + Math.sin(angle) * (type.radius ?? 0), facing: Math.atan2(-Math.sin(angle), Math.cos(angle))};
  }
  if (type.motion === "line" && (type.length ?? 0) > 0 && speed > 0) {
    const length = type.length ?? 0, run = (clock * speed) % (2 * length), out = run <= length;
    return {x: home.x, z: home.z + (out ? run : 2 * length - run), facing: out ? 0 : Math.PI};
  }
  return {x: home.x, z: home.z, facing: 0};
}

/**
 * One step of the actors. `hits`: blows of the hunter's weapons on actors (by id); `use`: G pressed; `hunter.swimming`: a shark
 * bites only a swimmer. Grazing animals wander around their point (by their own clock, deterministic) and run straight away from
 * the hunter within `fleeMeters`, then walk back. A destroyed actor stays where it fell; used things change colour.
 */
export function stepIslesAnnexActorsV1(actors: readonly IslesAnnexActorV1[], rules: IslesAnnexActorRulesV1,
  input: {dt: number; hunter: {x: number; z: number; swimming: boolean}; hits?: readonly {id: string; damage: number; blade: boolean}[]; use?: boolean}):
  {actors: IslesAnnexActorV1[]; events: IslesAnnexActorEventV1[]; hunterDamage: number} {
  const events: IslesAnnexActorEventV1[] = [];
  let hunterDamage = 0;
  const dt = Math.max(0, input.dt);
  let used = false;
  // G uses the nearest thing or vehicle within reach that was not used yet.
  let useId: string | null = null;
  if (input.use) {
    let best = rules.useMeters;
    for (const actor of actors) {
      if (actor.kind === "animal" || actor.destroyed || actor.used) continue;
      const d = Math.hypot(actor.x - input.hunter.x, actor.z - input.hunter.z);
      if (d <= best) { best = d; useId = actor.id; }
    }
  }
  const next = actors.map(actor => {
    const type = rules.types[actor.type];
    if (!type) return actor;
    let a = {...actor};
    if (a.id === useId && !used) { a.used = true; used = true; }
    for (const hit of input.hits ?? []) {
      if (hit.id !== a.id || a.destroyed || !type.target || hit.damage <= 0) continue;
      a.health = Math.max(0, a.health - hit.damage);
      if (a.health <= 0) {
        a.destroyed = true;
        events.push(a.kind === "animal"
          ? {type: "killed", kind: "animal", tag: a.tag, annex: a.annex, by: "hunter", weapon: hit.blade ? "blade" : "plasma", armed: false}
          : {type: "destroyed", tag: a.tag, annex: a.annex});
      }
    }
    if (a.destroyed) return a;
    a.clock += dt;
    if (type.motion === "graze") {
      const away = Math.hypot(a.x - input.hunter.x, a.z - input.hunter.z);
      if (away < (type.fleeMeters ?? 0) && away > 0.01) {
        const step = (type.fleeSpeed ?? 0) * dt;
        a.x += (a.x - input.hunter.x) / away * step; a.z += (a.z - input.hunter.z) / away * step;
        a.facing = Math.atan2(a.x - input.hunter.x, a.z - input.hunter.z);
      } else {
        // A slow wander around its point, the heading turning with its clock; pulled back home when out of its radius.
        const home = Math.hypot(a.x - a.home.x, a.z - a.home.z), radius = type.radius ?? 0;
        const heading = home > radius ? Math.atan2(a.home.x - a.x, a.home.z - a.z) : Math.sin(a.clock * 0.13) * Math.PI + a.clock * 0.05;
        const step = (type.speed ?? 0) * dt;
        a.x += Math.sin(heading) * step; a.z += Math.cos(heading) * step; a.facing = heading;
      }
    } else if (type.motion !== "static") {
      const at = islesAnnexActorRoundV1(type, a.home, a.clock);
      a = {...a, x: at.x, z: at.z, facing: at.facing};
    }
    if (type.bite) {
      a.biteIn = Math.max(0, a.biteIn - dt);
      if (input.hunter.swimming && a.biteIn <= 0 && Math.hypot(a.x - input.hunter.x, a.z - input.hunter.z) <= type.bite.range) {
        a.biteIn = type.bite.cadence; hunterDamage += type.bite.damage;
        events.push({type: "bite", id: a.id, damage: type.bite.damage});
      }
    }
    return a;
  });
  return {actors: next, events, hunterDamage};
}

/** The actors of the side missions still under way (the others leave the world). */
export function islesAnnexActorsActiveV1(actors: readonly IslesAnnexActorV1[], active: Readonly<Record<string, unknown>>): IslesAnnexActorV1[] {
  return actors.filter(actor => active[actor.annex] !== undefined);
}
