import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: ['app/game/fps/fpsReferenceViewmodelsV1.ts'], bundle: true, write: false,
  platform: 'node', format: 'esm', logLevel: 'silent',
});
const { FPS_REFERENCE_VIEWMODEL_ART_V1: art, layoutFpsReferenceViewmodelV1: layout } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const portraits = [[320, 520], [390, 608], [390, 844], [375, 896], [360, 900]];
const body = { x: .5, y: .44 };
const aligned = art.filter(e => e.sourceBore);
const camera = ([width, height]) => ({ width, height, focal: width * .75 / (2 * Math.tan(55 * Math.PI / 360)) });
const pose = (entry, view, aim, attack = 0) => layout(entry, {
  family: entry.family, visualIds: entry.visualIds ?? [], state: entry.states[0], held: true,
}, view, aim, body, attack);

function sweep(entry, size, path, attack = 0) {
  const view = camera(size), { width, height, focal } = view;
  const pad = 8 * Math.min(width / 390, height / 520);
  const label = entry.id + ' ' + size.join('×');
  const xy = p => ({ x: width / 2 + p.x * focal / p.z, y: .53 * height - p.y * focal / p.z });
  let prev;
  for (let i = 0; i <= 100; i++) {
    const aim = path(i / 100), frame = pose(entry, view, aim, attack);
    assert.equal(frame.framingStatus, 'ready', label);
    assert.equal(frame.aimPixels.x, aim.x * width);
    assert.equal(frame.aimPixels.y, aim.y * height);
    const rear = xy(frame.boreRear), tip = xy(frame.muzzle);
    const dx = tip.x - rear.x, dy = tip.y - rear.y;
    const tx = frame.aimPixels.x - tip.x, ty = frame.aimPixels.y - tip.y;
    assert.ok(Math.abs(dx * ty - dy * tx) < 1e-6 && dx * tx + dy * ty > 0, label + ' sight line');
    const { rotationRadians, scale } = frame.transform;
    if (prev) {
      assert.ok(Math.abs(rotationRadians - prev.transform.rotationRadians) < .02, label + ' roll');
      assert.ok(Math.abs(scale / prev.transform.scale - 1) < .025, label + ' zoom');
    }
    for (const side of ['left', 'right']) {
      const hand = frame.hands[side], { x, y } = xy(hand.grip);
      assert.ok(x > pad && x < width - pad && y > pad && y < height - pad, label + ' grip');
      if (prev) {
        const last = xy(prev.hands[side].grip);
        assert.ok(Math.hypot(x - last.x, y - last.y) < .025 * width, label + ' hand movement');
      }
      const edge = hand.cutBoundary.map(xy);
      for (let j = 1; j < edge.length; j++) {
        const a = edge[j - 1], b = edge[j];
        if (Math.min(a.y, b.y) > height + pad || Math.max(a.x, b.x) < -pad || Math.min(a.x, b.x) > width + pad) continue;
        // A diagonal exit is safe only when all four corners of the padded
        // viewport are strictly on the same side of this entire cut.
        const cross = (x, y) => (x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x);
        const distance = [cross(-pad, -pad), cross(width + pad, -pad), cross(-pad, height + pad), cross(width + pad, height + pad)];
        assert.ok(Math.max(...distance) < 0 || Math.min(...distance) > 0, label + ' corner exit');
      }
    }
    prev = frame;
  }
}

test('a horizontal sweep can cross a viewport corner without a sudden change in roll, grip or scale', () => {
  assert.ok(aligned.length >= 21);
  for (const entry of aligned) for (const size of portraits) for (const y of [.39, .44, .5, .56]) {
    sweep(entry, size, t => ({ x: .28 + .44 * t, y }));
  }
});

test('off-centre vertical motion and diagonal motion during the gesture keep the same sight line', () => {
  for (const entry of aligned) for (const size of [[390, 608], [360, 900]]) {
    for (const x of [.28, .5, .72]) sweep(entry, size, t => ({ x, y: .39 + .17 * t }));
    sweep(entry, size, t => ({ x: .28 + .44 * t, y: .39 + .17 * t }), .5);
    sweep(entry, size, t => ({ x: .72 - .44 * t, y: .39 + .17 * t }), .5);
  }
});
