/**
 * The Isles V1 · the free hunt of the whole archipelago (MODE_THE_ISLES_20261121.md, section 11; data:
 * app/game/data/islesArchipelagoHuntV1.json). It brings to the 48 × 49 km world what the free hunt of the map of Verdant
 * (islesFreeHuntV1.ts, ISLES_VERDANT_CHASSE_LIBRE_20261128.md) had alone:
 * - the contracts of the day, read at the altar of Verdant or at a lair, drawn for the island they are read on;
 * - the bounties: named armed people (ISLES_FICHES_MISSIONS_20261122.md, section 4.1), claimed once;
 * - the honour of a kill with the blade and unseen, for the animals as for the armed people.
 * The number of contracts a day, the clock and the honour factors are those of islesFreeHuntV1.json: nothing is tuned twice.
 *
 * Pure and deterministic: no engine, no clock of the machine, no Math.random. The people and the fauna modules keep
 * placing, moving and wounding; this module only says what is asked, what is met and what it pays. The board is plain data,
 * kept as it is in the `islesV1` profile (islesSaveV1.ts, `archipelagoHunt`).
 */
import {islesFaunaProfileV1, type IslesFaunaSpeciesV1} from "./islesFaunaV1";
import type {FreeHuntRulesV1} from "./islesFreeHuntV1";
import type {IslesPeopleTypeV1} from "./islesPeopleV1";
import type {IslesArchipelagoHuntSaveV1} from "./islesSaveV1";

/** How a contract wants its prey taken. */
/** `masked` and `eyeLevel` are the trials of the mask: the kill is taken while a vision of the biomask is on, or seen
 * through the eyes of the hunter (first-person view). */
export type IslesHuntConditionV1 = "blade" | "night" | "dawnDusk" | "unseen" | "any" | "masked" | "eyeLevel";

/** A contract of the islands other than Verdant: which prey of the island (`pick`), how, and for how much. `{label}` in the
 * text is replaced by the name of the prey. */
export interface IslesHuntTemplateV1 { id: string; pick: "apex" | "game" | "armed"; condition: IslesHuntConditionV1; reward: number; count?: number; text: string;
  /** Only drawn on these islands (Story ISLES-LOT-S); every island when absent. */
  islands?: string[];
  /** This prey only, when it is among the worthy prey of the island (animals: `apex` or `game`; people: `armed`). */
  target?: string }

/** A bounty: a named armed person of an island, stronger than its base type, with an escort of that type. */
export interface IslesHuntBountyRuleV1 {
  id: string; name: string; island: string;
  /** People type it is made from (weapon, range, speed, honour of the kill, model). */
  type: string;
  /** Zones it holds in turn, one per slot of `stayHours`. */
  zones: string[];
  health: number; damage: number; escorts: number;
  /** Honour of the claim, once. */
  reward: number;
  /** What it says on the radio when the hunter is near; none when absent. */
  radio?: string[];
  /** Not one of the island's own armed factions (a Bad Blood the clan has hunted): no daily contract designates its type. */
  outsider?: boolean;
}

/** Shape of islesArchipelagoHuntV1.json. */
export interface IslesHuntRulesV1 {
  board: {altarZone: string; altarRadiusMeters: number};
  contracts: {verdantIsland: string; minHonor: number;
    /** Species never named by a contract, whatever their honour. */
    excludedSpecies?: string[]; templates: IslesHuntTemplateV1[];
    /** Trials of the mask, read after the usual contracts outside Verdant: at most `trialsPerDay` a day. */
    trials?: IslesHuntTemplateV1[]; trialsPerDay?: number};
  bounties: {spawnMeters: number; stayHours: number;
    /** Metres from the centre of its zone a bounty stands at (the ship lands at the centre). */
    placeMeters: number; escortMeters: number; radioMeters: number; radioSeconds: number; list: IslesHuntBountyRuleV1[]};
}

/** What the hunt reads of the other data: the free hunt of Verdant (contracts of the altar, number a day, honour factors,
 * clock) and the living world (species, fauna and armed factions by island). */
export interface IslesHuntSourcesV1 {
  free: Pick<FreeHuntRulesV1, "contracts" | "honor" | "clock">;
  species: Record<string, IslesFaunaSpeciesV1>;
  fauna: Record<string, string[]>;
  types: Record<string, IslesPeopleTypeV1>;
  factions: Record<string, string[]>;
}

/** One contract of a day on an island. `id` is `<island>:<template>` (Verdant) or `<island>:<template>:<target>`. */
export interface IslesHuntContractV1 {
  id: string; island: string;
  /** Species or people type to bring down. */
  target: string; kind: "animal" | "person";
  condition: IslesHuntConditionV1; count: number; reward: number; text: string;
}

/** The board: the same plain data as the profile keeps. */
export type IslesHuntBoardV1 = IslesArchipelagoHuntSaveV1;

/** A kill as the mode reports it. `seen`: somebody alive, other than the victim, sees the hunter. */
export interface IslesHuntKillV1 {
  target: string; weapon: "blade" | "plasma"; night: boolean; dawnDusk: boolean; seen: boolean;
  /** A vision of the biomask was on when the prey fell. */
  masked?: boolean;
  /** The hunter was looking through its own eyes (first-person view). */
  eyeLevel?: boolean;
}

export type IslesHuntEventV1 =
  | {type: "progress"; contract: IslesHuntContractV1; progress: number}
  | {type: "done"; contract: IslesHuntContractV1; progress: number};

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Gathers what the hunt reads from islesFreeHuntV1.json and islesLivingWorldV1.json (pass both as they are). */
export function islesHuntSourcesV1(free: IslesHuntSourcesV1["free"], living: {species: Record<string, IslesFaunaSpeciesV1>; islands: Record<string, {fauna?: string[]}>;
  people: {types: Record<string, IslesPeopleTypeV1>; islands: Record<string, {factions?: string[]}>}}): IslesHuntSourcesV1 {
  const fauna: Record<string, string[]> = {}, factions: Record<string, string[]> = {};
  for (const [island, entry] of Object.entries(living.islands)) fauna[island] = entry.fauna ?? [];
  for (const [island, entry] of Object.entries(living.people.islands)) factions[island] = entry.factions ?? [];
  return {free, species: living.species, fauna, types: living.people.types, factions};
}

/** Game day, hour of the day, night, and dawn or dusk, from the hours elapsed (the clock of the free hunt). */
export function islesHuntClockV1(clock: IslesHuntSourcesV1["free"]["clock"], hours: number): {day: number; hour: number; night: boolean; dawnDusk: boolean} {
  const day = Math.floor(hours / 24), hour = hours - day * 24;
  return {day, hour, night: hour >= clock.nightFrom || hour < clock.nightTo,
    dawnDusk: (hour >= clock.dawn[0] && hour < clock.dawn[1]) || (hour >= clock.dusk[0] && hour < clock.dusk[1])};
}

/** Honour of a kill worth `base`: × `bladeFactor` with the blade, × `unseenFactor` when nobody sees it, rounded to the
 * nearest whole (a half goes up), as on Verdant and as the people module does for an armed adversary. */
export function islesHuntHonorV1(base: number, how: {blade: boolean; unseen: boolean}, factors: {bladeFactor: number; unseenFactor: number}): number {
  if (!(base > 0)) return 0;
  return Math.round(base * (how.blade ? factors.bladeFactor : 1) * (how.unseen ? factors.unseenFactor : 1) + 1e-9);
}

/** Worthy prey of an island for the contracts: the honoured animals that leave deep water, the most honoured first as
 * `apex`, and the armed factions (never a keeper of a weapon, never a dog). */
function islandPrey(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, island: string): {apex: string[]; game: string[]; armed: string[]} {
  const animals = (src.fauna[island] ?? []).filter(id => {
    const species = src.species[id];
    return !!species && species.honor >= rules.contracts.minHonor && !islesFaunaProfileV1(id, species).waterOnly && !(rules.contracts.excludedSpecies ?? []).includes(id);
  });
  let apex: string | null = null;
  for (const id of animals) if (apex === null || src.species[id].honor > src.species[apex].honor) apex = id;
  const armed = (src.factions[island] ?? []).filter(id => {
    const type = src.types[id];
    return !!type && type.armed && (type.honor ?? 0) > 0 && !type.provoked && !type.dog;
  });
  return {apex: apex === null ? [] : [apex], game: animals.filter(id => id !== apex), armed};
}

/** The contracts of a game day on an island, drawn from the seed: on Verdant those of its altar, elsewhere the same
 * conditions and rewards for prey of the island. At most `free.contracts.perDay`; none on an island without worthy prey. */
export function islesHuntContractsV1(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, island: string, seed: number, day: number): IslesHuntContractV1[] {
  if (!island) return [];
  const all: IslesHuntContractV1[] = [];
  if (island === rules.contracts.verdantIsland) {
    for (const t of src.free.contracts.templates) {
      const kind = src.species[t.target] ? "animal" as const : src.types[t.target] ? "person" as const : null;
      if (kind) all.push({id: island + ":" + t.id, island, target: t.target, kind, condition: t.condition, count: t.count ?? 1, reward: t.reward, text: t.text});
    }
  } else {
    const prey = islandPrey(rules, src, island);
    for (const t of rules.contracts.templates) {
      if (t.islands && !t.islands.includes(island)) continue;
      const pool = t.target === undefined ? prey[t.pick]
        : (t.pick === "armed" ? prey.armed : [...prey.apex, ...prey.game]).filter(id => id === t.target);
      if (!pool.length) continue;
      const target = pool[hashString(seed + ":" + day + ":" + island + ":" + t.id) % pool.length];
      const label = t.pick === "armed" ? src.types[target].label : src.species[target].label;
      all.push({id: island + ":" + t.id + ":" + target, island, target, kind: t.pick === "armed" ? "person" : "animal", condition: t.condition,
        count: t.count ?? 1, reward: t.reward, text: t.text.split("{label}").join(label)});
    }
  }
  const order = (list: IslesHuntContractV1[]) => list.map(contract => ({contract, key: hashString(seed + ":" + day + ":" + contract.id)}))
    .sort((a, b) => a.key - b.key || (a.contract.id < b.contract.id ? -1 : 1)).map(item => item.contract);
  const usual = order(all).slice(0, src.free.contracts.perDay);
  // Trials of the mask: read after the usual contracts, outside Verdant, whose altar keeps its own list.
  const trials: IslesHuntContractV1[] = [];
  if (island !== rules.contracts.verdantIsland && usual.length) {
    const prey = islandPrey(rules, src, island);
    for (const t of rules.contracts.trials ?? []) {
      const pool = prey[t.pick];
      if (!pool.length) continue;
      const target = pool[hashString(seed + ":" + day + ":" + island + ":" + t.id) % pool.length];
      trials.push({id: island + ":" + t.id + ":" + target, island, target, kind: t.pick === "armed" ? "person" : "animal", condition: t.condition,
        count: t.count ?? 1, reward: t.reward, text: t.text.split("{label}").join(t.pick === "armed" ? src.types[target].label : src.species[target].label)});
    }
  }
  return [...usual, ...order(trials).slice(0, Math.max(0, rules.contracts.trialsPerDay ?? 0))];
}

const emptyBoard = (seed: number, day: number): IslesHuntBoardV1 => ({seed, day, island: "", accepted: [], done: [], progress: {}});

/** The board of a session: the one kept in the profile when it is of the same world (seed) and game day, an empty one
 * otherwise. Always a copy. */
export function createIslesHuntBoardV1(seed: number, day: number, saved?: IslesArchipelagoHuntSaveV1 | null): IslesHuntBoardV1 {
  if (!saved || saved.seed !== seed || saved.day !== day) return emptyBoard(seed, day);
  return {seed, day, island: saved.island, accepted: [...saved.accepted], done: [...saved.done], progress: {...saved.progress}};
}

/** A new game day clears the board (the contracts must be read again); the same day returns the board itself. */
export function islesHuntNewDayV1(board: IslesHuntBoardV1, day: number): IslesHuntBoardV1 {
  return board.day === day ? board : emptyBoard(board.seed, day);
}

/** The contracts of the island the board was read on (none before a reading). */
export function islesHuntBoardContractsV1(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, board: IslesHuntBoardV1): IslesHuntContractV1[] {
  return islesHuntContractsV1(rules, src, board.island, board.seed, board.day);
}

/** Where the board is read from a point: the altar of Verdant, a lair, or nowhere. */
export function islesHuntBoardPlaceV1(rules: IslesHuntRulesV1, at: {x: number; z: number}, altar: {x: number; z: number} | null, lairs: {x: number; z: number}[],
  lairRadius: number): "altar" | "lair" | null {
  if (altar && Math.hypot(altar.x - at.x, altar.z - at.z) <= rules.board.altarRadiusMeters) return "altar";
  return lairs.some(lair => Math.hypot(lair.x - at.x, lair.z - at.z) <= lairRadius) ? "lair" : null;
}

/** Reads the contracts of the day on an island: they are accepted, and replace those of another island (what was done
 * stays done for the day). `changed` is false when the same contracts were already read. */
export function islesHuntReadV1(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, board: IslesHuntBoardV1, island: string):
  {board: IslesHuntBoardV1; contracts: IslesHuntContractV1[]; changed: boolean} {
  const contracts = islesHuntContractsV1(rules, src, island, board.seed, board.day), accepted = contracts.map(contract => contract.id);
  if (board.island === island && accepted.length === board.accepted.length && accepted.every((id, i) => id === board.accepted[i])) return {board, contracts, changed: false};
  return {board: {...board, island, accepted}, contracts, changed: true};
}

/** Whether a kill is taken the way a contract wants. */
export function islesHuntConditionMetV1(contract: Pick<IslesHuntContractV1, "condition">, kill: IslesHuntKillV1): boolean {
  switch (contract.condition) {
    case "any": return true;
    case "blade": return kill.weapon === "blade";
    case "night": return kill.night;
    case "dawnDusk": return kill.dawnDusk;
    case "unseen": return !kill.seen;
    case "masked": return kill.masked === true;
    case "eyeLevel": return kill.eyeLevel === true;
  }
}

/** A worthy kill told to the board: the accepted contracts that ask for this prey this way advance, and pay once when
 * their count is reached. Returns the board itself when nothing advances. */
export function islesHuntKillV1(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, board: IslesHuntBoardV1, kill: IslesHuntKillV1):
  {board: IslesHuntBoardV1; events: IslesHuntEventV1[]; honor: number} {
  const events: IslesHuntEventV1[] = [];
  let next = board, honor = 0;
  for (const contract of islesHuntBoardContractsV1(rules, src, board)) {
    if (!next.accepted.includes(contract.id) || next.done.includes(contract.id) || contract.target !== kill.target || !islesHuntConditionMetV1(contract, kill)) continue;
    const progress = (next.progress[contract.id] ?? 0) + 1;
    next = {...next, progress: {...next.progress, [contract.id]: progress}};
    if (progress >= contract.count) {
      next = {...next, done: [...next.done, contract.id]};
      honor += contract.reward;
      events.push({type: "done", contract, progress});
    } else events.push({type: "progress", contract, progress});
  }
  return {board: next, events, honor};
}

/** People type of a bounty (`prime-<id>`), added to the people rules by islesHuntPeopleRulesV1. */
export function islesHuntBountyTypeV1(bounty: Pick<IslesHuntBountyRuleV1, "id">): string {
  return "prime-" + bounty.id;
}

/** The people rules with one more type per bounty: its base type with the name as label and the strength of the bounty.
 * Pure: the rules given are not modified. */
export function islesHuntPeopleRulesV1<T extends {types: Record<string, IslesPeopleTypeV1>}>(people: T, rules: IslesHuntRulesV1): T {
  const types = {...people.types};
  for (const bounty of rules.bounties.list) {
    const base = people.types[bounty.type];
    if (base) types[islesHuntBountyTypeV1(bounty)] = {...base, label: bounty.name, health: bounty.health, damage: bounty.damage, model: base.model ?? bounty.type};
  }
  return {...people, types};
}

/** The prey a kill counts as for the contracts: the base type of a bounty, the type or species itself otherwise. */
export function islesHuntKillTargetV1(rules: IslesHuntRulesV1, type: string): string {
  return rules.bounties.list.find(bounty => islesHuntBountyTypeV1(bounty) === type)?.type ?? type;
}

/** The zone a bounty holds at an hour of the game: one of its zones per slot of `stayHours`, in an order that starts from
 * the seed. */
export function islesHuntBountyZoneV1(rules: IslesHuntRulesV1, bounty: IslesHuntBountyRuleV1, seed: number, hours: number): string {
  const slot = Math.floor(Math.max(0, hours) / rules.bounties.stayHours);
  return bounty.zones[(hashString(seed + ":" + bounty.id) + slot) % bounty.zones.length];
}

/** Where a bounty stands in the zone it holds: `placeMeters` from the centre, in a direction drawn from the seed (the ship of
 * the hunter lands at the centre). */
export function islesHuntBountyPointV1(rules: IslesHuntRulesV1, bounty: IslesHuntBountyRuleV1, seed: number, centre: {x: number; z: number}): {x: number; z: number} {
  const angle = hashString(seed + ":" + bounty.id + ":place") / 4294967296 * Math.PI * 2;
  return {x: centre.x + Math.cos(angle) * rules.bounties.placeMeters, z: centre.z + Math.sin(angle) * rules.bounties.placeMeters};
}

/** The people to place for a bounty around a point: the bounty itself (`prime:<id>`), then its escort of the base type
 * (`prime:<id>:e<n>`), `escortMeters` apart on both sides. */
export function islesHuntBountySpawnsV1(rules: IslesHuntRulesV1, bounty: IslesHuntBountyRuleV1, at: {x: number; z: number}): {id: string; type: string; x: number; z: number}[] {
  const list = [{id: "prime:" + bounty.id, type: islesHuntBountyTypeV1(bounty), x: at.x, z: at.z}];
  for (let i = 0; i < bounty.escorts; i++) {
    const side = i % 2 ? -1 : 1, rank = Math.floor(i / 2) + 1;
    list.push({id: "prime:" + bounty.id + ":e" + i, type: bounty.type, x: at.x + side * rank * rules.bounties.escortMeters, z: at.z + rules.bounties.escortMeters * 0.5});
  }
  return list;
}

/** The bounty a person is (by the id it was placed with), or null: an escort is not the bounty. */
export function islesHuntBountyOfPersonV1(rules: IslesHuntRulesV1, personId: string): IslesHuntBountyRuleV1 | null {
  return rules.bounties.list.find(bounty => "prime:" + bounty.id === personId) ?? null;
}

/** The bounties still to claim, on one island when given. */
export function islesHuntOpenBountiesV1(rules: IslesHuntRulesV1, claimed: string[], island?: string): IslesHuntBountyRuleV1[] {
  return rules.bounties.list.filter(bounty => !claimed.includes(bounty.id) && (island === undefined || bounty.island === island));
}

/** The kill of a person claims its bounty, once: the bounty, its reward and the new list of claims; null when the person
 * is no bounty or when it was already claimed. */
export function islesHuntClaimBountyV1(rules: IslesHuntRulesV1, claimed: string[], personId: string): {bounty: IslesHuntBountyRuleV1; reward: number; claimed: string[]} | null {
  const bounty = islesHuntBountyOfPersonV1(rules, personId);
  if (!bounty || claimed.includes(bounty.id)) return null;
  return {bounty, reward: bounty.reward, claimed: [...claimed, bounty.id]};
}

/** What a bounty says on the radio at a tick (one every `radioSeconds`), drawn from the seed; null when it has no radio. */
export function islesHuntBountyRadioV1(bounty: IslesHuntBountyRuleV1, seed: number, tick: number): string | null {
  if (!bounty.radio?.length) return null;
  return bounty.radio[hashString(seed + ":" + bounty.id + ":" + tick) % bounty.radio.length];
}

/** What the HUD shows of the hunt. */
export interface IslesHuntViewV1 {
  /** The contracts of the day were read; and on which island. */
  read: boolean; boardIsland: string;
  contracts: {text: string; reward: number; count: number; progress: number; done: boolean}[];
  /** The bounty still to claim on the island of the hunter: where it is now. */
  bounty: {id: string; name: string; reward: number; zone: string; zoneLabel: string} | null;
  bountiesTaken: number; bountiesTotal: number;
}

/** The hunt for the HUD: the contracts read and how far they are, the bounty of the island under the hunter, and the count
 * of bounties claimed. `zoneLabel` names a zone (its id when unknown). */
export function islesHuntViewV1(rules: IslesHuntRulesV1, src: IslesHuntSourcesV1, board: IslesHuntBoardV1,
  now: {island: string; claimed: string[]; hours: number; zoneLabel: (zoneId: string) => string | null}): IslesHuntViewV1 {
  const read = board.island !== "" && board.accepted.length > 0;
  const contracts = read ? islesHuntBoardContractsV1(rules, src, board).filter(contract => board.accepted.includes(contract.id)).map(contract => ({text: contract.text,
    reward: contract.reward, count: contract.count, progress: Math.min(contract.count, board.progress[contract.id] ?? 0), done: board.done.includes(contract.id)})) : [];
  const open = now.island ? islesHuntOpenBountiesV1(rules, now.claimed, now.island)[0] : undefined;
  const zone = open ? islesHuntBountyZoneV1(rules, open, board.seed, now.hours) : "";
  return {read, boardIsland: board.island, contracts,
    bounty: open ? {id: open.id, name: open.name, reward: open.reward, zone, zoneLabel: now.zoneLabel(zone) ?? zone} : null,
    bountiesTaken: rules.bounties.list.filter(bounty => now.claimed.includes(bounty.id)).length, bountiesTotal: rules.bounties.list.length};
}
