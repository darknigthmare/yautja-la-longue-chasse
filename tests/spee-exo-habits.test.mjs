/** Habits of the animals: families, packs, night, water, fear, and the return of life. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from './spee-exo-fixture.mjs';

const {stepBiosphere, validBiosphere, lifeNow, STAR_SYSTEMS, starSystem, rangeTo, darkAt, sunHigh, SENSE_RANGE} = api;
const {id} = STAR_SYSTEMS[0], body = starSystem(id).bodies.find(b => b.kind === 'planet'), R = body.radius;
const scene = () => ({interstellar: {systemId: id, time: 0, mode: 'coast', anchor: body.id, target: body.id}, exo: {body: body.id, lat: 12, lon: 33, altitude: 0, onFoot: true, alert: 0, ship: null, underground: false}});
const all = log => log.biosphere.regions.flatMap(r => r.animals), regions = log => log.biosphere.regions;
const run = (log, seconds, around, each = () => {}) => { for (let t = 0; t < seconds; t += 5) { stepBiosphere(log, 5, () => false, around); each(t); } };
/** Mean gap to the nearest animal of the same diet, over grown grazers. */
const gap = log => { let n = 0, sum = 0; for (const r of regions(log)) { const g = r.animals.filter(a => !a.hunter); for (const a of g) { const d = Math.min(...g.filter(b => b !== a).map(b => rangeTo(a, b, R).distance)); if (d < 1e6) { n++; sum += d; } } } return sum / n; };

test('grazers live in families: closer to their own than without habits', () => {
  const a = scene(), b = scene(); let near = 0, loose = 0, n = 0;
  run(a, 400, {dark: 0}, t => { if (t > 200) { near += gap(a); n++; } }); run(b, 400, undefined, t => { if (t > 200) loose += gap(b); });
  assert.ok(near / n < loose / n, [near / n, loose / n].join()); assert.ok(validBiosphere(a.biosphere));
});

test('the same world, the same hour and the same steps give the same life', () => {
  const a = scene(), b = scene(); run(a, 200, {dark: .5}); run(b, 200, {dark: .5}); assert.deepEqual(a.biosphere, b.biosphere);
});

test('hunters and prey both last through long days and long nights', () => {
  const log = scene(); run(log, 1500, {dark: 0}); run(log, 900, {dark: 1});
  const hunters = all(log).filter(a => a.hunter).length, prey = all(log).filter(a => !a.hunter).length, sum = k => regions(log).reduce((n, r) => n + r[k], 0);
  assert.ok(hunters >= 6 && prey > hunters * 1.5, [hunters, prey].join()); assert.ok(sum('births') > 0 && sum('kills') > 0); assert.ok(validBiosphere(log.biosphere));
});

test('the night puts herds to sleep, and the text says what is near', () => {
  const day = scene(), night = scene(), said = {day: new Set(), night: new Set()}, move = {day: 0, night: 0};
  for (const [k, log] of [['day', day], ['night', night]]) { let was = new Map(); run(log, 500, {dark: k === 'night' ? 1 : 0}, () => { said[k].add(lifeNow(log)); const now = new Map(all(log).filter(a => !a.hunter).map(a => [a.id, {lat: a.lat, lon: a.lon}])); for (const [i, p] of now) if (was.has(i)) move[k] += rangeTo(p, was.get(i), R).distance > .5 ? 1 : 0; was = now; }); }
  assert.ok(move.night < move.day, JSON.stringify(move)); assert.ok([...said.night].some(s => /endormi/.test(s)), [...said.night].join()); assert.ok(![...said.day].some(s => /endormi/.test(s)));
  assert.equal(typeof lifeNow({}), 'string'); assert.ok(SENSE_RANGE > 100);
});

test('a dread empties the place it comes from, and what stands in its heart dies', () => {
  const log = scene(); run(log, 60, {dark: 0}); const p = {lat: 12, lon: 33}, count = () => all(log).filter(a => rangeTo(a, p, R).distance < 70).length, before = count();
  run(log, 40, {dark: 0, dread: q => { const r = rangeTo(p, q, R); return r.distance < 140 ? {bearing: r.bearing, dead: false} : null; }}); const after = count();
  assert.ok(before > 2 && after < before * .7, [before, after].join());
  const n = all(log).length, lost = regions(log).reduce((s, r) => s + r.losses, 0); run(log, 5, {dark: 0, dread: () => ({bearing: 0, dead: true})}); assert.ok(regions(log).reduce((s, r) => s + r.losses, 0) > lost && all(log).length < n); assert.ok(validBiosphere(log.biosphere));
  run(log, 900, {dark: 0}); assert.ok(all(log).length > 20, 'life comes back: ' + all(log).length); assert.ok(validBiosphere(log.biosphere));
});

test('the hour comes from the real sun of the system', () => {
  assert.equal(darkAt(.5), 0); assert.equal(darkAt(-.4), 1); const log = scene(), seen = [];
  for (let t = 0; t < 40; t++) { log.interstellar.time = t * 400; seen.push(sunHigh(log, {system: id, body: body.id}, log.exo)); }
  assert.ok(Math.max(...seen) <= 1.0001 && Math.min(...seen) >= -1.0001 && Math.max(...seen) - Math.min(...seen) > .2, seen.slice(0, 4).join());
});
