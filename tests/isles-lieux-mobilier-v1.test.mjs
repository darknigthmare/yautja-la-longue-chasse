// ISLES-LIEUX-MOBILIER : mobilier par type de lieu, mesures réelles, lisières, et rien qui bloque une entrée ou une route.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesLieuxMobilierV1";`, resolveDir: process.cwd(), loader: 'ts'},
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
  for (const row of report) assert.ok(row.ok, row.mesure + ' = ' + row.valeur + ' hors [' + row.min + ', ' + row.max + ']');
  // La rue de 5 m d’avant le chantier était hors bornes : elle est ramenée à 5,5 m.
  assert.ok(A.islesLieuxConformiteV1(data, base, 3).some(row => row.mesure === 'rue' && !row.ok));
  const voie = data.mesures.voie;
  assert.ok(living.roadTypes.street.halfWidth >= voie.min && living.roadTypes.road.halfWidth <= voie.max * 2);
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
