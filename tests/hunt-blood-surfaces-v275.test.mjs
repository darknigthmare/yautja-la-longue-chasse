import assert from 'node:assert/strict';
import test from 'node:test';
import { createHuntBloodBurstV270, stepHuntBloodV270, drawHuntBloodV270,
  HUNT_BLOOD_LIMIT_V270, HUNT_BLOOD_STAIN_LIMIT_V270 } from '../app/game/systems/huntBloodV270.ts';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);
const particle = (changes = {}) => ({ x: 0, y: 30, velocityX: 200, velocityY: 0,
  life: 1, maxLife: 1, radius: 1, color: '#ae1826', dark: '#4b1019', ...changes });
const wall = { id: 'wall', x: 10, y: 0, width: 10, height: 100, collision: 'solid' };
const step = (p, platforms, floorY = 300, dt = .1) => stepHuntBloodV270([p], dt, { floorY, platforms })[0];

test('fast flecks strike either solid wall face at the swept crossing, including a subpixel wall', () => {
  for (const width of [10, .25]) {
    const support = { ...wall, width };
    const left = step(Object.freeze(particle()), [support]);
    assert.equal(left.settled, true); assert.equal(left.surfaceId, 'wall');
    assert.deepEqual([left.surfaceNormalX, left.surfaceNormalY], [-1, 0]);
    near(left.x, 9.5); near(left.y, 30 + 7.2 * 9 / 20);
    near(left.surfaceX, 10); near(left.surfaceOffsetX, 0);
    assert.equal(left.velocityX, 0); assert.equal(left.velocityY, 0);
    const right = step(particle({ x: 40, velocityX: -600 }), [support]);
    assert.equal(right.settled, true);
    assert.deepEqual([right.surfaceNormalX, right.surfaceNormalY], [1, 0]);
    near(right.x, 10 + width + .5); near(right.surfaceOffsetX, width);
  }
});

test('a rising fleck strikes a solid ceiling underside but crosses a one-way or decorative ledge', () => {
  const ceiling = { id: 'ceiling', x: 0, y: 10, width: 80, height: 10, collision: 'solid' };
  const rising = particle({ x: 30, y: 50, velocityX: 0, velocityY: -400 });
  const hit = step(rising, [ceiling]);
  assert.equal(hit.settled, true); near(hit.y, 20.5);
  assert.deepEqual([hit.surfaceNormalX, hit.surfaceNormalY], [0, 1]);
  near(hit.surfaceOffsetY, 10);
  for (const collision of ['one-way', 'none', undefined]) {
    const free = step(rising, [{ ...ceiling, collision }]);
    assert.equal(free.settled, undefined); near(free.y, 17.2);
    const side = step(particle(), [{ ...wall, collision }]);
    assert.equal(side.settled, undefined); near(side.x, 20);
  }
  const downward = step(particle({ x: 30, y: 0, velocityX: 0, velocityY: 180 }), [{ ...ceiling, collision: 'one-way' }]);
  assert.equal(downward.settled, true); near(downward.y, 9.5);
  assert.deepEqual([downward.surfaceNormalX, downward.surfaceNormalY], [0, -1]);
});

test('the first encountered wall wins over a later wall or floor, independently of platform order', () => {
  const further = { ...wall, id: 'further', x: 15 };
  for (const platforms of [[wall, further], [further, wall]]) {
    const hit = step(particle(), platforms, 35);
    assert.equal(hit.surfaceId, 'wall'); near(hit.x, 9.5);
    const floor = step(particle(), platforms, 32);
    assert.equal(floor.surfaceId, undefined); near(floor.surfaceY, 32); near(floor.y, 31.5);
    assert.deepEqual([floor.surfaceNormalX, floor.surfaceNormalY], [0, -1]);
  }
});

test('corners resolve to an approached face without catching a near miss or pushing an outward fleck back', () => {
  const block = { ...wall, y: 10, height: 10 };
  const corner = step(particle({ y: 0, velocityY: 128 }), [block]);
  assert.equal(corner.settled, true);
  near(corner.surfaceX, 10); near(corner.surfaceY, 10);
  assert.deepEqual([corner.surfaceNormalX, corner.surfaceNormalY], [0, -1]);
  const side = step(particle({ y: 0, velocityY: 200 }), [block]);
  assert.deepEqual([side.surfaceNormalX, side.surfaceNormalY], [-1, 0]);
  const miss = step(particle({ y: 0, velocityX: 80, velocityY: 200 }), [block]);
  assert.equal(miss.settled, undefined); near(miss.x, 8);
  const overlaps = step(particle({ x: 9.75 }), [wall]);
  assert.equal(overlaps.settled, true); near(overlaps.x, 9.5);
  const outward = step(particle({ x: 9.75, velocityX: -200 }), [wall]);
  assert.equal(outward.settled, undefined); near(outward.x, -10.25);
});

test('wall and ceiling stains follow the contacted face through motion and resizing without renewing their fade', () => {
  const cases = [
    [particle(), wall, [-1, 0]],
    [particle({ x: 40, velocityX: -600 }), wall, [1, 0]],
    [particle({ x: 15, y: 150, velocityX: 0, velocityY: -600 }), wall, [0, 1]],
  ];
  for (const [source, support, normal] of cases) {
    const caught = step(source, [support]);
    assert.equal(caught.settled, true);
    const movedSupport = { ...support, x: support.x + 45, y: support.y + 26, width: support.width + 5, height: support.height + 8 };
    const paused = step(caught, [movedSupport], 300, 0);
    assert.deepEqual(paused, caught);
    const moved = step(caught, [movedSupport], 300, .05);
    const expectedX = normal[0] === 1 ? movedSupport.x + movedSupport.width + .5 :
      normal[0] === -1 ? movedSupport.x - .5 : movedSupport.x + caught.surfaceOffsetX;
    const expectedY = normal[1] === 1 ? movedSupport.y + movedSupport.height + .5 : movedSupport.y + caught.surfaceOffsetY;
    near(moved.x, expectedX); near(moved.y, expectedY);
    assert.deepEqual([moved.surfaceNormalX, moved.surfaceNormalY], normal);
    near(moved.life, caught.life - .05); near(moved.maxLife, caught.maxLife);
  }
});

test('deleted or no-longer-solid faces release their stain; later impacts consume the original fade budget', () => {
  const caught = step(particle({ x: 15, y: 150, velocityX: 0, velocityY: -600 }), [wall]);
  assert.equal(caught.settled, true);
  for (const platforms of [[], [{ ...wall, collision: 'none' }], [{ ...wall, collision: 'one-way' }]]) {
    let remaining = [caught];
    remaining = stepHuntBloodV270(remaining, .05, { floorY: 120, platforms });
    const released = remaining[0];
    assert.equal(released.settled, false); assert.equal(released.surfaceId, undefined);
    assert.equal(released.surfaceNormalX, undefined); assert.equal(released.surfaceNormalY, undefined);
    assert.ok(released.y > caught.y); assert.ok(released.life <= .8);
    let lastLife = released.life, hitFloor = false;
    for (let frame = 0; frame < 20 && remaining.length; frame++) {
      remaining = stepHuntBloodV270(remaining, .05, { floorY: 120, platforms });
      if (!remaining.length) break;
      assert.ok(remaining[0].life < lastLife); near(remaining[0].maxLife, caught.maxLife);
      lastLife = remaining[0].life; hitFloor ||= remaining[0].settled && remaining[0].surfaceY === 120;
    }
    assert.equal(hitFloor, true); assert.equal(remaining.length, 0);
  }
  const side = step(particle(), [wall]);
  const shortened = step(side, [{ ...wall, height: 5 }], 300, .05);
  assert.equal(shortened.settled, false, 'a contact outside a shortened wall cannot remain suspended');
});

function renderGeometry() {
  const fills = [], stack = [];
  let state = { angle: 0, x: 0, y: 0, globalAlpha: 1, shadowBlur: 0 }, path = [];
  const point = (x, y) => [state.x + Math.cos(state.angle) * x - Math.sin(state.angle) * y,
    state.y + Math.sin(state.angle) * x + Math.cos(state.angle) * y];
  const context = new Proxy({
    save() { stack.push({ ...state }); }, restore() { state = stack.pop(); },
    translate(x, y) { [state.x, state.y] = point(x, y); }, rotate(angle) { state.angle += angle; },
    beginPath() { path = []; }, closePath() {},
    moveTo(x, y) { path.push(point(x, y)); },
    quadraticCurveTo(cx, cy, x, y) { path.push(point(cx, cy), point(x, y)); },
    arc(x, y, radius) { path.push(point(x - radius, y), point(x + radius, y)); },
    ellipse(x, y, rx, ry) { path.push(point(x - rx, y - ry), point(x + rx, y + ry)); },
    fill() { fills.push({ points: structuredClone(path), glow: state.shadowBlur, alpha: state.globalAlpha }); },
  }, { get(target, key) { return key in target ? target[key] : state[key]; },
    set(_target, key, value) { state[key] = value; return true; } });
  return { context, fills, depth: () => stack.length };
}

test('rendered wall deposits hug the vertical face, ceiling deposits stay horizontal, and glow stays species-specific', () => {
  for (const source of ['human', 'yautja']) for (const reduced of [false, true]) {
    const [fluid] = createHuntBloodBurstV270({ x: 0, y: 30, source, intensity: 'hit', seed: 11, reducedGore: reduced });
    const side = step({ ...fluid, ...particle(), color: fluid.color, glow: fluid.glow }, [wall]);
    const ceiling = step({ ...side, settled: false, x: 15, y: 150, velocityX: 0, velocityY: -600 }, [wall]);
    for (const [p, vertical] of [[side, true], [ceiling, false]]) {
      const r = renderGeometry(); drawHuntBloodV270(r.context, [p], { reducedGore: reduced });
      assert.equal(r.fills.length, reduced ? 1 : 2);
      const points = r.fills[0].points;
      const width = Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));
      const height = Math.max(...points.map(p => p[1])) - Math.min(...points.map(p => p[1]));
      assert.ok(vertical ? height > width : width > height);
      assert.ok(vertical ? points.every(p => p[0] > wall.x - 2 && p[0] < wall.x + .4) :
        points.every(p => p[1] > wall.y + wall.height - .4 && p[1] < wall.y + wall.height + 2));
      assert.equal(r.fills.some(fill => fill.glow > 0), source === 'yautja');
      assert.equal(r.depth(), 0);
    }
  }
});

test('quiet particles, malformed colliders and wall splatter keep the existing lifetime and population limits', () => {
  const quiet = createHuntBloodBurstV270({ x: 9.75, y: 30, source: 'yautja', intensity: 'hit', seed: 1, reducedMotion: true });
  const after = stepHuntBloodV270(quiet, .05, { floorY: 300, platforms: [wall] });
  after.forEach((p, index) => { near(p.x, quiet[index].x); near(p.y, quiet[index].y); assert.equal(p.settled, undefined); });
  const empty = step(particle(), [{ ...wall, width: NaN }, { ...wall, x: Infinity }, { ...wall, height: -1 }, { ...wall, collision: 'none' }]);
  assert.equal(empty.settled, undefined);
  const dense = Array.from({ length: HUNT_BLOOD_LIMIT_V270 }, (_, index) => particle({ y: 10 + index % 70 }));
  const stains = stepHuntBloodV270(dense, .1, { floorY: 300, platforms: [wall] });
  assert.equal(stains.length, HUNT_BLOOD_STAIN_LIMIT_V270);
  assert.ok(stains.every(p => p.settled && p.surfaceId === 'wall'));
});
