/** The living catalogue of SPEE: how many kinds, how they fit their world, and the soundness of every body. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoLineages'; export {identityOf} from './exoIdentity'; export * from './exoBodies'; export * from './exoPeoples'; export * from './exoBestiary';
  export * from './ExoLife'; export {LIVE_SLOTS} from './exoLiving'; export {STAR_SYSTEMS, starSystem} from './starCatalog'; export {Matrix4, Color, DataTexture} from 'three';
`}, bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.css': 'empty'}});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const all = api.lineages(), kingdoms = Object.keys(all);
const worlds = api.STAR_SYSTEMS.flatMap(({id}) => api.starSystem(id).bodies.map(b => ({w: {system: id, body: b.id}, b}))).filter(({w}) => api.exoHuntBody(w));

test('chaque règne compte plus de deux cents espèces, toutes différentes', () => {
  assert.deepEqual(kingdoms.sort(), ['beast', 'people', 'plant', 'snare', 'titan']);
  const names = new Set(), ids = new Set();
  assert.ok(all.titan.length >= 200 && all.titan.every(l => l.size >= 3.4), 'colosses');
  for (const k of kingdoms) {
    assert.ok(all[k].length > 200, `${k} : ${all[k].length}`);
    for (const l of all[k]) {
      assert.ok(!names.has(l.name), 'nom répété ' + l.name); names.add(l.name);
      assert.ok(!ids.has(l.id)); ids.add(l.id);
      assert.equal(api.lineage(l.id), l); assert.ok(l.note.length > 5);
    }
  }
});

test('un monde garde toujours les mêmes espèces, et deux mondes voisins ne se ressemblent pas', () => {
  const seen = new Set();
  for (const {w, b} of worlds) {
    const life = api.ecologyOf(w, b.biome), again = api.ecologyOf({...w}, b.biome);
    assert.deepEqual(again, life);
    assert.equal(new Set(Object.values(life.beasts).map(l => l.id)).size, 4);
    assert.ok(life.snares.length >= 3 && life.plants.length === 3 && life.sky.length && life.floor.length);
    // A world only borrows from other biomes the plants its signature is known for.
    const loved = api.identityOf(b).plans ?? [];
    for (const l of [...life.plants.flat(), ...life.snares]) assert.ok(!l.biomes || l.biomes.includes(b.biome) || loved.includes(l.plan), l.name + ' hors de son biome');
    seen.add([...Object.values(life.beasts), ...life.plants.flat(), ...life.snares].map(l => l.id).join());
  }
  assert.equal(seen.size, worlds.length);
  const inhabited = worlds.filter(({w, b}) => api.ecologyOf(w, b.biome).people).length;
  assert.ok(inhabited > worlds.length * .4 && inhabited < worlds.length * .85);
});

/** Volume enclosed by the outward faces: negative when a body is inside out. */
function volume(g) {
  const p = g.attributes.position.array, i = g.index.array; let v = 0;
  for (let n = 0; n < i.length; n += 3) {
    const [a, b, c] = [i[n] * 3, i[n + 1] * 3, i[n + 2] * 3];
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}
const sound = (g, label) => {
  for (const [name, a] of Object.entries(g.attributes)) assert.ok(a.array.every(Number.isFinite), label + ' : ' + name);
  const n = g.attributes.normal.array;
  for (let i = 0; i < n.length; i += 3) assert.ok(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < .02, label + ' : normale');
  assert.ok(Math.max(...g.index.array.slice(0, 3000)) < g.attributes.position.count);
  assert.ok(Object.keys(g.attributes).length + Object.keys(api.LIVE_SLOTS).length + 2 <= 16, label + ' : attributs');
};

test('tous les corps sont pleins, tournés vers l’extérieur et tiennent leur budget', () => {
  for (const k of kingdoms) for (const l of all[k]) {
    const far = api.lineageBody(l, .16), triangles = far.index.count / 3;
    sound(far, l.name);
    assert.ok(triangles < (k === 'titan' ? 6500 : 2700), `${l.name} de loin : ${triangles}`);
    if (k === 'beast' || k === 'people') assert.ok(volume(far) > 0, l.name + ' retourné');
    far.dispose();
  }
  for (const k of kingdoms) for (const l of all[k].filter((_, i) => i % 9 === 0)) {
    const near = api.lineageBody(l, 1), triangles = near.index.count / 3;
    sound(near, l.name);
    assert.ok(triangles > 600 && triangles < (k === 'titan' ? 26000 : 16000), `${l.name} de près : ${triangles}`);
    near.dispose();
  }
  for (const l of all.people.filter((_, i) => i % 5 === 0)) { const home = api.peopleHome(l, 1); sound(home, 'maison ' + l.name); assert.ok(home.index.count / 3 < 9000); home.dispose(); }
});

test('deux individus d’une espèce diffèrent sans la quitter', () => {
  const l = all.beast[0], seen = new Set();
  for (let i = 0; i < 200; i++) {
    const {me, tint} = api.dress(l, i / 200);
    assert.ok(me.size > .7 && me.size < 1.35 && me.girth > .8 && me.girth < 1.25);
    for (const c of [tint.r, tint.g, tint.b]) assert.ok(c > .6 && c < 1.4);
    seen.add([me.size, me.girth, me.tint].map(n => n.toFixed(3)).join());
  }
  assert.ok(seen.size > 190);
});

test('un lot par espèce et par distance, jamais au-delà de sa capacité', () => {
  const noise = new api.DataTexture(new Uint8Array(4), 1, 1), u = v => ({value: v});
  const pools = new api.LivingPools({grainMap: u(noise), wet: u(0), loose: u(0), looseTint: u(new api.Color()), exoClock: u(0), exoGust: u(0)});
  const m = new api.Matrix4(), white = new api.Color(1, 1, 1), l = all.beast[3];
  for (let round = 0; round < 2; round++) {
    pools.begin();
    for (let i = 0; i < 60; i++) pools.add(l, 0, m, white, {stride: i});
    pools.add(l, 1, m, white, {}); pools.add(all.plant[0], 2, m, white, {});
    pools.finish();
  }
  assert.equal(pools.root.children.length, 3);
  const [near] = pools.root.children;
  assert.equal(near.count, near.instanceMatrix.count); assert.ok(near.count < 60);
  assert.equal(near.geometry.attributes.gait.getX(5), 5);
  pools.begin(); pools.finish(); assert.ok(pools.root.children.every(d => !d.visible));
  pools.clear(); assert.equal(pools.root.children.length, 0); pools.dispose();
});
