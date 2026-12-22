import { FLAGSHIP_HULL_IDS, flagshipHull, isFlagshipHullId, type FlagshipHullId, type FlagshipHullSpec } from '../systems/flagshipHulls.ts';

export const CLASSIC_HULL = flagshipHull(FLAGSHIP_HULL_IDS[0])!;

// Menu et commandes autonomes peuvent ne pas avoir de sélection. Les
// archives passent d'abord par la validation stricte de isSpeeState.
export function selectedHullId(id?:unknown):FlagshipHullId {
  return typeof id==='string' && isFlagshipHullId(id) ? id : FLAGSHIP_HULL_IDS[0];
}

// SPEE a son origine sur les patins, la fiche à mi-hauteur. Les axes et
// l'origine longitudinale coïncident, y compris pour la fourche de Kwei.
export function pilotEye(spec:FlagshipHullSpec) {
  const {x,y,z}=spec.anchors.pilotEye;
  return {x,y:y+spec.dimensions.height/2,z};
}

export function footprintRadius(spec:FlagshipHullSpec) {
  return Math.max(7,...spec.silhouette.sections.map(s=>Math.hypot(s.halfWidth,s.z)))+.6;
}

export function expeditionHull(state?:{manifest?:{hull?:string}}):FlagshipHullSpec {
  return flagshipHull(state?.manifest?.hull ?? '') ?? CLASSIC_HULL;
}
