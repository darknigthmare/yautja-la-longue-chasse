import assert from 'node:assert/strict';
import test from 'node:test';
import { createVisionCanvasContext, withVisionSignature } from '../app/game/visionCanvas.ts';
import { hunterPartVisionV269 } from '../app/game/hunterVisionV269.ts';
import { getVisionResponse } from '../app/game/visionMaterials.ts';
import { drawMedicompV270, sampleMedicompV270, solveMedicompRigV270 } from '../app/game/systems/medicompPresentationV270.ts';

const sample = sampleMedicompV270({ phase: 'application', remainingSeconds: .8, interrupted: false });
const frame = solveMedicompRigV270({ pose: 'idle', phase: 0, facing: 1, scale: .3, worldX: 172, worldY: 256 }, sample);
const residueSignature = { material: 'water', heat: .72, electrical: 0, predtech: 0 };
const color = (source, mode, signature) => {
  if (mode === 'normal') return source;
  const rgb = [1, 3, 5].map(i => parseInt(source.slice(i, i + 2), 16));
  const luminance = (rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722) / 255;
  return '#' + getVisionResponse(mode, signature, luminance).map(value => value.toString(16).padStart(2, '0')).join('');
};

// Execute the real production draw and spectral adapter. The recorder replaces
// only the browser's final raster target; the separate Chromium recipe checks pixels.
function recorder() {
  let state = { globalAlpha: .4, fillStyle: '#123456', strokeStyle: '#234567', shadowColor: '#345678',
    shadowBlur: 0, lineWidth: 3, filter: 'none', matrix: [1, 0, 0, 1, 0, 0] };
  const stack = [], draws = []; let path = [];
  const transform = (a, b, c, d, e, f) => {
    const [u, v, w, x, y, z] = state.matrix;
    state.matrix = [u*a+w*b, v*a+x*b, u*c+w*d, v*c+x*d, u*e+w*f+y, v*e+x*f+z];
  };
  const record = (operation, shape = path) => draws.push({ operation, path: structuredClone(shape), ...structuredClone(state) });
  const target = new Proxy({
    save() { stack.push(structuredClone(state)); }, restore() { assert.ok(stack.length); state = stack.pop(); },
    translate(x, y) { transform(1, 0, 0, 1, x, y); }, scale(x, y) { transform(x, 0, 0, y, 0, 0); },
    rotate(angle) { const c = Math.cos(angle), s = Math.sin(angle); transform(c, s, -s, c, 0, 0); },
    beginPath() { path = []; }, roundRect(...a) { path.push(['roundRect', ...a]); }, ellipse(...a) { path.push(['ellipse', ...a]); },
    moveTo(...a) { path.push(['moveTo', ...a]); }, lineTo(...a) { path.push(['lineTo', ...a]); },
    fill() { record('fill'); }, stroke() { record('stroke'); },
    fillRect(...a) { record('fill', [['rect', ...a]]); }, strokeRect(...a) { record('stroke', [['rect', ...a]]); },
  }, {
    get(target, key) { return key in target ? target[key] : state[key]; },
    set(_target, key, value) { state[key] = value; return true; },
  });
  return { target, draws, state: () => structuredClone(state), depth: () => stack.length };
}
function render(mode, inherited, options = {}) {
  const r = recorder(), context = createVisionCanvasContext(r.target, mode);
  withVisionSignature(context, inherited, () => drawMedicompV270(context, sample, frame, options));
  return { ...r, context };
}
const select = r => ({
  kit: r.draws.find(d => d.operation === 'fill' && d.path[0]?.[0] === 'roundRect'),
  tool: r.draws.find(d => d.operation === 'fill' && d.path[0]?.[0] === 'ellipse' && d.path[0][1] === -4),
  wound: r.draws.find(d => d.operation === 'stroke' && d.path[0]?.[0] === 'moveTo' && d.path[0][1] === -3),
  blood: r.draws.find(d => d.operation === 'fill' && d.path[0]?.[0] === 'ellipse' && d.path[0][1] === -2),
});

test('medical metal, tissue and fluid use their own actual spectral response, independent of the enclosing hunter', () => {
  for (const mode of ['normal', 'thermal', 'electro', 'predtech']) {
    const hunter = render(mode, { material: 'yautja', heat: 1, predtech: 1 });
    const ground = render(mode, { material: 'terrain', heat: 0, predtech: 0 });
    assert.deepEqual(hunter.draws, ground.draws, `${mode}: no inherited body/terrain signal`);
    const { kit, tool, wound, blood } = select(hunter);
    assert.equal(kit.fillStyle, color('#373b36', mode, hunterPartVisionV269('armor')));
    assert.equal(tool.fillStyle, color('#555b47', mode, hunterPartVisionV269('blade')));
    assert.equal(wound.strokeStyle, color('#a0b3a5', mode, hunterPartVisionV269('skin')));
    assert.equal(blood.fillStyle, color('#bcff36', mode, residueSignature));
    assert.equal(blood.shadowColor, color('#8aff26', mode, residueSignature));
    if (mode === 'predtech') assert.notEqual(blood.fillStyle, color('#bcff36', mode, { material: 'yautja' }));
  }
});

test('the existing opacity, transformations and enclosing vision signature survive a full medical draw', () => {
  for (const mode of ['normal', 'thermal', 'electro', 'predtech']) {
    const r = recorder(), before = r.state(), context = createVisionCanvasContext(r.target, mode);
    const inherited = { material: 'human', heat: .9, electrical: .8, predtech: .7 };
    withVisionSignature(context, inherited, () => {
      drawMedicompV270(context, sample, frame);
      assert.deepEqual(r.state(), before); assert.equal(r.depth(), 0);
      context.fillStyle = '#876543'; context.fillRect(0, 0, 1, 1);
      assert.equal(r.draws.at(-1).fillStyle, color('#876543', mode, inherited), 'inner scopes restore their owner');
    });
    const { kit, tool, blood } = select(r);
    assert.equal(kit.globalAlpha, .4 * sample.settle);
    assert.equal(tool.globalAlpha, .4 * sample.settle * sample.toolVisibility);
    assert.equal(blood.globalAlpha, .4 * sample.contact * .75 * (1 - sample.toolClosure * .35));
  }
});

test('blood opt-out removes only the residue; reduced motion keeps the same material separation', () => {
  for (const mode of ['normal', 'thermal', 'electro', 'predtech']) {
    const full = render(mode, { material: 'yautja' });
    const reduced = render(mode, { material: 'yautja' }, { reducedMotion: true });
    assert.deepEqual(full.draws, reduced.draws, 'the renderer does not invent a separate motion clock');
    const noBlood = render(mode, { material: 'yautja' }, { blood: false });
    assert.equal(select(noBlood).blood, undefined);
    assert.deepEqual(noBlood.draws, full.draws.filter(d => d !== select(full).blood));
    assert.equal(noBlood.depth(), 0);
  }
});
