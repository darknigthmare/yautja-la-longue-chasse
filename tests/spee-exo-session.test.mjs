import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {api, copy, dt, idle, jd, land, place, scene, site, tuning, world} from './spee-exo-fixture.mjs';

const {ExoHuntSession, EXO_HUNT_KEY} = api;
function memory(raw = null) {
  const data = new Map(raw === null ? [] : [[EXO_HUNT_KEY, raw]]);
  return {data, writes: 0, getItem: k => data.get(k) ?? null, setItem(k, v) { this.writes++; data.set(k, v); }};
}
function run(session, log, seconds, {holding = false} = {}) {
  for (let i = 0; i < Math.round(seconds * 60); i++) log = session.step(log, jd, 1 / 60, holding);
  return log;
}
const types = session => session.drain().map(e => e.type);

test('one edge gives one gesture, whatever the drawn frame rate', () => {
  const s = new ExoHuntSession(memory());
  const {log} = scene();
  s.act('blade');
  run(s, log, 2);
  const events = s.drain();
  assert.deepEqual(events.filter(e => e.type === 'blade').map(e => e.phase), ['startup', 'active', 'recovery', 'idle']);
  assert.deepEqual(s.drain(), []);
  assert.equal(s.hunt.save.tick, 80);
});

test('a dodge leaps where the body was going, or back, and only while the opening lasts', () => {
  const s = new ExoHuntSession(memory());
  let {log} = scene();
  assert.equal(s.controls(idle, log), idle);
  s.act('dodge');
  log = run(s, log, .1);
  const back = s.controls(idle, log);
  assert.deepEqual([back.forward, back.right, back.sprint], [-1, 0, true]);
  log = run(s, log, 1);
  s.controls({...idle, right: 1}, log);
  s.act('dodge');
  log = run(s, log, .1);
  assert.equal(s.controls(idle, log).right, 1);
  log = run(s, log, .5);
  assert.equal(s.controls(idle, log), idle);
});

test('kill, hold to harvest, interruption, then trophy, honor and register', () => {
  const store = memory(), s = new ExoHuntSession(store);
  let {log} = scene('stalker', {distance: 2, heading: 0});
  const {radius} = api.exoHuntBody(world);
  const aim = p => api.rangeTo(log.exo, p, radius);
  for (let i = 0; i < 40 && !s.hunt.save.takes.length; i++) {
    const [prey] = log.biosphere.regions.flatMap(h => h.animals);
    const {bearing, distance} = aim(prey);
    s.hunt.save.health = 100; // the duel itself is covered by the pure rules
    log = {...log, exo: {...log.exo, heading: bearing, ...(distance > 2 ? api.travel(log.exo, bearing, distance - 1.6, radius) : {})}};
    log.exo.floor = api.makeTerrain(api.exoHuntBody(world)).sample(log.exo);
    s.act('blade'); log = run(s, log, .75);
  }
  const [take] = s.hunt.save.takes;
  assert.ok(take);
  log = {...log, exo: {...log.exo, lat: take.lat, lon: take.lon}};
  assert.ok(s.trophy(log));
  assert.equal(s.hunt.save.honor, 0);
  log = run(s, log, 1, {holding: true});
  const {trophy} = s.readout(log, jd);
  assert.ok(trophy.progress > .3 && trophy.progress < .6);
  s.drain();
  log = run(s, log, .1);
  assert.ok(types(s).includes('interrupted'));
  assert.equal(s.hunt.taking, null);
  log = run(s, log, tuning.trophy.holdTicks * dt + .2, {holding: true});
  assert.ok(types(s).includes('trophy'));
  assert.ok(s.hunt.save.honor > 0);
  assert.equal(s.trophy(log), undefined);
  assert.ok(s.persist());
  const again = new ExoHuntSession(store);
  assert.deepEqual(again.hunt.save, s.hunt.save);
});

test('defeat returns to the shuttle with every trophy; the register survives, gestures do not', () => {
  const store = memory(), s = new ExoHuntSession(store), {log: start} = land();
  start.biosphere = {regions: [], fraction: 0};
  s.hunt.save.health = 5;
  s.toggleVeil(); s.cycleVision();
  let log = start;
  place(log, 'alpha', {distance: 5, heading: Math.PI});
  s.veil = false;
  for (let i = 0; i < 20 && log.exo.onFoot; i++) log = run(s, log, .5);
  assert.equal(log.exo.phase, 'landed');
  assert.ok(types(s).includes('defeat'));
  assert.equal(s.hunt.save.health, tuning.hunter.rescueHealth);
  assert.equal(s.thermal, false);
  assert.ok(api.validSpace(copy(log)));
});

test('a register from the future or damaged is never overwritten, and the player is told', () => {
  const ok = new ExoHuntSession(memory());
  assert.equal(ok.warning, '');
  const future = JSON.parse(api.encodeExoHuntState(ok.hunt.save, null));
  future.version = 99;
  for (const raw of [JSON.stringify(future), '{"version":', 'null']) {
    const store = memory(raw), s = new ExoHuntSession(store);
    const {log} = scene('grazer', {distance: 12});
    s.act('scan'); run(s, log, .2);
    assert.equal(s.persist(), false);
    assert.equal(store.writes, 0);
    assert.equal(store.data.get(EXO_HUNT_KEY), raw);
    assert.match(s.warning, /conservé/);
  }
});

test('refused storage keeps the hunt playable', () => {
  const s = new ExoHuntSession({getItem() { throw Error('no'); }, setItem() { throw Error('quota'); }});
  assert.equal(s.persist(), false);
  assert.match(s.warning, /non enregistré/);
  const {log} = scene();
  run(s, log, .1);
  assert.equal(s.hunt.save.tick, 4);
});

test('readout: aim, analysis, weak point and threats, without changing the hunt', () => {
  const s = new ExoHuntSession(memory());
  let {log, id} = scene('stalker', {distance: 14, heading: 0});
  const before = copy([s.hunt, log]);
  let r = s.readout(log, jd);
  assert.deepEqual(copy([s.hunt, log]), before);
  assert.equal(r.sight.id, id);
  assert.equal(r.sight.known, false);
  assert.ok(Math.abs(r.sight.distance - 14) < .5);
  s.act('scan'); log = run(s, log, .1);
  r = s.readout(log, jd);
  assert.equal(r.sight.known, true);
  assert.match(r.notice.text, /Premier relevé/);
  assert.equal(r.threats[0].id, id);
  assert.ok(Math.abs(r.threats[0].bearing) < .3);
});

test('no hunt on Earth, aboard or in the shuttle; the wind is steady and bounded', () => {
  const s = new ExoHuntSession(memory());
  const {log} = scene();
  assert.deepEqual(api.exoWorldOf(log), world);
  assert.equal(api.exoWorldOf({}), undefined);
  assert.equal(api.exoWorldOf({...log, exo: {...log.exo, body: 'earth'}}), undefined);
  const seated = {...log, exo: {...log.exo, ...site, onFoot: false, phase: 'landed', ship: null}};
  s.act('blade');
  const next = s.step(seated, jd, .1);
  assert.equal(next, seated);
  assert.equal(s.hunt.save.tick, 0);
  assert.equal(api.exoWind(world, jd), api.exoWind(world, jd));
  for (let i = 0; i < 50; i++) assert.ok(Math.abs(api.exoWind(world, jd + i)) <= Math.PI);
});

test('hunt keys and pad never fire their flight meaning, and give it back', async () => {
  const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../', import.meta.url)),
    contents: `export {Inputs, isHuntCommand} from './app/game/spee/inputs';`}, bundle: true, write: false, format: 'esm', platform: 'node'});
  const {Inputs, isHuntCommand} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
  class El extends EventTarget { focus() {} setPointerCapture() {} }
  const saved = new Map(['window', 'document', 'HTMLElement', 'Element', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const set = (k, value) => Object.defineProperty(globalThis, k, {value, configurable: true, writable: true});
  const buttons = Array.from({length: 17}, () => ({pressed: false, value: 0}));
  const pad = {connected: true, index: 0, id: 'pad', mapping: 'standard', axes: [0, 0, 0, 0], buttons};
  try {
    set('window', new EventTarget());
    set('document', Object.assign(new EventTarget(), {activeElement: null, hidden: false}));
    set('HTMLElement', El); set('Element', El); set('navigator', {getGamepads: () => [pad]});
    const heard = [], input = new Inputs(new El(), a => heard.push(a));
    const press = code => {
      for (const type of ['keydown', 'keyup']) {
        const e = new Event(type, {cancelable: true});
        Object.assign(e, {code, repeat: false, ctrlKey: false, metaKey: false, altKey: false});
        window.dispatchEvent(e);
      }
    };
    const all = ['KeyF', 'KeyR', 'Space', 'KeyX', 'KeyC', 'KeyH', 'KeyL', 'KeyG', 'KeyB', 'KeyV', 'KeyE'];
    input.setMode('hunt');
    all.forEach(press);
    assert.deepEqual(heard.splice(0), ['blade', 'plasma', 'dodge', 'scan', 'veil', 'heal', 'book', 'cloak', 'turn', 'view', 'interact']);
    for (const code of ['Digit1', 'Digit2', 'Digit3']) press(code);
    input.hold('ShiftLeft', true); input.hold('KeyF', true); input.hold('KeyF', false); input.hold('ShiftLeft', false);
    assert.deepEqual(heard.splice(0), ['heavy', 'lance', 'parry', 'heavy']);
    input.hold('KeyE', true); assert.equal(input.holding, true);
    input.hold('KeyE', false); assert.equal(input.holding, false);
    heard.length = 0;
    input.read(); buttons[7].pressed = true; input.read(); buttons[7].pressed = false; input.read();
    buttons[0].pressed = true; input.read();
    assert.deepEqual(heard.splice(0), ['blade', 'interact']);
    buttons[10].pressed = true;
    for (const i of [7, 6, 4]) { buttons[i].pressed = true; input.read(); buttons[i].pressed = false; input.read(); }
    buttons[10].pressed = false;
    assert.deepEqual(heard.splice(0), ['heavy', 'lance', 'parry']);
    assert.equal(input.holding, true);
    assert.equal(input.read().lift, 0);
    buttons[0].pressed = false;
    input.setMode('flight');
    all.forEach(press);
    assert.ok(!heard.some(isHuntCommand), heard.join());
    input.dispose();
  } finally {
    for (const [k, d] of saved) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
});

test('a visit without a hunt leaves the register slot untouched', () => {
  const store = memory();
  const s = new ExoHuntSession(store);
  assert.equal(s.persist(), true);
  assert.equal(store.getItem('spee.exo.hunt'), null);
  const {log} = scene();
  run(s, log, .5);
  assert.equal(s.persist(), true);
  assert.equal(JSON.parse(store.getItem('spee.exo.hunt')).tick, 20);
});
