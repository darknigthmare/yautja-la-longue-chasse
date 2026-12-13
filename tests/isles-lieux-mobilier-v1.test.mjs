// ISLES-LIEUX-MOBILIER : mobilier par type de lieu, mesures réelles, lisières, et rien qui bloque une entrée ou une route.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export {ISLES_FEATURE_RADIUS_V1} from "./app/game/isles/islesArchipelagoFeaturesV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesLieuxMobilierV1'), base = await json('islesLivingWorldV1'), places = await json('islesBuiltPlacesV1');
const volumes = await json('islesBuiltVolumesV1'), source = await json('islesArchipelagoV1');
const scene = await readFile('app/game/isles/islesSceneV1.ts', 'utf8');
const living = A.islesLieuxLivingV1(base, data);
const KNOWN = new Set(A.ISLES_STORED_PROP_KINDS_V1);
const VEHICLES = new Set(['car', 'wreck-car', 'van', 'truck', 'bus', 'school-bus', 'taxi', 'motorbike', 'tractor', 'cart', 'forklift', 'snowmobile']);
const LONG = new Set(['bus', 'school-bus', 'truck', 'container', 'boat', 'pipe-stack', 'canoe', 'fallen-log']);

test('les 48 types de lieux du monde ont leur mobilier attendu (must) et le mobilier ajouté', () => {
  const stamps = Object.keys(living.props.stamps);
  assert.equal(stamps.length, 48);
  const common = new Set([...living.props.walk.props, 'lamp', 'traffic-light']);
  for (const stamp of stamps) {
    const set = living.props.stamps[stamp], have = new Set([...set.zone ?? [], ...set.road ?? [], ...set.walk ?? [], ...common]);
    const missing = places.places[stamp].props.must.filter(kind => !have.has(kind) && kind !== 'manhole');
    assert.deepEqual(missing, [], stamp + ' : mobilier attendu absent');
    for (const kind of have) assert.ok(KNOWN.has(kind), stamp + ' : objet inconnu ' + kind);
  }
  for (const stamp of ['city', 'town', 'suburb', 'school', 'mall']) assert.ok((living.props.stamps[stamp].walk ?? living.props.walk.props).includes('manhole'), stamp + ' a ses plaques d’égout');
  // Aucun ajout ne vise une liste absente (il serait perdu en silence).
  for (const [stamp, extra] of Object.entries(data.ajouts)) for (const key of Object.keys(extra)) assert.ok(base.props.stamps[stamp]?.[key], stamp + '.' + key);
  assert.ok(living.props.stamps.city.walk.includes('metro-entrance'));
  assert.ok(living.props.stamps.beach.zone.includes('lifeguard-tower'));
  // Les listes absentes retombent toujours sur l’île : le chantier n’en crée pas.
  for (const [stamp, set] of Object.entries(base.props.stamps)) for (const key of ['zone', 'road', 'walk'])
    assert.equal(set[key] === undefined, living.props.stamps[stamp][key] === undefined, stamp + '.' + key);
  assert.ok(base.props.stamps.city.walk.length < living.props.stamps.city.walk.length, 'la source n’est pas modifiée en place');
});

test('chaque nouvel objet est dessiné, stocké sur un octet et réglé par les données', () => {
  for (const kind of A.ISLES_LIEUX_PROP_KINDS_V1) {
    assert.match(scene, new RegExp('\\n  "?' + kind + '"?: \\{'), kind + ' a sa forme');
    assert.ok(A.islesPropIndexV1(kind) > 0 && A.islesPropIndexV1(kind) < 256, kind);
    assert.ok(data.nouveaux.spacingTiles[kind] > 0, kind + ' a son espacement');
  }
  // Les index anciens ne bougent pas : les nouveaux sont rangés après le mobilier intérieur.
  assert.equal(A.islesPropIndexV1('school-desk'), A.ISLES_PROP_KINDS_V1.length + 1);
});

test('mesures réelles : rues, routes, étages et lampadaires dans les bornes', () => {
  for (const [name, bound] of Object.entries(data.mesures)) assert.ok(bound.min > 0 && bound.min < bound.max && bound.why, name);
  const report = A.islesLieuxConformiteV1(data, living, volumes.defaults.floorMeters);
  assert.deepEqual(report.map(row => row.mesure).sort(), ['etage', 'lampadaires', 'route', 'rue', 'voieRapide']);
  // Une mesure hors bornes n’est admise que si les données l’expliquent (la route du jeu, accotements compris).
  for (const row of report) assert.ok(row.ok || row.connu, row.mesure + ' = ' + row.valeur + ' hors [' + row.min + ', ' + row.max + ']');
  assert.deepEqual(report.filter(row => !row.ok).map(row => row.mesure), ['route']);

});

test('lisière : seulement autour des zones, avec les objets du lieu, sans objet long ni véhicule', () => {
  const fringe = living.props.fringe;
  assert.ok(fringe.density > 0 && fringe.density <= 0.1 && fringe.bandTiles * data.tileMeters <= 12);
  for (const list of [...Object.values(fringe.byStamp), fringe.fallback]) for (const kind of list) {
    assert.ok(KNOWN.has(kind) && !VEHICLES.has(kind) && !LONG.has(kind), kind);
  }
  let drawn = 0, asked = 0;
  for (let x = 0; x < 200; x++) for (let z = 0; z < 200; z++) {
    if (A.islesLieuxLisierePropV1(fringe, x, z, 7, () => null) !== null) assert.fail('pas de lisière hors bande');
    const prop = A.islesLieuxLisierePropV1(fringe, x, z, 7, band => { asked++; assert.equal(band, fringe.bandTiles); return 'port'; });
    if (prop) { drawn++; assert.ok(fringe.byStamp.port.includes(prop)); }
  }
  const share = drawn / 40000;
  assert.ok(Math.abs(share - fringe.density) < 0.01, 'densité ' + share);
  assert.equal(asked, drawn, 'la zone voisine n’est cherchée que pour les tuiles tirées');
  assert.equal(A.islesLieuxLisierePropV1(fringe, 3, 4, 9, () => 'city'), A.islesLieuxLisierePropV1(fringe, 3, 4, 9, () => 'city'));
});

test('monde généré : aucun objet ne bloque une entrée ou une route, le nouveau mobilier est posé', () => {
  const world = A.createArchipelagoWorldV1(source, 900, living);
  const {map} = world, counts = new Map();
  // Autour de Downtown (zone 4.1, ville) : rues, trottoirs, lisière.
  const site = world.sites.find(item => item.id === '4.1'), [cx, cz] = A.tileAtV1(map, site.x, site.z), HALF = 110;
  for (let tz = cz - HALF; tz < cz + HALF; tz += 1) for (let tx = cx - HALF; tx < cx + HALF; tx += 1) {
    const tile = world.tileAt(tx, tz);
    if (!tile.prop) continue;
    counts.set(tile.prop, (counts.get(tile.prop) ?? 0) + 1);
    if (!A.ISLES_LIEUX_PROP_KINDS_V1.includes(tile.prop) && !Object.values(living.props.fringe.byStamp).flat().includes(tile.prop)) continue;
    // Le mobilier du chantier ne se pose ni sur un bâtiment ni sur un mur, et jamais sur une chaussée (marque 3 ou 4).
    assert.ok(!['building', 'wall', 'roof', 'water'].includes(tile.kind), tile.prop + ' sur ' + tile.kind);
    if (A.ISLES_LIEUX_PROP_KINDS_V1.includes(tile.prop)) assert.ok(tile.mark !== 3 && tile.mark !== 4, tile.prop + ' sur la chaussée');
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  console.log('# objets échantillonnés', total, Object.fromEntries([...counts].filter(([k]) => A.ISLES_LIEUX_PROP_KINDS_V1.includes(k))));
  assert.ok(total > 0);
  assert.ok(A.ISLES_LIEUX_PROP_KINDS_V1.some(kind => counts.get(kind) > 0), 'le nouveau mobilier de rue est posé en ville');
});

const runs = line => { const out = []; let prev = null, n = 0; for (const c of [...line, null]) { if (c === prev) n++; else { if (prev) out.push([prev, n]); prev = c; n = 1; } } return out; };
test('mesures prises sur le monde généré : rues, trottoirs et passages piétons de la grille, parcs', () => {
  const world = A.createArchipelagoWorldV1(source, 900, living), {map} = world;
  const site = world.sites.find(item => item.id === '4.1'), [cx, cz] = A.tileAtV1(map, site.x, site.z);
  const code = t => t.kind !== 'road' ? '.' : t.mark === 3 ? 'c' : t.mark === 1 ? 'w' : t.mark === 2 ? 'x' : 'r';
  const street = [], walk = [], crossing = [];
  for (let k = -60; k <= 60; k += 7) {
    // Une ligne et une colonne à travers la grille : chaussées entre bordures et trottoirs entre chaussée et bâti.
    for (const line of [Array.from({length: 280}, (_, i) => code(world.tileAt(cx - 140 + i, cz + k))), Array.from({length: 280}, (_, i) => code(world.tileAt(cx + k, cz - 140 + i)))]) {
      const r = runs(line);
      for (let i = 1; i + 1 < r.length; i++) {
        if (r[i][0] === 'c' && r[i - 1][0] === 'w' && r[i + 1][0] === 'w') street.push(r[i][1] * source.tileMeters);
        if (r[i][0] === 'w' && r[i - 1][0] === 'c' && r[i + 1][0] === '.') walk.push(r[i][1] * source.tileMeters);
        if (r[i][0] === 'x' && r[i - 1][0] === 'c' && r[i + 1][0] === 'c') crossing.push(r[i][1] * source.tileMeters);
      }
    }
  }
  assert.ok(street.length > 10 && walk.length > 10 && crossing.length > 3, street.length + ' ' + walk.length + ' ' + crossing.length);
  const parkHa = Math.PI * (A.ISLES_FEATURE_RADIUS_V1.park * 0.8 * source.tileMeters) ** 2 / 10000;
  const measured = {rueGrille: Math.max(...street), trottoirGrille: Math.min(...walk), passagePieton: Math.max(...crossing), parcUrbain: parkHa};
  const report = A.islesLieuxConformiteV1(data, living, volumes.defaults.floorMeters, measured);
  for (const row of report.filter(row => row.mesure in measured)) assert.ok(row.ok, row.mesure + ' = ' + row.valeur + ' hors [' + row.min + ', ' + row.max + ']');
  for (const w of [...street]) assert.ok(w >= data.mesures.rueGrille.min && w <= data.mesures.rueGrille.max, 'chaussée ' + w);
  for (const w of [...walk]) assert.ok(w >= data.mesures.trottoirGrille.min && w <= data.mesures.trottoirGrille.max, 'trottoir ' + w);
  for (const w of [...crossing]) assert.ok(w >= data.mesures.passagePieton.min && w <= data.mesures.passagePieton.max, 'passage ' + w);
  console.log('# mesures', JSON.stringify({chaussees: [...new Set(street)], trottoirs: [...new Set(walk)], passages: [...new Set(crossing)], parcHa: Math.round(parkHa)}));
  // Commons Park (4.4) : plus de chaussée qui le traverse ni de carrefour asphalté ; des allées de sable et de terre.
  const park = world.sites.find(item => item.id === '4.4'), [px, pz] = A.tileAtV1(map, park.x, park.z), kinds = {};
  for (let z = pz - 60; z <= pz + 60; z++) for (let x = px - 60; x <= px + 60; x++) {
    const t = world.tileAt(x, z); kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
    assert.ok(!(t.kind === 'road' && (t.mark === 3 || t.mark === 4)) || Math.hypot(x - px, z - pz) > A.ISLES_FEATURE_RADIUS_V1.park * data.parcs.reachShare, 'chaussée dans le parc en ' + (x - px) + ',' + (z - pz));
  }
  const total = 121 * 121;
  assert.ok((kinds.road ?? 0) / total < 0.06, 'asphalte du parc ' + JSON.stringify(kinds));
  assert.ok((kinds.sand ?? 0) + (kinds.mud ?? 0) > 200 && (kinds.grass ?? 0) / total > 0.6, JSON.stringify(kinds));
});
