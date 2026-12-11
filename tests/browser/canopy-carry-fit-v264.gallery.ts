import { carryVisualV264, solveCanopyCarryPoseV262, solveCanopyCarryPoseV264, drawCanopyCarriedV264,
  drawCanopyCarriedV262, createCanopyCarryV262, traversalAvatarLayersV246, invertAffine, transformPoint } from '../helpers/canopy-carry-v264.fixture';
import { drawCanopyCarriedV263 } from '../../app/game/homeworldCanopyCarryPresentationV263';
import { CANOPY_COMPACT_RIG_V263, canopyCompactImageV263 } from '../../app/game/canopyCompactRigV263';

const canvas = document.querySelector('canvas')!, g = canvas.getContext('2d')!;
const image = new Image(), auxiliary = new Image(); image.src = CANOPY_COMPACT_RIG_V263.source; auxiliary.src = CANOPY_COMPACT_RIG_V263.auxiliary;
const current = { id: 'young', gesture: false };
function render(id = current.id, gesture = current.gesture) {
  current.id = id; current.gesture = gesture; const visual = carryVisualV264(id), before = JSON.stringify(visual);
  canvas.width = 1280; canvas.height = 760; g.fillStyle = '#15251f'; g.fillRect(0, 0, 1280, 760);
  g.fillStyle = '#ecf0d5'; g.font = '600 23px sans-serif'; g.fillText('Portage Canopy · ' + id + (gesture ? ' · contacts pendant le geste' : ' · marche et course'), 24, 35);
  g.font = '15px sans-serif'; g.fillStyle = '#c7d9c4'; g.fillText('Même appareil, même échelle · anatomie sans équipement · avant V263 / attache V264', 24, 61);
  const rows = [];
  for (const [row, heading] of [0, Math.PI].entries()) for (let column = 0; column < 4; column++) {
    const facing = Math.cos(heading) >= 0 ? 1 : -1;
    const x = column * 320 + (gesture ? 160 + facing * 65 : 160), y = row * 340 + 365, zoom = gesture ? 1.4 : 2.4;
    const speed = gesture ? 0 : column < 2 ? 120 : 300, phase = .75, isOld = column % 2 === 0;
    const ground = { x: -50 * facing, y: -18, heading, approach: { x: 0, y: 0 } };
    const carry = { ...createCanopyCarryV262(), ...(gesture ? { gesture: { kind: 'lift' as const, startTick: 0, ground, approachFrom: null } } : {}) };
    const motion = { x, y, heading, speed, distance: phase * 95, tick: gesture ? (column < 2 ? .35 : .65) * 72 : phase * 240, zoom };
    const groundPoint = { x: x + ground.x * zoom, y: y + ground.y * zoom * .8 };
    g.fillStyle = '#22392d'; g.fillRect(column * 320 + 4, row * 340 + 82, 312, 320);
    g.fillStyle = '#496350'; g.fillRect(column * 320 + 4, y, 312, 19);
    const result = isOld ? drawCanopyCarriedV263(g, visual, motion, carry, groundPoint, image, auxiliary)
      : drawCanopyCarriedV264(g, visual, motion, carry, groundPoint, image, auxiliary);
    const pose = isOld ? solveCanopyCarryPoseV262(visual, motion, carry, groundPoint) : solveCanopyCarryPoseV264(visual, motion, carry, groundPoint);
    const layers = traversalAvatarLayersV246(visual, pose.frame, pose.reach > .95);
    rows.push({ id, heading, speed, gesture, isOld, ...result, sources: layers.map(layer => ({ id: layer.id, src: layer.src, slot: layer.userPartSlot ?? null })) });
    g.fillStyle = '#ecf0d5'; g.font = '14px sans-serif'; g.fillText((isOld ? 'V263' : 'V264') + ' · ' +
      (gesture ? column < 2 ? 'prise 35 %' : 'portée 65 %' : speed === 120 ? 'marche' : 'course'), column * 320 + 16, row * 340 + 106);
  }
  if (JSON.stringify(visual) !== before) throw Error('Appearance changed by inspection');
  return rows;
}
function pixelBottom(context: CanvasRenderingContext2D, floor: number) {
  const top = floor - 128, data = context.getImageData(0, top, 512, 144).data;
  let bottom = -1, fringe = -1;
  for (let y = 0; y < 144; y++) for (let x = 0; x < 512; x++) {
    const alpha = data[(y * 512 + x) * 4 + 3]; if (alpha > 32) bottom = top + y + 1; if (alpha > 0) fringe = top + y + 1;
  }
  return { bottom, fringe };
}
function measure(id = current.id, zoom = 2.4, steps = 64) {
  const visual = carryVisualV264(id), before = JSON.stringify(visual), carry = createCanopyCarryV262();
  const sample = document.createElement('canvas'); sample.width = 512; sample.height = 384;
  const paint = sample.getContext('2d')!, floor = 340;
  const source = canopyCompactImageV263(sample, image, auxiliary, 1, 220 * zoom)!;
  const summary = { id, zoom, count: 0, oldMin: Infinity, newMin: Infinity, fringeMin: Infinity,
    maxFrameAnatomyChange: 0, maxAttachmentDrift: 0, sourceScaleError: 0,
    worstOld: null as unknown, worstNew: null as unknown };
  for (const heading of [0, Math.PI]) for (const speed of [120, 300]) for (let step = 0; step <= steps; step++) {
    const motion = { x: 256, y: floor, heading, speed, distance: step / steps * 95, tick: step / steps * 240, zoom };
    const old = solveCanopyCarryPoseV262(visual, motion, carry, { x: 200, y: 320 });
    const now = solveCanopyCarryPoseV264(visual, motion, carry, { x: 200, y: 320 });
    const results = [];
    for (const pose of [old, now]) {
      paint.clearRect(0, 0, 512, 384); paint.save(); const m = pose.matrix; paint.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      paint.drawImage(source, 0, 0, 1536, 1024); paint.restore();
      const pixels = pixelBottom(paint, floor);
      if (pixels.bottom < 0) throw Error('No actual compact pixels in the sampled floor band');
      results.push({ clearance: (floor - pixels.bottom) / zoom, fringeClearance: (floor - pixels.fringe) / zoom });
    }
    if (results[0].clearance < summary.oldMin) { summary.oldMin = results[0].clearance; summary.worstOld = { heading, speed, phase: step / steps, ...results[0] }; }
    if (results[1].clearance < summary.newMin) { summary.newMin = results[1].clearance; summary.worstNew = { heading, speed, phase: step / steps, ...results[1] }; }
    summary.fringeMin = Math.min(summary.fringeMin, results[1].fringeClearance);
    if (JSON.stringify(now.frame.localMatrices) !== JSON.stringify(old.frame.localMatrices)) summary.maxFrameAnatomyChange++;
    const sourcePoint = { x: 529, y: 804 }, inverse = invertAffine(now.frame.bones.torso);
    const first = transformPoint(inverse, transformPoint(old.matrix, sourcePoint)), second = transformPoint(inverse, transformPoint(now.matrix, sourcePoint));
    summary.maxAttachmentDrift = Math.max(summary.maxAttachmentDrift, Math.abs(first.x - second.x), Math.abs(first.y - second.y - now.dorsalLift));
    summary.sourceScaleError = Math.max(summary.sourceScaleError, Math.abs(Math.hypot(now.matrix.a, now.matrix.b) / zoom - 220 / 1536));
    summary.count++;
  }
  if (JSON.stringify(visual) !== before) throw Error('Appearance mutated during gait');
  return summary;
}
function fallback(failure: 'master' | 'auxiliary') {
  const sample = document.createElement('canvas'); sample.width = 512; sample.height = 384; const p = sample.getContext('2d')!;
  const visual = carryVisualV264('young'), motion = { x: 256, y: 340, heading: 0, speed: 120, distance: 71.25, tick: 180, zoom: 2.4 };
  const carry = createCanopyCarryV262(), ground = { x: 200, y: 320 };
  const result = drawCanopyCarriedV264(p, visual, motion, carry, ground, failure === 'master' ? null : image, failure === 'auxiliary' ? null : auxiliary);
  const first = p.getImageData(0, 0, 512, 384).data; p.clearRect(0, 0, 512, 384);
  drawCanopyCarriedV262(p, visual, motion, carry, ground, failure === 'master' ? null : image);
  const second = p.getImageData(0, 0, 512, 384).data; let changed = 0;
  for (let i = 0; i < first.length; i++) if (first[i] !== second[i]) changed++;
  p.clearRect(0, 0, 512, 384); const recovery = drawCanopyCarriedV264(p, visual, motion, carry, ground, image, auxiliary);
  return { failure, changedChannels: changed, result, recovery };
}
Object.assign(window, { canopyCarryFitGalleryV264: { render, measure, fallback,
  rasterScales: () => [.6, 1, 1.9, 3.8].map(zoom => measure(current.id, zoom, 4)) } });
