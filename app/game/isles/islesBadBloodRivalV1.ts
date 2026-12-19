/**
 * The Isles · Thar-Kesh, the Bad Blood of the archipelago, under the three forms of decision IA6 (Story ISLES-LOT-G,
 * docs/ISLES_DECISIONS_DESIGN_20261215.md): a persistent rival, sudden encounters, and a final ritual duel.
 *
 * Thar-Kesh is not created here: he is the exile already named by the Bible (I-PNJ-16) and already roaming the archipelago in
 * islesBibleSuiteHuntersV1 (his route, his victims, the clues, the fight once tracked). This module gives the same individual
 * what the suite lacks, and reuses his phases and his trophy (the scratched mask) for its fights:
 *
 * 1. Rival: a memory of the hunter kept in the profile (sorties, signs found, skirmishes, the weapon that hurt him most), a
 *    progression when he survives (gear by tier, the prey he stole as trophies), a stalk between sorties (one sortie behind the
 *    hunter, then on his very island), and signs (prey stolen from the hunter, the hunter's trophies desecrated).
 * 2. Encounters: every `checkEveryHours` of game time, on his island, a seeded roll by the hunter's honour, the alert and the
 *    island opens a skirmish; he cannot fall in it (his health holds) and breaks off after a time or a wound.
 * 3. Duel: past thresholds (signs found, skirmishes, contracts done: the end of an arc), he summons the hunter to a wild place
 *    he chose on his island; there he sets down his shoulder cannon (blades, disc and contact gear only); the outcome is kept.
 *
 * The code: he aims at the hunter only. No sign nor encounter is placed in an avoided zone (where children are); a prey he
 * steals is an animal the hunter killed, never a person nor a young one. The death of the hunter leaves nothing (GD4).
 *
 * Pure and deterministic: time, positions and the world are given by the caller; every roll is a hash of the seed and the
 * hour index (mulberry32), so the same seed and the same inputs give the same rival. Values: app/game/data/islesBadBloodRivalV1.json.
 */

import type {IslesBossAttackV1, IslesBossDefV1, IslesBossesRulesV1, IslesBossPhaseV1, IslesBossStateV1, IslesBossTrophyV1, IslesBossWeaponV1} from "./islesBossV1";
import type {IslesSuiteTharRulesV1, IslesSuiteZoneV1} from "./islesBibleSuiteHuntersV1";

// ------------------------------------------------------------------------------------------------------------------ data

/** A piece of gear he takes when he grows: the attack it adds (damage given by his tier); `duel`: kept in the ritual duel. */
export interface IslesBadBloodGearV1 { label: string; duel: boolean; attack: Omit<IslesBossAttackV1, "damage"> }

/** The data file (app/game/data/islesBadBloodRivalV1.json). */
export interface IslesBadBloodRivalRulesV1 {
  rival: {id: string; name: string; motive: string; color: string; scale: number};
  code: {avoidZones: string[]};
  stalk: {catchUpAfterSorties: number; texts: {arrives: string; here: string}};
  signs: {
    perSortie: number; max: number; findMeters: number; placeShare: number;
    stealChance: number; stealMinMeters: number; maxStolenRemembered: number;
    preyLabels: string[];
    texts: {stolenPrey: string; stolenPreyAged: string; desecratedTrophy: string; found: string};
  };
  encounters: {
    bossId: string; checkEveryHours: number; base: number; cooldownHours: number;
    honor: {min: number; factor: number}[];
    /** Factor by alert level 0 to 5. */
    alert: number[];
    islands: Record<string, number>;
    badBloodFactor: number;
    spawnMeters: [number, number];
    seconds: number; retreatHealth: number; holdMargin: number; leash: number;
    /** Id of the phase of Thar-Kesh he skirmishes with. */
    phase: string;
    texts: {start: string; startAdaptedPlasma: string; startAdaptedBlade: string; retreat: string; fled: string; fell: string};
  };
  progression: {
    pointsPerSurvival: number; pointsPerTrophy: number; healthPerTier: number; damagePerTier: number; honorPerTier: number;
    tiers: {points: number; gear: string[]}[];
    gear: Record<string, IslesBadBloodGearV1>;
    texts: {grew: string};
  };
  memory: {adaptMinHits: number; adaptShare: number; adaptFactor: number};
  duel: {
    bossId: string; signsFound: number; skirmishes: number; contractsDone: number;
    sites: Record<string, string>; siteLabels: Record<string, string>;
    approachMeters: number; leash: number; cooldownHours: number;
    /** Ids of the phases of Thar-Kesh fought in the duel (those without his shoulder cannon). */
    phases: string[];
    honor: number;
    /** His scratched mask: the same trophy as the suite's Thar-Kesh (`defeat.trophy` of islesBibleSuiteHuntersV1). */
    trophy: IslesBossTrophyV1;
    texts: {summoned: string; start: string; won: string; fled: string; fallenOnTrail: string};
  };
}

// ----------------------------------------------------------------------------------------------------------------- state

export type IslesBadBloodSignKindV1 = "stolen-prey" | "desecrated-trophy";

/** A sign he left for the hunter. */
export interface IslesBadBloodSignV1 { id: string; kind: IslesBadBloodSignKindV1; island: string; zone: string; x: number; z: number; atHour: number; text: string; found: boolean }

/** What he remembers of the hunter. */
export interface IslesBadBloodMemoryV1 {
  /** Sorties of the hunter since he appeared; the island of the last one. */
  sorties: number; lastIsland: string | null;
  signsFound: number; skirmishes: number;
  /** Blows that reached him, by weapon (he guards against the one used most). */
  weapon: Record<IslesBossWeaponV1, number>;
  lastSeenHour: number | null; honorSeen: number | null; playerBadBlood: boolean;
}

export type IslesBadBloodDuelResultV1 = "won" | "fled" | "fallen-on-trail";

/** The duel: locked until the thresholds, then summoned to a place, then done; every outcome is kept. */
export interface IslesBadBloodDuelV1 {
  status: "locked" | "summoned" | "done";
  island: string | null; zone: string | null; summonedHour: number | null; availableAtHour: number;
  history: {result: IslesBadBloodDuelResultV1; atHour: number; island: string | null; zone: string | null; tier: number}[];
}

/** The fight under way (session only, never saved). */
export interface IslesBadBloodEncounterV1 { kind: "skirmish" | "duel"; startedHour: number; hits: Record<IslesBossWeaponV1, number> }

/** Thar-Kesh as a rival. */
export interface IslesBadBloodRivalStateV1 {
  version: 1; seed: number;
  status: "dormant" | "active" | "dead";
  /** Island where he stalks; sorties of the hunter elsewhere since he last stood on the same island. */
  island: string | null; sortiesApart: number;
  tier: number; points: number; gear: string[];
  /** Prey he took from the hunter. */
  trophies: {label: string; atHour: number}[];
  /** Ids of the kills already taken (so as not to take one twice). */
  stolen: string[];
  signs: IslesBadBloodSignV1[];
  memory: IslesBadBloodMemoryV1;
  /** Index of the last hourly check (hour / checkEveryHours); game hour before which no skirmish opens. */
  lastCheck: number; cooldownUntil: number;
  duel: IslesBadBloodDuelV1;
  encounter: IslesBadBloodEncounterV1 | null;
}

/** What the profile keeps (`badBloodRivalV1` of IslesProfileV1). */
export type IslesBadBloodRivalSaveV1 = Omit<IslesBadBloodRivalStateV1, "encounter">;

export type IslesBadBloodRivalEventV1 =
  | {type: "rivalArrives"; island: string; text: string}
  | {type: "rivalNear"; island: string; text: string}
  | {type: "sign"; sign: IslesBadBloodSignV1}
  | {type: "signCold"; sign: string}
  | {type: "signFound"; sign: string; text: string}
  | {type: "preyStolen"; kill: string; sign: IslesBadBloodSignV1}
  | {type: "grew"; tier: number; gear: string[]; text: string}
  | {type: "skirmish"; x: number; z: number; text: string}
  | {type: "retreat"; text: string}
  | {type: "duelSummoned"; island: string; zone: string; x: number; z: number; text: string}
  | {type: "duelStart"; x: number; z: number; text: string}
  | {type: "duelFled"; text: string}
  | {type: "rivalDefeated"; honor: number; trophy: IslesBossTrophyV1; text: string}
  | {type: "fallenOnTrail"; text: string};

/** A kill of the hunter he may take: an animal (`human` and `child` are never taken). */
export interface IslesBadBloodKillV1 { id: string; label: string; x: number; z: number; human?: boolean; child?: boolean }

/** What the world tells him at a sortie (the hunter lands on an island, or the session opens). */
export interface IslesBadBloodSortieInputV1 {
  island: string; worldHours: number;
  /** Thar-Kesh has appeared in the archipelago (the suite's Thar-Kesh is no longer dormant). */
  unlocked: boolean;
  /** Island of the suite's Thar-Kesh, where the rival starts. */
  tharIsland?: string | null;
  /** The hunter's trophies (label shown in a desecration). */
  trophies: {kind: string; label: string}[];
  zones: IslesSuiteZoneV1[];
}

/** What the world tells him each step (about once a second is enough). */
export interface IslesBadBloodStepInputV1 {
  worldHours: number; island: string | null; zone: string | null;
  player: {x: number; z: number};
  honor: number; badBlood: boolean; alert: number;
  /** Inside, dead, or in another fight: no encounter opens. */
  busy: boolean;
  unlocked: boolean;
  /** Status of the suite's Thar-Kesh: "defeated" there closes the rival. */
  tharStatus: string;
  /** Contracts the hunter completed (the arc that leads to the duel). */
  contractsDone: number;
  kills: IslesBadBloodKillV1[];
  zones: IslesSuiteZoneV1[];
}

// --------------------------------------------------------------------------------------------------------------- helpers

const finite = (value: unknown, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const whole = (value: unknown, max = 1e6) => Math.min(max, Math.max(0, Math.floor(finite(value))));
const WEAPONS: readonly IslesBossWeaponV1[] = ["blade", "plasma"];

/** A value in [0, 1) for (seed, a, b): one mulberry32 step on the mixed integers. Same inputs, same value. */
export function islesBadBloodRollV1(seed: number, a: number, b: number): number {
  let h = (seed | 0) ^ Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 1, 0x85EBCA77);
  h = (h + 0x6D2B79F5) | 0;
  let v = Math.imul(h ^ (h >>> 15), 1 | h);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

const clone = (s: IslesBadBloodRivalStateV1): IslesBadBloodRivalStateV1 => ({
  ...s, gear: [...s.gear], trophies: s.trophies.map(t => ({...t})), stolen: [...s.stolen], signs: s.signs.map(sign => ({...sign})),
  memory: {...s.memory, weapon: {...s.memory.weapon}},
  duel: {...s.duel, history: s.duel.history.map(entry => ({...entry}))},
  encounter: s.encounter ? {...s.encounter, hits: {...s.encounter.hits}} : null,
});

const usableZones = (rules: IslesBadBloodRivalRulesV1, zones: IslesSuiteZoneV1[], island: string) =>
  zones.filter(zone => zone.island === island && !rules.code.avoidZones.includes(zone.id)).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);

/** Tier and gear for the points; a `grew` event when the tier rises. */
function grow(rules: IslesBadBloodRivalRulesV1, s: IslesBadBloodRivalStateV1, events: IslesBadBloodRivalEventV1[]) {
  let tier = 0;
  rules.progression.tiers.forEach((entry, index) => { if (s.points >= entry.points) tier = index; });
  if (tier <= s.tier) return;
  const added: string[] = [];
  for (let index = s.tier + 1; index <= tier; index++) for (const id of rules.progression.tiers[index]?.gear ?? []) {
    if (rules.progression.gear[id] && !s.gear.includes(id)) { s.gear.push(id); added.push(id); }
  }
  s.tier = tier;
  const labels = added.map(id => rules.progression.gear[id].label);
  events.push({type: "grew", tier, gear: added, text: fill(rules.progression.texts.grew, {gear: labels.join(", ") || "—"})});
}

/** Adds a sign; the oldest unfound go cold past `signs.max`. */
function addSign(rules: IslesBadBloodRivalRulesV1, s: IslesBadBloodRivalStateV1, sign: IslesBadBloodSignV1, events: IslesBadBloodRivalEventV1[]) {
  s.signs.push(sign);
  let open = s.signs.filter(item => !item.found);
  while (open.length > rules.signs.max) {
    const cold = open[0];
    s.signs = s.signs.filter(item => item !== cold);
    events.push({type: "signCold", sign: cold.id});
    open = open.slice(1);
  }
}

/** The signs of a sortie on his island: the hunter's trophies desecrated first, then prey taken on his hunting ground. */
function laySigns(rules: IslesBadBloodRivalRulesV1, s: IslesBadBloodRivalStateV1, input: IslesBadBloodSortieInputV1, events: IslesBadBloodRivalEventV1[]) {
  const own = usableZones(rules, input.zones, input.island);
  if (!own.length) return;
  const hour = finite(input.worldHours);
  for (let i = 0; i < rules.signs.perSortie; i++) {
    const roll = (k: number) => islesBadBloodRollV1(s.seed, s.memory.sorties * 31 + i, 100 + k);
    const zone = own[Math.floor(roll(0) * own.length)];
    const angle = roll(1) * Math.PI * 2, reach = Math.sqrt(roll(2)) * zone.radius * rules.signs.placeShare;
    const trophy = i % 2 === 0 && input.trophies.length ? input.trophies[Math.floor(roll(3) * input.trophies.length)] : null;
    const prey = rules.signs.preyLabels.length ? rules.signs.preyLabels[Math.floor(roll(4) * rules.signs.preyLabels.length)] : "une proie";
    const sign: IslesBadBloodSignV1 = {id: rules.rival.id + ":signe:" + Math.floor(hour) + ":" + s.memory.sorties + ":" + i,
      kind: trophy ? "desecrated-trophy" : "stolen-prey", island: input.island, zone: zone.id,
      x: zone.x + Math.sin(angle) * reach, z: zone.z + Math.cos(angle) * reach, atHour: hour,
      text: trophy ? fill(rules.signs.texts.desecratedTrophy, {trophy: trophy.label}) : fill(rules.signs.texts.stolenPreyAged, {prey}), found: false};
    addSign(rules, s, sign, events);
    events.push({type: "sign", sign: {...sign}});
  }
}

// ------------------------------------------------------------------------------------------------------------------- api

/** Thar-Kesh as a rival before he appears. */
export function createIslesBadBloodRivalV1(seed: number): IslesBadBloodRivalStateV1 {
  return {version: 1, seed: seed | 0, status: "dormant", island: null, sortiesApart: 0, tier: 0, points: 0, gear: [], trophies: [], stolen: [], signs: [],
    memory: {sorties: 0, lastIsland: null, signsFound: 0, skirmishes: 0, weapon: {blade: 0, plasma: 0}, lastSeenHour: null, honorSeen: null, playerBadBlood: false},
    lastCheck: 0, cooldownUntil: 0,
    duel: {status: "locked", island: null, zone: null, summonedHour: null, availableAtHour: 0, history: []},
    encounter: null};
}

/** Chance that a check opens a skirmish: base × honour bracket × alert × island × (Bad Blood hunter), at most 1. */
export function islesBadBloodEncounterChanceV1(rules: IslesBadBloodRivalRulesV1, at: {honor: number; alert: number; island: string; badBlood: boolean}): number {
  const e = rules.encounters;
  let honor = 0;
  for (const bracket of e.honor) if (finite(at.honor) >= bracket.min) honor = bracket.factor;
  const alert = e.alert[Math.max(0, Math.min(e.alert.length - 1, Math.floor(finite(at.alert))))] ?? 1;
  return Math.max(0, Math.min(1, e.base * honor * alert * (e.islands[at.island] ?? 1) * (at.badBlood ? e.badBloodFactor : 1)));
}

/** A sortie of the hunter: Thar-Kesh appears (once the suite's Thar-Kesh has), then follows the hunter one sortie behind and
 * catches him up after `catchUpAfterSorties` sorties apart; on the hunter's island he leaves his signs. */
export function beginIslesBadBloodSortieV1(state: IslesBadBloodRivalStateV1, rules: IslesBadBloodRivalRulesV1, input: IslesBadBloodSortieInputV1):
  {state: IslesBadBloodRivalStateV1; events: IslesBadBloodRivalEventV1[]} {
  const events: IslesBadBloodRivalEventV1[] = [];
  if (state.status === "dead" || !input.island || (state.status === "dormant" && !input.unlocked)) return {state, events};
  const s = clone(state), hour = finite(input.worldHours);
  const previous = s.memory.lastIsland;
  s.memory.sorties += 1; s.memory.lastIsland = input.island;
  if (s.status === "dormant") {
    s.status = "active";
    s.island = input.tharIsland || input.island;
    s.lastCheck = Math.floor(hour / rules.encounters.checkEveryHours);
  }
  if (s.island === input.island) {
    s.sortiesApart = 0;
    events.push({type: "rivalNear", island: input.island, text: rules.stalk.texts.here});
    laySigns(rules, s, input, events);
  } else {
    s.sortiesApart += 1;
    if (s.sortiesApart >= rules.stalk.catchUpAfterSorties) {
      s.island = input.island; s.sortiesApart = 0;
      events.push({type: "rivalArrives", island: input.island, text: rules.stalk.texts.arrives});
      laySigns(rules, s, input, events);
    } else if (previous && previous !== s.island) s.island = previous;
  }
  return {state: s, events};
}

/** One step of the rival out of a fight: signs found, Thar-Kesh fallen on his trail, the duel summoned or opened, and every
 * `checkEveryHours` a seeded check (a prey stolen, a skirmish). While a fight is under way only the signs move. */
export function stepIslesBadBloodRivalV1(state: IslesBadBloodRivalStateV1, rules: IslesBadBloodRivalRulesV1, input: IslesBadBloodStepInputV1):
  {state: IslesBadBloodRivalStateV1; events: IslesBadBloodRivalEventV1[]} {
  const events: IslesBadBloodRivalEventV1[] = [];
  if (state.status !== "active") return {state, events};
  const s = clone(state), hour = finite(input.worldHours);
  let changed = false;

  if (input.tharStatus === "defeated") {
    s.status = "dead"; s.encounter = null; s.duel.status = "done";
    s.duel.history.push({result: "fallen-on-trail", atHour: hour, island: s.island, zone: null, tier: s.tier});
    events.push({type: "fallenOnTrail", text: rules.duel.texts.fallenOnTrail});
    return {state: s, events};
  }

  for (const sign of s.signs) {
    if (sign.found || sign.island !== input.island || Math.hypot(sign.x - input.player.x, sign.z - input.player.z) > rules.signs.findMeters) continue;
    sign.found = true; s.memory.signsFound += 1; changed = true;
    events.push({type: "signFound", sign: sign.id, text: sign.text});
  }
  if (s.encounter) return {state: changed ? s : state, events};

  // The duel: summoned past the thresholds, at the wild place he chose on his island.
  const d = rules.duel;
  if (s.duel.status === "locked" && s.island && s.memory.signsFound >= d.signsFound && s.memory.skirmishes >= d.skirmishes && finite(input.contractsDone) >= d.contractsDone) {
    const own = usableZones(rules, input.zones, s.island);
    const site = own.find(zone => zone.id === d.sites[s.island as string]) ?? own[0];
    if (site) {
      s.duel = {...s.duel, status: "summoned", island: s.island, zone: site.id, summonedHour: hour, availableAtHour: hour};
      changed = true;
      events.push({type: "duelSummoned", island: s.island, zone: site.id, x: site.x, z: site.z,
        text: fill(d.texts.summoned, {place: d.siteLabels[site.id] ?? site.id})});
    }
  }
  if (s.duel.status === "summoned" && !input.busy && input.island === s.duel.island && hour >= s.duel.availableAtHour) {
    const site = input.zones.find(zone => zone.id === s.duel.zone);
    if (site && Math.hypot(site.x - input.player.x, site.z - input.player.z) <= d.approachMeters) {
      s.island = s.duel.island;
      s.encounter = {kind: "duel", startedHour: hour, hits: {blade: 0, plasma: 0}};
      s.memory.lastSeenHour = hour; s.memory.honorSeen = finite(input.honor); s.memory.playerBadBlood = input.badBlood;
      events.push({type: "duelStart", x: site.x, z: site.z, text: d.texts.start});
      return {state: s, events};
    }
  }

  const e = rules.encounters, index = Math.floor(hour / e.checkEveryHours);
  if (index > s.lastCheck) {
    s.lastCheck = index; changed = true;
    if (input.island && input.island === s.island) {
      // A prey of the hunter, out of his sight: taken, the hunter's mark scratched off.
      const eligible = input.kills.filter(kill => !kill.human && !kill.child && !s.stolen.includes(kill.id)
        && Number.isFinite(kill.x) && Number.isFinite(kill.z) && Math.hypot(kill.x - input.player.x, kill.z - input.player.z) >= rules.signs.stealMinMeters);
      if (eligible.length && islesBadBloodRollV1(s.seed, index, 2) < rules.signs.stealChance) {
        const kill = eligible[eligible.length - 1];
        s.stolen = [...s.stolen, kill.id].slice(-rules.signs.maxStolenRemembered);
        s.trophies.push({label: kill.label.slice(0, 80), atHour: hour});
        s.points += rules.progression.pointsPerTrophy;
        const zone = input.zones.filter(item => item.island === input.island)
          .reduce<IslesSuiteZoneV1 | null>((best, item) => !best || Math.hypot(item.x - kill.x, item.z - kill.z) < Math.hypot(best.x - kill.x, best.z - kill.z) ? item : best, null);
        const sign: IslesBadBloodSignV1 = {id: rules.rival.id + ":vol:" + kill.id, kind: "stolen-prey", island: input.island, zone: zone?.id ?? input.zone ?? "",
          x: kill.x, z: kill.z, atHour: hour, text: fill(rules.signs.texts.stolenPrey, {prey: kill.label}), found: false};
        addSign(rules, s, sign, events);
        events.push({type: "preyStolen", kill: kill.id, sign: {...sign}});
        grow(rules, s, events);
      }
      // A skirmish: he tests the hunter, then breaks off.
      const avoided = !!input.zone && rules.code.avoidZones.includes(input.zone);
      if (!input.busy && !avoided && hour >= s.cooldownUntil
        && islesBadBloodRollV1(s.seed, index, 1) < islesBadBloodEncounterChanceV1(rules, {honor: input.honor, alert: input.alert, island: input.island, badBlood: input.badBlood})) {
        const angle = islesBadBloodRollV1(s.seed, index, 3) * Math.PI * 2;
        const meters = e.spawnMeters[0] + (e.spawnMeters[1] - e.spawnMeters[0]) * islesBadBloodRollV1(s.seed, index, 4);
        s.encounter = {kind: "skirmish", startedHour: hour, hits: {blade: 0, plasma: 0}};
        s.memory.lastSeenHour = hour; s.memory.honorSeen = finite(input.honor); s.memory.playerBadBlood = input.badBlood;
        const adapted = adaptedWeapon(rules, s);
        events.push({type: "skirmish", x: input.player.x + Math.sin(angle) * meters, z: input.player.z + Math.cos(angle) * meters,
          text: adapted === "plasma" ? e.texts.startAdaptedPlasma : adapted === "blade" ? e.texts.startAdaptedBlade : e.texts.start});
      }
    }
  }
  return {state: changed || events.length ? s : state, events};
}

/** The weapon he guards against (the one that reached him most, past `adaptMinHits`), or null. */
export function adaptedWeapon(rules: IslesBadBloodRivalRulesV1, state: IslesBadBloodRivalStateV1): IslesBossWeaponV1 | null {
  const {blade, plasma} = state.memory.weapon, total = blade + plasma;
  if (total < rules.memory.adaptMinHits) return null;
  return plasma / total >= rules.memory.adaptShare ? "plasma" : blade / total >= rules.memory.adaptShare ? "blade" : null;
}

/** How a fight ends, read from the boss state: the hunter down, gone past the leash, the rival fallen (duel), or the rival
 * breaking off (skirmish: after `seconds` or once wounded to `retreatHealth`). Null while it goes on. */
export function islesBadBloodEncounterEndV1(state: IslesBadBloodRivalStateV1, rules: IslesBadBloodRivalRulesV1, bossRules: IslesBossesRulesV1,
  fight: IslesBossStateV1, at: {distance: number; hunterDown: boolean}): "retreated" | "fled" | "hunterFell" | "defeated" | null {
  if (!state.encounter) return null;
  if (at.hunterDown) return "hunterFell";
  if (state.encounter.kind === "duel") {
    if (fight.status !== "fighting") return "defeated";
    return at.distance > rules.duel.leash ? "fled" : null;
  }
  if (at.distance > rules.encounters.leash) return "fled";
  const def = bossRules.bosses[rules.encounters.bossId];
  if (fight.seconds >= rules.encounters.seconds || fight.status !== "fighting" || (def && fight.health <= rules.encounters.retreatHealth * def.health + 1e-6)) return "retreated";
  return null;
}

/** Closes the fight under way. A skirmish he survives (or the hunter fled) teaches him the hunter's weapon and makes him grow;
 * a duel fled from is kept and the challenge holds; a duel lost kills him and keeps the outcome. The hunter's death leaves
 * nothing (GD4): only a cooldown. `hits`: blows that reached him in this fight, by weapon. */
export function endIslesBadBloodEncounterV1(state: IslesBadBloodRivalStateV1, rules: IslesBadBloodRivalRulesV1,
  end: {outcome: "retreated" | "fled" | "hunterFell" | "defeated"; worldHours: number; hits: Record<IslesBossWeaponV1, number>}):
  {state: IslesBadBloodRivalStateV1; events: IslesBadBloodRivalEventV1[]} {
  const events: IslesBadBloodRivalEventV1[] = [];
  if (!state.encounter) return {state, events};
  const s = clone(state), hour = finite(end.worldHours), kind = s.encounter!.kind;
  s.encounter = null;
  if (end.outcome === "hunterFell") { s.cooldownUntil = hour + rules.encounters.cooldownHours; return {state: s, events}; }
  if (kind === "duel" && end.outcome === "defeated") {
    s.status = "dead"; s.duel.status = "done";
    s.duel.history.push({result: "won", atHour: hour, island: s.duel.island, zone: s.duel.zone, tier: s.tier});
    events.push({type: "rivalDefeated", honor: duelHonor(rules, s), trophy: {...rules.duel.trophy}, text: rules.duel.texts.won});
    return {state: s, events};
  }
  for (const weapon of WEAPONS) s.memory.weapon[weapon] += whole(end.hits?.[weapon], 1e4);
  s.memory.lastSeenHour = hour;
  s.points += rules.progression.pointsPerSurvival;
  s.cooldownUntil = hour + rules.encounters.cooldownHours;
  if (kind === "duel") {
    s.duel.history.push({result: "fled", atHour: hour, island: s.duel.island, zone: s.duel.zone, tier: s.tier});
    s.duel.availableAtHour = hour + rules.duel.cooldownHours;
    events.push({type: "duelFled", text: rules.duel.texts.fled});
  } else {
    s.memory.skirmishes += 1;
    events.push({type: "retreat", text: end.outcome === "fled" ? rules.encounters.texts.fled : rules.encounters.texts.retreat});
  }
  grow(rules, s, events);
  return {state: s, events};
}

const duelHonor = (rules: IslesBadBloodRivalRulesV1, state: IslesBadBloodRivalStateV1) => rules.duel.honor + state.tier * rules.progression.honorPerTier;

/** The bosses with the skirmish and the duel of Thar-Kesh among them, from his phases in the suite (`tharRules`), grown by his
 * tier (health, damage, gear) and guarded against the weapon he learned. The skirmish phase holds his health (he cannot
 * fall there); the duel keeps only the phases and gear without the shoulder cannon. */
export function islesBadBloodRivalBossRulesV1(bosses: IslesBossesRulesV1, rules: IslesBadBloodRivalRulesV1, tharRules: IslesSuiteTharRulesV1,
  state: IslesBadBloodRivalStateV1): IslesBossesRulesV1 {
  const p = rules.progression, damage = tharRules.damage + state.tier * p.damagePerTier;
  const health = Math.round(tharRules.health * (1 + state.tier * p.healthPerTier));
  const adapted = adaptedWeapon(rules, state);
  const taken = (base: Record<IslesBossWeaponV1, number>): Record<IslesBossWeaponV1, number> =>
    adapted ? {...base, [adapted]: base[adapted] * rules.memory.adaptFactor} : {...base};
  const gear = (duel: boolean): IslesBossAttackV1[] => state.gear.map(id => p.gear[id]).filter(item => item && (!duel || item.duel))
    .map(item => ({...item.attack, damage}));
  const asPhase = (phase: IslesSuiteTharRulesV1["phases"][number], extra: Partial<IslesBossPhaseV1>, attacks: IslesBossAttackV1[]): IslesBossPhaseV1 => ({
    id: phase.id, label: phase.label, ...(phase.text ? {text: phase.text} : {}), until: {...phase.until}, sight: {...phase.sight}, speed: phase.speed,
    keepRange: phase.keepRange, damageTaken: taken(phase.damageTaken), attacks, ...extra});
  const base = tharRules.phases.find(phase => phase.id === rules.encounters.phase) ?? tharRules.phases[0];
  const skirmish: IslesBossDefV1 = {id: rules.encounters.bossId, label: rules.rival.name, mission: "bad-blood", health, leash: rules.encounters.leash, parts: [],
    phases: base ? [asPhase(base, {until: {}, text: undefined, holdHealth: Math.max(0.01, rules.encounters.retreatHealth - rules.encounters.holdMargin)},
      [...base.attacks.map(attack => ({...attack, damage})), ...gear(false)])] : []};
  const chosen = tharRules.phases.filter(phase => rules.duel.phases.includes(phase.id));
  const duel: IslesBossDefV1 = {id: rules.duel.bossId, label: rules.rival.name, mission: "bad-blood", health, leash: rules.duel.leash, parts: [],
    phases: chosen.map((phase, index) => asPhase(phase, {}, [
      ...phase.attacks.filter(attack => !/plasma|canon/.test(attack.id)).map(attack => ({...attack, damage})),
      ...(index === chosen.length - 1 ? gear(true) : [])])),
    defeat: {honor: duelHonor(rules, state), trophy: {...rules.duel.trophy}, text: rules.duel.texts.won}};
  return {...bosses, bosses: {...bosses.bosses, [skirmish.id]: skirmish, [duel.id]: duel}};
}

/** What the map and the codex may show: his tier and gear, the signs (found or not), the duel's place once summoned. */
export function islesBadBloodRivalViewV1(state: IslesBadBloodRivalStateV1, rules: IslesBadBloodRivalRulesV1): {
  status: IslesBadBloodRivalStateV1["status"]; name: string; tier: number; gear: string[]; trophies: number; signsFound: number; skirmishes: number;
  signs: {id: string; island: string; x: number; z: number; found: boolean; kind: IslesBadBloodSignKindV1}[];
  duel: {status: IslesBadBloodDuelV1["status"]; island: string | null; zone: string | null; label: string | null; last: IslesBadBloodDuelResultV1 | null}} {
  return {status: state.status, name: rules.rival.name, tier: state.tier, gear: state.gear.map(id => rules.progression.gear[id]?.label ?? id),
    trophies: state.trophies.length, signsFound: state.memory.signsFound, skirmishes: state.memory.skirmishes,
    signs: state.signs.map(sign => ({id: sign.id, island: sign.island, x: sign.x, z: sign.z, found: sign.found, kind: sign.kind})),
    duel: {status: state.duel.status, island: state.duel.island, zone: state.duel.zone, label: state.duel.zone ? rules.duel.siteLabels[state.duel.zone] ?? state.duel.zone : null,
      last: state.duel.history.at(-1)?.result ?? null}};
}

// -------------------------------------------------------------------------------------------------------------------- save

/** The rival to save (the fight under way is not kept: a fight interrupted by a save never happened). */
export function islesBadBloodRivalSaveV1(state: IslesBadBloodRivalStateV1): IslesBadBloodRivalSaveV1 {
  const {encounter: _encounter, ...rest} = clone(state);
  void _encounter;
  return rest;
}

/** Reads any stored value (missing, older, damaged) into a valid rival; never throws. A broken save gives a dormant rival. */
export function normalizeIslesBadBloodRivalV1(raw: unknown, rules: IslesBadBloodRivalRulesV1, seed: number): IslesBadBloodRivalStateV1 {
  const fresh = createIslesBadBloodRivalV1(seed);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fresh;
  const v = raw as Record<string, unknown>;
  const status = v.status === "active" || v.status === "dead" ? v.status : null;
  if (!status) return fresh;
  const text = (item: unknown, limit = 80) => typeof item === "string" ? item.slice(0, limit) : null;
  const island = text(v.island, 40);
  if (status === "active" && !island) return fresh;
  const m = (v.memory && typeof v.memory === "object" ? v.memory : {}) as Record<string, unknown>;
  const w = (m.weapon && typeof m.weapon === "object" ? m.weapon : {}) as Record<string, unknown>;
  const signs: IslesBadBloodSignV1[] = Array.isArray(v.signs) ? v.signs.flatMap(item => {
    const sign = item as Record<string, unknown>;
    if (!sign || typeof sign !== "object" || typeof sign.id !== "string" || (sign.kind !== "stolen-prey" && sign.kind !== "desecrated-trophy")
      || typeof sign.island !== "string" || !Number.isFinite(sign.x) || !Number.isFinite(sign.z)) return [];
    return [{id: sign.id.slice(0, 120), kind: sign.kind as IslesBadBloodSignKindV1, island: sign.island.slice(0, 40), zone: text(sign.zone, 20) ?? "", x: sign.x as number, z: sign.z as number,
      atHour: finite(sign.atHour), text: text(sign.text, 400) ?? "", found: sign.found === true}];
  }).slice(-rules.signs.max * 4) : [];
  const d = (v.duel && typeof v.duel === "object" ? v.duel : {}) as Record<string, unknown>;
  const results: readonly IslesBadBloodDuelResultV1[] = ["won", "fled", "fallen-on-trail"];
  const history = Array.isArray(d.history) ? d.history.flatMap(item => {
    const entry = item as Record<string, unknown>;
    return entry && typeof entry === "object" && results.includes(entry.result as IslesBadBloodDuelResultV1)
      ? [{result: entry.result as IslesBadBloodDuelResultV1, atHour: finite(entry.atHour), island: text(entry.island, 40), zone: text(entry.zone, 20), tier: whole(entry.tier, 99)}] : [];
  }).slice(-20) : [];
  const duelStatus = d.status === "summoned" || d.status === "done" ? d.status : "locked";
  const maxTier = Math.max(0, rules.progression.tiers.length - 1);
  return {version: 1, seed: finite(v.seed, seed) | 0, status, island, sortiesApart: whole(v.sortiesApart, 999),
    tier: Math.min(maxTier, whole(v.tier, 99)), points: whole(v.points),
    gear: Array.isArray(v.gear) ? [...new Set(v.gear.filter((id): id is string => typeof id === "string" && !!rules.progression.gear[id]))] : [],
    trophies: Array.isArray(v.trophies) ? v.trophies.flatMap(item => {
      const t = item as Record<string, unknown>;
      return t && typeof t === "object" && typeof t.label === "string" ? [{label: t.label.slice(0, 80), atHour: finite(t.atHour)}] : [];
    }).slice(-100) : [],
    stolen: Array.isArray(v.stolen) ? v.stolen.filter((id): id is string => typeof id === "string" && id.length <= 120).slice(-rules.signs.maxStolenRemembered) : [],
    signs,
    memory: {sorties: whole(m.sorties), lastIsland: text(m.lastIsland, 40), signsFound: whole(m.signsFound), skirmishes: whole(m.skirmishes),
      weapon: {blade: whole(w.blade), plasma: whole(w.plasma)},
      lastSeenHour: typeof m.lastSeenHour === "number" && Number.isFinite(m.lastSeenHour) ? m.lastSeenHour : null,
      honorSeen: typeof m.honorSeen === "number" && Number.isFinite(m.honorSeen) ? m.honorSeen : null, playerBadBlood: m.playerBadBlood === true},
    lastCheck: Math.floor(finite(v.lastCheck)), cooldownUntil: finite(v.cooldownUntil),
    duel: {status: status === "dead" ? "done" : duelStatus, island: text(d.island, 40), zone: text(d.zone, 20),
      summonedHour: typeof d.summonedHour === "number" && Number.isFinite(d.summonedHour) ? d.summonedHour : null, availableAtHour: finite(d.availableAtHour), history},
    encounter: null};
}
