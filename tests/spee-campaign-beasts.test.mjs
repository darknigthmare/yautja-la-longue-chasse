/** The ten beasts of the first part of the game, in three dimensions: their names, their bodies and the worlds where they live. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * from './exoLineages'; export {lineageBody} from './exoBodies'; export {beastBuild} from './exoBeasts'; export {planOf} from './exoMonsters'; export {exoHuntBody} from './exoBestiary'; export {STAR_SYSTEMS, starSystem} from './starCatalog';
`}, bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.css': 'empty'}});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const roster = await readFile(new URL('../app/game/enemyRosterV7.ts', import.meta.url), 'utf8');
const worlds = api.STAR_SYSTEMS.flatMap(({id}) => api.starSystem(id).bodies.map(b => ({w: {system: id, body: b.id}, b}))).filter(({w}) => api.exoHuntBody(w));

test('les dix bêtes portent le nom de leur fiche et se retrouvent par leur identifiant', () => {
  assert.equal(api.campaignBeasts.length, 10);
  for (const l of api.campaignBeasts) {
    assert.ok(roster.includes(`id: "${l.kin}",\n    name: "${l.name}"`), l.kin + ' : ' + l.name);
    assert.equal(api.lineage(l.id), l);
    assert.ok(api.planOf(l).attack && api.beastBuild(l).hip >= 0);
  }
});

test('chaque corps est sain, tourné vers l’extérieur et tient son budget, de près comme de loin', () => {
  for (const l of api.campaignBeasts) for (const [detail, most] of [[1, 24000], [.42, 9500], [.16, 3600]]) {
    const g = api.lineageBody(l, detail), p = g.attributes.position.array, i = g.index.array, triangles = i.length / 3; let volume = 0;
    for (const [name, a] of Object.entries(g.attributes)) assert.ok(a.array.every(Number.isFinite), l.name + ' : ' + name);
    for (let n = 0; n < i.length; n += 3) {
      const [a, b, c] = [i[n] * 3, i[n + 1] * 3, i[n + 2] * 3];
      volume += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
    }
    assert.ok(volume > 0, l.name + ' retourné'); assert.ok(triangles < most, `${l.name} à ${detail} : ${triangles}`);
    g.computeBoundingBox(); if (l.plan !== 'voilier') assert.ok(g.boundingBox.min.y > -.08 && g.boundingBox.min.y < .08, `${l.name} ne touche pas le sol : ${g.boundingBox.min.y}`);
    g.dispose();
  }
});

test('elles vivent sur une part des mondes, dans leur biome et sous leurs couleurs', () => {
  let met = 0; const seen = new Set();
  for (const {w, b} of worlds) {
    const life = api.ecologyOf(w, b.biome), found = [...Object.entries(life.beasts), ...life.sky.map(l => ['sky', l])].filter(([, l]) => l.kin);
    if (!found.length) continue;
    // What flies is hunted, and crosses the sky too: one lineage, two places.
    assert.equal(new Set(found.map(([, l]) => l.kin)).size, 1); assert.ok(found.length === 1 || found[0][1].roles.includes('sky'));
    const [[role, l]] = found; met++; seen.add(l.kin);
    assert.ok(l.biomes.includes(b.biome) && l.roles.includes(role), `${l.name} sur ${w.body}`);
    assert.deepEqual(l.hues, api.lineage(l.id).hues);
  }
  assert.ok(met >= worlds.length * .15 && met <= worlds.length * .5, `${met} mondes sur ${worlds.length}`);
  assert.equal(seen.size, 10, [...seen].join());
});
