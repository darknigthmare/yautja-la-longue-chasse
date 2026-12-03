import type { YouthArtBank } from './youthTrainingRendering';
import { preloadSceneImagesV94, type NativeImageProgressV94 } from './systems/nativeImagePreloadV94';

export interface YouthNativeSupplementSource {
  readonly src: string;
  readonly sourceWidth?: number;
  readonly sourceHeight?: number;
}

/** Additional scene originals use the same bounded decoder as the other
 * native images. Only fully decoded, nonempty pixels enter this scene's bank;
 * a failed batch never publishes a partial bank or substitutes another source.
 * Existing banks and source identities remain unchanged. */
export async function loadYouthNativeSupplementArt(
  bank: YouthArtBank,
  sources: readonly YouthNativeSupplementSource[],
  options: { readonly timeoutMs?: number } = {},
): Promise<YouthArtBank> {
  const expected = new Map<string, YouthNativeSupplementSource>();
  for (const source of sources) {
    const { src, sourceWidth, sourceHeight } = source;
    if (!src.startsWith('/game/') || !/\.(png|webp)$/i.test(src)) {
      throw new Error('Source native de scène invalide : ' + src);
    }
    const declared = sourceWidth !== undefined || sourceHeight !== undefined;
    if (declared && (!Number.isInteger(sourceWidth) || !Number.isInteger(sourceHeight)
      || !(Number(sourceWidth) > 0) || !(Number(sourceHeight) > 0))) {
      throw new Error('Dimensions natives déclarées invalides : ' + src);
    }
    const prior = expected.get(src);
    if (prior && (prior.sourceWidth !== sourceWidth || prior.sourceHeight !== sourceHeight)) {
      throw new Error('Dimensions natives contradictoires : ' + src);
    }
    expected.set(src, source);
  }
  const images = new Map(bank.images);
  const progress: { current: NativeImageProgressV94 } = {
    current: { ready: false, error: null, loaded: 0, total: expected.size },
  };
  const batch = preloadSceneImagesV94({
    urls: [...expected.keys()],
    ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    validateDimensions: (src, width, height) => {
      const source = expected.get(src)!;
      return source.sourceWidth === undefined
        || width === source.sourceWidth && height === source.sourceHeight;
    },
    onDecoded: (src, image) => { images.set(src, image); },
    onProgress: next => { progress.current = next; },
  });
  await batch.done;
  if (!progress.current.ready) {
    throw new Error(progress.current.error ?? 'Images natives de scène indisponibles.');
  }
  return { ...bank, images };
}
