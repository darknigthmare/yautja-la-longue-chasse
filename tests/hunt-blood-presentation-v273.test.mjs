import assert from 'node:assert/strict';
import test from 'node:test';
import { createHuntBloodBurstV270, drawHuntBloodV270, stepHuntBloodV270 } from '../app/game/systems/huntBloodV270.ts';

const burst = (more = {}) => createHuntBloodBurstV270({ x: 100, y: 120, source: 'human', intensity: 'trophy', seed: 29, ...more });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

/** Record the actual draw commands after Canvas transforms, including saved
 * styles. Geometry tests do not stand in for the native browser image review. */
function recorder(initial = {}) {
  const fills = [], stack = [];
  let state = { globalAlpha: 1, fillStyle: '#000000', shadowColor: '#000000', shadowBlur: 0,
    transform: [1, 0, 0, 1, 0, 0], ...initial }, path = [];
  const point = (x, y) => {
    const [a, b, c, d, e, f] = state.transform;
    return [a * x + c * y + e, b * x + d * y + f];
  };
  const context = new Proxy({
    save() { stack.push({ ...state, transform: [...state.transform] }); },
    restore() { assert.ok(stack.length, 'balanced Canvas save'); state = stack.pop(); },
    translate(x, y) { const p = point(x, y); state.transform[4] = p[0]; state.transform[5] = p[1]; },
    rotate(angle) {
      const [a, b, c, d, e, f] = state.transform, cos = Math.cos(angle), sin = Math.sin(angle);
      state.transform = [a * cos + c * sin, b * cos + d * sin, c * cos - a * sin, d * cos - b * sin, e, f];
    },
    beginPath() { path = []; },
    closePath() { path.push(['close']); },
    moveTo(x, y) { path.push(['move', ...point(x, y)]); },
    quadraticCurveTo(cx, cy, x, y) { path.push(['curve', ...point(cx, cy), ...point(x, y)]); },
    arc(x, y, radius) { path.push(['arc', ...point(x, y), radius]); },
    ellipse(x, y, rx, ry) { path.push(['ellipse', ...point(x, y), rx, ry]); },
    fill() { fills.push({ path: structuredClone(path), alpha: state.globalAlpha,
      color: state.fillStyle, glow: state.shadowBlur, glowColor: state.shadowColor }); },
  }, {
    get(target, property) { return property in target ? target[property] : state[property]; },
    set(_target, property, value) { state[property] = value; return true; },
  });
  return { context, fills, state: () => structuredClone(state), depth: () => stack.length };
}
function points(fill) {
  return fill.path.flatMap(command => command[0] === 'curve' ? [command.slice(1, 3), command.slice(3, 5)] :
    command[0] === 'move' ? [command.slice(1, 3)] : []);
}
function bounds(fill) {
  const p = points(fill), xs = p.map(p => p[0]), ys = p.map(p => p[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

test('airborne drops follow real velocity with a tapered outline instead of a round bead', () => {
  const base = { ...burst()[0], x: 0, y: 0, radius: 4, velocityX: 220, velocityY: 0 };
  const forward = recorder(); drawHuntBloodV270(forward.context, [base]);
  assert.equal(forward.fills.length, 1);
  assert.ok(forward.fills[0].path.some(command => command[0] === 'curve'));
  assert.ok(forward.fills[0].path.every(command => command[0] !== 'arc'));
  const box = bounds(forward.fills[0]);
  assert.ok(box.right - box.left > (box.bottom - box.top) * 2, 'a moving drop has a long, narrow silhouette');
  assert.ok(-box.left > box.right, 'the tail extends opposite the real velocity');
  for (const [vx, vy, transform] of [[-220, 0, ([x, y]) => [-x, -y]], [0, 220, ([x, y]) => [-y, x]]]) {
    const turned = recorder(); drawHuntBloodV270(turned.context, [{ ...base, velocityX: vx, velocityY: vy }]);
    const expected = points(forward.fills[0]).map(transform);
    points(turned.fills[0]).forEach((p, index) => { near(p[0], expected[index][0]); near(p[1], expected[index][1]); });
  }
  const still = recorder(); drawHuntBloodV270(still.context, [base], { reducedMotion: true });
  const stillPoints = points(still.fills[0]);
  assert.ok(Math.max(...stillPoints.map(([x, y]) => Math.hypot(x, y))) < 4.2, 'quiet feedback has no long velocity tail');
});

test('a surface deposit stays flattened, irregular and attached when its real support moves', () => {
  const source = { ...burst()[0], x: 120, y: 148, radius: 2, velocityX: 0, velocityY: 90, life: 1, maxLife: 1 };
  const [caught] = stepHuntBloodV270([source], .05, { floorY: 600, platforms: [{ id: 'rail', x: 100, y: 154, width: 80 }] });
  assert.equal(caught.settled, true);
  const first = recorder(); drawHuntBloodV270(first.context, [caught]);
  assert.equal(first.fills.length, 2, 'one deposit and its small wet core');
  assert.ok(first.fills.every(fill => fill.path.some(command => command[0] === 'curve')));
  assert.ok(first.fills.every(fill => fill.path.every(command => command[0] !== 'ellipse' && command[0] !== 'arc')));
  const box = bounds(first.fills[0]);
  assert.ok(box.right - box.left > (box.bottom - box.top) * 4);
  assert.ok(box.top > caught.surfaceY - 2 && box.bottom < caught.surfaceY + .4, 'the entire outline hugs its impact surface');
  assert.notEqual(first.fills[0].color, first.fills[1].color);
  const [moved] = stepHuntBloodV270([caught], .05, { floorY: 600, platforms: [{ id: 'rail', x: 145, y: 180, width: 80 }] });
  const next = recorder(); drawHuntBloodV270(next.context, [moved]);
  points(next.fills[0]).forEach((p, index) => {
    const old = points(first.fills[0])[index]; near(p[0] - old[0], 45); near(p[1] - old[1], 26);
  });
  assert.ok(next.fills[0].alpha < first.fills[0].alpha, 'movement does not restart the stain fade');
});

test('repainting paused fluid is deterministic and does not mutate or resample simulation particles', () => {
  const particles = burst().map(particle => Object.freeze(particle)), before = structuredClone(particles);
  Object.freeze(particles);
  const originalRandom = Math.random;
  Math.random = () => { throw new Error('render must not resample random fluid'); };
  try {
    const a = recorder(), b = recorder();
    drawHuntBloodV270(a.context, particles); drawHuntBloodV270(b.context, particles);
    assert.deepEqual(a.fills, b.fills); assert.deepEqual(particles, before);
    assert.equal(a.fills.length, particles.length, 'silhouettes do not spawn additional simulated droplets');
  } finally { Math.random = originalRandom; }
});

test('both current and particle-recorded reduced gore keep small dots without ornate splashes or highlights', () => {
  for (const [particles, options] of [[burst({ source: 'yautja' }), { reducedGore: true }],
    [burst({ source: 'yautja', reducedGore: true }), {}]]) {
    const r = recorder(); drawHuntBloodV270(r.context, [...particles, ...particles.map(p => ({ ...p, settled: true }))], options);
    assert.equal(r.fills.length, particles.length * 2);
    for (const fill of r.fills) {
      assert.equal(fill.path.length, 1);
      const command = fill.path[0]; assert.ok(command[0] === 'arc' || command[0] === 'ellipse');
      assert.ok(command[3] <= 1.2); assert.ok(fill.glow <= 3.6);
    }
  }
});

test('species glow and vision-wrapper opacity survive, while every draw restores the surrounding Canvas', () => {
  for (const source of ['human', 'yautja', 'xenomorph', 'synthetic', 'flora', 'alien']) {
    const particle = { ...burst({ source })[0], life: .5, maxLife: 1 };
    const r = recorder({ globalAlpha: .4, fillStyle: '#abcdef', shadowBlur: 2 }), before = r.state();
    let wrapped = 0;
    drawHuntBloodV270(r.context, [particle], { wrapParticle: (actual, draw) => {
      assert.equal(actual, particle); wrapped++;
      r.context.save(); r.context.globalAlpha *= .5; draw(); r.context.restore();
    } });
    assert.equal(wrapped, 1); near(r.fills[0].alpha, .1);
    assert.equal(r.fills.some(fill => fill.glow > 0), source === 'yautja');
    assert.ok(r.fills.every(fill => fill.alpha <= .1));
    assert.deepEqual(r.state(), before); assert.equal(r.depth(), 0);
  }
  const throwing = recorder({ globalAlpha: .4 }), before = throwing.state();
  assert.throws(() => drawHuntBloodV270(throwing.context, burst(), { wrapParticle: (_particle, draw) => {
    draw(); throw new Error('wrapper failure');
  } }), /wrapper failure/);
  assert.deepEqual(throwing.state(), before); assert.equal(throwing.depth(), 0);
});

test('invalid transients are ignored and finite malformed cosmetic fields cannot create unbounded paths', () => {
  const base = { ...burst()[0], x: 0, y: 0 };
  const r = recorder();
  drawHuntBloodV270(r.context, [
    { ...base, x: NaN }, { ...base, velocityY: Infinity }, { ...base, maxLife: 0 }, { ...base, life: -1 }, { ...base, radius: -1 },
    { ...base, radius: 1e100, spread: NaN, glow: Infinity, velocityX: 1e100, velocityY: 1e100 },
  ]);
  assert.equal(r.fills.length, 1);
  assert.ok(points(r.fills[0]).every(p => p.every(Number.isFinite) && Math.hypot(...p) < 10));
  assert.equal(r.fills[0].glow, 0); assert.equal(r.depth(), 0);
});
