/**
 * The Isles · Bible suite · the siege of Ironhook in five stages (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, I-AN-30 and
 * section 3.1; user decisions of 13 December 2026, section G).
 *
 * 1. La digue: cut the searchlights and take the guards of the only causeway, unseen if possible.
 * 2. La base: alert 3 at once; hold the barracks from the roofs.
 * 3. Le chantier naval: sink the patrol boats before they flee.
 * 4. La piste: bring the helicopter down before it takes off.
 * 5. Le labo ARGOS: Dr Haddad (non-combatant) is there; recover every weapon of the ARGOS trophy room; Major Petrov is the
 *    final boss (the boss definition `varenne` of islesSiegeIronhookV1.json is reused).
 *
 * Reward: the ancient weapon when every relic is recovered; the siege wakes Le Caporal (I-PNJ-29), whose trophy is taken
 * after the siege, at night, on the airfield.
 *
 * Pure and deterministic: no clock, no Math.random. Waves are seeded by (seed, stage, index) so every client of a room
 * drops the same soldiers with the same ids. All values of play live in `ISLES_SUITE_SIEGE_RULES_V1` and are passed in
 * (dependency injection), so tests and tuning can swap them.
 *
 * This module does not replace islesSiegeIronhookV1.ts by itself: see docs/campagne/ISLES_SUITE_ISLANDS_20261213.md and the
 * integration contract for the swap.
 */

/** The five stages, in order. */
export type IslesSuiteSiegeStageIdV1 = "digue" | "base" | "chantier" | "piste" | "labo";
/** The four suggested roles; `libre` is a hunter without a role (always allowed). */
export type IslesSuiteSiegeRoleV1 = "eclaireur" | "sabotage" | "assaut" | "tireur" | "libre";

/** A wave of reinforcements for one stage. */
export interface IslesSuiteSiegeWaveRuleV1 {
  firstSeconds: number; everySeconds: number;
  max: {solo: number; room: number};
  base: Record<string, number>; perExtraHunter: Record<string, number>;
  dropMeters: [number, number];
  text: string;
}

/** A spoken line, said once when its trigger first happens. */
export interface IslesSuiteSiegeLineV1 { id: string; speaker: string; text: string; on: string }

/** One stage of the siege. Only the goal fields of its kind are read. */
export interface IslesSuiteSiegeStageV1 {
  id: IslesSuiteSiegeStageIdV1;
  title: string;
  /** Zone of islesArchipelagoV1.json and offset in metres from its anchor (the stage centre). */
  zone: string; offset: [number, number]; radius: number;
  alertFloor: number;
  brief: string;
  /** What each suggested role is told for this stage (UI hint; roles stay free). */
  roles: Record<Exclude<IslesSuiteSiegeRoleV1, "libre">, string>;
  waves: IslesSuiteSiegeWaveRuleV1 | null;
  /** digue */
  lights?: string[]; lightHoldSeconds?: number; guards?: number; spottedAlert?: number;
  /** base */
  holdSeconds?: number; kills?: number; killsPerExtraHunter?: number;
  /** chantier */
  boats?: {id: string; health: number; leaveAtSeconds: number}[];
  /** piste */
  helicopter?: {health: number; spoolAtSeconds: number; takeoffSeconds: number};
  /** labo */
  relics?: {id: string; label: string}[]; relicHoldSeconds?: number; boss?: string;
}

/** Role modifiers: hold time factor (sabotage) and damage factors on boats and on the helicopter. */
export interface IslesSuiteSiegeRoleRuleV1 { label: string; hint: string; holdFactor: number; boatFactor: number; helicopterFactor: number; markSeconds: number }

/** Everything the siege reads. */
export interface IslesSuiteSiegeRulesV1 {
  id: string; annex: string; title: string; island: string; maxHunters: number;
  stages: IslesSuiteSiegeStageV1[];
  roles: Record<IslesSuiteSiegeRoleV1, IslesSuiteSiegeRoleRuleV1>;
  /** Suggested roles by number of hunters (1 to 4). */
  suggested: Record<string, IslesSuiteSiegeRoleV1[]>;
  /** Flags won on the islets that ease the siege. */
  intel: Record<string, {text: string; guardsLess?: number; laboWaveDelay?: number; relicHoldFactor?: number}>;
  /** Extra waves at the airfield per boat that escaped. */
  escapedBoatWaves: number;
  lines: IslesSuiteSiegeLineV1[];
  reward: {
    honor: number; codex: string;
    bonus: {unseenDigue: number; allBoats: number; helicopterDown: number};
    haddadHurtHonor: number;
    ancientWeapon: {id: string; label: string; text: string};
    partialText: string;
    flags: string[];
  };
  caporal: {
    id: string; label: string; type: string; zone: string; offset: [number, number]; nightOnly: boolean; maxAlert: number;
    trophy: {kind: string; label: string; honor: number}; text: string;
  };
}

/** The rules written from the Bible (numbers chosen here are explained in ISLES_SUITE_ISLANDS_20261213.md). */
export const ISLES_SUITE_SIEGE_RULES_V1: IslesSuiteSiegeRulesV1 = {
  id: "I-AN-30", annex: "I-AN-30", title: "Le siège d’Ironhook", island: "ironhook", maxHunters: 4,
  stages: [
    {id: "digue", title: "1. La digue", zone: "I.1", offset: [-260, 0], radius: 120, alertFloor: 0,
      brief: "Une seule entrée : la digue depuis Calder. Couper les quatre projecteurs et faire taire les gardes avant qu’ils ne donnent l’alerte.",
      roles: {eclaireur: "Repérer la ronde et marquer les gardes depuis l’eau.", sabotage: "Couper les projecteurs (maintenir G).",
        assaut: "Prendre les gardes de la digue, un par un.", tireur: "Couvrir les gardes du bout de la digue."},
      waves: null,
      lights: ["projecteur-1", "projecteur-2", "projecteur-3", "projecteur-4"], lightHoldSeconds: 3, guards: 6, spottedAlert: 3},
    {id: "base", title: "2. La base", zone: "I.1", offset: [0, 0], radius: 90, alertFloor: 3,
      brief: "Les sirènes hurlent : alerte 3. Tenir les casernes en couvrant les toits.",
      roles: {eclaireur: "Annoncer les vagues depuis le château d’eau.", sabotage: "Couper le groupe électrogène des casernes.",
        assaut: "Tenir la place d’armes.", tireur: "Tenir les toits."},
      waves: {firstSeconds: 10, everySeconds: 30, max: {solo: 3, room: 5}, base: {militaire: 2}, perExtraHunter: {militaire: 1}, dropMeters: [40, 80],
        text: "Renforts de la garnison : {n} soldats sortent des casernes."},
      holdSeconds: 120, kills: 8, killsPerExtraHunter: 3},
    {id: "chantier", title: "3. Le chantier naval", zone: "I.2", offset: [0, 0], radius: 90, alertFloor: 3,
      brief: "Les vedettes chauffent leurs moteurs. Les couler avant qu’elles ne quittent les abris : personne ne doit partir prévenir.",
      roles: {eclaireur: "Suivre les vedettes depuis les grues.", sabotage: "Couper les amarres et les moteurs.",
        assaut: "Monter à bord.", tireur: "Viser les réservoirs depuis les grues."},
      waves: {firstSeconds: 20, everySeconds: 40, max: {solo: 2, room: 3}, base: {militaire: 2}, perExtraHunter: {militaire: 1}, dropMeters: [40, 70],
        text: "Une section accourt sur les quais : {n} soldats."},
      boats: [{id: "vedette-1", health: 160, leaveAtSeconds: 90}, {id: "vedette-2", health: 160, leaveAtSeconds: 120}, {id: "vedette-3", health: 200, leaveAtSeconds: 150}]},
    {id: "piste", title: "4. La piste", zone: "I.4", offset: [0, 0], radius: 110, alertFloor: 3,
      brief: "L’hélicoptère de la garnison est sur la piste, rotor lancé. L’abattre avant qu’il décolle.",
      roles: {eclaireur: "Couper la vue des hangars.", sabotage: "Atteindre le réservoir de l’hélicoptère.",
        assaut: "Nettoyer les hangars.", tireur: "Viser le rotor depuis le château d’eau."},
      waves: {firstSeconds: 15, everySeconds: 35, max: {solo: 2, room: 3}, base: {militaire: 2}, perExtraHunter: {militaire: 1}, dropMeters: [50, 90],
        text: "Un camion de la piste dépose {n} soldats."},
      helicopter: {health: 300, spoolAtSeconds: 60, takeoffSeconds: 150}},
    {id: "labo", title: "5. Le labo ARGOS", zone: "I.3", offset: [0, 0], radius: 60, alertFloor: 4,
      brief: "Sous le labo, la salle des trophées d’ARGOS : les armes de Yautja tombés. Tout récupérer. Le Dr Haddad ne se bat pas.",
      roles: {eclaireur: "Voir à travers la vue thermique des agents.", sabotage: "Ouvrir les vitrines (maintenir G).",
        assaut: "Affronter le major Petrov.", tireur: "Tenir le couloir."},
      waves: {firstSeconds: 30, everySeconds: 45, max: {solo: 1, room: 2}, base: {argos: 2}, perExtraHunter: {argos: 1}, dropMeters: [20, 40],
        text: "{n} agents d’ARGOS descendent par l’escalier de service."},
      relics: [
        {id: "relique-lance", label: "une lance d’os et d’alliage"}, {id: "relique-disque", label: "un disque de lancer ébréché"},
        {id: "relique-masque", label: "un masque fendu"}, {id: "relique-gantelet", label: "un gantelet aux lames brisées"},
        {id: "relique-canon", label: "un canon d’épaule démonté"}, {id: "relique-glaive", label: "une lame ancienne, sous scellés"}],
      relicHoldSeconds: 2, boss: "varenne"}
  ],
  roles: {
    eclaireur: {label: "Éclaireur", hint: "voit et marque en premier", holdFactor: 1, boatFactor: 1, helicopterFactor: 1, markSeconds: 8},
    sabotage: {label: "Sabotage", hint: "coupe, ouvre et désamorce plus vite", holdFactor: 0.6, boatFactor: 1, helicopterFactor: 1, markSeconds: 0},
    assaut: {label: "Assaut", hint: "tient la place et monte à bord", holdFactor: 1, boatFactor: 1.25, helicopterFactor: 1, markSeconds: 0},
    tireur: {label: "Tireur", hint: "frappe de loin le rotor et les réservoirs", holdFactor: 1, boatFactor: 1, helicopterFactor: 1.5, markSeconds: 0},
    libre: {label: "Libre", hint: "aucun rôle", holdFactor: 1, boatFactor: 1, helicopterFactor: 1, markSeconds: 0}
  },
  suggested: {"1": ["libre"], "2": ["sabotage", "assaut"], "3": ["eclaireur", "sabotage", "assaut"], "4": ["eclaireur", "sabotage", "assaut", "tireur"]},
  intel: {
    "intel-mouettes": {text: "La ronde de la digue est connue : deux gardes de moins.", guardsLess: 2},
    "intel-cendres": {text: "Le code de l’escalier du labo est connu : les agents descendent plus tard, les vitrines s’ouvrent plus vite.", laboWaveDelay: 30, relicHoldFactor: 0.5}
  },
  escapedBoatWaves: 1,
  lines: [
    {id: "start", speaker: "Sœur-de-Pierre", on: "start", text: "Ironhook garde des choses qui sont à nous. Des armes de nos morts. Allez les chercher, ensemble."},
    {id: "spotted", speaker: "Radio de la garnison", on: "spotted", text: "Contact sur la digue ! Tous les postes, alerte trois !"},
    {id: "base", speaker: "Major Petrov (radio)", on: "stage:base", text: "Ce n’est pas un exercice. Personne ne quitte la base. Personne n’y entre."},
    {id: "chantier", speaker: "Major Petrov (radio)", on: "stage:chantier", text: "Les vedettes, larguez ! Prévenez le continent."},
    {id: "boat-escaped", speaker: "Radio de la garnison", on: "boat-escaped", text: "Une vedette a passé la passe. Elle appelle des renforts."},
    {id: "piste", speaker: "Major Petrov (radio)", on: "stage:piste", text: "Faites décoller l’appareil. Je veux des yeux au-dessus de l’îlot."},
    {id: "heli-airborne", speaker: "Radio de la garnison", on: "heli-airborne", text: "L’appareil est en l’air. Il tourne au-dessus du labo."},
    {id: "heli-down", speaker: "Radio de la garnison", on: "heli-down", text: "On a perdu l’appareil… On a perdu l’appareil !"},
    {id: "labo", speaker: "Dr Yusuf Haddad", on: "stage:labo", text: "Ne tirez pas… Je ne suis pas armé. Ce que vous cherchez est derrière la vitre. Prenez-le."},
    {id: "relics", speaker: "Dr Yusuf Haddad", on: "relics-all", text: "Trente ans à les étiqueter. Je n’ai jamais su leurs noms. Les vôtres le savent, n’est-ce pas ?"},
    {id: "petrov", speaker: "Major Petrov", on: "boss", text: "Trente ans de dossiers sur vous. Ce soir, j’en ferme un."},
    {id: "petrov-down", speaker: "Dr Yusuf Haddad", on: "boss-down", text: "Il pensait que les dossiers le protégeaient. Partez. Je dirai ce que j’ai vu, rien de plus."},
    {id: "won", speaker: "Sœur-de-Pierre", on: "won", text: "Les armes rentrent au vaisseau. Leurs porteurs ont enfin un nom sur la pierre."}
  ],
  reward: {
    honor: 8000, codex: "Le siège d’Ironhook",
    bonus: {unseenDigue: 600, allBoats: 500, helicopterDown: 800},
    haddadHurtHonor: -2000,
    ancientWeapon: {id: "arme-ancienne-ironhook", label: "La lame ancienne d’Ironhook", text: "Une lame de chasseur tombé, rendue au clan : elle rejoint l’armurerie du vaisseau."},
    partialText: "Des armes manquent encore : la salle des trophées reste ouverte jusqu’à ce que tout soit repris.",
    flags: ["siege-ironhook-done", "caporal-awake"]
  },
  caporal: {
    id: "le-caporal", label: "Le Caporal", type: "militaire", zone: "I.4", offset: [40, -30], nightOnly: true, maxAlert: 1,
    trophy: {kind: "le-caporal", label: "Le trophée du Caporal", honor: 2500},
    text: "Le Caporal sort seul sur la piste, la nuit, là où ses camarades sont tombés. Il vous attend."
  }
};

/** Per-stage progress kept while the stage runs. */
export interface IslesSuiteSiegeStateV1 {
  v: 1;
  status: "running" | "won" | "failed";
  /** Index of the stage under way (0 to 4); stays on the last stage once won. */
  stage: number;
  stageSeconds: number; totalSeconds: number;
  hunters: number;
  roles: Record<string, IslesSuiteSiegeRoleV1>;
  flags: string[];
  /** Seconds held on each hold target (searchlight, relic) this stage. */
  holds: Record<string, number>;
  lightsCut: string[]; guardsDown: number; spotted: boolean;
  baseKills: number;
  boats: Record<string, {health: number; state: "moored" | "sunk" | "escaped"}>;
  helicopter: {health: number; state: "grounded" | "spooling" | "down" | "airborne"};
  relics: string[]; bossDown: boolean; haddadHurt: boolean; civilHurt: boolean;
  /** Wave ids already dropped this stage. */
  waves: string[];
  /** Line ids already said. */
  said: string[];
}

/** What the world tells the siege this frame. */
export type IslesSuiteSiegeEventV1 =
  | {type: "spotted"}
  | {type: "hold"; target: string; seconds: number; hunter?: string}
  | {type: "kill"; personType: string}
  | {type: "boatHit"; boat: string; damage: number; hunter?: string}
  | {type: "helicopterHit"; damage: number; hunter?: string}
  | {type: "bossDown"; boss: string}
  | {type: "haddadHurt"}
  | {type: "civilHurt"}
  | {type: "wipe"};

/** A wave to spawn. */
export interface IslesSuiteSiegeWaveV1 { id: string; stage: IslesSuiteSiegeStageIdV1; at: {x: number; z: number}; people: {id: string; type: string; x: number; z: number}[]; text: string }

/** The result of one step. */
export interface IslesSuiteSiegeStepV1 {
  state: IslesSuiteSiegeStateV1;
  /** Lines to show (speaker: text), and short notes (stage changes, objectives). */
  lines: {speaker: string; text: string}[]; notes: string[];
  /** Level the alert of Ironhook must be raised to at least (0: nothing). */
  alertAtLeast: number;
  waves: IslesSuiteSiegeWaveV1[];
  /** Filled once, on the frame the siege is won. */
  reward: IslesSuiteSiegeRewardV1 | null;
  /** The boss to start this frame (the labo), or null. */
  startBoss: string | null;
}

/** The reward of a won siege. */
export interface IslesSuiteSiegeRewardV1 {
  honor: number; codex: string[]; flags: string[]; faults: number;
  items: {id: string; label: string; text: string}[];
  /** Relics brought back to the ship (lore trophies). */
  relics: string[];
  medals: {unseenDigue: boolean; allBoats: boolean; helicopterDown: boolean; haddadUnharmed: boolean};
  text: string;
}

const clampHunters = (rules: IslesSuiteSiegeRulesV1, n: number) => Math.max(1, Math.min(rules.maxHunters, Math.floor(Number.isFinite(n) ? n : 1)));

/** Suggested roles for `hunters` hunters (a suggestion only: every role, or none, may be taken by anyone). */
export function islesSuiteSiegeSuggestedRolesV1(rules: IslesSuiteSiegeRulesV1, hunters: number): IslesSuiteSiegeRoleV1[] {
  return [...(rules.suggested[String(clampHunters(rules, hunters))] ?? ["libre"])];
}

function emptyStage(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1, index: number): IslesSuiteSiegeStateV1 {
  const s = rules.stages[index];
  return {...state, stage: index, stageSeconds: 0, holds: {}, waves: [],
    lightsCut: s.id === "digue" ? [] : state.lightsCut, guardsDown: s.id === "digue" ? 0 : state.guardsDown, baseKills: s.id === "base" ? 0 : state.baseKills,
    boats: s.id === "chantier" ? Object.fromEntries((s.boats ?? []).map(b => [b.id, {health: b.health, state: "moored" as const}])) : state.boats,
    helicopter: s.id === "piste" ? {health: s.helicopter?.health ?? 0, state: "grounded"} : state.helicopter,
    relics: s.id === "labo" ? [] : state.relics, bossDown: s.id === "labo" ? false : state.bossDown};
}

/**
 * A new siege for `hunters` hunters. `roles` maps a hunter id to a chosen role (free; missing = `libre`). `flags` are the
 * world flags (islet intel such as `intel-mouettes`, `intel-cendres`).
 */
export function createIslesSuiteSiegeV1(rules: IslesSuiteSiegeRulesV1, init: {hunters: number; roles?: Record<string, IslesSuiteSiegeRoleV1>; flags?: readonly string[]}): IslesSuiteSiegeStateV1 {
  const base: IslesSuiteSiegeStateV1 = {v: 1, status: "running", stage: 0, stageSeconds: 0, totalSeconds: 0, hunters: clampHunters(rules, init.hunters),
    roles: {...(init.roles ?? {})}, flags: [...(init.flags ?? [])], holds: {}, lightsCut: [], guardsDown: 0, spotted: false, baseKills: 0,
    boats: {}, helicopter: {health: 0, state: "grounded"}, relics: [], bossDown: false, haddadHurt: false, civilHurt: false, waves: [], said: []};
  return emptyStage(rules, base, 0);
}

function intelSum(rules: IslesSuiteSiegeRulesV1, flags: readonly string[], key: "guardsLess" | "laboWaveDelay"): number {
  return flags.reduce((sum, f) => sum + (rules.intel[f]?.[key] ?? 0), 0);
}
function intelFactor(rules: IslesSuiteSiegeRulesV1, flags: readonly string[]): number {
  return flags.reduce((p, f) => p * (rules.intel[f]?.relicHoldFactor ?? 1), 1);
}

/** Guards to take on the causeway (intel removes some, never under 1). */
export function islesSuiteSiegeGuardsV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1): number {
  const s = rules.stages.find(x => x.id === "digue");
  return Math.max(1, (s?.guards ?? 0) - intelSum(rules, state.flags, "guardsLess"));
}

/** Kills needed to hold the base for these hunters. */
export function islesSuiteSiegeBaseKillsV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1): number {
  const s = rules.stages.find(x => x.id === "base");
  return (s?.kills ?? 0) + (s?.killsPerExtraHunter ?? 0) * (state.hunters - 1);
}

function roleOf(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1, hunter?: string): IslesSuiteSiegeRoleRuleV1 {
  return rules.roles[(hunter && state.roles[hunter]) || "libre"] ?? rules.roles.libre;
}

/** mulberry32 seeded by (seed, stage, wave). */
function random(seed: number, stage: number, wave: number): () => number {
  let a = (Math.imul((seed >>> 0) ^ 0x51ed270b, 2654435761) ^ Math.imul(stage + 7, 40503) ^ Math.imul(wave + 3, 69069)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Waves due for the current stage at `stageSeconds` (ids already dropped are skipped). */
export function islesSuiteSiegeWavesDueV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1, ctx: {seed: number; centre: {x: number; z: number} | null}): IslesSuiteSiegeWaveV1[] {
  const s = rules.stages[state.stage], w = s?.waves;
  if (!s || !w || !ctx.centre || state.status !== "running") return [];
  const room = state.hunters >= 2;
  let max = room ? w.max.room : w.max.solo;
  if (s.id === "piste") max += rules.escapedBoatWaves * Object.values(state.boats).filter(b => b.state === "escaped").length;
  const delay = s.id === "labo" ? intelSum(rules, state.flags, "laboWaveDelay") : 0;
  const out: IslesSuiteSiegeWaveV1[] = [];
  for (let index = 0; index < max; index++) {
    const id = `ihs:${s.id}:${index}`;
    if (state.waves.includes(id) || state.stageSeconds < w.firstSeconds + delay + index * w.everySeconds) continue;
    const rand = random(ctx.seed, state.stage, index), angle = rand() * Math.PI * 2, far = w.dropMeters[0] + rand() * (w.dropMeters[1] - w.dropMeters[0]);
    const at = {x: ctx.centre.x + Math.sin(angle) * far, z: ctx.centre.z + Math.cos(angle) * far};
    const table: Record<string, number> = {};
    for (const [t, n] of Object.entries(w.base)) table[t] = (table[t] ?? 0) + n;
    for (const [t, n] of Object.entries(w.perExtraHunter)) table[t] = (table[t] ?? 0) + n * (state.hunters - 1);
    const people: IslesSuiteSiegeWaveV1["people"] = [];
    let n = 0;
    for (const [type, count] of Object.entries(table).sort(([a], [b]) => (a < b ? -1 : 1))) {
      for (let i = 0; i < count; i++, n++) { const turn = (n / 6) * Math.PI * 2; people.push({id: `${id}:${n}`, type, x: at.x + Math.sin(turn) * 4, z: at.z + Math.cos(turn) * 4}); }
    }
    out.push({id, stage: s.id, at, people, text: w.text.replace("{n}", String(people.length))});
  }
  return out;
}

/** Whether the current stage's goal is met. */
export function islesSuiteSiegeStageDoneV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1): boolean {
  const s = rules.stages[state.stage];
  if (!s) return false;
  switch (s.id) {
    case "digue": return state.lightsCut.length >= (s.lights?.length ?? 0) && state.guardsDown >= islesSuiteSiegeGuardsV1(rules, state);
    case "base": return state.stageSeconds >= (s.holdSeconds ?? 0) && state.baseKills >= islesSuiteSiegeBaseKillsV1(rules, state);
    case "chantier": return Object.values(state.boats).every(b => b.state !== "moored");
    case "piste": return state.helicopter.state === "down" || state.helicopter.state === "airborne";
    case "labo": return state.bossDown && state.relics.length >= (s.relics?.length ?? 0);
  }
}

/** The reward of a won siege (pure: callable for a preview too). */
export function islesSuiteSiegeRewardV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1): IslesSuiteSiegeRewardV1 {
  const r = rules.reward, labo = rules.stages.find(s => s.id === "labo");
  const all = state.relics.length >= (labo?.relics?.length ?? 0);
  const medals = {unseenDigue: !state.spotted, allBoats: Object.values(state.boats).every(b => b.state === "sunk"),
    helicopterDown: state.helicopter.state === "down", haddadUnharmed: !state.haddadHurt};
  const honor = r.honor + (medals.unseenDigue ? r.bonus.unseenDigue : 0) + (medals.allBoats ? r.bonus.allBoats : 0)
    + (medals.helicopterDown ? r.bonus.helicopterDown : 0) + (medals.haddadUnharmed ? 0 : r.haddadHurtHonor);
  return {honor, codex: [r.codex], flags: [...r.flags, ...(all ? ["ironhook-relics-all"] : [])], faults: (state.haddadHurt ? 1 : 0) + (state.civilHurt ? 1 : 0),
    items: all ? [r.ancientWeapon] : [], relics: [...state.relics], medals, text: all ? r.ancientWeapon.text : r.partialText};
}

/**
 * One frame of the siege. `centre` gives the world point of a stage (zone anchor + offset), `seed` the room seed.
 * Returns the new state, lines, the alert floor, waves to spawn, the boss to start and, once, the reward.
 */
export function stepIslesSuiteSiegeV1(rules: IslesSuiteSiegeRulesV1, state0: IslesSuiteSiegeStateV1, input: {dt: number; seed: number;
  events?: readonly IslesSuiteSiegeEventV1[]; centre?: (zone: string, offset: [number, number]) => {x: number; z: number} | null}): IslesSuiteSiegeStepV1 {
  let state: IslesSuiteSiegeStateV1 = {...state0, holds: {...state0.holds}, boats: {...state0.boats}, helicopter: {...state0.helicopter},
    lightsCut: [...state0.lightsCut], relics: [...state0.relics], waves: [...state0.waves], said: [...state0.said]};
  const lines: IslesSuiteSiegeStepV1["lines"] = [], notes: string[] = [];
  let startBoss: string | null = null, reward: IslesSuiteSiegeRewardV1 | null = null;
  const say = (on: string) => {
    for (const l of rules.lines) if (l.on === on && !state.said.includes(l.id)) { state.said.push(l.id); lines.push({speaker: l.speaker, text: l.text}); }
  };
  if (state.status !== "running") return {state, lines, notes, alertAtLeast: 0, waves: [], reward: null, startBoss: null};
  if (state.totalSeconds === 0 && state.stageSeconds === 0) { say("start"); notes.push(rules.stages[state.stage].title + " : " + rules.stages[state.stage].brief); }
  const dt = Math.max(0, Number.isFinite(input.dt) ? input.dt : 0);
  state.stageSeconds += dt; state.totalSeconds += dt;
  let s = rules.stages[state.stage];
  let alertAtLeast = s.alertFloor, wiped = false;

  for (const e of input.events ?? []) {
    if (e.type === "wipe") { wiped = true; state = {...state, status: "failed"}; notes.push("Les chasseurs sont tombés. Le siège reprendra à : " + s.title); break; }
    if (e.type === "haddadHurt") { if (!state.haddadHurt) notes.push("Le Dr Haddad est blessé : il n’était pas armé."); state.haddadHurt = true; continue; }
    if (e.type === "civilHurt") { state.civilHurt = true; continue; }
    if (e.type === "spotted" && s.id === "digue") { if (!state.spotted) say("spotted"); state.spotted = true; continue; }
    if (e.type === "kill") {
      if (s.id === "digue") state.guardsDown++;
      else if (s.id === "base") state.baseKills++;
      continue;
    }
    if (e.type === "hold") {
      const role = roleOf(rules, state, e.hunter), lights = s.lights ?? [], relics = s.relics ?? [];
      if (s.id === "digue" && lights.includes(e.target) && !state.lightsCut.includes(e.target)) {
        state.holds[e.target] = (state.holds[e.target] ?? 0) + Math.max(0, e.seconds);
        if (state.holds[e.target] >= (s.lightHoldSeconds ?? 0) * role.holdFactor) { state.lightsCut.push(e.target); notes.push(`Projecteur coupé (${state.lightsCut.length}/${lights.length}).`); }
      } else if (s.id === "labo" && relics.some(r => r.id === e.target) && !state.relics.includes(e.target)) {
        state.holds[e.target] = (state.holds[e.target] ?? 0) + Math.max(0, e.seconds);
        if (state.holds[e.target] >= (s.relicHoldSeconds ?? 0) * role.holdFactor * intelFactor(rules, state.flags)) {
          state.relics.push(e.target);
          notes.push(`Repris : ${relics.find(r => r.id === e.target)?.label} (${state.relics.length}/${relics.length}).`);
          if (state.relics.length === relics.length) say("relics-all");
        }
      }
      continue;
    }
    if (e.type === "boatHit" && s.id === "chantier") {
      const b = state.boats[e.boat];
      if (!b || b.state !== "moored") continue;
      const health = b.health - Math.max(0, e.damage) * roleOf(rules, state, e.hunter).boatFactor;
      state.boats[e.boat] = {health: Math.max(0, health), state: health <= 0 ? "sunk" : "moored"};
      if (health <= 0) notes.push("Vedette coulée.");
      continue;
    }
    if (e.type === "helicopterHit" && s.id === "piste") {
      if (state.helicopter.state === "down" || state.helicopter.state === "airborne") continue;
      const health = state.helicopter.health - Math.max(0, e.damage) * roleOf(rules, state, e.hunter).helicopterFactor;
      state.helicopter = {health: Math.max(0, health), state: health <= 0 ? "down" : state.helicopter.state};
      if (health <= 0) say("heli-down");
      continue;
    }
    if (e.type === "bossDown" && s.id === "labo" && e.boss === s.boss) { state.bossDown = true; say("boss-down"); }
  }
  if (wiped) return {state, lines, notes, alertAtLeast: 0, waves: [], reward: null, startBoss: null};
  if (s.id === "digue" && state.spotted) alertAtLeast = Math.max(alertAtLeast, s.spottedAlert ?? 3);

  // Timers of the stage.
  if (s.id === "chantier") for (const b of s.boats ?? []) {
    const cur = state.boats[b.id];
    if (cur?.state === "moored" && state.stageSeconds >= b.leaveAtSeconds) { state.boats[b.id] = {...cur, state: "escaped"}; say("boat-escaped"); notes.push("Une vedette s’échappe."); }
  }
  if (s.id === "piste" && s.helicopter) {
    const h = state.helicopter;
    if (h.state === "grounded" && state.stageSeconds >= s.helicopter.spoolAtSeconds) { state.helicopter = {...h, state: "spooling"}; notes.push("Le rotor monte en régime."); }
    if ((state.helicopter.state === "grounded" || state.helicopter.state === "spooling") && state.stageSeconds >= s.helicopter.takeoffSeconds) { state.helicopter = {...state.helicopter, state: "airborne"}; say("heli-airborne"); }
  }

  const centreOf = (st: IslesSuiteSiegeStageV1) => input.centre?.(st.zone, st.offset) ?? null;
  const waves = islesSuiteSiegeWavesDueV1(rules, state, {seed: input.seed, centre: centreOf(s)});
  state.waves.push(...waves.map(w => w.id));
  for (const w of waves) notes.push(w.text);

  if (islesSuiteSiegeStageDoneV1(rules, state)) {
    if (state.stage === rules.stages.length - 1) {
      state.status = "won"; say("won");
      reward = islesSuiteSiegeRewardV1(rules, state);
    } else {
      state = emptyStage(rules, state, state.stage + 1);
      s = rules.stages[state.stage];
      alertAtLeast = Math.max(alertAtLeast, s.alertFloor);
      notes.push(s.title + " : " + s.brief);
      say("stage:" + s.id);
      if (s.id === "labo") { startBoss = s.boss ?? null; say("boss"); }
    }
  }
  return {state, lines, notes, alertAtLeast, waves, reward, startBoss};
}

/** After a wipe: the siege resumes at the start of the stage it failed (that stage's progress is reset). */
export function islesSuiteSiegeRetryV1(rules: IslesSuiteSiegeRulesV1, state: IslesSuiteSiegeStateV1): IslesSuiteSiegeStateV1 {
  if (state.status !== "failed") return state;
  return emptyStage(rules, {...state, status: "running"}, state.stage);
}

/** What the save keeps: the stage to resume at, never mid-stage progress (null when nothing to keep). */
export interface IslesSuiteSiegeSaveV1 { stage: number; won: boolean; relics: string[]; caporalTaken: boolean; spotted: boolean }

/** Compact save of the siege. */
export function islesSuiteSiegeSaveV1(state: IslesSuiteSiegeStateV1 | null, caporalTaken = false): IslesSuiteSiegeSaveV1 | null {
  if (!state) return caporalTaken ? {stage: 0, won: false, relics: [], caporalTaken, spotted: false} : null;
  return {stage: state.stage, won: state.status === "won", relics: [...state.relics], caporalTaken, spotted: state.spotted};
}

/** Restores a running siege at its checkpoint stage (a won siege returns a `won` state). */
export function islesSuiteSiegeLoadV1(rules: IslesSuiteSiegeRulesV1, saved: IslesSuiteSiegeSaveV1, init: {hunters: number; flags?: readonly string[]; roles?: Record<string, IslesSuiteSiegeRoleV1>}): IslesSuiteSiegeStateV1 {
  const stage = Math.max(0, Math.min(rules.stages.length - 1, Math.floor(saved.stage)));
  const fresh = emptyStage(rules, {...createIslesSuiteSiegeV1(rules, init), spotted: saved.spotted, said: ["start"]}, stage);
  return saved.won ? {...fresh, status: "won", relics: [...saved.relics]} : fresh;
}

/**
 * Le Caporal (I-PNJ-29): after the siege, alone, at night, on the airfield, while the alert is low. Returns the spawn or
 * null. The kill gives `rules.caporal.trophy`.
 */
export function islesSuiteCaporalSpawnV1(rules: IslesSuiteSiegeRulesV1, ctx: {flags: readonly string[]; taken: boolean; night: boolean; alert: number;
  island: string | null; zoneAt: (zone: string) => {x: number; z: number} | null}): {id: string; type: string; label: string; x: number; z: number; legendary: string; text: string} | null {
  const c = rules.caporal;
  if (ctx.taken || ctx.island !== rules.island || !ctx.flags.includes("caporal-awake") || (c.nightOnly && !ctx.night) || ctx.alert > c.maxAlert) return null;
  const at = ctx.zoneAt(c.zone);
  return at ? {id: c.id, type: c.type, label: c.label, x: at.x + c.offset[0], z: at.z + c.offset[1], legendary: c.id, text: c.text} : null;
}
