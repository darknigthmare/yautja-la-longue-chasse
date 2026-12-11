import { canopyCompactImageV263 } from '../../app/game/canopyCompactRigV263';
import { canopyWingImageV262 } from '../../app/game/canopyWingRasterV262';

/** Bounded pixel reads: full buffers only for endpoints, four thin strips per intermediate state. */
export function inspectCanopyCompactRasterV263(image: HTMLImageElement, auxiliary: HTMLImageElement) {
  const sample = document.createElement('canvas'); sample.width = 768; sample.height = 512; const g = sample.getContext('2d')!;
  const paint = (progress: number) => { const source = canopyCompactImageV263(sample, image, auxiliary, progress, 768)!;
    g.clearRect(0, 0, 768, 512); g.drawImage(source, 0, 0, 768, 512); };
  const pixels = (progress: number) => { paint(progress); return g.getImageData(0, 0, 768, 512).data; };
  const initial = pixels(0), close = pixels(.000001), final = pixels(1), almostFinal = pixels(.999999);
  const compare = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let lost = 0, added = 0, changed = 0;
    for (let p = 0; p < a.length; p += 4) { if (a[p + 3] > 128 && b[p + 3] < 32) lost++;
      if (a[p + 3] < 32 && b[p + 3] > 128) added++;
      if (a[p] !== b[p] || a[p + 1] !== b[p + 1] || a[p + 2] !== b[p + 2] || a[p + 3] !== b[p + 3]) changed++; }
    return { lost, added, changed }; };
  g.clearRect(0, 0, 768, 512); g.drawImage(canopyWingImageV262({}, image, 0, 768), 0, 0, 768, 512);
  const old = g.getImageData(0, 0, 768, 512).data, edgeStates = [];
  for (let step = 0; step <= 100; step++) {
    paint(step / 100); let edges = 0;
    for (const [x, y, width, height] of [[0, 0, 768, 1], [0, 511, 768, 1], [0, 0, 1, 512], [767, 0, 1, 512]]) {
      const data = g.getImageData(x, y, width, height).data;
      for (let p = 3; p < data.length; p += 4) if (data[p] > 32) edges++;
    }
    if (edges) edgeStates.push({ step, edges });
  }
  let minX = 768, maxX = -1, minY = 512, maxY = -1;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 768; x++) if (final[(y * 768 + x) * 4 + 3] > 32) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const first = canopyCompactImageV263(sample, image, auxiliary, 1, 768), repeat = canopyCompactImageV263(sample, image, auxiliary, 1, 768);
  const separate = canopyCompactImageV263({}, image, auxiliary, 1, 768);
  return { oldEqual: compare(initial, old), start: compare(initial, close), end: compare(final, almostFinal), edgeStates, sampledStates: 101,
    repeatSameCanvas: first === repeat, ownersIndependent: first !== separate,
    visibleBounds: { alphaThreshold: 32, rasterWidth: 768, rasterBoundsInclusive: [minX, minY, maxX, maxY],
      sourceBoundsExclusive: [minX * 2, minY * 2, (maxX + 1) * 2, (maxY + 1) * 2],
      width: (maxX - minX + 1) * 220 / 768, projectedHeight: (maxY - minY + 1) * 220 / 768 } };
}
