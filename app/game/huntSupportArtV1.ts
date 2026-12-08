import manifest from "./data/huntSupportArtV1.json";

export interface HuntSupportSpriteV1 {
  id: string; src: string; width: number; height: number;
  bounds: { x: number; y: number; width: number; height: number };
  pivot: { x: number; y: number };
  nativeFacing: "right" | "left" | "neutral";
  artStatus: "generated-unvalidated" | "existing-unvalidated";
  sourceUrls: string[]; sha256: string;
  /** Optional per-pose hound measurements, in original bitmap pixels. The
   * common reference height keeps a crouch from growing to standing height. */
  houndFrameV4?: {
    referenceHeight: number;
    groundPivot: { x: number; y: number };
    collar: { x: number; y: number };
    /** Native-right collar-band angle; the D-ring socket stays unchanged. */
    collarRotation?: number;
  };
}
export type HuntSupportAssetBankV1 = Partial<Record<string, HTMLImageElement | null>>;
export const HUNT_SUPPORT_ART_V1 = Object.freeze(manifest.assets as HuntSupportSpriteV1[]);
export const huntSupportSpriteV1 = (id: string): HuntSupportSpriteV1 | undefined =>
  HUNT_SUPPORT_ART_V1.find(asset => asset.id === id);

/** No generated substitutes: a missing image is reported by the caller's loader. */
export function drawHuntSupportSpriteV1(context: CanvasRenderingContext2D, bank: HuntSupportAssetBankV1,
  id: string, x: number, y: number, options: { width?: number; height?: number; facing?: -1 | 1;
    rotation?: number; opacity?: number; anchor?: "center" | "feet" | "authored" } = {}): boolean {
  const asset = huntSupportSpriteV1(id), image = bank[id];
  if (!asset || !image?.naturalWidth || image.naturalWidth !== asset.width || image.naturalHeight !== asset.height) return false;
  const b = asset.bounds;
  const scale = options.height ? options.height / b.height : (options.width ?? 64) / b.width;
  const width = b.width * scale, height = b.height * scale;
  const anchor = options.anchor ?? "center";
  const ox = anchor === "authored" ? (asset.pivot.x - b.x) * scale : width / 2;
  const oy = anchor === "authored" ? (asset.pivot.y - b.y) * scale : anchor === "feet" ? height : height / 2;
  context.save(); context.translate(x, y); context.rotate(options.rotation ?? 0);
  if (options.facing && asset.nativeFacing !== "neutral") context.scale(options.facing * (asset.nativeFacing === "left" ? -1 : 1), 1);
  context.globalAlpha *= options.opacity ?? 1;
  context.drawImage(image, b.x, b.y, b.width, b.height, -ox, -oy, width, height);
  context.restore(); return true;
}
