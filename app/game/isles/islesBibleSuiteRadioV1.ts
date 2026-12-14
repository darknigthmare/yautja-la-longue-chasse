/**
 * The Isles · Bible suite, Radio des Îles: a text banner (no voice) of short French lines from the human radio of the
 * archipelago, reacting to the events of islesBibleSuiteEventsV1, to the hunter's kills and to the trials.
 *
 * Who hears it: the radio is a human broadcast that the mask intercepts; the speakers only say what humans could see or
 * hear (a shape, a body, a time on a stopwatch nobody held). They never name the hunter nor know what it is. Choices
 * recorded in docs/campagne/ISLES_SUITE_EVENTS_20261213.md.
 *
 * Pure and deterministic: the line is picked from the seed and the count of lines already aired, never the same as the
 * last one of its topic. A global cooldown keeps the banner rare; each topic has its own; `urgent` topics skip the
 * global one (never their own).
 */

/** One topic of the radio: the lines it can air, with `{island}`, `{place}`, `{seconds}`, `{medal}`, `{prey}` slots. */
export interface IslesSuiteRadioTopicV1 { lines: string[]; cooldownSeconds: number; urgent?: boolean }

/** Tuning and lines of the radio. */
export interface IslesSuiteRadioRulesV1 {
  /** Name shown before each line. */
  station: string;
  /** Minimum game seconds between two lines of any topic. */
  globalCooldownSeconds: number;
  /** Seconds a line stays on the banner. */
  showSeconds: number;
  /** Island names for `{island}` (ids of islesArchipelagoV1.json). */
  islands: Record<string, string>;
  topics: Record<string, IslesSuiteRadioTopicV1>;
}

/** Default lines. Topics `event:<radio tag>` come from the events, the others from the hunt and the trials. */
export const ISLES_SUITE_RADIO_V1: IslesSuiteRadioRulesV1 = {
  station: "Radio des Îles",
  globalCooldownSeconds: 90,
  showSeconds: 8,
  islands: {
    grayhaven: "Grayhaven", redmesa: "Redmesa", hollowpine: "Hollowpine", ember: "l'Ember", calder: "Calder", steelwater: "Steelwater",
    eastbank: "Eastbank", highland: "Highland", "halcyon-cay": "Halcyon Cay", verdant: "Verdant", solana: "Solana", saltmarsh: "Saltmarsh",
    "frost-isle": "Frost Isle", tallgrass: "Tallgrass", shallows: "les Shallows", ironhook: "Ironhook", blackrock: "Blackrock",
  },
  topics: {
    "event:fusillade": {cooldownSeconds: 600, lines: [
      "Des tirs signalés à {island}. Restez chez vous.",
      "Fusillade à {island} : la police demande d'éviter le secteur.",
      "Encore des coups de feu du côté de {island}. On parle de règlement de comptes."]},
    "event:animal": {cooldownSeconds: 600, lines: [
      "Un puma aperçu en pleine rue à {island}. Rentrez vos chiens.",
      "Les gardes forestiers cherchent un fauve descendu en ville, à {island}."]},
    "event:accident": {cooldownSeconds: 600, lines: [
      "Accident sur la route de {island} : un camion en travers, circulation coupée.",
      "Un poids lourd s'est couché à {island}. Les secours sont en route."]},
    "event:braconniers": {cooldownSeconds: 900, lines: [
      "Des collets retrouvés dans la savane de {island}. Les gardes appellent à la vigilance.",
      "Braconnage à {island} : un pick-up sans plaque a été vu près du point d'eau."]},
    "event:police": {cooldownSeconds: 600, lines: [
      "Contrôles renforcés à {island} cette nuit. Prévoyez vos papiers.",
      "La police boucle un quartier de {island}. Aucune explication officielle."]},
    "event:cartel": {cooldownSeconds: 900, lines: [
      "Activité suspecte au port de {island}, selon un docker qui préfère rester anonyme.",
      "Un conteneur ouvert la nuit à {island}. La douane dit ne rien savoir."]},
    "event:noyade": {cooldownSeconds: 900, urgent: true, lines: [
      "Alerte à {island} : un nageur emporté au-delà du récif. Plage évacuée.",
      "Requin signalé à {island}. Sortez de l'eau."]},
    "event:chasseur": {cooldownSeconds: 900, lines: [
      "Un chasseur porté disparu dans les pins de {island}. Ses amis ont entendu un ours.",
      "Les secours fouillent la forêt de {island} : un chasseur n'est pas rentré."]},
    "event:convoi": {cooldownSeconds: 900, lines: [
      "Des camions militaires sur la Route 9 cette nuit. L'armée parle d'un exercice.",
      "Convoi bâché aperçu vers {island}. Personne ne confirme."]},
    "event:poursuite": {cooldownSeconds: 600, lines: [
      "Course-poursuite en cours à {island}. Restez sur les trottoirs.",
      "Les douanes poursuivent un bateau rapide du côté de {island}."]},
    "event:gang": {cooldownSeconds: 600, lines: [
      "Tensions entre bandes à {island}. Les habitants parlent de voitures sans phares.",
      "Un quartier de {island} sous la coupe d'un gang, cette nuit encore."]},
    "event:braquage": {cooldownSeconds: 900, urgent: true, lines: [
      "Flash spécial : braquage en cours à la banque de Downtown. Des otages dans le hall.",
      "Braquage à Calder : la police a bouclé trois rues."]},
    "event:ring": {cooldownSeconds: 1200, lines: [
      "Une rumeur court sur un combat clandestin sous les Hauteurs. « Hors catégorie », dit l'affiche.",
      "Des parieurs parlent d'un combattant venu d'ailleurs, enchaîné à un ring de Calder."]},
    "event:owlf": {cooldownSeconds: 1200, lines: [
      "Des véhicules sans plaque autour du complexe de viande d'Old Harbor. La mairie ne commente pas.",
      "Old Harbor : des hommes en noir déchargent du matériel à l'abattoir."]},
    "event:metro": {cooldownSeconds: 600, lines: [
      "Une bande sème la panique dans une rame du métro de Calder.",
      "Incident dans le métro : la ligne est interrompue entre deux stations."]},
    "event:otages": {cooldownSeconds: 1200, urgent: true, lines: [
      "Prise d'otages à Calder. Les négociateurs sont sur place.",
      "Des otages retenus à Calder ; les forces spéciales attendent un ordre."]},
    "kill": {cooldownSeconds: 300, lines: [
      "Un corps retrouvé à {island}, {place}. La police ne parle pas d'accident.",
      "On a encore trouvé quelqu'un à {island}. Les témoins parlent d'une silhouette dans les arbres.",
      "À {island}, un {prey} n'est pas rentré. On retrouve son arme, pas lui."]},
    "kill:animal": {cooldownSeconds: 600, lines: [
      "Les gardes de {island} ont trouvé un {prey} abattu proprement. Aucun chasseur ne le réclame.",
      "Un {prey} tué à {island}, sans trace de balle. Les vieux du coin parlent d'un esprit."]},
    "fault": {cooldownSeconds: 300, urgent: true, lines: [
      "Un civil tué à {island}. Rien ne justifie cela, dit le maire.",
      "Deuil à {island} : un passant est mort cette nuit. La colère monte."]},
    "trial": {cooldownSeconds: 900, lines: [
      "Un promeneur jure avoir vu quelque chose franchir les {place} en {seconds} secondes. Personne ne le croit.",
      "À {island}, des traces sur les {place}, à des hauteurs où personne ne grimpe."]},
    "alert": {cooldownSeconds: 600, lines: [
      "La préfecture relève le niveau d'alerte à {island}.",
      "Couvre-feu conseillé à {island}. Les autorités n'expliquent rien."]},
  },
};

/** Banner state, kept in memory (optional in the save). */
export interface IslesSuiteRadioStateV1 {
  /** Game second of the last line aired, or `null`. */
  lastAt: number | null;
  /** Game second of the last line of each topic. */
  lastByTopic: Record<string, number>;
  /** Index of the last line of each topic (never repeated twice in a row). */
  lastIndex: Record<string, number>;
  /** How many lines aired since the start (feeds the pick). */
  aired: number;
}

/** A silent radio. */
export function createIslesSuiteRadioV1(): IslesSuiteRadioStateV1 { return {lastAt: null, lastByTopic: {}, lastIndex: {}, aired: 0}; }

/** Something the radio may react to. `topic` is a key of `topics`; `vars` fill the slots. */
export interface IslesSuiteRadioCueV1 { topic: string; island?: string; place?: string; seconds?: number; medal?: string; prey?: string }

/** A line on the banner. */
export interface IslesSuiteRadioLineV1 { topic: string; text: string; until: number }

function pick(seed: number, n: number, salt: number): number {
  let h = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(n + 0x7f4a7c15, 0x85ebca77) ^ Math.imul(salt + 1, 0xc2b2ae3d);
  h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function salt(topic: string): number { let s = 0; for (const c of topic) s = (s * 31 + c.charCodeAt(0)) | 0; return s; }

/**
 * Offers a cue to the radio at game second `now`. Returns the new state and the line to show (with the station name),
 * or `null` when a cooldown holds or the topic is unknown. Call on events, kills, faults, trials and alert rises.
 */
export function islesSuiteRadioCueV1(state: IslesSuiteRadioStateV1, rules: IslesSuiteRadioRulesV1, cue: IslesSuiteRadioCueV1, now: number, seed: number): {state: IslesSuiteRadioStateV1; line: IslesSuiteRadioLineV1 | null} {
  const topic = rules.topics[cue.topic];
  if (!topic || topic.lines.length === 0) return {state, line: null};
  const own = state.lastByTopic[cue.topic];
  if (own !== undefined && now - own < topic.cooldownSeconds) return {state, line: null};
  if (!topic.urgent && state.lastAt !== null && now - state.lastAt < rules.globalCooldownSeconds) return {state, line: null};
  const n = topic.lines.length, last = state.lastIndex[cue.topic];
  let index = Math.floor(pick(seed, state.aired, salt(cue.topic)) * n);
  if (n > 1 && index === last) index = (index + 1) % n;
  const island = cue.island ? rules.islands[cue.island] ?? cue.island : "l'archipel";
  const text = rules.station + " — " + topic.lines[index]
    .replaceAll("{island}", island).replaceAll("{place}", cue.place ?? "la côte")
    .replaceAll("{seconds}", cue.seconds !== undefined ? String(Math.round(cue.seconds)) : "quelques")
    .replaceAll("{medal}", cue.medal ?? "").replaceAll("{prey}", cue.prey ?? "homme");
  return {
    state: {lastAt: now, lastByTopic: {...state.lastByTopic, [cue.topic]: now}, lastIndex: {...state.lastIndex, [cue.topic]: index}, aired: state.aired + 1},
    line: {topic: cue.topic, text, until: now + rules.showSeconds},
  };
}

/** Topic of an event of islesBibleSuiteEventsV1 (its `radio` tag). */
export function islesSuiteRadioEventTopicV1(radioTag: string): string { return "event:" + radioTag; }

/** Checks that every `radio` tag used by the events has a topic, and that every topic has at least one line. */
export function islesSuiteRadioValidateV1(rules: IslesSuiteRadioRulesV1, eventTags: string[]): string[] {
  const problems: string[] = [];
  for (const tag of new Set(eventTags)) if (!rules.topics[islesSuiteRadioEventTopicV1(tag)]) problems.push("radio : pas de sujet pour " + tag);
  for (const [id, t] of Object.entries(rules.topics)) if (t.lines.length === 0) problems.push("radio : " + id + " sans ligne");
  return problems;
}
