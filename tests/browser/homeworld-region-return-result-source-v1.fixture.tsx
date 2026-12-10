import React from "react";
import type { MissionResult } from "../../app/game/types";

/**
 * Explicit substitute for HuntCanvas in the report-only recipe. The real
 * region component consumes just outcome/honorEvents for its result mapper.
 */
export default function DeclaredRegionalResultSource({ onAbort }: { onAbort(result: MissionResult): void }) {
  return <button type="button" data-qa-declared-region-result
    onClick={() => onAbort({ outcome: "abandoned", honorEvents: [] } as unknown as MissionResult)}>
    Fixture : transmettre un retrait déclaré
  </button>;
}
