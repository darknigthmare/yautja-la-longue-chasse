import { createModularHunterCanvasRenderer, type ModularHunterCanvasFrame } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { createBiomaskLifecycleV1 } from '../../app/game/systems/biomaskLifecycleV1';
import { drawBiomaskDamageV1 } from '../../app/game/biomaskPresentationV1';
import { biomaskDamageSurfaceV5 } from '../../app/game/biomaskDamageSurfaceV5';
import { createVisionCanvasContext } from '../../app/game/visionCanvas';
import type { HunterBodyMorphId } from '../../app/game/types';
import type { VisionRenderMode } from '../../app/game/visionMaterials';

const morphology: HunterBodyMorphId[] = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'];
const masks = ['jungle', 'feral', 'wolf'] as const;
const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const canvas = (width = 384, height = 512) => {
  const result = document.createElement('canvas'); result.width = width; result.height = height;
  return result;
};
const pixels = (source: HTMLCanvasElement) => source.getContext('2d')!.getImageData(0, 0, source.width, source.height).data;
const digest = async (source: HTMLCanvasElement) => {
  const bytes = await crypto.subtle.digest('SHA-256', pixels(source));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
};
function difference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let changed = 0, addedOutsideAlpha = 0, maximumOutsideAlpha = 0, opaque = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] > 16) opaque++;
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) changed++;
    if (a[i + 3] === 0 && b[i + 3] > 0) { addedOutsideAlpha++; maximumOutsideAlpha = Math.max(maximumOutsideAlpha, b[i + 3]); }
  }
  return { changed, addedOutsideAlpha, maximumOutsideAlpha, opaque };
}

/** This cutout is a diagnostic input for the actual compositing API. It is not
 * an asset substitution and is never passed to the game's native renderer. */
async function diagnostic() {
  const source = canvas(128, 128), s = source.getContext('2d')!;
  s.fillStyle = '#a8b8ba'; s.beginPath(); s.ellipse(62, 67, 45, 54, 0, 0, Math.PI * 2); s.fill();
  s.clearRect(60, 43, 13, 30); // Crosses the real crack path: empty eyes/vent test.
  const input = { image: source, revision: 'cutout-diagnostic-1' };
  const output = canvas(128, 128), c = output.getContext('2d')!;
  c.drawImage(source, 0, 0); const before = pixels(output);
  c.globalAlpha = .73; c.lineWidth = 3; c.strokeStyle = '#aabbcc';
  const beforeState = { alpha: c.globalAlpha, lineWidth: c.lineWidth, stroke: c.strokeStyle, transform: c.getTransform().toString(), composite: c.globalCompositeOperation };
  drawBiomaskDamageV1(c, identity, { x: 0, y: 0, width: 128, height: 128 }, 0, input);
  const afterState = { alpha: c.globalAlpha, lineWidth: c.lineWidth, stroke: c.strokeStyle, transform: c.getTransform().toString(), composite: c.globalCompositeOperation };
  const result = difference(before, pixels(output));
  const first = biomaskDamageSurfaceV5(input, 0), same = biomaskDamageSurfaceV5(input, 1);
  const nullOutput = canvas(128, 128);
  drawBiomaskDamageV1(nullOutput.getContext('2d')!, identity, { x: 0, y: 0, width: 128, height: 128 }, 0, null);
  const missingPixels = pixels(nullOutput);
  let invalidInk = 0; for (let i = 3; i < missingPixels.length; i += 4) if (missingPixels[i]) invalidInk++;
  // Crop overload: source coordinates must map to this destination placement.
  const cropped = canvas(128, 128), crop = { x: 20, y: 15, width: 85, height: 104 }, p = { x: 8, y: 5, width: 85, height: 104 };
  const cc = cropped.getContext('2d')!; cc.drawImage(source, crop.x, crop.y, crop.width, crop.height, p.x, p.y, p.width, p.height);
  const cropBefore = pixels(cropped); drawBiomaskDamageV1(cc, identity, p, 0, { ...input, crop });
  s.clearRect(0, 0, 128, 128);
  const invalidated = biomaskDamageSurfaceV5({ image: source, revision: 'cutout-diagnostic-2' }, 0);
  return { difference: result, cropDifference: difference(cropBefore, pixels(cropped)), beforeState, afterState,
    cachedIdentity: first === same && first !== null, invalidated: invalidated === null,
    missingSourceInk: invalidInk, diagnosticPng: output.toDataURL(), cropPng: cropped.toDataURL() };
}

async function nativeCase(morph: HunterBodyMorphId, maskId: typeof masks[number]) {
  const save = defaultSave('2026-12-11T00:00:00.000Z');
  const appearance = { ...save.appearance, userVariant: undefined, bodyMorphId: morph, headStyleId: 'reference' as const,
    biomaskId: maskId, trophyAdornmentId: 'none' as const, producedArsenalSelections: undefined, piecesV146: undefined };
  const painter = await createModularHunterCanvasRenderer({ appearance, loadout: save.loadout, reducedMotion: true, showEquipment: false });
  try {
    const healthy = createBiomaskLifecycleV1(maskId)!;
    const frame: ModularHunterCanvasFrame = { seconds: 1, pose: 'idle', phase: 0, facing: 1, biomaskV1: healthy, visionMode: 'normal' };
    painter.render(frame);
    const bodyBefore = await digest(painter.canvas), opticsBefore = await digest(painter.maskOpticsCanvas), intensityBefore = painter.maskOpticsIntensity;
    const intact = canvas(), damaged = canvas(), native = canvas();
    const ground = { ...healthy, location: 'ground' as const, ground: { x: 192, y: 436 }, operation: null };
    const copied = painter.renderBiomaskObjectV3({ ...frame, seconds: 900, biomaskV1: ground }, intact);
    const damagedCopied = painter.renderBiomaskObjectV3({ ...frame, seconds: 901, biomaskV1: { ...ground, condition: 0 } }, damaged);
    const nativeCopied = painter.renderBiomaskObjectV3({ ...frame, seconds: 902, visionMode: 'native-red', biomaskV1: { ...ground, condition: 0 } }, native);
    const result = { morph, maskId, copied, damagedCopied, nativeCopied, missing: [...painter.missingAssets],
      groundDifference: difference(pixels(intact), pixels(damaged)), bodyBefore, bodyAfter: await digest(painter.canvas),
      opticsBefore, opticsAfter: await digest(painter.maskOpticsCanvas), intensityBefore, intensityAfter: painter.maskOpticsIntensity,
      normalHash: await digest(damaged), nativeHash: await digest(native),
      intactPng: intact.toDataURL(), damagedPng: damaged.toDataURL(), nativePng: native.toDataURL(), bodyPng: '' };
    painter.render({ ...frame, biomaskV1: { ...healthy, condition: 1 } });
    result.bodyPng = painter.canvas.toDataURL();
    // A compact contact sheet uses only actual renderer copies, with no armor.
    const figure = document.createElement('figure'); figure.dataset.mask = maskId; figure.dataset.morph = morph;
    const body = document.createElement('img'); body.src = result.bodyPng; body.alt = `${maskId} / ${morph}, sans armure`;
    const caption = document.createElement('figcaption'); caption.textContent = `${maskId} · ${morph} · coque 1 %`;
    figure.append(body, caption); document.getElementById('native-cases')!.append(figure);
    return result;
  } finally { painter.dispose(); }
}

async function visionMaterialProbe() {
  const source = canvas(64, 64), s = source.getContext('2d')!; s.fillStyle = '#aaaaaa'; s.fillRect(0, 0, 64, 64);
  const report: Record<string, { alpha: number; hash: string }> = {};
  for (const mode of ['normal', 'thermal', 'native-red'] as VisionRenderMode[]) {
    const output = canvas(64, 64), raw = output.getContext('2d')!;
    const context = createVisionCanvasContext(raw, mode);
    drawBiomaskDamageV1(context, identity, { x: 0, y: 0, width: 64, height: 64 }, 0, { image: source, revision: 'metal-diagnostic' });
    let alpha = 0; const values = pixels(output); for (let i = 3; i < values.length; i += 4) alpha += values[i];
    report[mode] = { alpha, hash: await digest(output) };
  }
  return report;
}

const api = { morphology, masks, diagnostic, nativeCase, visionMaterialProbe };
declare global { interface Window { biomaskDamageQaV5: typeof api } }
window.biomaskDamageQaV5 = api;
