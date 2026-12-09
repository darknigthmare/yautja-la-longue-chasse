import type { CSSProperties } from "react";
import type { ReserveArtV1 } from "./systems/reserveHuntCatalogueV1";

/** An irregular source rectangle uses pixel offsets, not a guessed atlas grid.
 * One uniform scale keeps the registered body intact within the actor slot. */
export function reserveArtNativeFrameStyleV1(art: ReserveArtV1, width: number, maxHeight = 160): CSSProperties | null {
  if (!art.nativeFrame) return null;
  const { sourceWidth, sourceHeight, rect: [x, y, frameWidth, frameHeight] } = art.nativeFrame;
  const scale = Math.min(width / frameWidth, maxHeight / frameHeight);
  return { width: frameWidth * scale, height: frameHeight * scale, backgroundImage: `url("${art.src}")`,
    backgroundSize: `${sourceWidth * scale}px ${sourceHeight * scale}px`, backgroundPosition: `${-x * scale}px ${-y * scale}px`, backgroundRepeat: "no-repeat" };
}
