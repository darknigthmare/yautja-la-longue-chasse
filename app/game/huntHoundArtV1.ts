import { renderAnimalAppearance, type AnimalSprite } from "./animalAppearanceCanvas";
import { huntHoundIdentityV1 } from "./huntHoundCatalogueV1";
import { drawHuntSupportSpriteV1, huntSupportSpriteV1, type HuntSupportAssetBankV1, type HuntSupportSpriteV1 } from "./huntSupportArtV1";
import type { AnimalAppearance } from "./systems/animalAppearance";

export type HuntHoundPoseV1 = "idle" | "moving" | "bite" | "dead";
export interface HuntHoundDrawStateV1 {
  x: number;
  /** Foot position, in world coordinates. */
  y: number;
  facing: -1 | 1;
  phase: HuntHoundPoseV1;
  clockSeconds: number;
  appearance?: AnimalAppearance;
}
export const HUNT_HOUND_DRAW_HEIGHT_V1 = 54;
const available = (bank: HuntSupportAssetBankV1, id: string) => {
  const asset = huntSupportSpriteV1(id), image = bank[id];
  return !!asset && !!image?.naturalWidth && image.naturalWidth === asset.width && image.naturalHeight === asset.height;
};
const paintEntries = new Map<string, { asset: HuntSupportSpriteV1; entry: AnimalSprite }>();
function animalEntry(asset: HuntSupportSpriteV1): AnimalSprite {
  const cached = paintEntries.get(asset.id);
  if (cached?.asset === asset) return cached.entry;
  const b = asset.bounds;
  const entry: AnimalSprite = { imagePath: asset.src, facing: asset.nativeFacing === "left" ? "left" : "right",
    alphaBounds: [b.x, b.y, b.x + b.width, b.y + b.height] };
  paintEntries.set(asset.id, { asset, entry });
  return entry;
}

/** The two explicit film identities alone use these poses. Original companions
 * retain their existing art. Walking requires BOTH actual stride drawings. */
export function huntHoundSpriteIdV1(bank: HuntSupportAssetBankV1, catalogueId: string | null | undefined,
  state: Pick<HuntHoundDrawStateV1, "phase" | "clockSeconds">): string | null {
  const identity = huntHoundIdentityV1(catalogueId);
  if (!identity) return null;
  const prefix = identity.assetPrefix, idle = `${prefix}-idle-right`, strideA = `${prefix}-stride-a-right`, strideB = `${prefix}-stride-b-right`;
  let selected = idle;
  if (state.phase === "bite") selected = `${prefix}-bite-right`;
  else if (state.phase === "moving" && available(bank, strideA) && available(bank, strideB)) {
    selected = Math.floor(Math.max(0, Number.isFinite(state.clockSeconds) ? state.clockSeconds : 0) * 8) % 2 === 0 ? strideA : strideB;
  }
  return available(bank, selected) ? selected : available(bank, idle) ? idle : null;
}

/** True bitmap renderer. The delivered right view is mirrored for left travel;
 * that is a display transform, never counted as a separately authored drawing.
 * The legacy corpse tilt is retained until a dedicated death pose is produced.
 * No generated geometry substitutes for missing body art.
 */
export function drawHuntHoundV1(context: CanvasRenderingContext2D, bank: HuntSupportAssetBankV1,
  catalogueId: string | null | undefined, state: HuntHoundDrawStateV1): boolean {
  if (![state.x, state.y].every(Number.isFinite)) return false;
  const id = huntHoundSpriteIdV1(bank, catalogueId, state);
  if (!id) return false;
  const asset = huntSupportSpriteV1(id)!, image = bank[id]!;
  const rotation = state.phase === "dead" ? state.facing * Math.PI / 2.4 : 0;
  const opacity = state.phase === "dead" ? 0.7 : 1;
  // Keep the existing coat/marking/harness customization on every new pose.
  const painted = state.appearance && typeof document !== "undefined"
    ? renderAnimalAppearance(image, state.appearance, animalEntry(asset)) : null;
  if (painted) {
    const width = HUNT_HOUND_DRAW_HEIGHT_V1 * asset.bounds.width / asset.bounds.height;
    context.save(); context.translate(state.x, state.y); context.rotate(rotation);
    context.scale(state.facing * (asset.nativeFacing === "left" ? -1 : 1), 1); context.globalAlpha *= opacity;
    context.drawImage(painted, -width / 2, -HUNT_HOUND_DRAW_HEIGHT_V1, width, HUNT_HOUND_DRAW_HEIGHT_V1);
    context.restore(); return true;
  }
  return drawHuntSupportSpriteV1(context, bank, id, state.x, state.y,
    { height: HUNT_HOUND_DRAW_HEIGHT_V1, anchor: "feet", facing: state.facing, rotation, opacity });
}
