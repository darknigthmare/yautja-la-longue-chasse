export interface GalleryFrameV239 {
  width: number;
  height: number;
  pivot: readonly [number, number];
  referenceBodyHeight?: number;
  referenceHeight?: number;
}

export interface GallerySequenceV239 {
  frames: readonly GalleryFrameV239[];
  referenceBodyHeight?: number;
  referenceHeight?: number;
}

function positiveHeight(...values: (number | undefined)[]): number {
  return values.find(value => typeof value === "number" && Number.isFinite(value) && value > 0) ?? 1;
}

/** Fit the complete sequence once, with its ground pivot at (0, 0).
 * Frame-local references allow differently sized source sheets to share one
 * body scale. No raster pixels or animation timings are changed here. */
export function gallerySequencePresentationV239(sequence: GallerySequenceV239) {
  const frames = sequence.frames.map(frame => {
    const referenceHeight = positiveHeight(frame.referenceBodyHeight, frame.referenceHeight,
      sequence.referenceBodyHeight, sequence.referenceHeight);
    const scale = 100 / referenceHeight;
    return {
      x: -frame.pivot[0] * scale,
      y: -frame.pivot[1] * scale,
      width: frame.width * scale,
      height: frame.height * scale,
      scale,
    };
  });
  if (!frames.length) return { viewBox: "-50 -100 100 100", bounds: [-50, -100, 100, 100] as const, frames };
  const left = Math.min(...frames.map(frame => frame.x));
  const top = Math.min(...frames.map(frame => frame.y));
  const right = Math.max(...frames.map(frame => frame.x + frame.width));
  const bottom = Math.max(...frames.map(frame => frame.y + frame.height));
  const bounds = [left, top, Math.max(1, right - left), Math.max(1, bottom - top)] as const;
  return { viewBox: bounds.join(" "), bounds, frames };
}
