import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
  export * from './app/game/spee/spaceDrive';
  export * from './app/game/spee/spaceSight';
  export * from './app/game/spee/starflight';
  export {starScene} from './app/game/spee/starflight';
  export {identified,sightBody,sweepSystem,validCharts,SIGHT_LIMIT} from './app/game/spee/galaxyRoutes';
  export {departSystem,drive,navigate,startVoyage} from './app/game/spee/navigation';
  export {newSpace,helm,speed,validSpace} from './app/game/spee/space';
  export {voyageInfo,voyageCommand,stepVoyage,validVoyage,setVoyageTarget} from './app/game/spee/voyage';
  export {position,BODY} from './app/game/spee/solar';
  export {START_JD} from './app/game/spee/physics';`}, bundle: true, format: 'esm', platform: 'node', write: false});
const s = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {driveTuning: tune, START_JD: jd0} = s;
const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: false};
const F = {x: 0, y: 0, z: -1}, U = {x: 0, y: 1, z: 0}, len = v => Math.hypot(v.x, v.y, v.z), copy = v => JSON.parse(JSON.stringify(v));
const minus = (a, b) => ({x: a.x - b.x, y: a.y - b.y, z: a.z - b.z}), scale = (a, k) => ({x: a.x * k, y: a.y * k, z: a.z * k});
const hold = (v, c, seconds, forward = F) => { for (let i = 0; i < seconds * 20; i++) v = s.cruiseVelocity(v, forward, U, {...idle, ...c}, .05); return v; };
/** In a system, at rest on the threshold of its port of entry. */
function out(id = 'system-nivalis') {
  const log = s.newSpace({lat: 43.7, lon: 7.4});
  log.free = true;
  assert.ok(s.departSystem(log, id, jd0));
  for (let i = 0; i < 400 && log.interstellar.leg; i++) s.navigate(log, idle, .05, jd0);
  assert.equal(log.interstellar.mode, 'coast');
  return log;
}
const facing = (f, id) => { const d = minus(s.starScene(f).relative(id), f.position), n = scale(d, 1 / len(d)), side = Math.abs(n.y) > .9 ? {x: 1, y: 0, z: 0} : U,
  r = {x: n.y * side.z - n.z * side.y, y: n.z * side.x - n.x * side.z, z: n.x * side.y - n.y * side.x}, k = 1 / len(r), q = scale(r, k);
  f.forward = n; f.up = {x: q.y * n.z - q.z * n.y, y: q.z * n.x - q.x * n.z, z: q.x * n.y - q.y * n.x}; };

test('three speeds: cruise at 366 u/s, full thrust at 2678 u/s, and the ship keeps its way when the hands rest', () => {
  assert.equal(tune.cruise, 366); assert.equal(tune.boost, 2678);
  const cruise = hold({x: 0, y: 0, z: 0}, {forward: 1}, 6), boost = hold(cruise, {forward: 1, sprint: true}, 8);
  assert.ok(Math.abs(len(cruise) - 366) < .5); assert.ok(Math.abs(len(boost) - 2678) < 1);
  assert.ok(Math.abs(len(hold({x: 0, y: 0, z: 0}, {sprint: true}, 8)) - 2678) < 1, 'Shift alone is enough');
  assert.ok(Math.abs(len(hold(boost, {}, 6)) - 366) < 1, 'without boost it falls back to cruise');
  assert.ok(Math.abs(len(hold({x: 0, y: 0, z: -120}, {}, 6)) - 120) < 1);
  assert.ok(hold(boost, {forward: -1}, 6).z > 0, 'S stops then backs');
});

test('the course follows the nose', () => {
  const turned = hold({x: 0, y: 0, z: -366}, {forward: 1}, 6, {x: 1, y: 0, z: 0});
  assert.ok(turned.x > 360 && Math.abs(turned.z) < 1);
  const side = hold({x: 0, y: 0, z: 0}, {right: 1, lift: 1}, 4);
  assert.ok(Math.abs(len(side) - tune.side) < 1);
});

test('distances read in u, ks and Mks, times from seconds to years', () => {
  const plain = n => s.units(n).replace(/\s/g, ' ');
  assert.equal(plain(842.4), '842 u'); assert.equal(plain(9400), '9 400 u'); assert.equal(plain(12400), '12,4 ks');
  assert.equal(plain(384400000), '384 400 ks'); assert.equal(plain(1.496e11), '149,6 Mks'); assert.equal(plain(4.5e12), '4 500 Mks');
  assert.equal(s.duration(12.4), '12 s'); assert.equal(s.duration(125), '2 min 05'); assert.equal(s.duration(7500), '2 h 05');
  assert.equal(s.duration(200000), '2 j 7 h'); assert.equal(s.duration(1e9), '31 ans'); assert.equal(s.duration(null), '—');
});

test('the reticle names the disc under the nose, gives its range from the ground and the time at this speed', () => {
  const all = [
    {id: 'a', kind: 'planet', name: 'Kelva', known: false, radius: 6e6, offset: {x: 0, y: 1e6, z: -5e7}},
    {id: 'b', kind: 'moon', name: 'Ona', known: true, radius: 1e6, offset: {x: 0, y: 0, z: -9e8}},
    {id: 'c', kind: 'planet', name: 'Loin', known: true, radius: 6e6, offset: {x: 5e8, y: 0, z: -5e8}}];
  const seen = s.sightAlong(F, 2678, false, all);
  assert.equal(seen.id, 'a'); assert.equal(s.calledAs(seen), 'Planète inconnue');
  assert.ok(Math.abs(seen.rangeM - 4.401e7) < 1e4); assert.ok(Math.abs(seen.eta - seen.rangeM / 2678) / seen.eta < .01);
  assert.equal(s.sightAlong(F, 0, false, all).eta, null, 'no time without speed');
  assert.equal(s.sightAlong({x: 0, y: 1, z: 0}, 10, false, all), null);
  assert.equal(s.calledAs({...all[1]}), 'Ona');
});

test('the drive crosses a system, eases down and lets go near the world it was pointed at', () => {
  for (const id of ['system-nivalis', 'system-vardos']) {
    const log = out(id), f = log.interstellar, {system} = s.starScene(f);
    const goal = system.bodies.filter(b => b.kind === 'planet' && b.id !== f.anchor).at(-1);
    // Above the plane of the orbits, nothing stands on the way.
    f.position = {x: 0, y: 6e10, z: 0}; facing(f, goal.id); s.starTarget(f, goal.id);
    assert.ok(s.starCommand(f, 'boost'), f.warning);
    const sight = s.outlook(log, jd0).sight;
    let t = 0, top = 0, guess = null;
    while (f.mode === 'boost' && t < 90) {
      s.navigate(log, idle, .05, jd0); t += .05;
      const v = len(f.velocity); top = Math.max(top, v);
      assert.ok(v <= tune.pulse.cap * 1.001);
      if (guess === null && t > 6) { assert.ok(s.validStarFlight(copy(f))); guess = t + s.outlook(log, jd0).sight.eta; }
    }
    assert.equal(sight.id, goal.id);
    assert.equal(f.anchor, goal.id, id + ' ' + f.warning); assert.match(f.warning, /^Approche/);
    assert.ok(t > 6 && t < 60, id + ' en ' + t); assert.ok(top > 1e9);
    assert.ok(Math.abs(guess - t) < Math.max(4, t * .3), `annonce ${guess} pour ${t}`);
    const range = len(f.position) / goal.radius;
    assert.ok(range > 1.72 && range < 2.6, 'sortie à ' + range + ' rayons');
    assert.ok(Math.abs(len(f.velocity) - tune.cruise) < 1);
    assert.ok(s.identified(log, goal.id), 'an arrival names the world');
    assert.ok(s.starLanding(f)); assert.ok(s.validSpace(copy(log)));
  }
});

test('the drive refuses to start against a world, stops on demand and dies with its energy', () => {
  const log = out(), f = log.interstellar;
  f.position = {x: 0, y: 1100, z: 0}; facing(f, f.anchor); assert.equal(s.starCommand(f, 'boost'), false); assert.match(f.warning, /Masse trop proche/);
  const {system} = s.starScene(f), host = system.bodies.find(b => b.id === f.anchor).parentId;
  if (host) facing(f, host);
  f.forward = scale(f.forward, -1); assert.ok(s.starCommand(f, 'boost'), f.warning);
  for (let i = 0; i < 60; i++) s.navigate(log, idle, .05, jd0);
  assert.ok(len(f.velocity) > 1e5); assert.ok(s.starCommand(f, 'boost'));
  assert.equal(f.mode, 'coast'); assert.ok(Math.abs(len(f.velocity) - tune.cruise) < 1);
  f.charge = tune.pulse.least; assert.ok(s.starCommand(f, 'boost'));
  for (let i = 0; i < 100 && f.mode === 'boost'; i++) s.navigate(log, idle, .05, jd0);
  assert.equal(f.mode, 'coast'); assert.match(f.warning, /Énergie/);
  f.charge = tune.pulse.least - 1; assert.equal(s.starCommand(f, 'boost'), false);
});

test('a duel keeps its drifting flight', () => {
  const {interstellar: f} = out(), g = copy(f);
  s.stepStarflight(f, {...idle, forward: 1, sprint: true, duel: true}, 1); s.stepStarflight(g, {...idle, forward: 1, sprint: true}, 1);
  assert.ok(len(f.velocity) < 700); assert.ok(len(g.velocity) > 900);
});

test('a scan names what it reaches, once, for energy, and the names are saved', () => {
  const log = out(), f = log.interstellar, {system} = s.starScene(f), hidden = system.bodies.filter(b => !s.identified(log, b.id));
  assert.ok(hidden.length > 2); assert.ok(system.bodies.filter(b => b.kind === 'station').every(b => s.identified(log, b.id)));
  const charge = f.charge, found = s.sweepSystem(log);
  assert.ok(found > 0); assert.equal(f.charge, charge - tune.scan.cost);
  assert.equal(system.bodies.filter(b => !s.identified(log, b.id)).length, hidden.length - found);
  assert.equal(s.sweepSystem(log), 0); assert.match(f.warning, /Rien de nouveau/);
  assert.ok(s.validSpace(copy(log)));
  assert.equal(s.validCharts({...log.charts, sighted: ['nope']}), false);
  assert.equal(s.validCharts({...log.charts, sighted: [log.charts.sighted[0], log.charts.sighted[0]]}), false);
  f.charge = 1; assert.equal(s.sweepSystem(log), null);
});

test('in the home system the drive leaves orbit nose up, reaches the Moon and lets go', () => {
  const log = s.newSpace({lat: 43.7, lon: 7.4}); log.free = true;
  s.helm(log).pitch = 0; s.drive(log, 'boost', jd0); assert.ok(log.pulse && !log.voyage, 'nose level, it runs around the world');
  s.drive(log, 'boost', jd0); s.helm(log).pitch = .9; s.drive(log, 'boost', jd0);
  assert.equal(log.voyage?.mode, 'boost'); assert.ok(s.validSpace(copy(log)));
  const v = log.voyage, to = () => minus(s.position('moon', jd), v.position); let jd = jd0, t = 0;
  for (; t < 3; t += .05) { s.navigate(log, idle, .05, jd); jd += .05 / 86400; }
  assert.ok(s.setVoyageTarget(v, 'moon'));
  const n = scale(to(), 1 / len(to())), r = {x: n.y, y: -n.x, z: 0}, k = Math.hypot(r.x, r.y), q = scale(r, 1 / k);
  v.forward = n; v.up = {x: q.y * n.z, y: -q.x * n.z, z: q.x * n.y - q.y * n.x};
  for (; t < 60 && log.voyage?.mode === 'boost'; t += .05) { s.navigate(log, idle, .05, jd); jd += .05 / 86400; }
  assert.ok(t < 40, 'en ' + t); assert.equal((log.voyage?.reference ?? log.body), 'moon', log.voyage?.warning);
  assert.ok(s.validSpace(copy(log)));
});

test('near a world, full thrust passes 2678 u/s and no further', () => {
  const log = s.newSpace({lat: 0, lon: 0}); log.free = true;
  for (let i = 0; i < 200; i++) s.navigate(log, {...idle, forward: 1, sprint: true}, .05, jd0);
  assert.ok(Math.abs(s.speed(s.helm(log)) - 2678) < 2);
});
