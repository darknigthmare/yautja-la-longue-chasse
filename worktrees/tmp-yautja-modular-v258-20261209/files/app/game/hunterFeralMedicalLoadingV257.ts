import { FERAL_MEDICAL_V257, type FeralMedicalAssetV257 } from "./hunterFeralMedicalV257";
import { MOUNTED_GRIP_HANDS } from "./mountedGripHands";

const sources = new Set([FERAL_MEDICAL_V257.source.src, ...MOUNTED_GRIP_HANDS.filter(hand => hand.slot.endsWith("front") &&
  [...FERAL_MEDICAL_V257.nativeOwners, ...FERAL_MEDICAL_V257.modularOwners].includes(hand.ownerId)).map(hand => hand.src)]);
/** At most nine keys: the tool plus its eight retained hands. The chosen URL
 * survives replacement of an AssetBank, including a cached wrong-sized PNG. */
const retainedUrls = new Map<string, string>();
let sequence = 0;
export function feralMedicalLoadUrlV257(asset: FeralMedicalAssetV257, retry = false): string {
  if (!sources.has(asset.src)) return asset.src;
  if (retry) retainedUrls.set(asset.src, `${asset.src}?feral-medical-v258=${Date.now().toString(36)}-${(++sequence).toString(36)}`);
  return retainedUrls.get(asset.src) ?? asset.src;
}
export function feralMedicalUrlCacheSizeV257(): number { return retainedUrls.size; }
export async function loadFeralMedicalAssetV257(asset: FeralMedicalAssetV257,
  loader: (src: string) => Promise<HTMLImageElement | null>, retry = false): Promise<HTMLImageElement | null> {
  try {
    const image = await loader(feralMedicalLoadUrlV257(asset, retry));
    return image?.naturalWidth === asset.width && image.naturalHeight === asset.height ? image : null;
  } catch { return null; }
}
