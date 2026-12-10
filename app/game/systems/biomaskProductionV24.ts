import type { BiomaskId } from "../types";
import { MASK_OPTIONS } from "../hunterLookOptions";
import { referenceBiomaskV62, preservedBiomaskV62 } from "../biomaskCatalogueV62";
import { conceptBiomaskV133 } from "../conceptBiomasksV133";
import { findBiomaskEdition } from "../biomaskEditions.ts";
import { hunterMaskRigPath, hunterMaskThumbnailPath } from "../hunterVisuals";
import { HUNTER_PRESETS } from "../hunterLore";

/**
 * Current ACTUAL selectable mask IDs only: not all masks in the art bible,
 * not a certification of their source art, and no new free player unlocks.
 */
export type BiomaskProvenanceV24 =
  "reference-guided" | "preserved-original" | "concept-original" | "clan-original" | "source-edition";
export type BiomaskEvidenceV24 =
  "registered-path-unverified" | "inherited-shape-not-unique";
export interface BiomaskProductionRecordV24 {
  id: BiomaskId;
  label: string;
  sourceWork: string;
  sourceUrl: string | null;
  /** Registry provenance only; an available edition is not certified source art. */
  sourceEdition: { id: string; edition: string; label: string } | null;
  provenance: BiomaskProvenanceV24;
  evidence: BiomaskEvidenceV24;
  thumbnailPath: string;
  rigPath: string;
  originalSharedShapeId: string | null;
  /** Existing character presets using this mask ID, not rights to share art. */
  usedByPresetIds: readonly string[];
  /** A shared preset assignment requires source review before a unique 1:1 claim. */
  multiplePresetUsers: boolean;
  /** A PNG/webp being registered does not mean a real checked file exists. */
  actualFileVerified: false;
  sourceFidelityCertified: false;
  distinctShapeCertified: false;
  /** No clan item or actor is granted by this production entry. */
  ownershipGranted: false;
  requiredViews: readonly string[];
  requiredMotions: readonly string[];
  productionTasks: readonly string[];
}

const VIEWS = ["left-profile", "right-profile", "front", "back", "three-quarter"] as const;
const MOTIONS = [
  "mask-equip", "mask-remove", "scan-activate", "visor-switch",
  "recoil", "hit-response", "damage-layer", "cloak-transition",
] as const;
const TASKS = [
  "Revue source et silhouette précise par identité",
  "Coque, visière, lentilles, attaches et masque dorsal en parties séparées",
  "Calibrage perspective, pivots, attaches et profondeur sur les six gabarits",
  "Images gauche/droite/face/dos et transition masqué/démasqué",
  "Animations de pose/retrait, scanner, visée et dégâts sans clipping",
  "Fichiers réels, alpha, hashes, consumers runtime et revue 1:1",
] as const;

export const CURRENT_BIOMASK_PRODUCTION_V24: readonly BiomaskProductionRecordV24[] =
  MASK_OPTIONS.filter(option => option.id !== null).map(option => {
    const id = option.id as BiomaskId;
    const source = referenceBiomaskV62(id);
    const preserved = preservedBiomaskV62(id);
    const concept = conceptBiomaskV133(id);
    const edition = findBiomaskEdition(id);
    const provenance: BiomaskProvenanceV24 = source ? "reference-guided"
      : preserved ? "preserved-original" : concept ? "concept-original"
        : edition ? "source-edition" : "clan-original";
    return {
      id,label:option.label,
      provenance,
      sourceWork:edition?.work ?? source?.work ?? (preserved ? "La Longue Chasse / " + preserved.detail
        : concept ? "La Longue Chasse / concept V133" : "La Longue Chasse / Elder original"),
      sourceUrl:edition?.source ?? null,
      sourceEdition:edition ? { id:edition.id, edition:edition.edition, label:edition.editionLabel } : null,
      evidence:preserved ? "inherited-shape-not-unique" : "registered-path-unverified",
      thumbnailPath:hunterMaskThumbnailPath(id),rigPath:hunterMaskRigPath(id),
      originalSharedShapeId:preserved?.legacyMaskId ?? null,
      usedByPresetIds:HUNTER_PRESETS.filter(p=>p.biomaskId===id).map(p=>p.id),
      multiplePresetUsers:HUNTER_PRESETS.filter(p=>p.biomaskId===id).length>1,
      actualFileVerified:false,sourceFidelityCertified:false,
      distinctShapeCertified:false,ownershipGranted:false,
      requiredViews:VIEWS,requiredMotions:MOTIONS,productionTasks:TASKS,
    };
  });

export const BIOMASK_PRODUCTION_COUNTS_V24 = Object.freeze({
  registered:CURRENT_BIOMASK_PRODUCTION_V24.length,
  referenceGuided:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.provenance==="reference-guided").length,
  preservedOriginal:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.provenance==="preserved-original").length,
  conceptOriginal:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.provenance==="concept-original").length,
  clanOriginal:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.provenance==="clan-original").length,
  sourceEditions:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.provenance==="source-edition").length,
  sourceFidelityCertified:0,
  actualFileVerifiedInStaticCatalogue:0,
  distinctShapesCertified:0,
  hunterPresets:HUNTER_PRESETS.length,
  presetsWithMask:HUNTER_PRESETS.filter(p=>p.biomaskId!==null).length,
  masksUsedByMultiplePresets:CURRENT_BIOMASK_PRODUCTION_V24.filter(x=>x.multiplePresetUsers).length,
});

export function biomaskProductionByIdV24(id: unknown): BiomaskProductionRecordV24 | null {
  return CURRENT_BIOMASK_PRODUCTION_V24.find(item => item.id === id) ?? null;
}

export function biomaskProductionQueryV24(options:{
  name?:string;provenance?:BiomaskProvenanceV24;sharedOnly?:boolean;
}={}):BiomaskProductionRecordV24[] {
  const name=(options.name??"").trim().toLocaleLowerCase("fr");
  return CURRENT_BIOMASK_PRODUCTION_V24.filter(entry =>
    (!name || (entry.id+" "+entry.label+" "+entry.sourceWork).toLocaleLowerCase("fr").includes(name)) &&
    (!options.provenance || entry.provenance===options.provenance) &&
    (!options.sharedOnly || entry.originalSharedShapeId!==null));
}
