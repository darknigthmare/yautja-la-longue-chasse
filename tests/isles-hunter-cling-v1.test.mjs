import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterClingV1";\nexport * from "./app/game/isles/islesTransportV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const C = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesHunterClingV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const DT = 0.1, SPECS = living.transports;
/** A vehicle of the living world's data, heading east at a speed. */
const vehicle = (kind, more = {}) => ({id: kind + '#1', lineId: kind, kind, cls: SPECS[kind].class, x: 100, y: 0, z: 100, yaw: Math.PI / 2, speed: 0, stopped: false, stopId: null, nextStopId: 's',
  length: SPECS[kind].length, width: SPECS[kind].width, height: SPECS[kind].height, reverse: false, ...more});
const beside = (v, more = {}) => ({x: v.x, y: v.y + v.height, z: v.z, vx: 0, vz: 0, ...more});
const never = () => 1, always = () => 0;
const grab = (v, anchor, hunter = beside(v), random = never) => C.grabIslesHunterClingV1(rules, v, hunter, {anchor, random});
const calm = {dt: DT, cloaked: true, raining: false, healthShare: 1, groundY: 0};
/** Rides a vehicle at a constant speed for some seconds. */
function ride(state, v, seconds, more = {}) {
  const events = []; let out = null;
  for (let i = 0; i < Math.round(seconds / DT) && state; i++) { out = C.stepIslesHunterClingV1(rules, state, v, v, {...calm, ...more}); state = out.state; events.push(...out.events); }
  return {state, events, out};
}

test('every family of transport of the living world offers holds, and none is a seat', () => {
  for (const [kind, spec] of Object.entries(SPECS)) assert.ok(C.islesHunterClingAnchorsV1(rules, vehicle(kind)).length > 0, kind + ' (' + spec.class + ')');
  assert.deepEqual(Object.keys(rules.anchors).sort(), ['dessous', 'flanc', 'toit']);
  for (const spec of Object.values(rules.anchors)) assert.doesNotMatch(spec.pose + spec.label, /assis|siège/i);
  assert.ok(C.islesHunterClingAnchorsV1(rules, vehicle('camion')).includes('dessous'));
  assert.ok(!C.islesHunterClingAnchorsV1(rules, vehicle('pickup')).includes('dessous'), 'trop bas pour se glisser dessous');
  assert.deepEqual(C.islesHunterClingAnchorsV1(rules, vehicle('helicoptere')), ['dessous'], 'le patin');
  assert.ok(!C.islesHunterClingAnchorsV1(rules, vehicle('ferry')).includes('dessous'));
});

test('the body is on the roof, against the flank or under the chassis, and follows the vehicle', () => {
  const v = vehicle('bus');
  const roof = C.islesHunterClingPointV1(rules, v, {anchor: 'toit', along: 2, side: 1});
  assert.ok(Math.abs(roof.x - 102) < 1e-9 && Math.abs(roof.z - 100) < 1e-9, 'vers l’avant d’un bus tourné vers l’est');
  assert.equal(roof.y, v.height);
  assert.ok(C.islesVehicleDeckV1(v, roof.x, roof.z).inside);
  const flank = C.islesHunterClingPointV1(rules, v, {anchor: 'flanc', along: 0, side: 1}), other = C.islesHunterClingPointV1(rules, v, {anchor: 'flanc', along: 0, side: -1});
  assert.ok(Math.abs(Math.abs(flank.z - v.z) - v.width / 2) < 1e-9);
  assert.ok(Math.abs(flank.z + other.z - 2 * v.z) < 1e-9, 'un flanc de chaque côté');
  assert.ok(flank.y > 0 && flank.y < v.height);
  assert.equal(C.islesHunterClingPointV1(rules, v, {anchor: 'dessous', along: 0, side: 1}).y, rules.underClearance);
  assert.ok(C.islesHunterClingPointV1(rules, v, {anchor: 'toit', along: 999, side: 1}).x <= v.x + v.length / 2 + 1e-9);
  const moved = C.islesHunterClingPointV1(rules, {...v, x: 150, yaw: 0}, {anchor: 'toit', along: 2, side: 1});
  assert.ok(Math.abs(moved.x - 150) < 1e-9 && Math.abs(moved.z - 102) < 1e-9);
});

test('a hold is taken within reach and at a matching speed', () => {
  const v = vehicle('bus');
  const out = grab(v, 'toit');
  assert.ok(out.accepted);
  assert.equal(out.state.grip, 1 - rules.grab.gripCost);
  assert.equal(out.noiseMeters, rules.grab.noiseMeters);
  assert.equal(grab(v, 'toit', beside(v, {z: v.z + v.width / 2 + rules.grab.reachMeters + 5})).accepted, false);
  assert.equal(grab(vehicle('ferry'), 'dessous').accepted, false);
  const fast = vehicle('bus', {speed: rules.grab.maxRelativeSpeed + 1});
  assert.equal(grab(fast, 'toit').accepted, false, 'il passe trop vite');
  assert.ok(grab(fast, 'toit', beside(fast, {vx: 5})).accepted, 'en courant avec lui');
  const auto = C.grabIslesHunterClingV1(rules, v, {x: v.x, y: 1.5, z: v.z + v.width / 2 + 0.5, vx: 0, vz: 0}, {random: never});
  assert.equal(auto.state.anchor, 'flanc', 'la prise la plus proche');
});

test('a small vehicle may feel the weight, a large one never', () => {
  assert.ok(grab(vehicle('pickup'), 'toit', undefined, always).noticed);
  assert.equal(grab(vehicle('pickup'), 'toit', undefined, never).noticed, false);
  assert.equal(grab(vehicle('train'), 'toit', undefined, always).noticed, false);
});

test('the grip wears with the hold, the speed, the jolts, the rain and the wounds, and comes back at a stop', () => {
  const v = vehicle('camion', {speed: SPECS.camion.speed});
  const left = (anchor, more, before = v, after = v) => C.stepIslesHunterClingV1(rules, grab(vehicle('camion'), anchor, beside(v, {y: anchor === 'dessous' ? 0.3 : anchor === 'flanc' ? 2 : v.height, z: anchor === 'flanc' ? v.z + v.width / 2 : v.z})).state, before, after, {...calm, ...more}).state.grip;
  assert.ok(left('toit') > left('flanc') && left('flanc') > left('dessous'), 'le toit tient le mieux, le dessous le moins');
  assert.ok(left('toit', {raining: true}) < left('toit'));
  assert.ok(left('toit', {healthShare: rules.grip.woundedBelow - 0.1}) < left('toit'));
  const slow = vehicle('camion', {speed: 2});
  assert.ok(left('toit', {}, slow, slow) > left('toit'), 'moins vite, moins d’usure');
  assert.ok(left('toit', {}, v, {...v, speed: v.speed - 5}) < left('toit', {}, {...v, speed: v.speed - 5}, {...v, speed: v.speed - 5}), 'un freinage sec secoue');
  assert.ok(left('toit', {}, v, {...v, yaw: v.yaw + 0.2}) < left('toit'), 'un virage aussi');
  const worn = {...grab(vehicle('camion'), 'toit').state, grip: 0.5};
  assert.ok(C.stepIslesHunterClingV1(rules, worn, v, {...v, speed: 0, stopped: true, stopId: 's'}, calm).state.grip > 0.5);
});

test('a grip worn out is a fall that hurts with the speed, and the warning comes first', () => {
  const v = vehicle('train', {speed: SPECS.train.speed});
  const out = ride(grab(vehicle('train'), 'toit').state, v, 600);
  assert.equal(out.state, null);
  assert.deepEqual(out.events, ['warn', 'fell']);
  assert.ok(out.out.fall.damage > 0);
  assert.equal(out.out.fall.revealSeconds, rules.fall.revealSeconds);
  assert.ok(Math.abs(out.out.fall.vx - v.speed) < 1e-9, 'il garde la vitesse du train');
  const state = grab(vehicle('camion'), 'toit').state, slow = vehicle('camion', {speed: rules.fall.safeSpeed}), quick = vehicle('camion', {speed: rules.fall.safeSpeed + 10});
  assert.equal(C.islesHunterClingFallV1(rules, state, slow, 0, false).damage, 0);
  assert.equal(C.islesHunterClingFallV1(rules, state, quick, 0, false).damage, 10 * rules.fall.damagePerSpeed);
  assert.ok(C.islesHunterClingFallV1(rules, state, slow, rules.fall.safeHeight + 20, false).damage > 0, 'la hauteur compte : téléphérique, hélicoptère');
  assert.equal(C.islesHunterClingFallV1(rules, {...state, anchor: 'dessous'}, quick, 0, false).damage, 10 * rules.fall.damagePerSpeed + rules.fall.underDamage, 'lâcher dessous, c’est passer sous les roues');
});

test('letting go by choice is a leap, lighter than a fall and silent', () => {
  const v = vehicle('camion', {speed: rules.fall.safeSpeed + 10}), state = grab(vehicle('camion'), 'toit').state;
  const out = C.stepIslesHunterClingV1(rules, state, v, v, {...calm, groundY: v.height, release: true});
  assert.equal(out.state, null);
  assert.equal(out.fall.damage, Math.round(10 * rules.fall.damagePerSpeed * rules.fall.releaseFactor));
  assert.deepEqual([out.fall.revealSeconds, out.fall.noiseMeters], [0, 0]);
  const gone = C.stepIslesHunterClingV1(rules, state, v, null, calm);
  assert.deepEqual(gone.events, ['lost']);
  assert.equal(gone.state, null);
});

test('the hunter moves from one hold to another, which costs grip and takes a moment', () => {
  const v = vehicle('camion', {speed: 5}), state = grab(vehicle('camion'), 'toit').state;
  const started = C.stepIslesHunterClingV1(rules, state, v, v, {...calm, shiftTo: 'dessous'});
  assert.equal(started.state.anchor, 'toit');
  assert.ok(started.state.shifting);
  assert.ok(started.state.grip < state.grip - rules.shift.gripCost + 1e-9);
  const done = ride(started.state, v, rules.shift.seconds + DT);
  assert.equal(done.state.anchor, 'dessous');
  assert.ok(done.events.includes('shifted'));
  const refused = C.stepIslesHunterClingV1(rules, state, vehicle('ferry', {id: state.vehicleId}), vehicle('ferry', {id: state.vehicleId}), {...calm, shiftTo: 'dessous'});
  assert.equal(refused.state.shifting, null, 'un ferry n’a pas de dessous');
});

test('the underside hides best, the cloak hides more, speed and stops less', () => {
  const v = vehicle('train', {speed: 5});
  const seen = (anchor, cloaked, at = v) => C.islesHunterClingExposureV1(rules, {...grab(vehicle('train'), 'toit').state, anchor}, at, cloaked);
  assert.ok(seen('toit', false) > seen('flanc', false) && seen('flanc', false) > seen('dessous', false));
  for (const anchor of Object.keys(rules.anchors)) assert.ok(seen(anchor, true) < seen(anchor, false));
  const fast = vehicle('train', {speed: rules.cloak.shimmerSpeed});
  assert.equal(seen('toit', true, fast), Math.min(1, rules.anchors.toit.cloakedExposure * rules.cloak.shimmerFactor));
  assert.equal(seen('toit', false, fast), seen('toit', false), 'sans voile, la vitesse ne change rien');
  const stop = vehicle('train', {stopped: true, stopId: 's'});
  assert.ok(seen('flanc', true, stop) > seen('flanc', true));
  assert.ok(seen('toit', false, stop) <= 1);
});
