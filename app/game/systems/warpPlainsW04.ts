export const W04_PLAINS_BRANCH = "W-04";
export const W04_PLAINS_LIMIT = 16;
export const W04_PLAINS_STAGES = ["observed", "tracked", "returned"] as const;
export type WarpPlainsStage = typeof W04_PLAINS_STAGES[number];
export type WarpPlainsAction = { kind: WarpPlainsStage; at: number; crouched: boolean };
export interface WarpPlainsRecord {
  tripId: string;
  stage: WarpPlainsStage;
}

export const W04_PLAINS_STOPS = {
  observed: { position: 4, landmark: "Éperon de grès", instruction: "Rejoins l’éperon pour lire le vent dans les herbes.", action: "Lire le vent", message: "Le vent descend du bosquet. Approche la coulée dans les hautes herbes.", cover: false },
  tracked: { position: 12, landmark: "Coulée dans les herbes", instruction: "Accroupis-toi dans les hautes herbes pour relever les empreintes.", action: "Relever les empreintes", message: "Les empreintes mènent à la lisière. Ramène le relevé à l’ancre Warp.", cover: true },
  returned: { position: 0, landmark: "Ancre Warp", instruction: "Rapporte le relevé à la fenêtre de retour.", action: "Franchir la fenêtre avec le relevé", message: "Empreintes et direction du vent archivées à bord.", cover: false },
} as const;

export function warpPlainsNextStage(stage: WarpPlainsStage | undefined): WarpPlainsStage | undefined {
  return W04_PLAINS_STAGES[stage ? W04_PLAINS_STAGES.indexOf(stage) + 1 : 0];
}

export function warpPlainsEvent(tripId: string, stage: WarpPlainsStage) {
  return "trip:" + tripId + ":w04-plains:" + stage;
}

export function normalizeWarpPlainsRecord(value: unknown): WarpPlainsRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2) return null;
  const { tripId, stage } = value as Record<string, unknown>;
  if (typeof tripId !== "string" || !/^warp-trip-[1-9]\d*$/.test(tripId) ||
      (stage !== "observed" && stage !== "tracked" && stage !== "returned")) return null;
  return { tripId, stage };
}
