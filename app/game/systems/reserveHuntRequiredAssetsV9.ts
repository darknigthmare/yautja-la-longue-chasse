import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
import { reserveHuntArtRequiredSourceV5 } from './reserveHuntArtPresentationV5';
import { reserveIslesNativeArtSourcesV9 } from './reserveIslesNativeArtV9';

/** A native projection is an optional presentation of its registered body.
 * Scene, ship, cargo and support resources retain their mandatory status,
 * even if the same URL also occurs in the optional art set. */
export function reserveHuntRequiredAssetSourcesV9({ preyArt, requiredSources, observedSources, baseUrl }: {
  preyArt: readonly ReserveArtV1[];
  requiredSources: readonly string[];
  observedSources: readonly string[];
  baseUrl: string;
}): string[] {
  const absolute = (src: string): string => {
    try { return new URL(src, baseUrl).href; } catch { return src; }
  };
  const optional = new Set(preyArt.flatMap(art => reserveIslesNativeArtSourcesV9(art)).map(absolute));
  return [...new Set([
    ...requiredSources,
    ...preyArt.map(art => reserveHuntArtRequiredSourceV5({ art })),
    ...observedSources.filter(src => !optional.has(absolute(src))),
  ])];
}
