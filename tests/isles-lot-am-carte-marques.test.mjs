// Lot AM (Story ISLES-LOT-AM) · le plan de l'île dans la carte (touche M) : les marques de la grille que le chasseur connaît,
// choisies et mises en page par islesLevelDesignPlayMapV1 (valeurs : islesLevelDesignPlayMapV1.json).
// Constat des lots AI et AK : sur la carte de l'archipel, les marques d'une île tiennent dans 50 px et ne se lisent pas.
// Doc : docs/campagne/ISLES_LOT_AM_CARTE_HALE_20261220.md. Valeurs lues dans les JSON ; aucun hasard, aucune horloge.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayMapV1";
export * from "./app/game/isles/islesLevelDesignPlayHostV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const MAP = json('islesLevelDesignPlayMapV1'), PLAY = json('islesLevelDesignPlayV1'), SOURCE = json('islesArchipelagoV1');
const SITES = F.createArchipelagoWorldV1(SOURCE).sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const KINDS = ['perchoirs', 'alarmes', 'traversees', 'extraction'], ISLAND = 'halcyon-cay', NONE = new Set();
const host = () => F.createIslesLevelDesignPlayHostV1(SITES);
const POINTS = host().points, OF = POINTS.filter(point => point.island === ISLAND);
const ISLANDS = [...new Set(POINTS.map(point => point.island))];
const here = (alarme, traversee) => ({perchoir: null, extraction: null, alarme: alarme ? {id: alarme.id, label: alarme.label, distance: 80, dedans: false, cran: 1} : null,
  traversee: traversee ? {id: traversee.id, label: traversee.label, type: traversee.type, couloir: PLAY.traversee.types[traversee.type]} : null});
const anchorsOf = island => { const zones = new Set(POINTS.filter(point => point.island === island && point.zone).map(point => point.zone)); return SITES.filter(site => zones.has(site.id)); };
const plan = (known, hunter, extra = {}) => F.islesLevelDesignPlayMapV1(MAP, known, {island: ISLAND, ancres: anchorsOf(ISLAND), chasseur: hunter, sabotages: [], nuit: false, ...extra});
const ALARM = OF.find(point => point.rubrique === 'alarmes' && point.joue && !point.nuitSeulement), ROUTE = OF.find(point => point.rubrique === 'traversees' && point.joue);
const HUNTER = {x: OF[0].x + 20, z: OF[0].z - 35};

test('données : quatre rubriques, chacune son glyphe, son ton et son ordre ; chaque rubrique a une règle de connaissance', () => {
  assert.deepEqual(Object.keys(MAP.rubriques).sort(), [...KINDS].sort());
  const kinds = Object.values(MAP.rubriques);
  assert.equal(new Set(kinds.map(kind => kind.glyphe)).size, KINDS.length, 'glyphes distincts');
  assert.equal(new Set(kinds.map(kind => kind.ton)).size, KINDS.length, 'tons distincts');
  assert.equal(new Set(kinds.map(kind => kind.ordre)).size, KINDS.length, 'ordres distincts');
  for (const kind of kinds) { assert.match(kind.glyphe, /^M[\d .,MLHVZ-]+$/, 'tracé SVG simple'); assert.ok(kind.label && kind.pluriel && kind.why.length > 10); }
  const K = MAP.connaissance;
  for (const kind of KINDS) assert.equal(K.ecrites.includes(kind) !== K.masque.includes(kind), true, kind + ' : écrite ou lue au masque, pas les deux');
  assert.equal(MAP.proches.caps.length, 8);
  assert.ok(MAP.cadre.ecartMin > 0 && MAP.cadre.ecartMin < 0.2 && MAP.cadre.minMetres > 0);
});

test('la règle en place est gardée : sans lecture du masque, le plan connaît exactement les marques de islesLevelDesignPlayMarksV1', () => {
  for (const island of ISLANDS) {
    const known = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, island, NONE), marks = F.islesLevelDesignPlayMarksV1(POINTS, island);
    assert.equal(known.length, marks.length, island);
    assert.deepEqual(known.map(point => [point.x, point.z]).sort(), marks.map(mark => [mark.x, mark.z]).sort(), island);
    assert.ok(known.every(point => point.joue && !point.procedural && (point.rubrique === 'extraction' || (point.rubrique === 'perchoirs' && point.precis))), island);
  }
});

test('alarmes et traversées : hors du plan tant que le masque porté ne les a pas lues ; lues, elles y entrent', () => {
  assert.ok(ALARM && ROUTE, 'Halcyon Cay a une alarme et une traversée jouées');
  const before = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, ISLAND, NONE);
  assert.ok(!before.some(point => point.rubrique === 'alarmes' || point.rubrique === 'traversees'));
  // Masque ôté : rien n'est lu, et l'ensemble rendu est le même objet.
  assert.equal(F.islesLevelDesignPlayMapReadV1(MAP, here(ALARM, ROUTE), false, NONE), NONE);
  const read = F.islesLevelDesignPlayMapReadV1(MAP, here(ALARM, ROUTE), true, NONE);
  assert.deepEqual([...read].sort(), [ALARM.id, ROUTE.id].sort());
  assert.equal(F.islesLevelDesignPlayMapReadV1(MAP, here(ALARM, ROUTE), true, read), read, 'rien de neuf : même objet');
  const after = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, ISLAND, read);
  assert.equal(after.length, before.length + 2);
  // Une lecture d'une autre île n'entre pas au plan de celle-ci ; une marque non jouée non plus.
  const idle = POINTS.find(point => point.rubrique === 'alarmes' && !point.joue);
  if (idle) assert.ok(!F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, idle.island, new Set([idle.id])).some(point => point.id === idle.id));
  const other = ISLANDS.find(island => island !== ISLAND);
  assert.ok(!F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, other, read).some(point => point.id === ALARM.id));
});

test('mémoire : gardée quand le masque ne lit plus rien ; à `memoire: false`, seule la lecture de l’instant compte', () => {
  const read = F.islesLevelDesignPlayMapReadV1(MAP, here(ALARM, null), true, NONE);
  assert.equal(MAP.connaissance.memoire, true);
  assert.equal(F.islesLevelDesignPlayMapReadV1(MAP, here(null, null), true, read), read);
  assert.equal(F.islesLevelDesignPlayMapReadV1(MAP, here(null, null), false, read), read);
  const instant = {...MAP, connaissance: {...MAP.connaissance, memoire: false}};
  assert.equal(F.islesLevelDesignPlayMapReadV1(instant, here(null, null), true, read).size, 0);
  assert.equal(F.islesLevelDesignPlayMapReadV1(instant, here(ALARM, null), false, read).size, 0, 'masque ôté : plus de lecture');
});

test('mise en page : toutes les marques dans le cadre, carré d’au moins `minMetres`, aucun glyphe sur un autre, sur les quinze îles', () => {
  for (const island of ISLANDS) {
    const all = new Set(POINTS.filter(point => point.island === island).map(point => point.id));
    const known = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, island, all), anchors = anchorsOf(island);
    const laid = F.islesLevelDesignPlayMapV1(MAP, known, {island, ancres: anchors, chasseur: anchors[0] ?? {x: 0, z: 0}, sabotages: [], nuit: true});
    assert.equal(laid.marques.length, known.length, island);
    assert.ok(laid.cadre.cote >= MAP.cadre.minMetres, island);
    for (const mark of laid.marques) assert.ok(mark.u >= 0 && mark.u <= 1 && mark.v >= 0 && mark.v <= 1, island + ' ' + mark.id);
    let overlaps = 0;
    for (let i = 0; i < laid.marques.length; i++) for (let j = 0; j < i; j++)
      if (Math.hypot(laid.marques[i].u - laid.marques[j].u, laid.marques[i].v - laid.marques[j].v) < MAP.cadre.ecartMin - 1e-6) overlaps++;
    assert.equal(overlaps, 0, island + ' : glyphes superposés');
    assert.equal(laid.legende.reduce((sum, line) => sum + line.nombre, 0), known.length, island);
  }
});

test('glyphes par rubrique, légende dans l’ordre des données, traversée écrite sur plusieurs ancres tracée en ligne', () => {
  const all = new Set(OF.map(point => point.id)), laid = plan(F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, ISLAND, all), HUNTER, {nuit: true});
  for (const mark of laid.marques) { assert.equal(mark.glyphe, MAP.rubriques[mark.rubrique].glyphe); assert.equal(mark.ton, MAP.rubriques[mark.rubrique].ton); }
  assert.deepEqual(laid.legende.map(line => line.rubrique), KINDS.filter(kind => laid.marques.some(mark => mark.rubrique === kind)));
  assert.deepEqual(laid.legende.map(line => line.label), laid.legende.map(line => MAP.rubriques[line.rubrique].pluriel));
  for (const mark of laid.marques) {
    const point = OF.find(item => item.id === mark.id);
    assert.equal(!!mark.ligne, point.forme === 'ligne');
    if (mark.ligne) assert.equal(mark.ligne.length, point.ligne.length);
  }
  assert.equal(laid.vide, null);
});

test('les plus proches sont numérotées et nommées avec distance et cap ; le haut du plan est le nord', () => {
  const laid = plan(F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, ISLAND, NONE), HUNTER);
  assert.equal(laid.proches.length, Math.min(MAP.proches.max, laid.marques.length));
  const numbered = laid.marques.filter(mark => mark.numero !== undefined).sort((a, b) => a.numero - b.numero);
  assert.deepEqual(numbered.map(mark => mark.id), laid.proches.map(line => line.id));
  const sorted = [...laid.marques].sort((a, b) => a.metres - b.metres);
  assert.deepEqual(numbered.map(mark => mark.metres), sorted.slice(0, numbered.length).map(mark => mark.metres));
  assert.match(laid.proches[0].texte, new RegExp('^(' + Object.values(MAP.rubriques).map(kind => kind.label).join('|') + ') · .+ · \\d+ m'));
  const caps = MAP.proches.caps;
  assert.equal(F.islesLevelDesignPlayMapBearingV1(caps, 0, -10), caps[0]);
  assert.equal(F.islesLevelDesignPlayMapBearingV1(caps, 10, 0), caps[2]);
  assert.equal(F.islesLevelDesignPlayMapBearingV1(caps, 0, 10), caps[4]);
  assert.equal(F.islesLevelDesignPlayMapBearingV1(caps, -10, -10), caps[7]);
  assert.equal(F.islesLevelDesignPlayMapBearingV1(caps, 0, 0), '');
});

test('alarme muette (sabotage) ou de nuit seulement en plein jour : gardée au plan, dite inactive', () => {
  const sabotaged = POINTS.find(point => point.rubrique === 'alarmes' && point.sabotage), night = POINTS.find(point => point.rubrique === 'alarmes' && point.joue && point.nuitSeulement);
  assert.ok(sabotaged, 'une alarme a un sabotage écrit');
  const lay = (point, extra) => F.islesLevelDesignPlayMapV1(MAP, [point], {island: point.island, ancres: anchorsOf(point.island), chasseur: {x: point.x, z: point.z}, sabotages: [], nuit: false, ...extra}).marques[0];
  assert.equal(lay(sabotaged, {nuit: true}).actif, true);
  const mute = lay(sabotaged, {nuit: true, sabotages: [sabotaged.sabotage]});
  assert.equal(mute.actif, false); assert.equal(mute.etat, MAP.etats.muette);
  if (night) { assert.equal(lay(night, {nuit: false}).etat, MAP.etats.nuitSeulement); assert.equal(lay(night, {nuit: true}).actif, true); }
});

test('chasseur : dans le cadre à sa place, hors du cadre ramené au bord et dit hors du plan ; île inconnue : pas de plan', () => {
  const known = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, ISLAND, NONE), inside = plan(known, HUNTER);
  assert.equal(inside.chasseur.dedans, true); assert.equal(inside.chasseur.label, MAP.vous);
  assert.ok(Math.abs(inside.cadre.x + inside.chasseur.u * inside.cadre.cote - HUNTER.x) < 1e-6);
  const far = plan(known, {x: inside.cadre.x - 500, z: inside.cadre.z + inside.cadre.cote / 2});
  assert.equal(far.chasseur.dedans, false); assert.equal(far.chasseur.u, 0); assert.ok(far.chasseur.label.includes(MAP.horsCadre));
  assert.equal(F.islesLevelDesignPlayMapV1(MAP, [], {island: null, ancres: [], chasseur: HUNTER, sabotages: [], nuit: false}), null);
  const empty = F.islesLevelDesignPlayMapV1(MAP, [], {island: ISLAND, ancres: anchorsOf(ISLAND), chasseur: HUNTER, sabotages: [], nuit: false});
  assert.equal(empty.vide, MAP.aucune); assert.equal(empty.marques.length, 0);
});

test('hôte : le plan suit l’île du chasseur, apprend ce que le masque lit, ne se recalcule pas sans changement, s’efface sous terre', () => {
  const H = host(), flat = () => 0;
  const step = (x, z, extra = {}) => H.step({actor: {x, y: 0, z, grounded: true, swimming: false}, seconds: 0, inside: false, nuit: false, heightAt: flat, propAt: null, couloir: null, ...extra});
  step(ALARM.x + PLAY.alarme.rayonMetres + 20, ALARM.z);
  assert.equal(H.etat().here.alarme?.id, ALARM.id, 'le masque annonce l’alarme à cette distance');
  const bare = H.carte(false);
  assert.equal(bare.island, ISLAND);
  assert.ok(!bare.marques.some(mark => mark.rubrique === 'alarmes'), 'masque ôté : alarme inconnue');
  assert.equal(H.carte(false), bare, 'même objet tant que rien ne change');
  const worn = H.carte(true);
  assert.ok(worn.marques.some(mark => mark.id === ALARM.id), 'masque porté : alarme lue');
  // Loin de l'alarme, masque ôté : elle reste connue (mémoire de la session).
  const exit = OF.find(point => point.rubrique === 'extraction');
  step(exit.x, exit.z);
  assert.ok(H.carte(false).marques.some(mark => mark.id === ALARM.id));
  step(exit.x, exit.z, {inside: true});
  assert.equal(H.carte(false), null, 'sous terre ou dans un lieu : pas de plan');
  const elsewhere = POINTS.find(point => point.island !== ISLAND && point.rubrique === 'extraction');
  step(elsewhere.x, elsewhere.z);
  const there = H.carte(false);
  assert.equal(there.island, elsewhere.island);
  assert.ok(!there.marques.some(mark => mark.id === ALARM.id), 'les marques sont celles de l’île sous le chasseur');
});

test('marge : aucune marque à moins de 5 % du bord du cadre, même sur l’île la plus étendue', () => {
  for (const island of ISLANDS) {
    const known = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, island, new Set(POINTS.map(point => point.id))), anchors = anchorsOf(island);
    const laid = F.islesLevelDesignPlayMapV1(MAP, known, {island, ancres: anchors, chasseur: anchors[0] ?? {x: 0, z: 0}, sabotages: [], nuit: true});
    for (const mark of laid.marques) assert.ok(Math.min(mark.u, mark.v, 1 - mark.u, 1 - mark.v) >= 0.05, island + ' ' + mark.id);
  }
});
