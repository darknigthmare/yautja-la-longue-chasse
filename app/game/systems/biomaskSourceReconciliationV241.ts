import official from "../data/phgOfficialCosmeticsV141.json" with { type: "json" };
import studies from "../data/phgBiomaskV132Catalog.json" with { type: "json" };
import { CURRENT_BIOMASK_PRODUCTION_V24 } from "./biomaskProductionV24";

/**
 * V24.1 — source reconciliation; every named PHG item remains the kind
 * explicitly declared by its official category. Never create a new mask ID
 * from a shader, warpaint or compatibility note, and never pretend a V132
 * original study is an authentic PHG UV or sculpt.
 */
export type MaskSourceRequirementKindV241 =
  "geometry" | "tint" | "warpaint" | "compatibility";
export interface MaskSourceRequirementV241 {
  id: string;
  sourceId: string;
  label: string;
  category: MaskSourceRequirementKindV241;
  sourceUrl: string;
  sourceEvidence: string;
  nativeMaskId: string | null;
  conceptStudyMaskId: string | null;
  originalStudyAvailable: boolean;
  canGrantGameMask: false;
  fidelityCertified1to1: false;
  nextAction: string;
}

const selectable = new Set(CURRENT_BIOMASK_PRODUCTION_V24.map(entry => entry.id));
const studyNames = new Set(studies.items.map(item => item.id));
const conceptName = (name:string): string | null => {
  const clean=name.trim().toLocaleLowerCase("en").replaceAll(" ","-");
  const candidate="concept-v133-"+clean;
  return selectable.has(candidate as never)?candidate:null;
};

export const PHG_MASK_SOURCE_RECONCILIATION_V241:readonly MaskSourceRequirementV241[] = [
  ...official.maskGeometry.map(item=>({
    id:"phg-geometry:"+item.id,
    sourceId:item.id,label:item.name,category:"geometry" as const,
    sourceUrl:item.source,sourceEvidence:item.notes,
    // Source mask shape needs its own art and ID. Not even a name coincidence
    // with an existing "city" or "berserker" runtime ID proves a pixel match.
    nativeMaskId:null,conceptStudyMaskId:null,originalStudyAvailable:false,
    canGrantGameMask:false as const,fidelityCertified1to1:false as const,
    nextAction:"Screencaps PHG ou référence officielle multi-vues, coque indépendante, rig/animation et revue artistique avant entrée au catalogue.",
  })),
  ...official.maskTints.map(item=>({
    id:"phg-tint:"+item.id,sourceId:item.id,label:item.name,
    category:"tint" as const,
    sourceUrl:item.source,sourceEvidence:item.materialId,
    nativeMaskId:null,conceptStudyMaskId:conceptName(item.name),
    originalStudyAvailable:studyNames.has(item.name.trim().toLocaleLowerCase("en")),
    canGrantGameMask:false as const,fidelityCertified1to1:false as const,
    nextAction:"Reproduire shader/texture sur une forme réellement possédée et compatible. Étude V132 ≠ nouveau masque officiel.",
  })),
  ...official.warpaints.map(item=>({
    id:"phg-warpaint:"+item.id,sourceId:item.id,label:item.name,
    category:"warpaint" as const,
    sourceUrl:item.source,sourceEvidence:"Motif de guerre PHG, différent d'une forme/teinte de biomask",
    nativeMaskId:null,conceptStudyMaskId:null,originalStudyAvailable:false,
    canGrantGameMask:false as const,fidelityCertified1to1:false as const,
    nextAction:"Produire calque de warpaint compatible, orientation, occlusion et source visuelle ; ne créer aucune nouvelle coque.",
  })),
  ...official.maskCompatibility.map(item=>({
    id:"phg-compatibility:"+item.maskId,sourceId:item.maskId,
    label:item.maskId,category:"compatibility" as const,
    sourceUrl:item.source,sourceEvidence:item.evidence ??
      ("Règle/bug PHG à vérifier : "+(item.issue??"compatibilité")),
    nativeMaskId:selectable.has(item.maskId as never)?item.maskId:null,
    conceptStudyMaskId:null,originalStudyAvailable:false,
    canGrantGameMask:false as const,fidelityCertified1to1:false as const,
    nextAction:"Appliquer seulement si le propriétaire runtime du masque et la variante source sont attestés ; ne pas déverrouiller un masque absent.",
  })),
];

export const PHG_MASK_SOURCE_COUNTS_V241=Object.freeze({
  geometry:PHG_MASK_SOURCE_RECONCILIATION_V241.filter(x=>x.category==="geometry").length,
  tint:PHG_MASK_SOURCE_RECONCILIATION_V241.filter(x=>x.category==="tint").length,
  warpaint:PHG_MASK_SOURCE_RECONCILIATION_V241.filter(x=>x.category==="warpaint").length,
  compatibility:PHG_MASK_SOURCE_RECONCILIATION_V241.filter(x=>x.category==="compatibility").length,
  studiedTints:PHG_MASK_SOURCE_RECONCILIATION_V241.filter(x=>x.category==="tint"&&x.originalStudyAvailable).length,
  officialGeometryCertified1to1:0,
  newlySelectableByThisAudit:0,
});

export function phgMaskSourceRequirementsV241(options:{
  kind?:MaskSourceRequirementKindV241;
  query?:string;
  productionOnly?:boolean;
}={}):MaskSourceRequirementV241[] {
  const term=(options.query??"").trim().toLocaleLowerCase("en");
  return PHG_MASK_SOURCE_RECONCILIATION_V241.filter(item=>
    (!options.kind||item.category===options.kind) &&
    (!options.productionOnly||!item.nativeMaskId) &&
    (!term||[item.label,item.sourceId,item.category,item.sourceEvidence]
      .some(value=>value.toLocaleLowerCase("en").includes(term))));
}
