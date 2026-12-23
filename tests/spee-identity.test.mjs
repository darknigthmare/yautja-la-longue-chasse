/** Every world has a character of its own, always the same one. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: 'app/game/spee', contents: `
  export {STAR_SYSTEMS, starSystem, mul} from './starCatalog'; export {exoHuntBody} from './exoBestiary'; export * from './exoIdentity';
  export {ecologyOf, lineage, plantAt} from './exoLineages'; export {makeTerrain, surfaceFrame, travel, rangeTo} from './exoTerrain';
  export {landmarksNear, landmarkTuning, feet} from './exoLandmarks'; export {hamletsNear, inStream, snaresNear, newNaturalist} from './exoNaturalist';
  export {titansNear, newTitanRegister} from './exoTitanRules';`}, bundle: true, format: 'esm', platform: 'node', write: false});
const s = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const worlds = s.STAR_SYSTEMS.flatMap(({id}) => s.starSystem(id).bodies.map(b => ({w: {system: id, body: b.id}, b}))).filter(({w}) => s.exoHuntBody(w));
const spots = (radius, n) => Array.from({length: n}, (_, i) => s.travel({lat: 12, lon: 20}, i * 2.4, i * radius * .012, radius));
const at = (t, p) => { const v = s.mul(s.surfaceFrame(p).up, t.radius); return [v.x, v.y, v.z]; };

test('deux mondes d’un même système n’ont jamais la même signature, et toutes servent', () => {
  const seen = new Set();
  for (const {id} of s.STAR_SYSTEMS) {
    const keys = worlds.filter(({w}) => w.system === id).map(({b}) => s.identityOf(b).key);
    assert.equal(new Set(keys).size, keys.length, id + ' ' + keys);
    keys.forEach(k => seen.add(k));
  }
  assert.deepEqual(s.signatureKeys.filter(k => !seen.has(k)), []);
});

test('deux mondes de même signature gardent des couleurs, des plantes ou des bêtes différentes', () => {
  const prints = worlds.map(({w, b}) => { const e = s.ecologyOf(w, b.biome); return JSON.stringify([s.identityOf(b).tones[1], e.plants.flat().map(l => l.id + l.seed), Object.values(e.beasts).map(l => l.id)]); });
  assert.equal(new Set(prints).size, worlds.length);
});

test('la même plante porte d’autres branches et d’autres teintes sur un autre monde, sous le même nom', () => {
  const met = new Map(); let grafted = 0;
  for (const {w, b} of worlds) for (const l of s.ecologyOf(w, b.biome).plants.flat()) {
    const other = met.get(l.id), native = s.lineage(l.id);
    assert.equal(l.name, native.name); assert.equal(l.size, native.size); assert.equal(l.plan, native.plan);
    if (other) { assert.notEqual(other.seed, l.seed); assert.notDeepEqual(other.hues, l.hues); grafted++; }
    met.set(l.id, l);
  }
  assert.ok(grafted > 40, String(grafted));
});

test('le caractère d’un monde ne dépend ni de l’ordre des visites ni du passé', () => {
  const id = worlds.map(({b}) => JSON.stringify(s.identityOf(b)));
  assert.deepEqual([...worlds].reverse().map(({b}) => JSON.stringify(s.identityOf({...b}))).reverse(), id);
});

test('un monde compte plusieurs provinces, dont la flore ne se recouvre pas entièrement', () => {
  for (const {w, b} of worlds.filter((_, i) => i % 6 === 0)) {
    const t = s.makeTerrain(b), life = s.ecologyOf(w, b.biome), lands = spots(b.radius, 160).map(p => t.province(...at(t, p)));
    assert.ok(lands.every(v => v >= 0 && v <= 2));
    assert.ok(new Set(lands.map(Math.round)).size >= 2, b.id);
    const kinds = land => new Set(Array.from({length: 200}, (_, i) => s.plantAt(life, .038 + i / 215, i * 7, land)?.id));
    assert.notDeepEqual([...kinds(0)].sort(), [...kinds(2)].sort());
  }
});

test('les rivières creusent leur lit, restent guéables, et rien n’y est bâti ni enraciné', () => {
  const rivers = worlds.filter(({b}) => s.identityOf(b).stream); assert.ok(rivers.length > 12);
  let wet = 0;
  for (const {w, b} of rivers.slice(0, 6)) {
    const t = s.makeTerrain(b), register = s.newNaturalist();
    for (const p of spots(b.radius, 900)) if (Math.abs(t.stream(...at(t, p))) < .4) wet++;
    for (const p of spots(b.radius, 5)) {
      for (const {site} of s.landmarksNear(w, p, 1200, t)) assert.ok(!s.inStream(site, t), site.kind);
      for (const {site} of s.hamletsNear(w, p, 1500, t)) assert.ok(!s.inStream(site, t));
      for (const {site} of s.snaresNear(register, w, p, 300, t, 2460000)) assert.ok(!s.inStream(site, t));
    }
  }
  assert.ok(wet > 10, String(wet));
  const dry = worlds.find(({b}) => !s.identityOf(b).stream).b, t = s.makeTerrain(dry);
  assert.ok(spots(dry.radius, 300).every(p => Math.abs(t.stream(...at(t, p))) > 1));
});

test('chaque repère d’une signature existe, avec une emprise pour le chasseur', () => {
  for (const {b} of worlds) for (const kind of Object.keys(s.identityOf(b).landmarks)) { assert.ok(s.landmarkTuning.kinds[kind], kind); for (const form of [0, 1, 2]) assert.ok(s.feet(kind, form).length, kind); }
  // The crystal cave has one way in: nothing stands in front of its heart.
  for (const form of [0, 1, 2]) for (let z = 0; z > -4; z -= .1) assert.ok(s.feet('geode', form).every(([x, y, r]) => Math.hypot(x, y - z) > r + .3), 'z ' + z);
});

test('les tortues-mondes marchent sur leur monde, bien plus grandes qu’ailleurs', () => {
  const home = worlds.filter(({b}) => s.identityOf(b).titan); assert.ok(home.length);
  for (const {w, b} of home) {
    const t = s.makeTerrain(b), all = spots(b.radius, 40).flatMap(p => s.titansNear(s.newTitanRegister(), w, p, 2600, t, 2460000));
    assert.ok(all.length, b.id);
    for (const {site} of all) assert.ok(site.size > s.lineage(site.lineage).size * 1.8);
  }
});
