// Lot AB · le tir (F) touchait rarement Hale. Le test de contact du projectile est un segment balayé (pas de tunnel), mais la
// sphère de corps d'un boss était la sphère générique de 0,55 m centrée à 1 m : depuis l'œil (1,35 m), à la distance que Hale
// garde (keepRange 30 m), une erreur de visée d'un degré (0,52 m) sortait de la sphère. Hale porte `hitRadius` dans sa donnée.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export {segmentEntryV283} from "./app/game/isles/islesEquipmentV268";
export {collectIslesSubjectsV268} from "./app/game/isles/islesSessionSubjectsV268";
export {createIslesBossV1} from "./app/game/isles/islesBossV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const BOSSES = JSON.parse(readFileSync('app/game/data/islesBossesV1.json', 'utf8'));
const HALE = BOSSES.bosses?.hale ?? BOSSES.hale;
const EYE = 1.35, CENTRE = 1, GENERIC = 0.55;
const RANGES = [5, 15, HALE.phases[0].keepRange, 45];

// A shot fired horizontally from the eye along a facing off by `degrees` from Hale's centre, ending `step` metres later.
const shot = (range, degrees, step = range + 5) => {
  const a = degrees * Math.PI / 180;
  return {from: {x: 0, y: EYE, z: 0}, to: {x: Math.sin(a) * step, y: EYE, z: Math.cos(a) * step}, centre: {x: 0, y: CENTRE, z: range}};
};

test('Hale porte un rayon de corps plus large que la sphère générique, et la liste des sujets le transmet à l’arsenal', () => {
  assert.ok(HALE.hitRadius > GENERIC);
  const boss = K.createIslesBossV1({bosses: {hale: HALE}}, 'hale', {x: 0, y: 0, z: 30}, 3);
  const [subject] = K.collectIslesSubjectsV268({map: {}, reverseRules: {}, freeRules: {}, boss, bossRules: {bosses: {hale: HALE}}});
  assert.equal(subject.id, 'boss');
  assert.equal(subject.radius, HALE.hitRadius);
});

test('un tir visé au centre de Hale le touche à toutes les distances usuelles, même en un seul pas de 60 m', () => {
  for (const range of RANGES) {
    const s = shot(range, 0);
    assert.notEqual(K.segmentEntryV283(s.centre, s.from, s.to, HALE.hitRadius), null, 'portée ' + range);
    const fast = shot(range, 0, 60);
    assert.notEqual(K.segmentEntryV283(fast.centre, fast.from, fast.to, HALE.hitRadius), null, 'pas de 60 m, portée ' + range);
  }
});

test('à 30 m, un degré d’écart touche Hale ; la sphère générique le manquait', () => {
  const range = HALE.phases[0].keepRange, s = shot(range, 1);
  assert.notEqual(K.segmentEntryV283(s.centre, s.from, s.to, HALE.hitRadius), null);
  assert.equal(K.segmentEntryV283(s.centre, s.from, s.to, GENERIC), null);
  // Le rayon reste celui d'un corps : trois degrés à 30 m (1,6 m) manquent toujours.
  const wide = shot(range, 3);
  assert.equal(K.segmentEntryV283(wide.centre, wide.from, wide.to, HALE.hitRadius), null);
});
