/** Existing equipped-master pixels, with their original animation contracts.
 * A cut already includes its authoring fit. Convert the old source-space pose
 * by the inverse of that fit; never apply the fit to the cut a second time.
 */
import data from "./hunterNativeAccessoryData.json" with { type: "json" };
import { invertAffine, multiplyAffine, type AffineMatrix, type HunterRigBoneId, type RigPoint } from "./hunterRig.ts";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";
import type { HunterBodyMorphId } from "./types";

export type HunterNativeAccessoryKey =
  | "gauntlet-factory-base" | "gauntlet-factory-lid"
  | "gauntlet-native-base" | "gauntlet-native-lid"
  | "blade-housing" | "blades"
  | "caster-mount" | "caster-upperArm" | "caster-lowerArm" | "caster-yoke"
  | "caster-cannon" | "caster-barrel" | "caster-muzzle";

export interface HunterNativeAccessoryAsset {
  readonly key: HunterNativeAccessoryKey;
  readonly src: string;
  readonly placement: HunterLayerPlacement;
  readonly bone: HunterRigBoneId;
  readonly source: string;
  readonly sourceRegistration: AffineMatrix;
}

const catalogue = data as Record<HunterBodyMorphId, Record<HunterNativeAccessoryKey, HunterNativeAccessoryAsset>>;
const sourceByMorph = new Map<HunterBodyMorphId, Map<string, HunterNativeAccessoryAsset>>();
const cutsByPath = new Map<string, HunterNativeAccessoryAsset>();
const inverses = new WeakMap<HunterNativeAccessoryAsset, AffineMatrix>();
for (const [morph, entries] of Object.entries(catalogue)) {
  const sources = new Map<string, HunterNativeAccessoryAsset>();
  for (const asset of Object.values(entries)) {
    sources.set(asset.source, asset); cutsByPath.set(asset.src, asset);
    inverses.set(asset, invertAffine(asset.sourceRegistration));
  }
  sourceByMorph.set(morph as HunterBodyMorphId, sources);
}

function exactPath(source: string): string | null {
  if (typeof source !== "string") return null;
  if (source.startsWith("/") && !/[?#]/.test(source)) return source;
  if (!/^https?:\/\//.test(source)) return null;
  try { const url = new URL(source); return url.search || url.hash ? null : url.pathname; }
  catch { return null; }
}

export function hunterNativeAccessoryAsset(morph: HunterBodyMorphId, key: HunterNativeAccessoryKey): HunterNativeAccessoryAsset {
  return catalogue[morph][key];
}

/** Custom SVGs and the other 53 gauntlet identities deliberately return null. */
export function hunterNativeAccessoryForSource(morph: HunterBodyMorphId, source: string): HunterNativeAccessoryAsset | null {
  const path = exactPath(source);
  return path ? sourceByMorph.get(morph)?.get(path) ?? null : null;
}

/** Detect the image actually loaded, so a failed cut may safely use its source. */
export function hunterNativeAccessoryForCutSource(source: string): HunterNativeAccessoryAsset | null {
  const path = exactPath(source);
  return path ? cutsByPath.get(path) ?? null : null;
}

/** sourceMatrix may include the bone, lid rotation, blade slide or retargeting. */
export function hunterNativeAccessoryTransform(asset: HunterNativeAccessoryAsset, sourceMatrix: AffineMatrix): AffineMatrix {
  return multiplyAffine(sourceMatrix, inverses.get(asset) ?? invertAffine(asset.sourceRegistration));
}

export interface HunterNativeAccessorySourceOptions {
  registration?: AffineMatrix;
  translateX?: number;
  translateY?: number;
  pivot?: RigPoint;
  rotation?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
}

/** Same order as the Canvas renderer: registration, translation, pivot rotation/scale. */
export function hunterNativeAccessorySourceTransform(options: HunterNativeAccessorySourceOptions): AffineMatrix {
  let matrix = options.registration ?? { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  matrix = multiplyAffine(matrix, { a: 1, b: 0, c: 0, d: 1, e: options.translateX ?? 0, f: options.translateY ?? 0 });
  const scaleX = options.scaleX ?? options.scale ?? 1, scaleY = options.scaleY ?? options.scale ?? 1;
  if (options.pivot && (options.rotation || scaleX !== 1 || scaleY !== 1)) {
    const angle = options.rotation ?? 0, cos = Math.cos(angle), sin = Math.sin(angle);
    const a = cos * scaleX, b = sin * scaleX, c = -sin * scaleY, d = cos * scaleY;
    const { x, y } = options.pivot;
    matrix = multiplyAffine(matrix, { a, b, c, d, e: x - a * x - c * y, f: y - b * x - d * y });
  }
  return matrix;
}

/** Cosmetic loading only: preserve the selected source if its optional cut fails. */
export async function loadHunterNativeAccessory<T>(
  morph: HunterBodyMorphId, source: string, load: (path: string) => Promise<T | null>,
): Promise<T | null> {
  const asset = hunterNativeAccessoryForSource(morph, source);
  if (asset) {
    try { const cut = await load(asset.src); if (cut !== null) return cut; }
    catch { /* The original selected source remains authoritative. */ }
  }
  try { return await load(source); } catch { return null; }
}
