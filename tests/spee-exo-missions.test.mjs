import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './exoMissions'; export * from './exoMissionSession'; export {newGearRegister} from './exoGear'; export {ExoGearSession} from './exoGearSession';
    export {exoHuntBody} from './exoBestiary'; export {makeTerrain, rangeTo, travel} from './exoTerrain'; export {newExoHuntState} from './exoHuntState';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {MISSION_KEY, ExoGearSession, ExoMissionSession, acceptMission, advance, bloodTrail, bodySite, dropMission, exoHuntBody, killerOf, makeTerrain, missionBlocks, missionKinds, missionOffers, missionSite,
  missionSteps, missionTuning, newExoHuntState, newGearRegister, newMissionRegister, rangeTo, readMissionRegister, reportMission, sitePoint, travel, validMissionRegister} = api;

const jd = 2451000.5, memory = (raw = null) => ({raw, getItem() { return this.raw; }, setItem(k, t) { this.raw = t; }});
/** An errand of this kind, accepted from an otherwise empty book. */
const taken = kind => acceptMission(newMissionRegister(), kind, jd);
function session(kind, bag = {metal: 0, crystal: 0, resin: 3}, store = memory(JSON.stringify(taken(kind)))) {
  const gear = new ExoGearSession(memory(JSON.stringify({...newGearRegister(), bag}))), s = new ExoMissionSession(gear, store);
  const {system, body} = s.register.active, e = {body, lat: 12, lon: 30, heading: 0, pitch: 0, altitude: 0, floor: 0, motion: 0, alert: 0, onFoot: true, phase: 'foot', ship: null};
  const log = {interstellar: {systemId: system}, exo: e};
  return {gear, s, store, e, log, hunt: newExoHuntState(), radius: exoHuntBody({system, body}).radius};
}
const go = (e, p) => { e.lat = p.lat; e.lon = p.lon; };
/** Catches the beacon and walks to it. */
function arrive(t) { t.s.step(t.log, t.hunt); const {site} = t.s.register.active; assert.ok(site, 'a beacon is caught'); go(t.e, site); t.s.step(t.log, t.hunt); return site; }

test('one errand of each kind, on three worlds, the same for the same book', () => {
  const r = newMissionRegister(), a = missionOffers(r);
  assert.deepEqual(a, missionOffers(r)); assert.deepEqual(a.map(m => m.kind), missionKinds);
  assert.equal(new Set(a.map(m => m.body)).size, 3); assert.ok(a.every(m => exoHuntBody(m)));
  const seen = new Set(); let book = r;
  for (let i = 0; i < 60; i++) { for (const m of missionOffers(book)) seen.add(m.system + m.body); book = {...book, done: [...book.done, {kind: 'wreck', n: i, jd}]}; }
  assert.ok(seen.size > 30, 'the errands travel: ' + seen.size);
});
test('a beacon stands on firm ground within reach, and the same call gives the same place', () => {
  let found = 0;
  for (let n = 0; n < 12; n++) for (const kind of missionKinds) {
    const r = {...newMissionRegister(), done: Array.from({length: n}, (_, i) => ({kind: 'kin', n: i, jd}))}, m = acceptMission(r, kind, jd).active, t = makeTerrain(exoHuntBody(m)), from = {lat: 12 + n, lon: 30};
    const site = missionSite(m, from, t); if (!site) continue;
    found++; assert.deepEqual(site, missionSite(m, from, t));
    const d = rangeTo(from, site, t.radius).distance; assert.ok(d > missionTuning.nearM - 1 && d < missionTuning.farM + 1); assert.ok(!t.builtOver(site, 100));
  }
  assert.ok(found >= 30, found + ' of 36');
});
test('only the next step of its kind can follow, and a report is paid once', () => {
  for (const kind of missionKinds) {
    let r = taken(kind); const steps = [r.active.step];
    assert.equal(reportMission(r, jd), r, 'nothing to tell yet'); assert.equal(acceptMission(r, 'kin', jd), r, 'one at a time');
    while (r.active.step !== 'report') { r = advance(r); steps.push(r.active.step); }
    assert.deepEqual(steps, missionSteps[kind]); assert.equal(advance(r), r);
    const done = reportMission(r, jd); assert.equal(done.active, null); assert.equal(done.done.length, 1); assert.equal(reportMission(done, jd), done);
    assert.equal(dropMission(taken(kind)).done.length, 0);
  }
});
test('the wreck: the mask is read, the charge is set, and nothing is left', () => {
  const t = session('wreck'), site = arrive(t), {s, log, hunt, e, radius} = t;
  assert.equal(s.register.active.step, 'read'); assert.equal(s.act(log, false), null, 'too far from the body');
  go(e, bodySite(s.register.active, radius)); assert.equal(s.act(log, true).done, false, 'not with a beast at one’s heels');
  assert.ok(s.act(log, false).done); assert.ok(s.busy); assert.equal(s.readout(log).memory.index, 0); assert.ok(s.scene(log).bowing);
  for (let i = 0; i < missionTuning.readTicks; i++) s.step(log, hunt);
  assert.equal(s.register.active.step, 'charge'); go(e, sitePoint(site, missionTuning.wreck.coreAt, radius)); assert.ok(s.act(log, false).done);
  s.drain(); go(e, travel(site, 1, 200, radius)); assert.ok(s.readout(log).fuse.safe);
  for (let i = 0; i < missionTuning.wreck.fuseS * 60; i++) s.step(log, hunt);
  const cues = s.drain(); assert.equal(cues.filter(c => c.type === 'burst').length, 1); assert.ok(cues.filter(c => c.type === 'count').length > 30);
  assert.deepEqual(s.takeHarm(), []); assert.equal(s.register.active.step, 'report'); assert.ok(s.scene(log).erased);
  assert.equal(s.answer({type: 'report'}, jd, false), null, 'only aboard'); assert.ok(s.answer({type: 'report'}, jd, true).done);
  assert.equal(t.gear.register.bag.metal, 4); assert.equal(s.answer({type: 'report'}, jd, true), null); assert.equal(t.gear.register.bag.metal, 4);
});
test('staying near the charge hurts', () => {
  const t = session('wreck'), site = arrive(t); t.s.register = advance(t.s.register); go(t.e, sitePoint(site, missionTuning.wreck.coreAt, t.radius)); t.s.act(t.log, false);
  for (let i = 0; i <= missionTuning.wreck.fuseS * 60; i++) t.s.step(t.log, t.hunt);
  assert.ok(t.s.takeHarm()[0].damage > 60);
});
test('the trail: blood, then a mask that names a beast, then that beast and no other', () => {
  const t = session('trail'), {s, log, hunt, e, radius} = t; arrive(t);
  assert.equal(s.register.active.step, 'track'); assert.equal(s.readout(log).bearing, null, 'no arrow over blood');
  const blood = bloodTrail(s.register.active, radius);
  go(e, blood[2]); s.step(log, hunt); assert.equal(s.register.active.found, 0, 'in order only');
  for (const p of blood.slice(0, missionTuning.trail.traces)) { go(e, p); s.step(log, hunt); }
  assert.equal(s.register.active.step, 'read'); go(e, blood.at(-1)); s.act(log, false); for (let i = 0; i < 3; i++) s.act(log, false); s.step(log, hunt);
  assert.equal(s.register.active.step, 'avenge');
  const m = s.register.active, take = niche => ({system: m.system, body: m.body, niche}), killer = killerOf(m);
  s.step(log, {...hunt, takes: [take(killer === 'alpha' ? 'stalker' : 'alpha')]}); assert.equal(s.register.active.step, 'avenge');
  s.step(log, {...hunt, takes: [{...take(killer), body: 'ailleurs'}]}); assert.equal(s.register.active.step, 'avenge');
  s.step(log, {...hunt, takes: [take(killer)]}); assert.equal(s.register.active.step, 'report');
});
test('the wounded: resin, then the ship close by, then his own steps to the ramp', () => {
  const poor = session('kin', {metal: 1, crystal: 0, resin: 1}); arrive(poor); go(poor.e, bodySite(poor.s.register.active, poor.radius)); assert.equal(poor.s.act(poor.log, false).done, false);
  const t = session('kin'), {s, log, hunt, e, radius} = t; arrive(t); const body = bodySite(s.register.active, radius);
  go(e, body); assert.ok(s.act(log, false).done); assert.equal(t.gear.register.bag.resin, 1); assert.equal(s.register.active.step, 'ship');
  e.ship = {...travel(body, 2, 90, radius), heading: 0}; for (let i = 0; i < 600; i++) s.step(log, hunt); assert.ok(!s.scene(log).walker.moving, 'too far away');
  e.ship = {...travel(body, 2, 40, radius), heading: 0}; for (let i = 0; i < 120; i++) s.step(log, hunt); assert.ok(s.scene(log).walker.moving);
  for (let i = 0; i < 1500 && s.register.active.step === 'ship'; i++) s.step(log, hunt); assert.equal(s.register.active.step, 'report'); assert.equal(s.scene(log).walker, null);
});
test('the wreck stops a walker, who can always leave', () => {
  const t = session('wreck'); arrive(t); const m = t.s.register.active, out = travel(m.site, 0, 30, t.radius), inside = sitePoint(m.site, [0, -9], t.radius);
  assert.ok(missionBlocks(m, out, inside, t.radius)); assert.ok(!missionBlocks(m, inside, out, t.radius));
});
test('the book survives a reload, and an unknown one is kept', () => {
  const t = session('trail'); arrive(t); assert.ok(t.s.persist()); const again = new ExoMissionSession(t.gear, t.store); assert.deepEqual(again.register, t.s.register);
  for (const bad of ['{', '{"version":2}', JSON.stringify({...t.s.register, active: {...t.s.register.active, step: 'charge'}}), JSON.stringify({...t.s.register, active: {...t.s.register.active, n: 4}}), JSON.stringify({...t.s.register, more: 1})]) {
    assert.equal(readMissionRegister(bad), null); const store = memory(bad), s = new ExoMissionSession(t.gear, store); assert.ok(s.locked && s.warning); assert.equal(s.answer({type: 'accept', kind: 'kin'}, jd, true), null); s.persist(); assert.equal(store.raw, bad);
  }
  assert.ok(validMissionRegister(newMissionRegister())); assert.equal(MISSION_KEY, 'spee.exo.missions');
});
