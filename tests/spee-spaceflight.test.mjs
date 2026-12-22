import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY } from '../app/game/spee/solar.ts';
import { drag, vehicle } from '../app/game/spee/physics.ts';
import { SOLID_IDS, WORLD_SITES, profile, worldAir } from '../app/game/spee/worlds.ts';
import {
  allowedInsertion, releaseHeight, spaceArc, spaceRate, spaceStep,
} from '../app/game/spee/spaceflight.ts';

const dt = 1 / 60;
const near = (x, y, tolerance) => assert(Math.abs(x - y) <= tolerance, x + ' ≉ ' + y);
const siteOf = id => WORLD_SITES.find(site => site.bodyId === id);
const circular = (id, y) => Math.sqrt(6.67430e-11 * BODY[id].mass / (BODY[id].radius + y));

test('29 solid destinations have a ship and a sealed capsule, plus EVA where permitted', () => {
  assert.equal(SOLID_IDS.length, 29);
  for (const id of SOLID_IDS) {
    assert.equal(allowedInsertion(id, 'ship'), null);
    assert.equal(allowedInsertion(id, 'pod'), null);
    assert.equal(releaseHeight(id, 'ship'), 42);
    for (const mode of ['pod', 'drop']) {
      const h = releaseHeight(id, mode);
      assert(h >= 180 && h < profile(id).interfaceHeight, id + ' ' + mode);
    }
    if (id === 'venus') assert.match(allowedInsertion(id, 'drop'), /EVA/);
    else assert.equal(allowedInsertion(id, 'drop'), null);
  }
  for (const id of ['sun', 'jupiter', 'saturn', 'uranus', 'neptune', 'unknown']) {
    assert(allowedInsertion(id, 'ship'));
  }
});

test('Powered arc has continuous velocity at both ends, including poles and the antimeridian', t => {
  let peak = 0;
  for (const id of SOLID_IDS) {
    const { interfaceHeight, orbit } = profile(id);
    const { radius, rotationHours } = BODY[id];
    for (const lat of [-90, 0, 64, 90]) for (const outbound of [false, true]) {
      const site = { ...siteOf(id), lat, lon: outbound ? 179.99 : -179.99 };
      const arc = u => spaceArc(site, u, outbound);
      const start = arc(0), end = arc(1);
      const spin = 2 * Math.PI / (rotationHours * 3600) * Math.cos(lat * Math.PI / 180);
      near(start.point.lat, lat, 1e-8);
      near(start.height, interfaceHeight, 0);
      near(start.vertical, 0, 0);
      near(start.speed, 0, 0);
      near(end.height, orbit, 0);
      near(end.vertical, 0, 0);
      near(end.speed + (radius + orbit) * spin, circular(id, orbit), 1e-7);
      assert.equal(start.duration, end.duration);
      for (let i = 1; i < 50; i++) {
        const u = i / 50, current = arc(u), before = arc(u - 1e-5), after = arc(u + 1e-5);
        assert(current.point.lat >= -90 && current.point.lat <= 90);
        assert(current.point.lon >= -180 && current.point.lon <= 180);
        assert.equal(current.point.altitude, current.height);
        assert.equal(Math.sign(current.vertical), outbound ? 1 : -1);
        assert(Math.abs(current.vertical) <= .8 * circular(id, orbit));
        near((after.height - before.height) / (2e-5 * end.duration), Math.abs(current.vertical), 1e-4);
        near((after.range - before.range) / (2e-5 * end.duration), current.speed * radius / (radius + current.height), 1e-4);
        peak = Math.max(peak, current.thrust);
      }
    }
  }
  t.diagnostic('Peak sampled arc thrust per unit mass ' + peak.toFixed(2) + ' m/s²');
  assert(peak < vehicle.ship.brake);
});

// Exactly the same fixed-step clock as the game. Compare each sample with
// the SI force balance before accepting the contact event and its final speed.
function leg(id, mode, start, goal, { landing = false, realtime = false, fast = false } = {}) {
  const direction = Math.sign(goal - start), craft = vehicle[mode];
  let h = start, v = 0, ticks = 0, frames = 0, peakQ = 0, peakThrust = 0;
  while (ticks < 150000) {
    ++frames;
    const count = landing ? 1 : spaceRate(id, h, realtime, fast);
    assert(Number.isInteger(count) && count >= 1 && count <= 1024);
    if (realtime && !fast) assert.equal(count, 1);
    for (let k = 0; k < count; k++) {
      ++ticks;
      const air = worldAir(id, h);
      peakQ = Math.max(peakQ, .5 * air.density * v * v);
      const next = spaceStep(id, h, v, goal, dt, mode, landing);
      peakThrust = Math.max(peakThrust, Math.abs(next.thrust));
      if (next.arrived) {
        assert.equal(next.y, goal);
        assert.equal(next.v, 0);
        assert(Math.abs(v) <= .51, id + ' contact at ' + v);
        return { frames, ticks, peakQ, peakThrust, impact: Math.abs(v) };
      }
      const acceleration = drag(air.density, v, mode) / craft.mass - air.gravity + next.thrust;
      near(next.v, v + acceleration * dt, 1e-9);
      assert((next.y - h) * direction > 0 && (goal - next.y) * direction > 0);
      assert(Math.abs(next.v) < circular(id, h));
      h = next.y;
      v = next.v;
    }
  }
  assert.fail('No contact on ' + id + ' ' + mode);
}

test('Contact, pressure and playable duration on every permitted approach, ascent and release', t => {
  let longest = 0, worstImpact = 0, highestQ = 0, count = 0;
  for (const id of SOLID_IDS) {
    const { interfaceHeight } = profile(id);
    const arc = spaceArc(siteOf(id), 1, true);
    const arcSeconds = arc.duration / spaceRate(id, arc.height, false, false);
    assert(arcSeconds <= 8);
    const legs = [
      ['ship', interfaceHeight, 42], ['ship', 0, interfaceHeight], ['ship', 42, 0, true],
      ['pod', releaseHeight(id, 'pod') - 3.45, 0],
    ];
    if (!allowedInsertion(id, 'drop')) legs.push(['drop', releaseHeight(id, 'drop') - 1.75, 0]);
    for (const [mode, from, to, landing] of legs) {
      const result = leg(id, mode, from, to, { landing });
      const limit = { ship: 45000, pod: 14000, drop: 4200 }[mode];
      assert(result.peakQ <= limit, id + ' dynamic pressure ' + result.peakQ);
      assert(result.peakThrust <= vehicle[mode].brake + BODY[id].gravity + 1e-8);
      const time = result.frames * dt + (mode === 'ship' && !landing ? arcSeconds : 0);
      assert(time < 30, id + ' ' + mode + ' ' + time + ' s');
      longest = Math.max(longest, time);
      worstImpact = Math.max(worstImpact, result.impact);
      highestQ = Math.max(highestQ, result.peakQ);
      ++count;
    }
  }
  t.diagnostic(count + ' legs, longest segment including arc ' + longest.toFixed(2) +
    ' s, last speed before contact ≤ ' + worstImpact.toFixed(2) + ' m/s, peak q ' + Math.round(highestQ) + ' Pa');
});

test('Time acceleration preserves physical tick count and contact on dense, tenuous and airless worlds', () => {
  for (const id of ['venus', 'titan', 'mars', 'moon', 'deimos']) {
    const run = options => leg(id, 'pod', releaseHeight(id, 'pod') - 3.45, 0, options);
    const { frames: manual, ...physical } = run({ realtime: true });
    const { frames: auto, ...normal } = run({});
    const { frames: fast, ...quick } = run({ realtime: true, fast: true });
    assert.deepEqual(normal, physical);
    assert.deepEqual(quick, physical);
    assert(manual > auto && auto > fast);
  }
});

test('An aborted powered descent brakes before reversal and never penetrates the ground', () => {
  for (const id of SOLID_IDS) {
    const top = profile(id).interfaceHeight;
    let state = { y: top, v: 0 };
    for (let i = 0; i < 150000 && state.y > 110; i++) state = spaceStep(id, state.y, state.v, 42, dt, 'ship');
    assert(state.y <= 110 && state.v < 0);
    const interruptedAt = state.y;
    for (let i = 0; i < 500 && state.v < 0; i++) {
      state = spaceStep(id, state.y, state.v, top, dt, 'ship');
      assert(state.y >= 42, id + ' undershoot');
    }
    assert(state.v >= 0 && state.y < interruptedAt);
  }
});
