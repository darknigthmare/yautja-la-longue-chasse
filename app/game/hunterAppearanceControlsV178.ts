/** V178 — real, registered 2D-body and head selectors for the common forge.
 * PHG classes in V177 remain references: selecting one of these six bodies does
 * not create a new PHG silhouette, race, physical ability or source-accurate art.
 */
import type { HunterAppearance, HunterBodyMorphId, HunterHeadStyleId } from "./types.ts";
import { hunterBuildAllowedV180 } from "./hunterCustomizationV180.ts";
import { compatibleMorphologyReferenceV185 } from "./hunterMorphologyProfilesV185.ts";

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

/** Shared by both anatomy editors so the draft already matches the saved anatomy. */
export function selectHunterBodyV178(appearance: HunterAppearance, bodyMorphId: unknown): HunterAppearance {
  const match = HUNTER_BODY_OPTIONS_V178.find(item => item.id === bodyMorphId);
  if (!match) return appearance;
  const next: HunterAppearance = { ...appearance, presetId: "custom", bodyMorphId: match.id };
  // Choosing an installed anatomy is no longer a named PHG selection.
  delete next.phgBodyReferenceIdV177;
  // An explicit native-body choice must replace the modular anatomy that
  // otherwise wins in both renderers. Loading an old save never calls this.
  delete next.userVariant;
  next.morphologyProfileIdV185 = appearance.userVariant ? undefined
    : compatibleMorphologyReferenceV185(appearance.morphologyProfileIdV185, match.id);
  if (next.bodyBuildIdV180 && !hunterBuildAllowedV180(match.id, next.bodyBuildIdV180)) {
    delete next.bodyBuildIdV180;
  }
  return next;
}

/** Heads in the current renderer are composed from exactly two available bases. */
export function selectHunterHeadV178(appearance: HunterAppearance, headStyleId: unknown): HunterAppearance {
  const match = HUNTER_HEAD_OPTIONS_V178.find(item => item.id === headStyleId);
  return match ? {...appearance, presetId:"custom", headStyleId:match.id} : appearance;
}
