import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './spaceFinds'; export * from './spaceFindsSession'; export * from './starflight';
    export * from './starCatalog'; export {edgeOf, outlook} from './spaceSight'; export {newVoyage} from './voyage'; export {START_JD} from './physics';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {STAR_SYSTEMS, START_JD, V, add, dot, mul, norm, sub, unit, FINDS_KEY, FINDS_KEPT, SpaceFindSession, aimedAt, findTuning, lodeRocks, newFindRegister, pulseSignal, readFindRegister, rockYield, rocksAround, signalHere, validStarFlight, starCommand} = api;
const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: false}, dt = 1 / 60;
const memory = (raw = null) => ({raw, getItem() { return this.raw; }, setItem(k, t) { assert.equal(k, FINDS_KEY); this.raw = t; }});
const all = () => 99;

/** A ship set down in free flight beside a body of the catalogue. */
function beside(kind, skiff = true, skip = 0) {
  for (const s of STAR_SYSTEMS) for (const b of s.bodies) {
    if (b.kind !== kind || skip-- > 0) continue;
    const v = api.newVoyage({lat: 43.72, lon: 7.42, heading: 1.55, altitude: 408000, east: 28, north: 0, up: 0, pitch: .1}, START_JD, skiff);
    v.charge = 100;
    const f = api.newStarflight(v, s.id);
    api.stepStarflight(f, idle, 8);
    if (f.anchor !== b.id) { f.charge = 100; api.starTarget(f, b.id); assert.ok(starCommand(f, 'jump'), f.warning); for (let i = 0; i < 900 && f.leg; i++) api.stepStarflight(f, idle, dt); }
    assert.equal(f.anchor, b.id); f.velocity = V(); f.charge = 50;
    return f;
  }
}
/** The first place around where rocks drift. */
function swarm(f) {
  const start = f.position, out = unit(start);
  for (let i = 0; i < 400; i++) {
    f.position = add(start, out, i * 9000);
    const rocks = rocksAround(f);
    if (rocks.length > 6) return rocks;
  }
  assert.fail('no rock near ' + f.anchor);
}
const face = (f, at) => { f.forward = unit(sub(at, f.position)); f.up = unit(api.cross(Math.abs(f.forward.y) > .9 ? V(1) : V(0, 1), f.forward)); };

test('the same place holds the same rocks, and a belt is the thickest', () => {
  const belt = beside('asteroid-belt'), rocks = swarm(belt);
  assert.deepEqual(rocksAround(belt), rocks);
  assert.equal(new Set(rocks.map(r => r.id)).size, rocks.length);
  const mean = kind => { const f = beside(kind), start = f.position, out = unit(start); let n = 0; for (let i = 0; i < 60; i++) { f.position = add(start, out, i * 9000); n += rocksAround(f).length; } return n; };
  const planet = mean('planet'), thick = mean('asteroid-belt');
  assert.ok(planet > 0 && thick > planet * 2, thick + ' > ' + planet);
  assert.ok(rocks.length <= findTuning.rocks.most);
});
test('no rock inside a world, near a dock, or at great speed', () => {
  const planet = beside('planet'), body = STAR_SYSTEMS.flatMap(s => s.bodies).find(b => b.id === planet.anchor);
  planet.position = mul(unit(planet.position), body.radius * 1.045);
  for (const r of rocksAround(planet)) assert.ok(norm(r.at) >= body.radius * findTuning.rocks.clearGround);
  const port = beside('station');
  for (const r of rocksAround(port)) assert.ok(norm(r.at) >= findTuning.rocks.clearStationM);
  const f = beside('asteroid-belt'); swarm(f);
  f.velocity = V(20000); assert.equal(rocksAround(f).length, 0);
});
test('fire breaks the rock ahead: energy, parts, and it stays broken', () => {
  const f = beside('asteroid-belt'), s = new SpaceFindSession(memory()), rock = swarm(f).find(r => r.radius >= findTuning.rocks.materialM);
  assert.ok(rock);
  f.position = add(rock.at, unit(sub(f.position, rock.at)), rock.radius + 300); face(f, rock.at);
  let bag, shots = 0;
  for (let i = 0; i < 900 && !bag; i++) { s.step(f, true, dt, b => { bag = b; return Object.values(b).reduce((n, v) => n + v, 0); }); shots += s.drain().filter(c => c.type === 'shot').length; f.velocity = V(); }
  assert.ok(bag, 'broken'); assert.ok(shots >= rock.hull);
  assert.ok(Object.values(bag).some(n => n > 0));
  assert.ok(Math.abs(f.charge - Math.min(100, 50 + rockYield(rock).charge)) < 12 && f.charge > 50);
  s.step(f, false, dt, all);
  assert.ok(!s.scene(f).rocks.some(r => r.id === rock.id));
  assert.match(s.readout(f).note.text, /Énergie \+\d/);
  assert.ok(validStarFlight(structuredClone(f)));
});
test('a rock ahead pushes the skiff back; the mother ship grinds it', () => {
  for (const skiff of [true, false]) {
    const f = beside('asteroid-belt', skiff), s = new SpaceFindSession(memory()), rock = swarm(f)[0];
    const way = unit(sub(f.position, rock.at)); f.position = add(rock.at, way, rock.radius * .5); f.velocity = mul(way, -300);
    s.step(f, false, dt, all);
    const cues = s.drain().map(c => c.type);
    if (skiff) { assert.ok(norm(sub(f.position, rock.at)) >= rock.radius * .9); assert.ok(dot(f.velocity, way) >= 0); assert.ok(cues.includes('hurt')); }
    else assert.ok(cues.includes('broken') && !s.scene(f).rocks.some(r => r.id === rock.id));
  }
});
/** A flight whose place holds this kind of signal, and the day it does. */
function heard(kind) {
  for (let skip = 0; skip < 6; skip++) {
    const f = beside('planet', true, skip);
    for (let day = 0; day < 40; day++) { const n = signalHere(f, 2451000.5 + day, []); if (n?.kind === kind) return {f, jd: 2451000.5 + day}; }
  }
  assert.fail(kind);
}
test('the scan hears each kind of signal, always in reach and never in the ground', () => {
  for (const kind of api.findKinds) {
    const {f, jd} = heard(kind), n = signalHere(f, jd, []), body = STAR_SYSTEMS.flatMap(s => s.bodies).find(b => b.id === f.anchor), d = norm(sub(n.at, f.position));
    assert.ok(d >= findTuning.signal.nearM - 1 && d <= findTuning.signal.farM + 1);
    assert.ok(norm(n.at) > body.radius);
    assert.deepEqual(signalHere(f, jd, []), n);
    assert.equal(signalHere(f, jd, [n.key]), null, 'answered once');
  }
});
test('a wreck is searched, then erased; the log keeps both', () => {
  const {f, jd} = heard('wreck'), store = memory(), s = new SpaceFindSession(store);
  assert.ok(s.listen(f, jd)); assert.ok(!s.act(f), 'too far');
  assert.equal(s.sighted(f)[0].name, 'Appel de détresse');
  const at = s.find.at; f.position = add(at, unit(sub(f.position, at)), 150); face(f, at); f.velocity = V();
  let bag;
  const go = (fire, n) => { for (let i = 0; i < n; i++) s.step(f, fire, dt, b => { bag = b; return 9; }); };
  go(true, 200); assert.ok(!s.find.erased, 'searched first');
  assert.ok(s.act(f)); go(false, 260);
  assert.deepEqual(bag, findTuning.kinds.wreck.bag); assert.ok(s.find.done); assert.equal(s.sighted(f)[0].name, 'Épave d’éclaireur');
  go(true, 300); assert.ok(s.find.erased); assert.ok(!s.sighted(f).some(b => b.kind === 'signal'));
  assert.equal(s.register.counts.wreck, 1); assert.equal(s.register.erased, 1);
  assert.ok(s.persist()); const again = new SpaceFindSession(store);
  assert.deepEqual(again.register, s.register); assert.ok(!again.listen(f, jd), 'nothing more today');
});
test('both ships can reach what they touch: a wide hull is no obstacle', () => {
  for (const kind of ['wreck', 'capsule', 'kin']) for (const skiff of [true, false]) {
    const {f, jd} = heard(kind), s = new SpaceFindSession(memory());
    f.skiff = skiff; s.listen(f, jd); f.position = add(s.find.at, V(0, 1), 5); f.velocity = V();
    s.step(f, false, dt, all); assert.ok(s.reach(f), kind + ' ' + skiff);
  }
});
test('leaving the wreck stops the search; a fast ship cannot start it', () => {
  const {f, jd} = heard('wreck'), s = new SpaceFindSession(memory());
  s.listen(f, jd); const at = s.find.at; f.position = add(at, V(0, 1), 90); f.velocity = V(300);
  assert.ok(s.act(f)); assert.equal(s.find.work, 0);
  f.velocity = V(); s.act(f); s.step(f, false, dt, all); assert.ok(s.find.work > 0);
  f.position = add(at, V(0, 1), 900); s.step(f, false, dt, all); assert.equal(s.find.work, 0); assert.ok(!s.find.done);
});
test('a stranger greeted gives energy and goes; a vein ends with its last rock', () => {
  const k = heard('kin'), s = new SpaceFindSession(memory());
  s.listen(k.f, k.jd); k.f.position = add(s.find.at, V(0, 1), 300); k.f.velocity = V(); k.f.charge = 20;
  s.act(k.f); for (let i = 0; i < 200; i++) s.step(k.f, false, dt, () => assert.fail('no parts'));
  assert.equal(k.f.charge, 20 + findTuning.kinds.kin.charge); assert.equal(s.register.counts.kin, 1);
  const l = heard('lode'), t = new SpaceFindSession(memory());
  t.listen(l.f, l.jd); const rocks = lodeRocks(t.find); assert.ok(rocks.every(r => r.material === 1));
  for (const r of rocks) { l.f.position = add(r.at, unit(sub(r.at, t.find.at)), r.radius + 60); face(l.f, r.at); for (let i = 0; i < 260 && (i < 1 || t.scene(l.f).rocks.some(o => o.id === r.id)); i++) { t.step(l.f, true, dt, all); l.f.position = add(r.at, unit(sub(r.at, t.find.at)), r.radius + 60); l.f.velocity = V(); } }
  assert.ok(t.find.done); assert.equal(t.register.counts.lode, 1);
});
test('a call heard at great speed waits a moment; leaving the drive leads to it', () => {
  const f = beside('planet'), s = new SpaceFindSession(memory());
  f.mode = 'boost'; let i = 0;
  for (; i < 60 * 240 && !s.offer; i++) { f.time += dt; s.step(f, false, dt, all); }
  assert.ok(s.offer, 'heard'); assert.ok(i / 60 > findTuning.signal.pulse.afterS); assert.ok(s.readout(f).offer.left > .9);
  f.mode = 'coast'; f.velocity = V(); s.step(f, false, dt, all);
  assert.equal(s.offer, null); assert.ok(Math.abs(norm(sub(s.find.at, f.position)) - findTuning.signal.pulse.aheadM) < 1);
  const t = new SpaceFindSession(memory()); f.mode = 'boost';
  for (let n = 0; n < 60 * 240 && !t.offer; n++) { f.time += dt; t.step(f, false, dt, all); }
  for (let n = 0; n < 60 * 12; n++) t.step(f, false, dt, all);
  assert.equal(t.offer, null); f.mode = 'coast'; t.step(f, false, dt, all); assert.equal(t.find, null);
  assert.ok(Array.from({length: 400}, (_, n) => pulseSignal(f, n)).filter(Boolean).length > 10);
});
test('the signal keeps its place when the ship counts from another world', () => {
  const {f, jd} = heard('capsule'), s = new SpaceFindSession(memory());
  s.listen(f, jd); s.step(f, false, dt, all);
  const {system, relative} = api.starScene(f), other = system.bodies.find(b => b.id !== f.anchor), gap = sub(s.find.at, f.position), shift = relative(other.id);
  f.position = sub(f.position, shift); f.anchor = other.id; s.step(f, false, dt, all);
  assert.ok(!s.find || norm(sub(sub(s.find.at, f.position), gap)) < 2);
});
test('the log refuses a foreign format and keeps it; its memory is bounded', () => {
  for (const raw of ['{', '{"version":2}', JSON.stringify({...newFindRegister(), more: 1}), JSON.stringify({...newFindRegister(), taken: ['a', 'a']})]) {
    assert.equal(readFindRegister(raw), null);
    const store = memory(raw), s = new SpaceFindSession(store); assert.ok(s.locked && s.warning); s.persist(); assert.equal(store.raw, raw);
  }
  const s = new SpaceFindSession(memory()); s.register = {...newFindRegister(), taken: Array.from({length: FINDS_KEPT}, (_, i) => 'k' + i)};
  s.count({kind: 'wreck', key: 'new'}); assert.equal(s.register.taken.length, FINDS_KEPT); assert.ok(readFindRegister(JSON.stringify(s.register)));
});
test('an arrow on the rim tells where to turn', () => {
  const at = (x, y, z) => api.edgeOf(V(0, 0, -1), V(0, 1), V(x, y, z));
  assert.ok(at(5, 0, 1).x > .4 && at(-5, 0, 1).x < -.4 && at(0, 5, 1).y > .2 && at(0, -5, 1).y < -.3);
  assert.ok(at(0, 0, 9).x >= 0 && Number.isFinite(at(0, 0, 9).turn));
});
test('the gun helps the hand but never turns back', () => {
  const f = beside('asteroid-belt'); f.position = V(1e5); f.forward = V(1);
  const r = (x, y) => ({at: V(1e5 + x, y), radius: 10});
  assert.ok(aimedAt(f, [r(800, 20)])); assert.equal(aimedAt(f, [r(800, 90)]), null); assert.equal(aimedAt(f, [r(-800, 0)]), null); assert.equal(aimedAt(f, [r(5000, 0)]), null);
  assert.equal(aimedAt(f, [r(1500, 0), r(700, 0)]).target.at.x, 1e5 + 700);
});
test('the closest rock is marked, but never becomes a course', () => {
  const f = beside('asteroid-belt'), rocks = swarm(f), s = new SpaceFindSession(memory()), r = rocks[0];
  f.position = add(r.at, V(0, 0, 1), r.radius + 300); face(f, r.at); s.step(f, false, dt, all);
  const [mark] = s.sighted(f), range = x => norm(sub(x.at, f.position)) - x.radius;
  assert.equal(mark.kind, 'rock'); assert.ok(Math.abs(norm(mark.offset) - mark.radius - Math.min(...rocksAround(f).map(range))) < 1);
  const view = api.outlook({interstellar: f}, START_JD, s.sighted(f));
  assert.ok(view.all.some(b => b.kind === 'rock')); assert.notEqual(view.sight?.kind, 'rock');
  f.mode = 'boost'; assert.ok(!s.sighted(f).some(b => b.kind === 'rock'), 'nothing to shoot at great speed');
});
test('seen from above the hull, the gun hits what lies under the ring', () => {
  const f = beside('asteroid-belt'); f.position = V(1e5); f.forward = V(0, 0, -1);
  const eye = V(0, 130, 650), under = {at: V(1e5, 130, -1100), radius: 20}, below = {at: V(1e5, 0, -1100), radius: 20};
  assert.equal(aimedAt(f, [under, below], eye).target, under); assert.equal(aimedAt(f, [below], eye), null);
  assert.equal(aimedAt(f, [below]).target, below, 'from the seat, straight ahead');
  assert.equal(aimedAt(f, [{at: V(1e5, 130, 300), radius: 20}], eye), null, 'between the camera and the ship');
});
test('on a narrow screen the high camera never puts a capsule out of reach', () => {
  const {f, jd} = heard('capsule'), s = new SpaceFindSession(memory()); s.listen(f, jd); f.forward = V(0, 0, -1); f.velocity = V();
  f.position = add(s.find.at, V(0, -1), 400); assert.ok(!s.reach(f)); s.eye = V(0, 400, 1780); assert.ok(s.reach(f));
  f.position = add(s.find.at, V(0, -1), 1500); assert.ok(!s.reach(f), 'still a real approach');
});

test('Le rayon minier naît au tube et la ressource ne quitte sa roche qu’à l’impact',()=>{
  const f=beside('asteroid-belt'),s=new SpaceFindSession(memory());
  const r=swarm(f).find(o=>o.radius>=findTuning.rocks.materialM);
  f.position=add(r.at,unit(sub(f.position,r.at)),r.radius+300);face(f,r.at);
  let payouts=0;
  const stow=()=>++payouts;
  for(let i=0;i<r.hull;i++){
    s.step(f,true,dt,stow);
    const bolt=s.scene(f).bolts[0];
    assert.equal(bolt.target,r.id);assert.ok(bolt.hit);
    const socket=norm(sub(bolt.from,f.position));
    assert.ok(socket>4&&socket<6);
    assert.ok(Math.abs(norm(sub(bolt.to,r.at))-r.radius)<.00001);
    const anchor=structuredClone(bolt.from);
    f.position=add(f.position,f.forward,2);
    s.step(f,false,bolt.left*.9,stow);
    assert.equal(payouts,0);
    assert.deepEqual(s.scene(f).bolts[0].from,anchor);
    s.step(f,false,findTuning.gun.everyS+.001,stow);
  }
  assert.equal(payouts,1);
  assert.ok(!s.scene(f).rocks.some(o=>o.id===r.id));
});

test('Une petite roche traverse le trajet en une seule image, la coque intercepte le contact',()=>{
  const f=beside('asteroid-belt'),s=new SpaceFindSession(memory());
  const rock=swarm(f).find(o=>o.radius<31);
  assert.ok(rock);
  const approach=unit(sub(f.position,rock.at));
  f.position=add(rock.at,approach,63);face(f,rock.at);f.velocity=mul(approach,-8100);
  s.step(f,false,dt,all);
  assert.ok(!s.takeKnocks().length);
  f.position=add(f.position,f.velocity,dt);
  s.step(f,false,dt,all);
  assert.ok(dot(sub(f.position,rock.at),approach)>0);
  assert.ok(dot(f.velocity,approach)>0);
  assert.equal(s.takeKnocks().length,1);assert.ok(validStarFlight(structuredClone(f)));
});
