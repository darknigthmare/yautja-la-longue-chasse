/** The Isles V1 · socle commun des modes des notes (ISLES_ARCHIPEL_ZONES section 19.1, fiche ISLES_MODES_NOTES_20261213).
 * Infection Control, Xeno invasion, BR Mode et Reserve Hunt partagent ce noyau : un monde abstrait (des sites et une
 * question « peut-on marcher ici ? »), des chasseurs dont la scène fournit la position et les coups, des unités menées
 * par les règles, un journal, des événements pour la scène et un état sérialisable. Rien ici ne lit l'horloge ni
 * `Math.random` : le temps vient de `dt`, le hasard d'un générateur mulberry32 gardé dans l'état et semé à la création.
 * Les valeurs de jeu viennent de app/game/data/islesNoteModesV1.json. */

/** Un point au sol, en mètres. */
export interface IslesModePointV1 { x: number; z: number }

/** Genre d'un site du monde : abri (égout, grotte, sous-sol), débarquement (port, piste, route d'accès), lieu habité,
 * sortie de l'île, point de largage, cache. */
export type IslesModeSiteKindV1 = "shelter" | "landing" | "settlement" | "exit" | "drop" | "cache";

/** Un lieu nommé du monde que les modes savent utiliser. */
export interface IslesModeSiteV1 extends IslesModePointV1 { id: string; kind: IslesModeSiteKindV1; name: string }

/** Le monde vu par les modes. L'intégrateur le construit depuis la carte de l'île ; les tests depuis un terrain plat. */
export interface IslesModeWorldV1 {
  bounds: {minX: number; minZ: number; maxX: number; maxZ: number};
  /** Vrai si un corps peut se tenir en ce point. */
  walkable(x: number, z: number): boolean;
  sites: IslesModeSiteV1[];
  /** Prochain point à viser pour aller de `from` à `to` (recherche de chemin de la carte). Absent : ligne droite. */
  waypoint?(from: IslesModePointV1, to: IslesModePointV1): IslesModePointV1;
}

/** Réglage de difficulté d'un mode. `lives` : nombre de vies par chasseur, -1 pour illimité. */
export interface IslesModeDifficultyV1 { label: string; lives: number; enemyHealth: number; enemyDamage: number }

/** Pilote automatique d'un chasseur : alliés menés par le jeu, équipes adverses du BR Mode, simulations longues. */
export interface IslesModeBotRulesV1 { speed: number; damage: number; reach: number; period: number; sight: number }

/** Règles communes des chasseurs. */
export interface IslesModeHunterRulesV1 {
  health: number;
  /** Secondes hors de combat après une chute quand il reste une vie. */
  respawnSeconds: number;
  /** Facteur appliqué à la vue d'un adversaire quand le chasseur est camouflé (0 à 1). */
  cloakSightFactor: number;
  /** Santé ennemie ajoutée par chasseur au-delà du premier (0,5 = +50 % par chasseur). */
  groupHealthPerHunter: number;
  bot: IslesModeBotRulesV1;
}

/** Fiche d'une unité menée par les règles. */
export interface IslesModeUnitRulesV1 { label: string; health: number; speed: number; damage: number; reach: number; sight: number; period: number; honor: number }

/** Section commune du fichier de données. */
export interface IslesModeCommonRulesV1 {
  defaultDifficulty: string;
  difficulties: Record<string, IslesModeDifficultyV1>;
  hunter: IslesModeHunterRulesV1;
  /** Lignes gardées dans le journal. */
  logLines: number;
}

/** Entrée du menu pour un mode des notes. */
export interface IslesNoteModeMenuV1 { id: string; label: string; tagline: string; players: string; minutes: string; start: string }

/** Un chasseur inscrit à la partie. `x`/`z` : point de départ. `ai` : mené par les règles (BR Mode). */
export interface IslesModeHunterSeatV1 { id: string; name: string; x: number; z: number; team?: string; ai?: boolean }

/** Un chasseur dans l'état d'un mode. */
export interface IslesModeHunterV1 {
  id: string; name: string; team: string; ai: boolean;
  x: number; z: number; cloaked: boolean;
  health: number; maxHealth: number;
  /** Vies restantes ; -1 : illimité. */
  lives: number;
  /** Secondes avant le retour au combat ; 0 quand il est debout. */
  recovering: number;
  /** Hors de la partie : plus de vie. */
  out: boolean;
  /** Encore à bord du vaisseau (BR Mode) : ni cible, ni tireur. */
  aboard: boolean;
  /** Attente avant le prochain coup du pilote automatique. */
  cooldown: number;
  honor: number; kills: number; downs: number;
}

/** Une unité menée par les règles : créature, humain, proie. */
export interface IslesModeUnitV1 {
  id: string; kind: string; team: string; label: string;
  x: number; z: number;
  health: number; maxHealth: number;
  speed: number; damage: number; reach: number; sight: number; period: number; cooldown: number;
  honor: number; alive: boolean;
  /** Point d'attache, et rayon au-delà duquel l'unité ne poursuit pas (0 : sans attache). */
  homeX: number; homeZ: number; leash: number;
  /** But de marche propre au mode, étape du comportement et minuterie libre. */
  goalX: number; goalZ: number; stage: number; wait: number;
  /** Lien propre au mode : nid, foyer, escouade, meute. */
  tag: string;
  /** Garder le corps dans l'état après la mort (trophée à prendre). */
  keep: boolean;
}

/** Ce que la scène doit montrer ou faire entendre ; la liste est vidée au début de chaque pas. */
export interface IslesModeEventV1 { type: string; id?: string; by?: string; x?: number; z?: number; value?: number; text?: string }

/** Ligne du classement de fin. */
export interface IslesModeRankV1 { id: string; name: string; team: string; honor: number; kills: number; downs: number }

/** Fin de partie. `kind` nomme la raison (propre à chaque mode), `text` la phrase affichée. */
export interface IslesModeOutcomeV1 { won: boolean; kind: string; text: string; honor: number; time: number; ranking: IslesModeRankV1[] }

/** Champs communs de l'état d'un mode. Tout est fait de nombres, chaînes, booléens, tableaux et objets simples. */
export interface IslesModeBaseStateV1 {
  version: 1; mode: string; seed: number; rng: number; time: number; nextId: number;
  difficulty: string;
  hunters: IslesModeHunterV1[];
  units: IslesModeUnitV1[];
  log: {at: number; text: string}[];
  events: IslesModeEventV1[];
  outcome: IslesModeOutcomeV1 | null;
}

/** Ce que la scène fournit pour un chasseur à chaque pas : où il est, s'il est camouflé, les coups que ses armes ont
 * portés (la scène juge la portée et les dégâts de l'arsenal) et s'il tient la touche d'action. */
export interface IslesModeHunterInputV1 {
  x: number; z: number; cloaked?: boolean;
  strikes?: {targetId: string; damage: number}[];
  interact?: boolean;
}

/** Entrées d'un pas, par identifiant de chasseur. Un chasseur absent de la table garde sa position. */
export type IslesModeInputV1 = Record<string, IslesModeHunterInputV1 | undefined>;

/** Un coup validé pour ce pas. */
export interface IslesModeStrikeV1 { hunter: IslesModeHunterV1; targetId: string; damage: number }

/** Valeur suivante dans [0, 1) du générateur gardé dans `holder.rng` (mulberry32). */
export function islesModeRandomV1(holder: {rng: number}): number {
  let t = (holder.rng = (holder.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Distance au sol entre deux points. */
export const islesModeDistanceV1 = (a: IslesModePointV1, b: IslesModePointV1): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Ajoute une ligne au journal. */
export function islesModeSayV1(state: IslesModeBaseStateV1, text: string, lines = 60): void {
  state.log.push({at: Math.round(state.time * 10) / 10, text});
  while (state.log.length > lines) state.log.shift();
}

/** Monde plat et sans obstacle, carré de `size` mètres : prototypes, tests et simulations longues. */
export function createIslesModeFlatWorldV1(size: number, sites: IslesModeSiteV1[]): IslesModeWorldV1 {
  return {bounds: {minX: 0, minZ: 0, maxX: size, maxZ: size}, sites, walkable: (x, z) => x >= 0 && z >= 0 && x <= size && z <= size};
}

/** Sites d'un genre, dans l'ordre du monde. */
export const islesModeSitesV1 = (world: IslesModeWorldV1, kind: IslesModeSiteKindV1): IslesModeSiteV1[] => world.sites.filter(site => site.kind === kind);

/** Point praticable tiré au sort : dans le rectangle du monde, ou à moins de `radius` de `near` quand il est donné. */
export function islesModeSpotV1(world: IslesModeWorldV1, holder: {rng: number}, near?: IslesModePointV1, radius = 0): IslesModePointV1 {
  const b = world.bounds;
  for (let attempt = 0; attempt < 24; attempt++) {
    let x: number, z: number;
    if (near) {
      const angle = islesModeRandomV1(holder) * Math.PI * 2, reach = Math.sqrt(islesModeRandomV1(holder)) * radius;
      x = near.x + Math.cos(angle) * reach; z = near.z + Math.sin(angle) * reach;
    } else { x = b.minX + islesModeRandomV1(holder) * (b.maxX - b.minX); z = b.minZ + islesModeRandomV1(holder) * (b.maxZ - b.minZ); }
    x = Math.min(b.maxX, Math.max(b.minX, x)); z = Math.min(b.maxZ, Math.max(b.minZ, z));
    if (world.walkable(x, z)) return {x, z};
  }
  return near ? {x: near.x, z: near.z} : {x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2};
}

/** Tire `count` éléments distincts d'une liste (mélange de Fisher-Yates sur une copie). */
export function islesModePickV1<T>(items: readonly T[], count: number, holder: {rng: number}): T[] {
  const pool = items.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(islesModeRandomV1(holder) * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, Math.max(0, count));
}

/** Avance un corps vers une cible à `speed` m/s ; glisse le long d'un obstacle. Renvoie la distance qui reste. */
export function moveIslesModeTowardV1(body: IslesModePointV1, target: IslesModePointV1, speed: number, dt: number, world: IslesModeWorldV1): number {
  const total = islesModeDistanceV1(body, target);
  if (total < 1e-6 || speed <= 0 || dt <= 0) return total;
  const aim = world.waypoint?.(body, target) ?? target, span = islesModeDistanceV1(body, aim);
  if (span < 1e-6) return total;
  const step = Math.min(span, speed * dt), nx = body.x + (aim.x - body.x) / span * step, nz = body.z + (aim.z - body.z) / span * step;
  if (world.walkable(nx, nz)) { body.x = nx; body.z = nz; }
  else if (world.walkable(nx, body.z)) body.x = nx;
  else if (world.walkable(body.x, nz)) body.z = nz;
  return islesModeDistanceV1(body, target);
}

/** Difficulté demandée, ou celle par défaut si l'identifiant est inconnu. */
export function islesModeDifficultyV1(common: IslesModeCommonRulesV1, id?: string): {id: string; rules: IslesModeDifficultyV1} {
  const key = id && common.difficulties[id] ? id : common.defaultDifficulty;
  return {id: key, rules: common.difficulties[key]};
}

/** Facteur de santé ennemie pour un groupe de `hunters` chasseurs à cette difficulté. */
export function islesModeHealthScaleV1(common: IslesModeCommonRulesV1, difficulty: IslesModeDifficultyV1, hunters: number): number {
  return difficulty.enemyHealth * (1 + Math.max(0, hunters - 1) * common.hunter.groupHealthPerHunter);
}

/** État de base d'un mode, chasseurs inscrits. `lives` remplace les vies de la difficulté (BR Mode : une seule). */
export function createIslesModeBaseV1(mode: string, seed: number, common: IslesModeCommonRulesV1, difficultyId: string | undefined,
  seats: readonly IslesModeHunterSeatV1[], lives?: number): IslesModeBaseStateV1 {
  if (!seats.length) throw new Error("Un mode des Îles demande au moins un chasseur.");
  const difficulty = islesModeDifficultyV1(common, difficultyId);
  return {
    version: 1, mode, seed: seed >>> 0, rng: seed >>> 0, time: 0, nextId: 1, difficulty: difficulty.id,
    hunters: seats.map(seat => ({id: seat.id, name: seat.name, team: seat.team ?? "clan", ai: seat.ai === true, x: seat.x, z: seat.z, cloaked: false,
      health: common.hunter.health, maxHealth: common.hunter.health, lives: lives ?? difficulty.rules.lives, recovering: 0, out: false, aboard: false,
      cooldown: 0, honor: 0, kills: 0, downs: 0})),
    units: [], log: [], events: [], outcome: null,
  };
}

/** Crée une unité depuis sa fiche et l'ajoute à l'état. `health` et `damage` : facteurs de difficulté. */
export function spawnIslesModeUnitV1(state: IslesModeBaseStateV1, kind: string, team: string, rules: IslesModeUnitRulesV1, at: IslesModePointV1,
  scale: {health?: number; damage?: number} = {}, more: Partial<IslesModeUnitV1> = {}): IslesModeUnitV1 {
  const health = Math.max(1, Math.round(rules.health * (scale.health ?? 1)));
  const unit: IslesModeUnitV1 = {id: kind + "-" + state.nextId++, kind, team, label: rules.label, x: at.x, z: at.z, health, maxHealth: health,
    speed: rules.speed, damage: rules.damage * (scale.damage ?? 1), reach: rules.reach, sight: rules.sight, period: rules.period, cooldown: 0,
    honor: rules.honor, alive: true, homeX: at.x, homeZ: at.z, leash: 0, goalX: at.x, goalZ: at.z, stage: 0, wait: 0, tag: "", keep: false, ...more};
  state.units.push(unit);
  return unit;
}

/** Vrai si le chasseur est debout, en jeu et descendu du vaisseau. */
export const islesModeHunterActiveV1 = (hunter: IslesModeHunterV1): boolean => !hunter.out && !hunter.aboard && hunter.recovering <= 0;

/** Vrai si une unité qui voit à `sight` mètres perçoit ce chasseur (le camouflage raccourcit la vue adverse). */
export function islesModePerceivesV1(from: IslesModePointV1, sight: number, hunter: IslesModeHunterV1, rules: IslesModeHunterRulesV1): boolean {
  return islesModeHunterActiveV1(hunter) && islesModeDistanceV1(from, hunter) <= sight * (hunter.cloaked ? rules.cloakSightFactor : 1);
}

/** Début d'un pas : vide les événements, avance le temps, place les chasseurs joués, relève ceux qui ont récupéré.
 * Renvoie les coups des chasseurs debout ; les dégâts non finis ou négatifs sont écartés. */
export function beginIslesModeStepV1(state: IslesModeBaseStateV1, input: IslesModeInputV1, dt: number): IslesModeStrikeV1[] {
  state.events = [];
  state.time += dt;
  const strikes: IslesModeStrikeV1[] = [];
  for (const hunter of state.hunters) {
    if (hunter.out) continue;
    const entry = hunter.ai ? undefined : input[hunter.id];
    if (entry && !hunter.aboard && Number.isFinite(entry.x) && Number.isFinite(entry.z)) { hunter.x = entry.x; hunter.z = entry.z; hunter.cloaked = entry.cloaked === true; }
    hunter.cooldown = Math.max(0, hunter.cooldown - dt);
    if (hunter.recovering > 0) {
      hunter.recovering = Math.max(0, hunter.recovering - dt);
      if (hunter.recovering === 0) { hunter.health = hunter.maxHealth; state.events.push({type: "hunter-back", id: hunter.id, x: hunter.x, z: hunter.z}); islesModeSayV1(state, hunter.name + " reprend la chasse."); }
      continue;
    }
    if (hunter.aboard || !entry?.strikes) continue;
    for (const strike of entry.strikes) if (Number.isFinite(strike.damage) && strike.damage > 0) strikes.push({hunter, targetId: strike.targetId, damage: strike.damage});
  }
  return strikes;
}

/** Vrai si le chasseur tient la touche d'action ce pas-ci et peut agir. */
export const islesModeInteractsV1 = (hunter: IslesModeHunterV1, input: IslesModeInputV1): boolean =>
  islesModeHunterActiveV1(hunter) && !hunter.ai && input[hunter.id]?.interact === true;

/** Blesse un chasseur. À zéro, il perd une vie : il récupère s'il lui en reste, sinon il sort de la partie.
 * Renvoie vrai s'il est tombé. */
export function hurtIslesModeHunterV1(state: IslesModeBaseStateV1, hunter: IslesModeHunterV1, damage: number, rules: IslesModeHunterRulesV1, cause: string): boolean {
  if (!islesModeHunterActiveV1(hunter) || damage <= 0) return false;
  hunter.health = Math.max(0, hunter.health - damage);
  state.events.push({type: "hunter-hit", id: hunter.id, value: damage, x: hunter.x, z: hunter.z});
  if (hunter.health > 0) return false;
  hunter.downs++;
  if (hunter.lives > 0) hunter.lives--;
  if (hunter.lives === 0) { hunter.out = true; islesModeSayV1(state, hunter.name + " tombe : " + cause + "."); }
  else { hunter.recovering = rules.respawnSeconds; islesModeSayV1(state, hunter.name + " tombe (" + cause + ") et se replie pour panser ses plaies."); }
  state.events.push({type: hunter.out ? "hunter-out" : "hunter-down", id: hunter.id, x: hunter.x, z: hunter.z, text: cause});
  return true;
}

/** Blesse une unité ; crédite le chasseur qui la tue. Renvoie vrai si elle meurt de ce coup. */
export function hurtIslesModeUnitV1(state: IslesModeBaseStateV1, unit: IslesModeUnitV1, damage: number, by?: IslesModeHunterV1, award = true): boolean {
  if (!unit.alive || damage <= 0) return false;
  unit.health = Math.max(0, unit.health - damage);
  if (unit.health > 0) return false;
  unit.alive = false;
  if (by) { by.kills++; if (award) by.honor += unit.honor; }
  state.events.push({type: "unit-dead", id: unit.id, by: by?.id, x: unit.x, z: unit.z, text: unit.kind});
  return true;
}

/** Ce qu'une unité peut prendre pour cible : un chasseur ou une autre unité. */
export type IslesModeFoeV1 = {hunter: IslesModeHunterV1; unit?: undefined} | {unit: IslesModeUnitV1; hunter?: undefined};

/** L'adversaire le plus proche que l'unité perçoit (et qui tient dans son attache), ou null. */
export function islesModeNearestFoeV1(state: IslesModeBaseStateV1, unit: IslesModeUnitV1, rules: IslesModeHunterRulesV1,
  hostileUnit: (other: IslesModeUnitV1) => boolean, hostileHunter: (hunter: IslesModeHunterV1) => boolean): IslesModeFoeV1 | null {
  let best: IslesModeFoeV1 | null = null, bestDistance = Infinity;
  const home = {x: unit.homeX, z: unit.homeZ};
  const inLeash = (point: IslesModePointV1) => unit.leash <= 0 || islesModeDistanceV1(home, point) <= unit.leash;
  for (const hunter of state.hunters) {
    if (!hostileHunter(hunter) || !islesModePerceivesV1(unit, unit.sight, hunter, rules) || !inLeash(hunter)) continue;
    const d = islesModeDistanceV1(unit, hunter);
    if (d < bestDistance) { best = {hunter}; bestDistance = d; }
  }
  for (const other of state.units) {
    if (other === unit || !other.alive || !hostileUnit(other) || !inLeash(other)) continue;
    const d = islesModeDistanceV1(unit, other);
    if (d <= unit.sight && d < bestDistance) { best = {unit: other}; bestDistance = d; }
  }
  return best;
}

/** Fait combattre une unité : elle marche sur l'adversaire le plus proche et frappe à portée. Sans adversaire, elle
 * ne bouge pas et la fonction renvoie faux : au mode de décider de sa marche. */
export function engageIslesModeUnitV1(state: IslesModeBaseStateV1, unit: IslesModeUnitV1, dt: number, world: IslesModeWorldV1, rules: IslesModeHunterRulesV1,
  hostileUnit: (other: IslesModeUnitV1) => boolean, hostileHunter: (hunter: IslesModeHunterV1) => boolean): boolean {
  unit.cooldown = Math.max(0, unit.cooldown - dt);
  const foe = islesModeNearestFoeV1(state, unit, rules, hostileUnit, hostileHunter);
  if (!foe) return false;
  const target = foe.hunter ?? foe.unit;
  let d = islesModeDistanceV1(unit, target);
  if (d > unit.reach) d = moveIslesModeTowardV1(unit, target, unit.speed, dt, world);
  if (d <= unit.reach && unit.cooldown <= 0) {
    unit.cooldown = unit.period;
    if (foe.hunter) hurtIslesModeHunterV1(state, foe.hunter, unit.damage, rules, unit.label);
    else hurtIslesModeUnitV1(state, foe.unit, unit.damage);
  }
  return true;
}

/** Retire de l'état les unités mortes dont le corps ne sert plus. */
export function sweepIslesModeUnitsV1(state: IslesModeBaseStateV1): void {
  if (state.units.some(unit => !unit.alive && !unit.keep)) state.units = state.units.filter(unit => unit.alive || unit.keep);
}

/** Classement des chasseurs : honneur, puis mises à mort, puis moins de chutes, puis identifiant. */
export function islesModeRankingV1(state: IslesModeBaseStateV1): IslesModeRankV1[] {
  return state.hunters.map(h => ({id: h.id, name: h.name, team: h.team, honor: Math.round(h.honor), kills: h.kills, downs: h.downs}))
    .sort((a, b) => b.honor - a.honor || b.kills - a.kills || a.downs - b.downs || (a.id < b.id ? -1 : 1));
}

/** Clôt la partie (une seule fois) et l'écrit au journal. */
export function endIslesModeV1(state: IslesModeBaseStateV1, won: boolean, kind: string, text: string, honor: number): void {
  if (state.outcome) return;
  state.outcome = {won, kind, text, honor: Math.round(honor), time: Math.round(state.time * 10) / 10, ranking: islesModeRankingV1(state)};
  state.events.push({type: won ? "victory" : "defeat", text: kind});
  islesModeSayV1(state, text);
}

/** Vrai si plus aucun chasseur joué n'est en jeu. */
export const islesModeAllOutV1 = (state: IslesModeBaseStateV1, team?: string): boolean =>
  state.hunters.filter(h => team === undefined || h.team === team).every(h => h.out);

/** Entrée d'un chasseur mené par le pilote automatique : il marche vers `target` et frappe `targetId` à portée.
 * Modifie `hunter.cooldown` (cadence du pilote). Sert aux alliés menés par le jeu et aux simulations longues. */
export function islesModeBotInputV1(hunter: IslesModeHunterV1, target: IslesModePointV1 | null, targetId: string | null, dt: number, bot: IslesModeBotRulesV1,
  world: IslesModeWorldV1, more: {interact?: boolean; cloaked?: boolean} = {}): IslesModeHunterInputV1 {
  const at = {x: hunter.x, z: hunter.z}, input: IslesModeHunterInputV1 = {x: at.x, z: at.z, cloaked: more.cloaked === true, interact: more.interact === true};
  if (!target || !islesModeHunterActiveV1(hunter)) return input;
  let d = islesModeDistanceV1(at, target);
  if (d > bot.reach * 0.8) d = moveIslesModeTowardV1(at, target, bot.speed, dt, world);
  input.x = at.x; input.z = at.z;
  if (targetId && d <= bot.reach && hunter.cooldown <= 0) { hunter.cooldown = bot.period; input.strikes = [{targetId, damage: bot.damage}]; }
  return input;
}

/** Texte de sauvegarde d'un état de mode. Les événements, transitoires, ne sont pas gardés. */
export function serializeIslesModeV1(state: IslesModeBaseStateV1): string {
  return JSON.stringify({...state, events: []});
}

function finiteDeep(value: unknown, depth = 0): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value !== "object" || depth > 12) return false;
  return (Array.isArray(value) ? value : Object.values(value as Record<string, unknown>)).every(item => finiteDeep(item, depth + 1));
}

/** Relit un texte de sauvegarde. Renvoie null s'il n'est pas un état du mode attendu : mauvaise version, mauvais
 * mode, structure incomplète (`keys` : champs propres au mode qui doivent être présents) ou nombre non fini. */
export function restoreIslesModeV1<T extends IslesModeBaseStateV1>(text: string, mode: T["mode"], keys: readonly string[] = []): T | null {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const state = raw as Record<string, unknown>;
  if (state.version !== 1 || state.mode !== mode || typeof state.rng !== "number" || typeof state.time !== "number" || typeof state.nextId !== "number") return null;
  if (!Array.isArray(state.hunters) || !state.hunters.length || !Array.isArray(state.units) || !Array.isArray(state.log)) return null;
  if (keys.some(key => state[key] === undefined) || !finiteDeep(state)) return null;
  state.events = [];
  return state as unknown as T;
}
