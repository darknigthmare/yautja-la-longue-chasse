/** The Isles V1 · parties solo des quatre modes des notes (Contrôle de l'infection, Invasion, Bataille royale, Chasse de
 * la Réserve) sur une île réelle de l'archipel. Ce module ne dessine rien : il bâtit le monde abstrait des modes depuis
 * l'archipel généré (terrain, lieux, entrées souterraines), monte la partie choisie, traduit les touches du joueur en
 * entrées du mode et rend une vue (corps, objectifs, anneau, vaisseau) et un HUD que la vue tactique affiche.
 * Les valeurs viennent de app/game/data/islesNoteModePlayV1.json et islesNoteModesV1.json. */
import notesJson from "../data/islesNoteModesV1.json";
import playJson from "../data/islesNoteModePlayV1.json";
import {
  islesModeDistanceV1, islesModeHunterActiveV1, type IslesModeBaseStateV1, type IslesModeCommonRulesV1, type IslesModeHunterV1, type IslesModeInputV1,
  type IslesNoteModeMenuV1, type IslesModeSiteV1, type IslesModeWorldV1,
} from "./islesModeCommonV1";
import {createInfectionControlV1, infectionControlHudV1, stepInfectionControlV1, type InfectionControlRulesV1, type InfectionControlStateV1} from "./islesModeInfectionControlV1";
import {createXenoInvasionV1, stepXenoInvasionV1, xenoInvasionHudV1, type XenoInvasionRulesV1, type XenoInvasionStateV1} from "./islesModeXenoInvasionV1";
import {
  battleRoyaleHudV1, battleRoyaleShipAtV1, chooseBattleRoyaleDropV1, createBattleRoyaleV1, stepBattleRoyaleV1, type BattleRoyaleRulesV1, type BattleRoyaleStateV1,
} from "./islesModeBattleRoyaleV1";
import {createReserveHuntModeV1, reserveHuntHudV1, stepReserveHuntModeV1, type ReserveHuntModeStateV1, type ReserveHuntRulesV1} from "./islesModeReserveHuntV1";
import {islesInfestationGameIslandV1} from "./islesInfestationGameV1";
import {islesInfestationIslandBoundsV1, type IslesInfestationArchipelagoV1, type IslesInfestationIslandSourceV1} from "./islesInfestationPlayV1";

/** Identifiant d'un mode des notes. */
export type IslesNoteModeIdV1 = "infection-control" | "xeno-invasion" | "battle-royale" | "reserve-hunt";

/** Règles de la partie solo (islesNoteModePlayV1.json). */
export interface IslesNoteModePlayRulesV1 {
  areaMeters: number; hunterId: string;
  move: {walk: number; sprint: number; cloakFactor: number};
  strikes: Record<"lame" | "plasma", {label: string; key: string; damage: number; reach: number; period: number}>;
  view: {metersPerCell: number; pixelsPerMeter: number; minPixelsPerMeter: number; maxPixelsPerMeter: number};
  sites: {landingWords: string[]; shelterWords: string[]};
  texts: Record<string, string>;
}
export const ISLES_NOTE_MODE_PLAY_RULES_V1 = playJson as unknown as IslesNoteModePlayRulesV1;
const NOTES = notesJson as unknown as {menu: IslesNoteModeMenuV1[]; common: IslesModeCommonRulesV1; infectionControl: InfectionControlRulesV1;
  xenoInvasion: XenoInvasionRulesV1; battleRoyale: BattleRoyaleRulesV1; reserveHunt: ReserveHuntRulesV1};

/** Les entrées du menu des modes, les difficultés et les lots de la Réserve. */
export function islesNoteModeMenuV1(): {modes: IslesNoteModeMenuV1[]; difficulties: {id: string; label: string}[]; defaultDifficulty: string; lots: {id: string; label: string}[]} {
  return {modes: NOTES.menu.map(item => ({...item})), defaultDifficulty: NOTES.common.defaultDifficulty,
    difficulties: Object.entries(NOTES.common.difficulties).map(([id, item]) => ({id, label: item.label})),
    lots: Object.entries(NOTES.reserveHunt.lots).map(([id, item]) => ({id, label: item.label}))};
}

/** Réglages choisis au menu. */
export interface IslesNoteModeSettingsV1 { mode: IslesNoteModeIdV1; islandId: string; difficulty?: string; lot?: string; name?: string }

type AnyStateV1 = InfectionControlStateV1 | XenoInvasionStateV1 | BattleRoyaleStateV1 | ReserveHuntModeStateV1;

/** Une partie solo en cours. */
export interface IslesNoteModeSessionV1 {
  settings: IslesNoteModeSettingsV1;
  islandName: string;
  world: IslesModeWorldV1;
  /** Vrai sur la terre de l'île (praticable ou bâtie), faux en mer : la vue dessine les murs autrement que l'eau. */
  onIsland(x: number, z: number): boolean;
  state: AnyStateV1;
  /** Attente avant le prochain coup, par arme. */
  cooldowns: Record<"lame" | "plasma", number>;
}

const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Ce qu'il faut pour monter une partie sur l'archipel réel. */
export interface IslesNoteModeSpecV1 {
  settings: IslesNoteModeSettingsV1;
  seed: number;
  world: IslesInfestationArchipelagoV1;
  islands: readonly IslesInfestationIslandSourceV1[];
  scale: number;
  /** Entrées des lieux souterrains (islesUndergroundEntrancesV1) : les abris des modes. */
  entrances?: readonly {place: {id: string; kind: string; label: string}; x: number; z: number}[];
}

/** Le monde abstrait des modes sur une île réelle : un carré de `areaMeters` autour du lieu le plus central de l'île,
 * où l'on marche hors des murs et de l'eau profonde. Lieux : entrées souterraines et lieux dont le nom dit grotte ou
 * égout (abris), ports et pistes (débarquements et sorties), autres lieux (habités, caches, points de largage). */
export function buildIslesNoteModeWorldV1(spec: IslesNoteModeSpecV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): {world: IslesModeWorldV1; islandName: string; onIsland(x: number, z: number): boolean} {
  const source = spec.islands.find(item => item.id === spec.settings.islandId);
  if (!source) throw new Error("île inconnue : " + spec.settings.islandId);
  const full = islesInfestationIslandBoundsV1(source, spec.scale);
  const island = islesInfestationGameIslandV1({islandId: source.id, bounds: full, tileMeters: spec.world.map.tileMeters, tileAt: (tx, tz) => spec.world.tileAt(tx, tz),
    placeAt: (x, z) => spec.world.placeAt(x, z), sites: spec.world.sites, cellMeters: 1000, cell: () => [], shelters: [], exits: []});
  const walkableFull = (x: number, z: number) => !island.blocked(x, z) && !island.deepWater(x, z);
  const own = spec.world.sites.filter(site => spec.world.placeAt(site.x, site.z)?.islandId === source.id && walkableFull(site.x, site.z));
  const cx = (full.minX + full.maxX) / 2, cz = (full.minZ + full.maxZ) / 2;
  const centre = own.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0] ?? {x: cx, z: cz};
  const half = rules.areaMeters / 2;
  const bounds = {minX: Math.max(full.minX, centre.x - half), maxX: Math.min(full.maxX, centre.x + half), minZ: Math.max(full.minZ, centre.z - half), maxZ: Math.min(full.maxZ, centre.z + half)};
  const inside = (x: number, z: number) => x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
  const sites: IslesModeSiteV1[] = [];
  for (const entrance of spec.entrances ?? []) if (inside(entrance.x, entrance.z) && walkableFull(entrance.x, entrance.z))
    sites.push({id: "abri-" + entrance.place.id + "-" + sites.length, kind: "shelter", name: entrance.place.label, x: entrance.x, z: entrance.z});
  own.filter(site => inside(site.x, site.z)).forEach((site, index) => {
    const words = plain(site.id + " " + (site.name ?? "") + " " + (site.stamp ?? "")), name = site.name ?? (site as {label?: string}).label ?? site.id;
    if (rules.sites.shelterWords.some(word => words.includes(word))) sites.push({id: site.id, kind: "shelter", name, x: site.x, z: site.z});
    else if (rules.sites.landingWords.some(word => words.includes(word))) {
      sites.push({id: site.id, kind: "landing", name, x: site.x, z: site.z}); sites.push({id: site.id + "-sortie", kind: "exit", name, x: site.x, z: site.z});
    } else {
      sites.push({id: site.id, kind: "settlement", name, x: site.x, z: site.z});
      sites.push({id: site.id + (index % 2 ? "-cache" : "-largage"), kind: index % 2 ? "cache" : "drop", name, x: site.x, z: site.z});
    }
  });
  // Sans débarquement nommé, les bords praticables du carré en servent (les escouades d'Invasion arrivent par là).
  if (!sites.some(site => site.kind === "landing")) {
    for (const [x, z] of [[bounds.minX + 8, centre.z], [bounds.maxX - 8, centre.z], [centre.x, bounds.minZ + 8], [centre.x, bounds.maxZ - 8]])
      if (walkableFull(x, z)) sites.push({id: "bord-" + sites.length, kind: "landing", name: "la lisière", x, z});
  }
  return {islandName: source.name, onIsland: (x, z) => spec.world.placeAt(x, z)?.islandId === source.id && !island.deepWater(x, z),
    world: {bounds, sites, walkable: (x, z) => inside(x, z) && walkableFull(x, z)}};
}

/** Monte la partie choisie. Le chasseur part du lieu le plus central. @throws si l'île est inconnue. */
export function createIslesNoteModeSessionV1(spec: IslesNoteModeSpecV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): IslesNoteModeSessionV1 {
  const {world, islandName, onIsland} = buildIslesNoteModeWorldV1(spec, rules), b = world.bounds;
  const start = world.sites.filter(site => site.kind === "settlement" || site.kind === "drop")
    .sort((a, c) => Math.hypot(a.x - (b.minX + b.maxX) / 2, a.z - (b.minZ + b.maxZ) / 2) - Math.hypot(c.x - (b.minX + b.maxX) / 2, c.z - (b.minZ + b.maxZ) / 2))[0]
    ?? {x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2};
  const hunters = [{id: rules.hunterId, name: spec.settings.name?.trim() || "Chasseur", x: start.x, z: start.z}];
  const s = spec.settings, difficulty = s.difficulty;
  const state: AnyStateV1 = s.mode === "infection-control" ? createInfectionControlV1(world, NOTES.infectionControl, NOTES.common, spec.seed, {difficulty, hunters})
    : s.mode === "xeno-invasion" ? createXenoInvasionV1(world, NOTES.xenoInvasion, NOTES.common, spec.seed, {difficulty, hunters})
      : s.mode === "battle-royale" ? createBattleRoyaleV1(world, NOTES.battleRoyale, NOTES.common, spec.seed, {difficulty, hunters})
        : createReserveHuntModeV1(world, NOTES.reserveHunt, NOTES.common, spec.seed, {difficulty, hunters, lot: s.lot});
  return {settings: {...s}, islandName, world, onIsland, state, cooldowns: {lame: 0, plasma: 0}};
}

/** Le chasseur joué. */
export const islesNoteModeHunterV1 = (session: IslesNoteModeSessionV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): IslesModeHunterV1 | undefined =>
  session.state.hunters.find(hunter => hunter.id === rules.hunterId);

/** Une cible frappable : unité vivante d'une autre équipe, nid (Contrôle), cœur de foyer (Invasion), chasseur rival (Bataille royale). */
export interface IslesNoteModeTargetV1 { id: string; x: number; z: number; label: string }
export function islesNoteModeTargetsV1(session: IslesNoteModeSessionV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): IslesNoteModeTargetV1[] {
  const me = islesNoteModeHunterV1(session, rules), state = session.state, out: IslesNoteModeTargetV1[] = [];
  if (!me) return out;
  for (const unit of state.units) if (unit.alive && unit.team !== me.team) out.push({id: unit.id, x: unit.x, z: unit.z, label: unit.label});
  if (state.mode === "infection-control") for (const nest of (state as InfectionControlStateV1).nests) if (nest.alive) out.push({id: nest.id, x: nest.x, z: nest.z, label: "nid"});
  if (state.mode === "xeno-invasion") for (const focus of (state as XenoInvasionStateV1).foci) if (focus.status === "actif" && focus.coreHealth > 0) out.push({id: focus.id, x: focus.x, z: focus.z, label: "cœur du foyer"});
  if (state.mode === "battle-royale") for (const rival of state.hunters) if (rival.team !== me.team && islesModeHunterActiveV1(rival)) out.push({id: rival.id, x: rival.x, z: rival.z, label: rival.name});
  return out;
}

/** Touches du joueur pour un pas : direction (-1..1), course, camouflage, armes et action. */
export interface IslesNoteModeKeysV1 { dx: number; dz: number; sprint?: boolean; cloak?: boolean; blade?: boolean; plasma?: boolean; act?: boolean }

/** Fait avancer la partie de `dt` secondes avec les touches du joueur. Le chasseur ne marche que sur le praticable ;
 * une arme frappe la cible la plus proche à sa portée quand elle est prête. À bord (Bataille royale), l'action saute. */
export function stepIslesNoteModeSessionV1(session: IslesNoteModeSessionV1, dt: number, keys: IslesNoteModeKeysV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): void {
  const state = session.state, me = islesNoteModeHunterV1(session, rules);
  if (state.outcome || !me) return;
  for (const id of ["lame", "plasma"] as const) session.cooldowns[id] = Math.max(0, session.cooldowns[id] - dt);
  if (state.mode === "battle-royale" && me.aboard && keys.act) {
    const br = state as BattleRoyaleStateV1;
    chooseBattleRoyaleDropV1(br, me.team, Math.min(1, br.ship.t + 0.001));
  }
  let x = me.x, z = me.z;
  const length = Math.hypot(keys.dx, keys.dz);
  if (length > 0 && islesModeHunterActiveV1(me)) {
    const speed = (keys.sprint ? rules.move.sprint : rules.move.walk) * (keys.cloak ? rules.move.cloakFactor : 1);
    const nx = x + keys.dx / length * speed * dt, nz = z + keys.dz / length * speed * dt;
    if (session.world.walkable(nx, nz)) { x = nx; z = nz; } else if (session.world.walkable(nx, z)) x = nx; else if (session.world.walkable(x, nz)) z = nz;
  }
  const strikes: {targetId: string; damage: number}[] = [];
  if (islesModeHunterActiveV1(me)) for (const id of ["lame", "plasma"] as const) {
    if (!(id === "lame" ? keys.blade : keys.plasma) || session.cooldowns[id] > 0) continue;
    const weapon = rules.strikes[id], at = {x, z};
    const target = islesNoteModeTargetsV1(session, rules).filter(item => islesModeDistanceV1(item, at) <= weapon.reach)
      .sort((a, b) => islesModeDistanceV1(a, at) - islesModeDistanceV1(b, at))[0];
    if (!target) continue;
    session.cooldowns[id] = weapon.period;
    strikes.push({targetId: target.id, damage: weapon.damage});
  }
  const input: IslesModeInputV1 = {[me.id]: {x, z, cloaked: keys.cloak === true, interact: keys.act === true, strikes}};
  if (state.mode === "infection-control") stepInfectionControlV1(state as InfectionControlStateV1, input, dt, session.world, NOTES.infectionControl, NOTES.common);
  else if (state.mode === "xeno-invasion") stepXenoInvasionV1(state as XenoInvasionStateV1, input, dt, session.world, NOTES.xenoInvasion, NOTES.common);
  else if (state.mode === "battle-royale") stepBattleRoyaleV1(state as BattleRoyaleStateV1, input, dt, session.world, NOTES.battleRoyale, NOTES.common);
  else stepReserveHuntModeV1(state as ReserveHuntModeStateV1, input, dt, session.world, NOTES.reserveHunt, NOTES.common);
}

/** Ce que la vue tactique dessine. `tone` : couleur de rôle (moi, allié, rival, ruche, humain, proie, neutre, objectif). */
export interface IslesNoteModeViewV1 {
  bodies: {id: string; x: number; z: number; tone: string; label: string; health: number; dead?: boolean; big?: boolean}[];
  marks: {id: string; x: number; z: number; tone: string; label: string; done?: boolean}[];
  ring: {x: number; z: number; radius: number} | null;
  ship: {fromX: number; fromZ: number; toX: number; toZ: number; x: number; z: number} | null;
  bounds: IslesModeWorldV1["bounds"];
}
export function islesNoteModeViewV1(session: IslesNoteModeSessionV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): IslesNoteModeViewV1 {
  const state = session.state, me = islesNoteModeHunterV1(session, rules), view: IslesNoteModeViewV1 = {bodies: [], marks: [], ring: null, ship: null, bounds: session.world.bounds};
  const unitTone = (team: string) => team === "ruche" || team === "foyer" || team === "horde" ? "ruche" : team === "humains" || team === "escouade" ? "humain" : team === "proie" ? "proie" : team === "survivants" ? "neutre" : "rival";
  for (const unit of state.units) if (unit.alive || unit.keep)
    view.bodies.push({id: unit.id, x: unit.x, z: unit.z, tone: unitTone(unit.team), label: unit.label, health: unit.health / Math.max(1, unit.maxHealth), dead: !unit.alive, big: unit.kind === "queen" || unit.label.includes("maîtresse")});
  for (const hunter of state.hunters) if (!hunter.out && !hunter.aboard)
    view.bodies.push({id: hunter.id, x: hunter.x, z: hunter.z, tone: hunter.id === me?.id ? "moi" : hunter.team === me?.team ? "allie" : "rival", label: hunter.name, health: hunter.health / Math.max(1, hunter.maxHealth), dead: hunter.recovering > 0});
  for (const site of session.world.sites) if (site.kind === "landing") view.marks.push({id: site.id, x: site.x, z: site.z, tone: "neutre", label: site.name});
  if (state.mode === "infection-control") {
    const ic = state as InfectionControlStateV1;
    for (const shelter of ic.shelters) view.marks.push({id: shelter.id, x: shelter.x, z: shelter.z, tone: "objectif", label: shelter.name + (shelter.searched ? (shelter.hive ? " · ruche" : " · vide") : ""), done: shelter.searched});
    for (const nest of ic.nests) if (ic.hive.found) view.marks.push({id: nest.id, x: nest.x, z: nest.z, tone: "ruche", label: "nid", done: !nest.alive});
  } else if (state.mode === "xeno-invasion") {
    for (const focus of (state as XenoInvasionStateV1).foci) view.marks.push({id: focus.id, x: focus.x, z: focus.z, tone: "objectif", label: focus.name + (focus.status === "actif" ? "" : focus.status === "purge" ? " · trophée pris" : " · brûlé"), done: focus.status !== "actif"});
  } else if (state.mode === "battle-royale") {
    const br = state as BattleRoyaleStateV1, at = battleRoyaleShipAtV1(br);
    view.ring = {x: br.ring.x, z: br.ring.z, radius: br.ring.radius};
    if (br.phase === "largage") view.ship = {fromX: br.ship.fromX, fromZ: br.ship.fromZ, toX: br.ship.toX, toZ: br.ship.toZ, x: at.x, z: at.z};
  }
  return view;
}

/** Lignes du HUD : titre, objectif, compteurs du mode, état du chasseur, journal. */
export interface IslesNoteModeHudV1 { title: string; objective: string; lines: string[]; hunter: string; log: string[]; aboard: boolean;
  outcome: {won: boolean; text: string; honor: number; time: number} | null }
export function islesNoteModeHudV1(session: IslesNoteModeSessionV1, rules = ISLES_NOTE_MODE_PLAY_RULES_V1): IslesNoteModeHudV1 {
  const state = session.state, me = islesNoteModeHunterV1(session, rules), label = NOTES.menu.find(item => item.id === session.settings.mode)?.label ?? session.settings.mode;
  const time = (seconds: number) => Math.floor(seconds / 60) + " min " + String(Math.floor(seconds % 60)).padStart(2, "0") + " s";
  let objective = "", lines: string[] = [];
  if (state.mode === "infection-control") {
    const hud = infectionControlHudV1(state as InfectionControlStateV1, NOTES.infectionControl);
    objective = hud.objective; lines = ["Reste " + time(hud.remaining), "Couvée " + hud.brood, "Nids détruits " + hud.nests];
  } else if (state.mode === "xeno-invasion") {
    const hud = xenoInvasionHudV1(state as XenoInvasionStateV1);
    objective = hud.objective; lines = ["Reste " + time(hud.remaining), "Clan " + hud.clan + " · humains " + hud.humans, "Foyers actifs " + hud.open + " · escouades " + hud.squads];
  } else if (state.mode === "battle-royale") {
    const hud = battleRoyaleHudV1(state as BattleRoyaleStateV1, NOTES.battleRoyale);
    objective = hud.objective; lines = ["Équipes en lice " + hud.teamsLeft, "Anneau " + hud.ringRadius + " m · étape " + hud.stage];
  } else {
    const hud = reserveHuntHudV1(state as ReserveHuntModeStateV1);
    objective = hud.objective; lines = ["Reste " + time(hud.remaining), "Quota " + hud.quota + " · proies libres " + hud.free, "Pièce maîtresse : " + hud.alpha + (hud.headStart > 0 ? " · avance " + hud.headStart + " s" : "")];
  }
  const t = rules.texts;
  const hunter = !me ? "" : me.out ? t.out : me.aboard ? t.aboard : me.recovering > 0 ? t.down.replace("{s}", String(Math.ceil(me.recovering)))
    : "Vie " + Math.round(me.health) + " / " + me.maxHealth + " · vies " + (me.lives < 0 ? "illimitées" : me.lives) + " · honneur " + me.honor + " · prises " + me.kills;
  const outcome = state.outcome ? {won: state.outcome.won, text: state.outcome.text, honor: state.outcome.honor, time: state.outcome.time} : null;
  return {title: label + " · " + session.islandName, objective, lines, hunter, log: state.log.slice(-5).map(line => line.text), aboard: me?.aboard === true, outcome};
}

/** Raccourci pour les tests et la recette : l'état de base de la partie. */
export const islesNoteModeStateV1 = (session: IslesNoteModeSessionV1): IslesModeBaseStateV1 => session.state;
