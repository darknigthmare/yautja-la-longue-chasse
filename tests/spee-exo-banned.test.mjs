import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, demo, jd, scene} from './spee-exo-fixture.mjs';

const {bannedTuning: t} = api, hz = api.tuning.clock.hz;
const homes = api.STAR_SYSTEMS.flatMap(s => api.starSystem(s.id).bodies.filter(b => b.kind === 'planet').map(b => api.banishedAt(s.id, b.id)).filter(Boolean));
const who = (rank = 1) => homes.find(w => w.rank === rank), here = {lat: 10, lon: 20};
const radius = w => api.exoHuntBody(w).radius;
/** A flat world: the rules alone, face to face. */
function face(w = who(), distance = 3, mode = 'circle') {
  const R = radius(w), s = api.meetBanned(w, api.travel(here, 0, distance, R), Math.PI);
  s.mode = mode; s.veiled = false; s.shown = 1e9; s.until = 40; s.faithless = false;
  const hunter = {at: here, heading: 0, pitch: 0, radius: R, dodging: false, veiled: false, still: true, holding: false, reachM: 0, arc: 0, damage: 0, unfair: false, parried: false, stunned: false, open: () => true, clear: () => true};
  const seen = [];
  const step = (o = {}, ticks = 1) => { let harm = 0; for (let i = 0; i < ticks; i++) { const r = api.stepBanned(s, 1 / hz, {...hunter, heading: api.rangeTo(here, s.at, R).bearing, ...o}); seen.push(...r.cues.map(c => c.type)); for (const h of r.harm) harm += h.damage; } return harm; };
  const until = (m, o = {}, most = 1200) => { let harm = 0; for (let i = 0; i < most && s.mode !== m; i++) harm += step(o); assert.equal(s.mode, m); return harm; };
  return {s, step, until, seen, hunter, cut: (damage = 30) => step({weapon: 'blade', reachM: 3.2, arc: 1, damage})};
}

test('the banished hunter of a world never changes, and never wears the body of the player', () => {
  assert.ok(homes.length > 8 && [0, 1, 2].every(r => who(r)), 'every rank is met somewhere');
  for (const w of homes) {
    const look = api.bannedLook(w);
    assert.equal(look, api.bannedLook({...w}));
    assert.ok(t.looks.includes(look) && api.bannedLook(w, look) !== look);
  }
  assert.ok(new Set(homes.map(w => api.bannedLook(w))).size >= 5);
});

test('under the veil they follow, aim with three dots, then fire where the hunter stood', () => {
  const f = face(who(1), 45, 'shadow'); f.s.veiled = true; f.s.shown = 0;
  f.until('aim'); assert.ok(f.s.veiled && !api.bannedLaser(f.s)); f.step({}, 12); assert.ok(api.bannedLaser(f.s));
  f.until('shadow'); assert.ok(f.seen.includes('shot') && !f.s.veiled);
  assert.equal(f.step({}, 60), api.bannedTuning.ranks[1].bolt);
  // The same shot misses who moved once the line was fixed, or who dodges.
  for (const away of [{at: api.travel(here, 1.5, 3, radius(f.s.who))}, {dodging: true}]) {
    const g = face(who(1), 45, 'shadow'); g.until('aim'); g.until('shadow'); assert.equal(g.step(away, 60), 0);
  }
});

test('no shot nor call through a hill: they look for another line, then come with blades', () => {
  const f = face(who(1), 45, 'shadow');
  const hill = {clear: () => false}; f.until('close', hill); assert.ok(!f.seen.includes('laser') && !api.callBanned(f.s, {...f.hunter, ...hill}));
});

test('a light cut is turned aside, a heavy one opens the guard', () => {
  const f = face(); f.cut(26);
  assert.ok(f.seen.includes('turned') && f.s.hp > f.s.full - 5 && f.s.mode === 'tell');
  const g = face(); g.cut(60);
  assert.ok(g.seen.includes('reel') && g.s.mode === 'reel' && g.s.hp < g.s.full - 55);
});

test('every blow is announced, dodged or parried', () => {
  const f = face(), took = f.until('recover');
  assert.equal(took, t.ranks[1].damage * t.ranks[1].blows); assert.equal(f.seen.filter(c => c === 'tell').length, t.ranks[1].blows);
  const g = face(); assert.equal(g.until('recover', {dodging: true}), 0);
  const p = face(); p.until('strike'); p.step({parried: true}); assert.equal(p.s.mode, 'reel');
  for (const r of t.ranks) assert.ok(r.damage >= api.tuning.parry.minHarm && r.damage <= api.tuning.parry.maxHarm, 'wrists can turn it');
});

test('a call face to face gives a duel without guns, and the loser yields the mask', () => {
  const f = face(who(1), 12, 'circle');
  assert.ok(!api.callBanned(f.s, {...f.hunter, heading: Math.PI}), 'not with the back turned');
  assert.ok(api.callBanned(f.s, f.hunter)); assert.equal(f.s.oath, 'sworn');
  for (let i = 0; i < 4000 && f.s.mode !== 'down'; i++) if (f.s.mode === 'recover') f.cut(60); else f.step({dodging: true});
  assert.equal(f.s.mode, 'down'); assert.ok(f.seen.includes('beaten') && !f.seen.includes('laser') && !f.seen.includes('care'));
  f.step({}, 600); assert.equal(f.s.mode, 'down', 'no count under oath');
  f.s.at = here; f.step({holding: true}, t.end.takeTicks + 1); assert.equal(f.s.mode, 'dead'); assert.ok(f.seen.includes('taken'));
});

test('a gun stains the oath of the hunter; some banished break their own', () => {
  const f = face(who(1), 6); api.callBanned(f.s, f.hunter); f.step({unfair: true}); assert.equal(f.s.oath, 'stained');
  const g = face(who(1), 3); g.s.faithless = true; api.callBanned(g.s, g.hunter); g.s.mode = 'recover'; g.s.until = 1e9; g.s.hp = g.s.full * .4; g.cut(40);
  assert.equal(g.s.oath, 'broken'); assert.ok(g.s.veiled && g.s.mode === 'shadow');
});

test('beaten without an oath, they count: tear the bracelet, or run', () => {
  const beat = () => { const f = face(); f.s.mode = 'recover'; f.s.until = 1e9; f.s.hp = 5; f.cut(); assert.equal(f.s.mode, 'down'); return f; };
  const f = beat(); f.s.at = here; assert.equal(f.step({holding: true}, t.end.tearTicks + 2), 0); assert.ok(f.s.torn && f.s.mode === 'down');
  assert.equal(f.step({holding: true}, 500), 0); assert.equal(f.s.mode, 'dead');
  const g = beat(), hurt = g.step({}, t.end.countTicks + 2); assert.ok(hurt > 90 && g.seen.includes('burst')); assert.equal(g.seen.filter(c => c === 'count').length, 11);
  const h = beat(); assert.equal(h.step({at: api.travel(here, Math.PI, 60, radius(h.s.who))}, t.end.countTicks + 2), 0);
});

test('wounded, they break off once to close their wounds', () => {
  const f = face(); f.s.hp = f.s.full * .4; f.s.mode = 'recover'; f.s.until = f.s.tick + 1; f.step(); assert.equal(f.s.mode, 'care');
  const low = f.s.hp; f.until('shadow'); assert.ok(f.s.hp > low + f.s.full * .1 && f.s.hp < f.s.full);
  f.s.hp = f.s.full * .3; f.s.mode = 'recover'; f.s.until = f.s.tick; f.step(); assert.equal(f.s.mode, 'circle');
});

const memory = (raw = null) => { let v = raw; return {getItem: () => v, setItem: (_, n) => { v = n; }, get raw() { return v; }}; };
/** The session on a real globe, with its relief. */
function walkOn(w = who(0), store = memory()) {
  const {log} = scene(null, {world: w}), s = new api.ExoBannedSession(store), b = api.exoHuntBody(w);
  log.exo.ship = {...api.travel(log.exo, Math.PI / 2, 40, b.radius), heading: 0};
  const go = (o = {}, n = 1) => { const said = []; for (let i = 0; i < n; i++) { const r = s.step(log, jd, 1 / hz, {events: [], dodging: false, veiled: false, holding: false, busy: false, ...o}); if (r) said.push(r); } return said; };
  return {s, log, go, w, store};
}

test('they come only to a lone hunter away from the ship, after a sign', () => {
  const f = walkOn(); assert.equal(f.go({busy: true}, 60 * hz).length, 0); assert.equal(f.s.foe, null);
  const said = f.go({}, (t.meet.firstS + 1) * hz); assert.match(said[0].text, /cliquetis/); assert.ok(f.s.foe);
  assert.ok(f.s.readout(f.log, 'bare').known === false && f.s.readout(f.log, 'current').known);
  const near = walkOn(); near.log.exo.ship = {lat: near.log.exo.lat, lon: near.log.exo.lon, heading: 0}; near.go({}, 90 * hz); assert.equal(near.s.foe, null);
  const calm = homes.length && api.starSystem(demo).bodies.find(b => b.kind === 'planet' && !api.banishedAt(demo, b.id));
  if (calm) { const c = walkOn({system: demo, body: calm.id}); c.go({}, 90 * hz); assert.equal(c.s.foe, null); }
});

test('a mark is kept once, survives a reload, and ends the hunt of that world', () => {
  const f = walkOn(); f.go({}, (t.meet.firstS + 1) * hz); const s = f.s.foe;
  s.oath = 'sworn'; s.mode = 'down'; s.at = {lat: f.log.exo.lat, lon: f.log.exo.lon};
  assert.ok(f.s.target(f.log)); const said = f.go({holding: true}, t.end.takeTicks + 2);
  assert.ok(said.some(m => /Duel gagné/.test(m.text) && m.kits === t.reward.kits)); f.s.persist();
  const again = walkOn(f.w, memory(f.store.raw)); assert.deepEqual(again.s.register.marks.map(m => [m.duel, m.mask]), [[true, true]]);
  again.go({}, 90 * hz); assert.equal(again.s.foe, null); assert.ok(again.s.fell(f.w));
});

test('a register that this version cannot read is never written over', () => {
  for (const raw of ['{', '{"version":2,"marks":[]}', JSON.stringify({version: 1, marks: [{...copy(who()), jd}]})]) {
    const store = memory(raw), s = new api.ExoBannedSession(store); assert.ok(s.warning); s.persist(); assert.equal(store.raw, raw);
  }
  const store = memory(); new api.ExoBannedSession(store).persist(); assert.equal(store.raw, null);
});

test('the fall of the hunter sends them away for a while', () => {
  const f = walkOn(); f.go({}, (t.meet.firstS + 1) * hz); f.s.foe.mode = 'circle';
  assert.match(f.go({events: [{type: 'defeat', tick: 0}]})[0].text, /laisse au sol/); assert.equal(f.s.foe, null);
  f.go({}, 100 * hz); assert.equal(f.s.foe, null);
});

test('un geste refusé laisse le rival libre, une coque remise pendant le duel brise le serment',()=>{
  const f=walkOn();f.go({},(t.meet.firstS+1)*hz);
  const a=f.s.foe,e=f.log.exo;
  a.at=api.travel(e,e.heading,3,radius(f.w));
  Object.assign(a,{veiled:false,mode:'circle',faithless:false});
  assert.equal(f.s.call(f.log,()=>({ok:false,text:'Appui nécessaire'}))?.good,false);
  assert.equal(a.oath,'none');
  assert.ok(f.s.call(f.log,()=>({ok:true,text:'Ceinture'}))?.good);
  f.go({raised:false},5);assert.equal(a.oath,'sworn');
  f.go({raised:true},3);assert.equal(a.oath,'stained');
});
