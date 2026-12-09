// Image-only comparison document: no game scene, audio or asset-bank lifetime.
async function load(src) { const image = new Image(); image.src = src; await image.decode(); return image; }

function canvas2d(width = 1280, height = 720) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  return { canvas, context: canvas.getContext('2d', { willReadFrequently: true }) };
}

async function compare(before, after, crop) {
  const left = canvas2d(), right = canvas2d();
  left.context.drawImage(await load(before), 0, 0); right.context.drawImage(await load(after), 0, 0);
  const a = left.context.getImageData(crop.x, crop.y, crop.width, crop.height).data;
  const b = right.context.getImageData(crop.x, crop.y, crop.width, crop.height).data;
  let changedPixels = 0;
  for (let n = 0; n < a.length; n += 4) if (a[n] !== b[n] || a[n + 1] !== b[n + 1] ||
    a[n + 2] !== b[n + 2] || a[n + 3] !== b[n + 3]) changedPixels++;
  return { changedPixels, comparedPixels: crop.width * crop.height };
}

async function contactSheet(rows) {
  const width = 1660, rowHeight = 330, height = 92 + Math.ceil(rows.length / 2) * rowHeight;
  const { canvas, context } = canvas2d(width, height);
  context.fillStyle = '#09110f'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#edf0df'; context.font = 'bold 25px system-ui';
  context.fillText('V278 · Prise du portage et lisibilité des trophées', 20, 33);
  context.fillStyle = '#afc3b4'; context.font = '14px system-ui';
  context.fillText('Rendu natif · même scène et ressources · V277 avant à gauche / V278 après à droite', 20, 60);
  context.imageSmoothingEnabled = false;
  for (const [index, row] of rows.entries()) {
    const x = 20 + index % 2 * 820, y = 90 + Math.floor(index / 2) * rowHeight;
    context.fillStyle = '#15231d'; context.fillRect(x - 6, y - 10, 812, rowHeight - 14);
    context.fillStyle = '#edf0df'; context.font = 'bold 15px system-ui'; context.fillText(row.title, x, y + 10);
    context.fillStyle = '#a9bdad'; context.font = '12px system-ui';
    context.fillText('V277 · avant', x, y + 29); context.fillText('V278 · après', x + 404, y + 29);
    for (const [data, dx] of [[row.before, x], [row.after, x + 404]]) {
      const source = await load(data), c = row.crop;
      context.drawImage(source, c.x, c.y, c.width, c.height, dx, y + 37, 400, 275);
    }
  }
  return canvas.toDataURL();
}


export { load, canvas2d, compare, contactSheet };
window.huntCarryImageComparisonV278 = { compare, contactSheet };
