/**
 * Source-aware inventory of SKULL OWNERS (not just movie protagonists).
 * The prop's silhouette is authoritative; a speculative species name is not.
 *
 * A playable 'analogue' is a non-canonical species from this game's V8
 * bestiary, not the original victim and never a way to rewrite a film.
 *
 * Sources:
 *  - Stan Winston Studio, the Predator 2 skull sculpting feature (2017)
 *  - AvP Central trophy rooms guide (updated 2026-10-08)
 *  - AvP Central Badlands wall guide (updated 2026-07-06)
 *  - Film shots for position/shape. Internet fan IDs are only suggestions.
 */
export type TrophyWallSourceV5 =
  | "lost-tribe-predator-2"
  | "avpr-scout-ship"
  | "badlands-kwei-ship"
  | "primal-hunt-ancient-room";
export type TrophyWallCertaintyV5 = "confirmed" | "likely" | "unidentified" | "crossover";
export type TrophyWallAnatomyV5 =
  | "xeno-dome" | "humanoid" | "jaw-spine" | "tusked" | "apex-reptile"
  | "cephalopod" | "hominid" | "crushing-jaw" | "crown" | "horned"
  | "armored-cranium" | "elongated" | "unknown";

export interface TrophyWallPreyV5 {
  id: string;
  source: TrophyWallSourceV5;
  order: number;
  skullLabel: string;
  anatomy: TrophyWallAnatomyV5;
  certainty: TrophyWallCertaintyV5;
  /** No "confirmed" attribution to the props' unnamed fabricated species. */
  attribution: string;
  evidence: string;
  /** Game interpretation; never the original, canonical specimen. */
  playableAnalogue: string | null;
  /** Separate, new original gameplay silhouette required for eventual 1:1. */
  gameplayArchetype: "stalker" | "tank" | "runner" | "flying" | "hive" | "human" | "boss";
  threat: 1 | 2 | 3 | 4;
  trophyType: "skull" | "skull-spine" | "head" | "ceremonial";
  sourceUrl: string;
}

const PRED2 = "https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits";
const ROOMS = "https://www.avpcentral.com/predator-trophy-rooms";
const BADLANDS = "https://www.avpcentral.com/badlands-trophy-wall-guide";
const entry = (
  id: string, source: TrophyWallSourceV5, order: number, skullLabel: string,
  anatomy: TrophyWallAnatomyV5, certainty: TrophyWallCertaintyV5, attribution: string,
  evidence: string, playableAnalogue: string | null, gameplayArchetype: TrophyWallPreyV5["gameplayArchetype"],
  threat: TrophyWallPreyV5["threat"], trophyType: TrophyWallPreyV5["trophyType"],
  sourceUrl: string,
): TrophyWallPreyV5 => ({
  id, source, order, skullLabel, anatomy, certainty,
  attribution, evidence, playableAnalogue, gameplayArchetype, threat, trophyType, sourceUrl,
});

export const TROPHY_WALL_PREY_V5: readonly TrophyWallPreyV5[] = Object.freeze([
  // Predator 2 (1990): the Xeno is identified by the prop maker; others are mostly original unknown skull props.
  entry("p2-alien-warrior", "lost-tribe-predator-2", 1, "Crâne allongé de Xénomorphe guerrier",
    "xeno-dome", "confirmed", "Xénomorphe guerrier", "Confirmé par le studio de Stan Winston (Kevin Hudson a sculpté l'accessoire).",
    "acheron-sigma--temple-xeno", "hive", 4, "skull", PRED2),
  entry("p2-human-spine", "lost-tribe-predator-2", 2, "Crâne humain et colonne vertébrale",
    "jaw-spine", "confirmed", "Humain", "La collection comporte des victimes humaines ; leurs identités ne créent pas de nouvelles proies.",
    null, "human", 2, "skull-spine", ROOMS),
  entry("p2-mutated-saurian", "lost-tribe-predator-2", 3, "Grand crâne saurien aux défenses",
    "apex-reptile", "unidentified", "Animal inconnu, comparé à un dinosaure",
    "Ressemblance de forme avec un théropode modifié ; aucune espèce officielle n'a été nommée.",
    "serekh-9--sandmaw-juvenile", "boss", 4, "skull", ROOMS),
  entry("p2-large-mandible", "lost-tribe-predator-2", 4, "Crâne massif à quatre orbites",
    "unknown", "unidentified", "Espèce extraterrestre indéterminée",
    "Quatre orbites apparentes ; accessoire de studio sans identification zoologique confirmée.",
    "cinder-12--volcanic-ashmaw", "tank", 4, "skull", PRED2),
  entry("p2-mid-humanoid", "lost-tribe-predator-2", 5, "Crâne aux cornes sous-mentonnières",
    "horned", "unidentified", "Origine indéterminée, prédateur à ornement osseux",
    "Les appendices sous la mâchoire ne prouvent aucun rapport avec un Yautja ou un Engineer.",
    "acheron-sigma--ancient-guardian", "boss", 4, "skull", ROOMS),
  entry("p2-pronged", "lost-tribe-predator-2", 6, "Crâne exotique à défenses divergentes",
    "tusked", "unidentified", "Prédateur non classifié",
    "Le plateau de tournage n'établit aucune planète ni aucune espèce nommée.",
    "naraka-delta--delta-hydra-juvenile", "stalker", 3, "skull", PRED2),

  // AVP:R scout-ship trophy workshop: a 'Space Jockey' skull is only an attribution, not proof of an Engineer specimen.
  entry("avpr-xeno", "avpr-scout-ship", 1, "Trophée Xénomorphe préparé",
    "xeno-dome", "likely", "Crâne de Xénomorphe exposé",
    "Atelier de nettoyage et trophées du scout ship visible au début d'AVP: Requiem.",
    "mycora-v--fungal-xeno", "hive", 4, "skull", ROOMS),
  entry("avpr-jockey", "avpr-scout-ship", 2, "Immense tête de type Space Jockey",
    "elongated", "unidentified", "Présumé Space Jockey ; Engineer non établi",
    "Un accessoire proche du motif Space Jockey n'atteste pas un Engineer personnellement tué.",
    "acheron-sigma--ancient-guardian", "boss", 4, "head", ROOMS),
  entry("avpr-large-beast", "avpr-scout-ship", 3, "Grand crâne anonyme à trois cornes",
    "horned", "unidentified", "Espèce non déterminée",
    "La séquence très sombre ne permet pas de confirmer une espèce unique.",
    "oseris-iv--amber-jaw-stalker", "tank", 3, "skull", ROOMS),

  // Eleven skulls illustrated in the Kwei/Njohrr wall. Positions from AvP Central, identifications conservatively noted.
  entry("badlands-tusked", "badlands-kwei-ship", 1, "Grand crâne aux défenses obliques",
    "tusked", "unidentified", "Grand quadrupède à défenses, espèce inconnue",
    "Défenses et larges orbites latérales visibles ; lien avec des espèces terrestres spéculatif.",
    "serekh-9--boneback-carrier", "tank", 3, "skull", BADLANDS),
  entry("badlands-giant-humanoid", "badlands-kwei-ship", 2, "Crâne humanoïde surdimensionné",
    "humanoid", "unidentified", "Possiblement Engineer, non confirmé",
    "Le crâne ne suffit pas à affirmer une présence Engineer sur Genna ou ailleurs.",
    "acheron-sigma--ancient-guardian", "boss", 4, "skull", BADLANDS),
  entry("badlands-human", "badlands-kwei-ship", 3, "Crâne humain avec vertèbres",
    "jaw-spine", "confirmed", "Humain", "Le crâne humain est reconnaissable ; pas d'affiliation/cause de mort attestée.",
    null, "human", 2, "skull-spine", BADLANDS),
  entry("badlands-trunk", "badlands-kwei-ship", 4, "Crâne extraterrestre en forme de trompe",
    "elongated", "unidentified", "Organisme à rostre/trompe inconnu",
    "Structure spectaculaire, mais toute référence à une Reine xénomorphe ou à un autre crossover est hypothétique.",
    "pelagos-m--tide-octopus", "stalker", 3, "skull", BADLANDS),
  entry("badlands-giant-ape", "badlands-kwei-ship", 5, "Grand crâne de primate",
    "hominid", "unidentified", "Primate géant extraterrestre non classifié",
    "L'association avec Genna est possible, non attestée par l'accessoire.",
    "mycora-v--mold-ape", "tank", 4, "skull", BADLANDS),
  entry("badlands-small-alien", "badlands-kwei-ship", 6, "Petit crâne prédateur pointu",
    "crushing-jaw", "unidentified", "Espèce inconnue (hypothèses River Ghost ou autres)",
    "Aucune preuve solide n'identifie une espèce de Predators ou un autre film.",
    "cinder-12--river-ghost-brute", "runner", 3, "skull", BADLANDS),
  entry("badlands-small-primate", "badlands-kwei-ship", 7, "Petit crâne aux reliefs insectoïdes",
    "armored-cranium", "unidentified", "Organisme arthropodoïde inconnu",
    "L'interprétation 'Ewok' ou petit primate est une théorie de fans ; la fiche de l'asset décrit une silhouette insectoïde.",
    "serekh-9--armored-scarab", "runner", 2, "skull", BADLANDS),
  entry("badlands-harvester", "badlands-kwei-ship", 8, "Grand crâne ailé et symétrique",
    "elongated", "crossover", "Clin d'œil Harvester (Independence Day)",
    "Identification rapportée comme confirmée par des acteurs citant Dan Trachtenberg ; crossover, pas preuve d'une population habitable dans notre jeu.",
    null, "boss", 4, "skull", BADLANDS),
  entry("badlands-orc-like", "badlands-kwei-ship", 9, "Massif crâne humanoïde mandibulaire",
    "humanoid", "unidentified", "Humanoïde inconnu aux mâchoires massives",
    "Une ressemblance avec un Orc/Engineer ne suffit pas à une attribution canonique.",
    "acheron-sigma--war-construct", "tank", 4, "skull", BADLANDS),
  entry("badlands-reptile", "badlands-kwei-ship", 10, "Crâne reptilien allongé",
    "apex-reptile", "unidentified", "Reptilien prédateur non nommé",
    "La similitude avec un crocodilien n'implique pas que ce soit un animal terrestre.",
    "naraka-delta--iron-croc", "stalker", 3, "skull", BADLANDS),
  entry("badlands-rex", "badlands-kwei-ship", 11, "Crâne de type Tyrannosaurus",
    "apex-reptile", "likely", "Théropode ou organisme saurien géant",
    "Apparence très proche d'un grand Tyrannosaurus ; espèce et âge non documentés.",
    "serekh-9--sandmaw-juvenile", "boss", 4, "skull", BADLANDS),

  // Game crossover trophy room is a separate continuity, never filmed in Predator 2.
  entry("primal-hunt-queen", "primal-hunt-ancient-room", 1, "Tête de Reine Xénomorphe",
    "crown", "confirmed", "Reine xénomorphe, trophée du jeu Primal Hunt",
    "Trophée de la salle du jeu AVP2: Primal Hunt ; ne transforme pas la Reine du film AVP 2004 en doublon.",
    "mycora-v--hive-avatar", "hive", 4, "head", ROOMS),
  entry("primal-hunt-warriors", "primal-hunt-ancient-room", 2, "Deux crânes de guerriers Xénomorphes",
    "xeno-dome", "confirmed", "Xénomorphe guerrier (jeu)",
    "Deux exemplaires dans le registre du jeu ; le boss jouable V5 reste un substitut original.",
    "acheron-sigma--temple-xeno", "hive", 3, "skull", ROOMS),
  entry("primal-hunt-humans", "primal-hunt-ancient-room", 3, "Crânes humains de la salle ancienne",
    "jaw-spine", "confirmed", "Trois humains, identités non attestées",
    "L'archive décrit trois crânes ; aucune victime historique n'est ajoutée à notre jeu.",
    null, "human", 2, "skull", ROOMS),
]);

export const TROPHY_WALL_SOURCE_META_V5: Readonly<Record<TrophyWallSourceV5, {
  label: string; filmOrGame: string; year: number; sourceUrl: string;
}>> = Object.freeze({
  "lost-tribe-predator-2": { label: "Lost Tribe", filmOrGame: "Predator 2", year: 1990, sourceUrl: PRED2 },
  "avpr-scout-ship": { label: "Scout Ship", filmOrGame: "Aliens vs. Predator: Requiem", year: 2007, sourceUrl: ROOMS },
  "badlands-kwei-ship": { label: "Le tableau de Kwei", filmOrGame: "Predator: Badlands", year: 2025, sourceUrl: BADLANDS },
  "primal-hunt-ancient-room": { label: "Salle ancienne", filmOrGame: "AVP 2: Primal Hunt", year: 2002, sourceUrl: ROOMS },
});

/** Already generated original-art trophy study, NEVER proof of 1:1 living prey. */
const SKULL_VISUAL_IDS_V5: Readonly<Record<string, string>> = Object.freeze({
  "p2-alien-warrior": "franchise-p2-xenomorph-skull",
  "p2-human-spine": "franchise-human-skull-spine",
  "p2-mutated-saurian": "franchise-p2-dinosauriform-skull",
  "p2-large-mandible": "franchise-p2-four-orbit-skull",
  "p2-mid-humanoid": "franchise-p2-horn-chin-skull",
  "p2-pronged": "franchise-p2-tusked-skull",
  "avpr-xeno": "franchise-avpr-xenomorph-skull-set",
  "avpr-jockey": "franchise-avpr-space-jockey-helmet",
  "avpr-large-beast": "franchise-avpr-three-horn-skull",
  "badlands-tusked": "franchise-badlands-wall-01-flat-tusked",
  "badlands-giant-humanoid": "franchise-badlands-wall-02-long-dome-humanoid",
  "badlands-human": "franchise-human-skull-spine",
  "badlands-trunk": "franchise-badlands-wall-04-tubular-snout",
  "badlands-giant-ape": "franchise-badlands-wall-05-primate-like",
  "badlands-small-alien": "franchise-badlands-wall-06-wedge-toothed",
  "badlands-small-primate": "franchise-badlands-wall-07-small-insectoid",
  "badlands-harvester": "franchise-badlands-wall-08-harvester",
  "badlands-orc-like": "franchise-badlands-wall-09-punctured-humanoid",
  "badlands-reptile": "franchise-badlands-wall-10-reptile-like",
  "badlands-rex": "franchise-badlands-wall-11-theropod-like",
  "primal-hunt-queen": "franchise-avp2-primal-hunt-zeta-skull-set",
  "primal-hunt-warriors": "franchise-avp2-primal-hunt-zeta-skull-set",
  "primal-hunt-humans": "franchise-avp2-primal-hunt-zeta-skull-set",
});
export function trophyWallVisualIdV5(id: string): string | null {
  return SKULL_VISUAL_IDS_V5[id] ?? null;
}

export const trophyWallPreyV5 = (id: string) => TROPHY_WALL_PREY_V5.find(item => item.id === id) ?? null;
export const trophyWallPreyInV5 = (source: TrophyWallSourceV5) =>
  TROPHY_WALL_PREY_V5.filter(item => item.source === source);
export const TROPHY_WALL_PLAYABLE_ANALOGUES_V5 = TROPHY_WALL_PREY_V5.filter(
  item => item.playableAnalogue !== null && item.gameplayArchetype !== "human",
);

export function auditTrophyWallPreyV5(): string[] {
  const issues: string[] = [];
  if (new Set(TROPHY_WALL_PREY_V5.map(item => item.id)).size !== TROPHY_WALL_PREY_V5.length)
    issues.push("duplicate skull ID");
  for (const entry of TROPHY_WALL_PREY_V5) {
    if (!TROPHY_WALL_SOURCE_META_V5[entry.source] ||
        entry.order < 1 || entry.order > 24 ||
        !/^https:\/\//.test(entry.sourceUrl) ||
        entry.threat < 1 || entry.threat > 4)
      issues.push(entry.id + ": incomplete source");
    if (entry.certainty === "confirmed" && /possibly|hypoth[eè]se|non confirm/i.test(entry.attribution))
      issues.push(entry.id + ": conflicting attribution");
  }
  return issues;
}
