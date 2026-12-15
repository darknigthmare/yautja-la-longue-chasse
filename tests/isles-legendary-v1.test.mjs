/** The Isles · the five legendaries the archipelago lacked (islesLegendaryV1) and their own silhouettes
 * (islesLegendaryShapeV1, real three.js geometry, no renderer). */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLegendaryV1";
export * from "./app/game/isles/islesLegendaryShapeV1";
export {islesAnimalLookV1} from "./app/game/isles/islesLivingLookV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const rules = await json('app/game/data/islesLegendaryV1.json');
const living = await json('app/game/data/islesLivingWorldV1.json');
const by = id => G.islesLegendaryV1(rules, id);
const NIGHT = 23, DAY = 12;

test('the data adds five legendaries, none of them already in the living world: nine of the Bible and Cendre in all', () => {
  const ids = rules.legendaries.map(item => item.id);
  assert.deepEqual(ids, ['roi-de-verdant', 'faucheuse-des-passes', 'boucher-de-calder', 'le-caporal', 'cendre']);
  for (const existing of living.legendaries) assert.ok(!ids.includes(existing.id), existing.id);
  // Ten of the Bible and Cendre, then the six of lot C (Story ISLES-LOT-C : Highland, Solana, Eastbank, Steelwater, Ember, Halcyon Cay).
  assert.equal(living.legendaries.length + ids.length, 16);
  assert.deepEqual(rules.legendaries.map(item => item.bible), ['I-PNJ-21', 'I-PNJ-22', 'I-PNJ-28', 'I-PNJ-29', 'I-PNJ-30']);
  for (const item of rules.legendaries) {
    assert.ok(item.name && item.trophy && item.conditionText && item.island, item.id);
    assert.ok(item.chance > 0 && item.chance <= 1 && item.health > 1 && item.damage > 1 && item.honor > 1, item.id);
    if (item.kind === 'animal') assert.ok(living.species[item.species], item.id + ' : espèce connue');
    else assert.ok(living.people.types[item.base], item.id + ' : type de personne de base connu');
  }
  assert.equal(G.islesLegendariesOfV1(rules, 'calder')[0].name, 'Le Boucher de Calder');
  assert.equal(by('nobody'), undefined);
});

test('the animals take the form the fauna spawns; the humans take their strength from their base type', () => {
  const fauna = G.islesLegendaryFaunaV1(rules);
  assert.deepEqual(fauna.map(item => item.id), ['roi-de-verdant', 'faucheuse-des-passes', 'cendre']);
  assert.deepEqual(Object.keys(fauna[0]).sort(), Object.keys(living.legendaries[0]).sort(), 'mêmes champs que les légendaires existants');
  const corporal = by('le-caporal');
  assert.deepEqual(G.islesLegendaryHumanV1(corporal, {health: 100, damage: 12, honor: 10}), {health: 350, damage: 24, honor: 60});
});

test('conditions of the Bible: moonless night and no alert, high tide by night, three crimes, after the siege', () => {
  const check = (id, world) => G.islesLegendaryConditionV1(by(id), world, rules);
  assert.equal(G.islesLegendaryNightV1(NIGHT, rules), true); assert.equal(G.islesLegendaryNightV1(3, rules), true); assert.equal(G.islesLegendaryNightV1(DAY, rules), false);
  assert.equal(G.islesLegendaryNightV1(27, rules), true, 'les heures bouclent');
  assert.deepEqual(check('roi-de-verdant', {hour: NIGHT, moon: 0, alert: 0}), {met: true, missing: []});
  assert.deepEqual(check('roi-de-verdant', {hour: DAY, moon: 0.8, alert: 2}).missing, ['attendre la nuit', 'attendre une nuit sans lune', 'faire retomber l’alerte à 0']);
  assert.equal(check('roi-de-verdant', {hour: NIGHT}).met, true, 'ce que le monde ne modélise pas ne bloque pas');
  assert.equal(check('faucheuse-des-passes', {hour: NIGHT, tideHigh: true}).met, true);
  assert.deepEqual(check('faucheuse-des-passes', {hour: NIGHT, tideHigh: false}).missing, ['attendre la marée haute']);
  assert.equal(check('boucher-de-calder', {hour: NIGHT, crimes: 3}).met, true);
  assert.deepEqual(check('boucher-de-calder', {hour: NIGHT, crimes: 1}).missing, ['2 crime(s) signalé(s) à la radio de plus']);
  assert.equal(check('le-caporal', {flags: ['siege-ironhook-done']}).met, true);
  assert.deepEqual(check('le-caporal', {flags: []}).missing, ['après le siège d’Ironhook']);
  assert.equal(check('cendre', {hour: DAY}).met, false); assert.equal(check('cendre', {hour: NIGHT}).met, true);
});

test('the day draw is the same for a seed and follows the chance; a legendary taken never comes back', () => {
  const king = by('roi-de-verdant'), butcher = by('boucher-de-calder');
  let days = 0;
  for (let day = 0; day < 2000; day++) { const on = G.islesLegendaryDayV1(king, day, 77); assert.equal(on, G.islesLegendaryDayV1(king, day, 77)); if (on) days++; }
  assert.ok(Math.abs(days / 2000 - king.chance) < 0.04, 'environ un jour sur trois : ' + days);
  assert.notDeepEqual(Array.from({length: 40}, (_, d) => G.islesLegendaryDayV1(king, d, 77)), Array.from({length: 40}, (_, d) => G.islesLegendaryDayV1(king, d, 78)));
  for (let day = 0; day < 50; day++) assert.equal(G.islesLegendaryDayV1(butcher, day, 5), true, 'le Boucher ne dépend que de ses conditions');
  const world = {hour: NIGHT, crimes: 4};
  assert.equal(G.islesLegendaryAppearsV1(butcher, {day: 3, seed: 5, taken: [], world}, rules), true);
  assert.equal(G.islesLegendaryAppearsV1(butcher, {day: 3, seed: 5, taken: ['boucher-de-calder'], world}, rules), false);
  assert.equal(G.islesLegendaryAppearsV1(butcher, {day: 3, seed: 5, taken: [], world: {hour: DAY, crimes: 4}}, rules), false);
});

test('each silhouette is its own: size of the data, proportions unlike the others', () => {
  const outlines = {};
  for (const item of rules.legendaries) {
    const parts = G.islesLegendaryPartsV1(item.silhouette), bounds = G.islesLegendaryBoundsV1(parts);
    assert.ok(parts.length >= 12, item.id + ' : ' + parts.length + ' volumes');
    for (const p of parts) assert.ok(p.w > 0 && p.h > 0 && p.l > 0 && p.y - p.h / 2 > -0.05 && Number.isFinite(p.x + p.y + p.z + p.roll + p.pitch), item.id);
    assert.deepEqual([...new Set(parts.map(p => p.color))].sort(), ['body', 'detail', 'mark'], item.id + ' : trois couleurs');
    if (item.kind === 'animal') { assert.ok(Math.abs(bounds.length - item.silhouette.length) / item.silhouette.length < 0.12, item.id + ' longueur ' + bounds.length.toFixed(2)); assert.ok(bounds.length > bounds.height * 1.5); }
    else { assert.ok(Math.abs(bounds.height - item.silhouette.height) / item.silhouette.height < 0.05, item.id + ' taille ' + bounds.height.toFixed(2)); assert.ok(bounds.height > bounds.length * 1.5); }
    outlines[item.id] = {parts: parts.length, slim: bounds.height / bounds.length, broad: bounds.width / bounds.length};
  }
  const ids = Object.keys(outlines);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = outlines[ids[i]], b = outlines[ids[j]];
    assert.ok(a.parts !== b.parts || Math.abs(a.slim - b.slim) > 0.05 || Math.abs(a.broad - b.broad) > 0.05, ids[i] + ' et ' + ids[j] + ' se distinguent');
  }
  // The crocodile lies flat, the lion stands tall, the jaguar's tail is long; the soldier is broader than the killer.
  assert.ok(outlines['faucheuse-des-passes'].slim < outlines['roi-de-verdant'].slim && outlines['roi-de-verdant'].slim < outlines.cendre.slim);
  assert.ok(outlines['le-caporal'].broad > 0 && outlines['boucher-de-calder'].slim !== outlines['le-caporal'].slim);
  assert.ok(G.islesLegendaryPartsV1({...by('cendre').silhouette, length: 5.8}).every((p, i) => Math.abs(p.l - 2 * G.islesLegendaryPartsV1(by('cendre').silhouette)[i].l) < 1e-9), 'la forme suit la longueur');
  assert.deepEqual(G.islesLegendaryBoundsV1([]), {width: 0, height: 0, length: 0});
});

test('the three.js builder makes one box per volume, one material per colour, and frees them', () => {
  for (const item of rules.legendaries) {
    const parts = G.islesLegendaryPartsV1(item.silhouette), asked = [];
    const group = G.buildIslesLegendaryShapeV1(item.silhouette);
    assert.equal(group.isGroup, true); assert.equal(group.name, 'legendary:' + item.silhouette.shape); assert.equal(group.userData.legendaryShape, item.silhouette.shape);
    assert.equal(group.children.length, parts.length);
    group.children.forEach((mesh, i) => {
      assert.equal(mesh.isMesh, true); assert.equal(mesh.castShadow, true);
      assert.deepEqual([mesh.geometry.parameters.width, mesh.geometry.parameters.height, mesh.geometry.parameters.depth], [parts[i].w, parts[i].h, parts[i].l]);
      assert.deepEqual([mesh.position.x, mesh.position.y, mesh.position.z], [parts[i].x, parts[i].y, parts[i].z]);
      assert.equal('#' + mesh.material.color.getHexString(), item.silhouette.colors[parts[i].color]);
    });
    assert.equal(new Set(group.children.map(mesh => mesh.material)).size, 3);
    // The scene gives its own material maker: called once per colour.
    const custom = G.buildIslesLegendaryShapeV1(item.silhouette, color => { asked.push(color); return {color, dispose() { this.gone = true; }}; });
    assert.deepEqual([...asked].sort(), Object.values(item.silhouette.colors).sort());
    let freed = 0; for (const mesh of group.children) mesh.geometry.addEventListener('dispose', () => freed++);
    G.disposeIslesLegendaryShapeV1(group); assert.equal(freed, parts.length);
    assert.equal(custom.children.length, parts.length);
  }
});
