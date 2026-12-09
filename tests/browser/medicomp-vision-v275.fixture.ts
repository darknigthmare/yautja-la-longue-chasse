import { createVisionCanvasContext, withVisionSignature } from '../../app/game/visionCanvas.ts';
import { getVisionResponse, type VisionMode, type VisionSignature } from '../../app/game/visionMaterials.ts';
import { hunterPartVisionV269 } from '../../app/game/hunterVisionV269.ts';
import { drawMedicompV270, sampleMedicompV270, solveMedicompRigV270, medicompKitAnchorV270, medicompWoundAnchorV270 } from '../../app/game/systems/medicompPresentationV270.ts';

const sample = sampleMedicompV270({ phase: 'application', remainingSeconds: .8, interrupted: false }, { reducedMotion: true })!;
const frame = solveMedicompRigV270({ pose: 'idle', phase: 0, facing: 1, scale: 1, worldX: 0, worldY: 0 }, sample);
const kit = medicompKitAnchorV270(frame), wound = medicompWoundAnchorV270(frame);
const toScreen = (x: number, y: number) => [Math.floor(100 + (x - kit.x) * 2), Math.floor(140 + (y - kit.y) * 2)];
const expected = (source: string, mode: VisionMode, signature: VisionSignature) => {
  const rgb = [1, 3, 5].map(i => parseInt(source.slice(i, i + 2), 16));
  return mode === 'normal' ? rgb : [...getVisionResponse(mode, signature, (rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722) / 255)];
};
function render(mode: VisionMode, enclosing: VisionSignature, blood = true) {
  const canvas = document.createElement('canvas'); canvas.width = 420; canvas.height = 260;
  const raw = canvas.getContext('2d', { willReadFrequently: true })!;
  raw.translate(100 - kit.x * 2, 140 - kit.y * 2); raw.scale(2, 2);
  raw.globalAlpha = .7; raw.fillStyle = '#123456'; raw.strokeStyle = '#654321'; raw.lineWidth = 3;
  const before = { alpha: raw.globalAlpha, fill: raw.fillStyle, stroke: raw.strokeStyle, width: raw.lineWidth, matrix: [...raw.getTransform().toFloat64Array()] };
  const context = createVisionCanvasContext(raw, mode);
  withVisionSignature(context, enclosing, () => drawMedicompV270(context, sample, frame, { blood, reducedMotion: true }));
  const after = { alpha: raw.globalAlpha, fill: raw.fillStyle, stroke: raw.strokeStyle, width: raw.lineWidth, matrix: [...raw.getTransform().toFloat64Array()] };
  const pixels = raw.getImageData(0, 0, canvas.width, canvas.height).data;
  const at = (point: number[]) => [...raw.getImageData(point[0], point[1], 1, 1).data];
  const angle = Math.atan2(wound.y - frame.anchors.handGrip.y, wound.x - frame.anchors.handGrip.x);
  // This interior pixel is the dark liner over the casing. Both passes keep
  // the caller's .7 opacity, so their composited alpha is .91, not .7.
  const liner = expected('#101b14', mode, hunterPartVisionV269('armor'));
  const casing = expected('#373b36', mode, hunterPartVisionV269('armor'));
  const kitAlpha = .7 + .7 * (1 - .7);
  return { canvas, pixels, before, after, samples: {
    kit: { actual: at(toScreen(kit.x - 10, kit.y)), expected: liner.map((c, i) => Math.round((c * .7 + casing[i] * .7 * .3) / kitAlpha)), expectedAlpha: kitAlpha },
    tool: { actual: at(toScreen(frame.anchors.handGrip.x - 4 * Math.cos(angle), frame.anchors.handGrip.y - 4 * Math.sin(angle))),
      expected: expected('#555b47', mode, hunterPartVisionV269('blade')), expectedAlpha: .7 },
  } };
}
const digest = async (value: Uint8ClampedArray) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(value)))].map(n => n.toString(16).padStart(2, '0')).join('');
async function run() {
  const host = document.getElementById('samples')!; host.replaceChildren();
  const modes: VisionMode[] = ['normal', 'thermal', 'electro', 'predtech'];
  const labels = ['Vision naturelle', 'Vision thermique', 'Vision électromagnétique', 'Technologie Yautja'];
  const evidence = [];
  for (const [index, mode] of modes.entries()) {
    const hunter = render(mode, { material: 'yautja', heat: 1, electrical: 1, predtech: 1 });
    const terrain = render(mode, { material: 'terrain', heat: 0, electrical: 0, predtech: 0 });
    const noBlood = render(mode, { material: 'yautja' }, false);
    const changed = [];
    for (let p = 0; p < hunter.pixels.length; p += 4) {
      if (hunter.pixels.slice(p, p + 4).some((value, i) => value !== noBlood.pixels[p + i])) {
        changed.push([p / 4 % 420, Math.floor(p / 4 / 420)]);
      }
    }
    const cell = document.createElement('section'), heading = document.createElement('h2');
    heading.textContent = labels[index]; cell.append(heading, hunter.canvas);
    const caption = document.createElement('p'); caption.textContent = 'Boîtier et pince métalliques · résidu biologique'; cell.append(caption);
    const noBloodHeading = document.createElement('h3'); noBloodHeading.textContent = 'Sang désactivé'; cell.append(noBloodHeading, noBlood.canvas); host.append(cell);
    evidence.push({ mode, inheritedHunterHash: await digest(hunter.pixels), inheritedTerrainHash: await digest(terrain.pixels),
      noBloodHash: await digest(noBlood.pixels), before: hunter.before, after: hunter.after, samples: hunter.samples,
      changedPixelsWithoutBlood: changed.length,
      changedBoundsWithoutBlood: changed.length ? { left: Math.min(...changed.map(p => p[0])), right: Math.max(...changed.map(p => p[0])),
        top: Math.min(...changed.map(p => p[1])), bottom: Math.max(...changed.map(p => p[1])) } : null,
      woundScreen: toScreen(wound.x - 2, wound.y + 1),
    });
  }
  return { scope: 'Isolated native medical prop draw with the production rig solver and Canvas spectral adapter, no actor art or gameplay progression. Authored game signatures; no film-fidelity certification.', evidence };
}
Object.assign(window, { medicompVisionV275: { run } });
