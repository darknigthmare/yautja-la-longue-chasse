/**
 * V189 — contenu Yautja hors PHG pour la personnalisation, par priorité :
 *   tier 1 = films, tier 2 = jeux vidéo (hors PHG), tier 3 = comics + figurines NECA/Kenner.
 * Chaque personnage liste ses pièces signature et les familles V187 touchées.
 * Les personnages sont des RÉFÉRENCES ; aucun ne devient une espèce (règle V180/V185).
 * `confidence: "to-verify"` = nom ou détail à recouper avant production.
 */
import { FAMILY_VIEWS_V187 } from "./hunterPartViewsV187.ts";

export type SourceTierV189 = 1 | 2 | 3;
export type MediumV189 = "film" | "game" | "comic" | "figure";
export interface SourceCharacterV189 {
  readonly id: string; readonly name: string; readonly tier: SourceTierV189; readonly medium: MediumV189;
  readonly work: string; readonly year: number;
  readonly signature: readonly string[];
  readonly families: readonly string[];
  readonly inRegistryV181: boolean;
  readonly confidence: "confirmed" | "to-verify";
}
const c = (id: string, name: string, tier: SourceTierV189, medium: MediumV189, work: string, year: number,
  signature: string[], families: string[], inRegistryV181: boolean, confidence: "confirmed" | "to-verify" = "confirmed"): SourceCharacterV189 =>
  Object.freeze({ id, name, tier, medium, work, year, signature, families, inRegistryV181, confidence });

const CORE = ["body", "face", "skin", "dreads", "biomask", "mask-surface", "mask-lenses", "plastron", "epaules", "gauntlet", "wristblades", "pagne", "jambieres", "filet"];

export const SOURCE_CHARACTERS_V189: readonly SourceCharacterV189[] = Object.freeze([
  // ---------------- Tier 1 : films
  c("film-jungle-hunter", "Jungle Hunter", 1, "film", "Predator", 1987, ["biomask classique", "plasmacaster d'épaule", "wristblades doubles", "filet", "crâne-trophée et colonne"], [...CORE, "plasmacaster", "trophees", "medicomp"], true),
  c("film-city-hunter", "City Hunter", 1, "film", "Predator 2", 1990, ["biomask City Hunter", "lance-disque (smart disc)", "combistick", "lance-filet", "plastron asymétrique"], [...CORE, "plasmacaster", "trophees", "dos"], true),
  c("film-greyback", "Elder Greyback", 1, "film", "Predator 2", 1990, ["cape et collier d'Ancien", "armure cérémonielle", "pistolet à silex offert"], [...CORE, "cape", "trophees"], true),
  c("film-lost-tribe", "Chasseurs du vaisseau (Lost Tribe)", 1, "film", "Predator 2", 1990, ["biomasks variés", "armures de clan"], CORE, true),
  c("film-scar", "Scar", 1, "film", "Alien vs. Predator", 2004, ["marque de sang Xénomorphe sur le masque", "biomask AVP", "plasmacaster", "shuriken", "combistick"], [...CORE, "plasmacaster", "trophees", "mask-surface"], true),
  c("film-celtic", "Celtic", 1, "film", "Alien vs. Predator", 2004, ["biomask Celtic", "armure lourde", "wristblades"], CORE, true),
  c("film-chopper", "Chopper", 1, "film", "Alien vs. Predator", 2004, ["biomask Chopper", "armure"], CORE, true),
  c("film-avp-elder", "Ancien du vaisseau (AVP)", 1, "film", "Alien vs. Predator", 2004, ["tenue d'Ancien", "lance cérémonielle"], [...CORE, "cape"], false, "to-verify"),
  c("film-wolf", "Wolf", 1, "film", "AVP Requiem", 2007, ["biomask Wolf", "double plasmacaster", "liquide bleu de nettoyage", "fouet", "gauntlet de chasse Xénomorphe", "cape"], [...CORE, "plasmacaster", "cape", "medicomp", "dos"], true),
  c("film-berserker", "Berserker (Super Predator)", 1, "film", "Predators", 2010, ["biomask Berserker", "crâne-trophée", "défense cassée", "plasmacaster"], [...CORE, "plasmacaster", "trophees"], true),
  c("film-tracker", "Tracker", 1, "film", "Predators", 2010, ["biomask Tracker", "chiens de chasse", "plasmacaster"], [...CORE, "plasmacaster"], true),
  c("film-falconer", "Falconer", 1, "film", "Predators", 2010, ["biomask Falconer", "drone faucon", "épaulière de lancement"], [...CORE, "plasmacaster", "dos"], true),
  c("film-classic-captive", "Classic captif", 1, "film", "Predators", 2010, ["armure classique", "biomask classique", "liens de captivité"], CORE, true),
  c("film-fugitive", "Fugitive", 1, "film", "The Predator", 2018, ["biomask Fugitive", "plasmacaster", "armure", "lame de bras"], [...CORE, "plasmacaster"], true),
  c("film-upgrade", "Upgrade (Assassin)", 1, "film", "The Predator", 2018, ["carapace dorsale blindée", "lames de bras", "morphologie massive"], [...CORE, "dos"], true),
  c("film-feral", "Feral", 1, "film", "Prey", 2022, ["masque osseux", "lance", "bouclier de bras", "arbalète", "trophées d'os"], [...CORE, "trophees"], true),
  c("film-kok-hunters", "Chasseurs de Killer of Killers", 1, "film", "Predator: Killer of Killers", 2025, ["armures d'époques (viking, féodale, aviation)"], CORE, true, "to-verify"),
  c("film-dek", "Dek", 1, "film", "Predator: Badlands", 2025, ["armure Bone Bison", "masque Bone Bison", "équipement dorsal"], [...CORE, "dos"], true),
  c("film-kwei", "Kwei", 1, "film", "Predator: Badlands", 2025, ["plaque de biomask amovible", "armure"], CORE, true),
  c("film-badlands-father", "Père de Dek (chef de clan)", 1, "film", "Predator: Badlands", 2025, ["tenue de chef de clan"], [...CORE, "cape"], false, "to-verify"),
  // ---------------- Tier 2 : jeux vidéo hors PHG
  c("game-avp-arcade-warrior", "Warrior", 2, "game", "Alien vs. Predator (arcade, Capcom)", 1994, ["armure arcade", "combistick"], CORE, true),
  c("game-avp-arcade-hunter", "Hunter", 2, "game", "Alien vs. Predator (arcade, Capcom)", 1994, ["armure arcade", "smart disc"], CORE, true),
  c("game-avp-1999", "Prédateur jouable", 2, "game", "Aliens versus Predator (Rebellion)", 1999, ["vision modes du masque", "plasmacaster", "speargun"], [...CORE, "plasmacaster", "mask-lenses"], false),
  c("game-avp2-2001", "Prédateur jouable", 2, "game", "Aliens versus Predator 2 (Monolith)", 2001, ["masque à modes de vision", "net gun", "disque"], [...CORE, "plasmacaster"], false),
  c("game-concrete-jungle-scarface", "Scarface", 2, "game", "Predator: Concrete Jungle", 2005, ["visage balafré", "armure", "masque"], CORE, true),
  c("game-concrete-jungle-stone-heart", "Stone Heart", 2, "game", "Predator: Concrete Jungle", 2005, ["cybernétique", "module dorsal lumineux", "lames enfichables"], [...CORE, "protheses", "dos"], true),
  c("game-concrete-jungle-borgia", "Hunters du clan Borgia (adversaires)", 2, "game", "Predator: Concrete Jungle", 2005, ["armures de gang"], CORE, false, "to-verify"),
  c("game-avpr-psp", "Wolf (jeu)", 2, "game", "AVP Requiem (PSP)", 2007, ["reprise Wolf"], CORE, false, "to-verify"),
  c("game-avp-2010", "Dark et skins AvP 2010", 2, "game", "Aliens vs. Predator (Rebellion)", 2010, ["skins Dark, Elder et autres", "trophées de mise à mort"], [...CORE, "trophees"], true),
  c("game-mkx", "Predator (Hunter / Warrior / Enforcer)", 2, "game", "Mortal Kombat X", 2015, ["trois variations de combat", "smart disc", "plasmacaster"], [...CORE, "plasmacaster"], false, "to-verify"),
  c("game-fortnite", "Predator", 2, "game", "Fortnite", 2021, ["skin classique stylisé"], CORE, false),
  c("game-cod", "Predator (série d'élimination / opérateur)", 2, "game", "Call of Duty", 2013, ["apparition du chasseur classique"], CORE, false, "to-verify"),
  // ---------------- Tier 3 : comics + NECA/Kenner
  c("comic-broken-tusk", "Broken Tusk", 3, "comic", "Aliens vs. Predator (Dark Horse)", 1990, ["défense cassée", "masque"], CORE, true),
  c("comic-ahab", "Ahab", 3, "comic", "Predator (Dark Horse)", 1990, ["gauntlet 2 ou 3 lames", "crâne d'Engineer", "cape textile"], [...CORE, "cape", "trophees"], true),
  c("comic-golden-angel", "Golden Angel", 3, "comic", "Predator 1718 (Dark Horse)", 2017, ["collier de trophées", "fourreau dorsal", "pistolet à silex"], [...CORE, "trophees", "dos"], true),
  c("comic-sinestro", "Sinestro Corps Predator", 3, "comic", "Green Lantern vs. Predator (crossover)", 2019, ["anneau de pouvoir", "backpack détachable"], [...CORE, "dos"], true, "to-verify"),
  c("comic-batman-vs-predator", "Prédateur de Batman versus Predator", 3, "comic", "Batman versus Predator (DC/Dark Horse)", 1991, ["armure de chasseur urbain"], CORE, false, "to-verify"),
  c("comic-judge-dredd", "Prédateur de Judge Dredd vs. Predator", 3, "comic", "Judge Dredd vs. Predator (Dark Horse)", 1997, ["armure"], CORE, false, "to-verify"),
  c("figure-kenner-lasershot", "Lasershot", 3, "figure", "Kenner (Aliens / Predator)", 1994, ["assault cannon", "câble grappin", "griffes amovibles"], [...CORE, "plasmacaster", "trophees"], true),
  c("figure-kenner-scavage", "Scavage", 3, "figure", "Kenner", 1994, ["biomask amovible"], CORE, true),
  c("figure-kenner-nightstorm", "Nightstorm", 3, "figure", "Kenner", 1995, ["biomask Series 10"], CORE, true),
  c("figure-kenner-stalker", "Stalker", 3, "figure", "Kenner", 1995, ["phosphorescence"], CORE, true),
  c("figure-kenner-spiked-tail", "Spiked Tail", 3, "figure", "Kenner", 1994, ["tresse-masse (pas une queue)", "biomask à pointes"], [...CORE, "dread-ornaments"], true),
  c("figure-kenner-hornhead", "Hornhead", 3, "figure", "Kenner", 1994, ["biomask à cornes", "fourreau dorsal"], [...CORE, "dos"], true),
  c("figure-kenner-cracked-tusk", "Cracked Tusk", 3, "figure", "Kenner", 1994, ["défense fendue"], CORE, false, "to-verify"),
  c("figure-kenner-ambush", "Ambush", 3, "figure", "Kenner", 1994, ["camouflage"], CORE, false, "to-verify"),
  c("figure-kenner-clan-leader", "Clan Leader", 3, "figure", "Kenner / NECA Deluxe", 1994, ["casque amovible", "tentacules d'épaule et de poignet"], [...CORE, "epaules"], true),
  c("figure-neca-viper", "Viper", 3, "figure", "NECA Series 12", 2014, ["double gauntlet", "biomask amovible"], CORE, true),
  c("figure-neca-ghost", "Ghost", 3, "figure", "NECA Series 16", 2016, ["biomask"], CORE, true),
  c("figure-neca-bad-blood", "Bad Blood et Enforcer", 3, "figure", "NECA Ultimate 2-Pack", 2020, ["tête casquée"], CORE, true),
  c("figure-neca-snake", "Snake", 3, "figure", "NECA Ultimate", 2019, ["râtelier de trophées dorsal"], [...CORE, "dos", "trophees"], true),
  c("figure-neca-boar", "Boar", 3, "figure", "NECA", 2015, ["canon d'épaule amovible", "collier de trophées"], [...CORE, "plasmacaster", "trophees"], true),
  c("figure-neca-shaman", "Shaman", 3, "figure", "NECA", 2015, ["cape et collier osseux", "crâne fendu"], [...CORE, "cape", "trophees"], true),
  c("figure-neca-wasp", "Wasp", 3, "figure", "NECA Series 11 (fan-film)", 2024, ["tête d'Alien sur bâton"], [...CORE, "trophees"], true),
  c("figure-neca-emissaries", "Emissary #1 et #2", 3, "figure", "NECA (scènes coupées The Predator)", 2019, ["matériel de scènes coupées"], CORE, true),
]);

export function charactersByTierV189(tier: SourceTierV189): SourceCharacterV189[] {
  return SOURCE_CHARACTERS_V189.filter(x => x.tier === tier);
}

/** Familles inconnues de la matrice V187 (doit rester vide). */
export function unknownFamiliesV189(): string[] {
  const known = new Set(FAMILY_VIEWS_V187.map(f => f.familyId));
  return [...new Set(SOURCE_CHARACTERS_V189.flatMap(x => x.families))].filter(f => !known.has(f));
}
