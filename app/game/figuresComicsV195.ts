/**
 * V195 — Lot 3 : figurines (NECA, Kenner) et comics.
 * - Catalogue NECA série 1 à 18 (composition confirmée par AvP Galaxy) + Ultimates / hors-série relevés.
 * - Gamme Kenner 1994–1996 (15 jouets) et ses fonctions d'action.
 * - Comics : séries et Yautja notables, par éditeur.
 * Chaque entrée renvoie, si possible, au personnage déjà inventorié (films V190, jeux V191/V192/V194),
 * sinon crée un nouveau personnage « figure » ou « comic » à décliner sur les 26 familles V187.
 */
export type FigureLineV195 = "neca-series" | "neca-ultimate" | "neca-other" | "neca-avpr" | "neca-quarter" | "kenner";
export interface FigureV195 {
  readonly id: string; readonly name: string; readonly line: FigureLineV195; readonly wave?: string; readonly year?: number;
  readonly origin: string;           // œuvre d'origine du personnage
  readonly mapsTo?: string;          // id V190 / V191 / V192 / V194 si déjà inventorié
  readonly accessories: readonly string[];
  readonly source: string;
  readonly confidence: "confirmed" | "to-verify";
}
const SER = "https://www.avpgalaxy.net/merch/neca/predator/series/", OTH = "https://www.avpgalaxy.net/merch/neca/predator/other/";
const N = "https://necaonline.com/", S = "https://store.necaonline.com/products/", AC = "https://www.avpcentral.com/";
const KEN = "https://collectibles.wiki/themes/predator/kenner-predator-series/";
const fig = (id: string, name: string, line: FigureLineV195, origin: string, source: string, o: Partial<FigureV195> = {}): FigureV195 =>
  Object.freeze({ id, name, line, origin, source, accessories: [], confidence: "confirmed", ...o });
const ser = (n: number, year: number, names: [string, string, string?][]) =>
  names.map(([name, origin, mapsTo]) => fig(`neca-s${n}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, "neca-series", origin, SER, { wave: "Série " + n, year, mapsTo }));

export const NECA_SERIES_V195: readonly FigureV195[] = Object.freeze([
  ...ser(1, 2010, [["Classic Predator", "Predators (2010)", "film-classic-captive"], ["Berserker Predator", "Predators (2010)", "film-berserker"], ["Falconer Predator", "Predators (2010)", "film-falconer"]]),
  ...ser(2, 2010, [["Battle-Damaged Classic", "Predators (2010)", "film-classic-captive"], ["Unmasked Berserker", "Predators (2010)", "film-berserker"], ["Tracker Predator", "Predators (2010)", "film-tracker"]]),
  ...ser(3, 2011, [["Masked Classic (Jungle Hunter)", "Predator (1987)", "film-jungle-hunter"], ["Elder Predator", "Predator 2 (1990)", "film-greyback"], ["Predator Hound", "Predators (2010)"]]),
  ...ser(4, 2011, [["City Hunter", "Predator 2 (1990)", "film-city-hunter"], ["Boar Predator", "Predator 2 (1990)", "film-lt-boar"], ["Shaman Predator", "Predator 2 (1990)", "film-lt-shaman"]]),
  ...ser(5, 2012, [["Guardian Predator", "Predator 2 (1990)", "film-lt-guardian"], ["Stalker Predator", "Predator 2 (1990)", "film-lt-stalker"], ["Snake Predator", "Predator 2 (1990)", "film-lt-snake"]]),
  ...ser(6, 2012, [["Lost Predator", "Predator 2 (1990)", "film-lt-borg"], ["Warrior Predator", "Predator 2 (1990)", "film-lt-warrior"], ["Scout Predator", "Predator 2 (1990)", "film-lt-scout"]]),
  ...ser(7, 2013, [["Big Red", "Batman: Dead End (fan-film)"], ["City Hunter (masqué)", "Predator 2 (1990)", "film-city-hunter"], ["Falconer (camouflage)", "Predators (2010)", "film-falconer"]]),
  ...ser(8, 2013, [["Jungle Hunter", "Predator (1987)", "film-jungle-hunter"]]),
  ...ser(9, 2013, [["Jungle Hunter (Water Emergence)", "Predator (1987)", "film-jungle-hunter"]]),
  ...ser(10, 2013, [["Nightstorm Predator", "Kenner (1994)"], ["Hive Wars Predator", "Kenner"], ["Lava Planet Predator", "Kenner (1994)"]]),
  ...ser(11, 2014, [["Wasp Predator", "Batman: Dead End (fan-film)"], ["Lost Predator (Armored)", "Predator 2 (1990)", "film-lt-borg"]]),
  ...ser(12, 2014, [["Enforcer Predator", "Predator: Bad Blood (Dark Horse)"], ["Elder Predator v2", "Predator 2 (1990)", "film-greyback"], ["Viper Predator", "NECA (création originale)"]]),
  ...ser(13, 2015, [["Cracked Tusk", "Kenner (1994)"], ["Renegade", "Kenner"], ["Scavage", "Kenner (1994)"]]),
  ...ser(14, 2015, [["Celtic", "Alien vs. Predator (2004)", "film-celtic"], ["Scar", "Alien vs. Predator (2004)", "film-scar"], ["Chopper", "Alien vs. Predator (2004)", "film-chopper"]]),
  ...ser(15, 2016, [["Scar (masqué)", "Alien vs. Predator (2004)", "film-scar"], ["Ancient Warrior", "Alien vs. Predator (2004)"], ["Temple Guard", "Alien vs. Predator (2004)"]]),
  ...ser(16, 2016, [["Spiked Tail", "Kenner (1994)"], ["Stalker (Kenner)", "Kenner (1994)"], ["Ghost", "Kenner"]]),
  ...ser(17, 2017, [["Youngblood", "Alien vs. Predator (2004)"], ["Elder Predator (AVP)", "Alien vs. Predator (2004)", "film-avp-elder"], ["Serpent Hunter", "Aliens vs. Predator (2010)", "game-2010-avp-alien-skin"]]),
  ...ser(18, 2018, [["Hornhead", "Predator: Life and Death (Dark Horse)"], ["Broken Tusk", "Aliens vs. Predator (Dark Horse)"]]),
].map(f => f.wave === "Série 8" || f.wave === "Série 9" || f.wave === "Série 11" ? { ...f, accessories: ["Vague comprenant aussi des figurines humaines (Dutch)"] } : f));

export const NECA_OTHER_V195: readonly FigureV195[] = Object.freeze([
  fig("neca-ult-jungle-hunter", "Ultimate Jungle Hunter", "neca-ultimate", "Predator (1987)", N + "2016/12/predator-7-scale-action-figure-ultimate-jungle-hunter/", { mapsTo: "film-jungle-hunter", accessories: ["têtes masquée/démasquée", "gauntlet ouvrant", "masque", "crâne et colonne", "crâne humain", "backpack amovible", "effet de tir"] }),
  fig("neca-ult-city-hunter", "Ultimate City Hunter (+ Battle-Damaged)", "neca-ultimate", "Predator 2 (1990)", AC + "city-hunter-predator-profile", { mapsTo: "film-city-hunter", accessories: ["deux têtes", "lance-filet", "lances", "smart disc", "crâne et colonne", "bras tranché (version endommagée)"] }),
  fig("neca-ult-elder", "Ultimate Elder Predator", "neca-ultimate", "Predator 2 (1990)", N + "2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/", { mapsTo: "film-greyback", accessories: ["tête masquée LED", "tête démasquée", "wristblades extensibles", "colliers de crânes", "backpack", "pistolet à silex", "épée"] }),
  fig("neca-ult-golden-angel", "Ultimate Elder: The Golden Angel", "neca-ultimate", "Predator: 1718 (Dark Horse)", AC + "greyback-predator-future-and-past-of-predator-2-elder", { mapsTo: "film-greyback", accessories: ["masque doré", "masque cuivre « Kindred »", "collier de trophées", "smart disc", "canon d'épaule", "épée au dos", "pistolet à silex à la ceinture"] }),
  fig("neca-ult-scout", "Ultimate Scout", "neca-ultimate", "Predator 2 (1990)", N + "2020/02/predator-2-7-scale-action-figure-ultimate-scout-predator/", { mapsTo: "film-lt-scout", accessories: ["disques", "effet de tir", "fusil longue portée repliable en backpack"] }),
  fig("neca-ult-guardian", "Ultimate Guardian", "neca-ultimate", "Predator 2 (1990)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-guardian/", { mapsTo: "film-lt-guardian", accessories: ["canon de bras déployé/rétracté", "disques", "combisticks", "effets de tir"] }),
  fig("neca-ult-stalker", "Ultimate Stalker", "neca-ultimate", "Predator 2 (1990)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-stalker-predator/", { mapsTo: "film-lt-stalker", accessories: ["gauntlet lance-fléchettes", "combisticks", "disques", "canon articulé", "plastron amovible"] }),
  fig("neca-ult-shaman", "Ultimate Shaman", "neca-ultimate", "Predator 2 (1990)", N + "2022/02/predator-7-scale-action-figure-ultimate-shaman/", { mapsTo: "film-lt-shaman", accessories: ["cape", "bâton", "collier d'os", "dague rituelle", "disque", "crâne humain", "crâne fendu"] }),
  fig("neca-ult-snake", "Ultimate Snake", "neca-ultimate", "Predator 2 (1990)", S + "predator-2-ultimate-snake-7-inch-action-figure", { mapsTo: "film-lt-snake", accessories: ["disques", "crâne et colonne", "lances", "deux faux de main à double lame"] }),
  fig("neca-ult-warrior", "Ultimate Warrior", "neca-ultimate", "Predator 2 (1990)", N + "2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/", { mapsTo: "film-lt-warrior", accessories: ["lances", "hache de combat", "fléau", "disques", "crâne et colonne", "wristblades extensibles", "effet de tir"] }),
  fig("neca-ult-boar", "Ultimate Boar", "neca-ultimate", "Predator 2 (1990)", N + "2022/05/predator-2-7-scale-action-figure-ultimate-boar-predator/", { mapsTo: "film-lt-boar", accessories: ["smart discs", "lances", "canon d'épaule", "collier de trophées", "plastron"] }),
  fig("neca-ult-armored-lost", "Ultimate Armored Lost", "neca-ultimate", "Predator 2 (1990)", N + "2020/02/predator-2-7-scale-action-figure-ultimate-armored-lost-predator/", { mapsTo: "film-lt-borg", accessories: ["deux têtes", "tête masquée à LED rouge", "mains interchangeables"] }),
  fig("neca-ult-ahab", "Ahab (SDCC 2014) / Ultimate Ahab", "neca-ultimate", "Predator: Fire and Stone (Dark Horse)", OTH, { accessories: ["gauntlet à 2 lames", "gauntlet à 3 lames", "crâne d'Engineer", "cape textile", "support dorsal Engineer Gun"] }),
  fig("neca-ult-lasershot", "Ultimate Lasershot", "neca-ultimate", "Kenner (1994)", OTH, { accessories: ["assault cannon", "câble grappin", "griffes amovibles"] }),
  fig("neca-alpha", "Alpha Predator (100e figurine)", "neca-other", "NECA (création originale)", "https://avp.fandom.com/wiki/Predator_(NECA)", { accessories: ["biomask insectoïde", "lames en os", "crochet osseux"] }),
  fig("neca-ult-scarface", "Ultimate Scarface", "neca-ultimate", "Predator: Concrete Jungle (2005)", N + "2016/11/closer-look-video-game-appearance-ultimate-scarface-predator/", { mapsTo: "game-2005-cj-scarface", accessories: ["deux têtes", "spear gun", "maul"] }),
  fig("neca-stone-heart", "Stone Heart (Deluxe)", "neca-ultimate", "Predator: Concrete Jungle (2005)", S + "predator-7-scale-action-figure-concrete-jungle-stone-heart-predator", { mapsTo: "game-2005-cj-stone-heart", accessories: ["mandibules interchangeables", "lames enfichables", "LED tête / torse / dos"] }),
  fig("neca-ult-feral", "Ultimate Feral / Camo Reveal / ULTRAmate", "neca-ultimate", "Prey (2022)", S + "prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive", { mapsTo: "film-feral", accessories: ["masque d'os", "bolt gun", "combisticks séparables", "boucliers", "sac magnétique", "piège à ours", "tête de loup et colonne", "hachette", "bombes", "dispositif médical", "pistolet à silex", "cut clamps", "boules-filets", "gauntlet détonateur"] }),
  fig("neca-ult-fugitive", "Ultimate Fugitive", "neca-ultimate", "The Predator (2018)", N + "2018/06/predator-2018-7-scale-action-figure-ultimate-predator/", { mapsTo: "film-fugitive", accessories: ["deux têtes", "avant-bras interchangeables", "4 wristblades", "canon articulé"] }),
  fig("neca-assassin", "Deluxe Armored / Unarmored Assassin", "neca-ultimate", "The Predator (2018)", S + "predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure", { mapsTo: "film-upgrade", accessories: ["deux têtes", "deux paires de mains", "wristblade amovible", "canon de poignet"] }),
  fig("neca-emissary-1", "Ultimate Emissary #1", "neca-ultimate", "The Predator (2018, scènes coupées)", "https://www.avpgalaxy.net/merch/neca/predator/assassin/", { mapsTo: "film-emissary-1", accessories: ["têtes masquée/démasquée", "deux paires de mains", "fusil"] }),
  fig("neca-emissary-2", "Ultimate Emissary #2", "neca-ultimate", "The Predator (2018, scènes coupées)", "https://www.avpgalaxy.net/merch/neca/predator/assassin/", { mapsTo: "film-emissary-2" }),
  fig("neca-bad-blood-enforcer", "Ultimate Bad Blood vs Enforcer", "neca-ultimate", "Predator: Bad Blood (Dark Horse)", N + "2018/02/predator-7-scale-action-figures-ultimate-bad-blood-vs-enforcer-2-pack/", { accessories: ["tête masquée (Bad Blood)", "tête démasquée (Enforcer)"] }),
  fig("neca-clan-leader", "Deluxe Clan Leader", "neca-ultimate", "Kenner (1994)", "https://www.avpcentral.com/njohrr-predator-deks-father-profile", { accessories: ["casque à bois", "tentacules d'épaule et de poignet"] }),
  fig("neca-dek", "Ultimate Dek / Dek Bone Bison / Dek Training Armor", "neca-ultimate", "Predator: Badlands (2025)", S + "predator-badlands-ultimate-dek-training-armor-7-inch-scale-action-figure", { mapsTo: "film-dek", accessories: ["plaques faciales", "combistick", "lames de gauntlet", "épées repliée/dépliée", "arc composé", "masque Bone Bison", "Squirt"] }),
  fig("neca-kwei", "Ultimate Kwei", "neca-ultimate", "Predator: Badlands (2025)", AC + "kwei-predator-profile", { mapsTo: "film-kwei", accessories: ["masque", "plaques faciales", "mains", "épées repliée/dépliée", "bouclier", "jouet Yautja"] }),
  fig("neca-njohrr", "Ultimate Njohrr (révélée Toy Fair 2026)", "neca-ultimate", "Predator: Badlands (2025)", "https://www.avpgalaxy.net/2026/02/14/neca-reveals-njhorr-kwei-from-predator-badlands-at-toy-fair-2026/", { mapsTo: "film-njohrr", year: 2026 }),
  fig("neca-arcade-warrior", "Predator Warrior (Arcade Appearance)", "neca-other", "Alien vs. Predator (Capcom 1994)", "https://necaonline.com/2017/07/alien%E2%80%8B-vs-predator%E2%80%8B-arcade-appearance-predators-assortment/", { mapsTo: "game-1994-arcade-warrior", accessories: ["fusil pulse", "smartgun", "lance"] }),
  fig("neca-arcade-hunter", "Predator Hunter (Arcade Appearance)", "neca-other", "Alien vs. Predator (Capcom 1994)", "https://necaonline.com/2017/07/alien%E2%80%8B-vs-predator%E2%80%8B-arcade-appearance-predators-assortment/", { mapsTo: "game-1994-arcade-hunter", accessories: ["fusil pulse", "smartgun", "lance"] }),
  fig("neca-arcade-mad", "Mad Predator (Arcade Appearance)", "neca-other", "Alien vs. Predator (Capcom 1994)", "https://necaonline.com/2017/07/alien%E2%80%8B-vs-predator%E2%80%8B-arcade-appearance-predators-assortment/", { mapsTo: "game-1994-arcade-mad", accessories: ["facehugger", "chestburster"] }),
  fig("neca-1987-videogame", "Predator (jeu vidéo 1987)", "neca-other", "Predator (jeu 1987)", "https://avp.fandom.com/wiki/Predator_(NECA)", { mapsTo: "game-1987-predator", year: 2014 }),
  fig("neca-batman-vs-predator", "Batman vs. Predator (2-pack SDCC 2019)", "neca-other", "Batman versus Predator (DC / Dark Horse, 1991)", "https://wertoys.com/dc-batman-vs-predator-2-pack-figures-2019-sdcc-neca-new/", { year: 2019, accessories: ["deux têtes", "backpack amovible", "wristblades rétractables"] }),
  fig("neca-sinestro", "Sinestro Corps Predator (2-pack NYCC 2019)", "neca-other", "Green Lantern #24 (DC)", "https://bloody-disgusting.com/toys/3576108/neca-previews-sinestro-corps-predator-action-figure-green-lantern-comics/", { year: 2019, accessories: ["backpack détachable", "anneau de pouvoir", "tête jaune interchangeable"] }),
  ...["Wolf (masqué)", "Wolf (démasqué, mandibules fermées)", "Wolf (cape)", "Wolf (half-cloaked)", "Wolf (battle-damaged, masqué et démasqué)"].map((n, i) =>
    fig("neca-avpr-" + i, n, "neca-avpr", "AVP Requiem (2007)", "https://www.avpgalaxy.net/merch/neca/avp-requiem/", { mapsTo: "film-wolf", year: 2008, confidence: i === 2 ? "to-verify" : "confirmed", accessories: i === 4 ? ["facehugger", "chestburster"] : [] })),
  fig("neca-quarter-jungle-hunter", "1/4 Jungle Hunter (LED)", "neca-quarter", "Predator (1987)", "https://avp.fandom.com/wiki/Predator_(NECA)", { mapsTo: "film-jungle-hunter" }),
  fig("neca-quarter-city-hunter", "1/4 City Hunter (masqué)", "neca-quarter", "Predator 2 (1990)", "https://avp.fandom.com/wiki/Predator_(NECA)", { mapsTo: "film-city-hunter" }),
  fig("neca-quarter-warrior", "1/4 Warrior Predator", "neca-quarter", "Predator 2 (1990)", "https://www.avpgalaxy.net/merch/neca/predator/warrior-predator/", { mapsTo: "film-lt-warrior", year: 2012 }),
]);

/** Kenner 1994–1996 : 15 jouets (fonctions d'action = idées de pièces/animations). */
export const KENNER_V195: readonly FigureV195[] = Object.freeze([
  ["Scavage", "bola"], ["Cracked Tusk", "canon pulse à projectile"], ["Stalker", "phosphorescent, lance des lances"], ["Spiked Tail", "disques d'assaut, tresse-masse"],
  ["Clan Leader", "dreadlocks fouettantes, bottes de puissance"], ["Nightstorm", "double turbo-blaster"], ["Lava Planet", "—"], ["Ambush", "offre par correspondance (mail-away 1993)"],
  ["Lasershot", "canon d'assaut"], ["Renegade", "pack Aliens vs Predator (Kenner)"], ["Ghost", "repris par NECA Série 16 (hommage Kenner)"],
  ["Hive Wars Warrior", "gamme Aliens: Hive Wars (1998, Kay Bee Toys)"], ["Night Recon", "gamme Aliens: Hive Wars (1998, Kay Bee Toys)"],
].map(([n, a]) => fig("kenner-" + n.toLowerCase().replace(/[^a-z0-9]+/g, "-"), n, "kenner",
  n === "Hive Wars Warrior" || n === "Night Recon" ? "Kenner Aliens: Hive Wars (1998)" : "Kenner (1993–1996)",
  n === "Hive Wars Warrior" || n === "Night Recon" ? "https://avp.fandom.com/wiki/Aliens:_Hive_Wars" : KEN,
  { accessories: a === "—" ? [] : [a], confidence: n === "Ghost" ? "to-verify" : "confirmed" })));

/** Comics : séries et Yautja notables. */
export interface ComicV195 { readonly title: string; readonly publisher: string; readonly years: string; readonly yautja: readonly string[]; readonly source: string; readonly confidence: "confirmed" | "to-verify" }
const C = (title: string, publisher: string, years: string, yautja: string[], source: string, confidence: "confirmed" | "to-verify" = "to-verify"): ComicV195 => ({ title, publisher, years, yautja, source, confidence });
const BEST = AC + "best-predator-comics", XO = AC + "top-10-predator-crossovers", AGC = "https://www.avpgalaxy.net/literature/predator-comics/";
export const COMICS_V195: readonly ComicV195[] = Object.freeze([
  C("Predator: Concrete Jungle", "Dark Horse", "1989", ["Prédateurs de New York"], BEST, "confirmed"),
  C("Predator: Big Game", "Dark Horse", "1991", ["Big Game Predator (filet de crânes humains)"], BEST, "confirmed"),
  C("Predator: Bad Blood", "Dark Horse", "1993–1994", ["Bad Blood", "Enforcer"], BEST, "confirmed"),
  C("Predator: Nemesis", "Dark Horse", "1997", ["Prédateur victorien"], BEST, "confirmed"),
  C("Aliens vs. Predator", "Dark Horse", "1990", ["Broken Tusk (Dachande)", "clan de Ryushi"], BEST, "confirmed"),
  C("Predator: Fire and Stone", "Dark Horse", "2014–2015", ["Ahab"], BEST, "confirmed"),
  C("Predator: Life and Death", "Dark Horse", "2016", ["Hornhead", "Ahab"], AGC, "confirmed"),
  C("Predator: 1718", "Dark Horse", "1996", ["Golden Angel (Greyback jeune)"], "https://www.comics.org/issue/59068/", "confirmed"),
  C("Predator: Captive", "Dark Horse", "1998", ["Prédateur captif"], BEST, "confirmed"),
  C("Predator: Hell Come a Walkin'", "Dark Horse", "1998", ["Prédateur de la guerre de Sécession"], BEST, "confirmed"),
  C("Predator: Hunters I–III", "Dark Horse", "2017–2020", ["divers"], AGC, "confirmed"),
  C("Predator: Homeworld", "Dark Horse", "1999", ["trois Young Bloods renégats"], AC + "bad-blood-predators", "confirmed"),
  C("Batman versus Predator (I–III)", "DC / Dark Horse", "1991–1997", ["Prédateurs de Gotham"], XO, "confirmed"),
  C("Superman vs. Predator", "DC / Dark Horse", "2000", ["—"], XO, "confirmed"),
  C("JLA vs. Predator", "DC / Dark Horse", "2001", ["Prédateurs en costumes de Superman, Green Lantern, Batman"], XO, "confirmed"),
  C("Predator vs. Judge Dredd", "Dark Horse / 2000 AD", "1997", ["Prédateur portant l'uniforme de Dredd"], XO, "confirmed"),
  C("Tarzan vs. Predator", "Dark Horse", "1996", ["—"], XO, "confirmed"),
  C("Predator vs. Magnus, Robot Fighter", "Dark Horse / Valiant", "1992", ["—"], XO, "confirmed"),
  C("Archie vs. Predator (I–II)", "Dark Horse / Archie", "2015, 2019", ["—"], XO, "confirmed"),
  C("Motorhead vs. Predator", "Z2", "2019", ["—"], XO, "confirmed"),
  C("Aliens vs. Predator vs. The Terminator", "Dark Horse", "2000", ["Prédatrice sorcière (selon AvP Central)"], XO, "confirmed"),
  C("Predator (Day of the Hunter / The Preserve / The Last Hunt)", "Marvel", "2022–2024", ["divers"], AGC, "confirmed"),
  C("Predator: Black, White & Blood", "Marvel", "2024", ["divers"], AGC, "confirmed"),
  C("Predator: Badlands (préquelle)", "Marvel", "2025", ["Dek", "Kwei", "Njohrr"], AGC, "confirmed"),
  C("Predator: Bloodshed", "Marvel", "2025", ["Bloodshed Predator (concurrent mystère)"], AGC, "confirmed"),
  C("Alien, Predator & Planet of the Apes", "Marvel", "2025–2026", ["—"], AGC, "confirmed"),
  C("Predator: Primal / Strange Roux / Homeworld et autres séries Dark Horse 1991–2010", "Dark Horse", "1991–2010", ["Primal Predator (Alaska)", "Gollywomp (Strange Roux)", "Homeworld Elder", "Sea Hunter", "Ozarks Hunter", "Hook et Pig Iron (Thicker Than Blood)", "Splitter", "Djinn", "Forest Devil", "Lefty", "Three-Mandibled", "Two Stripes"], "https://www.avpcentral.com/predators-from-the-comics", "confirmed"),
  C("Cold War / Race War / Kindred / Xenogenesis / Prey to the Heavens", "Dark Horse", "1991–2010", ["Yautja non nommés dans les sources consultées"], AGC),
  C("Predator vs. Wolverine / Black Panther / Spider-Man, Predator Kills the Marvel Universe", "Marvel", "2023–2025", ["Predator X (Wolverine)", "Predator Prince (Black Panther)", "Skinner (Spider-Man)", "Graveyard (X-Men)", "Hishinde", "Lucky Boy"], AC + "marvel-predators", "confirmed"),
]);

export function lot3SummaryV195() {
  const all = [...NECA_SERIES_V195, ...NECA_OTHER_V195, ...KENNER_V195];
  return { necaSeries: NECA_SERIES_V195.length, necaOther: NECA_OTHER_V195.length, kenner: KENNER_V195.length,
    mapped: all.filter(f => f.mapsTo).length, newCharacters: all.filter(f => !f.mapsTo).length,
    toVerify: all.filter(f => f.confidence === "to-verify").length, comics: COMICS_V195.length };
}
