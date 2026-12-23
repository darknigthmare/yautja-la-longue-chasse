import assert from 'node:assert/strict';
import test from 'node:test';
import {api, jd, scene, tuning, world} from './spee-exo-fixture.mjs';

const {ExoHuntSession, PrintBook, adviseVision, groundWarmth, heatContrast, nextVision, printLeft, visionTuning: v} = api;
const metres = (a, b) => Math.hypot(a.lat - b.lat, a.lon - b.lon);
const walker = (lat, hunter = false) => ({lat, lon: 0, heading: 0, hunter});

test('one key cycles bare eye, heat, traces, relief, current, living and comes back', () => {
  const seen = ['bare'];
  for (let i = 0; i < 6; i++) seen.push(nextVision(seen.at(-1)));
  assert.deepEqual(seen, ['bare', 'heat', 'trace', 'relief', 'current', 'living', 'bare']);
  const s = new ExoHuntSession(null);
  s.cycleVision(); assert.ok(s.thermal);
  s.cycleVision(); assert.equal(s.vision, 'trace'); assert.equal(s.thermal, false);
});

test('heat follows the species and the rain, warm or cold, and never vanishes', () => {
  assert.ok(heatContrast(18, 0) > heatContrast(6, 0));
  assert.equal(heatContrast(-9, 0), heatContrast(9, 0));
  assert.ok(heatContrast(12, 1) < heatContrast(12, 0));
  for (const k of [-40, 0, 3, 60]) for (const fall of [-1, 0, .5, 3]) {
    const c = heatContrast(k, fall);
    assert.ok(c >= v.contrast.least && c <= 1);
  }
  assert.equal(groundWarmth(13), 0);
  assert.equal(groundWarmth(-12), 1);
  assert.equal(adviseVision(2), 'trace');
  assert.equal(adviseVision(-14), 'heat');
});

test('footprints fade with time and sooner on wet ground', () => {
  assert.equal(printLeft(0, 1), 1);
  assert.ok(printLeft(1000, 1) < printLeft(1000, 0));
  assert.equal(printLeft(v.prints.fadeTicks, 0), 0);
});

test('only real steps leave a print: not the first sighting, not a still animal, not a far one', () => {
  const book = new PrintBook(), me = {lat: 0, lon: 0}, {everyTicks, strideM, range, limit} = v.prints;
  const note = (n, ...w) => book.note(n * everyTicks, me, w.map((a, i) => ['r' + i, a]), metres);
  note(0, walker(5), walker(range + 10));
  assert.equal(book.prints.length, 0);
  note(1, walker(5), walker(range + 20));
  assert.equal(book.prints.length, 0);
  note(2, walker(5 + strideM * 1.1, true));
  assert.deepEqual(book.prints.map(p => [p.lat, p.hunter]), [[5 + strideM * 1.1, true]]);
  book.note(2 * everyTicks + 1, me, [['r0', walker(20)]], metres);
  assert.equal(book.prints.length, 1, 'the clock of the rules paces the readings');
  for (let i = 3; i < limit + 40; i++) note(i, walker(i % 2 ? 20 : 40));
  assert.ok(book.prints.length <= limit);
  book.clear();
  assert.equal(book.prints.length, 0);
});

test('a session records the walk of its animals, saves none of it, and forgets it on leaving', () => {
  const store = {data: null, getItem() { return this.data; }, setItem(k, t) { this.data = t; }};
  const s = new ExoHuntSession(store);
  let {log} = scene('grazer', {distance: 12});
  const before = s.steps.prints.length;
  for (let i = 0; i < 60 * 12; i++) {
    // The herd grazes slowly: walk it by hand, as the biosphere would.
    log = {...log, biosphere: {...log.biosphere, regions: log.biosphere.regions.map(h => ({...h, animals: h.animals.map(a => ({...a, lat: a.lat + 2e-7}))}))}};
    log = s.step(log, jd, 1 / 60);
  }
  assert.equal(before, 0);
  assert.ok(s.steps.prints.length > 2, String(s.steps.prints.length));
  s.persist();
  assert.ok(store.data && !store.data.includes('prints') && !store.data.includes('vision'));
  s.cycleVision();
  s.step({...log, exo: {...log.exo, onFoot: false}}, jd, 1 / 60);
  assert.equal(s.vision, 'bare');
  assert.equal(s.steps.prints.length, 0);
});

test('the reading names the contrast only in heat vision', () => {
  const s = new ExoHuntSession(null);
  const {log, a} = scene('stalker', {distance: 5}), {aim} = tuning;
  log.interstellar.time = 0;
  // Look at the animal, up or down the slope.
  const ground = api.makeTerrain(api.exoHuntBody(world)).sample(a);
  log.exo.pitch = Math.atan2(ground + aim.targetM - log.exo.floor - aim.eyeM, 5);
  assert.equal(s.readout(log, jd).contrast, undefined);
  s.cycleVision();
  const r = s.readout(log, jd);
  assert.ok(r.sight, 'the staged animal is in the axis');
  assert.ok(r.contrast >= v.contrast.least && r.contrast <= 1);
  assert.equal(r.vision, 'heat');
});

test('three lenses show bodies; the living one tells anger, fear and those to be spared apart', () => {
  assert.deepEqual(['bare', 'heat', 'trace', 'relief', 'current', 'living'].filter(api.readsBodies), ['heat', 'current', 'living']);
  const tone = api.livingTone;
  const seen = [tone('charge', false), tone('flee', false), tone(undefined, false), tone(undefined, true)].map(t => JSON.stringify(t));
  assert.equal(new Set(seen).size, seen.length);
  assert.equal(JSON.stringify(tone('charge', true)), seen[3], 'un petit se lit d’abord comme un petit');
});
