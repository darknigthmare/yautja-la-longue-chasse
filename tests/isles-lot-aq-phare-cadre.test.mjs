// Lot AQ (Story ISLES-LOT-AQ) · docs/campagne/ISLES_LOT_AQ_PHARE_CADRE_20261220.md.
// 1. Une route ne taille plus le fût d’un lieu nommé qui le dresse à l’ancre de sa zone (`roadEndsAt` de islesLivingWorldV1.json) : le phare
//    de Highland, les deux autres phares, la tour de guet. Rien d’autre ne change dans le monde généré.
// 2. Le cadre du « Plan de chasse » ne s’étire plus jusqu’à une marque loin de toute ancre (`cadre.horsTerre` de
//    islesLevelDesignPlayMapV1.json) : elle reste annoncée, accrochée au bord avec sa distance. Les quinze îles gardent leur cadre.
// Valeurs lues dans les JSON ; aucun hasard, aucune horloge. Les mesures sont celles de scripts/mesure-isles-lot-aq-v1.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {islesPerchAuditV1} from '../scripts/audit-isles-perchoirs-v1.mjs';
import {islesLotAqModulesV1, islesLotAqDataV1, islesLotAqWorldV1, islesLotAqProbeV1, islesLotAqCutsV1, islesLotAqZoneCutsV1, islesLotAqEffectV1, islesLotAqFramesV1} from '../scripts/mesure-isles-lot-aq-v1.mjs';

const F = await islesLotAqModulesV1(), DATA = islesLotAqDataV1(), TILE = DATA.source.tileMeters;
const MAP = JSON.parse(readFileSync('app/game/data/islesLevelDesignPlayMapV1.json', 'utf8'));
/** Les données d’avant le lot : le monde vivant sans `roadEndsAt` (le générateur garde alors sa règle d’avant : l’observatoire seul). */
const {roadEndsAt: ENDS, ...LIVING_BEFORE} = DATA.living, DATA_BEFORE = {...DATA, living: LIVING_BEFORE};
const AFTER = islesLotAqWorldV1(F, DATA), BEFORE = islesLotAqWorldV1(F, DATA_BEFORE);
/** Les zones que le lot touche : tampon, tuiles bâties du gabarit que la route coupait (mesuré le 20 décembre 2026), genres rendus à la place. */
const TOUCHED = {'7.4': {stamp: 'lighthouse', cut: 10, pillar: 10}, '5.9': {stamp: 'lighthouse', cut: 67, pillar: 12}, '10.5': {stamp: 'lighthouse', cut: 12, pillar: 12},
  '2.2': {stamp: 'fire-tower', cut: 13, pillar: 5}};
/** Les lieux à fût ou à volée encore coupés après le lot (lieu → tuiles), laissés : une route de ville qui écorne un lieu de la bible, ou un grand lieu que ses routes traversent. */
const LEFT = {'volée': {'4.1-hale': 8, '5.4-cheminee-vieille': 18}, perchoir: {'em-grues': 22, 'em-entrepots': 22, '4.1-hale': 8, '5.4-cheminee-vieille': 18, 'eb-parking': 886, 'hc-toits': 70}};
const total = record => Object.values(record).reduce((sum, value) => sum + value, 0);

test('données : `roadEndsAt` nomme l’observatoire (la règle d’avant), le phare et la tour de guet ; sans la clé, l’observatoire seul', () => {
  assert.deepEqual(ENDS.stamps, ['observatory', 'lighthouse', 'fire-tower']);
  assert.ok(ENDS.why.length > 40);
  // Chaque tampon nommé existe dans l’archipel, et l’observatoire n’a aucune tuile coupée ni avant ni après (sa règle n’a pas bougé).
  const stamps = new Set(AFTER.sites.map(site => site.stamp));
  for (const stamp of ENDS.stamps) assert.ok(stamps.has(stamp), stamp);
  const dome = AFTER.sites.find(site => site.stamp === 'observatory').id;
  assert.equal(islesLotAqZoneCutsV1(F, DATA_BEFORE, BEFORE, dome).coupees, 0);
  assert.equal(islesLotAqZoneCutsV1(F, DATA, AFTER, dome).coupees, 0);
});

test('phare de Highland : la piste 7.2 → 7.4 taillait 10 des 25 tuiles du fût ; il est entier, haut de 33 m, et la piste finit à son pied', () => {
  const site = AFTER.sites.find(item => item.id === '7.4'), ax = Math.floor(site.x / TILE), az = Math.floor(site.z / TILE), probe = islesLotAqProbeV1(F, DATA, AFTER);
  const shaft = [];
  for (let dv = -4; dv <= 4; dv++) for (let du = -4; du <= 4; du++) if (probe.gabarit(ax + du, az + dv)?.kind === 'pillar') shaft.push([ax + du, az + dv]);
  assert.equal(shaft.length, 25);
  const kinds = world => { const out = {}; for (const [tx, tz] of shaft) { const tile = world.tileAt(tx, tz), key = tile.kind + ' ' + tile.height; out[key] = (out[key] ?? 0) + 1; } return out; };
  assert.deepEqual(kinds(BEFORE), {'pillar 33': 15, 'mud 0': 10});
  assert.deepEqual(kinds(AFTER), {'pillar 33': 25});
  // La route qui coupait : la piste qui dessert le phare, et elle seule ; son tracé n’a pas bougé.
  const road = probe.route(shaft[12][0], shaft[12][1]);
  assert.deepEqual([road.type, road.from, road.to], ['track', '7.2', '7.4']);
  assert.deepEqual(AFTER.roads(), BEFORE.roads());
  // Les degrés de pierre du lot AN, sur le flanc nord, sont ceux d’avant.
  for (let dv = -5; dv <= 5; dv++) for (let du = -5; du <= 5; du++) { const p = BEFORE.tileAt(ax + du, az + dv), n = AFTER.tileAt(ax + du, az + dv);
    if (p.kind === 'ruin' || n.kind === 'ruin') assert.deepEqual([n.kind, n.height], [p.kind, p.height]); }
});

test('le même défaut ailleurs : les deux autres phares et la tour de guet retrouvent leur bâti ; plus aucune tuile coupée dans ces zones', () => {
  for (const [zone, want] of Object.entries(TOUCHED)) {
    assert.equal(AFTER.sites.find(site => site.id === zone).stamp, want.stamp, zone);
    const before = islesLotAqZoneCutsV1(F, DATA_BEFORE, BEFORE, zone), after = islesLotAqZoneCutsV1(F, DATA, AFTER, zone);
    assert.equal(before.coupees, want.cut, zone); assert.equal(before.voulu.pillar, want.pillar, zone);
    assert.equal(after.coupees, 0, zone); assert.equal(after.bati, before.bati, zone);
  }
});

test('lieux à fût ou à volée : tuiles bâties coupées par une route, avant et après, pour les 19 volées (16 du lot, 3 du lot AS) et les 61 perchoirs mesurés', () => {
  const before = islesLotAqCutsV1(F, DATA_BEFORE, BEFORE), after = islesLotAqCutsV1(F, DATA, AFTER);
  for (const [sorte, count, was, left] of [['volée', 19, 53, LEFT['volée']], ['perchoir', 61, 1061, LEFT.perchoir]]) {
    const b = before.filter(row => row.sorte === sorte), a = after.filter(row => row.sorte === sorte);
    assert.equal(a.length, count, sorte);
    assert.equal(b.reduce((sum, row) => sum + row.coupees, 0), was, sorte);
    assert.deepEqual(Object.fromEntries(a.filter(row => row.coupees).map(row => [row.id, row.coupees])), left, sorte);
    // Aucun lieu n’est plus coupé qu’avant, et l’emprise comme le bâti du gabarit sont les mêmes.
    for (const row of a) { const old = b.find(item => item.id === row.id); assert.ok(row.coupees <= old.coupees, row.id); assert.deepEqual([row.emprise, row.bati], [old.emprise, old.bati], row.id); }
  }
  // Ce que le lot rend : le phare de Highland (volée et perchoir), la tour de guet, le phare des Shallows.
  const gained = sorte => Object.fromEntries(before.filter(row => row.sorte === sorte).map(row => [row.id, row.coupees - after.find(item => item.sorte === sorte && item.id === row.id).coupees]).filter(([, n]) => n > 0));
  // Lot AS : 36 → 53 tuiles « avant » et deux lignes de plus, les emprises des volées neuves de 2.2 et 10.5 couvrant les fûts que le lot rend (5 et 12).
  assert.deepEqual(gained('volée'), {'7.4-phare-degres': 10, '2.2-tour-escalier': 5, '10.5-phare-degres': 12});
  assert.deepEqual(gained('perchoir'), {'hp-tour': 13, 'hl-phare': 10, 'sh-phare': 12});
});

test('effet borné : 102 tuiles changées, dans les quatre zones touchées, chacune une tuile bâtie du gabarit rendue à la place d’une route', () => {
  // Les quatre zones en entier, les autres une tuile sur seize (un pas de 4 dans chaque sens), autour des 107 ancres de l’archipel.
  const effect = islesLotAqEffectV1(F, DATA, BEFORE, AFTER, {pas: 4, entieres: Object.keys(TOUCHED)}), probe = islesLotAqProbeV1(F, DATA, AFTER);
  assert.equal(effect.zones, 107);
  assert.deepEqual(Object.fromEntries(Object.entries(effect.parZone).map(([zone, c]) => [zone, c.tuiles])), Object.fromEntries(Object.entries(TOUCHED).map(([zone, want]) => [zone, want.cut])));
  assert.equal(effect.changees, total(Object.fromEntries(Object.entries(TOUCHED).map(([zone, want]) => [zone, want.cut]))));
  assert.equal(effect.changees, 102);
  for (const [zone, c] of Object.entries(effect.parZone)) {
    const anchor = probe.anchors.find(item => item.id === zone);
    assert.ok(c.loin <= anchor.r, zone);
    for (const key of Object.keys(c.genres)) assert.match(key, /^(mud|road) [\d.]+→(pillar|roof) [\d.]+$/, zone + ' ' + key);
  }
});

test('audit : les trois îles touchées gardent leurs accès (la volée du phare de Highland à l’escalade ; tour de guet et phare des Shallows : à l’escalade depuis le lot AS)', async () => {
  const audit = await islesPerchAuditV1(DATA, {only: ['highland', 'hollowpine', 'shallows'], parts: ['perchoirs']}), of = id => audit.perchoirs.find(row => row.id === id);
  assert.deepEqual([of('hl-phare').tenable, of('hl-phare').acces, of('hl-phare').mesure], [true, 'escalade', 33]);
  assert.deepEqual([of('hp-tour').tenable, of('hp-tour').acces], [true, 'escalade']); // lot AS : 'aucun' → 'escalade' (zone 2.2 de la bible)
  assert.deepEqual([of('sh-phare').tenable, of('sh-phare').acces, of('sh-phare').mesure], [true, 'escalade', 33]); // lot AS : zone 10.5
});

// ---------------------------------------------------------------- 2. Le cadre du plan

const {horsTerre: OUT, ...FRAME_BEFORE} = MAP.cadre, MAP_BEFORE = {...MAP, cadre: FRAME_BEFORE};
const ISLANDS = F.islesLevelDesignIslandsV1(DATA.source).map(island => island.id);
const SITES = AFTER.sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const INPUTS = {source: DATA.source, bible: DATA.bible, travel: DATA.travel, living: DATA.living, nature: DATA.nature, verticalite: DATA.verticalite, traversee: DATA.traversee, missions: DATA.missions, underground: DATA.underground};
const POINTS = F.islesLevelDesignPlayPointsV1(DATA.play, DATA.grid, INPUTS, {sites: SITES, places: DATA.bible.zones, travel: DATA.travel});
const NV = SITES.find(site => site.id === 'NV.1'), DOCK = POINTS.find(point => point.id === 'NV.1-debarcadere');
const planOf = (rules, hunter) => F.islesLevelDesignPlayMapV1(rules, F.islesLevelDesignPlayMapKnownV1(rules, POINTS, 'navigator', new Set()), {island: 'navigator', ancres: [NV], chasseur: hunter, sabotages: [], nuit: false});

test('données : `cadre.horsTerre` dit à quelle distance de toute ancre une marque n’étire plus le cadre', () => {
  assert.ok(OUT.metres > 0 && OUT.partEtendue > 0 && OUT.why.length > 40);
  // Le débarcadère du Navigateur est au-delà du seuil ; toutes les marques des quatre autres îlots sont en deçà.
  assert.ok(Math.hypot(DOCK.x - NV.x, DOCK.z - NV.z) > OUT.metres);
});

test('les quinze îles gardent leur cadre, marques écrites seules comme masque ayant tout lu ; aucune marque n’y est hors cadre', () => {
  for (const all of [false, true]) {
    const before = islesLotAqFramesV1(F, DATA, AFTER, MAP_BEFORE, all), after = islesLotAqFramesV1(F, DATA, AFTER, MAP, all);
    assert.equal(ISLANDS.length, 15);
    for (const island of ISLANDS) { const b = before.find(item => item.terre === island), a = after.find(item => item.terre === island);
      assert.ok(a.marques > 0, island);
      assert.deepEqual([a.x, a.z, a.cote, a.marques], [b.x, b.z, b.cote, b.marques], island);
      assert.deepEqual(a.horsCadre, [], island); }
    // Les quatre autres îlots aussi.
    for (const a of after.filter(item => !ISLANDS.includes(item.terre) && item.terre !== 'navigator')) assert.deepEqual([a.x, a.z, a.cote, a.horsCadre], [...(({x, z, cote}) => [x, z, cote])(before.find(item => item.terre === a.terre)), []], a.terre);
  }
});

test('îlot du Navigateur : le cadre s’étirait jusqu’au débarcadère ; il tient maintenant autour de l’ancre, côté `minMetres`', () => {
  const hunter = {x: NV.x + 10, z: NV.z + 50}, before = planOf(MAP_BEFORE, hunter), after = planOf(MAP, hunter);
  // Avant : 710 m de côté, centré entre la statue et le débarcadère ; la statue au bord droit.
  assert.equal(Math.round(before.cadre.cote), 710);
  assert.ok(before.marques.find(mark => mark.id === 'NV.1-statue').u > 0.9);
  // Après : le carré de `minMetres` centré sur l’ancre ; la statue au milieu, le chasseur dedans.
  assert.equal(after.cadre.cote, MAP.cadre.minMetres);
  assert.ok(Math.abs(after.cadre.x + after.cadre.cote / 2 - NV.x) < 1 && Math.abs(after.cadre.z + after.cadre.cote / 2 - NV.z) < 1);
  const statue = after.marques.find(mark => mark.id === 'NV.1-statue');
  assert.ok(Math.abs(statue.u - 0.5) < 0.01 && Math.abs(statue.v - 0.5) < 0.01 && !statue.hors);
  assert.ok(after.chasseur.dedans);
});

test('une marque hors cadre reste annoncée : accrochée au bord, dite hors cadre avec sa distance, nommée dans la légende', () => {
  const hunter = {x: NV.x + 10, z: NV.z + 50}, after = planOf(MAP, hunter), before = planOf(MAP_BEFORE, hunter);
  assert.equal(after.marques.length, before.marques.length);
  const dock = after.marques.find(mark => mark.id === 'NV.1-debarcadere'), metres = Math.round(Math.hypot(DOCK.x - hunter.x, DOCK.z - hunter.z));
  assert.equal(dock.hors, true);
  // Au bord ouest (le débarcadère est à l’ouest), à `bordMin` du bord, à sa hauteur.
  assert.equal(dock.u, MAP.cadre.bordMin);
  assert.ok(dock.v > 0.3 && dock.v < 0.7);
  assert.equal(dock.distance, metres + ' m');
  assert.deepEqual(after.legende, before.legende);
  const line = after.proches.find(item => item.id === 'NV.1-debarcadere');
  assert.ok(line.texte.includes(metres + ' m O'), line.texte);
  // Sans la règle, aucune marque n’est dite hors cadre (le plan d’avant).
  assert.ok(before.marques.every(mark => !mark.hors && mark.distance === undefined));
});

test('la règle est relative à l’étendue de la terre : une marque loin d’une ancre sur une grande île reste dans le cadre', () => {
  // Halcyon Cay : des perchoirs à plus de 600 m de toute ancre (plus que `metres`), sur 4,2 km d’ancres : dans le cadre.
  const zones = F.islesLevelDesignZonesV1(INPUTS, 'halcyon-cay').map(zone => zone.id), ancres = SITES.filter(site => zones.includes(site.id));
  const known = F.islesLevelDesignPlayMapKnownV1(MAP, POINTS, 'halcyon-cay', new Set());
  const far = known.filter(point => Math.min(...ancres.map(a => Math.hypot(a.x - point.x, a.z - point.z))) > OUT.metres);
  assert.ok(far.length > 0);
  const plan = F.islesLevelDesignPlayMapV1(MAP, known, {island: 'halcyon-cay', ancres, chasseur: ancres[0], sabotages: [], nuit: false});
  assert.ok(plan.marques.every(mark => !mark.hors));
});

test('dessin : le composant marque le glyphe hors cadre (`data-hors`) et écrit sa distance ; le cadre est lisible par la recette', () => {
  const tsx = readFileSync('app/game/IslesLevelDesignPlayMapV1.tsx', 'utf8'), css = readFileSync('app/game/IslesLevelDesignPlayMapV1.module.css', 'utf8');
  assert.match(tsx, /data-hors=\{mark\.hors \? "" : undefined\}/);
  assert.match(tsx, /mark\.distance/);
  assert.match(tsx, /data-isles-grille-cadre=/);
  assert.match(css, /\.mark\[data-hors\]/);
});
