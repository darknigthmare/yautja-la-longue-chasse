import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles: [bundle]} = await build({stdin: {contents: ['starCatalog', 'exoBestiary', 'exoCityPlan', 'exoCityRules', 'exoCityMesh', 'exoTerrain', 'exoSurface', 'exoRuins', 'exoNaturalist'].map(n => `export * from './${n}';`).join('') + "export {ExoCitySession} from './exoCitySession';", resolveDir: new URL('../app/game/spee', import.meta.url).pathname}, bundle: true, write: false, format: 'esm', logLevel: 'error'});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'));
const {mul, surfaceFrame, surfacePoint} = m;
const worlds = m.STAR_SYSTEMS.flatMap(s => m.starSystem(s.id).bodies.map(b => ({system: s.id, body: b.id, b}))).filter(w => m.exoHuntBody(w));
const inhabited = worlds.filter(w => m.hasCities(w.b));
const found = new Map();
/** First city met while walking round a world. */
function cityOf(w) {
  if (!found.has(w.body)) {
    const terrain = m.makeTerrain(w.b); let city;
    for (let i = 0; i < 200 && !city; i++) city = terrain.cities.near(mul(surfaceFrame({lat: -60 + (i * 37) % 120, lon: (i * 71) % 360 - 180}).up, w.b.radius), 14000)[0]?.city;
    found.set(w.body, {...w, terrain, city});
  }
  return found.get(w.body);
}
const at = ({city, b}, x, z) => surfacePoint(m.cityPoint(city, x, z, b.radius));
const first = cityOf(inhabited[0]), calm = {inside: true, veiled: false, dodging: false, reachM: 3, arc: .94, rangeM: 58, damage: 32, holding: false, still: true};
const fresh = (c = first.city) => m.wakeCity(c, 100, m.newCityRegister());
/** Alone with one foe on an open square: no other actor blurs the reading. */
function duel(kind, over = {}) {
  const s = fresh(), f = {...s.foes[0], kind, hp: m.cityTuning.foes[kind].hp, x: 0, z: 14, y: 0, yaw: Math.PI, ...over};
  s.foes = [f]; return {s, f, at: {x: 0, y: 0, z: 0, yaw: 0, pitch: 0}};
}
const run = (s, seconds, input) => { const out = {harm: [], cues: []}; for (let i = 0; i < seconds * 40; i++) { const r = m.stepCity(s, 1 / 40, input); out.harm.push(...r.harm); out.cues.push(...r.cues); } return out; };

test('un monde sur trois porte des cités, jamais la Terre', () => {
  assert.ok(inhabited.length >= 8 && inhabited.length <= worlds.length / 2, inhabited.length + ' / ' + worlds.length);
  assert.ok(!m.hasCities({id: 'earth', kind: 'planet'}));
  for (const w of inhabited) assert.ok(cityOf(w).city, w.body);
  assert.ok(new Set([...found.values()].map(w => w.city.style)).size >= 4);
});
test('le sol est plat sous la cité et rejoint le pays sans marche', () => {
  for (const w of [...found.values()].slice(0, 6)) {
    const {city, terrain, b} = w;
    for (const [x, z] of [[0, 0], [90, -120], [-200, 60]]) assert.ok(Math.abs(terrain.sample(at(w, x, z)) - city.level) < 1e-6);
    let last = city.level;
    for (let d = city.radius - 4; d < city.radius + 200; d += 2) { const h = terrain.sample(at(w, d, 0)); assert.ok(Math.abs(h - last) < 14, w.body + ' ' + d); last = h; }
    assert.equal(m.makeTerrain(b).cities.near(mul(city.up, b.radius), 10)[0].city.id, city.id);
  }
});
test('les murs se grimpent et les toits portent', () => {
  const {city, terrain} = first, tower = city.lots.flatMap(l => l.parts).sort((a, b) => b.h - a.h)[0];
  assert.ok(tower.h > 60 && tower.h < 220);
  const top = at(first, tower.x, tower.z);
  assert.ok(Math.abs(terrain.footing(top) - city.level - tower.h) < .01);
  assert.equal(terrain.sample(top), city.level);
  const wall = m.wallAt(at(first, tower.x + tower.w - tower.lean / 2, tower.z), terrain);
  assert.ok(wall.steep);
  // Every street stays open.
  for (let i = -4; i <= 4; i++) assert.equal(m.roofAt(city, i * 46, 23), 0);
});
test('rien d’autre n’est bâti ni ne pousse dans une cité', () => {
  for (const w of [...found.values()].slice(0, 5)) {
    const p = at(w, 0, 0), {terrain} = w;
    assert.equal(m.ruinsNear(w, p, w.city.radius, terrain).length, 0);
    assert.equal(m.hamletsNear(w, p, w.city.radius, terrain).length, 0);
  }
});
test('le vaisseau passe au-dessus des toits et ne se pose pas dans la cité', () => {
  const {city} = first;
  assert.ok(m.citySky({city, distance: 0}) > city.ceiling + 30);
  assert.equal(m.citySky({city, distance: city.radius + 200}), 0);
  assert.equal(m.citySky(null), 0);
});
test('une sentinelle remarque, puis donne l’alerte ; le voile et le dos protègent', () => {
  const seen = duel('garde'), r = run(seen.s, 3, {...calm, at: seen.at});
  assert.ok(r.cues.some(c => c.type === 'seen')); assert.equal(seen.s.level, 1);
  const veiled = duel('garde'); run(veiled.s, 3, {...calm, at: veiled.at, veiled: true}); assert.equal(veiled.s.level, 0);
  const behind = duel('garde', {yaw: 0, goal: {x: 0, z: 90}}); run(behind.s, 2, {...calm, at: behind.at}); assert.equal(behind.s.level, 0);
});
test('une frappe dans le dos abat une sentinelle calme sans alerter', () => {
  const {s, f, at} = duel('garde', {yaw: 0, z: 2, hp: 70}), r = m.stepCity(s, 0, {...calm, at, weapon: 'blade'});
  assert.equal(f.mode, 'dead'); assert.ok(r.cues.some(c => c.type === 'silent')); assert.equal(s.level, 0);
});
test('un tir annoncé s’évite en quittant la ligne', () => {
  const shot = move => {
    const {s, at} = duel('garde', {z: 20}); s.level = 1; s.last = {...at}; s.seen = 0; let hurt = 0;
    for (let i = 0; i < 40 * 8; i++) { const told = s.foes[0].mode === 'tell' && s.foes[0].until - s.tick < 8 || s.bolts.length; const here = {...at, x: move && told ? 3 : 0}; hurt += m.stepCity(s, 1 / 40, {...calm, at: here}).harm.length; }
    return hurt;
  };
  assert.ok(shot(false) >= 2); assert.equal(shot(true), 0);
});
test('l’alerte monte, appelle l’exécuteur, puis retombe quand la trace est perdue', () => {
  const s = fresh(), at = {x: 0, y: 0, z: 0, yaw: 0, pitch: 0};
  Object.assign(s.foes[0], {x: 0, z: 14, y: 0, yaw: Math.PI});
  for (let i = 0; i < 40 * 60; i++) { m.stepCity(s, 1 / 40, {...calm, dodging: true, at}); }
  assert.equal(s.level, 3); assert.ok(s.foes.some(f => f.kind === 'executeur')); assert.ok(s.foes.length < 40);
  run(s, 70, {...calm, at: {...at, x: 900}, inside: false}); assert.equal(s.level, 0);
});
test('les gardes restent dans les rues', () => {
  const s = fresh();
  for (let i = 0; i < 40 * 60; i++) m.stepCity(s, 1 / 40, {...calm, inside: false, at: {x: 900, y: 0, z: 900, yaw: 0, pitch: 0}});
  const guards = s.foes.filter(f => f.kind === 'garde'), born = fresh().foes;
  for (const f of guards) assert.ok(m.roofAt(first.city, f.x, f.z) < .7, f.id);
  assert.ok(guards.filter((f, i) => Math.hypot(f.x - born[i].x, f.z - born[i].z) > 5).length > guards.length / 2);
});
test('le blindage de face impose de tourner autour', () => {
  const front = duel('cuirasse', {z: 2.5, yaw: Math.PI, mode: 'move'}), rear = duel('cuirasse', {z: 2.5, yaw: 0, mode: 'move'});
  m.stepCity(front.s, 0, {...calm, at: front.at, weapon: 'blade'}); m.stepCity(rear.s, 0, {...calm, at: rear.at, weapon: 'blade'});
  assert.ok(250 - rear.f.hp > 4 * (250 - front.f.hp));
});
test('la cible change avec la saison et ne donne qu’une marque', () => {
  const kinds = new Set(Array.from({length: 40}, (_, i) => m.wantedIn(first.city, i).kind)); assert.equal(kinds.size, 3);
  const r = m.takeContract(m.newCityRegister(), first.city.id, 3), s = m.wakeCity(first.city, 95, r), after = m.markWanted(r, s, 95);
  assert.equal(after.contract, null); assert.equal(after.marks[0].called, true); assert.equal(m.markWanted(after, s, 96), after);
  assert.ok(!m.wakeCity(first.city, 96, after).foes.some(f => f.id === 'banni'));
});
test('le registre refuse ce qui est forgé et garde ce qu’il ne sait pas lire', () => {
  const r = m.visitCity(m.newCityRegister(), first, first.city.id, 2461000);
  assert.ok(m.validCities(JSON.parse(JSON.stringify(r))));
  for (const bad of [{...r, honour: 1}, {...r, version: 2}, {...r, visits: [...r.visits, ...r.visits]}, {...r, visits: [{...r.visits[0], body: 'earth'}]}, {...r, contract: {city: 'x'}}]) assert.ok(!m.validCities(bad));
  let kept = '{"version":9}'; const store = {getItem: () => kept, setItem: (_, v) => { kept = v; }}, session = new m.ExoCitySession(store);
  assert.ok(session.locked); session.persist(); assert.equal(kept, '{"version":9}');
  kept = null; new m.ExoCitySession(store).persist(); assert.equal(kept, null, 'rien vu, rien écrit');
});
test('la pierre dessinée est celle que l’on grimpe', () => {
  const g = m.cityMesh(first.city), p = g.attributes.position.array, n = g.attributes.normal.array, f = g.attributes.face.array; let roofs = 0;
  assert.ok(p.every(Number.isFinite) && n.every(Number.isFinite)); assert.ok(p.length / 9 < 60000, 'triangles ' + p.length / 9);
  // Every drawn roof of the plan stands at the height that carries a hunter there.
  for (let i = 0; i < p.length / 9; i++) {
    if (f[i * 12 + 2] !== m.FACE.roof || n[i * 9 + 1] < .99) continue;
    const c = [0, 1, 2].map(k => (p[i * 9 + k] + p[i * 9 + 3 + k] + p[i * 9 + 6 + k]) / 3), held = m.roofAt(first.city, c[0], -c[2]);
    if (c[1] < 1 || Math.hypot(c[0], c[2]) < 12) continue;
    assert.ok(held >= c[1] - .3, 'toit ' + c.map(Math.round) + ' porte ' + held); roofs++;
  }
  assert.ok(roofs > 100, 'toits ' + roofs);
});
