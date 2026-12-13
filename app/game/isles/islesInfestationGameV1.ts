/** The Isles V1 · mode « Infestation » · la partie entière (étape B, chantier 3).
 * Compose derrière UNE fonction de pas et UN état sérialisable : le cœur (Semeur, œufs, parasites, gestation, créatures),
 * la ruche (résine, castes, reines, nids, humains), les formes par ADN et les récompenses.
 *
 * Ce que ce module tranche entre les modules de l'étape A :
 * - une seule taille de parasite : celle du cœur (`parasite.sizeMeters`), imposée aux règles ADN ;
 * - une seule source d'honneur : le registre des faits de `islesInfestationRewardsV1` (l'honneur du cœur n'est pas lu) ;
 * - la part de résine de la ruche est celle que lit le cœur pour la défaite « île submergée » ;
 * - les œufs, reines, mues, hôtes collés et créatures comptées de la ruche empêchent la victoire ;
 * - un enfant n'est jamais un hôte : écarté à l'entrée, avant le cœur comme avant la ruche ;
 * - une table (`castes` de islesInfestationGameV1.json) relie les identifiants de caste des modules.
 *
 * Pur et déterministe : aucun rendu, aucune horloge, aucun `Math.random`. L'île est donnée par
 * `IslesInfestationGameIslandV1` ; `islesInfestationGameIslandV1` la construit sur la carte et la vie réelles. */
import gameJson from "../data/islesInfestationGameV1.json";
import {
  createInfestationV1, infestationDeliverHostV1, infestationGestationV1, infestationLivingCountV1, infestationSpawnCreatureV1, infestationSpawnEggV1,
  infestationStrikeV1, restoreInfestationV1, serializeInfestationV1, stepInfestationV1, ISLES_INFESTATION_RULES_V1,
  type InfestationEventV1, type InfestationHostKindV1, type InfestationHostV1, type InfestationHunterV1, type InfestationRulesV1, type InfestationSettingsV1,
  type InfestationStateV1, type InfestationStrikeTargetV1, type InfestationWorldV1,
} from "./islesInfestationCoreV1";
import {
  createIslesInfestationHiveV1, islesInfestationHiveBossDeadV1, islesInfestationHiveCensusV1, islesInfestationHiveDematerialiseV1,
  islesInfestationHiveFinishCocoonV1, islesInfestationHiveFreeCocoonV1, islesInfestationHiveHurtQueenV1, islesInfestationHiveLoadV1,
  islesInfestationHiveMaterialiseV1, islesInfestationHiveQueenV1, islesInfestationHiveSaveV1, islesInfestationHiveStepV1, ISLES_INFESTATION_HIVE_RULES_V1,
  type IslesInfestationExitV1, type IslesInfestationHiveEventV1, type IslesInfestationHiveRulesV1, type IslesInfestationHiveSaveV1,
  type IslesInfestationHiveStateV1, type IslesInfestationHostKindV1, type IslesInfestationHostSizeV1, type IslesInfestationHostV1, type IslesInfestationShelterV1,
} from "./islesInfestationHiveV1";
import {createIslesInfestationGridV1, type IslesInfestationGridV1, type IslesInfestationTerrainV1} from "./islesInfestationResinV1";
import {
  islesInfestationDnaBirthV1, islesInfestationDnaEligibilityV1, islesInfestationDnaFormV1, islesInfestationDnaHostV1, ISLES_INFESTATION_DNA_CONTEXT_V1,
  type IslesInfestationDnaContextV1,
} from "./islesInfestationDnaV1";
import {
  createInfestationLedgerV1, infestationHonorReportV1, normalizeInfestationLedgerV1, recordInfestationDeedV1, ISLES_INFESTATION_REWARD_RULES_V1,
  type InfestationDeedV1, type InfestationHonorReportV1, type InfestationLedgerV1, type InfestationRewardRulesV1,
} from "./islesInfestationRewardsV1";

/** Forme de islesInfestationGameV1.json. */
export interface IslesInfestationGameRulesV1 {
  grid: {maxCells: number};
  hive: {stepSeconds: number; hostRangeMeters: number; dematerialiseMeters: number; nestEggMeters: number; eggRingMeters: number; eggTries: number};
  terrain: {water: string[]; wall: string[]; street: string[]; obstacle: string[]};
  traffic: {siteSpreadMeters: number; stamps: Record<string, number>; beingRadiusMeters: number; perBeing: number};
  census: {wanderMeters: number; wanderSeconds: number; armedKind: string; argosWords: string[]; badBloodWords: string[]};
  exits: {port: string[]; aeroport: string[]};
  sizeClasses: Record<string, IslesInfestationHostSizeV1>;
  traits: {grandMeters: number; petitMeters: number; rapideSpeed: number; fortHealth: number};
  castes: {hive: Record<string, {reward: string; mesh: string}>; fromDna: Record<string, string>; stages: Record<string, {reward: string; mesh: string}>;
    parasite: {reward: string; mesh: string}; default: {reward: string; mesh: string}};
  hostKinds: Record<string, string>;
  texts: Record<string, string>;
}
/** Règles livrées avec le jeu. */
export const ISLES_INFESTATION_GAME_RULES_V1 = gameJson as unknown as IslesInfestationGameRulesV1;

/** Toutes les règles d'une partie : chaque module garde les siennes. */
export interface IslesInfestationGameContextV1 {
  game: IslesInfestationGameRulesV1; core: InfestationRulesV1; hive: IslesInfestationHiveRulesV1; dna: IslesInfestationDnaContextV1; rewards: InfestationRewardRulesV1;
}

/** Les règles livrées, la taille du parasite du cœur imposée aux règles ADN (une seule taille : 0,5 m, hôte refusé sous la moitié). */
export function islesInfestationGameContextV1(over: Partial<IslesInfestationGameContextV1> = {}): IslesInfestationGameContextV1 {
  const core = over.core ?? ISLES_INFESTATION_RULES_V1, dna = over.dna ?? ISLES_INFESTATION_DNA_CONTEXT_V1;
  const parasite = {...dna.rules.parasite, lengthMeters: core.parasite.sizeMeters, smallerFactor: 1 / core.parasite.minHostSizeRatio};
  return {game: over.game ?? ISLES_INFESTATION_GAME_RULES_V1, core, hive: over.hive ?? ISLES_INFESTATION_HIVE_RULES_V1,
    dna: {...dna, rules: {...dna.rules, parasite}}, rewards: over.rewards ?? ISLES_INFESTATION_REWARD_RULES_V1};
}

/** Un être vivant de l'île. `species` : espèce animale ou type de personne ; `person` : vrai pour un humain. */
export interface IslesInfestationGameBeingV1 {
  id: string; species: string; person: boolean; yautja?: boolean; kind: IslesInfestationHostKindV1; x: number; z: number;
  /** Jamais ciblé, jamais pris. */
  child?: boolean; altitude?: number;
}

/** L'île jouée, vue par la partie. Doit être déterministe ; `time` est le temps de la partie (les êtres hors champ bougent avec lui). */
export interface IslesInfestationGameIslandV1 {
  bounds: {minX: number; minZ: number; maxX: number; maxZ: number};
  /** Mur, obstacle plein, hors de l'île. */
  blocked(x: number, z: number): boolean;
  deepWater(x: number, z: number): boolean;
  /** Terrain de la résine en ce point (`blocked` : la mer, l'eau, hors de l'île). */
  terrain(x: number, z: number): IslesInfestationTerrainV1;
  traffic(x: number, z: number, time: number): number;
  beingsNear(x: number, z: number, radius: number, time: number): IslesInfestationGameBeingV1[];
  being(id: string, time: number): IslesInfestationGameBeingV1 | null;
  shelters: IslesInfestationShelterV1[];
  exits: IslesInfestationExitV1[];
}

/** Ce qu'on sait d'une créature : sa forme ADN (`null` : forme standard), sa caste de ruche, son rang. */
export interface IslesInfestationGameFormV1 { form: string | null; caste: string; boss: boolean; rarity: string }

/** État complet d'une partie. Tout est sérialisable sauf `grid`, reconstruit depuis l'île. */
export interface IslesInfestationGameV1 {
  version: 1;
  core: InfestationStateV1;
  hive: IslesInfestationHiveStateV1;
  grid: IslesInfestationGridV1;
  ledger: InfestationLedgerV1;
  /** Par identifiant de créature du cœur. */
  forms: Record<string, IslesInfestationGameFormV1>;
  /** Créature du cœur → individu de la ruche. */
  links: Record<string, string>;
  /** Êtres morts ou emportés : ils ne sont plus des hôtes. */
  gone: string[];
  /** Nature d'hôte par espèce rencontrée (pour les créatures qui reviennent de la ruche). */
  kinds: Record<string, InfestationHostKindV1>;
  /** Ruches dont le chasseur a tué la reine (la ruche détruite lui revient). */
  struck: string[];
  rng: number; hiveClock: number; coverage: number; alertLevel: number; civilShare: number;
  fires: {x: number; z: number; radius: number; intensity?: number}[];
}

/** Sauvegarde : l'état sans la grille. */
export type IslesInfestationGameSaveV1 = Omit<IslesInfestationGameV1, "grid" | "hive"> & {hive: IslesInfestationHiveSaveV1};

/** Un événement de la partie, pour le son, l'image, le journal et le réseau. `text` est en français. */
export interface IslesInfestationGameEventV1 {
  source: "coeur" | "ruche" | "jeu"; type: string; text: string; x?: number; z?: number;
  id?: string; hostId?: string; hunterId?: string; species?: string; damage?: number; count?: number; hive?: string; caste?: string; formId?: string;
  hostDies?: boolean; reason?: string;
}

/** Ce que le jeu donne à chaque pas. */
export interface IslesInfestationGameInputV1 {
  island: IslesInfestationGameIslandV1;
  hunters: (InfestationHunterV1 & {cloaked?: boolean})[];
  /** Feu allumé pendant ce pas (lance-braise). */
  fires?: {x: number; z: number; radius: number; intensity?: number}[];
  /** Créatures vues par des civils depuis le dernier pas. */
  sightings?: number;
}

const far = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
function draw(state: {rng: number}): number {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
const say = (rules: IslesInfestationGameRulesV1, key: string, values: Record<string, string | number> = {}) =>
  (rules.texts[key] ?? "").replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));

/** Identifiant ADN d'un hôte : `yautja`, `person:<type>` ou `animal:<espèce>`. */
export function islesInfestationGameDnaIdV1(species: string, kind: InfestationHostKindV1): string {
  return kind === "yautja" ? "yautja" : (kind === "humain" ? "person:" : "animal:") + species;
}

const hostMemo = new WeakMap<IslesInfestationDnaContextV1, Map<string, {eligible: boolean; child: boolean; size: number; traits: string[]; hiveSize: IslesInfestationHostSizeV1}>>();
/** Ce que l'ADN dit d'un hôte : admissible, enfant, taille (celle que lit le cœur), traits pour le choix d'une caste. */
function hostFacts(context: IslesInfestationGameContextV1, species: string, kind: InfestationHostKindV1) {
  let memo = hostMemo.get(context.dna);
  if (!memo) hostMemo.set(context.dna, memo = new Map());
  const id = islesInfestationGameDnaIdV1(species, kind);
  let facts = memo.get(id);
  if (!facts) {
    const verdict = islesInfestationDnaEligibilityV1(id, context.dna), host = islesInfestationDnaHostV1(id, context.dna), T = context.game.traits;
    const size = host?.length ?? 0, traits: string[] = [];
    if (kind === "humain") traits.push("humain");
    if (kind === "yautja") traits.push("yautja");
    if (host) {
      if (size >= T.grandMeters) traits.push("grand");
      if (size <= T.petitMeters) traits.push("petit");
      if (host.speed >= T.rapideSpeed) traits.push("rapide");
      if (host.health >= T.fortHealth) traits.push("fort");
      if (host.flies) traits.push("volant");
      if (host.waterOnly) traits.push("marin");
    }
    const sizeClass = infestationGestationV1(Math.max(size, 0.01), context.core).sizeClass;
    facts = {eligible: verdict.eligible, child: verdict.reason === "enfant", size, traits, hiveSize: context.game.sizeClasses[sizeClass] ?? "medium"};
    memo.set(id, facts);
  }
  return facts;
}
const coreKind = (being: IslesInfestationGameBeingV1): InfestationHostKindV1 => being.yautja ? "yautja" : being.person ? "humain" : "animal";

/** Vrai si cet être peut être pris : ni enfant, ni insecte, ni trop petit, ni déjà mort ou emporté. */
export function islesInfestationGameEligibleV1(game: Pick<IslesInfestationGameV1, "gone">, being: IslesInfestationGameBeingV1,
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): boolean {
  if (being.child || game.gone.includes(being.id)) return false;
  const facts = hostFacts(context, being.species, coreKind(being));
  return facts.eligible && !facts.child;
}

function toCoreHost(context: IslesInfestationGameContextV1, gone: Set<string>, being: IslesInfestationGameBeingV1): InfestationHostV1 {
  const kind = coreKind(being), facts = hostFacts(context, being.species, kind), child = Boolean(being.child) || facts.child;
  return {id: being.id, species: being.species, kind: facts.eligible || child ? kind : "insecte", sizeMeters: facts.size, child, alive: !gone.has(being.id),
    x: being.x, z: being.z, ...(being.altitude === undefined ? {} : {altitude: being.altitude})};
}

/** Grille de résine de l'île : la maille de la ruche, agrandie si l'île dépasse `grid.maxCells`. */
export function islesInfestationGameGridV1(island: IslesInfestationGameIslandV1, context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGridV1 {
  const b = island.bounds, area = Math.max(1, (b.maxX - b.minX) * (b.maxZ - b.minZ));
  const cellMeters = Math.max(context.hive.grid.cellMeters, Math.ceil(Math.sqrt(area / context.game.grid.maxCells)));
  return createIslesInfestationGridV1({originX: b.minX, originZ: b.minZ, cellMeters, width: Math.max(1, Math.ceil((b.maxX - b.minX) / cellMeters)),
    height: Math.max(1, Math.ceil((b.maxZ - b.minZ) / cellMeters))}, (x, z) => island.terrain(x, z));
}

/** Ce qui vit dans la ruche et hors du cœur : créatures comptées, œufs, reines, mues, hôtes collés, spécimens d'ARGOS. */
export function islesInfestationGameHiveLivingV1(game: IslesInfestationGameV1): number {
  const census = islesInfestationHiveCensusV1(game.hive, game.grid);
  return Math.max(0, census.creatures - census.individuals) + census.eggs + census.queens + census.moults + census.cocoons + census.specimens;
}

function coreWorld(game: IslesInfestationGameV1, input: IslesInfestationGameInputV1, context: IslesInfestationGameContextV1): InfestationWorldV1 {
  const island = input.island, gone = new Set(game.gone), time = () => game.core?.time ?? 0;
  const spots = [...island.shelters];
  return {
    bounds: () => island.bounds,
    blocked: (x, z) => island.blocked(x, z),
    deepWater: (x, z) => island.deepWater(x, z),
    hostTraffic: (x, z) => island.traffic(x, z, time()),
    hostsNear: (x, z, radius) => island.beingsNear(x, z, radius, time()).filter(being => !gone.has(being.id)).map(being => toCoreHost(context, gone, being)),
    host: id => { const being = island.being(id, time()); return being ? toCoreHost(context, gone, being) : null; },
    hunters: () => input.hunters.map(({id, x, z, alive}) => ({id, x, z, alive})),
    shelterNear: (x, z) => {
      let best: {x: number; z: number} | null = null, gap = Infinity;
      for (const hive of game.hive?.hives ?? []) if (hive.alive && far(x, z, hive.site.x, hive.site.z) < gap) { gap = far(x, z, hive.site.x, hive.site.z); best = hive.site; }
      if (!best) for (const spot of spots) if (far(x, z, spot.x, spot.z) < gap) { gap = far(x, z, spot.x, spot.z); best = spot; }
      return best ? {x: best.x, z: best.z} : null;
    },
    resinShare: () => game.coverage,
    otherLivingCount: () => game.hive ? islesInfestationGameHiveLivingV1(game) : 0,
  };
}

/** Crée une partie sur une île. @throws si l'île n'offre aucun sol ferme. */
export function createIslesInfestationGameV1(settings: Partial<InfestationSettingsV1>, seed: number, island: IslesInfestationGameIslandV1,
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameV1 {
  const grid = islesInfestationGameGridV1(island, context);
  const game = {version: 1, grid, hive: createIslesInfestationHiveV1(seed, grid), ledger: createInfestationLedgerV1(), forms: {}, links: {}, gone: [], kinds: {}, struck: [],
    rng: (seed ^ 0x51f15e) >>> 0, hiveClock: 0, coverage: 0, alertLevel: 1, civilShare: 1, fires: []} as unknown as IslesInfestationGameV1;
  game.core = createInfestationV1(settings, seed, coreWorld(game, {island, hunters: []}, context), context.core);
  return game;
}

const fromCore = (event: InfestationEventV1): IslesInfestationGameEventV1 => ({source: "coeur", type: event.type, text: event.text, x: event.x, z: event.z,
  ...(event.id === undefined ? {} : {id: event.id}), ...(event.hostId === undefined ? {} : {hostId: event.hostId}), ...(event.hunterId === undefined ? {} : {hunterId: event.hunterId}),
  ...(event.species === undefined ? {} : {species: event.species}), ...(event.damage === undefined ? {} : {damage: event.damage}), ...(event.count === undefined ? {} : {count: event.count}),
  ...(event.hostDies ? {hostDies: true} : {}), ...(event.reason === undefined ? {} : {reason: event.reason})});
const fromHive = (event: IslesInfestationHiveEventV1): IslesInfestationGameEventV1 => ({source: "ruche", type: event.type, text: event.text ?? "",
  ...(event.x === undefined ? {} : {x: event.x}), ...(event.z === undefined ? {} : {z: event.z}), ...(event.hostId === undefined ? {} : {hostId: event.hostId}),
  ...(event.creatureId === undefined ? {} : {id: event.creatureId}), ...(event.species === undefined ? {} : {species: event.species}), ...(event.count === undefined ? {} : {count: event.count}),
  ...(event.hive === undefined ? {} : {hive: event.hive}), ...(event.caste === undefined ? {} : {caste: event.caste})});

function deed(game: IslesInfestationGameV1, context: IslesInfestationGameContextV1, value: InfestationDeedV1): void {
  game.ledger = recordInfestationDeedV1(game.ledger, context.rewards, value);
}
const markGone = (game: IslesInfestationGameV1, id: string | undefined) => { if (id && !game.gone.includes(id)) game.gone.push(id); };

/** Caste d'une créature dans chaque module : ruche, récompenses, maillage standard. */
export function islesInfestationGameCasteV1(game: IslesInfestationGameV1, creatureId: string, stage: string,
  rules: IslesInfestationGameRulesV1 = ISLES_INFESTATION_GAME_RULES_V1): {hive: string; reward: string; mesh: string} {
  const hive = game.forms[creatureId]?.caste ?? "", row = rules.castes.stages[stage] ?? rules.castes.hive[hive] ?? rules.castes.default;
  return {hive, reward: row.reward, mesh: row.mesh};
}

/** Lit les événements du cœur : hôtes morts, faits du chasseur (une seule source d'honneur : le registre). */
function absorb(game: IslesInfestationGameV1, context: IslesInfestationGameContextV1, events: InfestationEventV1[], out: IslesInfestationGameEventV1[]): void {
  for (const event of events) {
    if (event.hostDies) markGone(game, event.hostId);
    if (event.type === "egg-destroyed") deed(game, context, {type: "egg"});
    else if (event.type === "parasite-dead" && event.reason === "tue") deed(game, context, {type: "kill", formId: "standard:parasite", caste: context.game.castes.parasite.reward});
    else if (event.type === "creature-dead" && event.id) {
      const known = game.forms[event.id], stage = event.reason ?? "adulte", caste = islesInfestationGameCasteV1(game, event.id, stage, context.game);
      deed(game, context, {type: "kill", formId: known?.form ?? "standard:" + caste.mesh, caste: caste.reward, ...(known?.rarity ? {rarity: known.rarity} : {}),
        ...(stage === "reine" ? {queen: true} : {}), ...(known?.boss ? {bornOfYautja: true} : {})});
    } else if (event.type === "host-delivered") deed(game, context, {type: "host", method: "mercy", host: context.game.hostKinds[kindOfHost(game, event)] ?? "animal"});
    else if (event.type === "extraction-done" && event.hostId && event.hostId !== event.hunterId)
      deed(game, context, {type: "host", method: "extraction", host: context.game.hostKinds[kindOfHost(game, event)] ?? "animal"});
    out.push(fromCore(event));
  }
}
const kindOfHost = (game: IslesInfestationGameV1, event: InfestationEventV1): string => (event.species && game.kinds[event.species]) || "animal";

/** Donne sa forme à chaque créature nouvelle du cœur (naissance d'un hôte) et oublie celles qui ne vivent plus. */
function nameForms(game: IslesInfestationGameV1, context: IslesInfestationGameContextV1, out: IslesInfestationGameEventV1[], dead: string[]): void {
  const alive = new Set(game.core.creatures.map(creature => creature.id));
  for (const id of Object.keys(game.forms)) if (!alive.has(id)) {
    if (game.forms[id].boss) islesInfestationHiveBossDeadV1(game.hive);
    if (game.links[id]) { dead.push(game.links[id]); delete game.links[id]; }
    delete game.forms[id];
  }
  for (const creature of game.core.creatures) {
    if (game.forms[creature.id]) continue;
    game.kinds[creature.hostSpecies] = creature.hostKind;
    const aliveForms = Object.values(game.forms).map(item => item.form ?? "");
    const born = islesInfestationDnaBirthV1(islesInfestationGameDnaIdV1(creature.hostSpecies, creature.hostKind), aliveForms, draw(game), context.dna);
    const form = born.form, rarity = String((form as unknown as {rarity?: string} | null)?.rarity ?? "common");
    game.forms[creature.id] = {form: form?.id ?? null, caste: born.caste ? context.game.castes.fromDna[born.caste] ?? "" : "", boss: Boolean(form?.boss), rarity: form?.boss ? "boss" : rarity};
    if (form?.boss) { game.hive.yautjaBorn = Math.max(game.hive.yautjaBorn, 0); out.push({source: "jeu", type: "boss-born", text: say(context.game, "boss-born"), x: creature.x, z: creature.z, id: creature.id, formId: form.id}); }
  }
}

/** Les hôtes que la ruche peut enlever : les êtres admissibles autour de ses cœurs et de ses nids. */
function hiveHosts(game: IslesInfestationGameV1, island: IslesInfestationGameIslandV1, context: IslesInfestationGameContextV1): IslesInfestationHostV1[] {
  const gone = new Set(game.gone), taken = new Set(game.core.carriers.map(carrier => carrier.hostId)), seen = new Set<string>(), hosts: IslesInfestationHostV1[] = [];
  for (const hive of game.hive.hives) if (hive.alive) for (const point of [hive.site, ...hive.nests])
    for (const being of island.beingsNear(point.x, point.z, context.game.hive.hostRangeMeters, game.core.time)) {
      if (seen.has(being.id) || gone.has(being.id) || taken.has(being.id) || being.child) continue;
      seen.add(being.id);
      const kind = coreKind(being), facts = hostFacts(context, being.species, kind);
      if (!facts.eligible || facts.child) continue;
      game.kinds[being.species] = kind;
      hosts.push({id: being.id, species: being.species, kind: being.kind, x: being.x, z: being.z, count: 1, size: facts.hiveSize, traits: facts.traits});
    }
  return hosts.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function stepHive(game: IslesInfestationGameV1, input: IslesInfestationGameInputV1, context: IslesInfestationGameContextV1, dead: string[], out: IslesInfestationGameEventV1[]): void {
  const island = input.island, G = context.game.hive, hunter = input.hunters.find(item => item.alive) ?? null;
  const nearNest = (x: number, z: number) => game.hive.hives.some(hive => hive.alive && [hive.site, ...hive.nests].some(point => far(x, z, point.x, point.z) <= G.nestEggMeters));
  const adults = game.core.creatures.filter(creature => creature.stage === "adulte").map(creature => ({id: game.links[creature.id] ?? creature.id, hostSpecies: creature.hostSpecies,
    x: creature.x, z: creature.z, traits: hostFacts(context, creature.hostSpecies, creature.hostKind).traits}));
  const result = islesInfestationHiveStepV1(context.hive, game.hive, {seconds: game.hiveClock, grid: game.grid, shelters: island.shelters, adults, dead,
    hosts: hiveHosts(game, island, context), looseEggs: game.core.eggs.filter(egg => egg.state === "dormant" && !nearNest(egg.x, egg.z)).map(({id, x, z}) => ({id, x, z})),
    fires: game.fires, hunter: hunter ? {x: hunter.x, z: hunter.z, cloaked: Boolean(hunter.cloaked)} : null, exits: island.exits, sightings: input.sightings ?? 0});
  game.hiveClock = 0; game.fires = [];
  game.coverage = result.coverage; game.alertLevel = result.alertLevel; game.civilShare = result.civilShare;
  for (const event of result.events) {
    if (event.type === "enrolled" && event.creatureId) {
      const core = game.core.creatures.find(creature => (game.links[creature.id] ?? creature.id) === event.creatureId);
      if (core) { game.links[core.id] = event.creatureId; if (game.forms[core.id] && event.caste) game.forms[core.id].caste = event.caste; }
      continue;
    }
    if (event.type === "abduction") markGone(game, event.hostId);
    if (event.type === "egg-carried" && event.eggId) { const at = game.core.eggs.findIndex(egg => egg.id === event.eggId); if (at >= 0) game.core.eggs.splice(at, 1); }
    if (event.type === "hive-dead" && event.hive && game.struck.includes(event.hive)) {
      const hive = game.hive.hives.find(item => item.id === event.hive);
      if (hive) deed(game, context, {type: "hive", mother: hive.kind === "mother", ageSeconds: Math.max(0, game.hive.seconds - hive.bornAt)});
    }
    out.push(fromHive(event));
  }
  // Hors champ, la ruche compte ; près du chasseur, ses créatures et ses œufs redeviennent des individus du cœur.
  const world = coreWorld(game, input, context);
  for (const creature of [...game.core.creatures]) {
    const link = game.links[creature.id];
    if (!link || creature.stage !== "adulte" || input.hunters.some(item => item.alive && far(item.x, item.z, creature.x, creature.z) <= G.dematerialiseMeters)) continue;
    if (!islesInfestationHiveDematerialiseV1(game.hive, link)) continue;
    game.core.creatures.splice(game.core.creatures.indexOf(creature), 1);
    delete game.links[creature.id]; delete game.forms[creature.id];
  }
  if (!hunter || game.core.outcome) return;
  const present = Object.keys(game.links).length;
  for (const item of islesInfestationHiveMaterialiseV1(context.hive, game.hive, hunter, present)) {
    const kind = game.kinds[item.hostSpecies] ?? "animal", form = islesInfestationDnaFormV1(islesInfestationGameDnaIdV1(item.hostSpecies, kind), context.dna);
    const creature = infestationSpawnCreatureV1(game.core, {hostSpecies: item.hostSpecies, hostKind: kind, stage: "adulte", x: item.x, z: item.z}, context.core);
    game.links[creature.id] = item.id;
    const boss = Boolean(form?.boss) && game.hive.yautjaBorn >= 0 && !Object.values(game.forms).some(known => known.boss);
    game.forms[creature.id] = {form: form && (!form.boss || boss) ? form.id : null, caste: item.caste, boss, rarity: boss ? "boss" : String((form as unknown as {rarity?: string} | null)?.rarity ?? "common")};
  }
  for (const hive of game.hive.hives) {
    if (!hive.alive || hive.eggs <= 0 || far(hunter.x, hunter.z, hive.site.x, hive.site.z) > context.hive.load.individualRadiusMeters) continue;
    for (let tries = G.eggTries; tries > 0 && hive.eggs > 0; tries--) {
      const angle = draw(game) * Math.PI * 2, reach = G.eggRingMeters * (0.4 + 0.6 * draw(game));
      if (infestationSpawnEggV1(game.core, world, hive.site.x + Math.cos(angle) * reach, hive.site.z + Math.sin(angle) * reach, context.core)) hive.eggs--;
    }
  }
}

/** Avance la partie de `dt` secondes : le cœur, puis la ruche à sa cadence. Rend les événements dans l'ordre.
 * Déterministe, avant comme après une sauvegarde. Sans effet une fois la partie finie. */
export function islesInfestationGameStepV1(game: IslesInfestationGameV1, dt: number, input: IslesInfestationGameInputV1,
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameEventV1[] {
  const out: IslesInfestationGameEventV1[] = [];
  if (!Number.isFinite(dt) || dt <= 0 || game.core.outcome) return out;
  for (const fire of input.fires ?? []) game.fires.push({...fire});
  absorb(game, context, stepInfestationV1(game.core, dt, coreWorld(game, input, context), context.core), out);
  const dead: string[] = [];
  nameForms(game, context, out, dead);
  game.hiveClock += dt;
  if (game.hiveClock >= context.game.hive.stepSeconds || dead.length) stepHive(game, input, context, dead, out);
  return out;
}

/** Frappe du chasseur : œuf, parasite, créature, ou la reine d'une ruche (`kind: "queen"`, `id` : la ruche). */
export function islesInfestationGameStrikeV1(game: IslesInfestationGameV1, target: InfestationStrikeTargetV1 | {kind: "queen"; id: string}, damage: number,
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameEventV1[] {
  const out: IslesInfestationGameEventV1[] = [];
  if (game.core.outcome) return out;
  if (target.kind !== "queen") { absorb(game, context, infestationStrikeV1(game.core, target, damage, context.core), out); return out; }
  for (const event of islesInfestationHiveHurtQueenV1(context.hive, game.hive, target.id, damage)) {
    if (event.type === "queen-killed" || event.type === "moult-killed") {
      deed(game, context, {type: "kill", formId: "standard:reine", caste: context.game.castes.stages.reine.reward, queen: true, ...(event.type === "moult-killed" ? {moulting: true} : {})});
      if (!game.struck.includes(target.id)) game.struck.push(target.id);
    }
    out.push(fromHive(event));
  }
  return out;
}

/** Achève un hôte pris (délivrance, sans perte d'honneur). */
export function islesInfestationGameDeliverV1(game: IslesInfestationGameV1, hostId: string, context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameEventV1[] {
  const out: IslesInfestationGameEventV1[] = [];
  absorb(game, context, infestationDeliverHostV1(game.core, hostId, context.core), out);
  return out;
}

/** Délivre (`free`) ou achève (`finish`) un hôte collé dans une ruche. Délivré sain, il revit sur l'île ; déjà porteur, il reste à extraire. */
export function islesInfestationGameCocoonV1(game: IslesInfestationGameV1, cocoonId: string, act: "free" | "finish",
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameEventV1[] {
  const cocoon = game.hive.hives.flatMap(hive => hive.cocoons).find(item => item.id === cocoonId);
  if (!cocoon || game.core.outcome) return [];
  const left = cocoon.seconds, kind = game.kinds[cocoon.species] ?? "animal", facts = hostFacts(context, cocoon.species, kind);
  const event = act === "free" ? islesInfestationHiveFreeCocoonV1(context.hive, game.hive, cocoonId) : islesInfestationHiveFinishCocoonV1(context.hive, game.hive, cocoonId);
  if (!event) return [];
  if (act === "finish") deed(game, context, {type: "host", method: "mercy", host: context.game.hostKinds[kind] ?? "animal"});
  else if (!event.implanted) game.gone = game.gone.filter(id => id !== cocoon.hostId);
  else {
    const gestation = infestationGestationV1(Math.max(facts.size, 0.01), context.core);
    game.gone = game.gone.filter(id => id !== cocoon.hostId);
    game.core.carriers.push({hostId: cocoon.hostId, hunter: false, species: cocoon.species, kind, sizeClass: gestation.sizeClass, x: cocoon.x, z: cocoon.z,
      remaining: Math.max(1, Math.min(left, gestation.seconds)), total: gestation.seconds});
  }
  return [fromHive(event)];
}

/** Les reines et les mues, pour la scène et pour viser. */
export function islesInfestationGameQueensV1(game: IslesInfestationGameV1, context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()) {
  return game.hive.hives.filter(hive => hive.alive).flatMap(hive => { const queen = islesInfestationHiveQueenV1(context.hive, hive); return queen ? [{hive: hive.id, ...queen}] : []; });
}

/** Le compte des vivants pour le HUD : le cœur et la ruche ensemble, la part de résine, l'alerte. */
export function islesInfestationGameCountV1(game: IslesInfestationGameV1) {
  const core = infestationLivingCountV1(game.core), hive = islesInfestationHiveCensusV1(game.hive, game.grid), pooled = Math.max(0, hive.creatures - hive.individuals);
  return {eggs: core.eggs + hive.eggs, parasites: core.parasites, carriers: core.carriers + hive.cocoons, larvae: core.larvae, adults: core.adults + pooled,
    queens: core.queens + hive.queens + hive.moults, hives: hive.hives, total: core.total + islesInfestationGameHiveLivingV1(game),
    resinShare: game.coverage, alertLevel: game.alertLevel, civilShare: game.civilShare, seederReserve: game.core.seeder.reserve, seederPhase: game.core.seeder.phase};
}

/** L'honneur de la partie : le registre des faits, et lui seul. */
export function islesInfestationGameHonorV1(game: IslesInfestationGameV1, context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): InfestationHonorReportV1 {
  return infestationHonorReportV1(context.rewards, game.ledger, {victory: game.core.outcome?.result === "victoire", difficulty: game.core.settings.difficulty});
}

/** Sauvegarde : un objet JSON. */
export function islesInfestationGameSaveV1(game: IslesInfestationGameV1): IslesInfestationGameSaveV1 {
  const {grid, hive, core, ...rest} = game;
  return {...(JSON.parse(JSON.stringify(rest)) as Omit<IslesInfestationGameV1, "grid" | "hive" | "core">), core: JSON.parse(serializeInfestationV1(core)) as InfestationStateV1,
    hive: islesInfestationHiveSaveV1(hive, grid)};
}

/** Reprise sur la même île ; `null` si la sauvegarde est d'une autre version ou d'une autre île. */
export function islesInfestationGameLoadV1(save: unknown, island: IslesInfestationGameIslandV1,
  context: IslesInfestationGameContextV1 = islesInfestationGameContextV1()): IslesInfestationGameV1 | null {
  const raw = save as Partial<IslesInfestationGameSaveV1> | null;
  if (!raw || typeof raw !== "object" || raw.version !== 1 || !raw.core || !raw.hive) return null;
  try {
    const grid = islesInfestationGameGridV1(island, context), hive = islesInfestationHiveLoadV1(raw.hive, grid), ledger = normalizeInfestationLedgerV1(raw.ledger);
    if (!hive || !ledger) return null;
    const plain = JSON.parse(JSON.stringify(raw)) as IslesInfestationGameSaveV1;
    return {version: 1, core: restoreInfestationV1(plain.core), hive, grid, ledger, forms: plain.forms ?? {}, links: plain.links ?? {}, gone: plain.gone ?? [], kinds: plain.kinds ?? {},
      struck: plain.struck ?? [], rng: plain.rng >>> 0, hiveClock: Number(plain.hiveClock) || 0, coverage: Number(plain.coverage) || 0, alertLevel: Number(plain.alertLevel) || 1,
      civilShare: Number.isFinite(plain.civilShare) ? plain.civilShare : 1, fires: plain.fires ?? []};
  } catch { return null; }
}

/** Ce que l'adaptateur demande à la carte et à la vie réelles (createArchipelagoWorldV1, islesPeopleCellV1, islesFaunaCellV1). */
export interface IslesInfestationGameIslandSpecV1 {
  islandId: string;
  bounds: {minX: number; minZ: number; maxX: number; maxZ: number};
  tileMeters: number;
  tileAt(tx: number, tz: number): {kind: string};
  placeAt(x: number, z: number): {islandId: string} | null;
  sites: {x: number; z: number; stamp?: string}[];
  /** Côté d'une cellule de recensement, et les êtres d'une cellule à leur place de départ (`id` commence par `cx:cz:`). */
  cellMeters: number;
  cell(cx: number, cz: number): IslesInfestationGameBeingV1[];
  shelters?: IslesInfestationShelterV1[];
  exits?: IslesInfestationExitV1[];
}

/** L'île réelle vue par la partie. Hors champ, chaque être tourne lentement autour de sa place (fonction de son id et du temps). */
export function islesInfestationGameIslandV1(spec: IslesInfestationGameIslandSpecV1, rules: IslesInfestationGameRulesV1 = ISLES_INFESTATION_GAME_RULES_V1): IslesInfestationGameIslandV1 {
  const T = rules.terrain, water = new Set(T.water), wall = new Set(T.wall), street = new Set(T.street), obstacle = new Set(T.obstacle), C = rules.census, cells = new Map<string, IslesInfestationGameBeingV1[]>();
  const b = spec.bounds, inside = (x: number, z: number) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && spec.placeAt(x, z)?.islandId === spec.islandId;
  const kindAt = (x: number, z: number) => spec.tileAt(Math.floor(x / spec.tileMeters), Math.floor(z / spec.tileMeters)).kind;
  const sites = spec.sites.filter(site => inside(site.x, site.z));
  const cellOf = (cx: number, cz: number) => {
    const key = cx + ":" + cz;
    let list = cells.get(key);
    if (!list) cells.set(key, list = spec.cell(cx, cz));
    return list;
  };
  const moved = (being: IslesInfestationGameBeingV1, time: number): IslesInfestationGameBeingV1 => {
    const phase = hashText(being.id) * Math.PI * 2, turn = phase + (time / C.wanderSeconds) * Math.PI * 2 * (hashText(being.id + "~") < 0.5 ? 1 : -1);
    const reach = C.wanderMeters * (0.3 + 0.7 * hashText(being.id + "#")), x = being.x + Math.cos(turn) * reach, z = being.z + Math.sin(turn) * reach;
    return island.blocked(x, z) || (island.deepWater(x, z) && !island.deepWater(being.x, being.z)) ? being : {...being, x, z};
  };
  const island: IslesInfestationGameIslandV1 = {
    bounds: b,
    blocked: (x, z) => { if (!inside(x, z)) return true; const kind = kindAt(x, z); return wall.has(kind) || obstacle.has(kind); },
    deepWater: (x, z) => inside(x, z) && water.has(kindAt(x, z)),
    terrain: (x, z) => { if (!inside(x, z)) return "blocked"; const kind = kindAt(x, z); return water.has(kind) ? "blocked" : wall.has(kind) ? "wall" : street.has(kind) ? "street" : "open"; },
    traffic: (x, z, time) => {
      let sum = 0;
      const spread = 2 * rules.traffic.siteSpreadMeters ** 2;
      for (const site of sites) sum += (rules.traffic.stamps[site.stamp ?? "none"] ?? rules.traffic.stamps.default) * Math.exp(-((x - site.x) ** 2 + (z - site.z) ** 2) / spread);
      return sum + island.beingsNear(x, z, rules.traffic.beingRadiusMeters, time).length * rules.traffic.perBeing;
    },
    beingsNear: (x, z, radius, time) => {
      const reach = radius + C.wanderMeters, found: IslesInfestationGameBeingV1[] = [];
      for (let cz = Math.floor((z - reach) / spec.cellMeters); cz <= Math.floor((z + reach) / spec.cellMeters); cz++)
        for (let cx = Math.floor((x - reach) / spec.cellMeters); cx <= Math.floor((x + reach) / spec.cellMeters); cx++)
          for (const being of cellOf(cx, cz)) { const at = moved(being, time); if (far(x, z, at.x, at.z) <= radius) found.push(at); }
      return found;
    },
    being: (id, time) => {
      const parts = id.split(":"), cx = Number(parts[0]), cz = Number(parts[1]);
      if (!Number.isInteger(cx) || !Number.isInteger(cz)) return null;
      const being = cellOf(cx, cz).find(item => item.id === id);
      return being ? moved(being, time) : null;
    },
    shelters: (spec.shelters ?? []).filter(item => inside(item.x, item.z)),
    exits: (spec.exits ?? []).filter(item => inside(item.x, item.z)),
  };
  return island;
}
