import test from 'node:test';
import assert from 'node:assert/strict';
import { AU, BODIES, BODY, J2000, julianDay, orbitPath, position, rotation, transfer } from '../app/game/spee/solar.ts';

const delta = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const length = ({ x, y, z }) => Math.hypot(x, y, z);
const relative = (id, jd) => delta(position(id, jd), position(BODY[id].parent, jd));
const near = (x, y, tolerance) => assert.ok(Math.abs(x - y) <= tolerance, x + ' ≉ ' + y);

// Independent geometric vectors in km, ecliptic J2000. JPL DE421, rounded
// only after frame conversion. The lunar row is geocentric. The source and
// Chebyshev evaluation method are recorded in docs/spee-livraison.
const references = [
  [2451545, [
    ['mercury', -19461726, -66913275, -3679857],
    ['venus', -107456494, -4885015, 6135634],
    ['earth', -26499034, 144697297, -611],
    ['mars', 208048141, -2007053, -5156289],
    ['jupiter', 598567585, 439604725, -15226921],
    ['saturn', 958385125, 982856457, -55213053],
    ['uranus', 2158975115, -2054625110, -35625118],
    ['neptune', 2515046689, -3738714687, 19032683],
    ['pluto', -1477331824, -4182577233, 875214270],
    ['moon', -291608, -274980, 36271],
  ]],
  [2461041.5, [
    ['mercury', -32193657, -61216588, -2049982],
    ['venus', 13295847, -107974116, -2250559],
    ['earth', -26072138, 144774674, -8893],
    ['mars', 50949994, -207492548, -5597537],
    ['jupiter', -253419244, 737350360, 2606883],
    ['saturn', 1422278324, 38557123, -57286342],
    ['uranus', 1478073120, 2513246447, -9832185],
    ['neptune', 4468806956, 77631303, -104578521],
    ['pluto', 2876455301, -4435934887, -357170474],
    ['moon', 144326, 329396, 31753],
  ]],
  [2466154.5, [
    ['mercury', 2449509, -68936109, -5859553],
    ['venus', -106326052, -16818138, 5901910],
    ['earth', -24551705, 145038115, -13178],
    ['mars', -43442609, 234443873, 5978982],
    ['jupiter', -801009247, 132807495, 17370217],
    ['saturn', -1420686364, -128919252, 58794199],
    ['uranus', -1413823144, 2394919240, 27207792],
    ['neptune', 3778270195, 2365614499, -135780014],
    ['pluto', 4679928749, -3337179096, -996852915],
    ['moon', -174441, 364285, 25296],
  ]],
];

test('STL-02 · immutable SI catalogue, unique IDs, parent hierarchy and Kepler periods', () => {
  assert.deepEqual(['star', 'planet', 'dwarf', 'moon'].map(kind => BODIES.filter(b => b.kind === kind).length),
    [1, 8, 5, 21]);
  assert.equal(Object.keys(BODY).length, BODIES.length);
  assert.equal(AU, 149597870700);
  near(BODY.earth.radius, 6371000, 10);
  near(BODY.earth.gravity, 9.82, .01);
  near(BODY.moon.gravity, 1.62, .01);
  for (const body of BODIES) {
    assert(Object.isFrozen(body));
    assert.equal(BODY[body.id], body);
    assert(body.mass > 0 && body.radius > 0 && Number.isFinite(body.gravity));
    assert(body.inclination >= 0 && body.inclination <= 180);
    assert(body.eccentricity >= 0 && body.eccentricity < 1);
    if (!body.parent) { assert.equal(body.id, 'sun'); continue; }
    const parent = BODY[body.parent];
    assert(parent && parent.kind !== 'moon' && (body.kind === 'moon' || parent.id === 'sun'));
    assert(body.distance * (1 - body.eccentricity) > parent.radius + body.radius);
    const keplerDays = 2 * Math.PI * Math.sqrt(body.distance ** 3 / (6.67430e-11 * (body.mass + parent.mass))) / 86400;
    near(body.periodDays / keplerDays, 1, .003);
  }
});

test('STL-03 + STL-07 · UTC conversion, sidereal spin and invalid inputs', () => {
  assert.equal(julianDay(new Date('2000-01-01T13:00:00+01:00')), J2000);
  assert.equal(julianDay(new Date('2026-01-01T00:00:00Z')), 2461041.5);
  assert.equal(julianDay(new Date(0)), 2440587.5);
  assert.throws(() => julianDay(new Date(NaN)), RangeError);
  assert.throws(() => position('toString', J2000), RangeError);
  assert.throws(() => rotation('venus', Infinity), RangeError);
  assert.throws(() => orbitPath('sun', NaN), RangeError);
  for (const n of [1, 2.5, 1e6]) assert.throws(() => orbitPath('earth', J2000, n), RangeError);
  for (const b of BODIES) {
    const quarter = J2000 + Math.abs(b.rotationHours) / 96;
    near(Math.sin(rotation(b.id, quarter) - rotation(b.id, J2000)), Math.sign(b.rotationHours), 1e-10);
  }
});

test('STL-04 · all closed guides pass through the moving body, preserve metric radii and orbital direction', () => {
  assert.deepEqual(orbitPath('sun', J2000), []);
  near(BODY.earth.periodDays, 365.25636, .0001);
  assert(length(delta(position('earth', J2000), position('earth', J2000 + BODY.earth.periodDays))) < 1e7);
  for (const b of BODIES.slice(1)) {
    const jd = 2461041.5;
    const guide = orbitPath(b.id, jd, 96);
    assert.equal(guide.length, 97);
    assert.deepEqual(guide[0], position(b.id, jd));
    assert.deepEqual(guide[0], guide.at(-1));
    const centre = position(b.parent, jd);
    for (const point of guide) {
      const r = length(delta(point, centre));
      near(r / b.distance, 1, b.eccentricity + (b.id === 'moon' ? .025 : .001));
    }
    const p = relative(b.id, jd), q = relative(b.id, jd + b.periodDays / 16);
    assert.equal(Math.sign(p.x * q.y - p.y * q.x), Math.sign(90 - b.inclination), b.id);
  }
});

test('STL-05 · Earth and Pluto orbit the barycentre of the pair', () => {
  for (const [id, peri, node, i] of [
    ['moon', 102.93768193, 0, -.00001531], ['charon', 224.06891629, 110.30393684, 17.14001206],
  ]) {
    const b = BODY[id], parent = BODY[b.parent];
    const r = relative(id, J2000);
    const offset = length(r) * b.mass / (b.mass + parent.mass);
    near(offset / 1000, id === 'moon' ? 4890 : 2127, 30);
    assert.equal(offset > parent.radius, id === 'charon');
    // Recover the focus from opposite points on the primary's orbital guide.
    // Adding the instantaneous mass-weighted separation should put it at the Sun.
    const points = orbitPath(parent.id, J2000, 4), rad = Math.PI / 180;
    const w = (peri - node) * rad, n = node * rad;
    const axis = {
      x: Math.cos(n) * Math.cos(w) - Math.sin(n) * Math.sin(w) * Math.cos(i * rad),
      y: Math.sin(n) * Math.cos(w) + Math.cos(n) * Math.sin(w) * Math.cos(i * rad),
      z: Math.sin(w) * Math.sin(i * rad),
    };
    for (const k of ['x', 'y', 'z']) {
      const centre = (points[0][k] + points[2][k]) / 2;
      const focus = centre + parent.distance * parent.eccentricity * axis[k];
      near(focus + r[k] * offset / length(r), 0, .01);
    }
  }
});

test('STL-13 · 30 independent DE421 vectors at 2000, 2026 and 2040', context => {
  const max = {};
  for (const [jd, rows] of references) for (const [id, x, y, z] of rows) {
    const p = relative(id, jd);
    const errorKm = Math.hypot(p.x / 1000 - x, p.y / 1000 - y, p.z / 1000 - z);
    const limit = { mercury: 3000, venus: 10000, earth: 6000, mars: 50000, moon: 300 }[id] ?? 5000000;
    assert(errorKm < limit && errorKm / Math.hypot(x, y, z) < .003, id + ' JD ' + jd + ' Δ ' + errorKm + ' km');
    max[id] = Math.max(max[id] ?? 0, Math.round(errorKm));
  }
  context.diagnostic('Largest sampled geometric residual [km] ' + JSON.stringify(max));
});

test('STL-08 · lunar eclipse, centre visibility, light delay and circular Hohmann transfer', () => {
  const eclipse = transfer('moon', 'sun', julianDay(new Date('2025-03-14T06:58:00Z')));
  assert.equal(eclipse.visible, false);
  assert.equal(eclipse.occluder, 'earth');
  assert.equal(transfer('moon', 'sun', julianDay(new Date('2025-03-21T06:58:00Z'))).visible, true);
  const out = transfer('earth', 'mars', J2000), back = transfer('mars', 'earth', J2000);
  near(out.days, 258.87, .1);
  near(out.deltaV, 5594, 2);
  near(out.specificEnergy, -3.515e8, 1e5);
  near(out.distance / out.lightSeconds, 299792458, .001);
  assert.equal(out.deltaV, back.deltaV);
  assert.equal(out.distance, back.distance);
  assert.equal(transfer('earth', 'earth', J2000).days, 0);
  assert.equal(transfer('earth', 'moon', J2000).days, null);
  assert.equal(transfer('sun', 'neptune', J2000).deltaV, null);
});
