// Reuse the image-only comparison primitives; only captions/composition change.
import { load, canvas2d, compare } from './hunt-carry-image-comparison-v278.mjs';

async function contactSheet(rows, captions = {}) {
  const width = 1660, rowHeight = 290, height = 92 + Math.ceil(rows.length / 2) * rowHeight;
  const { canvas, context } = canvas2d(width, height);
  context.fillStyle = '#09110f'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#edf0df'; context.font = 'bold 25px system-ui';
  context.fillText(captions.title ?? 'V279 · Portage et silhouette aux proportions natives', 20, 33);
  context.fillStyle = '#afc3b4'; context.font = '14px system-ui';
  const before = captions.before ?? 'V278', after = captions.after ?? 'V279';
  context.fillText(`Rendu natif · marine 66 × 96 · ${before} avant à gauche / ${after} après à droite`, 20, 60);
  context.imageSmoothingEnabled = false;
  for (const [index, row] of rows.entries()) {
    const x = 20 + index % 2 * 820, y = 90 + Math.floor(index / 2) * rowHeight;
    context.fillStyle = '#15231d'; context.fillRect(x - 6, y - 10, 812, rowHeight - 14);
    context.fillStyle = '#edf0df'; context.font = 'bold 15px system-ui'; context.fillText(row.title, x, y + 10);
    context.fillStyle = '#a9bdad'; context.font = '12px system-ui';
    context.fillText(`${before} · avant`, x, y + 29); context.fillText(`${after} · après`, x + 404, y + 29);
    for (const [data, dx] of [[row.before, x], [row.after, x + 404]]) {
      const source = await load(data), c = row.crop;
      context.drawImage(source, c.x, c.y, c.width, c.height, dx, y + 37, 400, 400 * c.height / c.width);
    }
  }
  return canvas.toDataURL();
}

async function hoistStrip(rows, caption = 'V279') {
  const cellWidth = 470, cellHeight = 315, columns = 4;
  const width = 20 + columns * cellWidth, height = 88 + Math.ceil(rows.length / columns) * cellHeight;
  const { canvas, context } = canvas2d(width, height);
  context.fillStyle = '#09110f'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#edf0df'; context.font = 'bold 25px system-ui';
  context.fillText(`${caption} · Deux tractions et maintien de la charge`, 20, 32);
  context.fillStyle = '#afc3b4'; context.font = '14px system-ui';
  context.fillText('Une seule suspension admise · temps du rite natif · marine 66 × 96 · capture finale après reçu', 20, 58);
  context.imageSmoothingEnabled = false;
  for (const [index, row] of rows.entries()) {
    const x = 20 + index % columns * cellWidth, y = 86 + Math.floor(index / columns) * cellHeight;
    context.fillStyle = '#15231d'; context.fillRect(x - 6, y - 10, cellWidth - 8, cellHeight - 12);
    context.fillStyle = '#edf0df'; context.font = 'bold 15px system-ui';
    context.fillText(row.title, x, y + 10);
    const source = await load(row.png), c = row.crop, drawWidth = cellWidth - 20;
    context.drawImage(source, c.x, c.y, c.width, c.height, x, y + 28, drawWidth, drawWidth * c.height / c.width);
  }
  return canvas.toDataURL();
}

export { load, canvas2d, compare, contactSheet, hoistStrip };
window.huntCarryImageComparisonV279 = { compare, contactSheet, hoistStrip };
