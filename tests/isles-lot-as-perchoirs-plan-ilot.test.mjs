// Lot AS (Story ISLES-LOT-AS) · décisions du propriétaire : 1. trois zones de la bible (2.2, 6.6, 10.5) dont la volée rend montables à pied
// les trois derniers perchoirs sans accès (`hp-tour`, `eb-parking`, `sh-phare`) ; 2. le plan de chasse d’un îlot montre l’îlot entier et sa
// côte (`cadre.terre` de islesLevelDesignPlayMapV1.json), lus dans le monde généré ; les quinze îles gardent leur cadre.
// Valeurs lues dans les JSON ; aucun hasard, aucune horloge.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {islesPerchAuditV1} from '../scripts/audit-isles-perchoirs-v1.mjs';
import {islesLotAqModulesV1, islesLotAqDataV1, islesLotAqWorldV1, islesLotAqEffectV1} from '../scripts/mesure-isles-lot-aq-v1.mjs';

const F = await islesLotAqModulesV1(), DATA = islesLotAqDataV1();
const MAP = JSON.parse(readFileSync('app/game/data/islesLevelDesignPlayMapV1.json', 'utf8'));
/** Les trois zones neuves : lieu de la volée, perchoir qu’elle dessert, habillage, paliers attendus (mètres au-dessus de la terrasse). */
const NEW = {'2.2': ['2.2-tour-escalier', 'hp-tour', 'passerelle', [15, 9, 3]], '6.6': ['6.6-parking-escalier', 'eb-parking', 'beton', [9, 3]],
  '10.5': ['10.5-phare-degres', 'sh-phare', 'pierre', [27, 21, 15, 9, 3]]};
/** Tuiles du monde changées par zone (mesuré le 21 décembre 2026 : les paliers, rien d’autre). */
const CHANGED = {'2.2': 3, '6.6': 2, '10.5': 5};
const bibleBefore = () => { const bible = structuredClone(DATA.bible); for (const zone of Object.keys(NEW)) delete bible.zones[zone]; return bible; };
let WORLD;
const world = () => WORLD ??= islesLotAqWorldV1(F, DATA, 400);

test('bible : 71 zones ; chacune des trois neuves ne porte qu’une volée `existing` par-dessus le lieu nommé, sans point, lumière ni gens', () => {
  assert.equal(Object.keys(DATA.bible.zones).length, 71);
  for (const [zone, [placeId, , look]] of Object.entries(NEW)) {
    const sheet = DATA.bible.zones[zone];
    assert.deepEqual(sheet.places.map(place => place.id), [placeId], zone);
    const place = sheet.places[0];
    assert.ok(place.existing && place.stair !== undefined && place.h > 0 && place.stairLook === look && F.islesBiblePlaceIsOverV1(place), zone);
    assert.equal(place.point ?? place.light ?? sheet.people, undefined, zone + ' : rien que la grille, les lumières ou les gens liraient');
    assert.ok([...DATA.source.islands, DATA.source.chain].some(land => land.id === sheet.island && land.zones.some(item => item.id === zone)), zone + ' : zone de l’archipel');
  }
  assert.deepEqual(F.islesBibleWorldValidateV1(DATA.source, DATA.bible), []);
});

test('monde : les paliers sont posés au flanc de chaque structure, hors des routes, et rien d’autre ne change', () => {
  const after = world(), before = islesLotAqWorldV1(F, {...DATA, bible: bibleBefore()}, 400);
  for (const [zone, [, , , heights]] of Object.entries(NEW)) {
    const site = after.sites.find(item => item.id === zone), ax = Math.floor(site.x / 2), az = Math.floor(site.z / 2), sol = after.siteAltitude(zone), found = [];
    for (let dv = -14; dv <= 14; dv++) for (let du = -14; du <= 14; du++) { const tile = after.tileAt(ax + du, az + dv); if (tile.kind === 'wall' || tile.kind === 'ruin') found.push(tile.height - sol); }
    for (const h of heights) assert.ok(found.includes(h), `${zone} : palier à ${h} m`);
  }
  const effect = islesLotAqEffectV1(F, DATA, before, after, {pas: 4, entieres: Object.keys(NEW)});
  assert.deepEqual(Object.fromEntries(Object.entries(effect.parZone).map(([zone, c]) => [zone, c.tuiles])), CHANGED);
  assert.deepEqual(after.roads(), before.roads());
});

test('audit : les trois perchoirs s’atteignent à l’escalade jusqu’à leur sommet', async () => {
  const audit = await islesPerchAuditV1(DATA, {only: ['hollowpine', 'eastbank', 'shallows'], parts: ['perchoirs']});
  for (const [, perch] of Object.values(NEW)) {
    const row = audit.perchoirs.find(item => item.id === perch);
    assert.ok(row.tenable && row.acces === 'escalade' && row.atteint === row.mesure && row.cause === null, `${perch} : ${row.acces}, ${row.atteint} / ${row.mesure} m`);
  }
});

test('plan d’un îlot : l’îlot entier avec sa côte, lu dans le monde ; les quinze îles gardent leur cadre ; sans la clé, le plan du lot AQ', () => {
  const T = MAP.cadre.terre, w = world(), sites = w.sites.map(site => ({id: site.id, x: site.x, z: site.z}));
  assert.ok(T && T.etendueMaxMetres > 0 && T.pasMetres > 0 && T.cellules > 0 && T.why.length > 40);
  const inputs = {source: DATA.source, bible: DATA.bible, travel: DATA.travel, living: DATA.living, nature: DATA.nature, verticalite: DATA.verticalite, traversee: DATA.traversee, missions: DATA.missions, underground: DATA.underground};
  const points = F.islesLevelDesignPlayPointsV1(DATA.play, DATA.grid, inputs, {sites, places: DATA.bible.zones, travel: DATA.travel});
  const landOf = land => { const ancres = sites.filter(site => F.islesLevelDesignZonesV1(inputs, land).some(zone => zone.id === site.id));
    return {ancres, terre: F.islesLevelDesignPlayMapLandV1(MAP, ancres, (x, z) => w.placeAt(x, z)?.islandId === land)}; };
  // Les quinze îles : aucune terre lue, donc le cadre du lot AQ.
  for (const island of F.islesLevelDesignIslandsV1(DATA.source)) assert.equal(landOf(island.id).terre, null, island.id);
  // Les îlots : une terre lue, qui contient leurs ancres.
  const islets = F.islesLevelDesignPlayLandsV1(DATA.play, inputs).filter(land => !F.islesLevelDesignIslandsV1(DATA.source).some(island => island.id === land));
  assert.ok(islets.includes('navigator'));
  for (const islet of islets) { const {ancres, terre} = landOf(islet); assert.ok(terre, islet);
    for (const a of ancres) assert.ok(a.x >= terre.minX && a.x <= terre.maxX && a.z >= terre.minZ && a.z <= terre.maxZ, islet); }
  // Le Navigateur : la boîte de sa terre contient la côte mesurée au lot AQ sur les axes de l’ancre (612 m à l’ouest, 670 m à l’est, 642 m au
  // nord, 820 m au sud) ; mesuré le 21 décembre 2026 : 820, 860, 700 et 960 m (caps hors des axes, écueils de la rive), 1 680 × 1 660 m.
  const {ancres, terre} = landOf('navigator'), nv = ancres[0];
  assert.deepEqual([nv.x - terre.minX, terre.maxX - nv.x, nv.z - terre.minZ, terre.maxZ - nv.z], [820, 860, 700, 960]);
  const known = F.islesLevelDesignPlayMapKnownV1(MAP, points, 'navigator', new Set()), context = {island: 'navigator', ancres, chasseur: nv, sabotages: [], nuit: false};
  const plan = F.islesLevelDesignPlayMapV1(MAP, known, {...context, terre});
  assert.equal(plan.terre, true);
  assert.ok(plan.cadre.x <= terre.minX && plan.cadre.z <= terre.minZ && plan.cadre.x + plan.cadre.cote >= terre.maxX && plan.cadre.z + plan.cadre.cote >= terre.maxZ, 'le cadre englobe l’îlot');
  // Le débarcadère, sur la rive ouest, est dans le plan ; la statue et le chasseur loin du bord.
  assert.deepEqual(plan.marques.filter(mark => mark.hors).map(mark => mark.id), []);
  for (const mark of [...plan.marques, plan.chasseur]) assert.ok(mark.u > 0.05 && mark.u < 0.95 && mark.v > 0.05 && mark.v < 0.95, JSON.stringify(mark));
  // Une marque loin de la côte reste accrochée au bord, avec sa distance (règle `horsTerre` du lot AQ).
  const far = {...known[0], id: 'loin', x: terre.maxX + MAP.cadre.horsTerre.metres + 500, z: nv.z};
  const withFar = F.islesLevelDesignPlayMapV1(MAP, [...known, far], {...context, terre}).marques.find(mark => mark.id === 'loin');
  assert.ok(withFar.hors && withFar.u >= 0.94 && /m|km/.test(withFar.distance));
  // La côte : de la terre, de la mer, et des cases de terre au bord de la mer.
  const sol = F.islesLevelDesignPlayMapGroundV1(MAP, plan.cadre, (x, z) => w.placeAt(x, z) !== null), n = sol.cellules;
  assert.equal(sol.masque.length, n * n);
  const land = (i, j) => sol.masque[j * n + i] === '1';
  let coast = 0; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) if (land(i, j) && (!land(i + 1, j) || !land(i - 1, j) || !land(i, j + 1) || !land(i, j - 1))) coast++;
  assert.ok(sol.masque.includes('0') && sol.masque.includes('1') && coast > n, `côte : ${coast} cases`);
  assert.equal(land(Math.floor((nv.x - plan.cadre.x) / plan.cadre.cote * n), Math.floor((nv.z - plan.cadre.z) / plan.cadre.cote * n)), true, 'l’ancre est sur la terre');
  // Sans `cadre.terre` : le plan du lot AQ (400 m autour de l’ancre, le débarcadère hors cadre).
  const cadreAq = {...MAP.cadre}; delete cadreAq.terre; const aq = {...MAP, cadre: cadreAq};
  assert.equal(F.islesLevelDesignPlayMapLandV1(aq, ancres, () => true), null);
  const old = F.islesLevelDesignPlayMapV1(aq, known, {...context, terre});
  assert.equal(old.cadre.cote, 400); assert.equal(old.terre, undefined);
  assert.deepEqual(old.marques.filter(mark => mark.hors).map(mark => mark.id), ['NV.1-debarcadere']);
});
