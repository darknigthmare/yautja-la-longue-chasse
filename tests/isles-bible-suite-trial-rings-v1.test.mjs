// Recette D1 (13 December 2026): every ring of the eleven suite courses, resolved on the generated archipelago exactly as
// IslesModeV1 builds it (Bible generator, Nihon, underground registry) with the mode's surface function (tile height,
// buildings included), is above its surface, clear of geometry, reachable, and above the course's `failBelow`.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: [
  'export * from "./app/game/isles/islesArchipelagoGenV1";',
  'export * from "./app/game/isles/islesBibleWorldZonesV1";',
  'export * from "./app/game/isles/islesBibleWorldLifeV1";',
  'export * from "./app/game/isles/islesUndergroundRegistryV1";',
  'export * from "./app/game/isles/islesMapV1";',
  'export * from "./app/game/isles/islesBibleSuiteTrialsV1";'].join('\n'), resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync(`app/game/data/${name}.json`, 'utf8'));
const nihon = json('islesBibleWorldNihonV1');
const source = A.islesBibleSourceWithNihonV1(json('islesArchipelagoV1'), nihon);
const living = A.islesBibleLivingWithLifeV1(A.islesBibleLivingWithNihonV1(json('islesLivingWorldV1'), nihon), json('islesBibleWorldLifeV1'));
const bible = A.islesBibleWorldWithNihonV1(json('islesBibleWorldV1'), nihon);
const world = A.createArchipelagoWorldV1(source, 900, living, A.islesUndergroundPlacesV1(), A.islesBibleGeneratorV1(bible, source.seed, source.tileMeters));
const {map} = world;
const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const tile = (x, z) => { const [tx, tz] = A.tileAtV1(map, x, z); return {kind: A.kindAtV1(map, tx, tz), h: A.heightAtV1(map, tx, tz)}; };
const surfaceAt = (x, z) => tile(x, z).h;
const T = A.ISLES_SUITE_TRIALS_V1;
const SWIM = new Set(['water', 'ford', 'reed']);

test('every ring of every course is above its surface, clear of geometry, reachable and above failBelow', () => {
  const problems = [];
  for (const t of T.trials) {
    const rings = A.islesSuiteTrialRingsV1(t, zoneAt, surfaceAt);
    assert.ok(rings, t.id);
    const radius = T.ringRadius[t.mode];
    rings.forEach((ring, i) => {
      const under = tile(ring.x, ring.z), where = t.id + ' anneau ' + i + ' (' + under.kind + ' ' + under.h + ', y ' + ring.y + ')';
      if (ring.y < under.h) problems.push(where + ' : sous la surface');
      if (ring.y - under.h > T.ringHeightTolerance) problems.push(where + ' : hors de portée debout');
      if (t.failBelow !== undefined && under.h < t.failBelow) problems.push(where + ' : surface sous failBelow ' + t.failBelow);
      if (t.mode === 'rooftop' && under.kind !== 'building') problems.push(where + ' : pas sur un toit');
      if (t.mode === 'swim' && !SWIM.has(under.kind)) problems.push(where + ' : pas dans l’eau');
      for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dz * dz > radius * radius) continue;
        const near = tile(ring.x + dx, ring.z + dz);
        if (near.h > ring.y) problems.push(where + ' : dans la géométrie à [' + dx + ',' + dz + '] (' + near.kind + ' ' + near.h + ')');
      }
    });
    const times = A.islesSuiteTrialMedalTimesV1(t, T, rings);
    assert.ok(times.or > 0 && times.or < times.argent && times.argent < times.bronze, t.id);
  }
  assert.deepEqual(problems, []);
});

test('the roofs of Calder stay on roofs, from the first ring to the last', () => {
  const t = T.trials.find(x => x.id === 'toits-de-calder');
  const rings = A.islesSuiteTrialRingsV1(t, zoneAt, surfaceAt);
  for (const ring of rings) assert.equal(tile(ring.x, ring.z).kind, 'building');
  assert.ok(rings.every(ring => ring.y > t.failBelow));
});
