/**
 * V191 — Lot 2a : JEUX VIDÉO d'avant 2000, pièce par pièce.
 * Même contrat que le lot 1 (filmCharacterPartsV190) : 26 familles V187 par Yautja,
 * statuts documented / standard / absent / to-verify, sources citées, figurines de référence.
 * Les jeux de cette époque sont en sprites basse résolution : beaucoup de pièces ne sont
 * lisibles que sur captures ou sur les figurines NECA « Arcade Appearance ».
 */
import { FAMILY_VIEWS_V187 } from "./hunterPartViewsV187.ts";
import type { FilmPartV190 as PartV191, FilmRoleV190 as RoleV191 } from "./filmCharacterPartsV190.ts";

export interface GameCharacterV191 {
  readonly id: string; readonly name: string; readonly aka: readonly string[];
  readonly game: string; readonly year: number; readonly platforms: string; readonly role: RoleV191;
  readonly playable: boolean; readonly sources: readonly string[];
  readonly nameConfidence: "confirmed" | "fan-name" | "to-verify";
  readonly parts: Readonly<Record<string, PartV191>>;
  readonly weapons: readonly { readonly name: string; readonly note: string }[];
  readonly references: readonly string[];
  /** Variantes de couleur officielles (palettes régionales, etc.) utilisables comme teintes. */
  readonly colorVariants: readonly string[];
}

const d = (note: string): PartV191 => ({ status: "documented", note });
const no = (note: string): PartV191 => ({ status: "absent", note });
function full(parts: Record<string, PartV191>) {
  const out: Record<string, PartV191> = {};
  for (const f of FAMILY_VIEWS_V187) out[f.familyId] = parts[f.familyId] ?? { status: "to-verify", note: "À relever sur captures du jeu ou figurine" };
  return Object.freeze(out);
}
interface O { aka?: string[]; role?: RoleV191; playable?: boolean; name?: "confirmed" | "fan-name" | "to-verify"; refs?: string[]; colors?: string[] }
const g = (id: string, name: string, game: string, year: number, platforms: string, sources: string[],
  parts: Record<string, PartV191>, weapons: [string, string][], o: O = {}): GameCharacterV191 => Object.freeze({
  id, name, aka: o.aka ?? [], game, year, platforms, role: o.role ?? "primary", playable: o.playable ?? false, sources,
  nameConfidence: o.name ?? "confirmed", parts: full(parts), weapons: weapons.map(([n, note]) => ({ name: n, note })),
  references: o.refs ?? [], colorVariants: o.colors ?? [] });

const AG = "https://www.avpgalaxy.net/games/";
const AC = "https://www.avpcentral.com/";
const WL = "https://en.wikipedia.org/wiki/List_of_Alien,_Predator,_and_Alien_vs._Predator_games";

export const GAME_CHARACTERS_PRE2000_V191: readonly GameCharacterV191[] = Object.freeze([
  g("game-1987-predator", "Predator (antagoniste)", "Predator", 1987, "C64, Amstrad CPC, ZX Spectrum, Atari ST, Amiga, BBC Micro…", [AG + "predator/", WL], {
    "mask-lenses": d("Vue infrarouge du Prédateur et visée laser à l'écran"),
  }, [["Visée laser", "triangle de ciblage"]]),
  g("game-1988-predator-msx-nes", "Predator (antagoniste)", "Predator (MSX / NES)", 1988, "MSX, NES (1989)", [AG + "predator/", "https://tcrf.net/Predator_(NES)"], {}, [],
    { role: "secondary", name: "to-verify" }),
  g("game-1990-predator2-pc", "City Hunter (antagoniste)", "Predator 2 (rail shooter)", 1990, "PC, Amiga, Atari ST, C64, CPC, Spectrum", [AG + "predator-2/", WL], {}, [], { role: "secondary", name: "to-verify" }),
  g("game-1992-predator2-sega-ch", "City Hunter (boss)", "Predator 2 (Sega)", 1992, "Genesis/Mega Drive, Master System, Game Gear",
    [AG + "predator-2/", "https://avp.fandom.com/wiki/Predator_2_(1992_Genesis_game)"], {
    trophees: d("Fin : les membres du clan remettent le pistolet à silex"),
  }, [["Armes Prédateur ramassables", "le joueur peut les utiliser"]]),
  g("game-1992-predator2-sega-clan", "Membres du clan (boss)", "Predator 2 (Sega)", 1992, "Genesis/Mega Drive", [AG + "predator-2/"], {}, [],
    { role: "tertiary", name: "to-verify" }),
  g("game-1992-predator2-sega-elder", "Elder (boss final)", "Predator 2 (Sega)", 1992, "Genesis/Mega Drive", [AG + "predator-2/"], {}, [],
    { role: "secondary" }),
  g("game-1993-avp-snes", "Vega 4 Predator", "Alien vs Predator", 1993, "SNES",
    [AC + "alien-vs-predator-snes", AG + "alien-vs-predator-snes/", "https://avpunknown.com/games/1990/avpsnes93"], {
    skin: d("Palette orange (Japon) ou brune (international)"),
    plastron: d("Armure orange (JP) / brune (international)"),
    wristblades: d("Wristblades, arme principale de corps-à-corps"),
    plasmacaster: d("Attaque d'énergie chargeable qui balaie l'écran"),
    gauntlet: d("Camouflage temporaire"),
  }, [["Wristblades", "—"], ["Arme type speargun", "—"], ["Disques lancés", "—"], ["Énergie chargée", "—"]],
  { playable: true, name: "fan-name", colors: ["orange (version japonaise)", "brun clair (version internationale)"] }),
  g("game-1993-avp-gb", "Dernier de son clan", "Alien vs Predator: The Last of His Clan", 1993, "Game Boy", [AG + "avp-the-last-of-his-clan/"], {
    wristblades: d("Wristblades, arme par défaut sans munitions"),
    plasmacaster: d("Laser Cannon à tête chercheuse, alimenté par l'énergie"),
    gauntlet: d("Invisibility Suit : invincibilité temporaire (limite du Game Boy)"),
  }, [["Cutting Disk", "boomerang, détruit s'il touche un mur"], ["Bombes", "murs destructibles, saut à la bombe"], ["Laser Cannon", "tête chercheuse"]],
  { playable: true, name: "fan-name", colors: ["palette monochrome Game Boy (4 nuances)"] }),
  g("game-1994-arcade-warrior", "Predator Warrior", "Alien vs. Predator (Capcom)", 1994, "Arcade CPS-2",
    ["https://en.wikipedia.org/wiki/Alien_vs._Predator_(arcade_game)", AG + "alien-vs-predator-arcade/", AC + "alien-vs-predator-arcade"], {
    body: d("Le plus âgé des deux, inspiré du Jungle Hunter"),
    biomask: d("Bio-masque (contrairement au Mad Predator)"),
    plasmacaster: d("Canon d'épaule"),
    wristblades: d("Wristblades, offertes à Dutch et Linn à la fin (il en casse une)"),
  }, [["Lance extensible", "arme de mêlée"], ["Canon d'épaule", "—"], ["Fusil pulse, smartgun", "accessoires NECA (armes ramassées dans le jeu)"]],
  { playable: true, refs: ["NECA Arcade Appearance Predator Warrior (51688)"] }),
  g("game-1994-arcade-hunter", "Predator Hunter", "Alien vs. Predator (Capcom)", 1994, "Arcade CPS-2",
    ["https://en.wikipedia.org/wiki/Alien_vs._Predator_(arcade_game)", AG + "alien-vs-predator-arcade/", AC + "alien-vs-predator-arcade"], {
    body: d("Le plus jeune, inspiré du City Hunter"),
    biomask: d("Bio-masque"),
    plasmacaster: d("Canon identique à celui du Warrior (pas celui du City Hunter)"),
  }, [["Naginata (bâton à lame)", "portée plus longue"], ["Canon d'épaule", "—"], ["Fusil pulse, smartgun", "accessoires NECA"]],
  { playable: true, refs: ["NECA Arcade Appearance Predator Hunter (51689)"] }),
  g("game-1994-arcade-mad", "Mad Predator", "Alien vs. Predator (Capcom)", 1994, "Arcade CPS-2", [AC + "mad-predator", AC + "alien-vs-predator-arcade"], {
    skin: d("Peau bleue"),
    biomask: no("Ne porte pas de bio-masque"),
    wristblades: d("Wristblades"),
    plasmacaster: d("Canon d'épaule"),
    gauntlet: d("Camouflage"),
    trophees: no("Infecté par un embryon : facehugger et chestburster en accessoires NECA"),
  }, [["Lance", "n'en porte pas"]], { role: "secondary", refs: ["NECA Arcade Appearance Mad Predator (51678)"] }),
  g("game-1994-avp-jaguar", "Predator jouable", "Alien vs Predator (Rebellion)", 1994, "Atari Jaguar",
    ["https://en.wikipedia.org/wiki/Alien_vs_Predator_(Atari_Jaguar_video_game)", "https://www.imfdb.org/wiki/Alien_vs._Predator_(VG_1994)"], {
    wristblades: d("Wrist blade de départ"),
    medicomp: d("Restaurateur de santé (rechargé par nourriture et medkits)"),
    gauntlet: d("Oscilloscope audio détectant les ennemis ; invisibilité"),
    "mask-lenses": d("Cinq filtres infrarouges"),
    plasmacaster: d("Canon d'épaule débloqué par les points d'honneur"),
    trophees: d("Objectif : le crâne de la Reine"),
  }, [["Combistick", "débloqué"], ["Smart disc", "débloqué"], ["Canon d'épaule", "débloqué"]], { playable: true }),
  g("game-1994-avp-lynx", "Predator (version annulée)", "Alien vs Predator (Lynx, annulé)", 1994, "Atari Lynx", [WL], {}, [],
    { role: "tertiary", name: "to-verify" }),
  g("game-1999-avp-pc", "Predator sans nom", "Aliens versus Predator (Rebellion)", 1999, "PC, Mac",
    ["https://aliensversuspredator.net/lore/unnamed-predator-original-avp-1999-game-character-story-weapons", "https://weyland.fandom.com/wiki/Aliens_v_Predator"], {
    biomask: d("Bio-masque : modes de vision par type de proie et zoom"),
    "mask-lenses": d("Modes de vision + zoom ; visée du canon via le masque"),
    wristblades: d("Wristblades, aussi pour prélever les trophées"),
    plasmacaster: d("Canon d'épaule visant les cibles détectées par le masque"),
    gauntlet: d("Champ de camouflage (inefficace contre les Xénomorphes)"),
    medicomp: d("MediComp : soigne et éteint le feu"),
  }, [["Plasma Pistol", "—"], ["Speargun", "—"], ["Smart Disc", "—"], ["Grappin", "niveaux bonus"]], { playable: true, name: "fan-name" }),
  g("game-1999-avp-pc-captive", "Pilote captif d'Area 52", "Aliens versus Predator (Rebellion)", 1999, "PC, Mac",
    ["https://aliensversuspredator.net/lore/unnamed-predator-original-avp-1999-game-character-story-weapons"], {}, [],
    { role: "tertiary", name: "to-verify" }),
]);

export function gameCoveragePre2000V191() {
  let documented = 0, standard = 0, absent = 0, toVerify = 0;
  for (const c of GAME_CHARACTERS_PRE2000_V191) for (const p of Object.values(c.parts)) {
    if (p.status === "documented") documented++; else if (p.status === "standard") standard++;
    else if (p.status === "absent") absent++; else toVerify++;
  }
  return { characters: GAME_CHARACTERS_PRE2000_V191.length, games: new Set(GAME_CHARACTERS_PRE2000_V191.map(c => c.game)).size,
    playable: GAME_CHARACTERS_PRE2000_V191.filter(c => c.playable).length, documented, standard, absent, toVerify,
    weapons: GAME_CHARACTERS_PRE2000_V191.reduce((n, c) => n + c.weapons.length, 0) };
}
