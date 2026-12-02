/**
 * V192 — Lot 2b : JEUX VIDÉO 2000–2009, pièce par pièce (même contrat que V191).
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
interface O { aka?: string[]; role?: GameCharacterV191["role"]; playable?: boolean; name?: GameCharacterV191["nameConfidence"]; refs?: string[]; colors?: string[] }
const g = (id: string, name: string, game: string, year: number, platforms: string, sources: string[],
  parts: Record<string, Part>, weapons: [string, string][], o: O = {}): GameCharacterV191 => Object.freeze({
  id, name, aka: o.aka ?? [], game, year, platforms, role: o.role ?? "primary", playable: o.playable ?? false, sources,
  nameConfidence: o.name ?? "confirmed", parts: full(parts), weapons: weapons.map(([n, note]) => ({ name: n, note })),
  references: o.refs ?? [], colorVariants: o.colors ?? [] });

const AG = "https://www.avpgalaxy.net/games/", AC = "https://www.avpcentral.com/";
const EXT = [AG + "avp-extinction/predators/", "https://weyland.fandom.com/wiki/Aliens_v_Predator:_Extinction"];
const CJ = [AC + "scarface-predator-concrete-jungle-yautja", "https://gamefaqs.gamespot.com/ps2/920520-predator-concrete-jungle/cheats"];
const ext = (id: string, name: string, parts: Record<string, Part>, weapons: [string, string][]) =>
  g("game-2003-ext-" + id, name, "Aliens versus Predator: Extinction", 2003, "PS2, Xbox", EXT, parts, weapons, { role: "secondary", playable: true });

export const GAME_CHARACTERS_2000S_V192: readonly GameCharacterV191[] = Object.freeze([
  g("game-2000-avp-gold", "Predator (Gold / Millennium)", "Aliens versus Predator Gold Edition", 2000, "PC",
    ["https://en.wikipedia.org/wiki/Aliens_Versus_Predator_(1999_video_game)", "https://www.mobygames.com/game/2117/aliens-versus-predator-gold-edition/"], {}, [],
    { role: "tertiary", playable: true, name: "to-verify" }),
  g("game-2001-avp2", "Predator jouable", "Aliens versus Predator 2", 2001, "PC, Mac", [AG + "avp2/predator-weapons/", AG + "avp2/"], {
    biomask: d("Masque de chasse à quatre modes de vision : normal, thermique, infrarouge, électromagnétique"),
    "mask-lenses": d("Visée automatique partagée par canon, pistolet et disque"),
    wristblades: d("Wristblades, arme de dernier recours"),
    plasmacaster: d("Canon d'épaule à deux types de tirs plasma"),
    gauntlet: d("Camouflage (le tir du canon, du pistolet ou du disque révèle le joueur)"),
  }, [["Combistick", "nouveau"], ["Speargun", "arme de sniper"], ["Net Gun", "nouveau"], ["Plasma Pistol", "deux modes"], ["Disc", "visée auto"], ["Remote Bomb", "—"]],
  { playable: true, name: "fan-name" }),
  g("game-2002-avp2-primal-hunt", "Predator de Primal Hunt", "Aliens versus Predator 2: Primal Hunt", 2002, "PC",
    [AG + "avp2/predator-weapons/", "https://avp.fandom.com/wiki/Aliens_versus_Predator_2:_Primal_Hunt"], {}, [["Energy Flechette", "ajout de l'extension"]],
    { playable: true, name: "to-verify", aka: ["Dark"] }),
  ext("brawler", "Brawler", { wristblades: d("Ne combat qu'avec ses wristblades (fierté)") }, [["Glory Strike", "amélioration"]]),
  ext("hunter", "Hunter", { plasmacaster: d("Plasma caster longue portée ; amélioration Omni Caster (plasma en rafale, incendiaire, noir)"), "mask-lenses": d("Profite des améliorations de vision") }, [["Omni Caster", "amélioration"]]),
  ext("disc-master", "Disc Master", {}, [["Disque", "arme par défaut"], ["Nanovibronic Edge", "amélioration"]]),
  ext("spear-master", "Spear Master", { plastron: d("Phoenix Armor : rite (tuer un Vy'drach à la lance)") }, [["Combistick", "seule arme"], ["Plasma Glaive", "amélioration"]]),
  ext("stalker", "Stalker", { "mask-lenses": d("Télescopique") }, [["Spear Gun", "arme par défaut"], ["Bleeder Spears", "amélioration"]]),
  ext("hydra", "Hydra", {}, []),
  ext("vanguard", "Vanguard", {}, []),
  ext("blazer", "Blazer", {}, []),
  g("game-2003-ext-predgun", "PredGun (tourelle) et Shrine", "Aliens versus Predator: Extinction", 2003, "PS2, Xbox", EXT, {}, [], { role: "tertiary", name: "to-verify" }),
  g("game-2004-avp-mobile", "Predator (mobile)", "Alien vs. Predator (Java)", 2004, "Téléphones Java", ["https://mobile.phoneky.com/games/?id=j4j34590"], {}, [],
    { role: "tertiary", playable: true, name: "to-verify" }),
  g("game-2005-cj-scarface", "Scarface", "Predator: Concrete Jungle", 2005, "PS2, Xbox", CJ, {
    body: d("Très grand gabarit, aspect usé par les combats"),
    face: d("Œil gauche détruit par balle : cicatrice profonde et orbite vide"),
    wristblades: d("Wristblades avec grande extension en cimeterre"),
    plastron: d("Plaques renforcées ornées de trophées en os et de crânes"),
    trophees: d("Ornements de crânes et d'os sur l'armure"),
    plasmacaster: d("Plasmacaster"),
  }, [["Combistick", "—"], ["Smart disc", "—"], ["Speargun", "—"], ["Maul", "amélioration (tenue Bad Blood)"]],
  { playable: true, aka: ["New Way Devil"], refs: ["NECA Ultimate Scarface"],
    colors: ["Costume Jungle Hunter", "Costume City Hunter", "Costume Alien Hunter (Antarctique 2004)", "Costume Bad Blood", "Costume Dark Blade Clan", "Costume Ritual Armor"] }),
  g("game-2005-cj-stone-heart", "Stone Heart", "Predator: Concrete Jungle", 2005, "PS2, Xbox", [AC + "stone-heart-predator-brainwashed-bad-blood"], {
    body: d("Un des plus grands Yautja ; chef de meute du clan Dark Blade"),
    protheses: d("Augmentations cybernétiques, vision cybernétique"),
    plastron: d("Blindage sous-cutané"),
    wristblades: d("Wristblades et dagues montées sur les mains"),
    gauntlet: d("Wrist gauntlet"),
    dos: d("Module dorsal lumineux (figurine NECA)"),
  }, [["Dagues de main", "—"]], { role: "secondary", refs: ["NECA Stone Heart (Concrete Jungle)"] }),
  g("game-2005-cj-long-spear", "Long Spear", "Predator: Concrete Jungle", 2005, "PS2, Xbox", [AC + "long-spear-predator"], {
    body: d("Plus mince que Stone Heart"),
    dreads: d("Conserve ses dreads après sa transformation"),
    protheses: d("Implants cybernétiques"),
    biomask: d("Bio-masque modifié"),
    filet: d("Résille et plaques"),
  }, [["Arme à énergie à distance", "—"]], { role: "secondary", aka: [] }),
  g("game-2005-cj-swift-knife", "Swift Knife", "Predator: Concrete Jungle", 2005, "PS2, Xbox", [AC + "stone-heart-predator-brainwashed-bad-blood", AC + "bad-blood-predators"], {
    protheses: d("Augmenté cybernétiquement par Borgia"),
  }, [], { role: "secondary" }),
  g("game-2005-cj-hunter-borgia", "Hunter Borgia (hybride, boss final)", "Predator: Concrete Jungle", 2005, "PS2, Xbox", [AC + "scarface-predator-concrete-jungle-yautja"], {
    body: d("Humain augmenté au sang Yautja et à la technologie Predator"),
  }, [], { role: "tertiary" }),
  g("game-2007-avpr-psp-wolf", "Wolf", "Aliens vs. Predator: Requiem", 2007, "PSP",
    [AG + "avp-requiem/predator-weapons-equipment/", "https://en.wikipedia.org/wiki/Aliens_vs._Predator:_Requiem_(video_game)"], {
    wristblades: d("Doubles wristblades, attaque chargée"),
    plasmacaster: d("Un canon au départ, double canon débloqué par les points d'honneur"),
    "mask-lenses": d("Marquage des cibles en vue subjective (points d'honneur)"),
  }, [["Combistick", "—"], ["Smart disk", "charge"], ["Canon de poing", "pistolet"], ["Mine-piège", "débris"]], { playable: true }),
  g("game-2007-avpr-2d-mobile", "Predator (mobile 2D)", "Alien vs. Predator 2 2D: Requiem", 2007, "Téléphones Java", ["http://avpunknown.com/games/2000/avpr2d"], {
    wristblades: d("Wristblades"),
    plasmacaster: d("Double plasma caster d'épaule"),
  }, [], { role: "tertiary", playable: true, name: "to-verify" }),
]);
