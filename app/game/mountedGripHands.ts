import manifest from "./data/mountedHunterGripHands.json";
import { USER_HUNTER_PARTS, userHunterVariantParts } from "./userHunterVariants";
import type { RigPoint } from "./hunterRig";
import type { HunterAppearance, HunterBodyMorphId } from "./types";

export type MountedHandBone = "handBack" | "handFront";
export interface MountedGripHandAsset {
  readonly id: string;
  readonly ownerId: string;
  readonly slot: "hand-back" | "hand-front" | "glove-back" | "glove-front";
  readonly sourcePartId?: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly placement: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly wristSource: Readonly<RigPoint>;
  readonly contactSource: Readonly<RigPoint>;
  readonly contactOffset: Readonly<RigPoint>;
}
export interface MountedGripHandSelection {
  readonly asset: MountedGripHandAsset;
  readonly bone: MountedHandBone;
  readonly hidesAnatomy: boolean;
}
const NATIVE_OWNERS = new Set(["classic", "elder", "super", "feral", "huntress", "young"]);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const point = (value: unknown): value is RigPoint => record(value) && finite(value.x) && finite(value.y);

/** Invalid optional hand art falls back to the existing selected hand, never to another owner. */
export function compileMountedGripHands(raw: unknown): readonly MountedGripHandAsset[] {
  if (!record(raw) || raw.schemaVersion !== 1 || raw.artStatus !== "generated-unvalidated" || !Array.isArray(raw.hands)) return [];
  const assets: MountedGripHandAsset[] = [];
  for (const value of raw.hands) {
    if (!record(value) || typeof value.id !== "string" || !value.id || typeof value.ownerId !== "string"
      || !["hand-back", "hand-front", "glove-back", "glove-front"].includes(String(value.slot))
      || typeof value.src !== "string" || !/^\/(?:game|assets)\//.test(value.src)
      || !finite(value.width) || !Number.isInteger(value.width) || value.width < 1
      || !finite(value.height) || !Number.isInteger(value.height) || value.height < 1
      || !record(value.placement) || !point(value.placement) || !finite(value.placement.width) || value.placement.width <= 0
      || !finite(value.placement.height) || value.placement.height <= 0
      || !point(value.wristSource) || !point(value.contactSource) || !point(value.contactOffset)
      || value.contactSource.x < 0 || value.contactSource.x >= value.width || value.contactSource.y < 0 || value.contactSource.y >= value.height
      || value.wristSource.x < 0 || value.wristSource.x >= value.width || value.wristSource.y < 0 || value.wristSource.y >= value.height
      || !NATIVE_OWNERS.has(value.ownerId) && typeof value.sourcePartId !== "string"
      || assets.some(asset => asset.id === value.id)) continue;
    const scaleX = value.placement.width / value.width, scaleY = value.placement.height / value.height;
    if (Math.abs(scaleX - scaleY) > .00005
      || Math.abs(value.contactOffset.x - (value.contactSource.x - value.wristSource.x) * scaleX) > .001
      || Math.abs(value.contactOffset.y - (value.contactSource.y - value.wristSource.y) * scaleY) > .001) continue;
    if (value.sourcePartId !== undefined) {
      const source = USER_HUNTER_PARTS.find(part => part.id === value.sourcePartId);
      if (!source || source.variantId !== value.ownerId || source.slot !== value.slot) continue;
    } else if (!NATIVE_OWNERS.has(value.ownerId) || !String(value.slot).startsWith("hand-")) continue;
    assets.push(value as unknown as MountedGripHandAsset);
  }
  return assets;
}
export const MOUNTED_GRIP_HANDS = compileMountedGripHands(manifest);
export const mountedHunterUsesGrip = (seatAmount: number): boolean => Number.isFinite(seatAmount) && seatAmount >= .6;

export function nativeMountedGripHand(ownerId: HunterBodyMorphId, slot: string): MountedGripHandAsset | undefined {
  return MOUNTED_GRIP_HANDS.find(asset => asset.ownerId === ownerId && !asset.sourcePartId && asset.slot === slot);
}

/**
 * Choose the visible selected hand/glove. A borrowed glove without a matching grip
 * keeps its existing open sprite; a grip below it must not replace its identity.
 */
export function mountedGripHandSelections(appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId">): readonly MountedGripHandSelection[] {
  const parts = userHunterVariantParts(appearance);
  if (!parts.length) return (["back", "front"] as const).flatMap(side => {
    const asset = nativeMountedGripHand(appearance.bodyMorphId ?? "classic", `hand-${side}`);
    return asset ? [{ asset, bone: side === "back" ? "handBack" : "handFront", hidesAnatomy: false } as const] : [];
  });
  return (["handBack", "handFront"] as const).flatMap(bone => {
    const selected = parts.filter(part => part.bone === bone && /^(?:hand|glove)-(?:back|front)$/.test(part.slot))
      .sort((a, b) => b.z - a.z)[0];
    const asset = selected && MOUNTED_GRIP_HANDS.find(item => item.sourcePartId === selected.id);
    return asset ? [{ asset, bone, hidesAnatomy: selected.slot.startsWith("glove-") }] : [];
  });
}

export const mountedGripHandAssets = (appearance: Pick<HunterAppearance, "userVariant" | "bodyMorphId">): readonly MountedGripHandAsset[] =>
  mountedGripHandSelections(appearance).map(selection => selection.asset);
