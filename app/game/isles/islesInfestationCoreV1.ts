/** The Isles V1 · cœur du mode « Infestation » (chantier 3, réponses 2 à 19, 24, 33 à 36, 43).
 * Rite de chasse du clan sur une île : le Semeur (engin automatique au sol, création du projet) est largué en
 * capsule, roule et dépose des pontes de plus en plus rapprochées ; l'œuf s'ouvre à l'approche d'un hôte, le
 * parasite bondit, l'hôte porte une larve qui naît, fuit et devient adulte. Le chasseur gagne quand plus rien
 * ne vit et que le Semeur est reparti.
 *
 * Simulation pure : aucun rendu, aucune horloge, aucun `Math.random`. L'état est un objet JSON (sauvegarde et
 * reprise identiques) qui avance en place à partir de sa graine, du pas de temps et d'un monde abstrait
 * (`InfestationWorldV1`). Les règles sont dans app/game/data/islesInfestationV1.json.
 * La ruche (`islesInfestationHive*`) et les formes par ADN (`islesInfestationDna*`) se branchent sur les types
 * exportés ici (créature = id, espèce d'hôte, stade, position) sans que ce fichier dépende des leurs.
 * Les enfants ne sont jamais des hôtes. */
import rulesJson from "../data/islesInfestationV1.json";

/** Niveau de difficulté : œufs par ponte, réserve du Semeur, vies du chasseur. */
export type InfestationDifficultyV1 = "apprenti" | "chasseur" | "ancien";
/** Nature d'un être vivant du monde. Les insectes ne sont jamais des hôtes. */
export type InfestationHostKindV1 = "animal" | "humain" | "yautja" | "insecte";
/** Stade d'une créature née d'un hôte. La reine est posée par le module de ruche. */
export type InfestationStageV1 = "larve" | "adulte" | "reine";
/** Qui déplace une créature : le cœur (comportement minimal) ou un module externe (ruche, joueur du camp créatures). */
export type InfestationDriverV1 = "core" | "external";
/** Phases du Semeur : attente en orbite, chute de la capsule, roulage, ponte, retrait, parti. */
export type InfestationSeederPhaseV1 = "orbit" | "capsule" | "rolling" | "laying" | "retreating" | "gone";
/** Raison de fin de partie. */
export type InfestationEndReasonV1 = "purge" | "chasseur-mort" | "chasseur-eclos" | "ile-submergee";

/** Forme de islesInfestationV1.json (sections lues par le cœur). */
export interface InfestationRulesV1 {
  simulation: {maxStepSeconds: number; senseSeconds: number};
  seeder: {label: string; dropDelaySeconds: number; capsuleSeconds: number; dropTries: number; firstLaySeconds: number; firstIntervalSeconds: number;
    intervalFactor: number; minIntervalSeconds: number; laySeconds: number; rollSpeed: number; arriveRadius: number; roamRadius: number; travelShare: number;
    siteTries: number; baseWeight: number; trafficWeight: number; scatterRadius: number; scatterMinGap: number; scatterTries: number; retreatSeconds: number;
    paces: Record<string, {label: string; intervalFactor: number}>};
  egg: {label: string; health: number; openRadius: number; openSeconds: number; maskDetectRadius: number; honor: number};
  parasite: {label: string; sizeMeters: number; minHostSizeRatio: number; health: number; leapRadius: number; leapReachFactor: number; leapMaxAltitude: number;
    signalSeconds: number; senseRadius: number; crawlSpeed: number; stunSeconds: number; lifeSeconds: number; maskDetectRadius: number; honor: number;
    struggle: {seconds: number; taps: Record<string, number>}};
  gestation: {classes: {id: string; label: string; maxSizeMeters: number | null; seconds: number}[]; hunterSizeMeters: number; maskDetectRadius: number;
    deliver: {honor: number; honorLoss: number};
    extraction: {range: number; hostSeconds: number; selfSeconds: number; selfDamage: number; honor: number; failChance: Record<string, number>}};
  growth: {larva: {label: string; health: number; speed: number; fleeRadius: number; turnSeconds: number; honor: number};
    adult: {label: string; health: number; speed: number; senseRadius: number; attackRange: number; attackSeconds: number; damage: number; wanderFactor: number;
      turnSeconds: number; honor: number};
    queen: {label: string; health: number; honor: number};
    adultSeconds: number[]};
  difficulty: {default: string; levels: Record<string, {label: string; eggsPerLay: number[]; reserveEggs: number; lives: number | null}>};
  settings: {populations: Record<string, {label: string; factor: number}>; weathers: string[]; seasons: string[];
    defaults: {seederPace: string; population: string; hour: number; weather: string; season: string}};
  end: {resinDefeatShare: number; reasons: Record<string, string>};
  texts: Record<string, string>;
}

/** Règles livrées avec le jeu (islesInfestationV1.json). Toutes les fonctions les prennent par défaut. */
export const ISLES_INFESTATION_RULES_V1 = rulesJson as unknown as InfestationRulesV1;

/** Réglages d'une partie (réponse 43) : île, difficulté, rythme du Semeur, population, heure, météo, saison.
 * Le cœur applique la difficulté et le rythme ; population, heure, météo et saison sont conservés pour le monde
 * (voir `infestationPopulationFactorV1`). */
export interface InfestationSettingsV1 {
  islandId: string;
  difficulty: InfestationDifficultyV1;
  seederPace: string;
  population: string;
  hour: number;
  weather: string;
  season: string;
}

/** Un être vivant du monde, vu par l'infestation. `sizeMeters` est sa plus grande dimension ; `altitude` sa hauteur
 * au-dessus du sol ou de l'eau (volants). Marins et volants sont des hôtes comme les autres. */
export interface InfestationHostV1 {
  id: string;
  species: string;
  kind: InfestationHostKindV1;
  sizeMeters: number;
  /** Un enfant n'est jamais ciblé, blessé ni pris. */
  child: boolean;
  alive: boolean;
  x: number;
  z: number;
  altitude?: number;
}

/** Un chasseur (joueur). Plusieurs en salle ; un seul en solo. */
export interface InfestationHunterV1 { id: string; x: number; z: number; alive: boolean }

/** Monde abstrait : tout ce que le cœur demande à la carte et à la vie de l'île. Doit être déterministe. */
export interface InfestationWorldV1 {
  /** Rectangle de l'île jouée, en mètres. Rien ne sort de ce cadre. */
  bounds(): {minX: number; minZ: number; maxX: number; maxZ: number};
  /** Vrai dans un mur, un bâtiment, un obstacle plein : ni œuf, ni engin, ni créature. */
  blocked(x: number, z: number): boolean;
  /** Vrai en eau profonde : ni œuf ni engin ; parasites et créatures y nagent. */
  deepWater(x: number, z: number): boolean;
  /** Densité de passage d'hôtes en ce point (0 = désert). Pondère les lieux de ponte. */
  hostTraffic(x: number, z: number): number;
  /** Êtres vivants dans un rayon (les chasseurs n'en font pas partie). */
  hostsNear(x: number, z: number, radius: number): InfestationHostV1[];
  /** Un être par identifiant ; `null` s'il n'est plus simulé (l'hôte pris continue alors sa gestation hors champ). */
  host(id: string): InfestationHostV1 | null;
  /** Les chasseurs présents. */
  hunters(): InfestationHunterV1[];
  /** Abri le plus proche où fuit une larve (ruche, égout, grotte…). Facultatif. */
  shelterNear?(x: number, z: number): {x: number; z: number} | null;
  /** Part de l'île couverte de résine, de 0 à 1 (module de ruche). Facultatif : voir `infestationSetResinShareV1`. */
  resinShare?(): number;
  /** Ce qui vit encore hors du cœur (œufs de reine non déclarés, etc.) et empêche la victoire. Facultatif. */
  otherLivingCount?(): number;
}

/** Le Semeur. Intouchable : aucune fonction ne permet de le blesser. */
export interface InfestationSeederV1 {
  phase: InfestationSeederPhaseV1;
  x: number; z: number; heading: number;
  /** Secondes avant la fin de la phase (ou avant la prochaine ponte en roulage). */
  timer: number;
  /** Œufs restants. */
  reserve: number;
  /** Pontes déjà déposées. */
  lays: number;
  /** Intervalle en cours entre deux pontes. */
  interval: number;
  targetX: number; targetZ: number;
}

/** Un œuf : dormant, puis en train de s'ouvrir. Il disparaît quand le parasite sort. */
export interface InfestationEggV1 { id: string; x: number; z: number; health: number; state: "dormant" | "opening"; timer: number; lay: number }

/** Un parasite : à l'affût (rampe vers un hôte), en signal (va bondir), agrippé au chasseur, ou étourdi. */
export interface InfestationParasiteV1 {
  id: string; x: number; z: number; health: number;
  state: "lurking" | "signal" | "latched" | "stunned";
  timer: number; age: number;
  targetId: string | null; targetHunter: boolean;
  /** Touches d'arrachage reçues pendant la prise. */
  taps: number;
}

/** Un hôte pris : il porte une larve jusqu'à la naissance. `hunter` vaut vrai si c'est un chasseur. */
export interface InfestationCarrierV1 {
  hostId: string; hunter: boolean; species: string; kind: InfestationHostKindV1; sizeClass: string;
  x: number; z: number; remaining: number; total: number;
}

/** Une créature née d'un hôte : le contrat lu par la ruche et par les formes ADN. */
export interface InfestationCreatureV1 {
  id: string;
  /** Espèce de l'hôte dont elle est née (clé des formes par ADN). */
  hostSpecies: string;
  hostKind: InfestationHostKindV1;
  hostId: string | null;
  stage: InfestationStageV1;
  x: number; z: number; heading: number;
  health: number;
  /** Secondes depuis la naissance. */
  age: number;
  /** Âge de la mue en adulte. */
  adultAt: number;
  driver: InfestationDriverV1;
  /** Délai avant la prochaine frappe (adulte) ; délai avant le prochain changement de cap. */
  attackTimer: number; turnTimer: number;
}

/** Suivi d'un chasseur : vies restantes (`null` = illimité), morts, hors jeu. */
export interface InfestationHunterRecordV1 { lives: number | null; deaths: number; out: boolean }

/** Une extraction au médikit en cours. `hostId` égal à `hunterId` et `self` vrai : le chasseur s'opère lui-même. */
export interface InfestationExtractionV1 { hunterId: string; hostId: string; self: boolean; remaining: number; total: number }

/** Compteurs de partie (classement, honneur, bestiaire). */
export interface InfestationStatsV1 {
  eggsLaid: number; eggsDestroyed: number; parasitesKilled: number; creaturesKilled: number; hostsTaken: number; hostsDelivered: number;
  extractions: number; births: number; honor: number;
}

/** État complet d'une partie. Uniquement des nombres finis, chaînes, booléens, `null`, tableaux et objets : il passe
 * tel quel par `JSON.stringify`. Les modules externes peuvent déplacer une créature qu'ils pilotent en écrivant `x`/`z`. */
export interface InfestationStateV1 {
  version: 1;
  seed: number; rng: number; time: number; senseClock: number; nextId: number;
  settings: InfestationSettingsV1;
  seeder: InfestationSeederV1;
  eggs: InfestationEggV1[];
  parasites: InfestationParasiteV1[];
  carriers: InfestationCarrierV1[];
  creatures: InfestationCreatureV1[];
  hunters: Record<string, InfestationHunterRecordV1>;
  extractions: InfestationExtractionV1[];
  /** Hôtes morts de l'infestation (naissance, délivrance) : jamais repris, même si le monde tarde à les retirer. */
  spentHosts: string[];
  resinShare: number;
  /** False for a nest of the free hunt: the resin never ends the game (absent: the rule `end.resinDefeatShare` holds). */
  resinDefeat?: boolean;
  outcome: {result: "victoire" | "defaite"; reason: InfestationEndReasonV1; at: number} | null;
  stats: InfestationStatsV1;
}

/** Types d'événements émis (les clés de `texts` dans le JSON). */
export type InfestationEventTypeV1 = "capsule" | "landing" | "lay" | "seeder-empty" | "seeder-gone" | "egg-open" | "egg-destroyed" | "hatch" | "signal"
  | "leap-miss" | "latch" | "hunter-grabbed" | "torn-off" | "hunter-implanted" | "parasite-dead" | "host-delivered" | "host-lost" | "extraction-start"
  | "extraction-stop" | "extraction-done" | "extraction-failed" | "birth" | "molt" | "attack" | "creature-dead" | "life-lost" | "outcome";

/** Un événement de simulation : à jouer en son, en image, en HUD et en réseau. `text` est le message joueur en français.
 * `signal` est le court signal sonore qui précède le bond. `birth`, `host-delivered` et `extraction-failed` portent
 * `hostDies` : le monde doit alors tuer l'hôte `hostId`. `attack` porte `damage` pour `hunterId`. */
export interface InfestationEventV1 {
  type: InfestationEventTypeV1;
  at: number; x: number; z: number;
  text: string;
  /** Œuf, parasite ou créature concerné. */
  id?: string;
  hostId?: string;
  hunterId?: string;
  species?: string;
  count?: number;
  honor?: number;
  honorLoss?: number;
  damage?: number;
  hostDies?: boolean;
  reason?: string;
}

/** Cible d'une frappe du chasseur. Le Semeur n'en fait pas partie : il est intouchable. */
export interface InfestationStrikeTargetV1 { kind: "egg" | "parasite" | "creature"; id: string }

/** Un contact du masque (pisteur d'infestation) : œuf, parasite, hôte pris ou créature à portée de détection. */
export interface InfestationMaskContactV1 { kind: "egg" | "parasite" | "carrier" | "creature"; id: string; x: number; z: number; distance: number }

interface Context { state: InfestationStateV1; rules: InfestationRulesV1; world: InfestationWorldV1; hunters: InfestationHunterV1[]; events: InfestationEventV1[] }
interface Target { id: string; hunter: boolean; x: number; z: number; species: string; kind: InfestationHostKindV1; sizeMeters: number }

const HUNTER_SPECIES = "yautja";
/** Écarts de cap essayés, dans l'ordre, quand la route directe est fermée (radians). */
const DETOURS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6];
const far = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

function random(state: {rng: number}): number {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (state: {rng: number}, low: number, high: number) => low + (high - low) * random(state);
const newId = (state: InfestationStateV1, prefix: string) => prefix + (state.nextId++);

function push(state: InfestationStateV1, rules: InfestationRulesV1, events: InfestationEventV1[], type: InfestationEventTypeV1, x: number, z: number,
  more: Partial<InfestationEventV1> = {}): void {
  if (more.honor) state.stats.honor += more.honor;
  events.push({type, at: state.time, x, z, text: rules.texts[type] ?? "", ...more});
}
const emit = (ctx: Context, type: InfestationEventTypeV1, x: number, z: number, more: Partial<InfestationEventV1> = {}) =>
  push(ctx.state, ctx.rules, ctx.events, type, x, z, more);

function inBounds(world: InfestationWorldV1, x: number, z: number): boolean {
  const b = world.bounds();
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
}
/** Sol où poser un œuf ou faire rouler le Semeur : dans l'île, hors mur, hors eau profonde. */
const firmGround = (world: InfestationWorldV1, x: number, z: number) => inBounds(world, x, z) && !world.blocked(x, z) && !world.deepWater(x, z);
/** Lieu où passe un parasite ou une créature : dans l'île, hors mur (ils nagent). */
const openGround = (world: InfestationWorldV1, x: number, z: number) => inBounds(world, x, z) && !world.blocked(x, z);

/** Avance d'une distance vers un cap, en contournant par petits écarts. Rend faux si tout est fermé. */
function advance(world: InfestationWorldV1, body: {x: number; z: number; heading: number}, heading: number, distance: number, swims: boolean): boolean {
  for (const detour of DETOURS) {
    const angle = heading + detour, x = body.x + Math.cos(angle) * distance, z = body.z + Math.sin(angle) * distance;
    if (swims ? openGround(world, x, z) : firmGround(world, x, z)) { body.x = x; body.z = z; body.heading = angle; return true; }
  }
  return false;
}

const levelOf = (state: InfestationStateV1, rules: InfestationRulesV1) => rules.difficulty.levels[state.settings.difficulty] ?? rules.difficulty.levels[rules.difficulty.default];
const paceOf = (state: InfestationStateV1, rules: InfestationRulesV1) => rules.seeder.paces[state.settings.seederPace]?.intervalFactor ?? 1;

/** Complète et valide des réglages : toute valeur inconnue reprend le défaut du JSON ; l'heure est ramenée dans [0, 24[. */
export function infestationSettingsV1(partial: Partial<InfestationSettingsV1> = {}, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationSettingsV1 {
  const d = rules.settings.defaults, hour = Number.isFinite(partial.hour) ? Number(partial.hour) : d.hour;
  return {
    islandId: typeof partial.islandId === "string" ? partial.islandId : "",
    difficulty: (partial.difficulty && rules.difficulty.levels[partial.difficulty] ? partial.difficulty : rules.difficulty.default) as InfestationDifficultyV1,
    seederPace: partial.seederPace && rules.seeder.paces[partial.seederPace] ? partial.seederPace : d.seederPace,
    population: partial.population && rules.settings.populations[partial.population] ? partial.population : d.population,
    hour: ((hour % 24) + 24) % 24,
    weather: partial.weather && rules.settings.weathers.includes(partial.weather) ? partial.weather : d.weather,
    season: partial.season && rules.settings.seasons.includes(partial.season) ? partial.season : d.season,
  };
}

/** Facteur de population choisi dans les réglages : à appliquer par le monde à la densité de faune et d'habitants. */
export function infestationPopulationFactorV1(state: InfestationStateV1, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): number {
  return rules.settings.populations[state.settings.population]?.factor ?? 1;
}

/** Durée de gestation selon la taille de l'hôte (40 s petit, 90 s humain, 3 min gros dans le JSON). */
export function infestationGestationV1(sizeMeters: number, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): {sizeClass: string; seconds: number} {
  const classes = rules.gestation.classes, found = classes.find(item => item.maxSizeMeters === null || sizeMeters <= item.maxSizeMeters) ?? classes[classes.length - 1];
  return {sizeClass: found.id, seconds: found.seconds};
}

/** Vrai si cet être peut recevoir un parasite : vivant, ni enfant, ni insecte, ni deux fois plus petit que le parasite.
 * Les enfants sont exclus sans exception. */
export function infestationHostEligibleV1(host: InfestationHostV1, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): boolean {
  if (host.child) return false;
  return host.alive && host.kind !== "insecte" && host.sizeMeters > rules.parasite.sizeMeters * rules.parasite.minHostSizeRatio;
}

function hostFree(state: InfestationStateV1, rules: InfestationRulesV1, host: InfestationHostV1): boolean {
  return infestationHostEligibleV1(host, rules) && !state.spentHosts.includes(host.id) && !state.carriers.some(item => !item.hunter && item.hostId === host.id);
}
function hunterFree(state: InfestationStateV1, hunter: InfestationHunterV1): boolean {
  return hunter.alive && !state.hunters[hunter.id]?.out && !state.carriers.some(item => item.hunter && item.hostId === hunter.id)
    && !state.parasites.some(item => item.state === "latched" && item.targetId === hunter.id);
}
const hostTarget = (host: InfestationHostV1): Target => ({id: host.id, hunter: false, x: host.x, z: host.z, species: host.species, kind: host.kind, sizeMeters: host.sizeMeters});
const hunterTarget = (ctx: Context, hunter: InfestationHunterV1): Target =>
  ({id: hunter.id, hunter: true, x: hunter.x, z: hunter.z, species: HUNTER_SPECIES, kind: "yautja", sizeMeters: ctx.rules.gestation.hunterSizeMeters});

/** Hôte libre le plus proche dans un rayon, chasseurs compris ; à égalité, le plus petit identifiant (déterminisme). */
function nearestTarget(ctx: Context, x: number, z: number, radius: number): Target | null {
  let best: Target | null = null, bestAt = Infinity;
  const consider = (target: Target) => {
    const at = far(x, z, target.x, target.z);
    if (at <= radius && (at < bestAt || (at === bestAt && best !== null && target.id < best.id))) { best = target; bestAt = at; }
  };
  for (const host of ctx.world.hostsNear(x, z, radius)) if ((host.altitude ?? 0) <= ctx.rules.parasite.leapMaxAltitude && hostFree(ctx.state, ctx.rules, host)) consider(hostTarget(host));
  for (const hunter of ctx.hunters) if (hunterFree(ctx.state, hunter)) consider(hunterTarget(ctx, hunter));
  return best;
}

/** Retrouve la cible d'un parasite ; `null` si elle n'est plus un hôte possible. */
function findTarget(ctx: Context, id: string, isHunter: boolean): Target | null {
  if (isHunter) {
    const hunter = ctx.hunters.find(item => item.id === id);
    return hunter && hunterFree(ctx.state, hunter) ? hunterTarget(ctx, hunter) : null;
  }
  const host = ctx.world.host(id);
  return host && (host.altitude ?? 0) <= ctx.rules.parasite.leapMaxAltitude && hostFree(ctx.state, ctx.rules, host) ? hostTarget(host) : null;
}

function addEgg(state: InfestationStateV1, rules: InfestationRulesV1, x: number, z: number): InfestationEggV1 {
  const egg: InfestationEggV1 = {id: newId(state, "oeuf-"), x, z, health: rules.egg.health, state: "dormant", timer: 0, lay: state.seeder.lays};
  state.eggs.push(egg); state.stats.eggsLaid++;
  return egg;
}

function addCreature(state: InfestationStateV1, rules: InfestationRulesV1, spec: {hostSpecies: string; hostKind: InfestationHostKindV1; hostId: string | null; stage: InfestationStageV1;
  x: number; z: number; driver: InfestationDriverV1}): InfestationCreatureV1 {
  const [low, high] = rules.growth.adultSeconds, grown = spec.stage !== "larve";
  const health = spec.stage === "reine" ? rules.growth.queen.health : grown ? rules.growth.adult.health : rules.growth.larva.health;
  const creature: InfestationCreatureV1 = {id: newId(state, "creature-"), hostSpecies: spec.hostSpecies, hostKind: spec.hostKind, hostId: spec.hostId, stage: spec.stage,
    x: spec.x, z: spec.z, heading: between(state, 0, Math.PI * 2), health, age: 0, adultAt: grown ? 0 : between(state, low, high), driver: spec.driver, attackTimer: 0, turnTimer: 0};
  state.creatures.push(creature);
  return creature;
}

/** Tire un point de sol ferme au hasard dans l'île. */
function randomFirmPoint(state: InfestationStateV1, world: InfestationWorldV1, tries: number): {x: number; z: number} | null {
  const b = world.bounds();
  for (let i = 0; i < tries; i++) {
    const x = between(state, b.minX, b.maxX), z = between(state, b.minZ, b.maxZ);
    if (firmGround(world, x, z)) return {x, z};
  }
  return null;
}

/** Crée une partie. Le point de chute de la capsule est tiré au hasard sur un sol ferme de l'île (ni mur ni eau profonde).
 * @throws si le monde n'offre aucun sol ferme. */
export function createInfestationV1(settings: Partial<InfestationSettingsV1>, seed: number, world: InfestationWorldV1,
  rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationStateV1 {
  const state: InfestationStateV1 = {
    version: 1, seed: seed >>> 0, rng: seed >>> 0, time: 0, senseClock: 0, nextId: 1,
    settings: infestationSettingsV1(settings, rules),
    seeder: {phase: "orbit", x: 0, z: 0, heading: 0, timer: rules.seeder.dropDelaySeconds, reserve: 0, lays: 0, interval: 0, targetX: 0, targetZ: 0},
    eggs: [], parasites: [], carriers: [], creatures: [], hunters: {}, extractions: [], spentHosts: [], resinShare: 0, outcome: null,
    stats: {eggsLaid: 0, eggsDestroyed: 0, parasitesKilled: 0, creaturesKilled: 0, hostsTaken: 0, hostsDelivered: 0, extractions: 0, births: 0, honor: 0},
  };
  const drop = randomFirmPoint(state, world, rules.seeder.dropTries);
  if (!drop) throw new Error("Infestation : aucun sol ferme où larguer le Semeur sur cette île.");
  Object.assign(state.seeder, {x: drop.x, z: drop.z, targetX: drop.x, targetZ: drop.z, reserve: levelOf(state, rules).reserveEggs});
  return state;
}

function hunterRecord(state: InfestationStateV1, rules: InfestationRulesV1, id: string): InfestationHunterRecordV1 {
  return state.hunters[id] ??= {lives: levelOf(state, rules).lives, deaths: 0, out: false};
}

function finish(state: InfestationStateV1, rules: InfestationRulesV1, events: InfestationEventV1[], result: "victoire" | "defaite", reason: InfestationEndReasonV1, x: number, z: number): void {
  if (state.outcome) return;
  state.outcome = {result, reason, at: state.time};
  events.push({type: "outcome", at: state.time, x, z, text: rules.end.reasons[reason] ?? rules.texts.outcome ?? "", reason});
}

/** Défaite quand tous les chasseurs connus sont hors jeu. */
function checkHuntersOut(state: InfestationStateV1, rules: InfestationRulesV1, events: InfestationEventV1[], reason: InfestationEndReasonV1, x: number, z: number): void {
  const records = Object.values(state.hunters);
  if (records.length > 0 && records.every(item => item.out)) finish(state, rules, events, "defaite", reason, x, z);
}

/** Lieu de la prochaine ponte : hasard pondéré par le passage d'hôtes, à portée de roulage, jamais en eau profonde ni dans un mur. */
function chooseLaySite(ctx: Context): void {
  const {state, rules, world} = ctx, s = rules.seeder, seeder = state.seeder;
  const reach = Math.min(s.roamRadius, s.rollSpeed * seeder.timer * s.travelShare);
  const sites: {x: number; z: number; weight: number}[] = [];
  let total = 0;
  for (let i = 0; i < s.siteTries; i++) {
    const angle = between(state, 0, Math.PI * 2), radius = reach * Math.sqrt(random(state));
    const x = seeder.x + Math.cos(angle) * radius, z = seeder.z + Math.sin(angle) * radius;
    if (!firmGround(world, x, z)) continue;
    const weight = s.baseWeight + s.trafficWeight * Math.max(0, world.hostTraffic(x, z));
    if (weight > 0) { sites.push({x, z, weight}); total += weight; }
  }
  let pick = random(state) * total, chosen = sites[sites.length - 1] ?? {x: seeder.x, z: seeder.z};
  for (const site of sites) { pick -= site.weight; if (pick <= 0) { chosen = site; break; } }
  seeder.targetX = chosen.x; seeder.targetZ = chosen.z;
}

/** Dépose une ponte autour du Semeur : 3 à 6 œufs selon la difficulté, dans la limite de la réserve. */
function layEggs(ctx: Context): void {
  const {state, rules, world} = ctx, s = rules.seeder, seeder = state.seeder, [low, high] = levelOf(state, rules).eggsPerLay;
  const count = Math.min(seeder.reserve, low + Math.floor(random(state) * (high - low + 1)));
  const laid: InfestationEggV1[] = [];
  for (let i = 0; i < count; i++) {
    let x = seeder.x, z = seeder.z;
    for (let attempt = 0; attempt < s.scatterTries; attempt++) {
      const angle = between(state, 0, Math.PI * 2), radius = s.scatterRadius * Math.sqrt(random(state));
      const px = seeder.x + Math.cos(angle) * radius, pz = seeder.z + Math.sin(angle) * radius;
      if (firmGround(world, px, pz) && laid.every(egg => far(egg.x, egg.z, px, pz) >= s.scatterMinGap)) { x = px; z = pz; break; }
    }
    laid.push(addEgg(state, rules, x, z));
  }
  seeder.reserve -= count; seeder.lays++;
  emit(ctx, "lay", seeder.x, seeder.z, {count, id: laid[0]?.id});
}

function stepSeeder(ctx: Context, dt: number): void {
  const {state, rules, world} = ctx, s = rules.seeder, seeder = state.seeder;
  if (seeder.phase === "gone") return;
  seeder.timer -= dt;
  if (seeder.phase === "rolling") {
    const gap = far(seeder.x, seeder.z, seeder.targetX, seeder.targetZ);
    if (gap > s.arriveRadius) advance(world, seeder, Math.atan2(seeder.targetZ - seeder.z, seeder.targetX - seeder.x), Math.min(gap, s.rollSpeed * dt), false);
  }
  if (seeder.timer > 0) return;
  if (seeder.phase === "orbit") { seeder.phase = "capsule"; seeder.timer = s.capsuleSeconds; emit(ctx, "capsule", seeder.x, seeder.z); }
  else if (seeder.phase === "capsule") {
    seeder.phase = "rolling"; seeder.timer = s.firstLaySeconds * paceOf(state, rules);
    emit(ctx, "landing", seeder.x, seeder.z); chooseLaySite(ctx);
  } else if (seeder.phase === "rolling") { seeder.phase = "laying"; seeder.timer = s.laySeconds; }
  else if (seeder.phase === "laying") {
    layEggs(ctx);
    if (seeder.reserve <= 0) { seeder.phase = "retreating"; seeder.timer = s.retreatSeconds; emit(ctx, "seeder-empty", seeder.x, seeder.z); return; }
    // Pontes de plus en plus rapprochées : l'intervalle se resserre à chaque ponte, jusqu'à un plancher.
    seeder.interval = Math.max(s.minIntervalSeconds, s.firstIntervalSeconds * Math.pow(s.intervalFactor, seeder.lays - 1)) * paceOf(state, rules);
    seeder.phase = "rolling"; seeder.timer = seeder.interval; chooseLaySite(ctx);
  } else { seeder.phase = "gone"; seeder.timer = 0; emit(ctx, "seeder-gone", seeder.x, seeder.z); }
}

function stepEggs(ctx: Context, dt: number, sense: boolean): void {
  const {state, rules} = ctx;
  for (const egg of [...state.eggs]) {
    if (egg.state === "dormant") {
      if (sense && nearestTarget(ctx, egg.x, egg.z, rules.egg.openRadius)) { egg.state = "opening"; egg.timer = rules.egg.openSeconds; emit(ctx, "egg-open", egg.x, egg.z, {id: egg.id}); }
      continue;
    }
    egg.timer -= dt;
    if (egg.timer > 0) continue;
    state.eggs.splice(state.eggs.indexOf(egg), 1);
    const parasite: InfestationParasiteV1 = {id: newId(state, "parasite-"), x: egg.x, z: egg.z, health: rules.parasite.health, state: "lurking", timer: 0, age: 0,
      targetId: null, targetHunter: false, taps: 0};
    state.parasites.push(parasite);
    emit(ctx, "hatch", egg.x, egg.z, {id: parasite.id});
  }
}

function implant(ctx: Context, parasite: InfestationParasiteV1, target: Target): void {
  const {state, rules} = ctx, gestation = infestationGestationV1(target.sizeMeters, rules);
  state.parasites.splice(state.parasites.indexOf(parasite), 1);
  state.carriers.push({hostId: target.id, hunter: target.hunter, species: target.species, kind: target.kind, sizeClass: gestation.sizeClass, x: target.x, z: target.z,
    remaining: gestation.seconds, total: gestation.seconds});
  if (target.hunter) emit(ctx, "hunter-implanted", target.x, target.z, {id: parasite.id, hunterId: target.id, species: target.species});
  else { state.stats.hostsTaken++; emit(ctx, "latch", target.x, target.z, {id: parasite.id, hostId: target.id, species: target.species}); }
}

function stepParasites(ctx: Context, dt: number, sense: boolean): void {
  const {state, rules, world} = ctx, p = rules.parasite;
  for (const parasite of [...state.parasites]) {
    parasite.age += dt;
    if (parasite.state === "latched") {
      const hunter = ctx.hunters.find(item => item.id === parasite.targetId);
      if (!hunter || !hunter.alive) { parasite.state = "stunned"; parasite.timer = p.stunSeconds; parasite.targetId = null; continue; }
      parasite.x = hunter.x; parasite.z = hunter.z; parasite.timer -= dt;
      if (parasite.timer <= 0) implant(ctx, parasite, hunterTarget(ctx, hunter));
      continue;
    }
    if (parasite.age >= p.lifeSeconds) {
      state.parasites.splice(state.parasites.indexOf(parasite), 1);
      emit(ctx, "parasite-dead", parasite.x, parasite.z, {id: parasite.id, reason: "epuise"});
      continue;
    }
    if (parasite.state === "stunned") { parasite.timer -= dt; if (parasite.timer <= 0) parasite.state = "lurking"; continue; }
    let target = parasite.targetId ? findTarget(ctx, parasite.targetId, parasite.targetHunter) : null;
    if (parasite.state === "signal") {
      parasite.timer -= dt;
      if (parasite.timer > 0) continue;
      // Le bond : il porte un peu plus loin que la distance de déclenchement ; hors de portée, le parasite retombe étourdi.
      if (target && far(parasite.x, parasite.z, target.x, target.z) <= p.leapRadius * p.leapReachFactor) {
        if (!target.hunter) { implant(ctx, parasite, target); continue; }
        parasite.state = "latched"; parasite.timer = p.struggle.seconds; parasite.taps = 0; parasite.x = target.x; parasite.z = target.z;
        hunterRecord(state, rules, target.id);
        emit(ctx, "hunter-grabbed", target.x, target.z, {id: parasite.id, hunterId: target.id});
        continue;
      }
      if (target) {
        const body = {x: parasite.x, z: parasite.z, heading: 0};
        if (advance(world, body, Math.atan2(target.z - parasite.z, target.x - parasite.x), p.leapRadius, true)) { parasite.x = body.x; parasite.z = body.z; }
      }
      parasite.state = "stunned"; parasite.timer = p.stunSeconds;
      emit(ctx, "leap-miss", parasite.x, parasite.z, {id: parasite.id});
      continue;
    }
    if (!target && sense) {
      target = nearestTarget(ctx, parasite.x, parasite.z, p.senseRadius);
      parasite.targetId = target ? target.id : null; parasite.targetHunter = target ? target.hunter : false;
    } else if (!target) parasite.targetId = null;
    if (!target) continue;
    const gap = far(parasite.x, parasite.z, target.x, target.z);
    if (gap <= p.leapRadius) {
      parasite.state = "signal"; parasite.timer = p.signalSeconds;
      emit(ctx, "signal", parasite.x, parasite.z, {id: parasite.id, ...(target.hunter ? {hunterId: target.id} : {hostId: target.id})});
    } else if (gap > p.senseRadius) parasite.targetId = null;
    else {
      const body = {x: parasite.x, z: parasite.z, heading: 0};
      if (advance(world, body, Math.atan2(target.z - parasite.z, target.x - parasite.x), Math.min(gap, p.crawlSpeed * dt), true)) { parasite.x = body.x; parasite.z = body.z; }
    }
  }
}

/** Naissance : une larve perce son hôte (qui en meurt) et fuit. */
function birth(state: InfestationStateV1, rules: InfestationRulesV1, events: InfestationEventV1[], carrier: InfestationCarrierV1, type: "birth" | "extraction-failed"): void {
  state.carriers.splice(state.carriers.indexOf(carrier), 1);
  state.extractions = state.extractions.filter(item => !(item.hostId === carrier.hostId && item.self === carrier.hunter));
  if (!carrier.hunter) state.spentHosts.push(carrier.hostId);
  const creature = addCreature(state, rules, {hostSpecies: carrier.species, hostKind: carrier.kind, hostId: carrier.hostId, stage: "larve", x: carrier.x, z: carrier.z, driver: "core"});
  state.stats.births++;
  push(state, rules, events, type, carrier.x, carrier.z, {id: creature.id, species: carrier.species, hostDies: true,
    ...(carrier.hunter ? {hunterId: carrier.hostId} : {hostId: carrier.hostId})});
}

function stepExtractions(ctx: Context, dt: number): void {
  const {state, rules} = ctx, x = rules.gestation.extraction;
  for (const extraction of [...state.extractions]) {
    const hunter = ctx.hunters.find(item => item.id === extraction.hunterId);
    const carrier = state.carriers.find(item => item.hostId === extraction.hostId && item.hunter === extraction.self);
    if (!carrier) { state.extractions.splice(state.extractions.indexOf(extraction), 1); continue; }
    const grabbed = state.parasites.some(item => item.state === "latched" && item.targetId === extraction.hunterId);
    if (!hunter || !hunter.alive || grabbed || (!extraction.self && far(hunter.x, hunter.z, carrier.x, carrier.z) > x.range)) {
      state.extractions.splice(state.extractions.indexOf(extraction), 1);
      emit(ctx, "extraction-stop", carrier.x, carrier.z, {hunterId: extraction.hunterId, hostId: extraction.hostId});
      continue;
    }
    extraction.remaining -= dt;
    if (extraction.remaining > 0) continue;
    state.extractions.splice(state.extractions.indexOf(extraction), 1);
    // Le risque : sur un hôte, l'extraction peut échouer (la larve perce) ; sur soi, elle coûte de la vie.
    if (!extraction.self && random(state) < (x.failChance[state.settings.difficulty] ?? 0)) { birth(state, rules, ctx.events, carrier, "extraction-failed"); continue; }
    state.carriers.splice(state.carriers.indexOf(carrier), 1);
    state.stats.extractions++;
    emit(ctx, "extraction-done", carrier.x, carrier.z, {hunterId: extraction.hunterId, hostId: extraction.hostId, species: carrier.species, honor: x.honor,
      ...(extraction.self ? {damage: x.selfDamage} : {})});
  }
}

function stepCarriers(ctx: Context, dt: number): void {
  const {state, rules, world} = ctx;
  for (const carrier of [...state.carriers]) {
    if (carrier.hunter) {
      const hunter = ctx.hunters.find(item => item.id === carrier.hostId);
      if (hunter) { carrier.x = hunter.x; carrier.z = hunter.z; }
    } else {
      const host = world.host(carrier.hostId);
      if (host && !host.alive) {
        // L'hôte est mort par une autre main : la larve meurt avec lui.
        state.carriers.splice(state.carriers.indexOf(carrier), 1);
        state.extractions = state.extractions.filter(item => item.self || item.hostId !== carrier.hostId);
        state.spentHosts.push(carrier.hostId);
        emit(ctx, "host-lost", carrier.x, carrier.z, {hostId: carrier.hostId, species: carrier.species});
        continue;
      }
      if (host) { carrier.x = host.x; carrier.z = host.z; }
    }
    carrier.remaining -= dt;
    if (carrier.remaining > 0) continue;
    birth(state, rules, ctx.events, carrier, "birth");
    if (carrier.hunter) {
      hunterRecord(state, rules, carrier.hostId).out = true;
      checkHuntersOut(state, rules, ctx.events, "chasseur-eclos", carrier.x, carrier.z);
    }
  }
}

function nearestHunter(ctx: Context, x: number, z: number, radius: number): InfestationHunterV1 | null {
  let best: InfestationHunterV1 | null = null, bestAt = radius;
  for (const hunter of ctx.hunters) {
    if (!hunter.alive || ctx.state.hunters[hunter.id]?.out) continue;
    const at = far(x, z, hunter.x, hunter.z);
    if (at <= bestAt) { best = hunter; bestAt = at; }
  }
  return best;
}

function wander(ctx: Context, creature: InfestationCreatureV1, speed: number, turnSeconds: number, dt: number): void {
  creature.turnTimer -= dt;
  if (creature.turnTimer <= 0) { creature.turnTimer = turnSeconds; creature.heading = between(ctx.state, 0, Math.PI * 2); }
  if (!advance(ctx.world, creature, creature.heading, speed * dt, true)) creature.turnTimer = 0;
}

function stepCreatures(ctx: Context, dt: number): void {
  const {state, rules, world} = ctx, g = rules.growth;
  for (const creature of state.creatures) {
    creature.age += dt;
    if (creature.stage === "larve" && creature.age >= creature.adultAt) {
      creature.stage = "adulte"; creature.health = g.adult.health; creature.attackTimer = g.adult.attackSeconds;
      emit(ctx, "molt", creature.x, creature.z, {id: creature.id, species: creature.hostSpecies});
    }
    if (creature.driver !== "core" || creature.stage === "reine") continue;
    if (creature.stage === "larve") {
      // La larve fuit le chasseur ; sinon elle gagne l'abri le plus proche ; sinon elle erre.
      const threat = nearestHunter(ctx, creature.x, creature.z, g.larva.fleeRadius), shelter = threat ? null : world.shelterNear?.(creature.x, creature.z) ?? null;
      if (threat) advance(world, creature, Math.atan2(creature.z - threat.z, creature.x - threat.x), g.larva.speed * dt, true);
      else if (shelter) {
        const gap = far(creature.x, creature.z, shelter.x, shelter.z);
        if (gap > 0) advance(world, creature, Math.atan2(shelter.z - creature.z, shelter.x - creature.x), Math.min(gap, g.larva.speed * dt), true);
      } else wander(ctx, creature, g.larva.speed, g.larva.turnSeconds, dt);
      continue;
    }
    creature.attackTimer = Math.max(0, creature.attackTimer - dt);
    const prey = nearestHunter(ctx, creature.x, creature.z, g.adult.senseRadius);
    if (!prey) { wander(ctx, creature, g.adult.speed * g.adult.wanderFactor, g.adult.turnSeconds, dt); continue; }
    const gap = far(creature.x, creature.z, prey.x, prey.z);
    if (gap > g.adult.attackRange) advance(world, creature, Math.atan2(prey.z - creature.z, prey.x - creature.x), Math.min(gap - g.adult.attackRange * 0.5, g.adult.speed * dt), true);
    else if (creature.attackTimer <= 0) {
      creature.attackTimer = g.adult.attackSeconds;
      emit(ctx, "attack", prey.x, prey.z, {id: creature.id, hunterId: prey.id, damage: g.adult.damage});
    }
  }
}

/** Ce qui vit encore de l'infestation dans l'état : œufs, parasites, hôtes pris (larve à naître), larves, adultes, reines. */
export function infestationLivingCountV1(state: InfestationStateV1): {eggs: number; parasites: number; carriers: number; larvae: number; adults: number; queens: number; total: number} {
  const stage = (wanted: InfestationStageV1) => state.creatures.filter(item => item.stage === wanted).length;
  const count = {eggs: state.eggs.length, parasites: state.parasites.length, carriers: state.carriers.length, larvae: stage("larve"), adults: stage("adulte"), queens: stage("reine")};
  return {...count, total: count.eggs + count.parasites + count.carriers + count.larvae + count.adults + count.queens};
}

function checkOutcome(ctx: Context): void {
  const {state, rules, world} = ctx, seeder = state.seeder;
  if (state.outcome) return;
  if (state.resinDefeat !== false && state.resinShare >= rules.end.resinDefeatShare) { finish(state, rules, ctx.events, "defaite", "ile-submergee", seeder.x, seeder.z); return; }
  if (seeder.phase === "gone" && infestationLivingCountV1(state).total === 0 && (world.otherLivingCount?.() ?? 0) === 0)
    finish(state, rules, ctx.events, "victoire", "purge", seeder.x, seeder.z);
}

/** Avance la partie de `dt` secondes et rend les événements émis, dans l'ordre. Un grand `dt` (simulation hors champ,
 * accélérée) est découpé en pas de `simulation.maxStepSeconds`. Sans effet une fois la partie finie.
 * Déterministe : même état, mêmes pas et même monde donnent le même résultat, avant comme après une sauvegarde. */
export function stepInfestationV1(state: InfestationStateV1, dt: number, world: InfestationWorldV1, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [];
  if (!Number.isFinite(dt) || dt <= 0) return events;
  const ctx: Context = {state, rules, world, hunters: world.hunters(), events};
  for (const hunter of ctx.hunters) hunterRecord(state, rules, hunter.id);
  let left = dt;
  while (left > 1e-9 && !state.outcome) {
    const step = Math.min(left, rules.simulation.maxStepSeconds);
    left -= step;
    state.time += step;
    const share = world.resinShare?.();
    if (share !== undefined && Number.isFinite(share)) state.resinShare = Math.min(1, Math.max(0, share));
    state.senseClock += step;
    const sense = state.senseClock >= rules.simulation.senseSeconds;
    if (sense) state.senseClock %= rules.simulation.senseSeconds;
    stepSeeder(ctx, step);
    stepEggs(ctx, step, sense);
    stepParasites(ctx, step, sense);
    stepExtractions(ctx, step);
    stepCarriers(ctx, step);
    stepCreatures(ctx, step);
    checkOutcome(ctx);
  }
  return events;
}

/** Alias du contrat d'interface : `stepInfestation(state, dt, world)`. */
export const stepInfestation = stepInfestationV1;

/** Frappe du chasseur sur un œuf, un parasite ou une créature. Rend les événements (destruction, mort, honneur).
 * Un parasite agrippé qu'on tue libère le chasseur. Le Semeur ne peut pas être visé. */
export function infestationStrikeV1(state: InfestationStateV1, target: InfestationStrikeTargetV1, damage: number, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [];
  if (state.outcome || !(damage > 0)) return events;
  if (target.kind === "egg") {
    const egg = state.eggs.find(item => item.id === target.id);
    if (egg && (egg.health -= damage) <= 0) {
      state.eggs.splice(state.eggs.indexOf(egg), 1); state.stats.eggsDestroyed++;
      push(state, rules, events, "egg-destroyed", egg.x, egg.z, {id: egg.id, honor: rules.egg.honor});
    }
  } else if (target.kind === "parasite") {
    const parasite = state.parasites.find(item => item.id === target.id);
    if (parasite && (parasite.health -= damage) <= 0) {
      state.parasites.splice(state.parasites.indexOf(parasite), 1); state.stats.parasitesKilled++;
      push(state, rules, events, "parasite-dead", parasite.x, parasite.z, {id: parasite.id, honor: rules.parasite.honor, reason: "tue"});
    }
  } else {
    const creature = state.creatures.find(item => item.id === target.id);
    if (creature && (creature.health -= damage) <= 0) {
      state.creatures.splice(state.creatures.indexOf(creature), 1); state.stats.creaturesKilled++;
      const honor = creature.stage === "reine" ? rules.growth.queen.honor : creature.stage === "adulte" ? rules.growth.adult.honor : rules.growth.larva.honor;
      push(state, rules, events, "creature-dead", creature.x, creature.z, {id: creature.id, species: creature.hostSpecies, honor, reason: creature.stage});
    }
  }
  return events;
}

/** Une touche d'arrachage du chasseur pris par un parasite. Au nombre de touches voulu par la difficulté, avant la fin
 * du délai, le parasite est arraché et retombe étourdi. Sans effet si le chasseur n'est pas pris. */
export function infestationStruggleV1(state: InfestationStateV1, hunterId: string, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [], parasite = state.parasites.find(item => item.state === "latched" && item.targetId === hunterId);
  if (state.outcome || !parasite) return events;
  parasite.taps++;
  if (parasite.taps >= (rules.parasite.struggle.taps[state.settings.difficulty] ?? 1)) {
    parasite.state = "stunned"; parasite.timer = rules.parasite.stunSeconds; parasite.targetId = null; parasite.taps = 0;
    push(state, rules, events, "torn-off", parasite.x, parasite.z, {id: parasite.id, hunterId});
  }
  return events;
}

/** Avancement de l'arrachage d'un chasseur pris, pour le HUD : touches faites, touches voulues, secondes restantes. `null` s'il n'est pas pris. */
export function infestationGrabV1(state: InfestationStateV1, hunterId: string, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): {parasiteId: string; taps: number; needed: number; remaining: number} | null {
  const parasite = state.parasites.find(item => item.state === "latched" && item.targetId === hunterId);
  return parasite ? {parasiteId: parasite.id, taps: parasite.taps, needed: rules.parasite.struggle.taps[state.settings.difficulty] ?? 1, remaining: Math.max(0, parasite.timer)} : null;
}

/** Achève un hôte pris : délivrance, sans perte d'honneur. La larve meurt avec lui ; le monde doit tuer l'hôte (`hostDies`).
 * Ne s'applique pas à un chasseur. */
export function infestationDeliverHostV1(state: InfestationStateV1, hostId: string, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [], carrier = state.carriers.find(item => !item.hunter && item.hostId === hostId);
  if (state.outcome || !carrier) return events;
  state.carriers.splice(state.carriers.indexOf(carrier), 1);
  state.extractions = state.extractions.filter(item => item.self || item.hostId !== hostId);
  state.spentHosts.push(hostId); state.stats.hostsDelivered++;
  push(state, rules, events, "host-delivered", carrier.x, carrier.z, {hostId, species: carrier.species, hostDies: true, honor: rules.gestation.deliver.honor,
    honorLoss: rules.gestation.deliver.honorLoss});
  return events;
}

/** Commence une extraction au médikit : sur un hôte pris à portée, ou sur soi (`hostId` = `hunterId`). Longue : elle
 * avance dans `stepInfestationV1` tant que le chasseur reste à portée, vivant et libre. Risquée : sur un hôte elle peut
 * échouer (la larve perce), sur soi elle coûte de la vie (`damage` de l'événement `extraction-done`).
 * L'appelant vérifie qu'un médikit est disponible et le consomme quand `ok` est vrai.
 * `reason` : `fini`, `aucune-larve`, `pris`, `deja-en-cours`, `trop-loin`. */
export function infestationBeginExtractionV1(state: InfestationStateV1, hunter: InfestationHunterV1, hostId: string,
  rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): {ok: boolean; reason: string; events: InfestationEventV1[]} {
  const events: InfestationEventV1[] = [], x = rules.gestation.extraction, refuse = (reason: string) => ({ok: false, reason, events});
  if (state.outcome) return refuse("fini");
  const self = hostId === hunter.id && state.carriers.some(item => item.hunter && item.hostId === hostId);
  const carrier = state.carriers.find(item => item.hostId === hostId && item.hunter === self);
  if (!carrier || !hunter.alive) return refuse("aucune-larve");
  if (state.parasites.some(item => item.state === "latched" && item.targetId === hunter.id)) return refuse("pris");
  if (state.extractions.some(item => item.hunterId === hunter.id || (item.hostId === hostId && item.self === self))) return refuse("deja-en-cours");
  if (!self && far(hunter.x, hunter.z, carrier.x, carrier.z) > x.range) return refuse("trop-loin");
  const total = self ? x.selfSeconds : x.hostSeconds;
  state.extractions.push({hunterId: hunter.id, hostId, self, remaining: total, total});
  push(state, rules, events, "extraction-start", carrier.x, carrier.z, {hunterId: hunter.id, hostId});
  return {ok: true, reason: "", events};
}

/** Interrompt l'extraction d'un chasseur (il bouge, il est frappé, il renonce). Le médikit est perdu. */
export function infestationInterruptExtractionV1(state: InfestationStateV1, hunterId: string, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [], extraction = state.extractions.find(item => item.hunterId === hunterId);
  if (!extraction) return events;
  state.extractions.splice(state.extractions.indexOf(extraction), 1);
  const carrier = state.carriers.find(item => item.hostId === extraction.hostId && item.hunter === extraction.self);
  push(state, rules, events, "extraction-stop", carrier?.x ?? 0, carrier?.z ?? 0, {hunterId, hostId: extraction.hostId});
  return events;
}

/** Signale la mort d'un chasseur (sa vie est tenue par l'appelant). Retire une vie selon la difficulté (illimité, 3, 1) ;
 * à la dernière, il est hors jeu, et la partie est perdue quand tous le sont. Un parasite agrippé retombe ; une larve
 * portée naît du corps. */
export function infestationHunterDiedV1(state: InfestationStateV1, hunter: {id: string; x: number; z: number}, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEventV1[] {
  const events: InfestationEventV1[] = [];
  if (state.outcome) return events;
  const record = hunterRecord(state, rules, hunter.id);
  if (record.out) return events;
  record.deaths++;
  for (const parasite of state.parasites) if (parasite.state === "latched" && parasite.targetId === hunter.id) {
    parasite.state = "stunned"; parasite.timer = rules.parasite.stunSeconds; parasite.targetId = null; parasite.taps = 0;
  }
  state.extractions = state.extractions.filter(item => item.hunterId !== hunter.id);
  const carrier = state.carriers.find(item => item.hunter && item.hostId === hunter.id);
  if (carrier) { carrier.x = hunter.x; carrier.z = hunter.z; birth(state, rules, events, carrier, "birth"); }
  if (record.lives !== null) record.lives = Math.max(0, record.lives - 1);
  if (record.lives === 0) { record.out = true; checkHuntersOut(state, rules, events, "chasseur-mort", hunter.x, hunter.z); }
  if (!record.out) push(state, rules, events, "life-lost", hunter.x, hunter.z, {hunterId: hunter.id, ...(record.lives === null ? {} : {count: record.lives})});
  return events;
}

/** Fixe la part de l'île couverte de résine (0 à 1) quand le monde n'expose pas `resinShare()`. La défaite « île
 * submergée » est constatée au pas suivant, au seuil `end.resinDefeatShare`. */
export function infestationSetResinShareV1(state: InfestationStateV1, share: number): void {
  if (Number.isFinite(share)) state.resinShare = Math.min(1, Math.max(0, share));
}

/** Ajoute un œuf hors ponte du Semeur (ponte d'une reine, module de ruche). Rend `null` hors sol ferme. */
export function infestationSpawnEggV1(state: InfestationStateV1, world: InfestationWorldV1, x: number, z: number, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationEggV1 | null {
  return state.outcome || !firmGround(world, x, z) ? null : addEgg(state, rules, x, z);
}

/** Ajoute une créature (module de ruche, événement de campagne). `driver` vaut `external` si un autre module la pilote. */
export function infestationSpawnCreatureV1(state: InfestationStateV1, spec: {hostSpecies: string; hostKind: InfestationHostKindV1; stage: InfestationStageV1; x: number; z: number;
  driver?: InfestationDriverV1}, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationCreatureV1 {
  return addCreature(state, rules, {...spec, hostId: null, driver: spec.driver ?? "core"});
}

/** Confie une créature à un module externe (`external`) ou la rend au cœur (`core`). Rend faux si elle n'existe pas. */
export function infestationSetDriverV1(state: InfestationStateV1, creatureId: string, driver: InfestationDriverV1): boolean {
  const creature = state.creatures.find(item => item.id === creatureId);
  if (creature) creature.driver = driver;
  return Boolean(creature);
}

/** Change le stade d'une créature (mue en reine décidée par la ruche) et lui donne la vie de ce stade. Rend faux si elle n'existe pas. */
export function infestationSetStageV1(state: InfestationStateV1, creatureId: string, stage: InfestationStageV1, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): boolean {
  const creature = state.creatures.find(item => item.id === creatureId);
  if (!creature) return false;
  creature.stage = stage;
  creature.health = stage === "reine" ? rules.growth.queen.health : stage === "adulte" ? rules.growth.adult.health : rules.growth.larva.health;
  if (stage !== "larve") creature.adultAt = Math.min(creature.adultAt, creature.age);
  return true;
}

/** Contacts du masque autour d'un point : œufs, parasites, hôtes pris et créatures dans leur rayon de détection, du plus
 * proche au plus loin. Un œuf ne se trouve qu'ainsi. */
export function infestationMaskContactsV1(state: InfestationStateV1, at: {x: number; z: number}, rules: InfestationRulesV1 = ISLES_INFESTATION_RULES_V1): InfestationMaskContactV1[] {
  const contacts: InfestationMaskContactV1[] = [];
  const add = (kind: InfestationMaskContactV1["kind"], id: string, x: number, z: number, radius: number) => {
    const distance = far(at.x, at.z, x, z);
    if (distance <= radius) contacts.push({kind, id, x, z, distance});
  };
  for (const egg of state.eggs) add("egg", egg.id, egg.x, egg.z, rules.egg.maskDetectRadius);
  for (const parasite of state.parasites) add("parasite", parasite.id, parasite.x, parasite.z, rules.parasite.maskDetectRadius);
  for (const carrier of state.carriers) if (!carrier.hunter) add("carrier", carrier.hostId, carrier.x, carrier.z, rules.gestation.maskDetectRadius);
  for (const creature of state.creatures) add("creature", creature.id, creature.x, creature.z, rules.gestation.maskDetectRadius);
  return contacts.sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : 1));
}

function assertFinite(value: unknown, path: string): void {
  if (typeof value === "number") { if (!Number.isFinite(value)) throw new Error("Infestation : valeur non finie dans l'état (" + path + ")."); }
  else if (Array.isArray(value)) value.forEach((item, index) => assertFinite(item, path + "[" + index + "]"));
  else if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) assertFinite(item, path + "." + key);
}

/** Sérialise l'état en JSON (sauvegarde entre deux séances). @throws si l'état porte un nombre non fini. */
export function serializeInfestationV1(state: InfestationStateV1): string {
  assertFinite(state, "state");
  return JSON.stringify(state);
}

/** Relit un état sauvegardé (texte JSON ou objet déjà lu). La partie reprend exactement où elle s'était arrêtée.
 * @throws si la sauvegarde n'est pas un état d'Infestation de version 1. */
export function restoreInfestationV1(saved: string | unknown): InfestationStateV1 {
  const raw = (typeof saved === "string" ? JSON.parse(saved) : JSON.parse(JSON.stringify(saved))) as Partial<InfestationStateV1> | null;
  const lists: (keyof InfestationStateV1)[] = ["eggs", "parasites", "carriers", "creatures", "extractions", "spentHosts"];
  const numbers: (keyof InfestationStateV1)[] = ["seed", "rng", "time", "senseClock", "nextId", "resinShare"];
  const sound = raw !== null && typeof raw === "object" && raw.version === 1 && lists.every(key => Array.isArray(raw[key]))
    && numbers.every(key => Number.isFinite(raw[key])) && [raw.settings, raw.seeder, raw.hunters, raw.stats].every(item => item !== null && typeof item === "object");
  if (!sound) throw new Error("Infestation : sauvegarde illisible ou d'une autre version.");
  assertFinite(raw, "state");
  return raw as InfestationStateV1;
}
