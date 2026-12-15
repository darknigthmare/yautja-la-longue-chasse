/** The Isles V1 · mode « Infestation » · la partie branchée dans le jeu (étape B, story ISLES-INFESTATION-B).
 * Ce module relie la partie pure (`islesInfestationGameV1`) à l'archipel réel, sans React ni three.js :
 * - l'île jouée : ses limites, son sol, ses abris (lieux souterrains), ses sorties (quais et lignes de mer ou d'air),
 *   ses êtres comptés hors champ (cellules de gens et de faune) et, près du chasseur, les êtres VIVANTS de la scène ;
 * - les œufs loin du chasseur : un être compté qui passe près d'un œuf peut l'ouvrir (simplification hors champ) ;
 * - le kit du rite (sang acide, lance-braise, pisteur), les cibles à frapper, ce que la scène dessine et le HUD ;
 * - la sauvegarde d'une partie sans limite (plusieurs séances).
 * Déterministe : aucun `Math.random`, aucune horloge. Les enfants ne sont jamais des hôtes ni des cibles. */
import {
  createIslesInfestationGameV1, islesInfestationGameCountV1, islesInfestationGameDnaIdV1, islesInfestationGameDeliverV1, islesInfestationGameCocoonV1,
  islesInfestationGameHonorV1, islesInfestationGameIslandV1, islesInfestationGameLoadV1, islesInfestationGameQueensV1, islesInfestationGameSaveV1,
  islesInfestationGameStepV1, islesInfestationGameStrikeV1, islesInfestationGameCasteV1, ISLES_INFESTATION_GAME_RULES_V1,
  type IslesInfestationGameBeingV1, type IslesInfestationGameEventV1, type IslesInfestationGameIslandV1, type IslesInfestationGameSaveV1, type IslesInfestationGameV1,
} from "./islesInfestationGameV1";
import {
  infestationBeginExtractionV1, infestationGrabV1, infestationHunterDiedV1, infestationSettingsV1, infestationStruggleV1, ISLES_INFESTATION_RULES_V1,
  type InfestationSettingsV1,
} from "./islesInfestationCoreV1";
import {islesInfestationHiveSheltersV1, ISLES_INFESTATION_HIVE_RULES_V1, type IslesInfestationExitV1, type IslesInfestationShelterV1} from "./islesInfestationHiveV1";
import {islesInfestationResinCellsV1} from "./islesInfestationResinV1";
import {islesInfestationChildV1} from "./islesInfestationDnaV1";
import {
  applyInfestationAcidV1, createInfestationFireToolV1, createInfestationTrackerV1, createInfestationWearV1, infestationBladeDamageMultiplierV1,
  infestationTrackerViewV1, normalizeInfestationWearV1, refuelInfestationFireToolV1, repairInfestationWearV1, stepInfestationFireToolV1, stepInfestationTrackerV1, ISLES_INFESTATION_KIT_RULES_V1,
  type InfestationFireToolV1, type InfestationTrackerV1, type InfestationTrackerViewV1, type InfestationWearV1,
} from "./islesInfestationKitV1";
import type {InfestationCueIdV1} from "./islesInfestationAudioV1";
import type {IslesInfestationStandardKindV1} from "./islesInfestationDnaShapeV1";
import playJson from "../data/islesInfestationPlayV1.json";

/** Forme de islesInfestationPlayV1.json. */
export interface IslesInfestationPlayRulesV1 {
  liveRadiusMeters: number; viewRadiusMeters: number; targetRadiusMeters: number; resinViewMeters: number; maxResinCells: number;
  offscreen: {nearMeters: number; chancePerSecond: number; minHunterMeters: number};
  deliverReachMeters: number; queenReachMeters: number; trailSeconds: number; trailStepSeconds: number;
  scales: Record<string, number>;
  excludedIslands: string[];
  exits: {seaClasses: string[]; airClasses: string[]};
  size: Record<string, string>;
  texts: Record<string, string>;
}
/** Règles livrées. */
export const ISLES_INFESTATION_PLAY_RULES_V1 = playJson as unknown as IslesInfestationPlayRulesV1;

/** Ce que la partie demande à l'archipel généré (createArchipelagoWorldV1). */
export interface IslesInfestationArchipelagoV1 {
  tileAt(tx: number, tz: number): {kind: string};
  placeAt(x: number, z: number): {islandId: string} | null;
  sites: {id: string; name?: string; x: number; z: number; stamp?: string; islandId?: string}[];
  map: {tileMeters: number};
}
/** Une île de la source de l'archipel (islesArchipelagoV1.json). */
export interface IslesInfestationIslandSourceV1 { id: string; name: string; outline: [number, number][]; parts?: [number, number][][] }

/** Un être vivant de la scène, près du chasseur (gens et faune de islesPeopleV1 / islesFaunaV1). */
export interface IslesInfestationLiveBeingV1 { id: string; species: string; person: boolean; armed?: boolean; x: number; z: number; altitude?: number;
  /** A child (the caller may say so; its type says so anyway): never a host, never a target. */
  child?: boolean }

/** Réglages choisis au menu. */
export type IslesInfestationPlaySettingsV1 = InfestationSettingsV1;

/** Une partie en cours, dans le jeu. */
export interface IslesInfestationSessionV1 {
  settings: InfestationSettingsV1; seed: number; islandName: string;
  island: IslesInfestationGameIslandV1; game: IslesInfestationGameV1;
  wear: InfestationWearV1; fire: InfestationFireToolV1; tracker: InfestationTrackerV1; trackerView: InfestationTrackerViewV1 | null;
  /** Pistes des créatures (pour le pisteur). */
  trails: Record<string, {x: number; z: number; at: number}[]>;
  /** Êtres vivants de la scène à ce pas, par identifiant `live:…`. */
  live: Map<string, IslesInfestationGameBeingV1>;
  /** Êtres de la scène déjà rendus au jeu comme morts ou emportés. */
  reported: Set<string>;
  log: string[];
  /** Dernière issue annoncée (pour ne l'annoncer qu'une fois). */
  announced: boolean;
  /** Identifiant de la partie (gardé par la sauvegarde) : la clôture du rite ne crédite qu'une fois une même partie. */
  runId: string;
  /** The hunter stood at a lair's forge at the last step (the HUD says the kit is being restored). */
  atForge?: boolean;
}

/** Ce que la scène doit faire après un pas. */
export interface IslesInfestationStepResultV1 {
  events: IslesInfestationGameEventV1[];
  /** Dégâts reçus par le chasseur (créatures, sang acide). */
  hunterDamage: number;
  /** Êtres de la scène morts ou emportés par l'infestation (ids sans `live:`, avec leur nature). */
  removed: {id: string; person: boolean}[];
  /** Sons à jouer (cues de islesInfestationAudioV1). */
  cues: {cue: InfestationCueIdV1; x: number; z: number}[];
  messages: string[];
  /** Energy of the cloak spent this step by the tracker of the mask (its pulse): the caller takes it from the hunter. */
  trackerEnergy?: number;
  /** Blows of the creatures on the other hunters of a room (`others` of the input), creature by creature. */
  othersHurt?: {hunterId: string; creature: string; damage: number}[];
}

const far = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const say = (key: string, values: Record<string, string | number> = {}, rules = ISLES_INFESTATION_PLAY_RULES_V1) =>
  (rules.texts[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ""));

/** Une phrase du mode (fichier islesInfestationPlayV1.json, clé `texts`), pour ce qu'un client de salle affiche du jeu de l'hôte. */
export function islesInfestationSayV1(key: string, values: Record<string, string | number> = {}, rules = ISLES_INFESTATION_PLAY_RULES_V1): string { return say(key, values, rules); }

/** Les îles qu'on peut choisir au menu (toutes sauf celles que les données excluent). */
export function islesInfestationIslandsV1(islands: readonly IslesInfestationIslandSourceV1[], rules = ISLES_INFESTATION_PLAY_RULES_V1): {id: string; name: string}[] {
  return islands.filter(item => !rules.excludedIslands.includes(item.id)).map(item => ({id: item.id, name: item.name}));
}

/** Limites d'une île en mètres (contour et parties × échelle de la source). */
export function islesInfestationIslandBoundsV1(island: IslesInfestationIslandSourceV1, scale: number): {minX: number; minZ: number; maxX: number; maxZ: number} {
  const points = [island.outline, ...(island.parts ?? [])].flat(), perKm = scale * 1000;
  return {minX: Math.min(...points.map(p => p[0])) * perKm, maxX: Math.max(...points.map(p => p[0])) * perKm,
    minZ: Math.min(...points.map(p => p[1])) * perKm, maxZ: Math.max(...points.map(p => p[1])) * perKm};
}

/** Sorties d'évacuation : les arrêts des lignes de mer (quais) et d'air (pistes) posés sur l'île, puis les lieux dont le nom dit port ou aéroport.
 * Halcyon Cay n'a aucun lieu nommé « port » : ses quais de ferry suffisent. */
export function islesInfestationExitsV1(transport: {lines: readonly {id: string; cls: string; stopIds: readonly string[]}[]; stops: readonly {id: string; x: number; z: number}[]},
  sites: readonly {id: string; name?: string; x: number; z: number; stamp?: string}[], onIsland: (x: number, z: number) => boolean,
  rules = ISLES_INFESTATION_PLAY_RULES_V1, gameRules = ISLES_INFESTATION_GAME_RULES_V1): IslesInfestationExitV1[] {
  const out: IslesInfestationExitV1[] = [], seen = new Set<string>(), stops = new Map(transport.stops.map(stop => [stop.id, stop]));
  for (const line of transport.lines) {
    const kind = rules.exits.seaClasses.includes(line.cls) ? "port" : rules.exits.airClasses.includes(line.cls) ? "aeroport" : null;
    if (!kind) continue;
    for (const id of line.stopIds) {
      const stop = stops.get(id);
      if (!stop || seen.has(stop.id) || !onIsland(stop.x, stop.z)) continue;
      seen.add(stop.id); out.push({id: "sortie-" + stop.id, kind, x: stop.x, z: stop.z});
    }
  }
  for (const site of sites) {
    if (!onIsland(site.x, site.z)) continue;
    const words = plain(site.id + " " + (site.name ?? "") + " " + (site.stamp ?? ""));
    const kind = gameRules.exits.port.some(word => words.includes(word)) ? "port" : gameRules.exits.aeroport.some(word => words.includes(word)) ? "aeroport" : null;
    if (kind && !seen.has(site.id)) { seen.add(site.id); out.push({id: "sortie-" + site.id, kind, x: site.x, z: site.z}); }
  }
  return out;
}

/** Vrai pour un type de personne qui désigne un enfant (jamais hôte, jamais cible). Une seule liste pour tout le mode :
 * celle de l'ADN (islesInfestationChildV1), avec les drapeaux `child`/`minor` du monde vivant. */
export function islesInfestationChildTypeV1(type: string): boolean {
  return islesInfestationChildV1(type);
}

/** What the scene marks `protected`: a person who is a child (by type, or flagged by the caller). Never a host, never a
 * target, never burnt (the fire tool and the room's actions skip a `protected` target). */
export function islesInfestationProtectedV1(being: {species: string; person: boolean; child?: boolean}): boolean {
  return being.person && (Boolean(being.child) || islesInfestationChildTypeV1(being.species));
}

/** Ce qu'il faut pour monter une partie sur l'archipel réel. */
export interface IslesInfestationSessionSpecV1 {
  settings: Partial<InfestationSettingsV1>;
  seed: number;
  world: IslesInfestationArchipelagoV1;
  islands: readonly IslesInfestationIslandSourceV1[];
  scale: number;
  /** Cellule de recensement des gens (m) et ses êtres à leur place de départ (`id` commence par `cx:cz:`). */
  cellMeters: number;
  cell(cx: number, cz: number): IslesInfestationGameBeingV1[];
  /** Entrées des lieux souterrains (islesUndergroundEntrancesV1). */
  entrances?: readonly {place: {id: string; kind: string; label: string}; index: number; x: number; z: number}[];
  transport?: {lines: readonly {id: string; cls: string; stopIds: readonly string[]}[]; stops: readonly {id: string; x: number; z: number}[]};
  /** Une sauvegarde de islesInfestationSessionSaveV1, pour reprendre. */
  saved?: unknown;
  /** Identifiant d'une partie nouvelle (celui d'une partie reprise vient de sa sauvegarde). */
  runId?: string;
}

/** Population choisie : « rare » garde une part des êtres comptés, « dense » en double une part (décalée de quelques mètres). */
function populate(beings: IslesInfestationGameBeingV1[], factor: number): IslesInfestationGameBeingV1[] {
  if (factor === 1) return beings;
  const out: IslesInfestationGameBeingV1[] = [];
  for (const being of beings) {
    const roll = hashText(being.id + "|pop");
    if (factor < 1) { if (roll < factor) out.push(being); continue; }
    out.push(being);
    if (roll < factor - 1) out.push({...being, id: being.id + ":bis", x: being.x + 3, z: being.z + 2});
  }
  return out;
}

/** Monte une partie (ou la reprend si `saved` est valable pour cette île). @throws si l'île est inconnue. */
export function createIslesInfestationSessionV1(spec: IslesInfestationSessionSpecV1, rules = ISLES_INFESTATION_PLAY_RULES_V1): IslesInfestationSessionV1 {
  const savedSession = spec.saved as Partial<IslesInfestationSessionSaveV1> | null | undefined;
  const settings = infestationSettingsV1(savedSession?.version === 1 && savedSession.settings ? savedSession.settings : spec.settings);
  const source = spec.islands.find(item => item.id === settings.islandId);
  if (!source) throw new Error("île inconnue : " + settings.islandId);
  const bounds = islesInfestationIslandBoundsV1(source, spec.scale), onIsland = (x: number, z: number) => spec.world.placeAt(x, z)?.islandId === source.id;
  const factor = ISLES_INFESTATION_RULES_V1.settings.populations[settings.population]?.factor ?? 1;
  const shelters: IslesInfestationShelterV1[] = spec.entrances ? islesInfestationHiveSheltersV1(ISLES_INFESTATION_HIVE_RULES_V1, spec.entrances) : [];
  const exits = spec.transport ? islesInfestationExitsV1(spec.transport, spec.world.sites, onIsland, rules) : [];
  const base = islesInfestationGameIslandV1({islandId: source.id, bounds, tileMeters: spec.world.map.tileMeters, tileAt: (tx, tz) => spec.world.tileAt(tx, tz),
    placeAt: (x, z) => spec.world.placeAt(x, z), sites: spec.world.sites, cellMeters: spec.cellMeters,
    cell: (cx, cz) => populate(spec.cell(cx, cz).filter(being => !being.child), factor), shelters, exits});
  const session = {settings, seed: savedSession?.version === 1 && Number.isFinite(savedSession.seed) ? Number(savedSession.seed) : spec.seed, islandName: source.name,
    island: base, game: null as unknown as IslesInfestationGameV1, wear: createInfestationWearV1(), fire: createInfestationFireToolV1(ISLES_INFESTATION_KIT_RULES_V1.fire),
    tracker: createInfestationTrackerV1(), trackerView: null, trails: {}, live: new Map<string, IslesInfestationGameBeingV1>(), reported: new Set<string>(), log: [], announced: false,
    runId: typeof savedSession?.runId === "string" && savedSession.runId.length <= 64 ? savedSession.runId : (spec.runId ?? "").slice(0, 64),
    hunterAt: {x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2}} as IslesInfestationSessionV1 & {hunterAt: {x: number; z: number}};
  // Près du chasseur, les hôtes sont les êtres vivants de la scène ; plus loin, les êtres comptés.
  const liveRadius = rules.liveRadiusMeters;
  session.island = {...base,
    beingsNear: (x, z, radius, time) => {
      const at = session.hunterAt, found = base.beingsNear(x, z, radius, time).filter(being => far(being.x, being.z, at.x, at.z) > liveRadius);
      for (const being of session.live.values()) if (far(x, z, being.x, being.z) <= radius) found.push(being);
      return found;
    },
    being: (id, time) => id.startsWith("live:") ? session.live.get(id) ?? null : base.being(id, time),
  };
  const loaded = savedSession?.version === 1 && savedSession.islandId === source.id ? islesInfestationGameLoadV1(savedSession.game, session.island) : null;
  session.game = loaded ?? createIslesInfestationGameV1(settings, session.seed, session.island);
  if (loaded && savedSession) {
    session.wear = normalizeInfestationWearV1(savedSession.wear) ?? session.wear;
    if (savedSession.fire && Number.isFinite(savedSession.fire.fuel)) session.fire = {fuel: Number(savedSession.fire.fuel), burning: false};
    session.log.push(say("resumed"));
  }
  return session;
}

/** Où poser le chasseur au départ : le lieu de l'île le plus proche de son centre. */
export function islesInfestationStartV1(session: IslesInfestationSessionV1, sites: readonly {x: number; z: number}[]): {x: number; z: number} {
  const b = session.island.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  const own = sites.filter(site => !session.island.blocked(site.x, site.z) && !session.island.deepWater(site.x, site.z));
  return own.sort((a, c) => far(a.x, a.z, cx, cz) - far(c.x, c.z, cx, cz))[0] ?? {x: cx, z: cz};
}

/** Ce que le jeu donne à chaque pas. */
export interface IslesInfestationStepInputV1 {
  hunter: {id: string; x: number; z: number; facing: number; alive: boolean; cloaked?: boolean};
  live: readonly IslesInfestationLiveBeingV1[];
  firing?: boolean; raining?: boolean; trackerToggle?: boolean; maskOnline?: boolean; energy?: number; underground?: boolean;
  sightings?: number;
  /** Beings of the scene killed by another hand (combat, accident) this step: a larva in one of them dies with it. */
  dead?: readonly IslesInfestationLiveBeingV1[];
  /** The other hunters of a room, as the host of the room has them (islesInfestationRoomLinkV1): the creatures hunt them too. */
  others?: readonly {id: string; x: number; z: number; alive: boolean; cloaked?: boolean}[];
  /** The hunter stands at a lair (its forge) or at the ship: only there the fire tool refuels and the forge mends the
   * blades and the armour (kit data, `fire.note` and `acid.note`; doc section 4). Elsewhere nothing comes back. */
  atForge?: boolean;
}

const CUE_BY_EVENT: Record<string, InfestationCueIdV1> = {"egg-open": "egg-open", signal: "leap-warning", hatch: "hiss", attack: "clicks", birth: "hiss", molt: "hiss",
  "queen-killed": "queen-shriek", "moult-killed": "queen-shriek", "queen-detached": "queen-shriek", "creature-dead": "hiss", landing: "seeder-alarm", lay: "seeder-alarm"};

/** Avance la partie de `dt` secondes dans le jeu : êtres de la scène, œufs hors champ, kit, partie, pistes. */
export function stepIslesInfestationSessionV1(session: IslesInfestationSessionV1, dt: number, input: IslesInfestationStepInputV1,
  rules = ISLES_INFESTATION_PLAY_RULES_V1): IslesInfestationStepResultV1 {
  const result: IslesInfestationStepResultV1 = {events: [], hunterDamage: 0, removed: [], cues: [], messages: []};
  const game = session.game, hunter = input.hunter;
  (session as IslesInfestationSessionV1 & {hunterAt: {x: number; z: number}}).hunterAt = {x: hunter.x, z: hunter.z};
  session.live = new Map();
  /** Children near the hunter: never in the game, handed to the fire tool as `protected` so its flame skips them. */
  const shielded: {id: string; kind: string; x: number; z: number; protected: true}[] = [];
  for (const being of input.live) {
    if (islesInfestationProtectedV1(being)) {
      if (far(being.x, being.z, hunter.x, hunter.z) <= rules.liveRadiusMeters) shielded.push({id: "child:" + being.id, kind: "person", x: being.x, z: being.z, protected: true});
      continue;
    }
    if (far(being.x, being.z, hunter.x, hunter.z) > rules.liveRadiusMeters) continue;
    const id = "live:" + (being.person ? "p:" : "f:") + being.id;
    session.live.set(id, {id, species: being.species, person: being.person, kind: (being.person ? (being.armed ? ISLES_INFESTATION_GAME_RULES_V1.census.armedKind : "civil") : "faune") as IslesInfestationGameBeingV1["kind"],
      x: being.x, z: being.z, ...(being.altitude === undefined ? {} : {altitude: being.altitude})});
  }
  // A taken host of the scene who died by another hand: the game hears of its death (gone, still known this step),
  // so the larva dies with it instead of hatching from a corpse.
  for (const being of input.dead ?? []) {
    const id = "live:" + (being.person ? "p:" : "f:") + being.id;
    if (!game.core.carriers.some(carrier => !carrier.hunter && carrier.hostId === id)) continue;
    if (!game.gone.includes(id)) game.gone.push(id);
    session.reported.add(id);
    session.live.set(id, {id, species: being.species, person: being.person, kind: (being.person ? (being.armed ? ISLES_INFESTATION_GAME_RULES_V1.census.armedKind : "civil") : "faune") as IslesInfestationGameBeingV1["kind"],
      x: being.x, z: being.z});
  }
  if (!Number.isFinite(dt) || dt <= 0) return result;
  // Lance-braise : ce qu'il brûle part à la partie comme un feu ; les œufs, parasites et larves prennent ses dégâts.
  const K = ISLES_INFESTATION_KIT_RULES_V1;
  if (input.firing || session.fire.burning) {
    const targets = [
      ...game.core.eggs.map(egg => ({id: "egg:" + egg.id, kind: "egg", x: egg.x, z: egg.z})),
      ...game.core.parasites.map(item => ({id: "parasite:" + item.id, kind: "parasite", x: item.x, z: item.z})),
      ...game.core.creatures.map(item => ({id: "creature:" + item.id, kind: item.stage === "larve" ? "larva" : "creature", x: item.x, z: item.z})),
      // Resin that holds a living host (a cocoon glued in it) is spared: the host must be freed first.
      ...islesInfestationResinCellsV1(game.hive.resin, game.grid, hunter.x, hunter.z, K.fire.rangeMeters + game.grid.cellMeters)
        .map(cell => ({id: "resin:" + cell.index, kind: "resin", x: cell.x, z: cell.z, radius: game.grid.cellMeters / 2,
          ...(islesInfestationResinHoldsHostV1(game, cell, game.grid.cellMeters) ? {holdsHost: true} : {})})),
      ...shielded,
    ];
    const step = stepInfestationFireToolV1(session.fire, K.fire, {dt, firing: Boolean(input.firing) && hunter.alive, x: hunter.x, z: hunter.z, facing: hunter.facing, raining: input.raining, targets});
    session.fire = step.state;
    if (step.message) result.messages.push(step.message);
    if (step.state.burning) {
      const reach = K.fire.rangeMeters;
      game.fires.push({x: hunter.x + Math.sin(hunter.facing) * reach * 0.6, z: hunter.z + Math.cos(hunter.facing) * reach * 0.6, radius: reach * 0.6, intensity: input.raining ? K.fire.rainMultiplier : 1});
      for (const burn of step.burns) {
        if (burn.kind === "resin" || burn.amount <= 0) continue;
        const [kind, ...rest] = burn.targetId.split(":"), id = rest.join(":");
        if (kind === "egg" || kind === "parasite" || kind === "creature") result.events.push(...islesInfestationGameStrikeV1(game, {kind, id}, burn.amount));
      }
    }
  }
  // The lair's forge (or the ship): the fire tool refuels and the blades and armour are mended; nowhere else.
  session.atForge = Boolean(input.atForge);
  if (session.atForge && !session.fire.burning && session.fire.fuel < K.fire.fuelSeconds) session.fire = refuelInfestationFireToolV1(session.fire, K.fire, dt);
  if (session.atForge) session.wear = repairInfestationWearV1(session.wear, K.acid, dt);
  // Hors champ : un être compté près d'un œuf l'ouvre parfois (les êtres comptés ne font que tourner autour de leur place).
  const O = rules.offscreen;
  for (const egg of game.core.eggs) {
    if (egg.state !== "dormant" || far(egg.x, egg.z, hunter.x, hunter.z) < O.minHunterMeters) continue;
    const roll = hashText(egg.id + "|" + Math.floor(game.core.time));
    if (roll >= O.chancePerSecond * dt) continue;
    const near = session.island.beingsNear(egg.x, egg.z, O.nearMeters, game.core.time).some(being => !being.child && !game.gone.includes(being.id));
    if (near) { egg.state = "opening"; egg.timer = ISLES_INFESTATION_RULES_V1.egg.openSeconds; }
  }
  const events = islesInfestationGameStepV1(game, dt, {island: session.island, hunters: [{id: hunter.id, x: hunter.x, z: hunter.z, alive: hunter.alive, cloaked: hunter.cloaked},
    ...(input.others ?? []).filter(other => other.id !== hunter.id).map(other => ({id: other.id, x: other.x, z: other.z, alive: other.alive, cloaked: other.cloaked}))],
    sightings: input.sightings ?? 0});
  result.events.push(...events);
  // Pisteur.
  const track = stepInfestationTrackerV1(session.tracker, K.tracker, {dt, toggle: input.trackerToggle, maskOnline: Boolean(input.maskOnline), energy: input.energy ?? 0});
  session.tracker = track.state;
  if (track.energyCost > 0) result.trackerEnergy = track.energyCost;
  if (track.message) result.messages.push(track.message);
  if (track.pulsed) { session.trackerView = islesInfestationTrackerSnapshotV1(session, hunter, input.underground); result.cues.push({cue: "tracker-ping", x: hunter.x, z: hunter.z}); }
  if (!session.tracker.on) session.trackerView = null;
  // Pistes : un point par créature toutes les `trailStepSeconds`.
  const now = game.core.time;
  for (const creature of game.core.creatures) {
    const trail = session.trails[creature.id] ?? (session.trails[creature.id] = []), last = trail[trail.length - 1];
    if (!last || now - last.at >= rules.trailStepSeconds) trail.push({x: creature.x, z: creature.z, at: now});
    while (trail.length && now - trail[0].at > rules.trailSeconds) trail.shift();
  }
  for (const id of Object.keys(session.trails)) if (!session.trails[id].length || now - session.trails[id][session.trails[id].length - 1].at > rules.trailSeconds) delete session.trails[id];
  for (const event of result.events) {
    // A creature's blow, and the price of operating on oneself with the medikit (`extraction-done` on oneself).
    const wound = event.type === "attack" || event.type === "extraction-done" && event.hostId === event.hunterId;
    if (wound && event.hunterId === hunter.id) result.hunterDamage += event.damage ?? 0;
    else if (wound && event.hunterId && input.others?.some(other => other.id === event.hunterId))
      (result.othersHurt ??= []).push({hunterId: event.hunterId, creature: event.id ?? "", damage: event.damage ?? 0});
    const cue = CUE_BY_EVENT[event.type];
    if (cue && event.x !== undefined && event.z !== undefined) result.cues.push({cue, x: event.x, z: event.z});
    if (event.text && event.type !== "attack" && event.type !== "lay") { session.log.push(event.text); if (session.log.length > 5) session.log.shift(); }
  }
  for (const id of game.gone) if (id.startsWith("live:") && !session.reported.has(id)) {
    session.reported.add(id);
    result.removed.push({id: id.slice(7), person: id.startsWith("live:p:")});
  }
  return result;
}

/** True when a resin cell holds a living host: a cocoon of a living hive lies within half a cell of its centre. The
 * fire tool never burns such a cell (doc section 4). */
export function islesInfestationResinHoldsHostV1(game: Pick<IslesInfestationGameV1, "hive">, cell: {x: number; z: number}, cellMeters: number): boolean {
  const reach = cellMeters * 0.75;
  return game.hive.hives.some(hive => hive.alive && hive.cocoons.some(cocoon => far(cocoon.x, cocoon.z, cell.x, cell.z) <= reach));
}

/** Ce que relève une impulsion du pisteur. */
export function islesInfestationTrackerSnapshotV1(session: IslesInfestationSessionV1, at: {x: number; z: number}, underground = false): InfestationTrackerViewV1 {
  const game = session.game, grid = game.grid;
  const cells = islesInfestationResinCellsV1(game.hive.resin, grid, at.x, at.z, ISLES_INFESTATION_KIT_RULES_V1.tracker.ranges["resin-edge"])
    .map(cell => [Math.round((cell.x - grid.cellMeters / 2) / grid.cellMeters), Math.round((cell.z - grid.cellMeters / 2) / grid.cellMeters)] as const);
  const hosts = [
    ...game.core.carriers.filter(item => !item.hunter).map(item => ({id: item.hostId, x: item.x, z: item.z, stage: "gestating" as const, progress: 1 - item.remaining / Math.max(1, item.total)})),
    ...game.hive.hives.flatMap(hive => hive.cocoons.map(item => ({id: item.id, x: item.x, z: item.z, stage: "held" as const}))),
  ];
  return infestationTrackerViewV1(ISLES_INFESTATION_KIT_RULES_V1.tracker, {hunter: at, time: game.core.time, underground,
    eggs: game.core.eggs.map(egg => ({id: egg.id, x: egg.x, z: egg.z, state: egg.state === "opening" ? "opening" : "closed"})),
    hosts, trails: Object.entries(session.trails).map(([id, points]) => ({id, points})),
    resin: cells.length ? {cellMeters: grid.cellMeters, cells} : undefined});
}

/** Une cible de l'infestation pour les armes du chasseur. `id` : `inf:<sorte>:<id>`. */
export interface IslesInfestationTargetV1 {
  id: string; kind: "egg" | "parasite" | "creature" | "queen"; x: number; z: number; health: number; maxHealth: number;
  /** Classe de taille pour le sang acide. */
  size: string; height: number; label: string;
}

/** Les cibles à portée : œufs, parasites, créatures, reines. Le Semeur n'en est jamais une. */
export function islesInfestationTargetsV1(session: IslesInfestationSessionV1, at: {x: number; z: number}, radius = ISLES_INFESTATION_PLAY_RULES_V1.targetRadiusMeters,
  rules = ISLES_INFESTATION_PLAY_RULES_V1): IslesInfestationTargetV1[] {
  const game = session.game, out: IslesInfestationTargetV1[] = [], core = ISLES_INFESTATION_RULES_V1;
  const near = (x: number, z: number) => far(x, z, at.x, at.z) <= radius;
  for (const egg of game.core.eggs) if (near(egg.x, egg.z)) out.push({id: "inf:egg:" + egg.id, kind: "egg", x: egg.x, z: egg.z, health: egg.health, maxHealth: core.egg.health, size: "petit", height: 0.6, label: say("egg", {}, rules)});
  for (const item of game.core.parasites) if (near(item.x, item.z)) out.push({id: "inf:parasite:" + item.id, kind: "parasite", x: item.x, z: item.z, health: item.health, maxHealth: core.parasite.health, size: "petit", height: 0.3, label: say("parasite", {}, rules)});
  for (const item of game.core.creatures) if (near(item.x, item.z)) {
    const caste = islesInfestationGameCasteV1(game, item.id, item.stage);
    out.push({id: "inf:creature:" + item.id, kind: "creature", x: item.x, z: item.z, health: item.health, maxHealth: Math.max(item.health, 1),
      size: item.stage === "reine" ? "reine" : rules.size[caste.mesh] ?? "humain", height: item.stage === "larve" ? 0.4 : 1.6, label: islesInfestationCreatureNameV1(session, item.id)});
  }
  for (const queen of islesInfestationGameQueensV1(game)) if (far(queen.x, queen.z, at.x, at.z) <= Math.max(radius, rules.queenReachMeters))
    out.push({id: "inf:queen:" + queen.hive, kind: "queen", x: queen.x, z: queen.z, health: queen.health, maxHealth: queen.maxHealth, size: "reine", height: 3, label: queen.name});
  return out;
}

/** Nom d'une créature : sa forme ADN si elle en a une, sinon son rang. */
export function islesInfestationCreatureNameV1(session: IslesInfestationSessionV1, creatureId: string, rules = ISLES_INFESTATION_PLAY_RULES_V1): string {
  const creature = session.game.core.creatures.find(item => item.id === creatureId);
  if (!creature) return "";
  if (creature.stage === "larve") return say("larva", {}, rules);
  const form = session.game.forms[creatureId];
  return form?.form ? say("form", {host: creature.hostSpecies}, rules) : say("creature", {}, rules);
}

/** Un coup du chasseur sur une cible `inf:…`. Une lame entame la créature : le sang acide ronge la lame et, de près, l'armure. */
export function islesInfestationStrikeV1(session: IslesInfestationSessionV1, targetId: string, damage: number,
  hit: {weaponId: string; contact: "blade" | "projectile" | "throw" | "status"; distance: number; armorId?: string}): {events: IslesInfestationGameEventV1[]; hunterDamage: number; message: string; dealt: number} {
  const [prefix, kind, ...rest] = targetId.split(":"), id = rest.join(":");
  if (prefix !== "inf" || !id) return {events: [], hunterDamage: 0, message: "", dealt: 0};
  const K = ISLES_INFESTATION_KIT_RULES_V1.acid, target = islesInfestationTargetsV1(session, {x: 0, z: 0}, Infinity).find(item => item.id === targetId);
  if (!target) return {events: [], hunterDamage: 0, message: "", dealt: 0};
  const dealt = damage * (hit.contact === "blade" ? infestationBladeDamageMultiplierV1(session.wear, K, hit.weaponId) : 1);
  const events = kind === "queen" ? islesInfestationGameStrikeV1(session.game, {kind: "queen", id}, dealt)
    : islesInfestationGameStrikeV1(session.game, {kind: kind as "egg" | "parasite" | "creature", id}, dealt);
  let hunterDamage = 0, message = "";
  if (kind === "creature" || kind === "queen") {
    const killed = events.some(event => event.type === "creature-dead" || event.type === "queen-killed" || event.type === "moult-killed");
    const acid = applyInfestationAcidV1(session.wear, K, {weaponId: hit.weaponId, contact: hit.contact, size: target.size, killed, distance: hit.distance, armorId: hit.armorId});
    session.wear = acid.state; hunterDamage = acid.hunterDamage; message = acid.message;
  }
  for (const event of events) if (event.text) { session.log.push(event.text); if (session.log.length > 5) session.log.shift(); }
  return {events, hunterDamage, message, dealt};
}

/** Touche d'arrachage (le chasseur pris par un parasite). */
export function islesInfestationStruggleV1(session: IslesInfestationSessionV1, hunterId: string): IslesInfestationGameEventV1[] {
  return infestationStruggleV1(session.game.core, hunterId).map(event => ({source: "coeur" as const, type: event.type, text: event.text, x: event.x, z: event.z}));
}

/** Action « délivrer » : un hôte porteur à portée est achevé (délivrance), un hôte collé dans la résine est libéré (ou achevé s'il porte déjà).
 * Sans hôte à portée et porteur lui-même, le chasseur commence son extraction au médikit. */
export function islesInfestationActV1(session: IslesInfestationSessionV1, hunter: {id: string; x: number; z: number; alive: boolean}, medkit: boolean,
  rules = ISLES_INFESTATION_PLAY_RULES_V1): {events: IslesInfestationGameEventV1[]; message: string} {
  const game = session.game, reach = rules.deliverReachMeters;
  const carrier = game.core.carriers.filter(item => !item.hunter && far(item.x, item.z, hunter.x, hunter.z) <= reach)
    .sort((a, b) => far(a.x, a.z, hunter.x, hunter.z) - far(b.x, b.z, hunter.x, hunter.z))[0];
  if (carrier) {
    if (medkit) {
      const begun = infestationBeginExtractionV1(game.core, hunter, carrier.hostId);
      if (begun.ok) return {events: [], message: say("extraction-host", {}, rules)};
    }
    return {events: islesInfestationGameDeliverV1(game, carrier.hostId), message: say("delivered", {}, rules)};
  }
  const cocoon = game.hive.hives.flatMap(hive => hive.cocoons).filter(item => far(item.x, item.z, hunter.x, hunter.z) <= reach)
    .sort((a, b) => far(a.x, a.z, hunter.x, hunter.z) - far(b.x, b.z, hunter.x, hunter.z))[0];
  if (cocoon) {
    const free = cocoon.seconds > cocoon.implantAt || !cocoon.egg;
    return {events: islesInfestationGameCocoonV1(game, cocoon.id, free ? "free" : "finish"), message: say(free ? "freed" : "delivered", {}, rules)};
  }
  if (game.core.carriers.some(item => item.hunter && item.hostId === hunter.id)) {
    const begun = infestationBeginExtractionV1(game.core, hunter, hunter.id);
    return {events: [], message: begun.ok ? say("extraction-self", {}, rules) : say("extraction-refused", {reason: begun.reason}, rules)};
  }
  return {events: [], message: say("nothing", {}, rules)};
}

/** Le chasseur est tombé : une vie de moins (la partie décide de la défaite). */
export function islesInfestationHunterDiedV1(session: IslesInfestationSessionV1, hunter: {id: string; x: number; z: number}): IslesInfestationGameEventV1[] {
  return infestationHunterDiedV1(session.game.core, hunter).map(event => ({source: "coeur" as const, type: event.type, text: event.text, x: event.x, z: event.z}));
}

/** Un corps de l'infestation que la scène dessine. `mesh` : corps standard ; `dna` : identifiant ADN de l'hôte (forme héritée). */
export interface IslesInfestationBodyV1 {
  id: string; x: number; z: number; facing: number; scale: number;
  mesh: IslesInfestationStandardKindV1; dna?: string;
  /** Hôte pris : `person` dit s'il est humain (dessiné couché). */
  host?: {person: boolean};
  /** 0..1 : un œuf qui s'ouvre, une gestation avancée. */
  progress?: number;
  /** Structure de la ruche : le cœur (chambre de la reine) ou un nid. */
  structure?: "coeur" | "nid";
  /** Hôte collé à la paroi de la ruche (debout, face au dehors), et non couché. */
  cocoon?: boolean;
}
/** Une cellule de résine visible. `hx`/`hz` : cœur de la ruche qui la possède ; `edge` : cellule de bord (moins de 4 voisines), d'où partent les vrilles. */
export interface IslesInfestationResinViewV1 { x: number; z: number; size: number; density: number; owner: number; hx?: number; hz?: number; edge?: boolean }

/** Ce que la scène dessine autour du chasseur : le Semeur, sa capsule, les œufs, parasites, créatures (formes ADN), reines, hôtes, nids et résine. */
export function islesInfestationViewV1(session: IslesInfestationSessionV1, at: {x: number; z: number}, rules = ISLES_INFESTATION_PLAY_RULES_V1):
  {bodies: IslesInfestationBodyV1[]; resin: IslesInfestationResinViewV1[]} {
  const game = session.game, radius = rules.viewRadiusMeters, bodies: IslesInfestationBodyV1[] = [], S = rules.scales;
  const near = (x: number, z: number, r = radius) => far(x, z, at.x, at.z) <= r;
  const seeder = game.core.seeder;
  if (seeder.phase === "capsule" && near(seeder.x, seeder.z, radius * 2)) bodies.push({id: "inf-capsule", x: seeder.x, z: seeder.z, facing: seeder.heading, scale: S.capsule ?? 1, mesh: "capsule"});
  if ((seeder.phase === "rolling" || seeder.phase === "laying" || seeder.phase === "retreating") && near(seeder.x, seeder.z, radius * 2))
    bodies.push({id: "inf-semeur", x: seeder.x, z: seeder.z, facing: seeder.heading, scale: S.semeur ?? 1, mesh: "semeur"});
  for (const egg of game.core.eggs) if (near(egg.x, egg.z))
    bodies.push({id: "inf-egg-" + egg.id, x: egg.x, z: egg.z, facing: hashText(egg.id) * 6.28, scale: S.oeuf ?? 1, mesh: "oeuf", progress: egg.state === "opening" ? 1 - egg.timer / Math.max(0.01, ISLES_INFESTATION_RULES_V1.egg.openSeconds) : 0});
  for (const item of game.core.parasites) if (near(item.x, item.z) && item.state !== "latched")
    bodies.push({id: "inf-par-" + item.id, x: item.x, z: item.z, facing: hashText(item.id) * 6.28, scale: S.parasite ?? 1, mesh: "parasite"});
  for (const item of game.core.creatures) if (near(item.x, item.z)) {
    const form = game.forms[item.id], caste = islesInfestationGameCasteV1(game, item.id, item.stage);
    const mesh = (item.stage === "larve" ? "larve" : item.stage === "reine" ? "reine" : caste.mesh) as IslesInfestationStandardKindV1;
    bodies.push({id: "inf-cre-" + item.id, x: item.x, z: item.z, facing: item.heading, scale: S[mesh] ?? 1, mesh,
      ...(item.stage === "adulte" && form?.form ? {dna: islesInfestationGameDnaIdV1(item.hostSpecies, item.hostKind)} : {})});
  }
  for (const queen of islesInfestationGameQueensV1(game)) if (near(queen.x, queen.z, radius * 1.5))
    bodies.push({id: "inf-queen-" + queen.hive, x: queen.x + 2, z: queen.z + 2, facing: 0, scale: S.reine ?? 1, mesh: "reine"});
  for (const carrier of game.core.carriers) if (!carrier.hunter && !carrier.hostId.startsWith("live:") && near(carrier.x, carrier.z))
    bodies.push({id: "inf-host-" + carrier.hostId, x: carrier.x, z: carrier.z, facing: hashText(carrier.hostId) * 6.28, scale: 1, mesh: "larve",
      host: {person: (game.kinds[carrier.species] ?? carrier.kind) === "humain"}, progress: 1 - carrier.remaining / Math.max(1, carrier.total)});
  for (const hive of game.hive.hives) if (hive.alive) {
    // La ruche elle-même : sa chambre au cœur et ses nids ; les hôtes sont collés debout aux parois, tournés vers le dehors.
    if (near(hive.site.x, hive.site.z, radius * 1.5)) bodies.push({id: "inf-coeur-" + hive.id, x: hive.site.x, z: hive.site.z, facing: hashText(hive.id) * 6.28, scale: 1, mesh: "larve", structure: "coeur"});
    for (const nest of hive.nests) if (near(nest.x, nest.z)) bodies.push({id: "inf-nid-" + hive.id + "-" + nest.id, x: nest.x, z: nest.z, facing: hashText(nest.id) * 6.28, scale: 1, mesh: "larve", structure: "nid"});
    for (const cocoon of hive.cocoons) if (near(cocoon.x, cocoon.z))
      bodies.push({id: "inf-cocoon-" + cocoon.id, x: cocoon.x, z: cocoon.z, facing: Math.atan2(cocoon.x - hive.site.x, cocoon.z - hive.site.z), scale: 1, mesh: "larve",
        host: {person: cocoon.kind !== "faune"}, progress: cocoon.egg ? 0.5 : 0, cocoon: true});
  }
  const resin = islesInfestationResinCellsV1(game.hive.resin, game.grid, at.x, at.z, rules.resinViewMeters)
    .sort((a, b) => far(a.x, a.z, at.x, at.z) - far(b.x, b.z, at.x, at.z)).slice(0, rules.maxResinCells)
    .map(cell => {
      const hive = game.hive.hives.find(item => item.index === cell.owner), w = game.grid.width, owner = game.hive.resin.owner;
      const around = [cell.index - 1, cell.index + 1, cell.index - w, cell.index + w].filter(index => index >= 0 && index < owner.length && owner[index] >= 0).length;
      return {x: cell.x, z: cell.z, size: game.grid.cellMeters, density: cell.density, owner: cell.owner, edge: around < 4, ...(hive ? {hx: hive.site.x, hz: hive.site.z} : {})};
    });
  return {bodies, resin};
}

/** Le HUD du mode. */
export interface IslesInfestationHudV1 {
  island: string; difficulty: string; time: number;
  count: ReturnType<typeof islesInfestationGameCountV1>;
  seeder: {phase: string; label: string; reserve: number; distance: number | null; heading: number | null};
  lives: number | null; deaths: number;
  /** The rare event of the free hunt: no lives are counted, the HUD shows none. */
  event?: boolean;
  /** A game in a room (islesInfestationRoomLinkV1): its code, whether this hunter is the host, the creature it leads,
   * the last word of the host, and the board (rivalry by hunter, the side of the creatures, the total of the room). */
  room?: {code: string; host: boolean; connected: boolean; leading: "creature" | "queen" | null; notice: string | null;
    hunters: {id: string; name: string; rank: number; points: number; kills: number; queens: number; hosts: number; self: boolean}[];
    creatures: {id: string; name: string; rank: number; points: number; downed: number; taken: number; self: boolean}[];
    total: {kills: number; queens: number; hosts: number; points: number}};
  grab: {taps: number; needed: number; remaining: number} | null;
  gestation: {remaining: number; total: number} | null;
  extraction: {remaining: number; total: number; self: boolean} | null;
  fire: {fuel: number; max: number; burning: boolean};
  /** At a lair's forge: the fire tool refuels, the blades and armour are mended (nowhere else). */
  forge: boolean;
  tracker: {on: boolean; summary: string; markers: number; danger: number};
  wear: {armor: number; blade: number};
  honor: number;
  outcome: {result: "victoire" | "defaite"; reason: string; text: string} | null;
  log: string[];
}

/** Le HUD : compte des vivants, Semeur, vies, prise et gestation du chasseur, kit, honneur, issue. */
export function islesInfestationHudV1(session: IslesInfestationSessionV1, hunter: {id: string; x: number; z: number}, weaponId = "wristblades",
  rules = ISLES_INFESTATION_PLAY_RULES_V1): IslesInfestationHudV1 {
  const game = session.game, core = game.core, record = core.hunters[hunter.id], grab = infestationGrabV1(core, hunter.id);
  const own = core.carriers.find(item => item.hunter && item.hostId === hunter.id), extraction = core.extractions.find(item => item.hunterId === hunter.id);
  const seeder = core.seeder, shown = seeder.phase === "rolling" || seeder.phase === "laying" || seeder.phase === "capsule" || seeder.phase === "retreating";
  const outcome = core.outcome ? {result: core.outcome.result, reason: core.outcome.reason, text: say("outcome-" + core.outcome.reason, {}, rules)} : null;
  const integrity = session.wear.blades[weaponId] ?? 1;
  return {island: session.islandName, difficulty: ISLES_INFESTATION_RULES_V1.difficulty.levels[core.settings.difficulty]?.label ?? core.settings.difficulty, time: core.time,
    count: islesInfestationGameCountV1(game),
    seeder: {phase: seeder.phase, label: say("seeder-" + seeder.phase, {}, rules), reserve: seeder.reserve,
      distance: shown ? far(seeder.x, seeder.z, hunter.x, hunter.z) : null, heading: shown ? Math.atan2(seeder.x - hunter.x, seeder.z - hunter.z) : null},
    lives: record?.lives ?? ISLES_INFESTATION_RULES_V1.difficulty.levels[core.settings.difficulty]?.lives ?? null, deaths: record?.deaths ?? 0,
    grab: grab ? {taps: grab.taps, needed: grab.needed, remaining: grab.remaining} : null,
    gestation: own ? {remaining: own.remaining, total: own.total} : null,
    extraction: extraction ? {remaining: extraction.remaining, total: extraction.total, self: extraction.self} : null,
    fire: {fuel: session.fire.fuel, max: ISLES_INFESTATION_KIT_RULES_V1.fire.fuelSeconds, burning: session.fire.burning}, forge: Boolean(session.atForge),
    tracker: {on: session.tracker.on, summary: session.trackerView?.summary ?? "", markers: session.trackerView?.markers.length ?? 0, danger: session.trackerView?.danger ?? 0},
    wear: {armor: session.wear.armor, blade: integrity}, honor: islesInfestationGameHonorV1(game).total, outcome, log: session.log.slice(-4)};
}

/** Sauvegarde d'une partie (champ optionnel `infestationV1` du profil des Îles). */
export interface IslesInfestationSessionSaveV1 {
  version: 1; islandId: string; seed: number; settings: InfestationSettingsV1; savedAt: number;
  game: IslesInfestationGameSaveV1; wear: InfestationWearV1; fire: {fuel: number};
  /** Identifiant de la partie (absent des sauvegardes plus anciennes). */
  runId?: string;
}

/** La partie à sauvegarder (JSON). */
export function islesInfestationSessionSaveV1(session: IslesInfestationSessionV1, savedAt = 0): IslesInfestationSessionSaveV1 {
  return {version: 1, islandId: session.settings.islandId, seed: session.seed, settings: {...session.settings}, savedAt,
    game: islesInfestationGameSaveV1(session.game), wear: JSON.parse(JSON.stringify(session.wear)) as InfestationWearV1, fire: {fuel: session.fire.fuel},
    ...(session.runId ? {runId: session.runId} : {})};
}

/** Vrai si une sauvegarde lue est une partie en cours (non finie) qu'on peut reprendre. */
export function islesInfestationSaveResumableV1(value: unknown): value is IslesInfestationSessionSaveV1 {
  const save = value as Partial<IslesInfestationSessionSaveV1> | null;
  return Boolean(save && typeof save === "object" && save.version === 1 && typeof save.islandId === "string" && save.game && typeof save.game === "object"
    && !(save.game as {core?: {outcome?: unknown}}).core?.outcome);
}
