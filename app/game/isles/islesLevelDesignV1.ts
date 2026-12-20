/**
 * The Isles · lot AC, level-design grid (app/game/data/islesLevelDesignV1.json).
 *
 * The Yautja_Base bible gives the checklist of a hunting ground (COVERAGE.md, line 325): every island must offer
 * « sous-lieux, traversées, perchoirs, alarmes, objectifs, extraction, variantes jour/nuit ». This module resolves that
 * grid for each island from the data the world is already built with, plus the entries written in the data file:
 *
 * - sub-places: zones of islesArchipelagoV1.json, zones the Bible world adds (islets), underground places;
 * - traversals: links between islands, decks and fords of the Bible world, written corridors (islesTraverseeV1.json);
 * - perches: viewpoints of the Bible world standing high enough, structures of islesVerticaliteV1.json on the stamps
 *   of the island, written perches. Never in a place of children, of worship or of heritage (`interdits` of the
 *   verticality data);
 * - alarm points: restricted zones of islesLivingWorldV1.json, searchlights of the Bible world, written alarms;
 * - objectives: island missions (islesMissionsIlesV1.json, islesMissionsV1.json) and bounties of the Bible world;
 * - extraction: lairs of islesHunterTravelV1.json, landings of the Bible world, links to the next island;
 * - night variant: the written sentence, backed by what the data really changes at night.
 *
 * Nothing here draws or moves anything: the grid is a reading of the data, checked by tests/isles-level-design-v1.test.mjs
 * and printed in docs/campagne/ISLES_LOT_AC_LEVEL_DESIGN_20261219.md. Pure and deterministic; every input is injected.
 */

/** One heading of the grid. */
export type IslesLevelDesignHeadingV1 = "sousLieux" | "traversees" | "perchoirs" | "alarmes" | "objectifs" | "extraction" | "nuit";

/** A written traversal: `type` is a corridor of islesTraverseeV1.json or a type of `traversee.types`. */
export interface IslesLevelDesignTraversalSourceV1 { id: string; type: string; zones: string[]; label: string }
/** A written perch: where it stands, how high (metres above the ground around) and what it overlooks. */
export interface IslesLevelDesignPerchSourceV1 { id: string; zone: string; label: string; hauteurMetres: number; domine: string; place?: string }
/** A written alarm point: what raises the alert there. `place`: id of a place of the Bible world. */
export interface IslesLevelDesignAlarmSourceV1 { id: string; zone: string; declencheur: string; place?: string }
/** A written way out that is neither a lair nor a landing of the Bible world. */
export interface IslesLevelDesignExitSourceV1 { id: string; zone: string; label: string; type: string }

/** What the data file writes for one island. */
export interface IslesLevelDesignIslandSourceV1 {
  /** Reference terrain of the bible the island answers to (key of `terrains`), if any. */
  terrain?: string;
  traversees?: IslesLevelDesignTraversalSourceV1[];
  perchoirs?: IslesLevelDesignPerchSourceV1[];
  alarmes?: IslesLevelDesignAlarmSourceV1[];
  extraction?: IslesLevelDesignExitSourceV1[];
  /** The night variant, in French: what changes for the hunter after dusk. */
  nuit: string;
}

/** The data file. */
export interface IslesLevelDesignRulesV1 {
  version: number;
  /** Least number of entries an island must offer under each heading. */
  minimum: Record<IslesLevelDesignHeadingV1, number>;
  perchoir: {
    /** A perch is at least this high (the `perche.minAuDessusMetres` of the verticality data). */
    minMetres: number;
    /** Shapes of the Bible world one can stand on, and the interaction that marks a perch. */
    formesBible: string[]; point: string;
  };
  traversee: {
    /** Types a written traversal may take besides the corridors of islesTraverseeV1.json. */
    types: Record<string, string>;
    /** Shapes of the Bible world that are a way across (a footbridge, a ford). */
    formesBible: string[];
  };
  alarme: { /** Lights of the Bible world that sweep the ground. */ lumieres: string[] };
  objectif: { /** Interaction of the Bible world that is a bounty. */ point: string };
  extraction: { /** Interactions of the Bible world one can leave by. */ points: string[]; types: Record<string, string> };
  /** Reference terrains of the bible and hunting rules (documentation checked by the tests). */
  terrains: Record<string, {label: string; bible: string}>;
  regles: Record<string, {texte: string; valeur?: number | boolean}>;
  /** Mission `lieu` that is not the stamp of a zone of the mission, and why it holds. */
  lieuxMissions: Record<string, {zone: string; lieu: string; why: string}>;
  iles: Record<string, IslesLevelDesignIslandSourceV1>;
}

/** The data the grid reads, each in the shape of its own file (only the fields used here). */
export interface IslesLevelDesignInputsV1 {
  source: {
    islands: {id: string; name: string; zones: {id: string; name: string; stamp: string}[]}[];
    chain: {id: string; name: string; zones: {id: string; name: string; stamp: string}[]};
    islets?: {id: string; name: string; zones?: {id: string; name: string; stamp: string}[]}[];
    links: string[][];
  };
  bible: {zones: Record<string, {island: string; name?: string; places: {id: string; name: string; shape: string; h?: number; sea?: boolean;
    existing?: boolean; light?: string; point?: string; play?: string}[]}>};
  travel: {lairs: {id: string; island: string; zone: string; name: string; ship: boolean}[]};
  living: {people: {islands: Record<string, {zones?: Record<string, {day?: Record<string, number>; night?: Record<string, number>}>}>;
    restricted: {zones: Record<string, number>}}};
  nature: {landmarks: {natural: Record<string, {id: string; label: string; at: string; lit?: boolean}[]>; byStamp: Record<string, {label: string; top: number; lit: boolean}>}};
  verticalite: {structures: Record<string, {label: string; hauteur: number; stamps: string[]}>; interdits: {stamps: string[]; enfants: string[]}; perche: {minAuDessusMetres: number}};
  traversee: {couloirs: Record<string, {label: string}>};
  /** Mission lists (islesMissionsV1.json, islesMissionsIlesV1.json…). */
  missions: {list: {id: string; title: string; island?: string; lieu?: string; night?: boolean; steps: {kind: string; zone?: string}[]; discover?: {zone: string}}[]}[];
  /** Underground registries (caves, metro, interiors). */
  underground: {places: {id: string; label: string; island: string; zone: string; entrances: {zone: string}[]}[]}[];
}

/** One resolved entry of the grid. `origine`: the data file it comes from (`grille` for a written entry). */
export interface IslesLevelDesignEntryV1 { id: string; label: string; zone?: string; origine: string; hauteurMetres?: number; detail?: string }

/** The grid of one island. */
export interface IslesLevelDesignIslandV1 {
  id: string; name: string; terrain: string | null;
  sousLieux: IslesLevelDesignEntryV1[]; traversees: IslesLevelDesignEntryV1[]; perchoirs: IslesLevelDesignEntryV1[];
  alarmes: IslesLevelDesignEntryV1[]; objectifs: IslesLevelDesignEntryV1[]; extraction: IslesLevelDesignEntryV1[];
  /** The night variant: the written sentence first, then what the data changes at night. */
  nuit: IslesLevelDesignEntryV1[];
}

/** Headings of the grid, in the order of the bible checklist. */
export const ISLES_LEVEL_DESIGN_HEADINGS_V1: readonly IslesLevelDesignHeadingV1[] = ["sousLieux", "traversees", "perchoirs", "alarmes", "objectifs", "extraction", "nuit"];

type Zone = {id: string; name: string; stamp: string};

/** The fifteen islands the minimum applies to: the fourteen islands and the chain, in the order of the data. */
export function islesLevelDesignIslandsV1(source: IslesLevelDesignInputsV1["source"]): {id: string; name: string}[] {
  return [...source.islands.map(island => ({id: island.id, name: island.name})), {id: source.chain.id, name: source.chain.name}];
}

/** Zones of a land: those of the archipelago data, then those only the Bible world holds (islets). */
export function islesLevelDesignZonesV1(inputs: IslesLevelDesignInputsV1, islandId: string): Zone[] {
  const {source, bible} = inputs, land = source.islands.find(item => item.id === islandId) ?? (source.chain.id === islandId ? source.chain : undefined)
    ?? source.islets?.find(item => item.id === islandId);
  const zones: Zone[] = (land?.zones ?? []).map(zone => ({id: zone.id, name: zone.name, stamp: zone.stamp}));
  for (const [id, zone] of Object.entries(bible.zones)) if (zone.island === islandId && !zones.some(item => item.id === id)) zones.push({id, name: zone.name ?? id, stamp: "none"});
  return zones;
}

const same = (a: Record<string, number> = {}, b: Record<string, number> = {}) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** The grid of one island (or islet), resolved from the data. An unknown island gives empty headings. */
export function islesLevelDesignIslandV1(rules: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1, islandId: string): IslesLevelDesignIslandV1 {
  const {source, bible, travel, living, nature, verticalite, traversee} = inputs;
  const zones = islesLevelDesignZonesV1(inputs, islandId), zoneIds = new Set(zones.map(zone => zone.id)), written = rules.iles[islandId];
  const name = islesLevelDesignIslandsV1(source).find(item => item.id === islandId)?.name ?? source.islets?.find(item => item.id === islandId)?.name ?? islandId;
  // No perch in a place of children, of worship or of heritage: the list of the verticality data (children included).
  const children = new Set([...verticalite.interdits.stamps, ...verticalite.interdits.enfants]);
  const childZone = (zone: string | undefined) => children.has(zones.find(item => item.id === zone)?.stamp ?? "");
  const places = zones.flatMap(zone => (bible.zones[zone.id]?.places ?? []).map(place => ({zone: zone.id, place})));

  const sousLieux: IslesLevelDesignEntryV1[] = zones.map(zone => ({id: zone.id, label: zone.name, zone: zone.id, origine: "archipel"}));
  for (const registry of inputs.underground) for (const place of registry.places)
    if (place.island === islandId) sousLieux.push({id: place.id, label: place.label, zone: place.zone, origine: "souterrain"});

  const traversees: IslesLevelDesignEntryV1[] = [];
  for (const [index, link] of source.links.entries()) if (link[0] === islandId || link[1] === islandId)
    traversees.push({id: "lien-" + index + "-" + link[0] + "-" + link[1], label: link[2] + " vers " + (link[0] === islandId ? link[1] : link[0]), origine: "archipel"});
  for (const {zone, place} of places) if (!place.existing && rules.traversee.formesBible.includes(place.shape) && !place.sea)
    traversees.push({id: place.id, label: place.name, zone, origine: "monde"});
  for (const item of written?.traversees ?? [])
    traversees.push({id: item.id, label: item.label, zone: item.zones[0], origine: "grille", detail: traversee.couloirs[item.type]?.label ?? rules.traversee.types[item.type] ?? item.type});

  const perchoirs: IslesLevelDesignEntryV1[] = [];
  for (const {zone, place} of places) {
    if (place.point !== rules.perchoir.point || !rules.perchoir.formesBible.includes(place.shape) || (place.h ?? 0) < rules.perchoir.minMetres || childZone(zone)) continue;
    perchoirs.push({id: place.id, label: place.name, zone, origine: "monde", hauteurMetres: place.h, detail: place.play ?? zones.find(item => item.id === zone)?.name});
  }
  for (const [id, structure] of Object.entries(verticalite.structures)) {
    const where = zones.filter(zone => structure.stamps.includes(zone.stamp) && !children.has(zone.stamp));
    if (where.length && structure.hauteur >= rules.perchoir.minMetres)
      perchoirs.push({id: "structure-" + id, label: structure.label, zone: where[0].id, origine: "verticalite", hauteurMetres: structure.hauteur, detail: where.map(zone => zone.name).join(" ; ")});
  }
  for (const item of written?.perchoirs ?? []) if (!childZone(item.zone))
    perchoirs.push({id: item.id, label: item.label, zone: item.zone, origine: "grille", hauteurMetres: item.hauteurMetres, detail: item.domine});

  const alarmes: IslesLevelDesignEntryV1[] = [];
  for (const zone of zones) if (living.people.restricted.zones[zone.id] !== undefined)
    alarmes.push({id: "interdit-" + zone.id, label: zone.name, zone: zone.id, origine: "vivant", detail: "zone interdite : y entrer met l’alerte à " + living.people.restricted.zones[zone.id]});
  for (const {zone, place} of places) if (place.light && rules.alarme.lumieres.includes(place.light))
    alarmes.push({id: place.id, label: place.name, zone, origine: "monde", detail: "projecteur qui balaie le sol, la nuit"});
  for (const item of written?.alarmes ?? []) if (!alarmes.some(entry => entry.id === item.place))
    alarmes.push({id: item.id, label: item.declencheur, zone: item.zone, origine: "grille", detail: item.place});

  const objectifs: IslesLevelDesignEntryV1[] = [];
  for (const file of inputs.missions) for (const mission of file.list) {
    const zone = mission.discover?.zone ?? mission.steps.find(step => step.zone)?.zone;
    if (mission.island === islandId || (mission.island === undefined && mission.steps.some(step => step.zone !== undefined && zoneIds.has(step.zone))))
      objectifs.push({id: mission.id, label: mission.title, zone, origine: "missions", detail: mission.night ? "de nuit" : undefined});
  }
  for (const {zone, place} of places) if (place.point === rules.objectif.point) objectifs.push({id: place.id, label: place.name, zone, origine: "monde", detail: "prime"});

  const extraction: IslesLevelDesignEntryV1[] = [];
  for (const lair of travel.lairs) if (lair.island === islandId)
    extraction.push({id: lair.id, label: lair.name, zone: lair.zone, origine: "repaires", detail: lair.ship ? "repaire ; le vaisseau s’y pose" : "repaire ; pas d’aire pour le vaisseau"});
  for (const {zone, place} of places) if (place.point !== undefined && rules.extraction.points.includes(place.point))
    extraction.push({id: place.id, label: place.name, zone, origine: "monde", detail: "embarquement"});
  for (const item of written?.extraction ?? []) extraction.push({id: item.id, label: item.label, zone: item.zone, origine: "grille", detail: rules.extraction.types[item.type] ?? item.type});

  const nuit: IslesLevelDesignEntryV1[] = [];
  if (written?.nuit) nuit.push({id: "nuit-" + islandId, label: written.nuit, origine: "grille"});
  const tables = living.people.islands[islandId]?.zones ?? {};
  for (const zone of zones) {
    const table = tables[zone.id];
    if (table && !same(table.day, table.night)) nuit.push({id: "gens-" + zone.id, label: zone.name, zone: zone.id, origine: "vivant", detail: "les gens de nuit ne sont pas ceux du jour"});
  }
  for (const entry of objectifs) if (entry.detail === "de nuit") nuit.push({id: "mission-" + entry.id, label: entry.label, zone: entry.zone, origine: "missions", detail: "mission de nuit"});
  for (const mark of nature.landmarks.natural[islandId] ?? []) if (mark.lit) nuit.push({id: "repere-" + mark.id, label: mark.label, zone: mark.at, origine: "terrain", detail: "repère allumé la nuit"});

  return {id: islandId, name, terrain: written?.terrain ?? null, sousLieux, traversees, perchoirs, alarmes, objectifs, extraction, nuit};
}

/** The grid of the fifteen islands, by island id. */
export function islesLevelDesignGridV1(rules: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1): Record<string, IslesLevelDesignIslandV1> {
  return Object.fromEntries(islesLevelDesignIslandsV1(inputs.source).map(island => [island.id, islesLevelDesignIslandV1(rules, inputs, island.id)]));
}

/** Number of entries under each heading of an island. */
export function islesLevelDesignCountsV1(island: IslesLevelDesignIslandV1): Record<IslesLevelDesignHeadingV1, number> {
  return Object.fromEntries(ISLES_LEVEL_DESIGN_HEADINGS_V1.map(heading => [heading, island[heading].length])) as Record<IslesLevelDesignHeadingV1, number>;
}

/** What an island lacks to meet the minimum of the data: one French sentence per heading short; empty when it holds.
 * The night variant must be written: what the data changes at night backs it but never stands for it. */
export function islesLevelDesignMissingV1(rules: IslesLevelDesignRulesV1, island: IslesLevelDesignIslandV1): string[] {
  const counts = islesLevelDesignCountsV1(island), missing: string[] = [];
  for (const heading of ISLES_LEVEL_DESIGN_HEADINGS_V1) if (counts[heading] < rules.minimum[heading])
    missing.push(`${island.id} : ${heading} ${counts[heading]} sur ${rules.minimum[heading]}`);
  if (!island.nuit.some(entry => entry.origine === "grille")) missing.push(`${island.id} : variante de nuit non écrite`);
  return missing;
}

/** Whether the `lieu` of a mission is the place of one of its zones: an underground place of the registries, the stamp
 * of a zone of the mission, or an exception written in `lieuxMissions` with its reason. A mission without `lieu` holds. */
export function islesLevelDesignMissionLieuV1(rules: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1,
  mission: IslesLevelDesignInputsV1["missions"][number]["list"][number]): boolean {
  if (!mission.lieu) return true;
  if (inputs.underground.some(registry => registry.places.some(place => place.id === mission.lieu && place.island === mission.island))) return true;
  const zones = islesLevelDesignZonesV1(inputs, mission.island ?? ""), used = new Set([mission.discover?.zone, ...mission.steps.map(step => step.zone)]);
  if (zones.some(zone => used.has(zone.id) && zone.stamp === mission.lieu)) return true;
  const exception = rules.lieuxMissions[mission.id];
  return !!exception && exception.lieu === mission.lieu && used.has(exception.zone) && exception.why.length > 0;
}

/** Checks the data file against the data it points to. Returns the problems, in French; empty when all holds: known
 * islands, zones, places, corridors and types, unique ids, perches high enough and never in a place of children, the
 * minimum of each island, the `lieu` of every island mission. */
export function islesLevelDesignValidateV1(rules: IslesLevelDesignRulesV1, inputs: IslesLevelDesignInputsV1): string[] {
  const problems: string[] = [], islands = islesLevelDesignIslandsV1(inputs.source).map(island => island.id), ids = new Set<string>();
  const children = new Set([...inputs.verticalite.interdits.stamps, ...inputs.verticalite.interdits.enfants]);
  if (rules.perchoir.minMetres !== inputs.verticalite.perche.minAuDessusMetres) problems.push("perchoir.minMetres diffère de la verticalité");
  for (const id of islands) if (!rules.iles[id]) problems.push(`${id} : île absente de la grille`);
  for (const [islandId, written] of Object.entries(rules.iles)) {
    if (!islands.includes(islandId)) { problems.push(`${islandId} : île inconnue`); continue; }
    const zones = islesLevelDesignZonesV1(inputs, islandId), known = (zone: string) => zones.some(item => item.id === zone);
    const placeIds = new Set(zones.flatMap(zone => (inputs.bible.zones[zone.id]?.places ?? []).map(place => place.id)));
    const once = (id: string) => { if (ids.has(id)) problems.push(`${islandId} ${id} : identifiant en double`); ids.add(id); };
    if (written.terrain !== undefined && !rules.terrains[written.terrain]) problems.push(`${islandId} : terrain inconnu ${written.terrain}`);
    if (!written.nuit || written.nuit.length < 20) problems.push(`${islandId} : variante de nuit trop courte`);
    for (const item of written.traversees ?? []) {
      once(item.id);
      if (!inputs.traversee.couloirs[item.type] && !rules.traversee.types[item.type]) problems.push(`${islandId} ${item.id} : type de traversée inconnu ${item.type}`);
      if (!item.zones.length) problems.push(`${islandId} ${item.id} : aucune zone`);
      for (const zone of item.zones) if (!known(zone)) problems.push(`${islandId} ${item.id} : zone inconnue ${zone}`);
    }
    for (const item of written.perchoirs ?? []) {
      once(item.id);
      if (!known(item.zone)) problems.push(`${islandId} ${item.id} : zone inconnue ${item.zone}`);
      if (children.has(zones.find(zone => zone.id === item.zone)?.stamp ?? "")) problems.push(`${islandId} ${item.id} : perchoir dans un lieu interdit (enfants, culte, patrimoine)`);
      if (!(item.hauteurMetres >= rules.perchoir.minMetres)) problems.push(`${islandId} ${item.id} : perchoir trop bas (${item.hauteurMetres} m)`);
      if (!item.domine) problems.push(`${islandId} ${item.id} : ce que le perchoir domine n’est pas dit`);
      if (item.place !== undefined && !placeIds.has(item.place)) problems.push(`${islandId} ${item.id} : lieu inconnu ${item.place}`);
    }
    for (const item of written.alarmes ?? []) {
      once(item.id);
      if (!known(item.zone)) problems.push(`${islandId} ${item.id} : zone inconnue ${item.zone}`);
      if (!item.declencheur) problems.push(`${islandId} ${item.id} : déclencheur absent`);
      if (item.place !== undefined && !placeIds.has(item.place)) problems.push(`${islandId} ${item.id} : lieu inconnu ${item.place}`);
    }
    for (const item of written.extraction ?? []) {
      once(item.id);
      if (!known(item.zone)) problems.push(`${islandId} ${item.id} : zone inconnue ${item.zone}`);
      if (!rules.extraction.types[item.type]) problems.push(`${islandId} ${item.id} : type d’extraction inconnu ${item.type}`);
    }
    problems.push(...islesLevelDesignMissingV1(rules, islesLevelDesignIslandV1(rules, inputs, islandId)));
  }
  const missions = inputs.missions.flatMap(file => file.list);
  for (const mission of missions) if (mission.island !== undefined && !islesLevelDesignMissionLieuV1(rules, inputs, mission))
    problems.push(`${mission.id} : lieu ${mission.lieu} sans rapport avec ses zones`);
  for (const [id, exception] of Object.entries(rules.lieuxMissions)) {
    const mission = missions.find(item => item.id === id);
    if (!mission) problems.push(`lieuxMissions ${id} : mission inconnue`);
    else if (mission.lieu !== exception.lieu) problems.push(`lieuxMissions ${id} : la mission dit ${mission.lieu}, la grille ${exception.lieu}`);
  }
  return problems;
}
