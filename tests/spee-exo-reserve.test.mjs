/** The four reserves: open countries, and the hunt that is played on them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoReserve'; export * from './reservePrey'; export * from './exoReserveSession'; export * from './reserveDrop';
  export {makeTerrain, rangeTo, surfaceFrame} from './exoTerrain'; export {STAR_SYSTEMS, starSystem} from './starCatalog'; export {banishedAt} from './starDuel'; export {preySounds} from './exoPreySounds';
  export {exoCommand} from './exoSurface'; export {validSpace, newSpace} from './space'; export {createSpeeState, isSpeeState} from './simulation'; export {atArenaDoor, atReserveDoor, atWarDoor} from './clanDeck';`},
  bundle: true, write: false, platform: 'node', format: 'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {RESERVES, countryOf, openHunt, stepHunt, preyData, HZ} = api, jd = 2461398.5, site = {lat: 43.7, lon: 7.4};
const order = (world, more = {}) => ({world, prey: ['sere-voss'], armed: true, doctrine: 'clan', headStart: 0, drop: 'near', ...more});
const input = more => ({at: {x: 0, z: 0}, heading: 0, motion: 0, veiled: false, dodging: false, holding: false, fallen: false, shocks: [], ...more});
/** Someone fallen at the feet of the hunter. */
function fallen(more) {
  const w = RESERVES[0], k = countryOf(w.body), h = openHunt(k, order(w.id, more)), p = h.prey[0]; stepHunt(k, h, 1 / HZ, input({at: {x: 900, z: 900}}));
  Object.assign(p, {mode: 'stunned', stun: 100, since: h.tick, until: h.tick + 900}); return {k, h, p, at: {x: p.x, z: p.z + 1}};
}

test('cinq pays ouverts : chaque lieu, dépose et vaisseau est au sec, atteignable par les pistes', () => {
  assert.equal(RESERVES.length, 5);
  for (const w of RESERVES) {
    const k = countryOf(w.body); assert.equal(w.places.length, 7, w.id); assert.equal(w.drops.length, 3);
    for (const at of [...w.drops.map(d => d.at), w.ship, w.escape]) { const p = k.point(...at), back = k.local(...Object.values(vec(p, k.radius))); assert.ok(Math.hypot(back.x - at[0], back.z - at[1]) < .01, w.id + ' ' + at); assert.ok(Math.abs(at[0]) < w.reach && Math.abs(at[1]) < w.reach); assert.ok(Math.abs(k.stream(...at)) > 1, w.id + ' au sec ' + at); }
    for (const d of w.drops) { const from = api.clearAt(k, ...d.at), way = api.around(k, from, {x: w.escape[0], z: w.escape[1]}); assert.ok(way.length, w.id + ' ' + d.id); }
  }
});
const vec = (p, r) => { const {up} = api.surfaceFrame(p); return {x: up.x * r, y: up.y * r, z: up.z * r}; };

test('le système des réserves est à part : ni tirage, ni exilé, ni changement des autres mondes', () => {
  assert.ok(!api.STAR_SYSTEMS.some(s => s.id === api.RESERVE_ID)); assert.ok(api.starSystem(api.RESERVE_ID));
  for (const w of RESERVES) assert.equal(api.banishedAt(api.RESERVE_ID, w.body), null);
  for (const s of api.STAR_SYSTEMS) for (const b of s.bodies) assert.equal(countryOf(b.id), null);
});

test('une proie que personne ne poursuit gagne la balise après la fenêtre, et la chasse se ferme', () => {
  const w = RESERVES[0], k = countryOf(w.body), h = openHunt(k, order(w.id, {prey: preyData.prey.map(p => p.id)})), seen = new Set(); let early = 0;
  for (let i = 0; i < 15 * 60 * HZ && h.phase !== 'extract'; i++) for (const c of stepHunt(k, h, 1 / HZ, input({at: {x: -900, z: -900}})).cues) { seen.add(c.type); if (c.type === 'gone' && h.tick < preyData.windowS * HZ) early++; }
  assert.equal(early, 0); assert.equal(h.phase, 'extract'); assert.ok(['window', 'boarding', 'gone', 'done'].every(c => seen.has(c))); assert.equal(api.huntTally(h).escaped, 4);
  assert.deepEqual(api.huntReward(h), {kits: 0, charge: 0}, 'rien n’est dû pour une chasse vide'); h.prey[0].mode = 'taken'; assert.ok(api.huntReward(h).kits > 0);
});

test('une proie voit, annonce son tir et blesse ; désarmée, elle ne tire jamais', () => {
  for (const armed of [true, false]) {
    const w = RESERVES[1], k = countryOf(w.body), h = openHunt(k, order(w.id, {prey: ['ilya-rhen'], armed})), p = h.prey[0]; let harm = 0, aimed = -1, shot = -1;
    const spot = [30, 26, 22].flatMap(d => [...Array(16)].map((_, i) => ({x: p.x + d * Math.sin(i * .3927), z: p.z - d * Math.cos(i * .3927)}))).find(q => api.sees(k, p, q)); assert.ok(spot);
    p.heading = api.toward(p, spot);
    for (let i = 0; i < 12 * HZ; i++) { const r = stepHunt(k, h, 1 / HZ, input({at: spot})); harm += r.harm.length; for (const c of r.cues) { if (c.type === 'aim' && aimed < 0) aimed = h.tick; if (c.type === 'shot' && shot < 0) shot = h.tick; } }
    if (armed) { assert.ok(harm > 0); assert.ok(shot - aimed >= HZ * .9, 'le coup est annoncé'); } else assert.deepEqual([harm, aimed, shot], [0, -1, -1]);
  }
});

test('capturer demande de tenir ; frapper quelqu’un à terre est une faute, sauf sans clan', () => {
  const a = fallen(); let cues = [];
  for (let i = 0; i < 1.6 * HZ; i++) cues.push(...stepHunt(a.k, a.h, 1 / HZ, input({at: a.at, holding: i > 2})).cues.map(c => c.type));
  assert.ok(cues.includes('taken') && cues.includes('done')); assert.equal(a.p.mode, 'taken'); assert.equal(a.h.faults, 0);
  for (const [doctrine, faults] of [['clan', 1], ['war', 1], ['rogue', 0]]) {
    const b = fallen({doctrine}), blow = {reachM: 3, arc: 3, damage: 200, far: false}; for (let i = 0; i < 3; i++) stepHunt(b.k, b.h, 1 / HZ, input({at: b.at, blow}));
    assert.equal(b.p.mode, 'dead'); assert.equal(b.h.faults, faults, doctrine);
  }
});

test('la descente pose le chasseur au sol, de jour, et le retour rend le hangar intact', () => {
  for (const w of RESERVES) for (const d of w.drops) {
    const log = api.dropLog(order(w.id, {drop: d.id}), site, jd); assert.ok(log, w.id + ' ' + d.id); assert.ok(api.validSpace(log)); assert.ok(log.exo.onFoot); assert.equal(log.exo.body, w.body);
  }
  const s = api.createSpeeState(), kept = structuredClone(s), memory = api.leaveHall(s, api.dropLog(order('vharuun'), site, jd)); assert.equal(s.phase, 'space'); assert.ok(api.isSpeeState(s));
  api.returnToHall(s, memory); assert.equal(s.phase, 'hangar'); assert.deepEqual([s.space, s.player, s.siteId], [kept.space, kept.player, kept.siteId]); assert.ok(api.isSpeeState(s));
  const far = api.createSpeeState(); api.leaveHall(far, api.dropLog(order('iskhel'), site, jd)); api.returnToHall(far); assert.ok(api.isSpeeState(far) && !far.space);
  assert.equal(api.dropLog(order('ailleurs'), site, jd), null); assert.equal(api.dropLog(order('vharuun', {prey: []}), site, jd), null);
});

test('la session rend la chasse jouée, l’écrit une fois, et garde un registre inconnu', () => {
  const map = new Map(), store = {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v)}, s = new api.ExoReserveSession(store), log = api.dropLog(order('vharuun'), site, jd); s.open(order('vharuun'));
  const now = {events: [], dodging: false, veiled: false, holding: false, heat: false, high: 0}; s.step(log, .05, now); const r = s.readout(log); assert.equal(r.prey.length, 1); assert.ok(!r.prey[0].known, 'une proie lointaine reste inconnue'); assert.ok(r.left > 470);
  s.hunt.prey[0].mode = 'gone'; for (let i = 0; i < 4; i++) s.step(log, .05, now); assert.equal(s.readout(log).goal.label, 'Vaisseau');
  Object.assign(log.exo, countryOf('reserve-vharuun').point(RESERVES[0].ship[0] + 8, RESERVES[0].ship[1])); for (let i = 0; i < 80 && !s.over; i++) s.step(log, .05, now); assert.ok(s.over);
  const report = s.close(jd); assert.equal(report.lost, false); assert.equal(report.escaped, 1); assert.equal(s.close(jd), null); assert.equal(JSON.parse(map.get(api.RESERVE_KEY)).hunts.length, 1);
  map.set(api.RESERVE_KEY, '{"version":9}'); const later = new api.ExoReserveSession(store); assert.ok(later.warning); later.persist(); assert.equal(map.get(api.RESERVE_KEY), '{"version":9}');
});

test('au camp des dépouilles, trancher les liens demande de tenir ; le captif désigne alors les proies', () => {
  const store = {getItem: () => null, setItem: () => {}}, s = new api.ExoReserveSession(store), log = api.dropLog(order('oth-varr'), site, jd), k = countryOf('reserve-oth-varr'), post = api.kinAt(k), now = {events: [], dodging: false, veiled: true, holding: false, heat: false, high: 0};
  s.open(order('oth-varr')); s.step(log, .05, now); assert.equal(s.readout(log).kin, null, 'trop loin'); assert.equal(api.kinAt(countryOf('reserve-vharuun')), null);
  Object.assign(log.exo, k.point(post.x + Math.sin(post.heading) * 1.6, post.z - Math.cos(post.heading) * 1.6)); s.step(log, .05, {...now, holding: true}); assert.ok(s.readout(log).kin.progress > 0); assert.ok(s.target(log));
  s.step(log, .05, now); assert.equal(s.readout(log).kin.progress, 0, 'lâcher annule'); assert.equal(s.scene(log).kin.freed, null);
  for (let i = 0; i < 60; i++) s.step(log, .05, {...now, holding: true});
  assert.ok(s.scene(log).kin.freed >= 0); assert.equal(s.readout(log).kin, null); assert.ok(s.readout(log).prey.every(p => p.known));
});

test('les coups de feu se font entendre de loin ; les deux portes latérales mènent au conseil', () => {
  const k = countryOf('reserve-vharuun'), e = {...k.point(0, 0), heading: 0, body: 'reserve-vharuun'}, cue = (x, type = 'shot') => ({type, at: {x, z: 0}, id: 'ilya-rhen'});
  const [near] = api.preySounds([cue(20)], e), [far] = api.preySounds([cue(200)], e); assert.ok(near.gain > far.gain && far.gain > 0); assert.deepEqual(api.preySounds([cue(5, 'fault')], e), []);
  const at = a => ({x: 36 * Math.sin(a), z: 103 + 36 * Math.cos(a)}); assert.ok(api.atReserveDoor(at(-.62)) !== api.atReserveDoor(at(.62)) && api.atArenaDoor(at(-.62)) !== api.atArenaDoor(at(.62)) && !api.atReserveDoor(at(0)) && !api.atArenaDoor(at(0)) && api.atWarDoor(at(0)));
});
