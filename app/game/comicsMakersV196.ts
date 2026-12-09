/**
 * V196 — (a) Yautja des comics relevés nommément (AvP Central, « Predators From The Comics »).
 *        (b) Figurines et statues des autres fabricants (Hot Toys, Hiya Toys, McFarlane, Prime 1 Studio, Sideshow).
 * Références pour la personnalisation ; aucun asset importé.
 */
export interface ComicYautjaV196 { readonly id: string; readonly name: string; readonly note: string; readonly source: string }
const PC = "https://www.avpcentral.com/predators-from-the-comics";
export const COMIC_YAUTJA_V196: readonly ComicYautjaV196[] = Object.freeze([["Bloodshed Predator","Mystery Competitor (Predator: Bloodshed)"],["Captain Hunter","Yautja leader in Three World War"],["Meta-Predators","Cloned hunters of the Justice League (JLA vs. Predator)"],["Killer Predator Clan","Origins & Xenomorph Army"],["Three-Mandibled Predator","Killer of Theta's parents (Marvel)"],["North Am Predator","X-O helmet hunter (Predator vs. Magnus / X-O)"],["Sea Hunter Predator","Yautja who fought underwater"],["Homeworld Elder","Yautja who hunted Bad Bloods (Predator: Homeworld)"],["Sky Devil Predator","Yautja who hunted Superman"],["Primal Predator","Hunted bears in Alaska (Predator: Primal)"],["Three-Spot Predator","Top-Knot's roper (Aliens vs. Predator)"],["Cracked Tusk Predator","Hunting tribe leader (comics)"],["Mega-City One Predator","Hunted Judges (Predator vs. Judge Dredd)"],["Pig Iron Predator","Hook's son slain by his own captive"],["Splitter Predator","Whip-wielding Yautja without honor"],["Hook Predator","Elder who lost an arm and a leg"],["See-through Slasher","Predator who hunted Gotham (Batman vs. Predator)"],["Hornhead","Tartarus Clan champion killed by Ahab (Life and Death)"],["Top-Knot","Dachande's rival and shell leader (Aliens vs. Predator)"],["Tichinde","Bad Blood who broke the hunt (Aliens vs. Predator)"],["Two Stripes","Yautja who cheated the hunt"],["Captive Predator","Specimen who ended Stern's Dome (Predator: Captive)"],["Ozarks Hunter","Predator Jesse James killed"],["Gollywomp","Bayou Predator who got eaten (Predator: Strange Roux)"],["Four-Armed Predator","Giant dropped on the Game Preserve"],["Springheeled Jack","Victorian London Predator (Predator: Nemesis)"],["Light-Stepper","One-handed Predator of Ryushi (Aliens vs. Predator)"],["Forest Devil","Predator of Nghasa"],["Djinn Predator","Afghanistan hunter"],["Hishinde","Bay-O-Net massacre Predator (Marvel)"],["Lucky Boy","Bloodwood Predator (Marvel)"],["Infected Predator","Yautja mutated by Black Goo pathogen (Fire and Stone)"],["Shorty","Machiko's rival (AvP: War)"],["Lefty","One-eyed Predator out for revenge"],["Smiley","Civilized Beasts clan leader"],["Big Game Predator","Adilgashii, the Witch (Predator: Big Game)"],["Predator Prince","Stole Wakanda's vibranium (Predator vs. Black Panther)"],["Predator X","Weapon Plus Yautja who joined Wolverine (Predator vs. Wolverine)"],["Skinner Predator","Mad Yautja who hunted Spider-Man (Predator vs. Spider-Man)"],["Graveyard Predator","Yautja who killed the X-Men (Predator Kills the Marvel Universe)"],["Enforcer","Bad Blood hunter (Predator: Bad Blood)"],["Sister Midnight","Female Yautja"],["Dachande (Broken Tusk)","Aliens vs. Predator (1990)"],["Ahab","Engineer hunter (Fire and Stone)"],["Predator King","Leader of the Yautja race"],["Big Mama","Female Yautja"],["Greyback / Golden Angel","Predator: 1718"],["Hive Wars Predator","Stranded on Xenomorph Prime"]].map(([name, note]: string[]) =>
  ({ id: "comic-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, ""), name, note, source: PC })));

export type MakerV196 = "Hot Toys" | "Hiya Toys" | "McFarlane" | "Prime 1 Studio" | "Sideshow";
export interface MakerFigureV196 { readonly maker: MakerV196; readonly name: string; readonly code?: string; readonly scale: string; readonly origin: string; readonly source: string; readonly mapsTo?: string }
const K = "https://www.kollectorium.com/franchise/predator", HW = "https://avp.fandom.com/wiki/Hot_Toys", HI = "https://avp.fandom.com/wiki/Predators_(Hiya_Toys)";
const MC = "https://mcfarlane.com/toys/brands/alien-vs-predator/", MC2 = "https://mcfarlane.com/toys/series/alien-and-predator/";
const P1 = "https://www.prime1studio.com/series/predator", SS = "https://www.sideshow.com/brands/predator/type/all-statues";
const m = (maker: MakerV196, name: string, scale: string, origin: string, source: string, code?: string, mapsTo?: string): MakerFigureV196 => ({ maker, name, scale, origin, source, code, mapsTo });

export const OTHER_MAKERS_V196: readonly MakerFigureV196[] = Object.freeze([
  // Hot Toys (1/6)
  m("Hot Toys", "Jungle Hunter (MMS90) et Predator 2.0", "1/6", "Predator (1987)", K, "MMS816 / MMS817", "film-jungle-hunter"),
  m("Hot Toys", "Celtic Predator", "1/6", "Alien vs. Predator (2004)", K, "MMS221", "film-celtic"),
  m("Hot Toys", "Scar Predator", "1/6", "Alien vs. Predator (2004)", K, "MMS190", "film-scar"),
  m("Hot Toys", "Chopper Predator", "1/6", "Alien vs. Predator (2004)", K, undefined, "film-chopper"),
  m("Hot Toys", "Ancient Predator", "1/6", "Alien vs. Predator (2004)", HW, "MMS31"),
  m("Hot Toys", "Elder Predator (trône, diorama)", "1/6", "Alien vs. Predator (2004)", HW, "DMS01", "film-avp-elder"),
  m("Hot Toys", "Elder Predator (Predator 2)", "1/6", "Predator 2 (1990)", K, "MMS233 / MMS325", "film-greyback"),
  m("Hot Toys", "Wolf Predator (dont versions Heavy Weapon et Cleaner)", "1/6", "AVP Requiem (2007)", K, undefined, "film-wolf"),
  m("Hot Toys", "Berserker, Tracker (avec chien), Classic", "1/6", "Predators (2010)", K),
  m("Hot Toys", "Lost / Shadow / Stealth Predator", "1/6", "Predator 2 (1990) / variantes", K),
  m("Hot Toys", "Samurai Predator", "1/6", "Hot Toys (création)", K),
  m("Hot Toys", "Akaoni Samurai Predator", "1/6", "Hot Toys Artist Collection (création)", K, "AC06 / AC06B"),
  m("Hot Toys", "Broken Tusk Predator", "1/6", "Aliens vs. Predator (Dark Horse)", K, "CMS029 / CMS029B"),
  m("Hot Toys", "Feral Predator (et version endommagée)", "1/6", "Prey (2022)", K, "TMS114", "film-feral"),
  m("Hot Toys", "Dek, Dek & Thia, Dek (Bone Bison) & Bud", "1/6", "Predator: Badlands (2025)", K, "MMS849 / MMS850 / MMS873", "film-dek"),
  m("Hot Toys", "Njohrr", "1/6", "Predator: Badlands (2025)", K, "MMS863", "film-njohrr"),
  // Hiya Toys (1/18)
  ...["Jungle Hunter", "Jungle Hunter endommagé", "Jungle Hunter invisible", "Jungle Hunter sortant de l'eau"].map(n => m("Hiya Toys", n, "1/18", "Predator (1987)", HI, undefined, "film-jungle-hunter")),
  ...["City Hunter", "City Hunter endommagé", "City Hunter invisible"].map(n => m("Hiya Toys", n, "1/18", "Predator 2 (1990)", HI, undefined, "film-city-hunter")),
  m("Hiya Toys", "Elder Predator (2 versions)", "1/18", "Predator 2 (1990)", HI, undefined, "film-greyback"),
  ...[["Boar", "film-lt-boar"], ["Guardian", "film-lt-guardian"], ["Lost", "film-lt-borg"], ["Scout", "film-lt-scout"], ["Shadow (Snake)", "film-lt-snake"], ["Shaman", "film-lt-shaman"], ["Stalker", "film-lt-stalker"], ["Warrior", "film-lt-warrior"]]
    .map(([n, id]) => m("Hiya Toys", n + " Predator", "1/18", "Predator 2 (1990)", HI, undefined, id)),
  ...([["Berserker", "film-berserker"], ["Berserker démasqué", "film-berserker"], ["Crucified", "film-classic-captive"], ["Falconer", "film-falconer"], ["Tracker", "film-tracker"], ["Predator Hound", undefined]] as [string, string | undefined][])
    .map(([n, id]) => m("Hiya Toys", n, "1/18", "Predators (2010)", HI, undefined, id)),
  m("Hiya Toys", "Wolf et Chopper (Active Camouflage)", "1/18", "AVP / AVP Requiem", "https://www.bigbadtoystore.com/Search?HideSoldOut=true&PageSize=50&SortOrder=New&Brand=4985&Company=163"),
  // McFarlane (2004–2005)
  m("McFarlane", "Predator, Predator the Hunter, Stealth Predator, Predator 12\"", "7\" / 12\"", "Predator (Movie Maniacs / Alien and Predator, 2004)", MC2),
  m("McFarlane", "Scar, Stealth Scar (12\"), Celtic, Chopper", "7\" / 12\"", "Alien vs. Predator (2004–2005)", MC),
  // Prime 1 Studio (statues)
  ...["Jungle Hunter", "City Hunter", "Wolf", "Assassin", "Fugitive (buste 1/1)", "Elder", "Ahab", "Cracked Tusk", "Big Game (couverture de comic)", "Machiko & Broken Tusk"]
    .map(n => m("Prime 1 Studio", n, "1/3 – 1/4 (statue)", "Films / comics", P1)),
  // Sideshow (statues)
  m("Sideshow", "Predator (1987), Celtic, Fugitive, Cracked Tusk (statues)", "statue", "Films / Kenner", SS),
]);
