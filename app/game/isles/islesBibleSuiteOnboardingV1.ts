/**
 * The Isles V1 · Bible suite, section F — first hour onboarding.
 *
 * Three pure machines sharing one step engine:
 * - the guided first hunt in Verdant, led by Sœur-de-Pierre (Bible « La première heure », minutes 2–20);
 * - contextual tips afterwards, each shown once and remembered;
 * - the optional Chasse inversée training, offered before the first reverse hunt, skippable, one per side.
 *
 * Everything is switchable off (`IslesOnboardingSwitchesV1` in islesBibleSuiteSettingsV1.ts). Nothing here reads
 * the game: phase 2 injects a snapshot and the events of the frame. Lines are French and non-blocking.
 *
 * Who speaks. Sœur-de-Pierre keeps the altar of the common ground of Verdant. She acts because a newcomer must take
 * a clean first prey in front of her before she gives an altar contract; her part ends when the hunter accepts that
 * contract. She speaks through glyphs on the mask (channel `glyphes`) — the subtitles are their translation. The
 * human side of the reverse-hunt training has no Yautja teacher: its lines are an interface aid (channel `interface`).
 *
 * Source: docs/campagne/ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md §1, §2. Choices: docs/campagne/ISLES_SUITE_ONBOARDING_20261213.md.
 */

import {islesLineSecondsV1, type IslesOnboardingSwitchesV1} from "./islesBibleSuiteSettingsV1";

// ---------------------------------------------------------------------------------------------------------------
// Injected game state
// ---------------------------------------------------------------------------------------------------------------

/** Value of a snapshot field. */
export type IslesSnapshotValueV1 = string | number | boolean | null | undefined;

/**
 * What the game knows this frame. Known fields (all optional; missing = false/0/null):
 * `island` (« verdant »…), `atAltar`, `cloaked`, `layer` (« sol » | « hauteur » | « dessous »), `alert` (0–3),
 * `alertLoseSeconds` (from the difficulty), `health` (0–1), `night`, `swimming`, `carriedFull`, `unarmedInSight`.
 */
export type IslesOnboardingSnapshotV1 = Readonly<Record<string, IslesSnapshotValueV1>>;

/**
 * Something that happened this frame. The tally key is `type` and, with a tag, also `type:tag`
 * (e.g. `{type: "kill", tag: "sanglier"}` counts `kill` and `kill:sanglier`). `amount` defaults to 1
 * (`{type: "moved", amount: metres}`).
 *
 * Event types used by the data below: rotate, zoom, moved, mark, kill, trophy, lairOpened, trophyStored,
 * contractAccepted, fault, alertLost, maskLost, randomEvent, islandDiscovered, reputationUp, death;
 * reverse training: partFound, roleAbility, reviveAlly, extractionCalled, surrender, isolated, proximityVoiceHeard,
 * radioHeard, surrenderSeen.
 */
export interface IslesOnboardingEventV1 {readonly type: string; readonly tag?: string; readonly amount?: number}

/** One frame of input. `keyLabel` resolves `{touche:<actionId>}` in lines (inject `islesActionKeyLabelV1`). */
export interface IslesOnboardingInputV1 {
  readonly dt: number;
  readonly snapshot: IslesOnboardingSnapshotV1;
  readonly events?: readonly IslesOnboardingEventV1[];
  readonly keyLabel?: (actionId: string) => string;
}

// ---------------------------------------------------------------------------------------------------------------
// Conditions and steps (data)
// ---------------------------------------------------------------------------------------------------------------

/** Declarative completion condition, evaluated on the tally and the snapshot. */
export type IslesConditionV1 =
  | {readonly tally: string; readonly atLeast: number}
  | {readonly state: string; readonly equals: IslesSnapshotValueV1}
  | {readonly state: string; readonly atLeast: number}
  | {readonly state: string; readonly atMost: number}
  | {readonly all: readonly IslesConditionV1[]}
  | {readonly any: readonly IslesConditionV1[]};

/** One step of a guided sequence. */
export interface IslesStepDefV1 {
  readonly id: string;
  /** Short objective for the HUD. */
  readonly objective: string;
  /** Line shown when the step starts. */
  readonly line: string;
  /** Line shown once if the step is still open after `nudgeAfter` seconds. */
  readonly nudge: string;
  readonly nudgeAfter: number;
  readonly done: IslesConditionV1;
}

/** Who says a line and through what. */
export type IslesLineChannelV1 = "glyphes" | "interface";

/** A line for the subtitle/glyph strip. Never blocks the game. */
export interface IslesOnboardingLineV1 {
  readonly id: string;
  readonly speaker: string;
  readonly channel: IslesLineChannelV1;
  readonly text: string;
  readonly seconds: number;
}

/** Island where the guided hunt runs. */
export const ISLES_GUIDED_ISLAND_V1 = "verdant";
/** Speaker of the guided hunt and the tips. */
export const ISLES_GUIDE_SPEAKER_V1 = "Sœur-de-Pierre";

/** The guided first hunt of Verdant (Bible §1, minutes 2–20). */
export const ISLES_GUIDED_HUNT_STEPS_V1: readonly IslesStepDefV1[] = Object.freeze([
  {id: "arrivee", objective: "Rejoindre Sœur-de-Pierre à l’autel",
    line: "Sœur-de-Pierre attend au sommet de la pyramide. Glyphe : « Terrain commun. Viens à la pierre. »",
    nudge: "Glyphe : « L’autel. En haut des marches. »", nudgeAfter: 60, done: {state: "atAltar", equals: true}},
  {id: "camera", objective: "Tourner la vue et changer le zoom",
    line: "Elle tourne lentement autour de la pierre. Glyphe : « Regarde de tous les côtés. » Tourner : {touche:rotateCamera} · Zoom : {touche:zoom}.",
    nudge: "Glyphe : « Tourne autour. » {touche:rotateCamera} puis {touche:zoom}.", nudgeAfter: 45,
    done: {all: [{tally: "rotate", atLeast: 1}, {tally: "zoom", atLeast: 1}]}},
  {id: "marche", objective: "Descendre dans la jungle",
    line: "Glyphe : « Descends. Le sol parle sous tes pieds. » Se déplacer : {touche:moveUp} {touche:moveLeft} {touche:moveDown} {touche:moveRight}.",
    nudge: "Glyphe : « Marche. »", nudgeAfter: 45, done: {tally: "moved", atLeast: 15}},
  {id: "camouflage", objective: "Activer le camouflage",
    line: "Glyphe : « Un sanglier voit mal. Un homme voit mieux. Efface-toi. » Camouflage : {touche:cloak}.",
    nudge: "Glyphe : « Efface-toi. » {touche:cloak}.", nudgeAfter: 45, done: {state: "cloaked", equals: true}},
  {id: "marque-sanglier", objective: "Marquer le sanglier",
    line: "Elle pointe les fougères au nord. Glyphe : « Un sanglier fouille là. Marque-le avant d’approcher. » Scan : {touche:scan}.",
    nudge: "Glyphe : « Les fougères, au nord. Marque. » {touche:scan}.", nudgeAfter: 75, done: {tally: "mark:sanglier", atLeast: 1}},
  {id: "prise-sanglier", objective: "Prendre le sanglier",
    line: "Glyphe : « Une frappe. Qu’il ne souffre pas. » Frappe : {touche:melee}.",
    nudge: "Glyphe : « Approche dans son dos. » {touche:melee}.", nudgeAfter: 90, done: {tally: "kill:sanglier", atLeast: 1}},
  {id: "marque-braconnier", objective: "Marquer le braconnier armé",
    line: "Elle montre la rive : un homme pose des collets, un fusil à l’épaule. Glyphe : « Il chasse ici sans droit. Marque-le. Regarde son arme. »",
    nudge: "Glyphe : « La rive. L’homme au fusil. » {touche:scan}.", nudgeAfter: 75, done: {tally: "mark:braconnier-arme", atLeast: 1}},
  {id: "prise-braconnier", objective: "Prendre le braconnier",
    line: "Glyphe : « Il est armé : il peut te répondre. Approche sans qu’il te voie. »",
    nudge: "Glyphe : « Reste hors de son regard. Frappe quand il se détourne. »", nudgeAfter: 120, done: {tally: "kill:braconnier-arme", atLeast: 1}},
  {id: "trophee", objective: "Prendre un trophée",
    line: "Glyphe : « Prends ce qui prouve ta chasse. » Trophée : maintenir {touche:trophy}.",
    nudge: "Glyphe : « Ta prise. Maintiens. » {touche:trophy}.", nudgeAfter: 60, done: {tally: "trophy", atLeast: 1}},
  {id: "canopee", objective: "Monter dans la canopée",
    line: "Glyphe : « La jungle a trois étages. Monte. » Saut : {touche:jump} · Bond : {touche:leap}.",
    nudge: "Glyphe : « Les branches. Plus haut. »", nudgeAfter: 75, done: {state: "layer", equals: "hauteur"}},
  {id: "repaire", objective: "Ouvrir le repaire derrière les chutes",
    line: "Glyphe : « Derrière la chute d’eau, une salle attend un chasseur. Ouvre-la. » Interagir : {touche:interact}.",
    nudge: "Glyphe : « Suis le bruit de l’eau. » {touche:interact}.", nudgeAfter: 120, done: {tally: "lairOpened", atLeast: 1}},
  {id: "exposer", objective: "Exposer le trophée au repaire",
    line: "Glyphe : « Pose ta prise au mur. Ce qui est posé ici ne se perd pas avec toi. »",
    nudge: "Glyphe : « Le mur du repaire. » {touche:interact}.", nudgeAfter: 60, done: {tally: "trophyStored", atLeast: 1}},
  {id: "contrat", objective: "Accepter le premier contrat de l’autel",
    line: "Glyphe : « Reviens à la pierre. J’ai un nom pour toi : un chef de braconniers. »",
    nudge: "Glyphe : « L’autel. Le contrat. »", nudgeAfter: 120, done: {tally: "contractAccepted", atLeast: 1}},
]);

/** Line when the guided hunt ends; tips take over. */
export const ISLES_GUIDED_DONE_LINE_V1 = "Sœur-de-Pierre se retourne vers l’autel. Glyphe : « Chasse seul. Je regarde de loin. »";
/** Line when the guided hunt is skipped. */
export const ISLES_GUIDED_SKIPPED_LINE_V1 = "Sœur-de-Pierre incline la tête et retourne à la pierre. Ses conseils restent possibles (Réglages · Accueil).";
/** Reaction, once, if a non-combatant is hurt during the guided hunt. */
export const ISLES_GUIDED_FAULT_LINE_V1 = "Sœur-de-Pierre se détourne. Glyphe : « Celui-là n’avait pas d’arme. »";

/** One contextual tip. `always` tips are safety tips: they may show during the guided hunt and ignore the gap. */
export interface IslesTipDefV1 {readonly id: string; readonly when: IslesConditionV1; readonly text: string; readonly priority: number; readonly always?: boolean}

/** Minimum seconds between two non-safety tips. */
export const ISLES_TIP_GAP_SECONDS_V1 = 40;

/** Contextual tips (once each). `{perteAlerte}` is replaced by `snapshot.alertLoseSeconds`. */
export const ISLES_TIPS_V1: readonly IslesTipDefV1[] = Object.freeze([
  {id: "non-combattant", when: {state: "unarmedInSight", equals: true}, priority: 100, always: true,
    text: "Glyphe : « Sans arme, pas une proie. » Leur marque est un cercle barré : laisse-les passer."},
  {id: "soin", when: {state: "health", atMost: 0.35}, priority: 90, always: true,
    text: "Glyphe : « Ton sang coule. » Mets-toi à couvert et soigne-toi : {touche:heal}."},
  {id: "alerte", when: {state: "alert", atLeast: 1}, priority: 80,
    text: "Glyphe : « Un témoin a crié. » Sors de la zone de recherche et reste hors de vue {perteAlerte} s : l’alerte retombe."},
  {id: "masque-perdu", when: {tally: "maskLost", atLeast: 1}, priority: 75,
    text: "Glyphe : « Ton masque est à terre. » Approche-toi et ramasse-le : {touche:interact}."},
  {id: "mort", when: {tally: "death", atLeast: 1}, priority: 70,
    text: "Glyphe : « Relève-toi. » Ce que tu portais est perdu ; ce qui est exposé au repaire reste."},
  {id: "mains-pleines", when: {state: "carriedFull", equals: true}, priority: 60,
    text: "Glyphe : « Tes mains sont pleines. » Rapporte tes prises au repaire avant d’en prendre d’autres."},
  {id: "alerte-perdue", when: {tally: "alertLost", atLeast: 1}, priority: 50,
    text: "Glyphe : « Ils ont cessé de chercher. » Les hommes reprennent leur ronde."},
  {id: "nuit", when: {state: "night", equals: true}, priority: 40,
    text: "Glyphe : « La nuit. Lis la chaleur. » Changer de vision : {touche:vision}."},
  {id: "dessous", when: {state: "layer", equals: "dessous"}, priority: 35,
    text: "Glyphe : « Le troisième étage. » Sous le sol, des galeries : on y passe sans être vu."},
  {id: "nage", when: {state: "swimming", equals: true}, priority: 30,
    text: "Glyphe : « L’eau te porte. » Plonger : maintenir {touche:leap}."},
  {id: "nouvelle-ile", when: {tally: "islandDiscovered", atLeast: 1}, priority: 25,
    text: "Glyphe : « Terre nouvelle. » Ouvre la carte ({touche:map}) pour voir ses zones et son autel."},
  {id: "evenement", when: {tally: "randomEvent", atLeast: 1}, priority: 20,
    text: "Glyphe : « Quelque chose bouge sur l’île. » Ouvre la carte ({touche:map}) pour t’orienter."},
  {id: "reputation", when: {tally: "reputationUp", atLeast: 1}, priority: 15,
    text: "Glyphe : « On parle de toi. » Ta réputation monte : l’autel a de nouveaux contrats."},
]);

/** Sides of the reverse hunt. */
export type IslesReverseSideV1 = "humain" | "yautja";

/** Training parameters (Bible §2: Verdant map, slow AI Yautja, five AI humans, about five minutes). */
export const ISLES_REVERSE_TRAINING_V1 = Object.freeze({
  map: "verdant", minutes: 5,
  humain: {aiYautja: 1, aiYautjaSpeedMultiplier: 0.6, aiTeammates: 3},
  yautja: {aiHumans: 5},
});

/** Reverse-hunt training steps per side (Bible §2). */
export const ISLES_REVERSE_TRAINING_STEPS_V1: Readonly<Record<IslesReverseSideV1, readonly IslesStepDefV1[]>> = Object.freeze({
  humain: [
    {id: "piece", objective: "Trouver une pièce", line: "Entraînement. Fouille la zone et ramasse une pièce : {touche:interact}.",
      nudge: "Les pièces brillent dans les caisses et les véhicules.", nudgeAfter: 60, done: {tally: "partFound", atLeast: 1}},
    {id: "role", objective: "Utiliser la capacité de rôle", line: "Ton rôle a une capacité propre. Utilise-la une fois.",
      nudge: "La capacité de rôle est indiquée sous ta jauge.", nudgeAfter: 45, done: {tally: "roleAbility", atLeast: 1}},
    {id: "relever", objective: "Relever un équipier", line: "Un équipier est à terre. Relève-le en maintenant {touche:interact} près de lui.",
      nudge: "Son icône clignote sur la carte.", nudgeAfter: 45, done: {tally: "reviveAlly", atLeast: 1}},
    {id: "extraction", objective: "Appeler l’extraction", line: "Va à la radio et appelle l’extraction.",
      nudge: "La radio est marquée d’une étoile.", nudgeAfter: 60, done: {tally: "extractionCalled", atLeast: 1}},
    {id: "reddition", objective: "Se rendre", line: "Dernier geste à connaître : se rendre. Un humain qui se rend ne peut plus être tué ; sa partie s’arrête là.",
      nudge: "Se rendre : dans le menu de rôle.", nudgeAfter: 45, done: {tally: "surrender", atLeast: 1}},
  ],
  yautja: [
    {id: "marquer", objective: "Marquer un humain", line: "Glyphe : « Cinq hommes. Marque-en un. » Scan : {touche:scan}.",
      nudge: "Glyphe : « Marque. »", nudgeAfter: 45, done: {tally: "mark", atLeast: 1}},
    {id: "isoler", objective: "Isoler un humain", line: "Glyphe : « Ensemble, ils se gardent. Sépare-en un des autres. »",
      nudge: "Glyphe : « Attends qu’il s’éloigne. »", nudgeAfter: 75, done: {tally: "isolated", atLeast: 1}},
    {id: "trophee", objective: "Prendre un trophée", line: "Glyphe : « Prends ce qui prouve ta chasse. » Trophée : maintenir {touche:trophy}.",
      nudge: "Glyphe : « Maintiens. »", nudgeAfter: 60, done: {tally: "trophy", atLeast: 1}},
    {id: "voix", objective: "Écouter une voix proche", line: "Glyphe : « Écoute. » Les voix proches s’affichent avec leur direction et leur distance.",
      nudge: "Glyphe : « Approche d’un groupe sans te montrer. »", nudgeAfter: 60, done: {tally: "proximityVoiceHeard", atLeast: 1}},
    {id: "radio", objective: "Écouter leur radio", line: "Glyphe : « Ils se parlent de loin. Écoute leur radio. »",
      nudge: "Glyphe : « Le poste, près du camp. »", nudgeAfter: 60, done: {tally: "radioHeard", atLeast: 1}},
    {id: "reddition", objective: "Voir un humain se rendre", line: "Glyphe : « Regarde celui-là. » Il pose son arme : il s’est rendu. Tu ne peux plus le frapper.",
      nudge: "Glyphe : « Approche, arme basse. »", nudgeAfter: 60, done: {tally: "surrenderSeen", atLeast: 1}},
  ],
});

// ---------------------------------------------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------------------------------------------

/** Status of one step machine. */
export type IslesSequenceStatusV1 = "pending" | "active" | "done" | "skipped";

/** Progress of one step machine (guided hunt or one training side). */
export interface IslesSequenceStateV1 {
  readonly status: IslesSequenceStatusV1;
  readonly step: number;
  readonly stepSeconds: number;
  readonly nudged: boolean;
  /** Cumulative event counts since the sequence started; steps already satisfied complete at once. */
  readonly tally: Readonly<Record<string, number>>;
}

/** Everything onboarding stores in the save. */
export interface IslesOnboardingStateV1 {
  readonly version: 1;
  readonly guided: IslesSequenceStateV1;
  /** Ids of tips already shown (once-only memory). */
  readonly tipsShown: readonly string[];
  /** Seconds left before the next non-safety tip may show. */
  readonly tipCooldown: number;
  readonly faultShown: boolean;
  readonly reverse: Readonly<Record<IslesReverseSideV1, IslesSequenceStateV1>>;
}

const freshSequence = (status: IslesSequenceStatusV1 = "pending"): IslesSequenceStateV1 => ({status, step: 0, stepSeconds: 0, nudged: false, tally: {}});

/**
 * New onboarding memory. `veteran: true` for a save that already played The Isles before this module existed
 * (reputation above 1 or any mission done): the guided hunt is marked done, tips stay on.
 */
export function createIslesOnboardingV1(options: {veteran?: boolean} = {}): IslesOnboardingStateV1 {
  return {version: 1, guided: freshSequence(options.veteran ? "done" : "pending"), tipsShown: [], tipCooldown: 0, faultShown: false,
    reverse: {humain: freshSequence(), yautja: freshSequence()}};
}

// ---------------------------------------------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------------------------------------------

/** Adds the frame's events to a tally (pure). */
export function addIslesTallyV1(tally: Readonly<Record<string, number>>, events: readonly IslesOnboardingEventV1[] = []): Record<string, number> {
  const next: Record<string, number> = {...tally};
  for (const event of events) {
    if (!event || typeof event.type !== "string") continue;
    const amount = typeof event.amount === "number" && Number.isFinite(event.amount) ? Math.max(0, event.amount) : 1;
    next[event.type] = (next[event.type] ?? 0) + amount;
    if (event.tag) next[event.type + ":" + event.tag] = (next[event.type + ":" + event.tag] ?? 0) + amount;
  }
  return next;
}

/** Evaluates a condition against a tally and a snapshot. */
export function islesConditionMetV1(condition: IslesConditionV1, tally: Readonly<Record<string, number>>, snapshot: IslesOnboardingSnapshotV1): boolean {
  if ("all" in condition) return condition.all.every(inner => islesConditionMetV1(inner, tally, snapshot));
  if ("any" in condition) return condition.any.some(inner => islesConditionMetV1(inner, tally, snapshot));
  if ("tally" in condition) return (tally[condition.tally] ?? 0) >= condition.atLeast;
  const value = snapshot[condition.state];
  if ("equals" in condition) return value === condition.equals;
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if ("atLeast" in condition) return value >= condition.atLeast;
  return value <= condition.atMost;
}

/** Replaces `{touche:<action>}` with the bound key label and `{perteAlerte}` with the alert-lose seconds. */
export function formatIslesOnboardingTextV1(text: string, keyLabel?: (actionId: string) => string, snapshot: IslesOnboardingSnapshotV1 = {}): string {
  return text
    .replace(/\{touche:([A-Za-z]+)\}/g, (_, id: string) => keyLabel ? keyLabel(id) : id)
    .replace(/\{perteAlerte\}/g, () => String(typeof snapshot.alertLoseSeconds === "number" ? snapshot.alertLoseSeconds : 30));
}

const line = (id: string, speaker: string, channel: IslesLineChannelV1, raw: string, input: IslesOnboardingInputV1): IslesOnboardingLineV1 => {
  const text = formatIslesOnboardingTextV1(raw, input.keyLabel, input.snapshot);
  return {id, speaker, channel, text, seconds: islesLineSecondsV1(text)};
};

/** Advances one active step machine; emits start lines of every step reached and at most one nudge. */
function advanceSequence(sequence: IslesSequenceStateV1, steps: readonly IslesStepDefV1[], input: IslesOnboardingInputV1,
  speaker: string, channel: IslesLineChannelV1, prefix: string): {sequence: IslesSequenceStateV1; lines: IslesOnboardingLineV1[]} {
  const lines: IslesOnboardingLineV1[] = [];
  const tally = addIslesTallyV1(sequence.tally, input.events);
  let {step, stepSeconds, nudged} = sequence;
  stepSeconds += Math.max(0, Number.isFinite(input.dt) ? input.dt : 0);
  let guard = steps.length + 1;
  while (step < steps.length && islesConditionMetV1(steps[step].done, tally, input.snapshot) && guard-- > 0) {
    step += 1; stepSeconds = 0; nudged = false;
    if (step < steps.length) lines.push(line(`${prefix}:${steps[step].id}`, speaker, channel, steps[step].line, input));
  }
  if (step >= steps.length) return {sequence: {status: "done", step, stepSeconds: 0, nudged: false, tally}, lines};
  if (!nudged && stepSeconds >= steps[step].nudgeAfter) {
    nudged = true;
    lines.push(line(`${prefix}:${steps[step].id}:relance`, speaker, channel, steps[step].nudge, input));
  }
  return {sequence: {status: "active", step, stepSeconds, nudged, tally}, lines};
}

/** Output of one onboarding frame. */
export interface IslesOnboardingStepV1 {
  readonly state: IslesOnboardingStateV1;
  /** Lines to queue on the subtitle/glyph strip (show only when subtitles or glyphs are visible). */
  readonly lines: readonly IslesOnboardingLineV1[];
  /** Current guided objective for the HUD, or null. */
  readonly objective: string | null;
}

/**
 * One frame of the guided hunt and the tips. Call every frame of free hunt (not during Chasse inversée, not paused).
 * The guided hunt starts in Verdant when the switch is on, runs only while the hunter is in Verdant, and resumes
 * where it stopped. Tips are suppressed while the guided hunt runs, except safety tips (`always`).
 */
export function stepIslesOnboardingV1(state: IslesOnboardingStateV1, input: IslesOnboardingInputV1, switches: IslesOnboardingSwitchesV1): IslesOnboardingStepV1 {
  const lines: IslesOnboardingLineV1[] = [];
  let guided = state.guided;
  let faultShown = state.faultShown;
  const inVerdant = input.snapshot.island === ISLES_GUIDED_ISLAND_V1;
  const steps = ISLES_GUIDED_HUNT_STEPS_V1;
  if (switches.guidedHunt && inVerdant && guided.status === "pending") {
    guided = {...guided, status: "active"};
    lines.push(line(`guide:${steps[guided.step].id}`, ISLES_GUIDE_SPEAKER_V1, "glyphes", steps[guided.step].line, input));
  }
  const guiding = switches.guidedHunt && inVerdant && guided.status === "active";
  if (guiding) {
    if (!faultShown && (input.events ?? []).some(event => event?.type === "fault")) {
      faultShown = true;
      lines.push(line("guide:faute", ISLES_GUIDE_SPEAKER_V1, "glyphes", ISLES_GUIDED_FAULT_LINE_V1, input));
    }
    const out = advanceSequence(guided, steps, input, ISLES_GUIDE_SPEAKER_V1, "glyphes", "guide");
    guided = out.sequence;
    lines.push(...out.lines);
    if (guided.status === "done") lines.push(line("guide:fin", ISLES_GUIDE_SPEAKER_V1, "glyphes", ISLES_GUIDED_DONE_LINE_V1, input));
  } else if (guided.status === "active") {
    // Outside Verdant or switched off: progress still counts so finished steps close on return.
    guided = {...guided, tally: addIslesTallyV1(guided.tally, input.events)};
  }
  const stillGuiding = switches.guidedHunt && inVerdant && guided.status === "active";
  let tipsShown = state.tipsShown;
  let tipCooldown = Math.max(0, state.tipCooldown - Math.max(0, Number.isFinite(input.dt) ? input.dt : 0));
  if (switches.tips) {
    const frameTally = addIslesTallyV1({}, input.events);
    const candidates = ISLES_TIPS_V1
      .filter(tip => !tipsShown.includes(tip.id))
      .filter(tip => tip.always || (!stillGuiding && tipCooldown <= 0))
      .filter(tip => islesConditionMetV1(tip.when, frameTally, input.snapshot))
      .sort((a, b) => b.priority - a.priority);
    const tip = candidates[0];
    if (tip) {
      tipsShown = [...tipsShown, tip.id];
      if (!tip.always) tipCooldown = ISLES_TIP_GAP_SECONDS_V1;
      lines.push(line(`conseil:${tip.id}`, ISLES_GUIDE_SPEAKER_V1, "glyphes", tip.text, input));
    }
  }
  const objective = stillGuiding ? steps[guided.step]?.objective ?? null : null;
  return {state: {...state, guided, faultShown, tipsShown, tipCooldown}, lines, objective};
}

// ---------------------------------------------------------------------------------------------------------------
// Reverse-hunt training
// ---------------------------------------------------------------------------------------------------------------

/** What the pre-match screen shows when the training is offered. */
export interface IslesReverseTrainingOfferV1 {
  readonly side: IslesReverseSideV1;
  readonly title: string;
  readonly text: string;
  readonly minutes: number;
  readonly accept: string;
  readonly skip: string;
}

/**
 * The offer to show before the first Chasse inversée on `side`, or null once it was played or skipped.
 * After a skip it is never offered again automatically; the menu can still open it ({@link islesOnboardingCommandV1}).
 */
export function islesReverseTrainingOfferV1(state: IslesOnboardingStateV1, side: IslesReverseSideV1): IslesReverseTrainingOfferV1 | null {
  if (state.reverse[side].status !== "pending") return null;
  return side === "humain"
    ? {side, title: "Entraînement · côté humain", minutes: ISLES_REVERSE_TRAINING_V1.minutes, accept: "S’entraîner (5 min)", skip: "Passer",
      text: "Sur la carte de Verdant, contre un Yautja lent : trouver une pièce, utiliser ta capacité de rôle, relever un équipier, appeler l’extraction et apprendre à te rendre."}
    : {side, title: "Entraînement · côté Yautja", minutes: ISLES_REVERSE_TRAINING_V1.minutes, accept: "S’entraîner (5 min)", skip: "Passer",
      text: "Sur la carte de Verdant, contre cinq humains : marquer, isoler, prendre un trophée, écouter les voix proches et la radio, et voir un humain se rendre."};
}

/** Output of one training frame. */
export interface IslesReverseTrainingStepV1 {
  readonly state: IslesOnboardingStateV1;
  readonly lines: readonly IslesOnboardingLineV1[];
  readonly objective: string | null;
  /** True on the frame the training ends; the caller returns to the reverse-hunt lobby. */
  readonly finished: boolean;
}

/** One frame of an active training on `side`. Does nothing unless that side is `active`. */
export function stepIslesReverseTrainingV1(state: IslesOnboardingStateV1, side: IslesReverseSideV1, input: IslesOnboardingInputV1): IslesReverseTrainingStepV1 {
  const sequence = state.reverse[side];
  if (sequence.status !== "active") return {state, lines: [], objective: null, finished: false};
  const steps = ISLES_REVERSE_TRAINING_STEPS_V1[side];
  const speaker = side === "yautja" ? ISLES_GUIDE_SPEAKER_V1 : "Entraînement";
  const channel: IslesLineChannelV1 = side === "yautja" ? "glyphes" : "interface";
  const out = advanceSequence(sequence, steps, input, speaker, channel, `inversee-${side}`);
  const finished = out.sequence.status === "done";
  const lines = [...out.lines];
  if (finished) lines.push(line(`inversee-${side}:fin`, speaker, channel, "Entraînement terminé. La file de Chasse inversée t’attend.", input));
  return {state: {...state, reverse: {...state.reverse, [side]: out.sequence}}, lines, objective: finished ? null : steps[out.sequence.step].objective, finished};
}

/** Player commands from menus and the pause screen. */
export type IslesOnboardingCommandV1 =
  | {readonly type: "skipGuided"}
  | {readonly type: "skipStep"}
  | {readonly type: "restartGuided"}
  | {readonly type: "resetTips"}
  | {readonly type: "acceptTraining"; readonly side: IslesReverseSideV1}
  | {readonly type: "skipTraining"; readonly side: IslesReverseSideV1};

/** Result of a command: new state and the lines to show. */
export interface IslesOnboardingCommandResultV1 {readonly state: IslesOnboardingStateV1; readonly lines: readonly IslesOnboardingLineV1[]}

/**
 * Applies a menu command. `acceptTraining` (re)starts a side from its first step, also after a skip or a finish
 * (menu « Rejouer l’entraînement »); `skipTraining` works from the offer and during the training.
 */
export function islesOnboardingCommandV1(state: IslesOnboardingStateV1, command: IslesOnboardingCommandV1, keyLabel?: (actionId: string) => string): IslesOnboardingCommandResultV1 {
  const input: IslesOnboardingInputV1 = {dt: 0, snapshot: {}, keyLabel};
  const steps = ISLES_GUIDED_HUNT_STEPS_V1;
  switch (command.type) {
  case "skipGuided":
    if (state.guided.status === "done" || state.guided.status === "skipped") return {state, lines: []};
    return {state: {...state, guided: {...state.guided, status: "skipped"}},
      lines: [line("guide:passe", ISLES_GUIDE_SPEAKER_V1, "glyphes", ISLES_GUIDED_SKIPPED_LINE_V1, input)]};
  case "skipStep": {
    const g = state.guided;
    if (g.status !== "active") return {state, lines: []};
    const step = g.step + 1;
    if (step >= steps.length) return {state: {...state, guided: {...g, status: "done", step, stepSeconds: 0, nudged: false}},
      lines: [line("guide:fin", ISLES_GUIDE_SPEAKER_V1, "glyphes", ISLES_GUIDED_DONE_LINE_V1, input)]};
    return {state: {...state, guided: {...g, step, stepSeconds: 0, nudged: false}},
      lines: [line(`guide:${steps[step].id}`, ISLES_GUIDE_SPEAKER_V1, "glyphes", steps[step].line, input)]};
  }
  case "restartGuided":
    return {state: {...state, guided: freshSequence("pending"), faultShown: false}, lines: []};
  case "resetTips":
    return {state: {...state, tipsShown: [], tipCooldown: 0}, lines: []};
  case "acceptTraining": {
    const side = command.side;
    const first = ISLES_REVERSE_TRAINING_STEPS_V1[side][0];
    const speaker = side === "yautja" ? ISLES_GUIDE_SPEAKER_V1 : "Entraînement";
    return {state: {...state, reverse: {...state.reverse, [side]: freshSequence("active")}},
      lines: [line(`inversee-${side}:${first.id}`, speaker, side === "yautja" ? "glyphes" : "interface", first.line, input)]};
  }
  case "skipTraining": {
    const current = state.reverse[command.side];
    if (current.status === "done") return {state, lines: []};
    return {state: {...state, reverse: {...state.reverse, [command.side]: {...current, status: "skipped"}}}, lines: []};
  }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Save
// ---------------------------------------------------------------------------------------------------------------

const isObject = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === "object" && !Array.isArray(raw);
const STATUSES: readonly IslesSequenceStatusV1[] = ["pending", "active", "done", "skipped"];

function normalizeSequence(raw: unknown, length: number): IslesSequenceStateV1 {
  if (!isObject(raw)) return freshSequence();
  const status = STATUSES.includes(raw.status as IslesSequenceStatusV1) ? raw.status as IslesSequenceStatusV1 : "pending";
  const step = Number.isInteger(raw.step) ? Math.min(length, Math.max(0, raw.step as number)) : 0;
  const tally: Record<string, number> = {};
  if (isObject(raw.tally)) for (const [key, value] of Object.entries(raw.tally))
    if (typeof value === "number" && Number.isFinite(value) && value > 0 && key.length < 64) tally[key] = value;
  const stepSeconds = typeof raw.stepSeconds === "number" && Number.isFinite(raw.stepSeconds) ? Math.max(0, raw.stepSeconds) : 0;
  if (status === "active" && step >= length) return {status: "done", step: length, stepSeconds: 0, nudged: false, tally};
  return {status, step, stepSeconds, nudged: raw.nudged === true, tally};
}

/** Reads a stored onboarding memory back; anything broken takes its default. */
export function normalizeIslesOnboardingV1(raw: unknown): IslesOnboardingStateV1 {
  const base = createIslesOnboardingV1();
  if (!isObject(raw) || raw.version !== 1) return base;
  const known = new Set(ISLES_TIPS_V1.map(tip => tip.id));
  const tipsShown = Array.isArray(raw.tipsShown) ? [...new Set(raw.tipsShown.filter((id): id is string => typeof id === "string" && known.has(id)))] : [];
  const reverse = isObject(raw.reverse) ? raw.reverse : {};
  return {
    version: 1,
    guided: normalizeSequence(raw.guided, ISLES_GUIDED_HUNT_STEPS_V1.length),
    tipsShown,
    tipCooldown: typeof raw.tipCooldown === "number" && Number.isFinite(raw.tipCooldown) ? Math.min(ISLES_TIP_GAP_SECONDS_V1, Math.max(0, raw.tipCooldown)) : 0,
    faultShown: raw.faultShown === true,
    reverse: {
      humain: normalizeSequence(reverse.humain, ISLES_REVERSE_TRAINING_STEPS_V1.humain.length),
      yautja: normalizeSequence(reverse.yautja, ISLES_REVERSE_TRAINING_STEPS_V1.yautja.length),
    },
  };
}

/** JSON-safe copy for the save. A training interrupted mid-way is stored as `pending` so it is offered again. */
export function serializeIslesOnboardingV1(state: IslesOnboardingStateV1): Record<string, unknown> {
  const s = normalizeIslesOnboardingV1(JSON.parse(JSON.stringify(state)));
  const reverseOut = (seq: IslesSequenceStateV1) => seq.status === "active" ? freshSequence("pending") : seq;
  return JSON.parse(JSON.stringify({...s, reverse: {humain: reverseOut(s.reverse.humain), yautja: reverseOut(s.reverse.yautja)}})) as Record<string, unknown>;
}
