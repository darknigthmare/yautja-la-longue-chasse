/** W-03 first reconnaissance. Positions are walkable nodes shared by the scene and its receipts. */
export const W03_HARBOR_BRANCH = "W-03";
export const W03_HARBOR_ART = "/game/warp-universe/20261109-p1/194_caraibes_chaloupe.png";
export const W03_HARBOR_LIMIT = 16;
export const W03_HARBOR_OBSERVATION = 4;
export const W03_HARBOR_STAGES = ["observed", "copied", "returned"] as const;

export type WarpHarborStage = typeof W03_HARBOR_STAGES[number];
export type WarpHarborAction = { kind: WarpHarborStage; at: number };
export interface WarpHarborRecord {
  tripId: string;
  alerted: boolean;
  stage: WarpHarborStage;
}

export function warpHarborNextStage(stage: WarpHarborStage | undefined) {
  return stage === "returned" ? null : W03_HARBOR_STAGES[stage ? W03_HARBOR_STAGES.indexOf(stage) + 1 : 0];
}

export function warpHarborPosition(kind: WarpHarborStage, alerted: boolean): number {
  if (kind === "observed") return W03_HARBOR_OBSERVATION;
  if (kind === "copied") return alerted ? 9 : 13;
  return 0;
}

export function warpHarborEvent(tripId: string, stage: WarpHarborStage, alerted: boolean) {
  return `trip:${tripId}:w03-harbor:${alerted ? "watched" : "clear"}:${stage}`;
}

export function normalizeWarpHarborRecord(value: unknown): WarpHarborRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { tripId, alerted, stage } = value as Record<string, unknown>;
  if (Object.keys(value).length !== 3 || typeof tripId !== "string" || !/^warp-trip-[1-9]\d*$/.test(tripId) ||
    typeof alerted !== "boolean" || (stage !== "observed" && stage !== "copied" && stage !== "returned")) return null;
  return { tripId, alerted, stage };
}
