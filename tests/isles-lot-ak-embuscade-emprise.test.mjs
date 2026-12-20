// Lot AK (Story ISLES-LOT-AK) · l'emprise écrite d'un perchoir (`perchoir.emprises`, islesLevelDesignPlayV1.json).
// Constat joué (scripts/qa-isles-lot-ak-20261220.mjs, scène `reperage`) : le manoir de Hale est un lieu « marker » de 8 m ;
// son perchoir tenait dans un disque de 12 m autour d'un porche à 3 m, alors que ses toits (15 m) font 36 m de large.
// Les toits, seuls perchoirs de l'île avec des gardes à portée de bond, n'étaient pas tenus.
// Doc : docs/campagne/ISLES_LOT_AK_GAMEPLAY_20261220.md. Valeurs lues dans les JSON.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayHostV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignPlayV1'), GRID_RULES = json('islesLevelDesignV1'), TRAVEL = json('islesHunterTravelV1'), BIBLE = json('islesBibleWorldV1'), SOURCE = json('islesArchipelagoV1');
const SITES = F.createArchipelagoWorldV1(SOURCE).sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const WORLD = {sites: SITES, places: BIBLE.zones, travel: TRAVEL};
const points = rules => F.islesLevelDesignPlayPointsV1(rules, GRID_RULES, F.islesLevelDesignPlayInputsV1(), WORLD);
const T = RULES.tileMeters, P = RULES.perchoir;
/** The hunter standing `y` metres up at (x, z), on a top of 6 m around him, flat ground at 0 elsewhere. */
const at = (x, y, z) => ({x, y, z, grounded: true, swimming: false, sousTerre: false, nuit: false, perche: true, sabotages: [],
  heightAt: (tx, tz) => Math.abs((tx + 0.5) * T - x) <= 3 && Math.abs((tz + 0.5) * T - z) <= 3 ? y : 0});

test('chaque emprise écrite nomme un perchoir de la grille, avec sa taille et sa raison', () => {
  const ids = new Set(points(RULES).filter(point => point.rubrique === 'perchoirs').map(point => point.id));
  for (const [id, emprise] of Object.entries(P.emprises)) {
    assert.ok(ids.has(id), id + ' : perchoir inconnu de la grille');
    assert.ok(emprise.taille.length === 2 && emprise.taille.every(side => side > 2 * P.rayonMetres * 0 + 8 && side <= 400), id + ' : taille');
    assert.ok(emprise.why.length > 20, id + ' : raison');
  }
});

test('toits du manoir : l’emprise écrite remplace le disque du lieu « marker »', () => {
  const roofs = points(RULES).find(point => point.id === 'hc-toits'), [w, d] = P.emprises['hc-toits'].taille;
  assert.equal(roofs.forme, 'rectangle');
  assert.deepEqual(roofs.demi, [w / 2 + P.margeMetres, d / 2 + P.margeMetres]);
  assert.equal(roofs.precis, true);
  // Sans emprise écrite : le disque d'avant, au même centre.
  const before = points({...RULES, perchoir: {...P, emprises: {}}}).find(point => point.id === 'hc-toits');
  assert.equal(before.forme, 'disque'); assert.equal(before.rayon, P.rayonMetres);
  assert.equal(before.x, roofs.x); assert.equal(before.z, roofs.z);
});

test('sur une aile du manoir, à 15 m : tenu avec l’emprise, pas tenu sans elle', () => {
  const all = points(RULES), roofs = all.find(point => point.id === 'hc-toits'), [w, d] = P.emprises['hc-toits'].taille;
  const wing = at(roofs.x + w / 2 - 2, 15, roofs.z - d / 2 + 6);
  assert.equal(F.islesLevelDesignPlayHereV1(RULES, GRID_RULES, all, wing).perchoir?.id, 'hc-toits');
  const bare = {...RULES, perchoir: {...P, emprises: {}}};
  assert.equal(F.islesLevelDesignPlayHereV1(bare, GRID_RULES, points(bare), wing).perchoir, null);
  // Hors de l'emprise, ou trop bas (le porche, 3 m) : pas tenu.
  assert.equal(F.islesLevelDesignPlayHereV1(RULES, GRID_RULES, all, at(roofs.x + w / 2 + P.margeMetres + 6, 15, roofs.z)).perchoir, null);
  assert.equal(F.islesLevelDesignPlayHereV1(RULES, GRID_RULES, all, at(roofs.x, 3, roofs.z)).perchoir, null);
});

test('les autres perchoirs ne bougent pas', () => {
  const bare = points({...RULES, perchoir: {...P, emprises: {}}}), now = points(RULES);
  assert.equal(now.length, bare.length);
  for (let i = 0; i < now.length; i++) if (!(now[i].id in P.emprises)) assert.deepEqual(now[i], bare[i], now[i].id);
});

test('un fichier de réglages sans `emprises` (avant le lot AK) se lit comme avant', () => {
  const {emprises, ...old} = P;
  assert.ok(emprises);
  assert.equal(points({...RULES, perchoir: old}).find(point => point.id === 'hc-toits').forme, 'disque');
});
