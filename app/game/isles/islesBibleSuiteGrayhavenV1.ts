/**
 * The Isles V1 · Bible suite, Grayhaven: the activities of the ruins and the visible judgement of Vash'Tar
 * (docs/campagne/ISLES_GRAYHAVEN_FICHES_20261122.md, sections 2, 6 and 7.3; decisions of 13 December 2026, section E;
 * numbers and reasons: docs/campagne/ISLES_SUITE_GRAYHAVEN_20261213.md).
 *
 * - Help the Restés (repeatable, a cooldown in hours of the world per help): bring water to Agnès, light Benedict's station,
 *   drive the scavengers off the Pikes' rooftop garden. The Bible asks for help *unseen*: seen by a Resté, the help is still
 *   done but gives no object of 2003 and less honour.
 * - Mara's black market (repeatable, after I-GH-06 if Mara was spared): objects of 2003 and goods against trophies; the price
 *   follows the hunter's honour, how he judged Mara (spared or honoured) and whether she saw the lantern of Vash'Tar lit.
 * - Three scavenger camps (once each): armed scavengers and a home-made armoured vehicle; the camp of the hospital is Mara's
 *   crew and withdraws if she was spared before it was cleared. Only adults, only the type `charognard`: nobody under age is
 *   ever placed in an encounter (`islesSuiteGrayhavenValidateV1`).
 * - The harbour festival (once per year of the game): the night of 14 August of the game calendar, the Restés light lanterns
 *   on the market square; combat is forbidden on the island while it lasts.
 * - The visible judgement: the altar of Verdant (mark, mask, engraving) and the lantern of Vash'Tar, read from the flags
 *   `vashtarAltarMark` and `harbourFeastLantern` and the sentence; and the reactions of the people who can perceive them.
 * - The cause of the lantern (decision of the 2nd series, 13 December 2026): after the sentence keeps the name, the hunter
 *   brings the child's drawing of 2003 (trace 20) back to Agnès (hold G at her window, unseen). Agnès finds it; only then
 *   does she hang the extra lantern on the square. She never learns the sentence: she perceives the drawing come back.
 *
 * Pure and deterministic: the world tells each step what happened (hour of the world, hunter, people brought down, who saw
 * him); the only draws come from the seed. All values of play live in the rules object (ISLES_SUITE_GRAYHAVEN_RULES_V1),
 * injected into every function.
 */

/** A point placed by hand: metres from the centre of a zone of the archipelago. */
export interface IslesSuiteGrayhavenSpotV1 { zone: string; offset: [number, number]; radius: number }

/** An object of 2003 (kind `objet-2003`, the gift Mara can be honoured with in I-GH-06). */
export interface IslesSuiteGrayhavenObjectV1 { id: string; label: string; kind: string }

/** What an activity gives; phase 2 maps it onto the effects of islesBibleRuntimeV1. */
export interface IslesSuiteGrayhavenRewardV1 {
  honor: number; items: IslesSuiteGrayhavenObjectV1[]; components: number; fragments: number;
  flags: string[]; codex: string[]; revealMap: string[];
}

/** A help to the Restés: `hold` keeps G for its seconds at the spot; `clear` brings down scavengers sent at the spot. */
export interface IslesSuiteGrayhavenHelpRuleV1 extends IslesSuiteGrayhavenSpotV1 {
  id: string; label: string; resident: string[]; prompt: string; done: string;
  kind: "hold" | "clear"; seconds: number;
  /** For `clear`: armed scavengers drawn between these two counts, placed around the spot. */
  scavengers: [number, number];
}

export interface IslesSuiteGrayhavenCampRuleV1 extends IslesSuiteGrayhavenSpotV1 {
  id: string; label: string; text: string; type: string; armed: number; vehicles: number; vehicleLabel: string;
  /** Mara's own people: they leave the camp if she was spared before it was cleared. */
  maraCrew: boolean; withdrawn: string;
  reward: IslesSuiteGrayhavenRewardV1;
}

export interface IslesSuiteGrayhavenOfferV1 {
  id: string; label: string; baseTrophies: number; cooldownHours: number;
  /** `object`: the next object of 2003 of the pool; `goods`: the reward as written; once: never sold again. */
  gives: "object" | "goods"; reward: IslesSuiteGrayhavenRewardV1; once: boolean;
}

/** A line or a gesture someone present can say or do; `when` gates it on the story. */
export interface IslesSuiteGrayhavenBarkV1 {
  id: string; situation: string; speaker: string; text: string; gesture?: string;
  when?: {all?: string[]; none?: string[]; sentence?: "keep" | "erase" | "none"};
}

export interface IslesSuiteGrayhavenRulesV1 {
  island: string;
  /** Mission and flags of islesGrayhavenCampaignV1 this module reads. */
  story: {opensAfter: string; maraMission: string; maraSpared: string; maraHonored: string; maraFinished: string;
    altarMark: string; feastLantern: string};
  /** The game calendar: `yearDays` days of the world make one year; day 0 of the world is day `startDayOfYear` of `startYear`. */
  calendar: {startYear: number; yearDays: number; startDayOfYear: number; months: string[]};
  help: {cooldownHours: number; seenCooldownHours: number; hurtCooldownHours: number;
    honorFirst: number; honorRepeat: number; honorSeen: number; list: IslesSuiteGrayhavenHelpRuleV1[]};
  objects: IslesSuiteGrayhavenObjectV1[];
  market: {spot: IslesSuiteGrayhavenSpotV1; honorTiers: {min: number; mult: number}[]; honoredMult: number; lanternSeenMult: number;
    offers: IslesSuiteGrayhavenOfferV1[]};
  camps: {forbiddenTypes: string[]; ring: number; list: IslesSuiteGrayhavenCampRuleV1[]};
  feast: {spot: IslesSuiteGrayhavenSpotV1; month: number; day: number; startHour: number; endHour: number;
    attendSeconds: number; honor: number; brokenHonor: number; sinceYear: number; lanternCap: number;
    codex: string; lanternCodex: string; label: string};
  altar: {keepEngraving: string; eraseEngraving: string};
  /**
   * The drawing of trace 20 brought back to Agnès: the visible cause of the lantern of Vash'Tar. Optional: rules without it
   * keep the older reading (the lantern hangs from the flag `harbourFeastLantern` alone).
   */
  drawing?: IslesSuiteGrayhavenDrawingRuleV1;
  barks: IslesSuiteGrayhavenBarkV1[];
}

/** Bringing the drawing back: needs the flag of the sentence `keep`, the trace read; hold G `seconds` at the spot, unseen. */
export interface IslesSuiteGrayhavenDrawingRuleV1 extends IslesSuiteGrayhavenSpotV1 {
  /** Number of the trace of 2003 that gives the drawing (islesGrayhavenCampaignV1 traces). */
  trace: number;
  /** Flag given to the hunter once the drawing is back; the lantern hangs only with it. */
  flag: string;
  seconds: number; honor: number; prompt: string; done: string; codex: string;
}

/** Days of each month of a common year (the calendar label maps the game year onto it). */
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const NONE: IslesSuiteGrayhavenRewardV1 = {honor: 0, items: [], components: 0, fragments: 0, flags: [], codex: [], revealMap: []};
const reward = (more: Partial<IslesSuiteGrayhavenRewardV1>): IslesSuiteGrayhavenRewardV1 => ({...NONE, ...more});

/** The rules of the suite (French texts for the screen). Proposed numbers: see the document of 13 December 2026. */
export const ISLES_SUITE_GRAYHAVEN_RULES_V1: IslesSuiteGrayhavenRulesV1 = {
  island: "grayhaven",
  story: {opensAfter: "I-GH-01", maraMission: "I-GH-06", maraSpared: "maraSpared", maraHonored: "maraHonored", maraFinished: "maraFinished",
    altarMark: "vashtarAltarMark", feastLantern: "harbourFeastLantern"},
  calendar: {startYear: 2026, yearDays: 73, startDayOfYear: 0,
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]},
  help: {
    cooldownHours: 24, seenCooldownHours: 48, hurtCooldownHours: 168,
    honorFirst: 80, honorRepeat: 30, honorSeen: 10,
    list: [
      {id: "eau-agnes", label: "L'eau d'Agnès", resident: ["agnes"], zone: "1N.5", offset: [84, -58], radius: 6, kind: "hold", seconds: 3, scavengers: [0, 0],
        prompt: "Remplir le seau d'Agnès sans être vu (maintenir G)", done: "Le seau d'Agnès est plein. Personne ne vous a vu."},
      {id: "station-benedict", label: "La station de Benedict", resident: ["benedict"], zone: "1N.4", offset: [160, 100], radius: 6, kind: "hold", seconds: 4, scavengers: [0, 0],
        prompt: "Relancer le groupe électrogène de la station (maintenir G)", done: "Les néons de la station se rallument."},
      {id: "potager-pike", label: "Le potager des Pike", resident: ["ruth-pike", "samuel-pike"], zone: "1N.4", offset: [-252, 122], radius: 30, kind: "clear", seconds: 0, scavengers: [2, 3],
        prompt: "Des charognards montent vers le potager des Pike.", done: "Les charognards ne remonteront pas sur le toit des Pike."},
    ],
  },
  objects: [
    {id: "programme-fete-2003", label: "programme de la fête du port, 14 août 2003", kind: "objet-2003"},
    {id: "ticket-metro-port", label: "ticket du métro d'Ashgrove, ligne du port", kind: "objet-2003"},
    {id: "horloge-cuisine", label: "horloge de cuisine arrêtée à 0 h 03", kind: "objet-2003"},
    {id: "cle-stand", label: "clé d'un stand du marché", kind: "objet-2003"},
    {id: "gant-pecheur", label: "gant de pêcheur raidi par le sel", kind: "objet-2003"},
    {id: "medaille-caserne", label: "médaille de la caserne d'Ashgrove", kind: "objet-2003"},
    {id: "photo-quai", label: "photo décolorée prise sur le quai", kind: "objet-2003"},
    {id: "lampe-tempete", label: "lampe-tempête de la fête, verre fendu", kind: "objet-2003"},
    {id: "plaque-rue-marche", label: "plaque de la rue du Marché", kind: "objet-2003"},
    {id: "poste-radio", label: "poste radio réglé sur la station du port", kind: "objet-2003"},
    {id: "registre-mairie", label: "page du registre de la mairie", kind: "objet-2003"},
    {id: "carte-postale", label: "carte postale du port, jamais postée", kind: "objet-2003"},
  ],
  market: {
    spot: {zone: "1N.4", offset: [76, -186], radius: 10},
    honorTiers: [{min: Number.NEGATIVE_INFINITY, mult: 1.5}, {min: 0, mult: 1}, {min: 1500, mult: 0.85}, {min: 5000, mult: 0.7}],
    honoredMult: 0.75, lanternSeenMult: 0.9,
    offers: [
      {id: "objet-2003", label: "Un objet de 2003", baseTrophies: 2, cooldownHours: 24, gives: "object", reward: reward({}), once: false},
      {id: "composants", label: "Pièces de récupération (4 composants)", baseTrophies: 1, cooldownHours: 24, gives: "goods", reward: reward({components: 4}), once: false},
      {id: "plan-du-mur", label: "Le plan du mur et de ses postes", baseTrophies: 3, cooldownHours: 0, gives: "goods",
        reward: reward({revealMap: ["1N.2"], codex: ["Le plan du mur, par Mara"]}), once: true},
    ],
  },
  camps: {
    forbiddenTypes: ["lyceen", "enfant"], ring: 0.7,
    list: [
      {id: "camp-pont", label: "Le camp du pont effondré", zone: "1N.2", offset: [-60, 400], radius: 45, type: "charognard", armed: 4, vehicles: 1,
        vehicleLabel: "camionnette bardée de tôles", maraCrew: false, withdrawn: "",
        text: "Sous le pont effondré, près du trou des charognards : feux de bidons et une camionnette bardée de tôles.",
        reward: reward({honor: 250, components: 5, codex: ["Les charognards du pont"]})},
      {id: "camp-hopital", label: "Le camp de l'hôpital", zone: "1N.4", offset: [-200, -150], radius: 50, type: "charognard", armed: 5, vehicles: 1,
        vehicleLabel: "camion blindé bricolé", maraCrew: true,
        withdrawn: "Le camp de l'hôpital est vide. Sur une bâche, à la peinture : « Partis. Ordre de Mara. »",
        text: "Dans les tentes militaires de 2003 devant l'hôpital : les gens de Mara et un camion blindé bricolé.",
        reward: reward({honor: 300, components: 6, fragments: 1, codex: ["Les gens de Mara à l'hôpital"]})},
      {id: "camp-lisiere", label: "Le camp de la lisière", zone: "1N.1", offset: [80, -40], radius: 45, type: "charognard", armed: 3, vehicles: 2,
        vehicleLabel: "bulldozer blindé de plaques d'égout", maraCrew: false, withdrawn: "",
        text: "À la lisière de la forêt brûlée : des coupeurs de cuivre et deux engins blindés de plaques d'égout.",
        reward: reward({honor: 250, components: 7, codex: ["Les coupeurs de la lisière"]})},
    ],
  },
  feast: {
    spot: {zone: "1N.4", offset: [-36, 30], radius: 40}, month: 8, day: 14, startHour: 20, endHour: 4,
    attendSeconds: 20, honor: 200, brokenHonor: -200, sinceYear: 2003, lanternCap: 40,
    codex: "La fête du port", lanternCodex: "Une lanterne de plus", label: "La fête du port : les Restés allument les lanternes sur la place.",
  },
  altar: {keepEngraving: "le-nom-et-la-faute", eraseEngraving: "la-pierre-nue"},
  // La cause visible de la lanterne : la fenêtre d'Agnès (son jardin est la trace 3, sa maison la trace 20, 1N.5 [96,-66]).
  drawing: {trace: 20, flag: "vashtarDrawingReturned", zone: "1N.5", offset: [92, -70], radius: 5, seconds: 2, honor: 60,
    prompt: "Poser le dessin de 2003 sur le rebord de la fenêtre d'Agnès sans être vu (maintenir G)",
    done: "Le dessin est sur le rebord de la fenêtre. Agnès l'a trouvé.", codex: "Le dessin rendu"},
  barks: [
    // L'autel de Verdant : Sœur-de-Pierre a prononcé la sentence avec le joueur ; elle sait ce qui a été gravé ou brisé.
    {id: "autel-garde-1", situation: "altar", speaker: "Sœur-de-Pierre", gesture: "Sœur-de-Pierre passe le pouce sur la date gravée sous le nom.",
      text: "Le nom, puis la ville. On ne lit pas l'un sans l'autre.", when: {sentence: "keep"}},
    {id: "autel-garde-2", situation: "altar", speaker: "Sœur-de-Pierre", gesture: "Elle redresse le masque fondu, le côté intact tourné vers la mer.",
      text: "", when: {sentence: "keep"}},
    {id: "autel-efface-1", situation: "altar", speaker: "Sœur-de-Pierre", gesture: "Sœur-de-Pierre balaie du plat de la main la poussière de la pierre nue.",
      text: "Rien à lire ici. Tu l'as voulu ainsi.", when: {sentence: "erase"}},
    // La fête : les Restés voient les lanternes, leurs voisins et ce qui bouge sur la place ; ils ignorent la sentence de Verdant.
    {id: "fete-agnes", situation: "feast", speaker: "Agnès Holloway", text: "Une par année. Ça en fait {years}."},
    {id: "fete-benedict", situation: "feast", speaker: "Benedict Okafor", text: "La dernière rame est partie à onze heures. Je compte toujours à partir de là."},
    {id: "fete-pike", situation: "feast", speaker: "Ruth Pike", text: "Sam, la mèche. Non, l'autre."},
    {id: "fete-pike-2", situation: "feast", speaker: "Samuel Pike", text: "Je sais allumer une lanterne, Ruth."},
    {id: "fete-lanterne", situation: "feast", speaker: "Agnès Holloway", gesture: "Agnès pose une lanterne à l'écart, devant le stand renversé, et la tient un moment avant de l'allumer.",
      text: "Et celle-là pour celui du dessin. Il était sur la place, lui aussi.", when: {all: ["harbourFeastLantern", "vashtarDrawingReturned"]}},
    {id: "fete-mara", situation: "feast", speaker: "Mara la Grise", gesture: "Mara reste au bord de la place, masque à gaz baissé sur la poitrine.",
      text: "J'avais promis de ne jamais revenir pour ça.", when: {all: ["maraSpared"]}},
    {id: "fete-vu", situation: "feastSeen", speaker: "Agnès Holloway", gesture: "Les Restés s'immobilisent, une lanterne encore à la main.",
      text: "Pas ce soir. S'il vous plaît, pas ce soir."},
    {id: "fete-rompue", situation: "feastBroken", speaker: "Benedict Okafor", gesture: "Les Restés soufflent les lanternes et descendent vers les sous-sols marqués à la craie.",
      text: "Éteignez. Éteignez tout, vite."},
    // Les aides : les Restés constatent le résultat, jamais celui qui l'a fait.
    {id: "aide-eau", situation: "helpDone:eau-agnes", speaker: "Agnès Holloway", gesture: "Agnès soulève le seau plein, regarde la rue vide, puis ses chiens.",
      text: "Encore plein. Vous n'avez rien vu, vous non plus ?"},
    {id: "aide-station", situation: "helpDone:station-benedict", speaker: "Benedict Okafor",
      text: "Les néons tiennent depuis hier. Le courant ne revient pas tout seul."},
    {id: "aide-pike", situation: "helpDone:potager-pike", speaker: "Ruth Pike", text: "Leurs tôles sont restées dans la rue. Personne ne les a ramassées."},
    {id: "aide-pike-2", situation: "helpDone:potager-pike", speaker: "Samuel Pike", text: "Alors on ne pose pas de question. On arrose."},
    // Le dessin rendu : Agnès voit l'objet revenir, pas celui qui l'a posé ; elle l'a déjà reconnu (trace 20, sa classe).
    {id: "dessin-rendu", situation: "drawingReturned", speaker: "Agnès Holloway",
      gesture: "Agnès trouve le dessin sur le rebord de sa fenêtre. Elle le lisse du plat de la main, longtemps, puis décroche une lanterne de l'étagère.",
      text: "Celui de la classe, le lendemain. La silhouette qui lève le bras… Elle aura sa lanterne, sur la place."},
    {id: "aide-vu-agnes", situation: "helpSeen:eau-agnes", speaker: "Agnès Holloway", gesture: "Agnès recule vers sa porte, les chiens contre ses jambes.",
      text: "Qui est là ? Les chiens, ici."},
    {id: "aide-vu-benedict", situation: "helpSeen:station-benedict", speaker: "Benedict Okafor", gesture: "Benedict lève sa lampe vers le quai, sans avancer.",
      text: "Je connais ces tunnels mieux que vous. Je ne vous suivrai pas."},
    {id: "aide-vu-pike", situation: "helpSeen:potager-pike", speaker: "Samuel Pike", gesture: "Samuel se place devant sa sœur, un râteau à la main.",
      text: "Ruth. Derrière moi."},
    // Le marché noir : Mara voit les trophées qu'on lui tend et se souvient de la façon dont elle a été laissée sur le toit.
    {id: "marche-ouvre", situation: "market", speaker: "Mara la Grise", text: "Tu reviens. Montre ce que tu portes."},
    {id: "marche-honoree", situation: "market", speaker: "Mara la Grise", gesture: "L'objet de 2003 que vous lui aviez laissé pend à son manteau de panneaux.",
      text: "Je l'ai gardé. Alors je te fais le prix des gens d'ici.", when: {all: ["maraHonored"]}},
    {id: "marche-lanterne", situation: "marketLantern", speaker: "Mara la Grise",
      text: "J'étais sur la place, pour les lanternes. Il y en avait une de plus."},
    // Les camps : ce que les charognards entendent ou voient.
    {id: "camp-alerte", situation: "campAlert", speaker: "Charognard", text: "Les tôles ont bougé ! Y a quelqu'un dans le camp !"},
    {id: "camp-alerte-2", situation: "campAlert", speaker: "Charognard", text: "Coupez les feux ! Tout le monde au camion !"},
  ],
};

/** Everything the suite remembers. Plain data: saved as it is under `grayhavenSuite` (see the integration contract). */
export interface IslesSuiteGrayhavenStateV1 {
  /** Hour of the world at which each help is open again. */
  helpReadyAt: Record<string, number>;
  /** Helps done unseen, per help. */
  helpCount: Record<string, number>;
  /** Objects of 2003 already given out of the pool (help and market share the pool, in order). */
  objectsGiven: number;
  /** Hour of the world at which each offer of the market is open again; offers sold once are in `sold`. */
  marketReadyAt: Record<string, number>;
  sold: string[];
  camps: Record<string, "cleared" | "withdrawn">;
  /** Encounters under way: the camp or help id → people brought down, vehicles destroyed, people needed. */
  encounters: Record<string, {down: number; vehicles: number; need: number; needVehicles: number}>;
  /** Years of the game (as numbers, stored as keys) whose festival the hunter attended or broke. */
  feasts: Record<string, "attended" | "broken">;
  /** Mara (spared) stood on the square the year the lantern of Vash'Tar was lit. */
  feastLanternSeen: boolean;
  /** Last game year whose festival was announced on screen (once per year). */
  announced: number | null;
  /** The gesture under way (hold helps) and the seconds spent watching the festival. */
  hold: {id: string | null; seconds: number};
  watch: number;
  /** Codex entries already given (first readings only). */
  codex: string[];
  /** The drawing of trace 20 is back with Agnès: she hangs the lantern of Vash'Tar (saved). Optional for older states. */
  drawingReturned?: boolean;
}

/** A suite not begun. */
export function createIslesSuiteGrayhavenV1(): IslesSuiteGrayhavenStateV1 {
  return {helpReadyAt: {}, helpCount: {}, objectsGiven: 0, marketReadyAt: {}, sold: [], camps: {}, encounters: {}, feasts: {},
    feastLanternSeen: false, announced: null, hold: {id: null, seconds: 0}, watch: 0, codex: [], drawingReturned: false};
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const numbers = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (isRecord(v)) for (const [k, n] of Object.entries(v)) if (typeof n === "number" && Number.isFinite(n)) out[k] = n;
  return out;
};
const strings = (v: unknown): string[] => Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

/** Reads a saved suite; anything unreadable gives a suite not begun. Transient fields (gesture, watch, encounters) restart. */
export function normalizeIslesSuiteGrayhavenSaveV1(raw: unknown): IslesSuiteGrayhavenStateV1 {
  const base = createIslesSuiteGrayhavenV1();
  if (!isRecord(raw)) return base;
  const camps: IslesSuiteGrayhavenStateV1["camps"] = {};
  if (isRecord(raw.camps)) for (const [k, s] of Object.entries(raw.camps)) if (s === "cleared" || s === "withdrawn") camps[k] = s;
  const feasts: IslesSuiteGrayhavenStateV1["feasts"] = {};
  if (isRecord(raw.feasts)) for (const [k, s] of Object.entries(raw.feasts)) if ((s === "attended" || s === "broken") && /^\d+$/.test(k)) feasts[k] = s;
  return {...base, helpReadyAt: numbers(raw.helpReadyAt), helpCount: numbers(raw.helpCount), marketReadyAt: numbers(raw.marketReadyAt),
    objectsGiven: typeof raw.objectsGiven === "number" && raw.objectsGiven >= 0 ? Math.floor(raw.objectsGiven) : 0,
    sold: strings(raw.sold), camps, feasts, feastLanternSeen: raw.feastLanternSeen === true, codex: strings(raw.codex),
    drawingReturned: raw.drawingReturned === true,
    announced: typeof raw.announced === "number" && Number.isFinite(raw.announced) ? raw.announced : null};
}

/** What is worth saving: null for a suite never touched (keeps old saves byte-identical). */
export function islesSuiteGrayhavenToSaveV1(state: IslesSuiteGrayhavenStateV1): IslesSuiteGrayhavenStateV1 | null {
  const out = {...normalizeIslesSuiteGrayhavenSaveV1(state)};
  const empty = JSON.stringify(createIslesSuiteGrayhavenV1());
  return JSON.stringify(out) === empty ? null : out;
}

/** Checks the rules: no forbidden type (children) in an encounter, ids unique, the festival date real. Returns the problems. */
export function islesSuiteGrayhavenValidateV1(rules: IslesSuiteGrayhavenRulesV1): string[] {
  const problems: string[] = [];
  for (const camp of rules.camps.list) if (rules.camps.forbiddenTypes.includes(camp.type)) problems.push(`camp ${camp.id}: type interdit ${camp.type}`);
  const ids = [...rules.help.list.map(h => h.id), ...rules.camps.list.map(c => c.id), ...rules.market.offers.map(o => o.id)];
  if (new Set(ids).size !== ids.length) problems.push("identifiants en double");
  const {month, day} = rules.feast;
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= MONTH_DAYS[month - 1])) problems.push("date de fête invalide");
  if (!(rules.calendar.yearDays >= 1 && rules.calendar.yearDays <= 365)) problems.push("année de jeu invalide");
  if (rules.drawing && !rules.barks.some(b => b.situation === "drawingReturned")) problems.push("dessin rendu sans réaction d'Agnès");
  return problems;
}

// ----------------------------------------------------------------- calendar and festival

/** The date of the game calendar at an hour of the world (hours since the world began, as worldHour() in IslesModeV1). */
export interface IslesSuiteGrayhavenDateV1 { year: number; dayOfYear: number; month: number; dayOfMonth: number; hour: number; label: string }

/** Calendar day of a common year (0 = 1 January) for a month (1-12) and a day of month. */
const calendarDay = (month: number, day: number) => MONTH_DAYS.slice(0, month - 1).reduce((a, b) => a + b, 0) + day - 1;

/** Day of the game year on which a calendar date falls: each game day covers 365 / yearDays calendar days. */
export function islesSuiteGrayhavenGameDayOfV1(rules: IslesSuiteGrayhavenRulesV1, month: number, day: number): number {
  return Math.floor(calendarDay(month, day) * rules.calendar.yearDays / 365);
}

/** Reads the game calendar: game year, day of that year, and the calendar date it stands for (« 14 août 2026 »). */
export function islesSuiteGrayhavenDateV1(rules: IslesSuiteGrayhavenRulesV1, worldHour: number): IslesSuiteGrayhavenDateV1 {
  const c = rules.calendar, h = Math.max(0, worldHour);
  const total = Math.floor(h / 24) + c.startDayOfYear;
  const year = c.startYear + Math.floor(total / c.yearDays), dayOfYear = total % c.yearDays;
  let rest = Math.min(364, Math.ceil(dayOfYear * 365 / c.yearDays)), month = 1;
  while (rest >= MONTH_DAYS[month - 1]) { rest -= MONTH_DAYS[month - 1]; month++; }
  return {year, dayOfYear, month, dayOfMonth: rest + 1, hour: h % 24, label: `${rest + 1} ${c.months[month - 1]} ${year}`};
}

/** Whether the festival night is on at this hour, and the game year it belongs to (the night runs past midnight). */
export function islesSuiteGrayhavenFeastWindowV1(rules: IslesSuiteGrayhavenRulesV1, worldHour: number): {active: boolean; year: number} {
  const f = rules.feast, d = islesSuiteGrayhavenDateV1(rules, worldHour), feastDay = islesSuiteGrayhavenGameDayOfV1(rules, f.month, f.day);
  if (d.dayOfYear === feastDay && d.hour >= f.startHour) return {active: true, year: d.year};
  const prev = islesSuiteGrayhavenDateV1(rules, worldHour - 24);
  if (f.endHour < f.startHour && prev.dayOfYear === feastDay && d.hour < f.endHour && worldHour >= 24) return {active: true, year: prev.year};
  return {active: false, year: d.year};
}

/** Hours of the world until the next festival night begins (0 while it is on). */
export function islesSuiteGrayhavenHoursToFeastV1(rules: IslesSuiteGrayhavenRulesV1, worldHour: number): number {
  if (islesSuiteGrayhavenFeastWindowV1(rules, worldHour).active) return 0;
  const c = rules.calendar, h = Math.max(0, worldHour), feastDay = islesSuiteGrayhavenGameDayOfV1(rules, rules.feast.month, rules.feast.day);
  const total = Math.floor(h / 24) + c.startDayOfYear, dayOfYear = total % c.yearDays;
  let days = feastDay - dayOfYear;
  const startAt = (n: number) => (Math.floor(h / 24) + n) * 24 + rules.feast.startHour;
  if (days < 0 || (days === 0 && startAt(0) <= h)) days += c.yearDays;
  return startAt(days) - h;
}

// ----------------------------------------------------------------- story gates

/** The story as this suite reads it (from islesGrayhavenCampaignV1 state and the hunter). */
export interface IslesSuiteGrayhavenStoryV1 {
  done: Record<string, string>; flags: readonly string[]; sentence: "erase" | "keep" | null; honor: number;
  /** Numbers of the traces of 2003 read (gray.traces). Needed to bring the drawing of trace 20 back to Agnès. */
  traces?: readonly number[];
}

/**
 * Whether the lantern of Vash'Tar hangs on the square: the flag of the sentence `keep`, and (when the rules have a drawing)
 * the drawing of trace 20 back with Agnès — in the state or as the flag already given to the hunter.
 */
export function islesSuiteGrayhavenLanternHungV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, story: IslesSuiteGrayhavenStoryV1): boolean {
  if (!story.flags.includes(rules.story.feastLantern)) return false;
  return !rules.drawing || state.drawingReturned === true || story.flags.includes(rules.drawing.flag);
}

/** Whether the hunter can bring the drawing back now: the ruins open, the sentence kept, trace 20 read, not yet returned. */
export function islesSuiteGrayhavenDrawingReadyV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, story: IslesSuiteGrayhavenStoryV1): boolean {
  const d = rules.drawing;
  if (!d || state.drawingReturned === true || story.flags.includes(d.flag)) return false;
  return islesSuiteGrayhavenOpenV1(rules, story).ruins && story.flags.includes(rules.story.feastLantern) && (story.traces ?? []).includes(d.trace);
}

/** What is open: the ruins (helps, camps, festival) after I-GH-01; the market after I-GH-06 with Mara spared and not finished. */
export function islesSuiteGrayhavenOpenV1(rules: IslesSuiteGrayhavenRulesV1, story: IslesSuiteGrayhavenStoryV1): {ruins: boolean; market: boolean} {
  const s = rules.story, ruins = story.done[s.opensAfter] === "done";
  const market = ruins && story.done[s.maraMission] === "done" && story.flags.includes(s.maraSpared) && !story.flags.includes(s.maraFinished);
  return {ruins, market};
}

// ----------------------------------------------------------------- helpers

type ZoneAt = (zone: string) => {x: number; z: number} | null;
const pointOf = (spot: {zone: string; offset: [number, number]}, zoneAt: ZoneAt) => {
  const c = zoneAt(spot.zone);
  return c ? {x: c.x + spot.offset[0], z: c.z + spot.offset[1]} : null;
};
const within = (spot: IslesSuiteGrayhavenSpotV1, zoneAt: ZoneAt, at: {x: number; z: number}, scale = 1) => {
  const p = pointOf(spot, zoneAt);
  return !!p && Math.hypot(p.x - at.x, p.z - at.z) <= spot.radius * scale;
};
/** Seeded generator (mulberry32): the same seed always gives the same encounter. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hashOf = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };
/** A copy of the encounters without one of them. */
const dropEncounter = (all: IslesSuiteGrayhavenStateV1["encounters"], id: string) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== id));
const addUnique = (list: string[], more: string[]) => [...list, ...more.filter((x, i) => !list.includes(x) && more.indexOf(x) === i)];
const merge = (a: IslesSuiteGrayhavenRewardV1, b: IslesSuiteGrayhavenRewardV1): IslesSuiteGrayhavenRewardV1 => ({honor: a.honor + b.honor, items: [...a.items, ...b.items],
  components: a.components + b.components, fragments: a.fragments + b.fragments, flags: addUnique(a.flags, b.flags), codex: addUnique(a.codex, b.codex),
  revealMap: addUnique(a.revealMap, b.revealMap)});

/** People to place for an encounter: adults of the camp's type only, on a ring around the spot. */
export interface IslesSuiteGrayhavenSpawnV1 { type: string; x: number; z: number; armed: boolean }

function spawnAround(spot: IslesSuiteGrayhavenSpotV1, zoneAt: ZoneAt, type: string, count: number, ring: number, rand: () => number): IslesSuiteGrayhavenSpawnV1[] {
  const p = pointOf(spot, zoneAt);
  if (!p) return [];
  return Array.from({length: count}, (_, i) => {
    const a = (i / Math.max(1, count)) * Math.PI * 2 + rand() * 0.8, r = spot.radius * ring * (0.6 + rand() * 0.4);
    return {type, x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, armed: true};
  });
}

// ----------------------------------------------------------------- the step

/** What the world tells one step of the suite. */
export interface IslesSuiteGrayhavenInputV1 {
  dt: number;
  /** Hours since the world began (worldHour() in IslesModeV1). */
  worldHour: number;
  island: string | null;
  hunter: {x: number; z: number};
  zoneAt: ZoneAt;
  /** G held this frame. */
  holding: boolean;
  /** A Resté (or anyone of the festival) perceives the hunter this frame (sight, cloak and light already judged by the world). */
  seenByRestes: boolean;
  /** The hunter hurt a Resté this frame. */
  restesHurt: boolean;
  /** The hunter attacked anyone on the island this frame. */
  attacked: boolean;
  /** People of the type `charognard` brought down this frame, and vehicles destroyed, where they fell. */
  downs: {type: string; x: number; z: number}[];
  vehicles: {x: number; z: number}[];
  story: IslesSuiteGrayhavenStoryV1;
  seed: number;
}

/** What the step tells the world and the screen. */
export type IslesSuiteGrayhavenEventV1 =
  | {type: "prompt"; text: string}
  | {type: "spawn"; encounter: string; people: IslesSuiteGrayhavenSpawnV1[]; vehicles: number; vehicleLabel: string}
  | {type: "helpDone"; help: string; seen: boolean; text: string}
  | {type: "helpFailed"; help: string; fault: true; text: string}
  | {type: "campCleared"; camp: string; text: string}
  | {type: "campWithdrawn"; camp: string; text: string}
  | {type: "feastStart"; year: number; text: string}
  | {type: "feastAttended"; year: number}
  | {type: "feastBroken"; year: number}
  | {type: "drawingReturned"; text: string}
  | {type: "bark"; situation: string};

export interface IslesSuiteGrayhavenStepV1 {
  state: IslesSuiteGrayhavenStateV1; events: IslesSuiteGrayhavenEventV1[]; reward: IslesSuiteGrayhavenRewardV1;
  /** While true, the island forbids combat (the festival): the HUD says it, and an attack breaks the night. */
  combatForbidden: boolean;
}

/** Gives the next object of 2003 of the pool, or none when the pool is spent. */
function nextObject(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1): {state: IslesSuiteGrayhavenStateV1; items: IslesSuiteGrayhavenObjectV1[]} {
  const obj = rules.objects[state.objectsGiven];
  return obj ? {state: {...state, objectsGiven: state.objectsGiven + 1}, items: [obj]} : {state, items: []};
}

/** The reward of a help ended unseen (or seen), and the state that counts it. */
function finishHelp(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, help: IslesSuiteGrayhavenHelpRuleV1, seen: boolean, hour: number):
  {state: IslesSuiteGrayhavenStateV1; reward: IslesSuiteGrayhavenRewardV1; event: IslesSuiteGrayhavenEventV1} {
  const h = rules.help, count = state.helpCount[help.id] ?? 0;
  let next: IslesSuiteGrayhavenStateV1 = {...state, hold: {id: null, seconds: 0},
    helpReadyAt: {...state.helpReadyAt, [help.id]: hour + (seen ? h.seenCooldownHours : h.cooldownHours)}};
  if (seen) return {state: next, reward: reward({honor: h.honorSeen}), event: {type: "helpDone", help: help.id, seen: true, text: help.done}};
  const given = nextObject(rules, next);
  next = {...given.state, helpCount: {...next.helpCount, [help.id]: count + 1}};
  return {state: next, reward: reward({honor: count === 0 ? h.honorFirst : h.honorRepeat, items: given.items}),
    event: {type: "helpDone", help: help.id, seen: false, text: help.done}};
}

/**
 * One step of the suite: call it every frame of the archipelago (it is cheap and does nothing away from Grayhaven except
 * the calendar). Returns the new state, the events and what to add to the hunter.
 */
export function stepIslesSuiteGrayhavenV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, input: IslesSuiteGrayhavenInputV1): IslesSuiteGrayhavenStepV1 {
  const events: IslesSuiteGrayhavenEventV1[] = [];
  let next = state, gain = reward({});
  const open = islesSuiteGrayhavenOpenV1(rules, input.story), onIsland = input.island === rules.island;
  const feast = islesSuiteGrayhavenFeastWindowV1(rules, input.worldHour), yearKey = String(feast.year);
  const flags = input.story.flags, lanternLit = islesSuiteGrayhavenLanternHungV1(rules, state, input.story);
  const feastOn = open.ruins && feast.active && next.feasts[yearKey] !== "broken";

  // The festival: Mara (spared) sees the extra lantern; the hunter may watch unseen, or break the night.
  if (feastOn && lanternLit && flags.includes(rules.story.maraSpared) && !next.feastLanternSeen) next = {...next, feastLanternSeen: true};
  if (feastOn && onIsland) {
    const near = within(rules.feast.spot, input.zoneAt, input.hunter, 2);
    if (next.announced !== feast.year) {
      next = {...next, announced: feast.year};
      events.push({type: "feastStart", year: feast.year, text: rules.feast.label});
    }
    if (input.attacked) {
      next = {...next, feasts: {...next.feasts, [yearKey]: "broken"}, watch: 0};
      gain = merge(gain, reward({honor: rules.feast.brokenHonor}));
      events.push({type: "feastBroken", year: feast.year}, {type: "bark", situation: "feastBroken"});
    } else if (near && !next.feasts[yearKey]) {
      if (input.seenByRestes) {
        if (next.watch > 0) events.push({type: "bark", situation: "feastSeen"});
        next = {...next, watch: 0};
      } else {
        const watch = next.watch + input.dt;
        next = {...next, watch};
        if (watch >= rules.feast.attendSeconds) {
          const codex = [rules.feast.codex, ...(lanternLit ? [rules.feast.lanternCodex] : [])].filter(c => !next.codex.includes(c));
          next = {...next, feasts: {...next.feasts, [yearKey]: "attended"}, watch: 0, codex: addUnique(next.codex, codex)};
          gain = merge(gain, reward({honor: rules.feast.honor, codex}));
          events.push({type: "feastAttended", year: feast.year}, {type: "bark", situation: "feast"});
        }
      }
    }
  } else if (next.watch !== 0) next = {...next, watch: 0};
  const combatForbidden = feastOn && onIsland;

  if (!open.ruins || !onIsland) return {state: next, events, reward: gain, combatForbidden};

  // The drawing of trace 20 brought back to Agnès (any hour but the festival: she is on the square then). While the hunter
  // stands at her window with the drawing, it takes G before the help of the water (the two spots are side by side).
  const d = rules.drawing;
  let drawingHere = false;
  if (d && !feastOn && islesSuiteGrayhavenDrawingReadyV1(rules, next, input.story) && within(d, input.zoneAt, input.hunter)) {
    const id = `dessin-${d.trace}`;
    if (!input.holding || input.seenByRestes) {
      events.push({type: "prompt", text: d.prompt});
      if (next.hold.id === id) next = {...next, hold: {id: null, seconds: 0}};
    } else {
      const seconds = (next.hold.id === id ? next.hold.seconds : 0) + input.dt;
      if (seconds >= d.seconds) {
        const codex = [d.codex].filter(c => !next.codex.includes(c));
        next = {...next, drawingReturned: true, hold: {id: null, seconds: 0}, codex: addUnique(next.codex, codex)};
        gain = merge(gain, reward({honor: d.honor, flags: [d.flag], codex}));
        events.push({type: "drawingReturned", text: d.done}, {type: "bark", situation: "drawingReturned"});
      } else next = {...next, hold: {id, seconds}};
    }
    drawingHere = true;
  }

  // Helps to the Restés (not during the festival: they are on the square; not while G returns the drawing).
  if (!feastOn && !drawingHere) {
    for (const help of rules.help.list) {
      const ready = (next.helpReadyAt[help.id] ?? 0) <= input.worldHour, enc = next.encounters[help.id];
      if (help.kind === "hold") {
        if (!ready || !within(help, input.zoneAt, input.hunter)) { if (next.hold.id === help.id) next = {...next, hold: {id: null, seconds: 0}}; continue; }
        if (!input.holding) { events.push({type: "prompt", text: help.prompt}); if (next.hold.id === help.id) next = {...next, hold: {id: null, seconds: 0}}; continue; }
        const seconds = (next.hold.id === help.id ? next.hold.seconds : 0) + input.dt;
        if (input.seenByRestes) {
          const done = finishHelp(rules, next, help, true, input.worldHour);
          next = done.state; gain = merge(gain, done.reward); events.push(done.event, {type: "bark", situation: `helpSeen:${help.id}`});
        } else if (seconds >= help.seconds) {
          const done = finishHelp(rules, next, help, false, input.worldHour);
          next = done.state; gain = merge(gain, done.reward); events.push(done.event);
        } else next = {...next, hold: {id: help.id, seconds}};
      } else if (!enc && ready && within(help, input.zoneAt, input.hunter, 3)) {
        const rand = seeded(input.seed ^ hashOf(help.id) ^ Math.floor(input.worldHour)), [lo, hi] = help.scavengers;
        const need = lo + Math.floor(rand() * (hi - lo + 1));
        next = {...next, encounters: {...next.encounters, [help.id]: {down: 0, vehicles: 0, need, needVehicles: 0}}};
        events.push({type: "prompt", text: help.prompt},
          {type: "spawn", encounter: help.id, people: spawnAround(help, input.zoneAt, "charognard", need, rules.camps.ring, rand), vehicles: 0, vehicleLabel: ""});
      } else if (enc) {
        if (input.restesHurt) {
          next = {...next, encounters: dropEncounter(next.encounters, help.id), helpReadyAt: {...next.helpReadyAt, [help.id]: input.worldHour + rules.help.hurtCooldownHours}};
          events.push({type: "helpFailed", help: help.id, fault: true, text: "Un Resté blessé : c'est une faute grave."});
          continue;
        }
        const down = enc.down + input.downs.filter(d => d.type === "charognard" && within(help, input.zoneAt, d, 3)).length;
        const seen = input.seenByRestes;
        if (down >= enc.need) {
          const done = finishHelp(rules, {...next, encounters: dropEncounter(next.encounters, help.id)}, help, seen, input.worldHour);
          next = done.state; gain = merge(gain, done.reward); events.push(done.event, ...(seen ? [{type: "bark" as const, situation: `helpSeen:${help.id}`}] : []));
        } else next = {...next, encounters: {...next.encounters, [help.id]: {...enc, down}}};
      }
    }
  }

  // The three camps, once each.
  const maraSpared = flags.includes(rules.story.maraSpared);
  for (const camp of rules.camps.list) {
    if (next.camps[camp.id]) continue;
    const enc = next.encounters[camp.id];
    if (camp.maraCrew && maraSpared) {
      next = {...next, encounters: dropEncounter(next.encounters, camp.id), camps: {...next.camps, [camp.id]: "withdrawn"}};
      events.push({type: "campWithdrawn", camp: camp.id, text: camp.withdrawn});
      continue;
    }
    if (!enc) {
      if (!within(camp, input.zoneAt, input.hunter, 3)) continue;
      const rand = seeded(input.seed ^ hashOf(camp.id));
      next = {...next, encounters: {...next.encounters, [camp.id]: {down: 0, vehicles: 0, need: camp.armed, needVehicles: camp.vehicles}}};
      events.push({type: "prompt", text: camp.text},
        {type: "spawn", encounter: camp.id, people: spawnAround(camp, input.zoneAt, camp.type, camp.armed, rules.camps.ring, rand), vehicles: camp.vehicles, vehicleLabel: camp.vehicleLabel});
      continue;
    }
    const down = enc.down + input.downs.filter(d => d.type === camp.type && within(camp, input.zoneAt, d, 2)).length;
    const vehicles = enc.vehicles + input.vehicles.filter(v => within(camp, input.zoneAt, v, 2)).length;
    if (down > enc.down && enc.down === 0) events.push({type: "bark", situation: "campAlert"});
    if (down >= enc.need && vehicles >= enc.needVehicles) {
      const codex = camp.reward.codex.filter(c => !next.codex.includes(c));
      next = {...next, encounters: dropEncounter(next.encounters, camp.id), camps: {...next.camps, [camp.id]: "cleared"}, codex: addUnique(next.codex, codex)};
      gain = merge(gain, {...camp.reward, codex});
      events.push({type: "campCleared", camp: camp.id, text: `${camp.label} est vidé.`});
    } else next = {...next, encounters: {...next.encounters, [camp.id]: {...enc, down, vehicles}}};
  }
  return {state: next, events, reward: gain, combatForbidden};
}

// ----------------------------------------------------------------- Mara's black market

/** The multiplier of Mara's prices: honour tier × honoured × lantern seen. */
export function islesSuiteGrayhavenRateV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, story: IslesSuiteGrayhavenStoryV1): number {
  const m = rules.market;
  const tier = m.honorTiers.filter(t => story.honor >= t.min).reduce((best, t) => t.min >= best.min ? t : best, m.honorTiers[0]);
  return tier.mult * (story.flags.includes(rules.story.maraHonored) ? m.honoredMult : 1) * (state.feastLanternSeen ? m.lanternSeenMult : 1);
}

/** One line of Mara's stall as the screen shows it. */
export interface IslesSuiteGrayhavenOfferViewV1 { id: string; label: string; price: number; available: boolean; reason: string | null }

/** The stall: each offer with its price in trophies and whether it can be bought now. Empty when the market is closed. */
export function islesSuiteGrayhavenMarketV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, story: IslesSuiteGrayhavenStoryV1, worldHour: number): IslesSuiteGrayhavenOfferViewV1[] {
  if (!islesSuiteGrayhavenOpenV1(rules, story).market) return [];
  const rate = islesSuiteGrayhavenRateV1(rules, state, story);
  return rules.market.offers.map(offer => {
    const price = Math.max(1, Math.ceil(offer.baseTrophies * rate - 1e-9));
    const reason = offer.once && state.sold.includes(offer.id) ? "Déjà vendu."
      : (state.marketReadyAt[offer.id] ?? 0) > worldHour ? "Mara n'en a plus pour l'instant."
        : offer.gives === "object" && state.objectsGiven >= rules.objects.length ? "Mara n'a plus rien de 2003 à vendre." : null;
    return {id: offer.id, label: offer.label, price, available: reason === null, reason};
  });
}

/** Buys an offer with trophies: refused (state unchanged) when closed, unavailable, or the hunter has too few trophies. */
export function islesSuiteGrayhavenTradeV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, offerId: string,
  ctx: {worldHour: number; trophies: number; story: IslesSuiteGrayhavenStoryV1}): {ok: boolean; state: IslesSuiteGrayhavenStateV1; cost: number; reward: IslesSuiteGrayhavenRewardV1; reason: string | null} {
  const view = islesSuiteGrayhavenMarketV1(rules, state, ctx.story, ctx.worldHour).find(o => o.id === offerId);
  const offer = rules.market.offers.find(o => o.id === offerId);
  if (!view || !offer) return {ok: false, state, cost: 0, reward: reward({}), reason: "Le marché de Mara est fermé."};
  if (!view.available) return {ok: false, state, cost: 0, reward: reward({}), reason: view.reason};
  if (ctx.trophies < view.price) return {ok: false, state, cost: 0, reward: reward({}), reason: `Il faut ${view.price} trophées.`};
  let next: IslesSuiteGrayhavenStateV1 = {...state, marketReadyAt: {...state.marketReadyAt, [offer.id]: ctx.worldHour + offer.cooldownHours},
    sold: offer.once ? addUnique(state.sold, [offer.id]) : state.sold};
  let gain = offer.reward;
  if (offer.gives === "object") { const given = nextObject(rules, next); next = given.state; gain = merge(gain, reward({items: given.items})); }
  const codex = gain.codex.filter(c => !next.codex.includes(c));
  next = {...next, codex: addUnique(next.codex, codex)};
  return {ok: true, state: next, cost: view.price, reward: {...gain, codex}, reason: null};
}

// ----------------------------------------------------------------- the visible judgement

/** The decor of the judgement: the altar of Verdant and the lanterns of the market square of Ashgrove. */
export interface IslesSuiteGrayhavenJudgementViewV1 {
  altar: {mark: boolean; mask: "absent" | "onAltar" | "broken"; engraving: string | null};
  lanterns: {count: number; lit: boolean; vashtar: "none" | "hung" | "lit"};
  feast: {active: boolean; year: number; broken: boolean};
}

/**
 * Reads the decor from the flags `vashtarAltarMark` and `harbourFeastLantern` and the sentence. The flags win over the
 * sentence (an old save with the flags but without the sentence still shows the mark). Lanterns hang on the square once
 * the ruins are open (one per year since 2003, capped); they are lit only during the festival night, unless it was broken.
 */
export function islesSuiteGrayhavenJudgementViewV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, story: IslesSuiteGrayhavenStoryV1, worldHour: number): IslesSuiteGrayhavenJudgementViewV1 {
  const flags = story.flags, mark = flags.includes(rules.story.altarMark), lantern = islesSuiteGrayhavenLanternHungV1(rules, state, story);
  const mask = story.sentence === "erase" ? "broken" : mark || story.sentence === "keep" ? "onAltar" : "absent";
  const engraving = story.sentence === "erase" ? rules.altar.eraseEngraving : mark || story.sentence === "keep" ? rules.altar.keepEngraving : null;
  const night = islesSuiteGrayhavenFeastWindowV1(rules, worldHour), open = islesSuiteGrayhavenOpenV1(rules, story).ruins;
  const broken = state.feasts[String(night.year)] === "broken", lit = open && night.active && !broken;
  const years = Math.max(0, islesSuiteGrayhavenDateV1(rules, worldHour).year - rules.feast.sinceYear);
  const count = open ? Math.min(rules.feast.lanternCap, years + (lantern ? 1 : 0)) : 0;
  return {altar: {mark, mask, engraving}, lanterns: {count, lit, vashtar: !open || !lantern ? "none" : lit ? "lit" : "hung"},
    feast: {active: open && night.active, year: night.year, broken}};
}

/** A bark ready for the screen: speaker, line (may be empty for a gesture alone) and gesture. */
export interface IslesSuiteGrayhavenLineV1 { id: string; speaker: string; text: string; gesture: string | null }

/**
 * The reactions people present can have in a situation (`altar`, `feast`, `feastSeen`, `feastBroken`, `drawingReturned`, `helpDone:<id>`,
 * `helpSeen:<id>`, `market`, `marketLantern`, `campAlert`), gated on the story. `{years}` becomes the years since 2003.
 * `marketLantern` only answers when Mara stood on the square the year the lantern of Vash'Tar was lit.
 */
export function islesSuiteGrayhavenBarksV1(rules: IslesSuiteGrayhavenRulesV1, state: IslesSuiteGrayhavenStateV1, situation: string,
  story: IslesSuiteGrayhavenStoryV1, worldHour: number): IslesSuiteGrayhavenLineV1[] {
  if (situation === "marketLantern" && !state.feastLanternSeen) return [];
  const years = Math.max(0, islesSuiteGrayhavenDateV1(rules, worldHour).year - rules.feast.sinceYear);
  // The drawing back with Agnès counts as its flag even before the host copies the reward flag into the story.
  const flags = rules.drawing && state.drawingReturned === true && !story.flags.includes(rules.drawing.flag) ? [...story.flags, rules.drawing.flag] : story.flags;
  return rules.barks.filter(b => {
    if (b.situation !== situation) return false;
    const w = b.when;
    if (!w) return true;
    if (w.all && !w.all.every(f => flags.includes(f))) return false;
    if (w.none && w.none.some(f => flags.includes(f))) return false;
    if (w.sentence && (w.sentence === "none" ? story.sentence !== null : story.sentence !== w.sentence)) return false;
    return true;
  }).map(b => ({id: b.id, speaker: b.speaker, text: b.text.replace("{years}", String(years)), gesture: b.gesture ?? null}));
}

/** One bark among the eligible, chosen by the seed (the same seed, the same line). */
export function islesSuiteGrayhavenPickBarkV1(lines: IslesSuiteGrayhavenLineV1[], seed: number): IslesSuiteGrayhavenLineV1 | null {
  return lines.length ? lines[Math.floor(seeded(seed)() * lines.length)] : null;
}
