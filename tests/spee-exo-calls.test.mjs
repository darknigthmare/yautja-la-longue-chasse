import assert from 'node:assert/strict';
import test from 'node:test';
import {api, copy, jd, site, specimen, tuning, world} from './spee-exo-fixture.mjs';

const {CallSlot, CALLS_KEY, acceptCall, callKinds, callOffers, callProgress, callRank, dropCall, reportCall, newCallRegister} = api;
const niches = Object.keys(tuning.bestiary.species);
let serial = 0;
/** A harvested trophy as the hunt records it, in the right world. */
function take(over = {}) {
  const w = over.w ?? world, niche = over.niche ?? 'stalker', at = {lat: site.lat + serial * .01, lon: site.lon};
  const {radius} = api.exoHuntBody(w), {seed} = specimen(w, niche, serial++);
  const cell = api.regionOf(api.mul(api.surfaceFrame(at).up, radius)), style = over.style ?? 'ordinary', weapon = over.weapon ?? 'blade';
  return {system: w.system, body: w.body, id: api.exoResidentId({...w, ...cell}, seed), niche, ...at, tick: serial * 9000, jd, weapon, style,
    value: api.exoHonorValue(api.exoSpecies(w, niche).huntValue, style, weapon), takenJd: over.takenJd === undefined ? jd : over.takenJd, hungJd: null};
}
const hunt = takes => ({...api.newExoHuntState(), tick: 1e7, takes, honor: takes.reduce((n, t) => n + (t.takenJd === null ? 0 : t.value), 0)});
const deeds = (takes = [], visits = [], catalogue = []) => ({hunt: {...hunt(takes), catalogue}, ruins: {version: 1, visits}});
const start = (kind, d) => ({...newCallRegister(), active: {kind, jd, start: {takes: d.hunt.takes.length, worlds: [], sites: d.ruins.visits.length}}});
const visit = (x, read) => ({...world, x, y: 0, z: 0, read, jd});

test('every kind of call counts exactly the deed that it names', () => {
  const cases = {
    duel: [[take({style: 'duel'})], [take({style: 'duel', weapon: 'plasma'})]],
    stalk: [[take({style: 'stalk'})], [take({style: 'duel'})]],
    alpha: [[take({niche: 'alpha'})], [take()]],
    blades: [[take(), take()], [take(), take({weapon: 'plasma'})]],
    clean: [[take(), take()], [take(), take({style: 'pregnant', takenJd: null}), take()]],
  };
  for (const [kind, [good, bad]] of Object.entries(cases)) {
    const d = deeds(), r = start(kind, d);
    assert.ok(api.validExoHuntState(hunt(good.slice(0, 1))), kind);
    assert.equal(callProgress(r, deeds(good)).met, true, kind);
    assert.equal(callProgress(r, deeds(bad)).met, false, kind);
    assert.equal(callProgress(r, deeds(good.map(t => ({...t, takenJd: null})))).met, false, kind + ' sans prélèvement');
  }
  assert.equal(callProgress(start('clean', deeds()), deeds(cases.clean[1])).broken, true);
  const other = {...take(), system: 'autre'};
  assert.equal(callProgress(start('far', deeds()), deeds([take(), take()])).value, 1);
  assert.equal(callProgress(start('far', deeds()), deeds([take(), other])).met, true);
  const full = {...world, sightings: niches.map(niche => ({niche, jd})), core: false};
  assert.equal(callProgress(start('census', deeds()), deeds([], [], [{...full, sightings: full.sightings.slice(1)}])).met, false);
  assert.equal(callProgress(start('census', deeds()), deeds([], [], [full])).met, true);
  assert.equal(callProgress(start('stones', deeds()), deeds([], [visit(1, [0, 1, 2])])).met, false);
  assert.equal(callProgress(start('stones', deeds()), deeds([], [visit(1, [0, 1, 2, 3])])).met, true);
});

test('what was done before the promise does not count', () => {
  const full = {...world, sightings: niches.map(niche => ({niche, jd})), core: false};
  const old = deeds([take({style: 'duel'}), take({niche: 'alpha', style: 'stalk'})], [visit(1, [0, 1, 2, 3])], [full]);
  for (const kind of callKinds) {
    let r = newCallRegister();
    // Reach a moment when this kind is offered.
    for (let i = 0; !callOffers(r).includes(kind) && i < 40; i++) r = {...r, done: [...r.done, {kind: callOffers(r)[0], jd}]};
    r = acceptCall(r, kind, old, jd);
    assert.equal(r.active.kind, kind);
    assert.equal(callProgress(r, old).value, 0, kind);
    assert.equal(reportCall(r, old, jd), r);
    assert.ok(api.validCallRegister(r));
  }
});

test('one call at a time, three offers, all of them heard before any returns', () => {
  let r = newCallRegister();
  const heard = [];
  for (let i = 0; i < callKinds.length; i++) {
    const offers = callOffers(r);
    assert.equal(new Set(offers).size, 3);
    assert.deepEqual(callOffers(copy(r)), offers);
    const refused = callKinds.find(k => !offers.includes(k));
    assert.equal(acceptCall(r, refused, deeds(), jd), r);
    const taken = acceptCall(r, offers[0], deeds(), jd);
    assert.equal(acceptCall(taken, offers[1], deeds(), jd), taken);
    assert.deepEqual(dropCall(taken), r);
    heard.push(offers[0]);
    r = {...r, done: [...r.done, {kind: offers[0], jd}]};
  }
  assert.equal(new Set(heard).size, callKinds.length);
});

test('a report leaves one mark, once, and never touches honour', () => {
  const d = deeds([take({style: 'duel'})]), r = start('duel', deeds()), honor = d.hunt.honor;
  const next = reportCall(r, d, jd);
  assert.deepEqual([next.active, next.done.length, d.hunt.honor], [null, 1, honor]);
  assert.equal(reportCall(next, d, jd), next);
  assert.deepEqual([callRank(0).name, callRank(1).name, callRank(2).left, callRank(99).left], ['Sans marque', 'Marqué', 1, 0]);
  const s = new api.ExoHuntSession(null);
  s.hunt = {...s.hunt, save: {...hunt(d.hunt.takes), kits: 0, health: 40}};
  s.refit('ok');
  assert.deepEqual([s.hunt.save.kits, s.hunt.save.health, s.hunt.save.honor], [3, 100, honor]);
  assert.ok(api.validExoHuntState(s.hunt.save));
});

test('register: strict, silent when empty, kept when unknown', () => {
  const data = new Map(), store = {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)};
  const slot = new CallSlot(store);
  assert.ok(slot.persist() && !data.size);
  slot.register = acceptCall(slot.register, callOffers(slot.register)[0], deeds(), jd);
  assert.ok(slot.persist());
  assert.deepEqual(new CallSlot(store).register, slot.register);
  for (const edit of [r => { r.version = 2; }, r => { r.active.kind = 'toString'; }, r => { r.active.start.takes = -1; }, r => { r.active.start.worlds = ['sol/earth']; },
    r => { r.done = [{kind: 'duel', jd: 0}]; }, r => { r.extra = 1; }, r => { delete r.active; }]) {
    const bad = copy(slot.register); edit(bad);
    data.set(CALLS_KEY, JSON.stringify(bad));
    const other = new CallSlot(store);
    assert.equal(other.locked, true, edit.toString());
    assert.equal(other.persist(), false);
    assert.equal(slot.persist(), false);
    assert.equal(data.get(CALLS_KEY), JSON.stringify(bad));
  }
});
