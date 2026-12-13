import assert from 'node:assert/strict';
import test from 'node:test';
import {load, json, zoneAt, spot, dryOn, islandOfZone} from './isles-grayhaven-helpers.mjs';

const C = await load('app/game/isles/islesGrayhavenContaminationV1');
const R = await json('app/game/data/islesGrayhavenContaminationV1.json');
const at = (zone, dx = 0, dz = 0) => { const c = zoneAt(zone); return {x: c.x + dx, z: c.z + dz}; };
const expo = (p, islandId = 'grayhaven') => C.islesGrayhavenExposureV1(R, {islandId, ...p, zoneAt});
/** Stays `seconds` at a point. */
const stay = (state, p, seconds, more = {}) => {
  const events = []; let healthLoss = 0, last = null;
  for (let t = 0; t < seconds; t++) { last = C.stepIslesGrayhavenContaminationV1(R, state, {exposure: expo(p), dt: 1, ...more}); state = last.state; events.push(...last.events); healthLoss += last.healthLoss; }
  return {state, events, healthLoss, last};
};
const CRATER = at('1N.3'), BASE = at('1N.3', 0, 200), TOWN = at('1N.4', -300, 300), SUBURB = at('1N.5');

test('the data: three levels from the weakest to the strongest, the areas of the Bible, twelve shelters of Benedict', () => {
  assert.deepEqual(R.order, ['faible', 'moyenne', 'forte']);
  assert.ok(R.levels.faible.gainPerSecond < R.levels.moyenne.gainPerSecond && R.levels.moyenne.gainPerSecond < R.levels.forte.gainPerSecond);
  assert.ok(R.levels.faible.cap < 0.5 && R.levels.moyenne.cap < 1 && R.levels.forte.cap === 1);
  assert.deepEqual(R.areas.map(a => [a.id, a.level]), [['ashgrove', 'faible'], ['metro', 'moyenne'], ['base', 'moyenne'], ['point-zero', 'forte']]);
  assert.equal(R.shelters.list.length, 12);
  for (const s of [...R.shelters.list, R.decon, R.water, ...R.areas.filter(a => a.id === 'metro')]) { const p = spot(s); assert.ok(dryOn(p.x, p.z, islandOfZone(s.zone)), s.id ?? s.zone); }
  for (const tier of R.tiers) for (const level of tier.levels ?? []) assert.ok(R.levels[level]);
  for (const worn of Object.values(R.wearers)) assert.ok(R.protections[worn]);
});

test('exposure by zone: none at the wall, the suburb, the forest and the port; weak in Ashgrove, middle at the metro and the base, strong at the point zero', () => {
  for (const zone of ['1N.1', '1N.2', '1N.5', '1N.6']) assert.deepEqual(expo(at(zone)), {level: null, area: null, shelter: null}, zone);
  assert.equal(expo(TOWN).level, 'faible');
  assert.equal(expo(spot(R.areas[1])).area, 'metro');
  assert.equal(expo(BASE).area, 'base');
  assert.deepEqual(expo(CRATER), {level: 'forte', area: 'point-zero', shelter: null});
  assert.equal(expo(CRATER, 'verdant').level, null);
  // No shelter stands inside the point zero, and a shelter placed there would not count.
  for (const s of R.shelters.list) assert.notEqual(expo(spot(s)).area, 'point-zero');
});

test('the gauge by level and time: slow and capped under the first tier in Ashgrove; unstable camouflage past the half at the base, never full', () => {
  const fresh = C.createIslesGrayhavenContaminationV1();
  const town = stay(fresh, TOWN, 3600);
  assert.equal(town.state.gauge, R.levels.faible.cap);
  assert.deepEqual(town.state.tiers, []);
  assert.equal(town.healthLoss, 0);
  assert.ok(Math.abs(stay(fresh, TOWN, 60).state.gauge - 60 * R.levels.faible.gainPerSecond) < 1e-9);
  const base = stay(fresh, BASE, 3600);
  assert.equal(base.state.gauge, R.levels.moyenne.cap);
  assert.deepEqual(base.state.tiers, ['camouflage-instable']);
  assert.ok(base.last.cloakUnstable && !base.last.biomaskScrambled && !base.last.cloakDown && base.healthLoss === 0);
  const half = Math.ceil(0.5 / R.levels.moyenne.gainPerSecond);
  assert.ok(!stay(fresh, BASE, half - 2).last.cloakUnstable && stay(fresh, BASE, half + 1).last.cloakUnstable);
  assert.deepEqual(base.events.filter(e => e.type === 'tier').map(e => [e.tier, e.on]), [['camouflage-instable', true]]);
  assert.match(base.events[0].text, /base de relevés, contamination moyenne/);
});

test('the point zero: scrambled biomask from the half, health lost when full; stepping down to the base lets the gauge fall back to its cap', () => {
  const fresh = C.createIslesGrayhavenContaminationV1();
  const full = Math.ceil(1 / R.levels.forte.gainPerSecond);
  const mid = stay(fresh, CRATER, Math.ceil(full / 2) + 1);
  assert.ok(mid.last.biomaskScrambled && mid.last.cloakUnstable && !mid.last.cloakDown && mid.healthLoss === 0);
  const top = stay(fresh, CRATER, full + 10);
  assert.equal(top.state.gauge, 1);
  assert.ok(top.last.cloakDown && top.last.biomaskScrambled);
  assert.ok(top.healthLoss > 0 && top.last.healthLoss === R.tiers.at(-1).effects.healthPerSecond);
  const down = stay(top.state, BASE, 5);
  assert.ok(down.state.gauge < 1 && down.state.gauge >= R.levels.moyenne.cap);
  assert.ok(!down.last.biomaskScrambled && down.last.healthLoss === 0);
  assert.equal(stay(top.state, BASE, 600).state.gauge, R.levels.moyenne.cap);
});

test('decontamination: the gauge falls out of the areas, faster in a shelter of Benedict, at once in the lock of the wall, by a quarter with the water of Agnès', () => {
  const dirty = {...C.createIslesGrayhavenContaminationV1(), gauge: 0.9};
  const out = stay(dirty, SUBURB, 10);
  assert.ok(Math.abs(out.state.gauge - (0.9 - 10 * R.decay.outsidePerSecond)) < 1e-9);
  assert.equal(stay(dirty, SUBURB, 600).state.gauge, 0);
  const shelter = R.shelters.list.find(s => expo(spot(s)).level !== null);
  const inside = stay(dirty, spot(shelter), 10);
  assert.ok(Math.abs(inside.state.gauge - (0.9 - 10 * R.decay.shelterPerSecond)) < 1e-9);
  assert.equal(inside.events.filter(e => e.type === 'shelter').length, 1);
  assert.equal(C.islesGrayhavenSheltersV1(R, zoneAt, [shelter.id]).filter(s => s.found).length, 1);
  // The lock: G held for its seconds; letting go starts again.
  const lock = spot(R.decon), more = {hunter: lock, zoneAt, interactHeld: true};
  const almost = stay(dirty, lock, R.decon.seconds - 1, more);
  assert.ok(almost.state.gauge > 0.5 && almost.last.near.id === 'decon' && almost.last.near.progress < 1);
  assert.equal(stay(almost.state, lock, 1, {...more, interactHeld: false}).state.decon, 0);
  const washed = stay(almost.state, lock, 1, more);
  assert.equal(washed.state.gauge, 0);
  assert.ok(washed.events.some(e => e.type === 'decon'));
  // The water: only once Agnès knows the hunter (I-GH-02), once a game day.
  const door = spot(R.water), ctx = {exposure: expo(door), dt: 0, hunter: door, zoneAt, interact: true, day: 4};
  assert.equal(C.stepIslesGrayhavenContaminationV1(R, dirty, ctx).state.gauge, 0.9);
  const drunk = C.stepIslesGrayhavenContaminationV1(R, dirty, {...ctx, flags: ['agnesKnown']});
  assert.ok(Math.abs(drunk.state.gauge - 0.65) < 1e-9);
  assert.equal(C.stepIslesGrayhavenContaminationV1(R, drunk.state, {...ctx, flags: ['agnesKnown']}).near, null);
  assert.ok(C.stepIslesGrayhavenContaminationV1(R, drunk.state, {...ctx, flags: ['agnesKnown'], day: 5}).state.gauge < 0.41);
});

test('protections: a sealed suit stops everything, a makeshift mask a part, the biomask a little; people lose health by what reaches them', () => {
  assert.equal(C.islesGrayhavenProtectionV1(R, ['tenue-etanche']), 0);
  assert.equal(C.islesGrayhavenProtectionV1(R, []), 1);
  assert.equal(C.islesGrayhavenProtectionV1(R, ['biomask', 'biomask', 'inconnu']), 1 - R.protections.biomask.blocks);
  assert.equal(C.islesGrayhavenProtectionV1(R, ['tenue-etanche', 'biomask']), 0);
  const fresh = C.createIslesGrayhavenContaminationV1();
  const bare = stay(fresh, CRATER, 20).state.gauge, masked = stay(fresh, CRATER, 20, {worn: ['biomask']}).state.gauge;
  assert.ok(Math.abs(masked - bare * (1 - R.protections.biomask.blocks)) < 1e-9);
  assert.equal(stay(fresh, CRATER, 20, {worn: ['tenue-etanche']}).state.gauge, 0);
  const crater = expo(CRATER);
  for (const type of ['argos', 'synthetique-wy', 'securite-wy']) assert.equal(C.islesGrayhavenNpcHealthLossV1(R, type, crater), 0, type);
  const scavenger = C.islesGrayhavenNpcHealthLossV1(R, 'charognard', crater), bareLoss = C.islesGrayhavenNpcHealthLossV1(R, 'reste', crater);
  assert.ok(scavenger > 0 && scavenger < bareLoss && bareLoss === R.npc.healthPerSecondAtFull);
  assert.equal(C.islesGrayhavenNpcHealthLossV1(R, 'charognard', expo(SUBURB)), 0);
  assert.ok(C.islesGrayhavenNpcHealthLossV1(R, 'charognard', expo(TOWN)) < scavenger);
});

test('the unstable camouflage shows the hunter a part of each period, the same at the same second; the HUD line', () => {
  let shown = 0;
  for (let t = 0; t < 320; t++) if (C.islesGrayhavenCloakShowsV1(R, t / 10, 7)) shown++;
  assert.ok(Math.abs(shown / 320 - R.flicker.visibleSeconds / R.flicker.periodSeconds) < 0.03);
  assert.equal(C.islesGrayhavenCloakShowsV1(R, 12.3, 7), C.islesGrayhavenCloakShowsV1(R, 12.3, 7));
  assert.ok(Array.from({length: 40}, (_, i) => C.islesGrayhavenCloakShowsV1(R, 0.2, i * 97)).some(v => !v));
  assert.equal(C.islesGrayhavenGaugeTextV1(R, 0.523), 'Contamination 52 %');
  assert.equal(C.islesGrayhavenGaugeTextV1(R, 7), 'Contamination 100 %');
  assert.deepEqual(C.islesGrayhavenEffectsV1(R, 0.6, null).tiers, ['camouflage-instable']);
});

test('step B: the scrambled biomask drops its visions by moments, blurs the HUD, and is blind at full gauge', () => {
  const view = more => C.islesGrayhavenBiomaskViewV1(R, {scrambled: false, blind: false, maskWorn: true, seconds: 0, ...more});
  assert.deepEqual(view({}), {visionOn: true, glitch: 0, minimap: true});
  assert.deepEqual(view({blind: true}), {visionOn: false, glitch: R.scramble.blindGlitch, minimap: false});
  assert.deepEqual(view({maskWorn: false, scrambled: true}), {visionOn: false, glitch: 0, minimap: true}, 'sans masque, rien à brouiller');
  let on = 0, periods = 0;
  for (let t = 0; t < 400; t += R.scramble.cycleSeconds) { const v = view({scrambled: true, seconds: t + 0.01}); periods++; if (v.visionOn) on++; assert.equal(v.glitch, R.scramble.glitch); }
  assert.ok(Math.abs(on / periods - R.scramble.onShare) < 0.15, 'part des visions tenues : ' + (on / periods).toFixed(2));
  // Deterministic, and steady within a period.
  assert.equal(view({scrambled: true, seconds: 5.1}).visionOn, view({scrambled: true, seconds: 5.1}).visionOn);
  const start = Math.floor(5 / R.scramble.cycleSeconds) * R.scramble.cycleSeconds;
  assert.equal(view({scrambled: true, seconds: start + 0.01}).visionOn, view({scrambled: true, seconds: start + R.scramble.cycleSeconds - 0.01}).visionOn);
  // The tier that scrambles is the one of the data.
  assert.ok(R.tiers.some(tier => tier.effects.biomaskScrambled && tier.id === 'biomask-brouille'));
});
