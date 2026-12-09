import { invertAffine, relativeBoneMatrix, solveHunterRig, transformPoint, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { mountedGripHandSelections } from "./mountedGripHands";
import { userHunterVariantLayers } from "./userHunterVariants";
import type { HunterAppearance } from "./types";

const BIND = solveHunterRig({ pose: "idle", facing: 1 });
export interface LasershotPriorHandContactV254 {
  readonly kind: "measured-modular-grip" | "measured-native-grip" | "native-canonical-socket";
  readonly sourceId: string | null;
  readonly world: RigPoint;
  readonly local: RigPoint;
}

/** Read the original selected hand/glove's real registered grip. This adapter is
 * separate from the core helper to avoid an anatomy-selection import cycle.
 * Borrowed part matrices are retained, including their measured retarget fit.
 * Unsupported modular gloves return null rather than inventing a native grip. */
export function lasershotPriorHandContactV254(appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId">,
  frame: HunterRigFrame): LasershotPriorHandContactV254 | null {
  const selected = mountedGripHandSelections(appearance).find(hand => hand.bone === "handBack");
  if (selected) {
    const { asset } = selected, p = asset.placement;
    const sourcePoint = { x: p.x + asset.contactSource.x * p.width / asset.width,
      y: p.y + asset.contactSource.y * p.height / asset.height };
    const layer = asset.sourcePartId ? userHunterVariantLayers(appearance, frame).find(item => item.part.id === asset.sourcePartId) : null;
    if (asset.sourcePartId && !layer) return null;
    const world = transformPoint(layer?.matrix ?? relativeBoneMatrix(frame, BIND, "handBack"), sourcePoint);
    return { kind: asset.sourcePartId ? "measured-modular-grip" : "measured-native-grip", sourceId: asset.id, world,
      local: transformPoint(invertAffine(frame.bones.handBack), world) };
  }
  if (appearance.userVariant) return null;
  // The actual native canopy grip contract uses (6,13). It is only a fallback
  // for native bodies; a custom hand never inherits this point silently.
  const local = { x: 6, y: 13 };
  return { kind: "native-canonical-socket", sourceId: null, local, world: transformPoint(frame.bones.handBack, local) };
}
