/** The Isles V1 · lot E (Story ISLES-LOT-E; decisions IA1, IA7, IA8 and LD9 of 15 December 2026): squads of armed humans,
 * the four means of detection and the weather, the lockdown of ARGOS at alert 5 and its tiers, forbidden zones always open
 * but heavily guarded. Data: app/game/data/islesSquadsV1.json; no value of play lives in this code.
 *
 * It is a layer over the humans of islesPeopleV1, never a second alert: it reads the people state after each step, writes
 * a few fields the people step reads back (`squad`, `squadRole`, `squadGoalX/Z`, `squadHold`, `retreat`, a search order
 * given by the radio), raises the one alert of the humans through islesPeopleTrespassV1 and moves its point, and puts guards
 * and ARGOS agents in place with islesPeopleSpawnNamedV1. The dogs keep their own flair (`scent`), scaled by the weather
 * through `scentFactor` (islesDetectionPeopleWeatherV1).
 * Children and minors are never part of it: they are never a squad member, never posted, never sent, never a target.
 * Pure and deterministic: same state and input, same result; the given states are left untouched. */
import squadsJson from "../data/islesSquadsV1.json";
import {islesPeopleSpawnNamedV1, islesPeopleTrespassV1, type IslesPeopleRulesV1, type IslesPeopleStateV1, type IslesPeopleWeatherV1,
  type IslesPeopleWorldV1, type IslesPersonV1} from "./islesPeopleV1";

/** Head counts by people type. */
export type IslesSquadsCountsV1 = Record<string, number>;

/** One factor per means of detection (1: unchanged). `vision` is the human eye and the optics of the drones. */
export interface IslesDetectionFactorsV1 { vision: number; chiens: number; thermique: number; drones: number; capteurs: number }

/** One tier of the hunt of ARGOS once the island is locked down. */
export interface IslesLockdownTierV1 { after: number; label: string; drones: number; wave: IslesSquadsCountsV1 }

/** The data file (app/game/data/islesSquadsV1.json). */
export interface IslesSquadsRulesV1 {
  squads: {meters: number; minSize: number; maxSize: number; exclude: string[]; rank: Record<string, number>; roles: string[];
    flank: {degrees: number; meters: number; arriveMeters: number}; radio: {meters: number; delaySeconds: number; searchSeconds: number};
    retreat: {lossShare: number; seconds: number}};
  detection: {weather: Record<string, IslesDetectionFactorsV1>; smoke: IslesDetectionFactorsV1; smokeWeather: Record<string, number>; raiseSeconds: number;
    drones: {byLevel: Record<string, number>; orbitMeters: number; speed: number; height: number; opticalMeters: number; thermalMeters: number; cooldownSeconds: number};
    sensors: {count: number; ringMeters: number; kinds: string[]; meters: number; trapMeters: number; rearmSeconds: number}};
  lockdown: {level: number; waveMeters: number; tiers: IslesLockdownTierV1[]};
  forbidden: {open: boolean; guardMeters: number; postMeters: number; respawnSeconds: number; posts: Record<string, IslesSquadsCountsV1>};
  text: Record<string, string | number>;
}

export const ISLES_SQUADS_RULES_V1 = squadsJson as unknown as IslesSquadsRulesV1;

/** A squad: its members (the dead stay counted until they are gone), its leader and their roles, the point its radio carries
 * and when it reaches the others, the flankers already round, and whether it fell back for its losses. */
export interface IslesSquadV1 {
  key: string; members: string[]; leader: string; roles: Record<string, string>;
  spot: {x: number; z: number} | null; heardAt: number | null; flanked: string[]; fellBack: boolean;
}

/** A drone of ARGOS circling the alert point. */
export interface IslesDroneV1 { id: string; angle: number; x: number; z: number; quietUntil: number }

/** A sensor or a trap around a forbidden zone. */
export interface IslesSensorV1 { id: string; zone: string; kind: string; x: number; z: number }

/** Everything the lot remembers. Plain data. */
export interface IslesSquadsStateV1 {
  clock: number; nextSquad: number; squads: Record<string, IslesSquadV1>;
  drones: IslesDroneV1[];
  /** Sensor id → clock from which it is armed again. */
  rearm: Record<string, number>;
  /** Seconds before a sensor or a drone may raise the alert one more level. */
  raiseHold: number;
  lockdown: {island: string; since: number; tier: number; serial: number} | null;
  lockdowns: number;
  /** Guard id → clock of its death. */
  postsDown: Record<string, number>;
  /** Zones whose post was announced since the hunter came near. */
  posted: string[];
  /** Note type → clock of the last note. */
  said: Record<string, number>;
}

export type IslesSquadsEventV1 =
  | {type: "radio"; squad: string; leader: string; x: number; z: number; count: number}
  | {type: "flank"; squad: string; id: string; side: number}
  | {type: "fallback"; squad: string; leader: string; why: "leader" | "losses"}
  | {type: "command"; squad: string; leader: string}
  | {type: "detected"; by: string; id: string; x: number; z: number; level: number}
  | {type: "lockdown"; island: string}
  | {type: "tier"; tier: number; label: string; count: number}
  | {type: "lifted"}
  | {type: "breach"; island: string}
  | {type: "post"; zone: string; count: number};

/** What the step needs. `hunter.thermalVisible: false`: his heat is hidden (mud); `covered`: under a roof or underground;
 * `sites`: the forbidden zones (`people.restricted.zones`) with their centres; `smoke` 0..1 around the hunter. */
export interface IslesSquadsContextV1 {
  people: IslesPeopleStateV1; peopleRules: IslesPeopleRulesV1; world: IslesPeopleWorldV1;
  hunter: {x: number; y: number; z: number; cloaked: boolean; moving: boolean; thermalVisible?: boolean};
  island: string | null; dt: number; weatherType: string; smoke?: number; covered?: boolean;
  sites: readonly {id: string; x: number; z: number}[];
  /** The hunter is down (no detection, no new lockdown). */
  quiet?: boolean;
}

const EPSILON = 1e-6;

export function createIslesSquadsV1(): IslesSquadsStateV1 {
  return {clock: 0, nextSquad: 1, squads: {}, drones: [], rearm: {}, raiseHold: 0, lockdown: null, lockdowns: 0, postsDown: {}, posted: [], said: {}};
}

/** Whether a people type may be sent, posted or put in a squad: known, never a minor nor a child, armed or a dog. */
function sendable(peopleRules: Pick<IslesPeopleRulesV1, "types">, type: string): boolean {
  const kind = peopleRules.types[type];
  return !!kind && !kind.minor && !kind.child && (kind.armed || !!kind.dog);
}

/** Problems of the data against the people types: unknown types, minors, unarmed people in a post or a wave. Empty when sound. */
export function islesSquadsCheckV1(rules: IslesSquadsRulesV1, peopleRules: Pick<IslesPeopleRulesV1, "types">): string[] {
  const problems: string[] = [];
  const look = (where: string, counts: IslesSquadsCountsV1) => {
    for (const type of Object.keys(counts)) if (!sendable(peopleRules, type)) problems.push(where + " : type refusé " + type);
  };
  for (const [zone, counts] of Object.entries(rules.forbidden.posts)) look("poste " + zone, counts);
  rules.lockdown.tiers.forEach((tier, index) => look("palier " + index, tier.wave));
  for (const type of Object.keys(rules.squads.rank)) if (!sendable(peopleRules, type)) problems.push("rang : type refusé " + type);
  return problems;
}

/** Whether a person may be in a squad: alive, on foot, armed, not a dog, never a minor or a child (whatever the data says). */
export function islesSquadEligibleV1(rules: IslesSquadsRulesV1, peopleRules: Pick<IslesPeopleRulesV1, "types">, p: IslesPersonV1): boolean {
  const kind = peopleRules.types[p.type];
  // Lot AF: a person under a conduct (a legendary such as Le Boucher) hunts alone: it neither leads nor joins a squad.
  return !!kind && !p.dead && !p.aboard && p.armed && !p.conduct && !kind.dog && !kind.minor && !kind.child && !rules.squads.exclude.includes(p.type);
}

const rankOf = (rules: IslesSquadsRulesV1, p: IslesPersonV1) => rules.squads.rank[p.type] ?? 0;
/** Command order: rank, then health, then id. */
const before = (rules: IslesSquadsRulesV1) => (a: IslesPersonV1, b: IslesPersonV1) =>
  rankOf(rules, b) - rankOf(rules, a) || b.maxHealth - a.maxHealth || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** The flank point of a side (−1, 1): `flank.meters` from the point the squad knows, at `flank.degrees` from the axis that
 * runs from that point to the leader, so the flankers come at the hunter from the sides while the leader holds the front. */
export function islesSquadFlankPointV1(rules: IslesSquadsRulesV1, spot: {x: number; z: number}, leader: {x: number; z: number}, side: number): {x: number; z: number} {
  const axis = Math.atan2(leader.x - spot.x, leader.z - spot.z), angle = axis + Math.sign(side || 1) * rules.squads.flank.degrees * Math.PI / 180;
  return {x: spot.x + Math.sin(angle) * rules.squads.flank.meters, z: spot.z + Math.cos(angle) * rules.squads.flank.meters};
}

/** The factors of the weather type, mixed toward those of the smoke by `smoke` (0..1; ash and sand count as smoke). */
export function islesDetectionFactorsV1(rules: IslesSquadsRulesV1, weatherType: string, smoke = 0): IslesDetectionFactorsV1 {
  const d = rules.detection, base = d.weather[weatherType] ?? d.weather.clair;
  const s = Math.max(0, Math.min(1, Math.max(Number.isFinite(smoke) ? smoke : 0, d.smokeWeather[weatherType] ?? 0)));
  const mix = (key: keyof IslesDetectionFactorsV1) => base[key] * (1 + (d.smoke[key] - 1) * s);
  return {vision: mix("vision"), chiens: mix("chiens"), thermique: mix("thermique"), drones: mix("drones"), capteurs: mix("capteurs")};
}

/** The weather the people step perceives with: smoke takes the eyes (`vision`), rain and smoke the flair of the dogs
 * (`scentFactor`). The thermal contrast is the weather's own and is left as it is. */
export function islesDetectionPeopleWeatherV1(rules: IslesSquadsRulesV1, weather: IslesPeopleWeatherV1, weatherType: string, smoke = 0): IslesPeopleWeatherV1 {
  const f = islesDetectionFactorsV1(rules, weatherType, smoke);
  return {...weather, humanSight: weather.humanSight * f.vision, scentFactor: (weather.scentFactor ?? 1) * f.chiens};
}

/** Whether a drone sees the hunter on the ground: by its optics when he is not cloaked, by his heat unless it is hidden. */
export function islesDroneSeesV1(rules: IslesSquadsRulesV1, drone: {x: number; z: number}, hunter: {x: number; z: number; cloaked: boolean; thermalVisible?: boolean},
  f: IslesDetectionFactorsV1): boolean {
  const d = rules.detection.drones, heat = hunter.thermalVisible === false ? 0 : d.thermalMeters * f.thermique;
  const reach = (hunter.cloaked ? heat : Math.max(d.opticalMeters * f.vision, heat)) * f.drones;
  return Math.hypot(hunter.x - drone.x, hunter.z - drone.z) <= reach;
}

/** The sensors and traps around the forbidden zones, on a ring, alternating the kinds; the same for every client. */
export function islesSensorsV1(rules: IslesSquadsRulesV1, sites: readonly {id: string; x: number; z: number}[]): IslesSensorV1[] {
  const s = rules.detection.sensors;
  return sites.flatMap(site => Array.from({length: Math.max(0, s.count)}, (_, i) => {
    const angle = (i + 0.5) / Math.max(1, s.count) * Math.PI * 2;
    return {id: "capteur:" + site.id + ":" + i, zone: site.id, kind: s.kinds[i % Math.max(1, s.kinds.length)] ?? "capteur",
      x: site.x + Math.sin(angle) * s.ringMeters, z: site.z + Math.cos(angle) * s.ringMeters};
  }));
}

/** Whether a sensor trips: a motion sensor feels a moving hunter (cloaked or not) within `meters` × capteurs; a wire trips under
 * anyone within `trapMeters`, moving or not, whatever the weather. */
export function islesSensorTripsV1(rules: IslesSquadsRulesV1, sensor: IslesSensorV1, hunter: {x: number; z: number; moving: boolean}, f: IslesDetectionFactorsV1): boolean {
  const s = rules.detection.sensors, d = Math.hypot(hunter.x - sensor.x, hunter.z - sensor.z);
  return sensor.kind === "piege" ? d <= s.trapMeters : hunter.moving && d <= s.meters * f.capteurs;
}

/** The tier of the hunt `seconds` after the lockdown (the last one whose `after` is reached). */
export function islesLockdownTierV1(rules: IslesSquadsRulesV1, seconds: number): number {
  let tier = 0;
  rules.lockdown.tiers.forEach((item, index) => { if (seconds + EPSILON >= item.after) tier = index; });
  return tier;
}

/** The island ARGOS keeps locked, or null. The ship of the hunter does not come to it. */
export function islesSquadsSealedV1(state: IslesSquadsStateV1): string | null { return state.lockdown?.island ?? null; }

/** A forbidden zone: always open (nothing bars the way), and how many guards hold its post. */
export function islesForbiddenAccessV1(rules: IslesSquadsRulesV1, peopleRules: Pick<IslesPeopleRulesV1, "types">, zone: string): {open: boolean; guards: number} {
  const post = rules.forbidden.posts[zone] ?? {};
  return {open: true, guards: Object.entries(post).reduce((sum, [type, n]) => sum + (sendable(peopleRules, type) ? Math.max(0, n) : 0), 0)};
}

/** The guards of a post: ids `poste:<zone>:<n>`, evenly round the centre at `postMeters`. */
export function islesForbiddenPostV1(rules: IslesSquadsRulesV1, peopleRules: Pick<IslesPeopleRulesV1, "types">, site: {id: string; x: number; z: number}):
  {id: string; type: string; x: number; z: number}[] {
  const types = Object.entries(rules.forbidden.posts[site.id] ?? {}).flatMap(([type, n]) => sendable(peopleRules, type) ? Array.from({length: Math.max(0, n)}, () => type) : []);
  return types.map((type, i) => {
    const angle = i / Math.max(1, types.length) * Math.PI * 2;
    return {id: "poste:" + site.id + ":" + i, type, x: site.x + Math.sin(angle) * rules.forbidden.postMeters, z: site.z + Math.cos(angle) * rules.forbidden.postMeters};
  });
}

/** A text of the data with its {fields} filled. */
function fill(rules: IslesSquadsRulesV1, key: string, values: Record<string, string | number>): string | null {
  const text = rules.text[key];
  return typeof text === "string" ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? "")) : null;
}

/** The note of an event (null for the silent ones). */
export function islesSquadsTextV1(rules: IslesSquadsRulesV1, event: IslesSquadsEventV1, label: (id: string) => string = id => id): string | null {
  switch (event.type) {
    case "radio": return fill(rules, "radio", {leader: label(event.leader)});
    case "flank": return fill(rules, "flank", {});
    case "fallback": return fill(rules, "fallback", {leader: label(event.leader)});
    case "command": return fill(rules, "command", {leader: label(event.leader)});
    case "detected": return fill(rules, event.by, {});
    case "lockdown": return fill(rules, "lockdown", {});
    case "tier": return fill(rules, event.count ? "tier" : "tierQuiet", {label: event.label, count: event.count});
    case "lifted": return fill(rules, "lifted", {});
    case "breach": return fill(rules, "breach", {});
    case "post": return fill(rules, "post", {count: event.count});
  }
}

/** One step of the lot. Returns the new state, the new people state (the given one is left untouched), the events and the
 * notes to show (at most one of a kind every `text.everySeconds`). */
export function stepIslesSquadsV1(state: IslesSquadsStateV1, rules: IslesSquadsRulesV1, ctx: IslesSquadsContextV1):
  {state: IslesSquadsStateV1; people: IslesPeopleStateV1; events: IslesSquadsEventV1[]; notes: string[]} {
  const dt = Math.max(0, Number.isFinite(ctx.dt) ? ctx.dt : 0), clock = state.clock + dt;
  const next: IslesSquadsStateV1 = {...state, clock, squads: {}, drones: state.drones.map(d => ({...d})), rearm: {...state.rearm},
    raiseHold: Math.max(0, state.raiseHold - dt), lockdown: state.lockdown ? {...state.lockdown} : null, postsDown: {...state.postsDown},
    posted: state.posted.slice(), said: {...state.said}};
  let people: IslesPeopleStateV1 = {...ctx.people, alert: {...ctx.people.alert}, people: ctx.people.people.map(p => ({...p}))};
  const events: IslesSquadsEventV1[] = [], pr = ctx.peopleRules, f = islesDetectionFactorsV1(rules, ctx.weatherType, ctx.smoke ?? 0);
  const near = (site: {x: number; z: number}) => Math.hypot(site.x - ctx.hunter.x, site.z - ctx.hunter.z) <= rules.forbidden.guardMeters;

  // LD9 · the posts of the forbidden zones near the hunter: the dead are remembered, the missing are put back in place.
  for (const p of people.people) if (p.dead && p.id.startsWith("poste:") && next.postsDown[p.id] === undefined) next.postsDown[p.id] = clock;
  for (const [id, at] of Object.entries(next.postsDown)) if (clock - at >= rules.forbidden.respawnSeconds && !people.people.some(p => p.id === id)) delete next.postsDown[id];
  next.posted = next.posted.filter(zone => ctx.sites.some(site => site.id === zone && near(site)));
  for (const site of ctx.sites) {
    if (!near(site)) continue;
    let count = 0;
    for (const guard of islesForbiddenPostV1(rules, pr, site)) {
      if (next.postsDown[guard.id] !== undefined || people.people.some(p => p.id === guard.id)) { if (next.postsDown[guard.id] === undefined) count++; continue; }
      const placed = islesPeopleSpawnNamedV1(people, pr, ctx.world, guard);
      if (placed !== people) { people = placed; count++; }
    }
    if (!next.posted.includes(site.id) && count > 0) { next.posted.push(site.id); events.push({type: "post", zone: site.id, count}); }
  }

  // IA1 · squads: keep the known ones (without the gone), then gather the lone armed people around the best of them.
  const byId = new Map(people.people.map(p => [p.id, p]));
  const order = before(rules), assigned = new Set<string>();
  for (const old of Object.values(state.squads)) {
    const members = old.members.filter(id => byId.has(id) && !assigned.has(id));
    if (!members.some(id => !byId.get(id)!.dead)) continue;
    members.forEach(id => assigned.add(id));
    next.squads[old.key] = {...old, members, roles: {...old.roles}, flanked: old.flanked.filter(id => members.includes(id)), spot: old.spot && {...old.spot}};
  }
  const lone = people.people.filter(p => !assigned.has(p.id) && islesSquadEligibleV1(rules, pr, p)).sort(order);
  for (const p of lone) {
    if (assigned.has(p.id)) continue;
    // Join a squad whose leader is near and which has room.
    const host = Object.values(next.squads).find(s => {
      const lead = byId.get(s.leader);
      return lead && !lead.dead && s.members.length < rules.squads.maxSize && Math.hypot(lead.x - p.x, lead.z - p.z) <= rules.squads.meters;
    });
    if (host) { host.members.push(p.id); assigned.add(p.id); continue; }
    const mates = lone.filter(q => q !== p && !assigned.has(q.id) && Math.hypot(q.x - p.x, q.z - p.z) <= rules.squads.meters).slice(0, rules.squads.maxSize - 1);
    if (mates.length + 1 < rules.squads.minSize) continue;
    const key = "s" + next.nextSquad++;
    next.squads[key] = {key, members: [p.id, ...mates.map(q => q.id)], leader: p.id, roles: {}, spot: null, heardAt: null, flanked: [], fellBack: false};
    assigned.add(p.id); mates.forEach(q => assigned.add(q.id));
  }

  for (const squad of Object.values(next.squads)) {
    const all = squad.members.map(id => byId.get(id)!), alive = all.filter(p => !p.dead).sort(order);
    // The leader down: the squad falls back, and the next in rank takes command. A leader merely gone (far from the hunter,
    // no longer simulated) hands over without a fallback.
    const leaderGone = !byId.has(squad.leader), leaderDown = !leaderGone && !alive.some(p => p.id === squad.leader);
    const losses = all.length > 0 && (all.length - alive.length) / all.length + EPSILON >= rules.squads.retreat.lossShare;
    if ((leaderDown || (losses && !squad.fellBack)) && alive.some(p => p.state === "combat" || p.state === "search")) {
      for (const p of alive) if (p.state === "combat" || p.state === "search") { p.state = "combat"; p.retreat = rules.squads.retreat.seconds; p.retreated = true; p.unseen = 0; }
      events.push({type: "fallback", squad: squad.key, leader: leaderDown ? alive[0].id : squad.leader, why: leaderDown ? "leader" : "losses"});
      if (losses) squad.fellBack = true;
    }
    if (leaderDown || leaderGone) { squad.leader = alive[0].id; if (leaderDown) events.push({type: "command", squad: squad.key, leader: squad.leader}); }
    const lead = byId.get(squad.leader)!;
    squad.roles = {};
    [lead, ...alive.filter(p => p !== lead)].forEach((p, i) => { squad.roles[p.id] = rules.squads.roles[Math.min(i, rules.squads.roles.length - 1)] ?? "assaut"; });
    // Radio: what a member sees goes to the leader, then after the delay to everyone within reach of the leader's radio.
    const eyes = alive.find(p => p.seeing);
    if (eyes) { squad.spot = {x: eyes.lastX, z: eyes.lastZ}; if (squad.heardAt === null) squad.heardAt = clock + rules.squads.radio.delaySeconds; }
    if (squad.spot && squad.heardAt !== null && clock + EPSILON >= squad.heardAt) {
      let count = 0;
      for (const p of alive) {
        if (p.seeing || p.state === "combat" || Math.hypot(p.x - lead.x, p.z - lead.z) > rules.squads.radio.meters) continue;
        const fresh = p.state !== "search" || Math.hypot(p.lastX - squad.spot.x, p.lastZ - squad.spot.z) > 1;
        p.state = "search"; p.lastX = squad.spot.x; p.lastZ = squad.spot.z; p.goalX = squad.spot.x; p.goalZ = squad.spot.z;
        p.mind = Math.max(p.mind, rules.squads.radio.searchSeconds); p.timer = rules.squads.radio.searchSeconds;
        if (fresh) count++;
      }
      if (count) events.push({type: "radio", squad: squad.key, leader: squad.leader, x: squad.spot.x, z: squad.spot.z, count});
      squad.heardAt = null;
    }
    // Roles in a fight: the flankers go round first, the cover holds.
    const fighting = alive.some(p => p.state === "combat");
    for (const p of alive) {
      const role = squad.roles[p.id];
      p.squad = squad.key; p.squadRole = role;
      delete p.squadGoalX; delete p.squadGoalZ; delete p.squadHold;
      if (!fighting) continue;
      if (role === "couverture") p.squadHold = true;
      const side = role === "flanc-gauche" ? 1 : role === "flanc-droit" ? -1 : 0;
      if (side && squad.spot && !squad.flanked.includes(p.id) && p.id !== squad.leader) {
        const goal = islesSquadFlankPointV1(rules, squad.spot, lead, side);
        if (Math.hypot(goal.x - p.x, goal.z - p.z) <= rules.squads.flank.arriveMeters) { squad.flanked.push(p.id); events.push({type: "flank", squad: squad.key, id: p.id, side}); }
        else { p.squadGoalX = goal.x; p.squadGoalZ = goal.z; }
      }
    }
    if (!fighting && !alive.some(p => p.state === "search")) squad.flanked = [];
  }
  for (const p of people.people) if (p.squad && !assigned.has(p.id)) { delete p.squad; delete p.squadRole; delete p.squadGoalX; delete p.squadGoalZ; delete p.squadHold; }

  /** A sensor or a drone saw the hunter: the alert moves onto him and rises one level (once per `raiseSeconds`); the squads
   * within reach of the radio hear where. */
  const detected = (by: string, id: string) => {
    const level = people.alert.level, max = pr.alert.max;
    if (next.raiseHold <= 0 && level < max) { people = islesPeopleTrespassV1(people, pr, level + 1, ctx.hunter.x, ctx.hunter.z); next.raiseHold = rules.detection.raiseSeconds; }
    people = {...people, alert: {...people.alert, x: ctx.hunter.x, z: ctx.hunter.z, quiet: 0}};
    for (const squad of Object.values(next.squads)) {
      const lead = people.people.find(p => p.id === squad.leader);
      if (lead && !lead.dead && Math.hypot(lead.x - ctx.hunter.x, lead.z - ctx.hunter.z) <= rules.squads.radio.meters) {
        squad.spot = {x: ctx.hunter.x, z: ctx.hunter.z}; squad.heardAt ??= clock + rules.squads.radio.delaySeconds;
      }
    }
    events.push({type: "detected", by, id, x: ctx.hunter.x, z: ctx.hunter.z, level: people.alert.level});
  };

  // IA7 · sensors and traps of the forbidden zones near the hunter.
  if (!ctx.quiet && !ctx.covered) {
    for (const sensor of islesSensorsV1(rules, ctx.sites.filter(near))) {
      if ((next.rearm[sensor.id] ?? -Infinity) > clock || !islesSensorTripsV1(rules, sensor, ctx.hunter, f)) continue;
      next.rearm[sensor.id] = clock + rules.detection.sensors.rearmSeconds;
      detected(sensor.kind, sensor.id);
    }
  }
  for (const [id, until] of Object.entries(next.rearm)) if (until <= clock) delete next.rearm[id];

  // IA8 · alert 5: the island is locked down, then ARGOS rises by tiers.
  const lock = rules.lockdown;
  if (people.alert.level >= lock.level) {
    if (!next.lockdown && !ctx.quiet) {
      next.lockdowns++;
      next.lockdown = {island: ctx.island ?? "", since: clock, tier: -1, serial: next.lockdowns};
      events.push({type: "lockdown", island: next.lockdown.island});
    }
    if (next.lockdown) {
      if ((ctx.island ?? "") !== next.lockdown.island && !ctx.quiet) {
        next.lockdown.island = ctx.island ?? "";
        people = {...people, alert: {...people.alert, x: ctx.hunter.x, z: ctx.hunter.z, quiet: 0}};
        events.push({type: "breach", island: next.lockdown.island});
      }
      const tier = islesLockdownTierV1(rules, clock - next.lockdown.since);
      while (next.lockdown.tier < tier) {
        const index = ++next.lockdown.tier, item = lock.tiers[index];
        let count = 0, n = 0;
        const wave = Object.entries(item.wave).flatMap(([type, k]) => sendable(pr, type) ? Array.from({length: Math.max(0, k)}, () => type) : []);
        for (const type of wave) {
          const angle = n / Math.max(1, wave.length) * Math.PI * 2, id = "argos:" + next.lockdown.serial + ":" + index + ":" + n++;
          const placed = islesPeopleSpawnNamedV1(people, pr, ctx.world, {id, type, x: people.alert.x + Math.sin(angle) * lock.waveMeters, z: people.alert.z + Math.cos(angle) * lock.waveMeters});
          if (placed === people) continue;
          people = {...placed, people: placed.people.map(p => p.id !== id ? p : {...p, responder: true, state: "search", lastX: people.alert.x, lastZ: people.alert.z,
            goalX: people.alert.x, goalZ: people.alert.z, mind: rules.squads.radio.searchSeconds, timer: rules.squads.radio.searchSeconds})};
          count++;
        }
        events.push({type: "tier", tier: index, label: item.label, count});
      }
    }
  } else if (next.lockdown) { next.lockdown = null; events.push({type: "lifted"}); }

  // IA7 · drones of ARGOS around the alert point: as many as the level or the tier asks.
  const d = rules.detection.drones, level = people.alert.level;
  const want = level > 0 ? Math.max(d.byLevel[String(level)] ?? 0, next.lockdown ? lock.tiers[Math.max(0, next.lockdown.tier)]?.drones ?? 0 : 0) : 0;
  next.drones = next.drones.slice(0, want);
  while (next.drones.length < want) next.drones.push({id: "drone:" + next.drones.length, angle: 0, x: people.alert.x, z: people.alert.z, quietUntil: 0});
  next.drones.forEach((drone, i) => {
    drone.angle = (i / Math.max(1, want)) * Math.PI * 2 + (clock * d.speed) / Math.max(1, d.orbitMeters);
    drone.x = people.alert.x + Math.sin(drone.angle) * d.orbitMeters; drone.z = people.alert.z + Math.cos(drone.angle) * d.orbitMeters;
  });
  if (!ctx.quiet && !ctx.covered) {
    for (const drone of next.drones) {
      if (drone.quietUntil > clock || !islesDroneSeesV1(rules, drone, ctx.hunter, f)) continue;
      drone.quietUntil = clock + d.cooldownSeconds;
      detected("drone", drone.id);
    }
  }

  // Notes, one of a kind every `everySeconds`.
  const every = Number(rules.text.everySeconds) || 0, notes: string[] = [];
  const label = (id: string) => people.people.find(p => p.id === id)?.label ?? id;
  for (const event of events) {
    const kind = event.type === "detected" ? "detected:" + event.by : event.type;
    if ((next.said[kind] ?? -Infinity) + every > clock + EPSILON && event.type !== "lockdown" && event.type !== "tier" && event.type !== "lifted") continue;
    const text = islesSquadsTextV1(rules, event, label);
    if (text && !notes.includes(text)) { notes.push(text); next.said[kind] = clock; }
  }
  return {state: next, people, events, notes};
}

/** Marks of the map: the drones, the sensors near the hunter and the locked island (tones of the map of the mode). */
export function islesSquadsMarksV1(state: IslesSquadsStateV1, rules: IslesSquadsRulesV1, sites: readonly {id: string; x: number; z: number}[],
  hunter: {x: number; z: number}): {x: number; z: number; label: string; tone: "alert" | "closed"; radius?: number}[] {
  const near = sites.filter(site => Math.hypot(site.x - hunter.x, site.z - hunter.z) <= rules.forbidden.guardMeters);
  return [
    ...state.drones.map(drone => ({x: drone.x, z: drone.z, label: "Drone d'ARGOS", tone: "alert" as const})),
    ...islesSensorsV1(rules, near).map(sensor => ({x: sensor.x, z: sensor.z, label: sensor.kind === "piege" ? "Piège" : "Capteur", tone: "closed" as const})),
  ];
}
