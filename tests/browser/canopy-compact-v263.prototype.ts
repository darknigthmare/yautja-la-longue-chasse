import { canopyCompactImageV263, CANOPY_COMPACT_RIG_V263 as spec } from '../../app/game/canopyCompactRigV263';
import { canopyWingImageV262 } from '../../app/game/canopyWingRasterV262';
const canvas = document.querySelector('canvas')!, g = canvas.getContext('2d')!;
const image = new Image(), auxiliary = new Image(); image.src = spec.source; auxiliary.src = spec.auxiliary;
function render() {
  canvas.width = 1536; canvas.height = 1124; g.fillStyle = '#182721'; g.fillRect(0, 0, canvas.width, canvas.height);
  const rows = [];
  for (const [index, p] of [0, .2, .4, .6, .8, 1].entries()) {
    const source = canopyCompactImageV263(canvas, image, auxiliary, p, 768); if (!source) return [];
    const sample = document.createElement('canvas'); sample.width = 768; sample.height = 512; const s = sample.getContext('2d')!;
    s.drawImage(source, 0, 0, sample.width, sample.height);
    const rgba = s.getImageData(0, 0, sample.width, sample.height).data; let minX = 768, minY = 512, maxX = -1, maxY = -1, visible = 0;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 768; x++) if (rgba[(y * 768 + x) * 4 + 3] > 32) {
      visible++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const x = index % 3 * 512, y = Math.floor(index / 3) * 550;
    g.fillStyle = '#253e31'; g.fillRect(x + 4, y + 4, 504, 540); g.drawImage(sample, x, y + 40, 512, 341.333);
    g.fillStyle = '#e4e8cd'; g.font = '18px sans-serif'; g.fillText('Pliage ' + Math.round(p * 100) + ' %', x + 20, y + 30);
    const width = (maxX - minX + 1) * 220 / 768, height = (maxY - minY + 1) * 220 / 768;
    g.font = '15px sans-serif'; g.fillText(width.toFixed(1) + ' × ' + height.toFixed(1) + ' unités · échelle native', x + 20, y + 416);
    rows.push({ p, visible, bounds: [minX, minY, maxX, maxY], width, height });
  }
  return rows;
}
function inspect() {
  const sample = document.createElement('canvas'); sample.width = 768; sample.height = 512; const s = sample.getContext('2d')!;
  const pixels = (p: number) => { const source = canopyCompactImageV263(sample, image, auxiliary, p, 768)!;
    s.clearRect(0, 0, 768, 512); s.drawImage(source, 0, 0, 768, 512); return s.getImageData(0, 0, 768, 512).data; };
  const initial = pixels(0), close = pixels(.000001), final = pixels(1), almostFinal = pixels(.999999);
  const compare = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let lost = 0, added = 0, changed = 0;
    for (let p = 0; p < a.length; p += 4) { if (a[p + 3] > 128 && b[p + 3] < 32) lost++;
      if (a[p + 3] < 32 && b[p + 3] > 128) added++; if (a[p] !== b[p] || a[p + 1] !== b[p + 1] || a[p + 2] !== b[p + 2] || a[p + 3] !== b[p + 3]) changed++; }
    return { lost, added, changed }; };
  s.clearRect(0, 0, 768, 512); s.drawImage(canopyWingImageV262({}, image, 0, 768), 0, 0, 768, 512);
  const old = s.getImageData(0, 0, 768, 512).data;
  const edgeStates = [];
  for (let step = 0; step <= 100; step++) {
    const data = pixels(step / 100); let edges = 0;
    for (let x = 0; x < 768; x++) { if (data[x * 4 + 3] > 32) edges++; if (data[((511 * 768) + x) * 4 + 3] > 32) edges++; }
    for (let y = 0; y < 512; y++) { if (data[(y * 768) * 4 + 3] > 32) edges++; if (data[(y * 768 + 767) * 4 + 3] > 32) edges++; }
    if (edges) edgeStates.push({ step, edges });
  }
  const first = canopyCompactImageV263(sample, image, auxiliary, 1, 768), repeat = canopyCompactImageV263(sample, image, auxiliary, 1, 768);
  const separate = canopyCompactImageV263({}, image, auxiliary, 1, 768);
  return { oldEqual: compare(initial, old), start: compare(initial, close), end: compare(final, almostFinal), edgeStates,
    repeatSameCanvas: first === repeat, ownersIndependent: first !== separate };
}
Object.assign(window, { canopyCompactPrototypeV263: { render, inspect, image, auxiliary } });
