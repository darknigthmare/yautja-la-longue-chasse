import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const start = engine.indexOf('function drawEffects()');
const end = engine.indexOf('function drawThermalOverlay(', start);
assert.ok(start >= 0 && end > start);
const drawSource = engine.slice(start, end);
const clone = value => JSON.parse(JSON.stringify(value));

function render(effects, {chapterId = 'H05', missing = []} = {}) {
  const calls = [], circles = [], stack = [];
  const ctx = {
    globalAlpha: 1,
    save() { stack.push({globalAlpha: this.globalAlpha, fillStyle: this.fillStyle}); },
    restore() { Object.assign(this, stack.pop()); },
    beginPath() {},
    arc(x, y, radius) { this.circle = {x, y, radius}; },
    fill() { circles.push({...this.circle, color: this.fillStyle, alpha: this.globalAlpha}); },
    stroke() {},
  };
  const S = {effects, camera: 100, playerAction: null};
  const context = {ctx, S, chapter: () => ({id: chapterId}), worldX: x => x - S.camera,
    sprite(id, x, y, height, options = {}) {
      if (missing.includes(id)) return false;
      calls.push({id, x, y, height, options, alpha: ctx.globalAlpha * (options.alpha ?? 1)});
      return true;
    },
  };
  runInNewContext(drawSource + '\ndrawEffects();', context);
  assert.equal(stack.length, 0, 'Every effect restores the canvas state.');
  assert.equal(ctx.globalAlpha, 1);
  return {calls, circles, S};
}

test('integration D: native camp impacts replace opaque discs without changing combat events', () => {
  const effects = [{x: 700, type: 'blast', t: .45}, {x: 760, type: 'hit', t: .4},
    {x: 820, y: 440, type: 'slash', t: .2}];
  const before = clone(effects), scene = render(effects);
  assert.deepEqual(effects, before, 'Drawing must not change durations, order, positions or event types.');
  assert.equal(scene.circles.length, 0, 'Available native particles must not be covered by orange/red discs.');
  assert.ok(scene.calls.some(call => call.id === 'night-impact-fire'));
  assert.ok(scene.calls.some(call => call.id === 'impact-sparks'));
  assert.ok(scene.calls.some(call => call.id === 'barrage-smoke-puff'));
  assert.ok(scene.calls.every(call => call.options.layer === 'combat-effect'));
  assert.ok(scene.calls.every(call => call.height <= 120 && call.alpha < .85), 'The impact stays compact and translucent.');
  const late = render([{x: 700, type: 'blast', t: .08}]);
  for (const call of late.calls) {
    assert.ok(call.alpha < scene.calls.find(early => early.id === call.id).alpha, 'Existing remaining lifetime fades the particles.');
  }
});

test('integration D: partial native availability avoids discs and absent art keeps the original fallback', () => {
  const effects = [{x: 700, type: 'blast', t: .45}, {x: 760, type: 'hit', t: .4}];
  const smokeOnly = render(effects, {missing: ['night-impact-fire', 'impact-sparks']});
  assert.equal(smokeOnly.circles.length, 0);
  assert.ok(smokeOnly.calls.every(call => call.id === 'barrage-smoke-puff'));
  const sparksOnly = render(effects, {missing: ['night-impact-fire', 'barrage-smoke-puff']});
  assert.equal(sparksOnly.circles.length, 0);
  assert.ok(sparksOnly.calls.every(call => call.id === 'impact-sparks'));
  const absent = render(effects, {missing: ['night-impact-fire', 'barrage-smoke-puff', 'impact-sparks']});
  assert.equal(absent.calls.length, 0);
  assert.deepEqual(absent.circles.map(circle => [circle.color, circle.radius]), [['#ff9d47', 70], ['#d04d48', 20]]);
});

test('integration D: final hunt effects retain their existing art, scale and fallback', () => {
  for (const chapterId of ['H15', 'P12']) {
    const effects = [{x: 700, type: 'blast', t: .45}, {x: 800, y: 440, type: 'plasmaHit', t: .4}];
    const scene = render(effects, {chapterId});
    assert.deepEqual(scene.calls.map(call => [call.id, call.height]),
      [['night-impact-fire', 150], ['impact-sparks', 110], ['impact-sparks', 110]]);
    assert.equal(scene.circles.length, 0);
    const absent = render(effects, {chapterId, missing: ['night-impact-fire', 'impact-sparks']});
    assert.equal(absent.calls.length, 0, 'Final fallback does not acquire the new camp smoke branch.');
    assert.deepEqual(absent.circles.map(circle => [circle.color, circle.radius]), [['#ff9d47', 70], ['#77fff1', 24]]);
  }
});

test('integration D: projected bodies remain above particles and presentation never reorders simulation', () => {
  const effects = [{x: 760, y: 575, type: 'guerrillaAirborne', t: .8, duration: 1.1, facing: 1},
    {x: 700, type: 'blast', t: .3}, {x: 760, type: 'hit', t: .25}];
  const before = clone(effects), scene = render(effects);
  assert.deepEqual(effects, before);
  assert.equal(scene.calls.at(-1).id, 'guerrilla-airborne');
  assert.equal(scene.calls.filter(call => call.id === 'guerrilla-airborne').length, 1);
  assert.equal(scene.circles.length, 0);
});
