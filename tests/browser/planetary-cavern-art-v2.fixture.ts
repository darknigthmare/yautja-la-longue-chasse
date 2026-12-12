/** Production Canvas renderers in an isolated visual host. No game state is simulated here. */
import { drawHuntCustomBackdropV1 } from '../../app/game/huntCustomBackdropV1';
import { drawHuntAuthoredSpriteV1 } from '../../app/game/huntAuthoredSceneV1';
import { HUNT_CUSTOM_CAVERN_FAMILIES_V1, type HuntCustomBackdropV1,
  type HuntCustomCavernFamilyV1 } from '../../app/game/systems/huntCustomLevelV1';

const width = 1280, height = 720;
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const context = canvas.getContext('2d', { willReadFrequently: true })!;
const propImage = new Image();
const ready = new Promise<void>((resolve, reject) => {
  propImage.onload = () => resolve();
  propImage.onerror = () => reject(new Error('The original expedition props atlas did not load'));
});
propImage.src = '/game/planetary-v1/expedition-props-atlas.png';

function paint(backdrop: HuntCustomBackdropV1, cameraX = 0, elapsed = 3, reducedMotion = false): Uint8ClampedArray {
  context.resetTransform(); context.globalAlpha = 1; context.clearRect(0, 0, width, height);
  drawHuntCustomBackdropV1(context, backdrop, cameraX,  elapsed, reducedMotion, width, height, 624, null, 0);
  return context.getImageData(0, 0, width, height).data;
}

async function hash(data: Uint8ClampedArray): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(data));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
}

const labels: Record<HuntCustomCavernFamilyV1, string> = {
  canopy: 'Racines en voûte', savanna: 'Abri d’érosion', karst: 'Galerie karstique',
  'ice-shelf': 'Chambre glaciaire', basalt: 'Tube basaltique froid', marsh: 'Poche sous les racines',
  dunes: 'Alvéole de grès', tidal: 'Grotte marine', fungal: 'Chambre à filaments',
  ruins: 'Citerne maçonnée', storm: 'Faille de schiste', industrial: 'Galerie de maintenance',
};

function gallery(): void {
  const host = document.querySelector('#gallery')!;
  host.replaceChildren();
  for (const family of HUNT_CUSTOM_CAVERN_FAMILIES_V1) {
    const figure = document.createElement('figure'), label = document.createElement('figcaption');
    const image = document.createElement('canvas'); image.width = 768; image.height = 432;
    const ctx = image.getContext('2d')!;
    ctx.scale(.6, .6);
    drawHuntCustomBackdropV1(ctx, { variant: 'natural-cavern', cavernFamily: family, cavernSeed: 47 },
      1650, 3, true, width, height, 624, null, 0);
    label.textContent = labels[family]; figure.append(image, label); host.append(figure);
  }
}

async function probes() {
  const hashes: Record<string, string> = {}, greyHashes: Record<string, string> = {};
  const opacity: Record<string, boolean> = {};
  const monochrome = { sky: '#171717', far: '#383838', near: '#555555', accent: '#aaaaaa' };
  for (const family of HUNT_CUSTOM_CAVERN_FAMILIES_V1) {
    const data = paint({ variant: 'natural-cavern', cavernFamily: family, cavernSeed: 47 });
    hashes[family] = await hash(data);
    opacity[family] = data.every((value, index) => index % 4 !== 3 || value === 255);
    greyHashes[family] = await hash(paint({ variant: 'natural-cavern', cavernFamily: family, cavernSeed: 47, palette: monochrome }));
  }
  const recipe: HuntCustomBackdropV1 = { variant: 'natural-cavern', cavernFamily: 'karst', cavernSeed: 347,
    cavernSpan: { x: 600, width: 400, exterior: 'high-massif' } };
  const outside: boolean[] = [], inside: number[] = [];
  for (const cameraX of [0, 180, 400]) {
    const reference = paint({ variant: 'high-massif' }, cameraX);
    const mixed = paint(recipe, cameraX);
    let exteriorIdentical = true, changedInteriorPixels = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const start = (y * width + x) * 4;
      const equal = mixed[start] === reference[start] && mixed[start + 1] === reference[start + 1] &&
        mixed[start + 2] === reference[start + 2] && mixed[start + 3] === reference[start + 3];
      if (x < 600 - cameraX || x >= 1000 - cameraX) exteriorIdentical &&= equal;
      else if (!equal) changedInteriorPixels++;
    }
    outside.push(exteriorIdentical); inside.push(changedInteriorPixels);
  }
  const first = await hash(paint(recipe, 180));
  const restored = await hash(paint(JSON.parse(JSON.stringify(recipe)), 180));
  const changedSeed = await hash(paint({ ...recipe, cavernSeed: 348 }, 180));
  const reducedA = await hash(paint({ variant: 'natural-cavern', cavernFamily: 'tidal' }, 0, 0, true));
  const reducedB = await hash(paint({ variant: 'natural-cavern', cavernFamily: 'tidal' }, 0, 140, true));
  context.save(); context.globalAlpha = .34; context.fillStyle = '#123456'; context.strokeStyle = '#abcdef';
  context.setTransform(1.2, 0, 0, 1.2, 13, 7);
  const before = [context.globalAlpha, context.fillStyle, context.strokeStyle, context.getTransform().toString()];
  drawHuntCustomBackdropV1(context, recipe, 180, 10, false, width, height, 624);
  const after = [context.globalAlpha, context.fillStyle, context.strokeStyle, context.getTransform().toString()];
  context.restore();
  return { hashes, greyHashes, opacity, outside, inside, deterministic: first === restored,
    seedChangesShape: first !== changedSeed, reducedMotionStable: reducedA === reducedB,
    contextRestored: JSON.stringify(before) === JSON.stringify(after) };
}

async function propContacts() {
  await ready;
  const definitions = [
    { id: 'beacon', label: 'Balise', bounds: { x: 100, y: 175, width: 360, height: 470 }, pivot: { x: 280, y: 633 }, height: 110 },
    { id: 'shelter', label: 'Abri', bounds: { x: 530, y: 330, width: 610, height: 320 }, pivot: { x: 835, y: 631 }, height: 135 },
    { id: 'crate', label: 'Caisse', bounds: { x: 1200, y: 370, width: 385, height: 280 }, pivot: { x: 1392.5, y: 635 }, height: 74 },
    { id: 'scanner', label: 'Scanner', bounds: { x: 1740, y: 265, width: 330, height: 390 }, pivot: { x: 1905, y: 636 }, height: 76 },
  ];
  const output = [];
  const host = document.querySelector('#props')!; host.replaceChildren();
  for (const prop of definitions) {
    const image = document.createElement('canvas'); image.width = 340; image.height = 230;
    const ctx = image.getContext('2d', { willReadFrequently: true })!;
    const feetY = 184;
    const drawn = drawHuntAuthoredSpriteV1(ctx, { src: propImage.src, width: 2172, height: 724,
      bounds: prop.bounds, pivot: prop.pivot, facing: 1 }, propImage, 170, feetY, prop.height, 1);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    let bottom = -1, top = image.height, left = image.width, right = -1;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
      if (pixels[(y * image.width + x) * 4 + 3] < 96) continue;
      top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x);
    }
    output.push({ id: prop.id, drawn, bounds: { left, top, right, bottom }, feetY, gap: bottom - feetY });
    ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#14201e'; ctx.fillRect(0, 0, image.width, image.height);
    ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = '#abcab5'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(18, feetY); ctx.lineTo(322, feetY); ctx.stroke();
    const figure = document.createElement('figure'), label = document.createElement('figcaption');
    label.textContent = `${prop.label} · contact ${bottom - feetY >= 0 ? '+' : ''}${bottom - feetY} px`;
    figure.append(image, label); host.append(figure);
  }
  return output;
}

Object.assign(window, { cavernArtQaV2: { ready, probes, gallery, propContacts,
  show: (family: HuntCustomCavernFamilyV1, span = false, cameraX = 1500) => paint({ variant: 'natural-cavern',
    cavernFamily: family, cavernSeed: 47, ...(span ? { cavernSpan: { x: 1200, width: 2300, exterior: 'high-massif' as const } } : {}) }, cameraX) } });
gallery();
