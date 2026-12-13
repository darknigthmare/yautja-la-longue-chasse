/**
 * The Isles · Bible suite, trials: the eleven timed courses of I-AN-44 that the canopy of Verdant
 * (`trial` of islesFreeHuntV1.json, `canopee-verdant`) does not already cover. Design: docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md
 * (I-AN-44), ISLES_ARCHIPEL_ZONES_20261128.md (canyons, Ashgrove, ruins), ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md
 * (roofs of Calder, of Maple Hollow, stadium roofs), ISLES_FICHES_MISSIONS_20261122.md (trials opened by I-AN-05/23/26),
 * choices recorded in docs/campagne/ISLES_SUITE_EVENTS_20261213.md.
 *
 * Everything is pure and deterministic. A course is a list of rings placed in metres from the anchor of a zone of the
 * archipelago, `h` metres above the surface under it (the roof of a building if there is one, else the ground or the water);
 * the caller injects `zoneAt` (for example `islesBibleAnchorV1` bound to the source and the Bible world) and `surfaceAt`
 * (the mode's tile height, buildings included), so the module never reads the world itself. Ring offsets were re-anchored
 * on 13 December 2026 against the generated world (recette D1): rooftop rings over flat roofs, swim rings over open water,
 * the others over clear ground, never inside geometry. Medal times are computed from the length of the route:
 *
 *   gold   = ceil( horizontal / speed[mode] + ascent / climbSpeed + rings × ringSeconds )
 *   silver = ceil( gold × medalFactors.argent )      bronze = ceil( gold × medalFactors.bronze )
 *
 * `ascent` is the sum of the rises between resolved ring heights (world metres) when the rings are given, else between
 * the data `h` (ring heights above their surface only). `medalFactors` (1.375 and 1.875) are those of the canopy of Verdant (40 / 55 / 75 s), so every course keeps its ratio.
 */

/** How the hunter moves on a course; each mode has its own gold speed and ring radius. */
export type IslesSuiteTrialModeV1 = "rooftop" | "climb" | "canyon" | "cable" | "ice" | "swim";

/** Medal names, as the canopy of Verdant writes them in `trialMedals`. */
export type IslesSuiteMedalV1 = "or" | "argent" | "bronze";

/** One ring: `at` metres [east, south] from the anchor of `zone` (default: the zone of the course), `h` metres above the
 * surface under it (roof, ground or water, as `surfaceAt` reports it). */
export interface IslesSuiteRingV1 { at: [number, number]; h: number; zone?: string }

/** What must be true for a course to open (all the given fields), kept in the save once true. */
export interface IslesSuiteTrialUnlockV1 {
  /** The course is opened by the reward `trial` of this annex (I-AN-05, I-AN-23, I-AN-26): only the save opens it. */
  annex?: string;
  /** The hunter has set foot on this island. */
  visited?: string;
  /** Minimum reputation of the hunter (Grayhaven opens at 9 after the arc of Hale). */
  reputation?: number;
}

/** When a course can be started (outside of it the start point offers nothing). */
export interface IslesSuiteTrialWindowV1 {
  /** Hours [from, to) of the game day; `from > to` runs past midnight. */
  hours?: [number, number];
  /** Weather types of islesLivingWorldV1.json under which the course is open. */
  weather?: string[];
}

/** One timed course. */
export interface IslesSuiteTrialV1 {
  id: string; label: string; island: string; zone: string; mode: IslesSuiteTrialModeV1;
  /** Player-facing French line shown at the start point. */
  brief: string;
  rings: IslesSuiteRingV1[];
  unlock: IslesSuiteTrialUnlockV1;
  window?: IslesSuiteTrialWindowV1;
  /** Below this absolute height (metres above sea level), grounded, once the first ring is passed, the course is lost
   * (the street under the roofs of Calder, the arena…). Every ring's surface stays above it (checked by the tests). */
  failBelow?: number;
}

/** Tuning shared by every course. */
export interface IslesSuiteTrialsRulesV1 {
  /** Gold speed in m/s along the ground for each mode. */
  speed: Record<IslesSuiteTrialModeV1, number>;
  /** Ring radius in metres for each mode. */
  ringRadius: Record<IslesSuiteTrialModeV1, number>;
  /** Vertical tolerance around the ring height, metres. */
  ringHeightTolerance: number;
  /** Gold speed of a climb, m/s of ascent. */
  climbSpeed: number;
  /** Seconds granted per ring (the turn, the aim of the grapple). */
  ringSeconds: number;
  /** Silver and bronze times are the gold time times these factors. */
  medalFactors: Record<IslesSuiteMedalV1, number>;
  /** Honour of each medal, the first time it is won (the canopy gives 150 / 100 / 50). */
  medalHonor: Record<IslesSuiteMedalV1, number>;
  /** A run is lost after bronze × this factor. */
  timeoutFactor: number;
  trials: IslesSuiteTrialV1[];
}

/** Default data. Ring offsets keep every course between about 350 m and 900 m, inside its zone. */
export const ISLES_SUITE_TRIALS_V1: IslesSuiteTrialsRulesV1 = {
  speed: {rooftop: 7, climb: 4.5, canyon: 6.5, cable: 8, ice: 5.5, swim: 2.2},
  ringRadius: {rooftop: 3.5, climb: 3, canyon: 4, cable: 4, ice: 4.5, swim: 5},
  ringHeightTolerance: 4,
  climbSpeed: 1.6,
  ringSeconds: 1.5,
  medalFactors: {or: 1, argent: 1.375, bronze: 1.875},
  medalHonor: {or: 150, argent: 100, bronze: 50},
  timeoutFactor: 1.5,
  trials: [
    {id: "toits-de-calder", label: "Les toits de Calder", island: "calder", zone: "4.1", mode: "rooftop", failBelow: 20,
      brief: "Du toit de la bourse à la tour Hale, sans toucher la rue.",
      unlock: {visited: "calder"}, window: {hours: [20, 5]},
      rings: [{at: [-14, 12], h: 1.5}, {at: [76, -26], h: 1.5}, {at: [166, -6], h: 1.5}, {at: [184, 10], h: 1.5}, {at: [290, 60], h: 1.5},
        {at: [340, 116], h: 1.5}, {at: [378, 208], h: 1.5}, {at: [442, 260], h: 1.5}]},
    {id: "canyons-de-redmesa", label: "Les canyons", island: "redmesa", zone: "1S.1", mode: "canyon", failBelow: 2,
      brief: "Par les arches et les corniches, d'une source à l'autre.",
      unlock: {visited: "redmesa"}, window: {weather: ["clair", "canicule", "brouillard"]},
      rings: [{at: [0, 0], h: 1.5}, {at: [90, 40], h: 1.5}, {at: [170, 104], h: 1.5}, {at: [240, 190], h: 1.5}, {at: [328, 230], h: 1.5},
        {at: [420, 278], h: 1.5}, {at: [500, 320], h: 1.5}, {at: [560, 400], h: 1.5}]},
    {id: "telepherique-de-hollowpine", label: "Le téléphérique", island: "hollowpine", zone: "2.2", mode: "cable", failBelow: 4,
      brief: "Sur le câble et les pylônes, de la gare basse au sommet.",
      unlock: {annex: "I-AN-23"},
      // ISLES-BIBLE-SUITE-2: the upper line drawn by the lookout feature (islesArchipelagoFeaturesV1 SUMMIT_CABLE), lower station
      // (6 m), four pylons (12 to 30 m), upper station (36 m).
      rings: [{at: [-139, 161], h: 1.5}, {at: [-127, 121], h: 1.5}, {at: [-115, 81], h: 1.5}, {at: [-103, 41], h: 1.5}, {at: [-91, 1], h: 1.5},
        {at: [-79, -39], h: 1.5}]},
    {id: "glacier-de-frost-isle", label: "Le glacier", island: "frost-isle", zone: "13.3", mode: "ice", failBelow: 0,
      brief: "Sur la glace et entre les crevasses, jusqu'au front du glacier.",
      unlock: {visited: "frost-isle"}, window: {weather: ["clair", "neige", "brouillard"]},
      rings: [{at: [0, 0], h: 1.5}, {at: [80, 60], h: 1.5}, {at: [150, 134], h: 1.5}, {at: [240, 188], h: 1.5}, {at: [330, 258], h: 1.5},
        {at: [400, 340], h: 1.5}, {at: [460, 420], h: 1.5}]},
    {id: "blizzard-de-frost-isle", label: "Le blizzard", island: "frost-isle", zone: "13.1", mode: "ice", failBelow: 0,
      brief: "Les balises de Northwick, à l'aveugle, pendant que le blizzard souffle.",
      unlock: {annex: "I-AN-26"}, window: {weather: ["blizzard", "neige"]},
      rings: [{at: [52, -40], h: 1.5}, {at: [122, 52], h: 1.5}, {at: [124, 70], h: 1.5}, {at: [244, 140], h: 1.5}, {at: [244, 220], h: 1.5},
        {at: [244, 234], h: 1.5}]},
    {id: "passes-des-shallows", label: "Les passes", island: "shallows", zone: "10.2", mode: "swim",
      brief: "Trois passes de la mangrove à la nage, de nuit, entre les requins.",
      unlock: {annex: "I-AN-05"}, window: {hours: [21, 5]},
      rings: [{at: [-8, 22], h: 0.5}, {at: [76, 42], h: 0.5}, {at: [140, 46], h: 0.5}, {at: [224, 104], h: 0.5}, {at: [292, 134], h: 0.5}]},
    {id: "toits-de-maple-hollow", label: "Les toits de Maple Hollow", island: "hollowpine", zone: "2.4", mode: "rooftop", failBelow: 3,
      brief: "De porche en garage, toute la Main Street par les toits, avant que les chiens n'aboient.",
      unlock: {visited: "hollowpine", reputation: 2}, window: {hours: [22, 5]},
      rings: [{at: [-6, 10], h: 1.5}, {at: [44, 10], h: 1.5}, {at: [85, 9], h: 1.5}, {at: [130, 25], h: 1.5}, {at: [189, 28], h: 1.5},
        {at: [224, 50], h: 1.5}, {at: [270, 60], h: 1.5}, {at: [298, 80], h: 1.5}]},
    {id: "tribunes-des-jumelles", label: "Les tribunes des Jumelles", island: "calder", zone: "4.17", mode: "climb", failBelow: 8,
      brief: "Le toit du stade vide et ses mâts d'éclairage ; jamais un soir de match.",
      unlock: {visited: "calder", reputation: 3}, window: {hours: [1, 5]},
      // ISLES-BIBLE-SUITE-2: around the roof band of the bowl (33 m) by its four floodlight masts (48 m), islesArchipelagoFeaturesV1.
      rings: [{at: [-338, 0], h: 1.5}, {at: [-312, -94], h: 1.5}, {at: [-190, -114], h: 1.5}, {at: [-68, -94], h: 1.5}, {at: [-42, 0], h: 1.5},
        {at: [-68, 94], h: 1.5}, {at: [-190, 114], h: 1.5}]},
    {id: "ruines-de-solana", label: "Les ruines antiques", island: "solana", zone: "11.4", mode: "climb", failBelow: 2,
      brief: "Des gradins du théâtre aux colonnes du temple, sans poser pied dans l'arène.",
      unlock: {visited: "solana"}, window: {hours: [19, 7]},
      rings: [{at: [0, 0], h: 1.5}, {at: [30, -20], h: 1.5}, {at: [60, -45], h: 1.5}, {at: [110, -40], h: 1.5}, {at: [150, -10], h: 1.5},
        {at: [190, 20], h: 1.5}, {at: [230, 40], h: 1.5}]},
    {id: "grande-roue-d-ashgrove", label: "La grande roue d'Ashgrove", island: "grayhaven", zone: "1N.4", mode: "climb",
      brief: "La fête foraine rouillée, les autos tamponneuses, puis la grande roue figée jusqu'à sa nacelle haute.",
      unlock: {visited: "grayhaven", reputation: 9},
      // ISLES-BIBLE-SUITE-2: from the bumper cars up the nacelles of the wheel (shape `wheel` of 1N.4-roue): 31, 37.5 and 40 m.
      rings: [{at: [-110, -20], h: 1.5}, {at: [-160, -60], h: 1.5}, {at: [-190, -80], h: 3}, {at: [-206, -131], h: 1.5}, {at: [-200, -131], h: 1.5},
        {at: [-190, -131], h: 1.5}]},
    {id: "calanques-de-solana", label: "Les calanques", island: "solana", zone: "11.5", mode: "canyon", failBelow: 0,
      brief: "Falaise, saut dans l'eau, falaise : d'une crique à l'autre.",
      unlock: {visited: "solana", reputation: 2}, window: {weather: ["clair", "canicule"]},
      rings: [{at: [2, 18], h: 1.5}, {at: [70, 40], h: 1.5}, {at: [130, 90], h: 1.5}, {at: [202, 118], h: 1.5}, {at: [272, 170], h: 1.5},
        {at: [342, 204], h: 1.5}, {at: [410, 242], h: 1.5}]},
  ],
};

/** Ring centres in metres, world coordinates (x east, z south, y up). */
export interface IslesSuiteRingPointV1 { x: number; y: number; z: number }

/** Where a zone is anchored in metres; `null` when the zone is not in the world (the course is then skipped). */
export type IslesSuiteZoneAtV1 = (zoneId: string) => {x: number; z: number} | null;

/** Height in metres of the surface a hunter stands on at a world point: roof of a building if any, else ground (or water). */
export type IslesSuiteSurfaceAtV1 = (x: number, z: number) => number;

/** Resolves the rings of a course in world metres (`y` = surface under the ring + `h`), or `null` if a zone is unknown. */
export function islesSuiteTrialRingsV1(trial: IslesSuiteTrialV1, zoneAt: IslesSuiteZoneAtV1, surfaceAt: IslesSuiteSurfaceAtV1): IslesSuiteRingPointV1[] | null {
  const out: IslesSuiteRingPointV1[] = [];
  for (const ring of trial.rings) {
    const anchor = zoneAt(ring.zone ?? trial.zone);
    if (!anchor) return null;
    const x = anchor.x + ring.at[0], z = anchor.z + ring.at[1];
    out.push({x, y: surfaceAt(x, z) + ring.h, z});
  }
  return out;
}

/** Horizontal length, total ascent and ring count of a course; the ascent uses the resolved `rings` when given. */
export function islesSuiteTrialLengthV1(trial: IslesSuiteTrialV1, rings?: readonly IslesSuiteRingPointV1[] | null): {horizontal: number; ascent: number; rings: number} {
  let horizontal = 0, ascent = 0;
  for (let i = 1; i < trial.rings.length; i++) {
    const a = trial.rings[i - 1], b = trial.rings[i];
    if ((a.zone ?? trial.zone) !== (b.zone ?? trial.zone)) throw new Error(trial.id + " : anneaux de zones différentes, longueur à calculer sur les points résolus");
    horizontal += Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]);
    ascent += Math.max(0, rings && rings.length === trial.rings.length ? rings[i].y - rings[i - 1].y : b.h - a.h);
  }
  return {horizontal, ascent, rings: trial.rings.length};
}

/** Medal times in seconds (see the formula at the top of the file): a run at or under the time wins the medal. */
export function islesSuiteTrialMedalTimesV1(trial: IslesSuiteTrialV1, rules: Pick<IslesSuiteTrialsRulesV1, "speed" | "climbSpeed" | "ringSeconds" | "medalFactors"> = ISLES_SUITE_TRIALS_V1,
  resolved?: readonly IslesSuiteRingPointV1[] | null): Record<IslesSuiteMedalV1, number> {
  const {horizontal, ascent, rings} = islesSuiteTrialLengthV1(trial, resolved);
  const gold = Math.ceil(horizontal / rules.speed[trial.mode] + ascent / rules.climbSpeed + rings * rules.ringSeconds);
  return {or: gold, argent: Math.ceil(gold * rules.medalFactors.argent), bronze: Math.ceil(gold * rules.medalFactors.bronze)};
}

/** What the save keeps of the trials (see the integration contract). */
export interface IslesSuiteTrialsSaveV1 {
  /** Courses opened (by an annex reward or once their unlock held). */
  unlocked: string[];
  /** Best time in seconds of each course, tenths. */
  best: Record<string, number>;
  /** Medals already won on each course (honour is given once per medal). */
  medals: Record<string, IslesSuiteMedalV1[]>;
}

/** An empty trials save. */
export function createIslesSuiteTrialsSaveV1(): IslesSuiteTrialsSaveV1 { return {unlocked: [], best: {}, medals: {}}; }

/** Context of the unlock and window checks. */
export interface IslesSuiteTrialContextV1 { visited: string[]; reputation: number; hour: number; weather: string }

/** Whether the course is open for good: already in the save, or every unlock field (except `annex`) holds. */
export function islesSuiteTrialUnlockedV1(trial: IslesSuiteTrialV1, save: IslesSuiteTrialsSaveV1, ctx: Pick<IslesSuiteTrialContextV1, "visited" | "reputation">): boolean {
  if (save.unlocked.includes(trial.id)) return true;
  const u = trial.unlock;
  if (u.annex) return false;
  if (u.visited && !ctx.visited.includes(u.visited)) return false;
  return !(u.reputation !== undefined && ctx.reputation < u.reputation);
}

/** Whether the hour and the weather let the course start now. */
export function islesSuiteTrialInWindowV1(trial: IslesSuiteTrialV1, ctx: Pick<IslesSuiteTrialContextV1, "hour" | "weather">): boolean {
  const w = trial.window;
  if (!w) return true;
  if (w.weather && !w.weather.includes(ctx.weather)) return false;
  if (w.hours) {
    const [from, to] = w.hours, h = ((ctx.hour % 24) + 24) % 24;
    if (from <= to ? h < from || h >= to : h < from && h >= to) return false;
  }
  return true;
}

/** Courses newly opened by the context, to add to `save.unlocked` (with a log line each). */
export function islesSuiteTrialsNewlyUnlockedV1(rules: IslesSuiteTrialsRulesV1, save: IslesSuiteTrialsSaveV1, ctx: Pick<IslesSuiteTrialContextV1, "visited" | "reputation">): IslesSuiteTrialV1[] {
  return rules.trials.filter(t => !save.unlocked.includes(t.id) && islesSuiteTrialUnlockedV1(t, save, ctx));
}

/** Opens a course given by an annex reward (`reward.trial`); returns the same save if already open or unknown. */
export function islesSuiteTrialOpenV1(rules: IslesSuiteTrialsRulesV1, save: IslesSuiteTrialsSaveV1, trialId: string): IslesSuiteTrialsSaveV1 {
  if (save.unlocked.includes(trialId) || !rules.trials.some(t => t.id === trialId)) return save;
  return {...save, unlocked: [...save.unlocked, trialId]};
}

/** States of a run; transitions: idle → running → finished | failed, and finished/failed → idle on the next start. */
export type IslesSuiteRunPhaseV1 = "idle" | "running" | "finished" | "failed";

/** Explicit transition table of a run. */
export const ISLES_SUITE_RUN_TRANSITIONS_V1: Record<IslesSuiteRunPhaseV1, readonly IslesSuiteRunPhaseV1[]> = {
  idle: ["running"], running: ["finished", "failed"], finished: ["running", "idle"], failed: ["running", "idle"],
};

/** A run under way. `next` is the index of the next ring; the clock starts at ring 0. */
export interface IslesSuiteRunV1 {
  phase: IslesSuiteRunPhaseV1; trialId: string | null; next: number; startedAt: number | null;
  seconds: number | null; medal: IslesSuiteMedalV1 | null; reason: string | null;
}

/** A run with no course. */
export function createIslesSuiteRunV1(): IslesSuiteRunV1 { return {phase: "idle", trialId: null, next: 0, startedAt: null, seconds: null, medal: null, reason: null}; }

/** Starts a course if it is open and in its window; otherwise returns the run unchanged with `reason`. */
export function islesSuiteTrialStartV1(run: IslesSuiteRunV1, trial: IslesSuiteTrialV1, save: IslesSuiteTrialsSaveV1, ctx: IslesSuiteTrialContextV1): IslesSuiteRunV1 {
  if (!ISLES_SUITE_RUN_TRANSITIONS_V1[run.phase].includes("running")) return {...run, reason: "Une épreuve est déjà en cours."};
  if (!islesSuiteTrialUnlockedV1(trial, save, ctx)) return {...run, reason: "Épreuve encore fermée."};
  if (!islesSuiteTrialInWindowV1(trial, ctx)) return {...run, reason: "Pas maintenant : l'heure ou le temps ne s'y prêtent pas."};
  return {phase: "running", trialId: trial.id, next: 0, startedAt: null, seconds: null, medal: null, reason: null};
}

/** Result of one step of a run. */
export interface IslesSuiteRunStepV1 {
  run: IslesSuiteRunV1; save: IslesSuiteTrialsSaveV1;
  /** Ring just passed (index), if any. */
  passed: number | null;
  /** Honour to add once (first win of a medal); 0 otherwise. */
  honor: number;
  /** Player-facing French lines for the hunter's log. */
  notes: string[];
}

/**
 * One step of a running course, called every frame (or on a slower tick) with the hunter's position in world metres and
 * the game clock in seconds. Passing ring 0 starts the clock; passing the last ring finishes the run and grades it.
 * The run fails when the hunter stands on the ground below `failBelow` after ring 0, or after bronze × `timeoutFactor`.
 */
export function islesSuiteTrialStepV1(run: IslesSuiteRunV1, rules: IslesSuiteTrialsRulesV1, save: IslesSuiteTrialsSaveV1, input: {
  rings: IslesSuiteRingPointV1[]; hunter: {x: number; y: number; z: number; grounded: boolean}; nowSeconds: number;
}): IslesSuiteRunStepV1 {
  const none = {run, save, passed: null, honor: 0, notes: [] as string[]};
  if (run.phase !== "running" || !run.trialId) return none;
  const trial = rules.trials.find(t => t.id === run.trialId);
  if (!trial || input.rings.length === 0) return none;
  const times = islesSuiteTrialMedalTimesV1(trial, rules, input.rings);
  if (run.startedAt !== null) {
    if (input.nowSeconds - run.startedAt > times.bronze * rules.timeoutFactor)
      return {...none, run: {...run, phase: "failed", reason: "temps"}, notes: ["Épreuve manquée : trop lent."]};
    if (trial.failBelow !== undefined && input.hunter.grounded && input.hunter.y < trial.failBelow)
      return {...none, run: {...run, phase: "failed", reason: "chute"}, notes: ["Épreuve manquée : le chasseur a touché le sol."]};
  }
  const ring = input.rings[run.next], h = input.hunter;
  if (Math.hypot(ring.x - h.x, ring.z - h.z) > rules.ringRadius[trial.mode] || Math.abs(ring.y - h.y) > rules.ringHeightTolerance) return none;
  const passed = run.next, startedAt = passed === 0 ? input.nowSeconds : run.startedAt;
  if (passed + 1 < input.rings.length) return {...none, run: {...run, next: passed + 1, startedAt}, passed};
  return finish(trial, rules, save, {...run, next: passed + 1, startedAt}, input.nowSeconds, passed, input.rings);
}

function finish(trial: IslesSuiteTrialV1, rules: IslesSuiteTrialsRulesV1, save: IslesSuiteTrialsSaveV1, run: IslesSuiteRunV1, now: number, passed: number,
  rings: readonly IslesSuiteRingPointV1[]): IslesSuiteRunStepV1 {
  const seconds = Math.round((now - (run.startedAt ?? now)) * 10) / 10;
  const medal = islesSuiteTrialGradeV1(trial, rules, seconds, rings);
  const best = save.best[trial.id], had = save.medals[trial.id] ?? [];
  const first = medal !== null && !had.includes(medal);
  const honor = first ? rules.medalHonor[medal!] : 0;
  const next: IslesSuiteTrialsSaveV1 = {
    unlocked: save.unlocked.includes(trial.id) ? save.unlocked : [...save.unlocked, trial.id],
    best: {...save.best, [trial.id]: best === undefined || seconds < best ? seconds : best},
    medals: first ? {...save.medals, [trial.id]: [...had, medal!]} : save.medals,
  };
  const label = medal ? "médaille " + medal : "sans médaille";
  const notes = [trial.label + " : " + seconds.toFixed(1) + " s, " + label + (honor ? " (+" + honor + " honneur)" : "") + "."];
  return {run: {...run, phase: "finished", seconds, medal, reason: null}, save: next, passed, honor, notes};
}

/** The best medal a time earns on a course, or `null`. */
export function islesSuiteTrialGradeV1(trial: IslesSuiteTrialV1, rules: IslesSuiteTrialsRulesV1, seconds: number,
  rings?: readonly IslesSuiteRingPointV1[] | null): IslesSuiteMedalV1 | null {
  const t = islesSuiteTrialMedalTimesV1(trial, rules, rings);
  return seconds <= t.or ? "or" : seconds <= t.argent ? "argent" : seconds <= t.bronze ? "bronze" : null;
}

/** Abandons a running course (the hunter walked away from the start or opened a menu that ends it). */
export function islesSuiteTrialAbandonV1(run: IslesSuiteRunV1): IslesSuiteRunV1 {
  return run.phase === "running" ? {...run, phase: "failed", reason: "abandon"} : run;
}

/** Checks the data: ids unique, at least 4 rings, known modes, and a route length in the designed range. */
export function islesSuiteTrialsValidateV1(rules: IslesSuiteTrialsRulesV1, minMeters = 150, maxMeters = 1200): string[] {
  const problems: string[] = [], seen = new Set<string>();
  for (const t of rules.trials) {
    if (seen.has(t.id)) problems.push(t.id + " : identifiant en double");
    seen.add(t.id);
    if (t.rings.length < 4) problems.push(t.id + " : moins de 4 anneaux");
    if (!(t.mode in rules.speed)) problems.push(t.id + " : mode inconnu " + t.mode);
    const {horizontal} = islesSuiteTrialLengthV1(t);
    if (horizontal < minMeters || horizontal > maxMeters) problems.push(t.id + " : parcours de " + Math.round(horizontal) + " m");
  }
  return problems;
}
