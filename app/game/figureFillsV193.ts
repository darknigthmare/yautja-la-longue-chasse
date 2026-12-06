/**
 * V193 — Relevé complémentaire par FIGURINES (étape « à vérifier » des lots 1, 2a, 2b).
 * Ne remplit que des cases encore « to-verify » ; ne remplace jamais une donnée de film/jeu.
 * Chaque entrée cite la fiche produit NECA consultée. Statut produit : documented (source figurine).
 */
import type { FilmPartV190 } from "./filmCharacterPartsV190.ts";

export interface FigureFillV193 { readonly characterId: string; readonly family: string; readonly note: string; readonly source: string }
const N = "https://necaonline.com/", S = "https://store.necaonline.com/products/";
const f = (characterId: string, family: string, note: string, source: string): FigureFillV193 => ({ characterId, family, note, source });

export const FIGURE_FILLS_V193: readonly FigureFillV193[] = Object.freeze([
  f("film-jungle-hunter", "gauntlet", "Gauntlet qui s'ouvre (NECA Ultimate)", N + "2016/12/predator-7-scale-action-figure-ultimate-jungle-hunter/"),
  f("film-greyback", "wristblades", "Wristblades extensibles (NECA Ultimate Elder)", N + "2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/"),
  f("film-greyback", "dos", "Backpack (NECA Ultimate Elder)", N + "2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/"),
  f("film-greyback", "mask-lenses", "Tête masquée à LED (NECA Ultimate Elder)", N + "2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/"),
  f("film-lt-scout", "dos", "Fusil blaster longue portée qui se replie en backpack (NECA Ultimate Scout)", N + "2020/02/predator-2-7-scale-action-figure-ultimate-scout-predator/"),
  f("film-lt-guardian", "gauntlet", "Canon de bras déployé / rétracté (NECA Ultimate Guardian)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-guardian/"),
  f("film-lt-shaman", "trophees", "Collier d'os, crâne humain, crâne fendu à la hachette (NECA Ultimate Shaman)", N + "2022/02/predator-7-scale-action-figure-ultimate-shaman/"),
  f("film-lt-snake", "trophees", "Crâne et colonne (NECA Ultimate Snake)", S + "predator-2-ultimate-snake-7-inch-action-figure"),
  f("film-lt-warrior", "wristblades", "Wristblades extensibles (NECA Ultimate Warrior)", N + "2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/"),
  f("film-lt-warrior", "plasmacaster", "Canon d'épaule avec effet de tir (NECA Ultimate Warrior)", N + "2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/"),
  f("film-lt-stalker", "gauntlet", "Gauntlet lance-fléchettes encliquetable (NECA Ultimate Stalker)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-stalker-predator/"),
  f("film-lt-stalker", "plasmacaster", "Canon articulé (NECA Ultimate Stalker)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-stalker-predator/"),
  f("film-lt-stalker", "plastron", "Plastron amovible (NECA Ultimate Stalker)", N + "2020/06/predator-2-7-scale-action-figure-ultimate-stalker-predator/"),
  f("film-lt-boar", "plastron", "Plastron (NECA Ultimate Boar)", N + "2022/05/predator-2-7-scale-action-figure-ultimate-boar-predator/"),
  f("film-feral", "dos", "Sac à dos magnétique (NECA Ultimate / ULTRAmate Feral)", S + "prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive"),
  f("film-feral", "wristblades", "Wristblades (NECA Camo Reveal)", S + "prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive"),
  f("film-dek", "trophees", "— (pas de trophée dans la figurine Training Armor)", S + "predator-badlands-ultimate-dek-training-armor-7-inch-scale-action-figure"),
  f("film-fugitive", "wristblades", "4 wristblades et avant-bras interchangeables (NECA Ultimate)", N + "2018/06/predator-2018-7-scale-action-figure-ultimate-predator/"),
  f("film-upgrade", "trophees", "— (aucun trophée fourni avec la figurine Deluxe)", S + "predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure"),
  f("game-2005-cj-stone-heart", "face", "Mandibules interchangeables (NECA)", S + "predator-7-scale-action-figure-concrete-jungle-stone-heart-predator"),
  f("game-2005-cj-stone-heart", "mask-lenses", "Tête lumineuse LED (NECA)", S + "predator-7-scale-action-figure-concrete-jungle-stone-heart-predator"),
  f("game-2005-cj-stone-heart", "plasmacaster", "— (pas de canon fourni ; torse et dos lumineux LED)", S + "predator-7-scale-action-figure-concrete-jungle-stone-heart-predator"),
]);

/** Armes supplémentaires relevées sur les figurines. */
export const FIGURE_WEAPONS_V193: readonly { characterId: string; weapons: string[]; source: string }[] = Object.freeze([
  { characterId: "film-lt-scout", weapons: ["Disques ouverts / fermés", "Fusil blaster longue portée"], source: N + "2020/02/predator-2-7-scale-action-figure-ultimate-scout-predator/" },
  { characterId: "film-lt-guardian", weapons: ["Disques", "Combisticks"], source: N + "2020/06/predator-2-7-scale-action-figure-ultimate-guardian/" },
  { characterId: "film-lt-shaman", weapons: ["Bâton", "Dague rituelle", "Disque"], source: N + "2022/02/predator-7-scale-action-figure-ultimate-shaman/" },
  { characterId: "film-lt-snake", weapons: ["Disques", "Lances", "Deux faux de main à double lame"], source: S + "predator-2-ultimate-snake-7-inch-action-figure" },
  { characterId: "film-lt-warrior", weapons: ["Lances", "Hache de combat", "Fléau", "Disques"], source: N + "2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/" },
  { characterId: "film-lt-stalker", weapons: ["Combisticks", "Disques"], source: N + "2020/06/predator-2-7-scale-action-figure-ultimate-stalker-predator/" },
  { characterId: "film-lt-boar", weapons: ["Smart discs", "Lances"], source: N + "2022/05/predator-2-7-scale-action-figure-ultimate-boar-predator/" },
  { characterId: "film-greyback", weapons: ["Épée", "Pistolet à silex"], source: N + "2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/" },
  { characterId: "film-feral", weapons: ["Hachette", "Pistolet à silex", "Piège à ours", "Bombes", "Cut clamps", "Boules-filets"], source: S + "prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive" },
  { characterId: "film-dek", weapons: ["Combistick", "Lames de gauntlet", "Épées repliée / dépliée", "Arc composé"], source: S + "predator-badlands-ultimate-dek-training-armor-7-inch-scale-action-figure" },
  { characterId: "game-2005-cj-scarface", weapons: ["Spear Gun", "Maul"], source: N + "2016/11/closer-look-video-game-appearance-ultimate-scarface-predator/" },
]);

/** Applique le relevé figurines sur une table de pièces (ne touche que les cases to-verify). */
export function applyFigureFillsV193(characterId: string, parts: Readonly<Record<string, FilmPartV190>>): Record<string, FilmPartV190> {
  const out = { ...parts };
  for (const x of FIGURE_FILLS_V193) {
    if (x.characterId !== characterId || out[x.family]?.status !== "to-verify") continue;
    out[x.family] = x.note.startsWith("—") ? { status: "absent", note: "Figurine : " + x.note.slice(2), source: x.source }
      : { status: "documented", note: x.note, source: x.source };
  }
  return out;
}
