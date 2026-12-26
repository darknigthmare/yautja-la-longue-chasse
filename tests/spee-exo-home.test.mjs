/** The first city: an open country with three levels, three suns, its people, and doors that open. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const root = f => new URL('../' + f, import.meta.url), json = f => JSON.parse(readFileSync(root(f), 'utf8'));
const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(root('app/game/spee/')), contents: `
  export * from './exoReserve'; export * from './exoHome'; export * from './exoHomeSession'; export * from './reserveDrop'; export {reserveBody} from './exoReserveBodies';
  export {makeTerrain} from './exoTerrain'; export {starSystem, stellarPositions, STAR_SYSTEMS} from './starCatalog'; export {validSpace} from './space'; export {identityOf} from './exoIdentity';
  export {hunterLook} from './yautjaRoster'; export {rotateBody} from './reserveDrop';`.replace(` export {rotateBody} from './reserveDrop';`, '')},
  bundle: true, write: false, platform: 'node', format: 'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')).catch(e => { throw Error(String(e.message).slice(0, 400)); });
const {HOME, HOME_ID, HOME_SERVICES, RESIDENTS, residentAt, countryOf, ZIGGURAT, zigguratStep} = api, k = countryOf(HOME.body), level = HOME.level, place = id => HOME.places.find(p => p.id === id), high = (x, z) => k.floor(x, z) - level;
const log = api.homeLog({lat: 43.7, lon: 7.4}, 2461398.5), stand = (x, z) => { const l = structuredClone(log); Object.assign(l.exo, k.point(x, z)); return l; }, angle = (p, q) => Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) * 180 / Math.PI;

test('on arrive aux quais, à pied, dans un système qui n’est pas sur la carte publique', () => {
  assert.ok(log && api.validSpace(log)); assert.equal(log.exo.body, HOME.body); assert.ok(log.exo.onFoot); assert.ok(!api.STAR_SYSTEMS.some(s => s.id === HOME_ID));
  assert.equal(new api.ExoHomeSession().readout(log).place, 'Port des Chasses');
});
test('trois soleils tiennent un triangle, ouvert dans le ciel, à toute date', () => {
  const s = api.starSystem(HOME_ID); assert.equal(s.suns.length, 3);
  const seen = t => { const at = api.stellarPositions(s, t), b = at.get(HOME.body); return s.suns.map(u => { const p = at.get(u.id), v = [p.x - b.x, p.y - b.y, p.z - b.z], l = Math.hypot(...v); return v.map(c => c / l); }); };
  const a = seen(log.interstellar.time); for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) assert.ok(Math.abs(angle(a[i], a[j]) - 7.7) < .4, 'écart ' + angle(a[i], a[j]));
  for (const t of [0, 3e6, 9e7]) { const at = api.stellarPositions(s, t), p = s.suns.map(u => at.get(u.id)), d = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y, p[i].z - p[j].z)); assert.ok(Math.max(...d) / Math.min(...d) < 1.0001); }
});
test('les étages sont ceux de la ville 2D, et chaque rue se marche sans obstacle ni saut', () => {
  for (const [id, y] of [['quai', 0], ['marche', 0], ['terrasse', 12], ['temple', 12], ['bastion', 12], ['trone', 24.8], ['refuge', -14]]) assert.ok(Math.abs(high(...place(id).at) - y) < .1, id + ' à ' + high(...place(id).at));
  for (const t of k.trails) for (let i = 1; i < t.path.length; i++) {
    const [p, q] = [t.path[i - 1], t.path[i]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2); let last;
    for (let j = 0; j <= n; j++) { const x = p[0] + (q[0] - p[0]) * j / n, z = p[1] + (q[1] - p[1]) * j / n, y = k.floor(x, z); assert.equal(k.top(x, z), 0, t.name + ' ' + [x, z].map(Math.round)); if (last !== undefined) assert.ok(Math.abs(y - last) < .4, t.name + ' marche de ' + (y - last)); last = y; }
  }
});
test('la pyramide se gravit par son escalier et porte neuf gradins', () => {
  const g = HOME.works.find(w => w.kind === 'ziggurat'), [x, z] = g.at; assert.equal(ZIGGURAT.steps, 9); let last = 0;
  for (let i = 0; i < 9; i++) { const {half, h} = zigguratStep(g, i); assert.ok(h > last); last = h; assert.ok(Math.abs(k.top(x - half + .8, z) - h) < 1, 'gradin ' + i); }
  for (let v = z + g.w / 2 + 6, y = k.floor(x, v); v > z + 11; v -= .5) { const n = k.floor(x, v); assert.ok(n - y < .75, 'marche de ' + (n - y).toFixed(2)); y = n; }
  assert.ok(high(x, z + 9) > 57);
});
test('la roche fondue coule au fond du gouffre, bien plus bas que les rues', () => {
  const id = api.identityOf(api.starSystem(HOME_ID).bodies[0]); assert.deepEqual(id.stream, HOME.molten);
  for (const c of [[-430, 285], [0, 276], [190, 332]]) { assert.ok(high(...c) < -40); assert.ok(Math.abs(k.stream(...c)) < .1); }
});
test('les 98 habitants de la ville 2D gardent leur métier et marchent sans traverser un mur', () => {
  assert.equal(RESIDENTS.length, 98); assert.equal(new Set(RESIDENTS.map(r => r.id)).size, 98);
  const known = json('app/game/spee/data/exoHome.json').people.map(p => p[0]); assert.deepEqual(RESIDENTS.map(r => r.role), known);
  for (const r of RESIDENTS) {
    assert.equal(api.hunterLook(r.look).id, r.look); assert.ok(r.length > 8, r.role); let was;
    for (let t = 0; t < 200; t += .5) { const n = residentAt(r, t); assert.equal(k.top(n.x, n.z), 0, r.role + ' ' + r.home); if (was) assert.ok(Math.hypot(n.x - was.x, n.z - was.z) < 4, r.role); was = n; }
    assert.deepEqual(residentAt(r, 12345), residentAt(r, 12345));
  }
});
test('chaque porte répond, et une personne proche parle avant elle', () => {
  const alone = s => { const [x, z] = place(s.at).at; for (let i = 0; i < 90; i++) { const l = stand(x, z); l.interstellar.time += i * 9; if (RESIDENTS.every(r => { const n = residentAt(r, l.interstellar.time); return Math.hypot(n.x - x, n.z - z) > 3.6; })) return l; } throw Error(s.at); };
  for (const s of HOME_SERVICES) { const home = new api.ExoHomeSession(), l = alone(s), turn = home.act(l, () => 'mots'); assert.equal(turn.do, s.do, s.at); if (s.words) assert.ok(s.words.includes(turn.text)); assert.equal(home.readout(l).said.text, turn.text); }
  assert.deepEqual([...new Set(HOME_SERVICES.map(s => s.do))].sort(), ['arena', 'arms', 'audience', 'care', 'gear', 'leave', 'rank', 'records', 'word']);
  // Someone who walks by does not close the door.
  const forge = HOME_SERVICES.find(s => s.at === 'forges'), [fx, fz] = place('forges').at; let crossed = 0;
  for (let i = 0; i < 400; i++) { const l = stand(fx, fz); l.interstellar.time += i * 3; const near = Math.min(...RESIDENTS.map(r => { const n = residentAt(r, l.interstellar.time); return Math.hypot(n.x - fx, n.z - fz); })); if (near < 1.4 || near > 3.3) continue; crossed++; assert.equal(new api.ExoHomeSession().act(l, () => 'mots').do, forge.do); }
  assert.ok(crossed > 0);
  const r = RESIDENTS[9], t = log.interstellar.time, n = residentAt(r, t), l = stand(n.x + 1, n.z), home = new api.ExoHomeSession(); assert.equal(home.readout(l).act, 'talk'); assert.equal(home.act(l, () => 'non').do, 'talk'); assert.ok(home.scene(l).talking);
});
test('aucun texte de la cité ne cite la franchise', () => { assert.doesNotMatch(JSON.stringify(json('app/game/spee/data/exoHome.json')), /yautja prime|predator|badlands|\bavp\b/i); });
test('chaque ouvrage a un corps, plus léger de loin', () => {
  const hues = {rock: '#7c6148', live: '#4f4430', soil: '#33261d', glow: '#ff8630', biome: 'desert'}, seen = new Set();
  for (const w of HOME.works) {
    const key = w.kind + (w.form ?? w.crest ?? ''); if (seen.has(key)) continue; seen.add(key);
    const path = w.at ? [] : api.workPath(w), size = d => { const g = api.reserveBody(w, path, () => 0, hues, d, 3), p = g.getAttribute('position'); for (let i = 0; i < p.array.length; i += 7) assert.ok(Number.isFinite(p.array[i]), key); return g.index.count / 3; };
    const near = size(1), far = size(.22); assert.ok(near > 20, key); assert.ok(far <= near, key); assert.ok(near < 60000, key + ' ' + near);
  }
});
