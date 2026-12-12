import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({
  entryPoints: ['app/game/fps/fpsReferenceViewmodelsV1.ts'], bundle: true, write: false,
  platform: 'node', format: 'esm', logLevel: 'silent',
});
const { FPS_REFERENCE_VIEWMODEL_ART_V1: art, layoutFpsReferenceViewmodelV1: layout } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const view = (width = 640, height = 480) => ({ width, height, focal: Math.min(height, width * .75) / (2 * Math.tan(55 * Math.PI / 360)) });
const rest = { x: .5, y: .44 };
const project = (point, camera) => ({
  x: camera.width * .5 + point.x * camera.focal / point.z,
  y: camera.height * .53 - point.y * camera.focal / point.z,
});
function pose(entry, camera, { aim = rest, body = rest, attack = 0, phase = 'apply', progress = 0 } = {}) {
  const selection = {
    family: entry.family, visualIds: entry.visualIds ?? [], state: entry.states[0], held: true,
    medicalAction: entry.mode === 'medicomp' ? { kind: 'medicomp', phase, progress } : null,
  };
  return layout(entry, selection, camera, aim, body, attack);
}

// Parametric clipping checks every point on a cut, including the part
// between endpoints which can leave the viewport through different sides.
function crossesViewport(a, b, width, height, margin) {
  let first = 0, last = 1;
  for (const [start, end, size] of [[a.x, b.x, width], [a.y, b.y, height]]) {
    if (start === end) {
      if (start < -margin || start > size + margin) return false;
      continue;
    }
    const min = (-margin - start) / (end - start), max = (size + margin - start) / (end - start);
    first = Math.max(first, Math.min(min, max));
    last = Math.min(last, Math.max(min, max));
  }
  return first <= last;
}

function checkFrame(f, camera) {
  const { width, height } = camera;
  const margin = 8 * Math.min(width / 390, height / 520);
  const label = f.id + ' ' + width + '×' + height;
  assert.equal(f.framingStatus, 'ready', label);
  for (const hand of Object.values(f.hands)) {
    const { x, y } = project(hand.grip, camera);
    assert.ok(x > margin && y > margin && x < width - margin && y < height - margin, label + ' grip');
    const cuts = hand.cutBoundary.map(p => project(p, camera));
    for (let i = 1; i < cuts.length; i++) {
      assert.equal(crossesViewport(cuts[i - 1], cuts[i], width, height, margin), false, label + ' arm edge');
    }
  }
  if (f.sourceBore) {
    const a = project(f.boreRear, camera), b = project(f.muzzle, camera);
    const dx = b.x - a.x, dy = b.y - a.y;
    const tx = f.aimPixels.x - b.x, ty = f.aimPixels.y - b.y;
    assert.ok(Math.abs(dx * ty - dy * tx) < 1e-6, label + ' perspective line');
    assert.ok(dx * tx + dy * ty > 0, label + ' forward direction');
  }
}

test('extra horizontal field of view reveals the scene without magnifying the foreground', () => {
  for (const entry of art) for (const y of [.44, .5]) for (const attack of [0, .5]) {
    const options = { body: { x: .5, y }, aim: { x: .5, y }, attack };
    const normal = pose(entry, view(), options);
    checkFrame(normal, view());
    for (const camera of [view(1280, 720), view(1920, 810)]) {
      const wide = pose(entry, camera, options);
      checkFrame(wide, camera);
      assert.ok(Math.abs(wide.transform.scale / camera.height - normal.transform.scale / 480) < 1e-6, entry.id);
    }
    for (const camera of [view(390, 608), view(390, 844)]) checkFrame(pose(entry, camera, options), camera);
  }
});

test('the opaque resting silhouettes leave the sight clear, the wrist computer to the left and the blade tips to the right', async () => {
  const camera = view();
  for (const entry of art) {
    const frame = pose(entry, camera);
    const { scale, translateX, translateY, rotationRadians } = frame.transform;
    const dx = Math.cos(rotationRadians) * scale, dy = Math.sin(rotationRadians) * scale;
    const alpha = await sharp('public' + entry.src).extractChannel('alpha').raw().toBuffer();
    let top = Infinity, tipX = 0, samples = 0, sightDistance = Infinity;
    // Sample the painted silhouette, excluding transparent pixels and the faint outer glow.
    for (let y = 0; y < entry.height; y += 4) for (let x = 0; x < entry.width; x += 4) {
      if (alpha[y * entry.width + x] < 180) continue;
      const px = translateX + x * dx - y * dy, py = translateY + x * dy + y * dx;
      if (px < 0 || px >= camera.width || py < 0 || py >= camera.height) continue;
      if (py < top) { top = py; tipX = px; }
      sightDistance = Math.min(sightDistance, (px - frame.aimPixels.x) ** 2 + (py - frame.aimPixels.y) ** 2);
      samples++;
    }
    const coverage = samples * 16 * scale * scale / (camera.width * camera.height);
    const shield = entry.mode === 'wrist-shield' && entry.states[0] !== 'folded';
    assert.ok(coverage > .03 && coverage < (shield ? .30 : .20), entry.id + ' occupied area ' + coverage);
    assert.ok(sightDistance > 12 ** 2, entry.id + ' clear reticle');
    if (shield || entry.mode === 'polearm') assert.ok(top > 12 && tipX < frame.aimPixels.x - 30);
    else if (entry.mode === 'sword' || entry.mode === 'shuriken') assert.ok(top > 12 && tipX > frame.aimPixels.x + 30);
    else assert.ok(top > frame.aimPixels.y + 12, entry.id + ' upper contour ' + top);
    if (entry.mode === 'wrist-computer') {
      assert.ok(project(frame.hands.left.grip, camera).x < .38 * camera.width);
      assert.ok(project(frame.hands.right.wrist, camera).y < camera.height);
    }
    if (entry.mode === 'wristblades') {
      assert.ok(tipX > frame.aimPixels.x + 30);
      const hand = project(frame.hands.right.grip, camera);
      assert.ok(hand.x > tipX && hand.y > top);
    }
  }
});

test('both medicomp phases meet without a jump and the wrists move together on the host clock', () => {
  for (const entry of art.filter(e => e.mode === 'medicomp')) for (const camera of [view(), view(390, 844)]) {
    const first = pose(entry, camera, { phase: 'prepare', progress: 0 });
    const raised = pose(entry, camera, { phase: 'prepare', progress: 1 });
    assert.ok(first.anchorPixels.y - raised.anchorPixels.y > camera.height * .10);
    assert.deepEqual(raised.transform, pose(entry, camera, { phase: 'apply', progress: 0 }).transform);
    assert.deepEqual(first.transform, pose(entry, camera, { phase: 'apply', progress: 1 }).transform);
    let previous = first;
    for (const phase of ['prepare', 'apply']) for (let step = 0; step <= 20; step++) {
      const sample = pose(entry, camera, { phase, progress: step / 20 });
      checkFrame(sample, camera);
      const dy = sample.anchorPixels.y - previous.anchorPixels.y;
      assert.ok((phase === 'prepare' ? dy <= 0 : dy >= 0) && Math.abs(dy) < .02 * camera.height);
      previous = sample;
    }
  }
});

test('the wristblade strike advances the entire gauntlet and returns to the resting pose', () => {
  for (const entry of art.filter(e => e.mode === 'wristblades')) for (const camera of [view(), view(390, 844)]) {
    const idle = pose(entry, camera), peak = pose(entry, camera, { attack: .5 });
    const back = pose(entry, camera, { attack: 1 });
    assert.deepEqual(back.transform, idle.transform);
    const wrist = project(idle.hands.right.wrist, camera), forward = project(peak.hands.right.wrist, camera);
    assert.ok(forward.y < wrist.y - .06 * camera.height);
    assert.ok(forward.x < wrist.x);
    checkFrame(peak, camera);
  }
});

test('body gestures move both hands together independently of the sight and keep the staff in frame at rest', () => {
  const entries = art.filter(e => ['combistick', 'smart-disc', 'sword'].includes(e.mode));
  for (const entry of entries) for (const camera of [view(), view(390, 608), view(390, 844)]) {
    const idle = pose(entry, camera);
    const peak = pose(entry, camera, { attack: .5, aim: { x: .28, y: .39 } });
    assert.deepEqual(peak.transform, pose(entry, camera, { attack: .5, aim: { x: .72, y: .56 } }).transform);
    assert.ok(peak.anchorPixels.y < idle.anchorPixels.y - .02 * camera.height);
    assert.notEqual(peak.transform.rotationRadians, idle.transform.rotationRadians);
    for (let step = 0; step <= 10; step++) checkFrame(pose(entry, camera, { attack: step / 10 }), camera);
    if (entry.mode === 'combistick' && camera.width > camera.height) {
      assert.ok(project(idle.sourcePoint(0, entry.sourceAim[1]), camera).x > 0);
      assert.ok(project(idle.sourcePoint(entry.width, entry.sourceAim[1]), camera).x < camera.width);
    }
  }
});

test('lateral aim keeps both grips, the painted perspective and the true sight in all apertures', () => {
  const cameras = [view(), view(1280, 720), view(390, 608), view(390, 844), view(360, 900)];
  for (const entry of art.filter(e => e.sourceBore)) for (const camera of cameras) {
    for (const x of [.28, .4, .6, .72]) for (const y of [.39, .44, .5, .56]) {
      const sample = pose(entry, camera, { aim: { x, y } });
      checkFrame(sample, camera);
      assert.deepEqual(sample.aimPixels, { x: x * camera.width, y: y * camera.height });
    }
  }
});

test('a narrow off-centre view can change roll around the true sight without exposing an arm cut', () => {
  const entry = {
    id: 'framing-study', mode: 'rifle', family: 'classic', states: ['default'], width: 1024, height: 1536,
    crop: [0, 0, 1024, 1536], sourceAim: [366, 681], rotationRadians: .3,
    sourceBore: { rear: [542, 767], muzzle: [454, 724], uncertaintyPx: 14 },
    hands: {
      left: { grip: [493, 946], wrist: [351, 1067], cutBoundary: [[0, 1445], [0, 1535], [321, 1535]] },
      right: { grip: [700, 1140], wrist: [828, 1275], cutBoundary: [[756, 1535], [1023, 1535], [1023, 1393]] },
    },
  };
  const camera = view(375, 896), aim = { x: .72, y: .39 };
  // The cut now rounds the corner in the wider view without needing roll.
  const wider = view(390, 844), fixed = pose(entry, wider, { aim });
  checkFrame(fixed, wider);
  assert.equal(fixed.transform.rotationRadians, entry.rotationRadians);
  const shifted = pose(entry, camera, { aim });
  checkFrame(shifted, camera);
  assert.notEqual(shifted.transform.rotationRadians, entry.rotationRadians);
  assert.deepEqual(shifted.aimPixels, { x: aim.x * camera.width, y: aim.y * camera.height });
  assert.equal(entry.rotationRadians, .3);
});

test('the raised thumb clears both native reticles on portrait phones', async () => {
  const computers = art.filter(e => e.mode === 'wrist-computer');
  assert.equal(new Set(computers.map(e => e.family)).size, 3);
  for (const entry of computers) {
    const alpha = await sharp('public' + entry.src).extractChannel('alpha').raw().toBuffer();
    for (const camera of [view(390, 638), view(390, 844), view(360, 740)]) for (const y of [.44, .5]) {
      const centre = { x: .5, y };
      const frame = pose(entry, camera, { aim: centre, body: centre });
      checkFrame(frame, camera);
      const { scale, translateX, translateY, rotationRadians } = frame.transform;
      const c = Math.cos(rotationRadians), s = Math.sin(rotationRadians);
      // Sample the projected 36px aperture back into the original alpha channel.
      for (let dy = -18; dy <= 18; dy++) for (let dx = -18; dx <= 18; dx++) {
        const u = frame.aimPixels.x + dx - translateX, v = frame.aimPixels.y + dy - translateY;
        const x = Math.floor((u * c + v * s) / scale), sy = Math.floor((v * c - u * s) / scale);
        if (x >= 0 && x < entry.width && sy >= 0 && sy < entry.height)
          assert.ok(alpha[sy * entry.width + x] < 128, entry.id + ' ' + camera.height + ' at ' + y);
      }
    }
  }
});
