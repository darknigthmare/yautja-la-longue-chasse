/**
 * SYS-01 / physical retreat.
 * Only actual boarding into the extraction craft may settle recovered field
 * cargo on an interrupted hunt. Abandon and death never count as extraction.
 * This module contains no save writes and can be exercised deterministically.
 */
export interface HuntRetreatGateV1 {
  phase: string;
  health: number;
  isHarvesting: boolean;
  hasFieldOperation: boolean;
  carriesApexTrophy: boolean;
  dropShipPhase: string | null;
}

export function huntRetreatRefusalV1(input: HuntRetreatGateV1): string | null {
  if (!["tracking", "target", "trophy"].includes(input.phase) || input.carriesApexTrophy || input.dropShipPhase !== null) {
    return "Le repli n'est plus disponible pendant cette phase.";
  }
  if (!Number.isFinite(input.health) || input.health <= 0) {
    return "Le chasseur ne peut pas appeler le transport dans cet état.";
  }
  if (input.isHarvesting || input.hasFieldOperation) {
    return "Termine ou annule le prélèvement, puis demande le repli.";
  }
  return null;
}

export interface HuntPhysicalRetreatV1 {
  requested: boolean;
  dropShipPhase: string | null;
  health: number;
  carriesApexTrophy: boolean;
}

/** Never infer a loaded ship from an on-screen beacon or a menu command. */
export function physicalHuntRetreatCompletedV1(input: HuntPhysicalRetreatV1): boolean {
  return input.requested === true && !input.carriesApexTrophy &&
    Number.isFinite(input.health) && input.health > 0 && input.dropShipPhase === "complete";
}

export interface HuntRetreatCheckpointV1 {
  requested: unknown;
  phase: unknown;
  carriesApexTrophy: boolean;
  hasApexClaim: boolean;
  dropShipPhase: string | null;
}

/** Missing flag remains compatible with pre-retreat archives. */
export function huntRetreatCheckpointValidV1(input: HuntRetreatCheckpointV1): boolean {
  if (input.requested !== undefined && typeof input.requested !== "boolean") return false;
  if (input.requested === true) {
    return input.phase === "extraction" && !input.carriesApexTrophy && !input.hasApexClaim &&
      ["approach", "hover", "boarding", "departure"].includes(input.dropShipPhase ?? "");
  }
  return input.phase !== "extraction" || input.carriesApexTrophy;
}

export interface HuntExtractedResultV1 {
  outcome: "success" | "failed" | "abandoned";
  physicalExtractionV1?: boolean;
}

/** Physical repli can deliver actual cargo, never mission success, rank or Apex. */
export function huntCargoWasExtractedV1(result: HuntExtractedResultV1): boolean {
  return result.outcome === "success" ||
    (result.outcome === "abandoned" && result.physicalExtractionV1 === true);
}
