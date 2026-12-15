// ISLES-LOT-B (LD2 verticalité, LD5 traversée) : antennes, éoliennes, pylônes et lignes électriques ; prises naturelles des
// arbres géants et des falaises ; aucun perchoir qui donne sur un lieu d’enfants ; couloirs de traversée (canopée, ligne
// électrique, cours d’eau) avec leur bonus et un indice Bio-mask contextuel, sans marqueur permanent.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesVerticaliteV1";
export * from "./app/game/isles/islesTraverseeV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesVerticaliteV1'), rules = await json('islesTraverseeV1');
const tuning = await json('islesTuningV1'), movement = tuning.movement, cloak = tuning.cloak;
const NEW = ['antenne', 'eolienne', 'pylone'];
const SEED = 900;

/** Sol libre et plat partout : seul `stampAt` change d’un essai à l’autre. */
const flat = () => ({kind: 'grass', height: 0, base: 0, ground: 'grass', free: true});
/** Première ancre d’un type de perchoir dans une fenêtre, avec le lieu donné partout. */
function firstAnchor(id, stampAt, span = 4000) {
  const index = Object.keys(data.structures).indexOf(id), spec = data.structures[id];
  for (let tz = 0; tz < span; tz += 7) for (let tx = 0; tx < span; tx += 7) {
    const anchor = A.islesVerticaliteAnchorV1(spec, index, tx, tz, SEED);
    if (!anchor) continue;
    const tile = A.islesVerticaliteTileV1(data, anchor[0], anchor[1], SEED, stampAt, flat);
    if (tile && tile.perch === id) return {anchor, tile};
  }
  return null;
}

test('données : antenne, éolienne et pylône à leur hauteur réelle, jamais chez les enfants, objets stockés et dessinés', () => {
  const banned = new Set(data.interdits.stamps), kids = data.interdits.enfants;
  for (const kid of ['school', 'park', 'beach', 'waterpark', 'zoo', 'fair']) { assert.ok(banned.has(kid)); assert.ok(kids.includes(kid), kid + ' lieu d’enfants'); }
  assert.ok(data.interdits.vueTuiles * data.tileMeters >= 60, 'un perchoir ne donne pas sur un lieu d’enfants à moins de 60 m');
  const shapes = A.islesVerticalitePropShapesV1(data);
  for (const id of NEW) {
    const spec = data.structures[id];
    assert.ok(spec, id + ' absent des données');
    assert.ok(spec.reel.why && spec.hauteur >= spec.reel.min && spec.hauteur <= spec.reel.max, id + ' hauteur hors du réel');
    assert.ok(spec.treillis, id + ' : prises jusqu’au sommet');
    for (const stamp of spec.stamps) assert.ok(!banned.has(stamp), id + ' dans ' + stamp);
    for (const prop of [spec.prop, spec.propFin].filter(Boolean)) {
      assert.ok(A.ISLES_VERTICALITE_PROP_KINDS_V1.includes(prop), prop + ' non stocké');
      assert.ok(A.islesPropIndexV1(prop) > 0 && A.islesPropIndexV1(prop) < 256);
      assert.ok(shapes[prop]?.parts.length > 0, prop + ' sans dessin');
    }
  }
  // Le pylône sans voisin ne porte pas de câble.
  assert.ok(shapes[data.structures.pylone.prop].parts.some(part => part.role === 'cable'));
  assert.ok(!shapes[data.structures.pylone.propFin].parts.some(part => part.role === 'cable'));
  // Les câbles vont d’un pylône au suivant, ni plus ni moins.
  const span = data.structures.pylone.ligne.espacementTuiles * data.tileMeters;
  for (const part of shapes[data.structures.pylone.prop].parts.filter(item => item.role === 'cable')) {
    assert.ok(Math.abs(part.size[0] - span) < 0.01 && Math.abs((part.at?.[0] ?? 0) - span / 2) < 0.01, 'câble ' + JSON.stringify(part));
  }
  // Les anciens index ne bougent pas : les nouveaux objets sont stockés après « perch-part ».
  const kinds = A.ISLES_VERTICALITE_PROP_KINDS_V1;
  assert.deepEqual(kinds.slice(0, 5), ['water-tower', 'tower-crane', 'hunting-stand', 'billboard', 'perch-part']);
});

test('placement : chaque nouveau perchoir se pose dans son lieu ; le pylône aussi en pleine nature ; jamais dans un lieu interdit', () => {
  for (const id of NEW) {
    const spec = data.structures[id], stamp = spec.stamps[0];
    const found = firstAnchor(id, () => stamp);
    assert.ok(found, id + ' jamais posé');
    assert.equal(found.tile.kind, 'crate');
    assert.equal(found.tile.height, spec.hauteur);
    // Dans un lieu interdit, jamais.
    for (const banned of data.interdits.stamps) assert.equal(A.islesVerticaliteTileV1(data, found.anchor[0], found.anchor[1], SEED, () => banned, flat), null, id + ' dans ' + banned);
  }
  assert.ok(data.structures.pylone.sauvage, 'la ligne traverse la campagne');
  assert.ok(firstAnchor('pylone', () => null), 'pylône en pleine nature');
  for (const id of ['antenne', 'eolienne']) assert.equal(firstAnchor(id, () => null, 1500), null, id + ' en pleine nature');
});

test('aucun perchoir ne donne sur un lieu d’enfants : un lieu d’enfants dans le champ efface le perchoir, plus loin il revient', () => {
  const view = data.interdits.vueTuiles;
  for (const id of ['chateau-eau', 'antenne', 'eolienne', 'pylone']) {
    const spec = data.structures[id], home = spec.stamps[0];
    const found = firstAnchor(id, () => home);
    assert.ok(found, id);
    const [ax, az] = found.anchor;
    for (const kid of data.interdits.enfants) {
      // Une école à moitié du champ, à l’est : le perchoir disparaît, toute son emprise comprise.
      const near = x => x >= ax + Math.floor(view / 2) ? kid : home;
      assert.equal(A.islesVerticaliteTileV1(data, ax, az, SEED, near, flat), null, id + ' donne sur ' + kid);
      // Au-delà du champ, il reste.
      const far = x => x >= ax + view + 3 ? kid : home;
      assert.ok(A.islesVerticaliteTileV1(data, ax, az, SEED, far, flat), id + ' effacé à tort par ' + kid);
    }
  }
});

test('ligne électrique : pylônes alignés à espacement fixe, câble seulement vers un pylône voisin debout', () => {
  const spec = data.structures.pylone, index = Object.keys(data.structures).indexOf('pylone'), esp = spec.ligne.espacementTuiles;
  const found = firstAnchor('pylone', () => null);
  const [ax, az] = found.anchor;
  const line = A.islesVerticaliteLigneV1(spec, index, ax, az, SEED);
  assert.ok(line && line.row === az, 'rangée de la ligne');
  // Les ancres voisines sont sur la même rangée, à l’espacement.
  assert.deepEqual(A.islesVerticaliteAnchorV1(spec, index, ax + esp, az, SEED), [ax + esp, az]);
  assert.deepEqual(A.islesVerticaliteAnchorV1(spec, index, ax - esp + 1, az, SEED), [ax - esp, az]);
  // Sur un sol libre partout, le pylône porte le câble vers le suivant.
  assert.equal(found.tile.prop, spec.prop);
  // Si le pylône suivant ne peut se poser (de l’eau), le câble n’est pas tiré.
  const wet = x => x >= ax + esp - 3 ? {kind: 'water', height: -1, base: -1, ground: 'water', free: false} : flat();
  assert.equal(A.islesVerticaliteTileV1(data, ax, az, SEED, () => null, wet).prop, spec.propFin);
  // Les tuiles de l’emprise sont des marqueurs, la colonne pleine à la hauteur du pylône.
  const side = A.islesVerticaliteTileV1(data, ax + 1, az, SEED, () => null, flat);
  assert.equal(side.prop, data.marqueur);
  assert.equal(side.height, spec.hauteur);
});

test('monde généré : antennes, éoliennes et pylônes existent, entiers et sur un sol libre ; aucun près d’un lieu d’enfants', async () => {
  const lieux = await json('islesLieuxMobilierV1'), base = await json('islesLivingWorldV1'), source = await json('islesArchipelagoV1');
  const world = A.createArchipelagoWorldV1(source, SEED, {...A.islesLieuxLivingV1(base, lieux), verticalite: data}), {map} = world;
  const byProp = new Map();
  for (const [id, spec] of Object.entries(data.structures)) for (const prop of [spec.prop, spec.propFin].filter(Boolean)) byProp.set(prop, id);
  const found = [];
  const look = (tx, tz) => { const t = world.tileAt(tx, tz), id = byProp.get(t.prop); if (id && NEW.includes(id)) found.push({id, tx, tz, tile: t}); };
  for (const id of ['antenne', 'eolienne']) for (const stamp of data.structures[id].stamps) for (const site of world.sites.filter(item => item.stamp === stamp)) {
    const [cx, cz] = A.tileAtV1(map, site.x, site.z);
    for (let tz = cz - 120; tz <= cz + 120; tz++) for (let tx = cx - 120; tx <= cx + 120; tx++) look(tx, tz);
  }
  // Les lignes : rangée par rangée, ancre après ancre, jusqu’à une vingtaine de pylônes.
  const spec = data.structures.pylone, index = Object.keys(data.structures).indexOf('pylone'), esp = spec.ligne.espacementTuiles;
  let pylons = 0;
  for (let tz = 0; tz < map.depth && pylons < 20; tz += spec.ligne.bandeTuiles) {
    const line = A.islesVerticaliteLigneV1(spec, index, 0, tz, SEED);
    if (!line) continue;
    for (let ax = line.ax; ax < map.width && pylons < 20; ax += esp) {
      const before = found.length;
      look(ax, line.row);
      if (found.length > before) pylons++;
    }
  }
  const counts = {};
  for (const item of found) counts[item.id] = (counts[item.id] ?? 0) + 1;
  console.log('# nouveaux perchoirs trouvés', JSON.stringify(counts));
  for (const id of NEW) assert.ok(counts[id] > 0, id + ' absent du monde');
  const kids = world.sites.filter(site => data.interdits.enfants.includes(site.stamp));
  for (const item of found) {
    const s = data.structures[item.id], r = s.rayonTuiles;
    assert.equal(item.tile.kind, 'crate');
    assert.ok(Math.abs(item.tile.height - item.tile.base - s.hauteur) < 1e-6, item.id + ' hauteur');
    for (let dz = -r - 1; dz <= r + 1; dz++) for (let dx = -r - 1; dx <= r + 1; dx++) {
      const n = world.tileAt(item.tx + dx, item.tz + dz), inside = Math.abs(dx) <= r && Math.abs(dz) <= r;
      if (inside) assert.equal(n.kind, 'crate', item.id + ' emprise');
      else assert.ok(n.height === n.base && n.kind !== 'crate' && Math.abs(n.base - item.tile.base) < 0.01, item.id + ' anneau ' + n.kind);
    }
    for (const kid of kids) {
      const [kx, kz] = A.tileAtV1(map, kid.x, kid.z);
      assert.ok(Math.hypot(kx - item.tx, kz - item.tz) > data.interdits.vueTuiles, item.id + ' donne sur ' + kid.stamp);
    }
    // Un pylône qui porte le câble a un voisin debout à l’est.
    if (item.tile.prop === spec.prop) assert.equal(byProp.get(world.tileAt(item.tx + esp, item.tz).prop), 'pylone', 'câble dans le vide');
  }
});

test('prises naturelles : un arbre géant et une falaise se gravissent jusqu’en haut ; un immeuble non', () => {
  // Une rangée : sol, puis une colonne haute du type essayé.
  const tall = (kind, height) => A.parseIslesMapV1({id: 't', name: 't', seed: 1, relief: true,
    legend: {'.': {kind: 'grass', height: 0}, T: {kind, height, base: 0, ground: 'grass'}}, rows: ['....', '....', 'TTTT', '....'], markers: {}});
  const climb = (map) => {
    let actor = A.createIslesActorV1(map, 3, 1, cloak), top = 0;
    for (let i = 0; i < 600; i++) {
      const climbMax = A.islesVerticalitePrisesClimbV1(data, (tx, tz) => A.kindAtV1(map, tx, tz), (tx, tz) => A.heightAtV1(map, tx, tz), actor, {x: 0, z: 1}, movement.climbMaxHeight);
      actor = A.stepIslesActorV1(actor, {moveX: 0, moveZ: 1, run: false, jump: false, cloak: false}, map, {...movement, climbMaxHeight: climbMax}, cloak, 0.05).actor;
      top = Math.max(top, actor.y);
      if (!actor.climbing && actor.grounded && actor.y > 1) break;
    }
    return top;
  };
  const giant = data.prises.arbres.maxMetres;
  assert.ok(giant >= 45, 'les géants de la jungle montent à 45 m');
  assert.ok(Math.abs(climb(tall('tree', 36)) - 36) < 0.05, 'arbre géant de 36 m');
  assert.ok(Math.abs(climb(tall('rock', 24)) - 24) < 0.05, 'falaise de 24 m');
  assert.ok(climb(tall('building', 24)) < 1, 'un immeuble de 24 m ne se gravit pas sans prise');
  assert.ok(climb(tall('cactus', 14)) < 1, 'le cactus n’offre pas de prise');
  assert.ok(climb(tall('rock', data.prises.falaises.maxMetres + 6)) < 1, 'paroi au-delà des prises');
  // Sans élan vers la paroi, la prise ordinaire.
  const map = tall('tree', 36), actor = A.createIslesActorV1(map, 3, 1, cloak);
  assert.equal(A.islesVerticalitePrisesClimbV1(data, (tx, tz) => A.kindAtV1(map, tx, tz), (tx, tz) => A.heightAtV1(map, tx, tz), actor, {x: 0, z: 0}, 12), 12);
});

/** Sonde synthétique d’un terrain : `kinds` et `heights` par tuile (clé "x,z"), herbe à 0 ailleurs. */
function probe(cells = {}, props = {}) {
  return {kindAt: (tx, tz) => cells[tx + ',' + tz]?.kind ?? 'grass', heightAt: (tx, tz) => cells[tx + ',' + tz]?.height ?? 0, propAt: (tx, tz) => props[tx + ',' + tz]};
}
const at = (tx, tz, y = 0) => ({x: (tx + 0.5) * 2, y, z: (tz + 0.5) * 2, grounded: true, swimming: false});

test('couloirs : cours d’eau, canopée continue, ligne électrique ; rien en terrain ordinaire', () => {
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(), at(0, 0), false), null);
  // Un gué (rivière, chenal) sous les pieds ou au bord.
  const river = {};
  for (let z = -5; z <= 5; z++) river['3,' + z] = {kind: 'ford', height: -0.35};
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(river), at(3, 0), false)?.id, 'riviere');
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(river), at(2, 0), false)?.id, 'riviere', 'sur la berge');
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(river), at(-3, 0), false), null, 'loin de la berge');
  // Une flaque isolée n’est pas un couloir.
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe({'0,0': {kind: 'ford', height: -0.35}}), at(1, 0), false), null);
  // Canopée : debout au sommet d’un arbre, d’autres cimes à portée de bond.
  const canopy = {};
  for (const [x, z] of [[0, 0], [2, 0], [4, 1], [1, 3]]) canopy[x + ',' + z] = {kind: 'tree', height: 9};
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(canopy), at(0, 0, 9), true)?.id, 'canopee');
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(canopy), at(0, 0, 9), false), null, 'non perché');
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe({'0,0': {kind: 'tree', height: 9}}), at(0, 0, 9), true), null, 'arbre isolé');
  // Ligne électrique : sous le câble tendu entre deux pylônes.
  const spec = data.structures.pylone, index = Object.keys(data.structures).indexOf('pylone');
  const found = firstAnchor('pylone', () => null), [ax, az] = found.anchor, esp = spec.ligne.espacementTuiles;
  const props = {[ax + ',' + az]: spec.prop, [(ax + esp) + ',' + az]: spec.propFin};
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe({}, props), at(ax + Math.floor(esp / 2), az + 2), false)?.id, 'ligne');
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe({}, props), at(ax + Math.floor(esp / 2), az + rules.couloirs.ligne.demiLargeurTuiles + 2), false), null, 'hors de la saignée');
  // Sans câble (pylône de fin), pas de couloir ; sans objets (carte stockée), pas de ligne.
  const ends = {[ax + ',' + az]: spec.propFin};
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe({}, ends), at(ax + Math.floor(esp / 2), az), false), null);
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, {...probe(), propAt: null}, at(ax + Math.floor(esp / 2), az), false), null);
  assert.ok(A.islesVerticaliteLigneV1(spec, index, ax, az, SEED));
  // La canopée passe avant le reste : perché au-dessus d’un gué, on est dans les cimes.
  const both = {...river, ...{'3,0': {kind: 'tree', height: 9}, '3,2': {kind: 'tree', height: 9}, '4,1': {kind: 'tree', height: 8}}};
  assert.equal(A.islesTraverseeCouloirV1(rules, data, SEED, probe(both), at(3, 0, 9), true)?.id, 'canopee');
});

test('effets : plus discret ou plus rapide, jamais moins ; combinés à la météo sans dépasser 1', () => {
  for (const [id, c] of Object.entries(rules.couloirs)) {
    assert.ok(c.why && c.label && c.indice, id);
    assert.ok(c.vitesse >= 1 && c.vitesse <= 1.25, id + ' vitesse');
    assert.ok(c.vue > 0 && c.vue <= 1 && c.odeur > 0 && c.odeur <= 1 && c.bruit >= 0 && c.bruit < 1, id + ' discrétion');
    assert.ok(c.vitesse > 1 || c.vue < 1 || c.bruit > 0 || c.odeur < 1, id + ' sans effet');
  }
  const weather = {humanSight: 0.8, noiseCover: 0.5, scentFactor: 1};
  assert.deepEqual(A.islesTraverseeWeatherV1(weather, null), weather);
  const r = A.islesTraverseeWeatherV1(weather, {id: 'riviere', couloir: rules.couloirs.riviere});
  assert.ok(r.noiseCover > 0.5 && r.noiseCover <= 1);
  assert.ok(Math.abs(r.noiseCover - (1 - 0.5 * (1 - rules.couloirs.riviere.bruit))) < 1e-9);
  assert.ok(Math.abs(r.scentFactor - rules.couloirs.riviere.odeur) < 1e-9);
  const c = A.islesTraverseeWeatherV1(weather, {id: 'canopee', couloir: rules.couloirs.canopee});
  assert.ok(Math.abs(c.humanSight - 0.8 * rules.couloirs.canopee.vue) < 1e-9);
  assert.equal(A.islesTraverseeSpeedV1(null), 1);
  assert.equal(A.islesTraverseeSpeedV1({id: 'ligne', couloir: rules.couloirs.ligne}), rules.couloirs.ligne.vitesse);
});

test('indice Bio-mask : seulement masque porté et dans un couloir ; aucun marqueur permanent', () => {
  const here = {id: 'riviere', couloir: rules.couloirs.riviere};
  assert.equal(A.islesTraverseeIndiceV1(here, true), rules.couloirs.riviere.indice);
  assert.equal(A.islesTraverseeIndiceV1(here, false), null, 'sans masque, pas d’indice');
  assert.equal(A.islesTraverseeIndiceV1(null, true), null, 'hors couloir, rien');
  // Le module ne produit ni position ni repère : seulement un texte, lu quand le chasseur y est.
  assert.ok(!('markers' in rules) && !('marqueurs' in rules));
});
