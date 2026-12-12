/** One row per existing bible slot. A source study is not an equipped sprite. */
import { HUNTER_OFFICIAL_SLOTS_V181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181, type HunterOfficialVariantV181 } from "./hunterOfficialVariantsV181";
import { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } from "./hunterOfficialPartArtV215";
import { hunterOfficialModularPartV250 } from "./hunterOfficialModularPartsV250";
import { hunterOfficialArsenalLinksV251 } from "./hunterOfficialArsenalLinksV251";
import { feralBackpackReferenceV253 } from "./hunterFeralBackpackV253";
import { hunterOfficialEquipmentV258 } from "./hunterOfficialEquipmentV258";
import { feralMedicompReferenceV258 } from "./feralMedicompV258";
import type { HunterOfficialSlotV181 } from "./types";

export interface HunterCustomizationCoverageV249 {
  readonly slot: HunterOfficialSlotV181;
  readonly referenceCount: number;
  readonly runtimeModuleCount: number;
  /** Source references with exact live modular links; a multi-part kit counts once. */
  readonly modularReferenceCount: number;
  /** Exact source-to-model links with main art in the produced arsenal. */
  readonly arsenalReferenceCount: number;
  /** Source accessories with a measured body attachment or an existing care action, without a weapon binding. */
  readonly accessoryReferenceCount: number;
  readonly tintStudyCount: number;
  readonly materialStudyCount: number;
  readonly referenceOnlyCount: number;
  readonly producedStudyCount: number;
  readonly missingArtCount: number;
}

/** Deduplicate stable source IDs; never infer readiness from names or a shared slot. */
export function hunterCustomizationCoverageV249(
  catalogue: readonly HunterOfficialVariantV181[] = HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181,
  studyReferenceIds: readonly string[] = HUNTER_OFFICIAL_PART_ART_STUDIES_V215.map(study => study.referenceId),
): readonly HunterCustomizationCoverageV249[] {
  const entries = [...new Map(catalogue.map(entry => [entry.id, entry])).values()];
  const studies = new Set(studyReferenceIds);
  const modular = new Set(entries.filter(entry => hunterOfficialModularPartV250(entry.id)).map(entry => entry.id));
  const arsenal = new Set(entries.filter(entry => !modular.has(entry.id) && hunterOfficialArsenalLinksV251(entry.id).length).map(entry => entry.id));
  const accessories = new Set(entries.filter(entry => !modular.has(entry.id) && !arsenal.has(entry.id)
    && (feralBackpackReferenceV253(entry.id) || hunterOfficialEquipmentV258(entry.id)
      || feralMedicompReferenceV258(entry.id))).map(entry => entry.id));
  const unlinked = (id: string) => !modular.has(id) && !arsenal.has(id) && !accessories.has(id);
  return HUNTER_OFFICIAL_SLOTS_V181.map(slot => {
    const parts = entries.filter(entry => entry.slot === slot);
    return {
      slot,
      referenceCount: parts.length,
      runtimeModuleCount: parts.filter(entry => unlinked(entry.id) && entry.integration === "reuse-module").length,
      modularReferenceCount: parts.filter(entry => modular.has(entry.id)).length,
      arsenalReferenceCount: parts.filter(entry => arsenal.has(entry.id)).length,
      accessoryReferenceCount: parts.filter(entry => accessories.has(entry.id)).length,
      tintStudyCount: parts.filter(entry => unlinked(entry.id) && entry.integration === "teinte-interpretee").length,
      materialStudyCount: parts.filter(entry => unlinked(entry.id) && entry.integration === "etude-materiau-local").length,
      referenceOnlyCount: parts.filter(entry => unlinked(entry.id) && entry.integration === "reference-a-illustrer").length,
      producedStudyCount: parts.filter(entry => unlinked(entry.id) && studies.has(entry.id)).length,
      missingArtCount: parts.filter(entry => entry.integration === "reference-a-illustrer"
        && unlinked(entry.id) && !studies.has(entry.id)).length,
    };
  });
}

/** Live totals retain the distinction between usable art and an unlinked study.
 * Source IDs are deduplicated before adding categories, so a kit or several
 * poses of one official reference can never inflate the reference count. */
export function hunterCustomizationCoverageTotalsV258(
  catalogue: readonly HunterOfficialVariantV181[] = HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181,
): Omit<HunterCustomizationCoverageV249, "slot"> {
  return hunterCustomizationCoverageV249(catalogue).reduce((total, row) => ({
    referenceCount: total.referenceCount + row.referenceCount,
    runtimeModuleCount: total.runtimeModuleCount + row.runtimeModuleCount,
    modularReferenceCount: total.modularReferenceCount + row.modularReferenceCount,
    arsenalReferenceCount: total.arsenalReferenceCount + row.arsenalReferenceCount,
    accessoryReferenceCount: total.accessoryReferenceCount + row.accessoryReferenceCount,
    tintStudyCount: total.tintStudyCount + row.tintStudyCount,
    materialStudyCount: total.materialStudyCount + row.materialStudyCount,
    referenceOnlyCount: total.referenceOnlyCount + row.referenceOnlyCount,
    producedStudyCount: total.producedStudyCount + row.producedStudyCount,
    missingArtCount: total.missingArtCount + row.missingArtCount,
  }), { referenceCount: 0, runtimeModuleCount: 0, modularReferenceCount: 0, arsenalReferenceCount: 0,
    accessoryReferenceCount: 0, tintStudyCount: 0, materialStudyCount: 0, referenceOnlyCount: 0,
    producedStudyCount: 0, missingArtCount: 0 });
}
