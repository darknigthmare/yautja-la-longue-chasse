/** V178 — real, registered 2D-body and head selectors for the common forge.
 * PHG classes in V177 remain references: selecting one of these six bodies does
 * not create a new PHG silhouette, race, physical ability or source-accurate art.
 */
import type { HunterAppearance, HunterBodyMorphId, HunterHeadStyleId } from "./types.ts";

export const HUNTER_BODY_OPTIONS_V178: readonly { id: HunterBodyMorphId; label: string; detail: string }[] = [
  {id:"classic",label:"Classique",detail:"Anatomie Hunter actuellement dessinée"},
  {id:"young",label:"Jeune",detail:"Corps Young Blood ; différent d'un Scout adulte PHG"},
  {id:"huntress",label:"Chasseuse",detail:"Anatomie féminine actuelle ; pas encore de Berserker féminin"},
  {id:"super",label:"Super",detail:"Gabarit Super Predator ; pas un Berserker PHG 1:1"},
  {id:"elder",label:"Ancien",detail:"Structure anatomique âgée, distincte des dreads"},
  {id:"feral",label:"Feral",detail:"Silhouette inspirée de Prey"},
];

export const HUNTER_HEAD_OPTIONS_V178: readonly { id: HunterHeadStyleId; label: string; detail: string }[] = [
  {id:"reference",label:"Tête anatomique V62",detail:"Tête de référence dépendant de la morphologie"},
  {id:"legacy-clan",label:"Ancienne tête du clan",detail:"Création originale du jeu ; non attribuée à un personnage canonique"},
];

/** Keeps current skin, gear and armour while invalidating any PHG morph label. */
export function selectHunterBodyV178(appearance: HunterAppearance, bodyMorphId: unknown): HunterAppearance {
  const match = HUNTER_BODY_OPTIONS_V178.find(item => item.id === bodyMorphId);
  if (!match) return appearance;
  return {...appearance, presetId:"custom", bodyMorphId:match.id, phgBodyReferenceIdV177:undefined};
}

/** Heads in the current renderer are composed from exactly two available bases. */
export function selectHunterHeadV178(appearance: HunterAppearance, headStyleId: unknown): HunterAppearance {
  const match = HUNTER_HEAD_OPTIONS_V178.find(item => item.id === headStyleId);
  return match ? {...appearance, presetId:"custom", headStyleId:match.id} : appearance;
}
