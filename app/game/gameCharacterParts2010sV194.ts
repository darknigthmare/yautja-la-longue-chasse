/**
 * V194 — (a) Recheck des lots 2a/2b : skins multijoueur et jeux oubliés (mobiles, annulés)
 *        (b) Lot 2c : jeux 2010 → aujourd'hui, hors Predator: Hunting Grounds.
 * Même contrat que V191/V192. « colorVariants » porte aussi les skins / styles officiels.
 */
import { FAMILY_VIEWS_V187 } from "./hunterPartViewsV187.ts";
import type { FilmPartV190 as Part } from "./filmCharacterPartsV190.ts";
import type { GameCharacterV191 } from "./gameCharacterPartsV191.ts";

const d = (note: string): Part => ({ status: "documented", note });
function full(parts: Record<string, Part>) {
  const out: Record<string, Part> = {};
  for (const f of FAMILY_VIEWS_V187) out[f.familyId] = parts[f.familyId] ?? { status: "to-verify", note: "À relever sur captures du jeu ou figurine" };
  return Object.freeze(out);
}
interface O { aka?: string[]; role?: GameCharacterV191["role"]; playable?: boolean; name?: GameCharacterV191["nameConfidence"]; refs?: string[]; skins?: string[] }
const g = (id: string, name: string, game: string, year: number, platforms: string, sources: string[],
  parts: Record<string, Part>, weapons: [string, string][], o: O = {}): GameCharacterV191 => Object.freeze({
  id, name, aka: o.aka ?? [], game, year, platforms, role: o.role ?? "primary", playable: o.playable ?? false, sources,
  nameConfidence: o.name ?? "confirmed", parts: full(parts), weapons: weapons.map(([n, note]) => ({ name: n, note })),
  references: o.refs ?? [], colorVariants: o.skins ?? [] });

const AG = "https://www.avpgalaxy.net/games/", WG = "https://wiseguygaming.com/every-predator-game-released/";
const AVP2C = AG + "avp2/predator-player-classes/";

/** (a) Ajouts aux lots 2a / 2b. */
export const RECHECK_ADDITIONS_V194: readonly GameCharacterV191[] = Object.freeze([
  g("game-1995-avp-jaguar-cd", "Predator (projet annulé)", "Alien vs Predator: The CD / AvP 2: Annihilation (Jaguar CD, annulé)", 1995, "Atari Jaguar CD",
    ["https://en.wikipedia.org/wiki/Alien_vs_Predator_(Atari_Jaguar_video_game)"], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2001-avp2-mp-standard", "Standard Predator (classe MP)", "Aliens versus Predator 2", 2001, "PC, Mac", [AVP2C], {
    body: d("Le plus proche du Prédateur des films ; vitesse et force moyennes"),
  }, [["Wristblades, Combistick, Plasma Pistol, Disc, Net Gun", "dotation de classe"]], { role: "secondary", playable: true }),
  g("game-2001-avp2-mp-heavy", "Heavy Predator (classe MP)", "Aliens versus Predator 2", 2001, "PC, Mac", [AVP2C], {
    body: d("Le plus fort et le plus lent ; donne le disque au joueur en solo"),
  }, [["Wristblades, Combistick, Net Gun, Disc", "dotation de classe"]], { role: "secondary", playable: true }),
  g("game-2001-avp2-mp-assault", "Assault Predator (classe MP)", "Aliens versus Predator 2", 2001, "PC, Mac", [AVP2C], {
    body: d("Entre Standard et Heavy ; uniquement en multijoueur"),
    plasmacaster: d("Plasmacaster dans sa dotation"),
  }, [["Wristblades, Net Gun, Plasmacaster, Plasma Pistol, Remote Bombs", "dotation de classe"]], { role: "secondary", playable: true }),
  g("game-2001-avp2-mp-light", "Light Predator (classe MP)", "Aliens versus Predator 2", 2001, "PC, Mac", [AVP2C], {
    body: d("Le plus rapide et le plus fragile ; donne le combistick en solo"),
  }, [["Wristblades, Speargun, Disc, Remote Bombs", "dotation de classe (seul avec le speargun)"]], { role: "secondary", playable: true }),
  g("game-2002-avp-gba", "Predator (projet annulé)", "Aliens vs Predator (GBA, annulé)", 2002, "Game Boy Advance", [AG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2004-predator-mobile", "Predator (mobile)", "Predator (Indiagames)", 2004, "Téléphones", [WG], {}, [], { role: "tertiary", playable: true, name: "to-verify" }),
  g("game-2004-avp-elite-mobile", "Predator (mobile)", "Alien vs. Predator (Elite Systems)", 2004, "Téléphones", [WG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2005-avp-3d-mobile", "Predator (mobile 3D)", "Alien vs. Predator 3D", 2005, "Téléphones", [WG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2007-avpr-web", "Predator (jeux web promotionnels)", "AVP: PredAlien Builder / AvP: VU / AVPR: Combat Evolved", 2007, "Navigateur", [WG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2007-cr-avp", "Predator (machine japonaise)", "CR: Alien vs. Predator", 2007, "Arcade (Japon)", [WG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2008-predator-duel", "Predator (mobile)", "Predator: The Duel", 2008, "Téléphones", [WG], {}, [], { role: "tertiary", playable: true, name: "to-verify" }),
]);

/** (b) Lot 2c : 2010 → aujourd'hui (hors PHG). */
export const GAME_CHARACTERS_2010S_V194: readonly GameCharacterV191[] = Object.freeze([
  g("game-2010-avp-dark", "Dark", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque inspiré du masque original de Stan Winston"),
    trophees: d("Récupère en campagne le masque du « Lord », premier Prédateur à vaincre un Alien"),
  }, [], { playable: true, skins: ["Dark (rang 0)", "Claw (rang 3)", "Stalker (rang 9)", "Hunter (rang 16)", "Wolf (rang 25)", "Spartan (rang 31)", "Lord (rang 37)", "Alien (précommande)"] }),
  g("game-2010-avp-claw", "Claw (skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque simple proche de Dark"), plastron: d("Moins blindé que Dark"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-stalker", "Stalker (skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque minimaliste qui ne couvre pas tout le visage"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-hunter", "Hunter (skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque de Celtic (AVP 2004)"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-wolf", "Wolf (skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque de Wolf (AVP Requiem)"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-spartan", "Spartan (Ancien, skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque orné, unique (comme le Lord)"),
  }, [], { role: "secondary", playable: true, aka: ["Ancien du tutoriel"] }),
  g("game-2010-avp-lord", "Lord (skin MP)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque du premier Prédateur à avoir vaincu un Alien (chambre funéraire de BG-386)"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-alien-skin", "Alien (skin de précommande)", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {
    biomask: d("Masque spécial du plus grand chasseur de Xénomorphes"),
  }, [], { role: "secondary", playable: true }),
  g("game-2010-avp-elders", "Anciens du tutoriel", "Aliens vs. Predator (Rebellion)", 2010, "PC, PS3, Xbox 360", [AG + "aliens-vs-predator-2010/multiplayer-skins/"], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2010-predators-mobile", "Predator jouable", "Predators (Angry Mob Games)", 2010, "iOS, Mac, Android", [AG + "predators/", "https://weyland.fandom.com/wiki/Predators_(game)"], {
    biomask: d("Masques débloquables : Classic, Mr. Black, Falconer, Tracker"),
    gauntlet: d("Générateur de camouflage"),
    "mask-lenses": d("Vision thermique"),
  }, [["Wrist Blades", "départ"], ["Plasma Gun", "niveau 9"], ["Combistick", "niveau 11"], ["Net Gun", "niveau 14"], ["Disc (Spin Blade)", "niveau 16"], ["Lance", "niveau 17"], ["Razor Whip", "niveau 26"]],
  { playable: true, skins: ["Masque Classic", "Masque Mr. Black", "Masque Falconer", "Masque Tracker"] }),
  g("game-2010-predators-other-mobile", "Predator (autres jeux mobiles/web Predators)", "Predators (Gameloft) / Predators: The Great Hunt / Predator or Prey", 2010, "Mobile, web", [WG], {}, [],
    { role: "tertiary", name: "to-verify" }),
  g("game-2013-avp-evolution", "Predator (style Jungle Hunter)", "AVP: Evolution", 2013, "iOS, Android, Ouya", ["https://www.avpcentral.com/aliens-vs-predator-evolution", "https://avp.fandom.com/wiki/AVP:_Evolution"], {
    body: d("Prédateur de style Jungle Hunter, armure améliorable"),
    "mask-lenses": d("Modes de vision"),
  }, [["Wristblades", "—"], ["Plasma", "—"], ["Mines", "—"], ["Combistick", "débloquable"], ["Fouet", "débloquable"]], { playable: true }),
  g("game-2013-avp-evolution-supers", "Super Predators (antagonistes)", "AVP: Evolution", 2013, "iOS, Android, Ouya", ["https://avp.fandom.com/wiki/AVP:_Evolution"], {}, [], { role: "secondary", name: "to-verify" }),
  g("game-2014-cod-ghosts", "Predator (série d'élimination)", "Call of Duty: Ghosts — Devastation", 2014, "PC, PS3/4, Xbox 360/One", ["https://avp.fandom.com/wiki/Call_of_Duty:_Ghosts"], {
    trophees: d("Carte Ruins : crâne et colonne, statue de Prédateur à la lance"),
  }, [], { playable: true, role: "secondary" }),
  g("game-2015-mkx", "Predator (Hish-Qu-Ten)", "Mortal Kombat X", 2015, "PC, PS4, Xbox One", ["https://avp.fandom.com/wiki/Mortal_Kombat_X", AG + "mortal-kombat-x/"], {
    plasmacaster: d("Variation Hish-Qu-Ten : tirs de canon d'épaule longue portée"),
    plastron: d("Variation Hunter : armure noire"),
    gauntlet: d("Variation Warrior : autodestruction"),
  }, [["Mines laser", "variation Hunter"], ["Canon d'épaule", "Hish-Qu-Ten"]], { playable: true, skins: ["Variation Warrior", "Variation Hunter (armure noire)", "Variation Hish-Qu-Ten"] }),
  g("game-2016-pinball-avp", "Jeune Prédateur", "Alien vs. Predator (Zen Pinball / Pinball FX)", 2016, "PC, consoles", ["https://pinballfx.fandom.com/wiki/Alien_vs._Predator"], {
    "mask-lenses": d("Vision thermique (cible wristblade)"),
  }, [["Shuriken", "à récupérer"], ["Lance", "à récupérer"], ["Plasmacaster", "à récupérer"]], { role: "secondary", name: "fan-name" }),
  g("game-2017-wildlands", "Predator (boss)", "Ghost Recon Wildlands — The Jungle Moved", 2017, "PC, PS4, Xbox One",
    ["https://ghostrecon.fandom.com/wiki/The_Jungle_Moved", "https://gamerant.com/ghost-recon-gr-wildlands-where-find-predator-forest-moved-mission/"], {
    biomask: d("Récompense : bio-masque Predator porté par le joueur"),
    skin: d("Récompense : peintures / tatouages Predator (visage, bras)"),
    gauntlet: d("Camouflage ; autodestruction en fin de combat"),
  }, [], { role: "secondary" }),
  g("game-2018-predator-vr", "Predator (VR)", "Predator VR", 2018, "Steam VR", [WG], {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2021-fortnite", "Predator (Jungle Hunter)", "Fortnite (Chapitre 2 Saison 5)", 2021, "Multiplateforme",
    ["https://www.dexerto.com/fortnite/how-to-get-fortnites-predator-skin-everything-we-know-so-far-1494005/", "https://timesaver.gg/blog/fortnite-dek-skin"], {
    biomask: d("Style par défaut masqué ; style « No Mask »"),
    wristblades: d("Pioche « Yautja Wristblades »"),
    trophees: d("Accessoire dorsal « Hunter's Trophy »"),
  }, [], { playable: true, skins: ["Style masqué", "Style No Mask", "Emote « Bio-Helmet Online »", "Revêtement « Hunter's Arsenal »"] }),
  g("game-2025-cod-bo6-predator", "Predator (Opérateur)", "Call of Duty: Black Ops 6 / Warzone", 2025, "Multiplateforme",
    ["https://www.sportskeeda.com/call-of-duty-game/all-predator-skins-warzone-black-ops-6-unlock", "https://callofduty.fandom.com/wiki/Predator_(character)"], {
    gauntlet: d("Autodestruction"),
  }, [], { playable: true, skins: ["Base (Jungle Hunter)", "Jungle Hunter BlackCell", "Autres variantes du passe (à relever)"] }),
  g("game-2025-cod-bo6-feral", "Feral Predator (Opérateur)", "Call of Duty: Black Ops 6 / Warzone", 2025, "Multiplateforme", ["https://callofduty.fandom.com/wiki/Feral_Predator"], {}, [],
    { playable: true, role: "secondary" }),
  g("game-2025-cod-bo6-dek", "Dek (Ultra Skin)", "Call of Duty: Black Ops 6 / Warzone", 2025, "Multiplateforme", ["https://callofduty.fandom.com/wiki/Dek"], {}, [],
    { playable: true, role: "secondary" }),
  g("game-2026-fortnite-dek", "Dek", "Fortnite (Fortnitemares 2026)", 2026, "Multiplateforme", ["https://timesaver.gg/blog/fortnite-dek-skin", "https://fortnite.gg/cosmetics?id=24968"], {
    biomask: d("Styles : Base, Helmet, Masked"),
    dos: d("Accessoire dorsal : Thia (rapporté)"),
  }, [["Épée plasma", "pioche"]], { playable: true, skins: ["Base", "Helmet", "Masked"] }),
]);
