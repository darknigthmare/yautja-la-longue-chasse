import { renderAnimalAppearance, type AnimalSprite } from "./animalAppearanceCanvas";
import { huntHoundIdentityV1 } from "./huntHoundCatalogueV1";
import { huntHoundStrideFrameV4, type HuntHoundPoseV4 } from "./huntHoundMotionV4";
import { huntSupportSpriteV1, type HuntSupportAssetBankV1, type HuntSupportSpriteV1 } from "./huntSupportArtV1";
import type { AnimalAppearance } from "./systems/animalAppearance";

export type HuntHoundPoseV1 = HuntHoundPoseV4;
export interface HuntHoundDrawStateV1 {
  x: number;
  /** Foot position, in world coordinates. */
  y: number;
  facing: -1 | 1;
  phase: HuntHoundPoseV1;
  /** Kept for older callers; an absolute clock never drives a stride. */
  clockSeconds?: number;
  /** Distance travelled by the actual body, after collisions and the leash. */
  gaitDistance?: number;
  appearance?: AnimalAppearance;
}
export const HUNT_HOUND_DRAW_HEIGHT_V1 = 54;
const available = (bank: HuntSupportAssetBankV1, id: string) => {
  const asset = huntSupportSpriteV1(id), image = bank[id];
  return !!asset && validBounds(asset) && !!image?.naturalWidth && image.naturalWidth === asset.width && image.naturalHeight === asset.height;
};
function validBounds(asset: HuntSupportSpriteV1): boolean {
  const b = asset.bounds;
  return [asset.width, asset.height, b.x, b.y, b.width, b.height].every(Number.isFinite) &&
    asset.width > 0 && asset.height > 0 && b.x >= 0 && b.y >= 0 && b.width > 0 && b.height > 0 &&
    b.x + b.width <= asset.width && b.y + b.height <= asset.height;
}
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
  state: Pick<HuntHoundDrawStateV1, "phase" | "clockSeconds" | "gaitDistance">): string | null {
  return selectSprite(catalogueId, state, id => available(bank, id));
}

function selectSprite(catalogueId: string | null | undefined,
  state: Pick<HuntHoundDrawStateV1, "phase" | "gaitDistance">, has: (id: string) => boolean): string | null {
  const identity = huntHoundIdentityV1(catalogueId);
  if (!identity) return null;
  const prefix = identity.assetPrefix, idle = `${prefix}-idle-right`, strideA = `${prefix}-stride-a-right`, strideB = `${prefix}-stride-b-right`;
  let selected = idle;
  if (state.phase === "bite") selected = `${prefix}-bite-right`;
  else if (state.phase === "tracking") selected = `${prefix}-sniff-right`;
  else if (state.phase === "alert") selected = `${prefix}-alert-right`;
  else if (state.phase === "dead" || state.phase === "incapacitated") selected = `${prefix}-down-right`;
  else if (state.phase === "moving" && has(strideA) && has(strideB)) {
    const frame = huntHoundStrideFrameV4(state.gaitDistance);
    if (frame !== null) selected = frame === 0 ? strideA : strideB;
  }
  return has(selected) ? selected : has(idle) ? idle : null;
}

export interface HuntHoundGeometryV4 {
  scale: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  collar: { x: number; y: number };
  measured: boolean;
}

/** Source geometry is kept within one identity. Existing sheets share their
 * idle's scale, corrected only for bitmap resolution. New differently framed
 * sheets can supply measured anatomy and sockets through houndFrameV4. */
export function huntHoundGeometryV4(catalogueId: string | null | undefined, spriteId: string): HuntHoundGeometryV4 | null {
  const identity = huntHoundIdentityV1(catalogueId);
  if (!identity || !spriteId.startsWith(`${identity.assetPrefix}-`)) return null;
  const asset = huntSupportSpriteV1(spriteId), idle = huntSupportSpriteV1(`${identity.assetPrefix}-idle-right`);
  if (!asset || !validBounds(asset) || !idle || !validBounds(idle)) return null;
  const b = asset.bounds, frame = asset.houndFrameV4;
  const measured = !!frame && [frame.referenceHeight, frame.groundPivot?.x, frame.groundPivot?.y, frame.collar?.x, frame.collar?.y].every(Number.isFinite) &&
    frame.referenceHeight > 0 && frame.groundPivot.x >= 0 && frame.groundPivot.x <= asset.width &&
    frame.groundPivot.y >= 0 && frame.groundPivot.y <= asset.height &&
    frame.collar.x >= 0 && frame.collar.x <= asset.width && frame.collar.y >= 0 && frame.collar.y <= asset.height;
  const scale = HUNT_HOUND_DRAW_HEIGHT_V1 / (measured ? frame!.referenceHeight : idle.bounds.height * asset.width / idle.width);
  const pivot = measured ? frame!.groundPivot : { x: b.x + b.width / 2, y: b.y + b.height };
  // Historical standing sockets remain the fallback until a pose is measured.
  const fallbackCollar = catalogueId === "tracker-hound-2010" ? { x: 26, y: -30 } : { x: 27, y: -31 };
  return { scale, width: b.width * scale, height: b.height * scale,
    offsetX: (pivot.x - b.x) * scale, offsetY: (pivot.y - b.y) * scale,
    collar: measured ? { x: (frame!.collar.x - pivot.x) * scale, y: (frame!.collar.y - pivot.y) * scale } : fallbackCollar,
    measured,
  };
}

function bodyRotation(state: Pick<HuntHoundDrawStateV1, "phase" | "facing">, id: string): number {
  return (state.phase === "dead" || state.phase === "incapacitated") && !id.endsWith("-down-right") ? state.facing * Math.PI / 2.4 : 0;
}

/** The chain endpoint and the visible collar use the selected body's transform. */
export function huntHoundCollarOffsetV4(bank: HuntSupportAssetBankV1, catalogueId: string | null | undefined,
  state: Pick<HuntHoundDrawStateV1, "phase" | "facing" | "clockSeconds" | "gaitDistance">): { x: number; y: number } | null {
  const id = huntHoundSpriteIdV1(bank, catalogueId, state);
  return id ? collarOffset(catalogueId, id, state) : null;
}

/** Simulation and the chain renderer share metadata, not asynchronous loading.
 * Preload readiness can change the visible fallback, never the leash geometry. */
export function huntHoundCollarMetadataOffsetV4(catalogueId: string | null | undefined,
  state: Pick<HuntHoundDrawStateV1, "phase" | "facing" | "gaitDistance">): { x: number; y: number } | null {
  const id = selectSprite(catalogueId, state, candidate => {
    const asset = huntSupportSpriteV1(candidate);
    return !!asset && validBounds(asset);
  });
  return id ? collarOffset(catalogueId, id, state) : null;
}

/** Rotate the collar band around its D-ring, without moving the physical
 * endpoint. A low neck needs a flatter band to keep it above the floor. */
export function huntHoundCollarRotationV4(catalogueId: string | null | undefined,
  state: Pick<HuntHoundDrawStateV1, "phase" | "facing" | "gaitDistance">): number | null {
  const id = selectSprite(catalogueId, state, candidate => {
    const asset = huntSupportSpriteV1(candidate);
    return !!asset && validBounds(asset);
  });
  if (!id) return null;
  const angle = huntSupportSpriteV1(id)?.houndFrameV4?.collarRotation;
  return (typeof angle === "number" && Number.isFinite(angle) ? angle : -0.95) * state.facing + bodyRotation(state, id);
}

function collarOffset(catalogueId: string | null | undefined, id: string,
  state: Pick<HuntHoundDrawStateV1, "phase" | "facing">): { x: number; y: number } | null {
  const geometry = huntHoundGeometryV4(catalogueId, id), asset = huntSupportSpriteV1(id);
  if (!geometry || !asset) return null;
  const x = geometry.collar.x * state.facing * (asset.nativeFacing === "left" ? -1 : 1), y = geometry.collar.y;
  const angle = bodyRotation(state, id);
  return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
}

/** True bitmap renderer. The delivered right view is mirrored for left travel;
 * that is a display transform, never counted as a separately authored drawing.
 * A delivered down pose remains static. The legacy corpse tilt is retained
 * only while that same identity's dedicated down pose is missing.
 * No generated geometry substitutes for missing body art.
 */
export function drawHuntHoundV1(context: CanvasRenderingContext2D, bank: HuntSupportAssetBankV1,
  catalogueId: string | null | undefined, state: HuntHoundDrawStateV1): boolean {
  if (![state.x, state.y].every(Number.isFinite)) return false;
  const id = huntHoundSpriteIdV1(bank, catalogueId, state);
  if (!id) return false;
  const asset = huntSupportSpriteV1(id)!, image = bank[id]!;
  const geometry = huntHoundGeometryV4(catalogueId, id);
  if (!geometry) return false;
  const rotation = bodyRotation(state, id);
  const opacity = state.phase === "dead" ? 0.7 : state.phase === "incapacitated" ? 0.85 : 1;
  // Keep the existing coat/marking/harness customization on every new pose.
  const painted = state.appearance && typeof document !== "undefined"
    ? renderAnimalAppearance(image, state.appearance, animalEntry(asset)) : null;
  context.save(); context.translate(state.x, state.y); context.rotate(rotation);
  context.scale(state.facing * (asset.nativeFacing === "left" ? -1 : 1), 1); context.globalAlpha *= opacity;
  const { offsetX, offsetY, width, height } = geometry;
  if (painted) context.drawImage(painted, -offsetX, -offsetY, width, height);
  else {
    const b = asset.bounds;
    context.drawImage(image, b.x, b.y, b.width, b.height, -offsetX, -offsetY, width, height);
  }
  context.restore(); return true;
}
