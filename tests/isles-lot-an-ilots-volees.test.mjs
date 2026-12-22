// Lot AN · îlots et volées (docs/campagne/ISLES_LOT_AN_ILOTS_VOLEES_20261220.md), suite du lot AL.
// 1. Habillage des volées : le genre de tuile et l’accessoire d’un palier viennent de `rules.stair.looks`, choisis par lieu ou par forme ;
//    la géométrie de la volée ne change pas. 2. Un lieu `existing` muni de `stair` ne pose que ses paliers, par-dessus un lieu nommé du
//    générateur. 3. L’audit : accès gagnés au lot AL gardés, deux de plus. 4. Les perchoirs des îlots sont des points de la grille en jeu.
//    5. La proue des coques suit `rules.hull.bowCurve`. 6. Rien d’autre ne change dans le monde généré.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {islesPerchAuditV1, islesPerchAuditDataV1} from '../scripts/audit-isles-perchoirs-v1.mjs';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {islesLevelDesignIslandsV1, islesLevelDesignIslandV1} from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesLevelDesignPlayV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), LIVING = json('islesLivingWorldV1'), TUNING = json('islesTuningV1'), PLAY = json('islesLevelDesignPlayV1');
const TILE = SOURCE.tileMeters, STAIR = BIBLE.rules.stair, HULL = BIBLE.rules.hull, MOVE = TUNING.movement;
const places = () => Object.entries(BIBLE.zones).flatMap(([zone, sheet]) => sheet.places.map(place => ({zone, place})));
const placeOf = id => { const held = places().find(item => item.place.id === id); if (!held) throw new Error(id); return held; };
const worldOf = bible => F.createArchipelagoWorldV1(SOURCE, 400, LIVING, undefined, F.islesBibleGeneratorV1(bible, SOURCE.seed, TILE));

/** L’habillage attendu de chaque volée du monde : lieu → nom dans `rules.stair.looks`. */
const LOOK_OF = {'1N.4-roue': 'passerelle', '1N.6-grue-ouest': 'passerelle', '1S.1-antenne': 'passerelle', '1S.2-ecran': 'passerelle', '3.2-forage': 'passerelle',
  '3.2-conduite': 'passerelle', '3.2-tours-passerelle': 'passerelle', '4.1-hale': 'beton', '4.5-campanile': 'pierre', '4.6-refuge': 'beton',
  '5.3-cheminee-grande': 'passerelle', '5.4-cheminee-vieille': 'passerelle', '7.4-phare-degres': 'pierre', '12.3-colonnes': 'passerelle', 'NV.1-statue': 'pierre',
  'BR.1-balise': 'passerelle',
  // Lot AS : les volées des trois zones de la bible créées pour `hp-tour`, `eb-parking` et `sh-phare`.
  '2.2-tour-escalier': 'passerelle', '6.6-parking-escalier': 'beton', '10.5-phare-degres': 'pierre'};
/** Les volées posées par-dessus un lieu nommé du générateur : lieu → [perchoir de la grille, tuile du premier palier depuis la tuile de l’ancre, tuile au sol voisine]. */
const OVER = {'3.2-tours-passerelle': ['em-tours', [50, -70], [51, -70]], '7.4-phare-degres': ['hl-phare', [0, -3], [0, -4]],
  // Lot AS, même voie (le sol de référence du parking est la rue, à deux tuiles du premier palier).
  '2.2-tour-escalier': ['hp-tour', [0, -2], [0, -3]], '6.6-parking-escalier': ['eb-parking', [10, 1], [8, 1]], '10.5-phare-degres': ['sh-phare', [0, 3], [0, 4]]};
/** Les accès gagnés au lot AL (perchoir → accès), à garder. */
const KEPT = {'1N.4-roue': 'escalade', '1N.6-grue-ouest': 'escalade', '1S.1-antenne': 'escalade', '1S.2-ecran': 'escalade', '3.2-forage': 'escalade', 'em-conduite': 'saut',
  '4.1-hale': 'escalade', '4.5-campanile': 'escalade', 'ca-refuge': 'escalade', '5.3-cheminee-grande': 'escalade', '5.4-cheminee-vieille': 'escalade', '12.3-colonnes': 'escalade',
  'NV.1-statue': 'escalade', 'BR.1-balise': 'escalade'};
/** Les perchoirs que le lot laissait sans accès (leur zone n’était pas une zone de la bible) : le lot AS leur a donné une zone et une volée. */
const STILL_CLOSED = [];
/** Résumé de l’audit attendu après le lot (mesuré le 20 décembre 2026). */
const EXPECTED = {perchoirs: {total: 112, proceduraux: 51, mesures: 61, tenables: 61}, acces: {'à pied': 11, saut: 6, escalade: 44}, // lot AS : 41 → 44, 3 → 0
  traversees: {total: 49, surUneZone: 22, relie: {'à pied': 12, escalade: 11, saut: 1, nage: 3}}, extraction: {total: 38, acces: {'à pied': 37, saut: 1}, sansSol: []}};
/** Les coques du monde. */
const HULLS = ['3.3-caboteur', '13.1-chalutier', 'BR.1-epave'];

/** La bible telle que le lot AL l’a laissée, reconstruite depuis les données d’aujourd’hui. */
function bibleBefore() {
  const bible = structuredClone(BIBLE);
  delete bible.rules.stair.looks; delete bible.rules.stair.byShape; delete bible.rules.hull.bowCurve;
  for (const zone of Object.values(bible.zones)) {
    zone.places = zone.places.filter(place => !(place.id in OVER));
    for (const place of zone.places) delete place.stairLook;
  }
  return bible;
}
let AUDIT, WORLDS;
const audit = () => AUDIT ??= islesPerchAuditV1(islesPerchAuditDataV1());
const worlds = () => WORLDS ??= {before: worldOf(bibleBefore()), after: worldOf(BIBLE)};
/** Les tuiles d’un lieu posé seul, par centre de tuile du monde (à un nombre impair de mètres du centre quand `at` est pair, pair sinon). */
function tilesOf(place, rules = BIBLE.rules) {
  const out = new Map(), first = Math.abs(place.at[0]) % TILE === 0 ? 1 : 0;
  const axis = half => { const list = []; for (let c = first; c <= half; c += TILE) { list.push(c); if (c) list.push(-c); } return list.sort((a, b) => a - b); };
  for (const u of axis(place.size[0] / 2)) for (const v of axis(place.size[1] / 2)) out.set(u + ',' + v, F.islesBiblePlaceTileV1(place, u, v, SOURCE.seed, rules, TILE));
  return out;
}
const isLanding = (place, key, rules = BIBLE.rules) => F.islesBibleStairTopV1(place, ...key.split(',').map(Number), rules, TILE) !== null;

test('habillage : chaque volée prend le genre et l’accessoire de son habillage, choisi par lieu ou par forme ; sa géométrie ne change pas', () => {
  const plain = {...BIBLE.rules, stair: {riseMeters: STAIR.riseMeters, kind: STAIR.kind}};
  assert.deepEqual(F.ISLES_BIBLE_STAIR_DEFAULT_V1, plain.stair, 'les valeurs par défaut du code sont celles des données, sans habillage');
  // Les habillages : un genre que le chasseur gravit ; `byShape` ne nomme que des habillages écrits.
  for (const [name, look] of Object.entries(STAIR.looks)) assert.ok(MOVE.climbable.includes(look.kind) && look.label, name);
  for (const [shape, name] of Object.entries(STAIR.byShape)) assert.ok(STAIR.looks[name] && BIBLE.shapes[shape], shape);
  // La passerelle garde le gradin en prisme : `rail` se dessine en rampe et `roof` en immeuble (essayés, captures relues) ; son garde-corps la distingue.
  assert.equal(STAIR.looks.passerelle.kind, 'wall');
  assert.equal(STAIR.looks.passerelle.prop, 'fence', 'un garde-corps sur chaque palier de passerelle');
  assert.notEqual(STAIR.looks.pierre.kind, STAIR.looks.passerelle.kind);
  // Chaque volée du monde a l’habillage attendu, et aucune autre volée n’existe.
  const flights = places().filter(item => item.place.stair !== undefined);
  assert.deepEqual(flights.map(item => item.place.id).sort(), Object.keys(LOOK_OF).sort());
  for (const {place} of flights) {
    const look = STAIR.looks[LOOK_OF[place.id]];
    assert.deepEqual(F.islesBibleStairLookV1(place, BIBLE.rules), look, place.id);
    assert.deepEqual(F.islesBibleStairLookV1(place, plain), {kind: STAIR.kind}, place.id + ' : sans habillage écrit, le palier nu');
    // Même volée, tuile pour tuile : seuls le genre et l’accessoire des paliers changent.
    const dressed = tilesOf(place), bare = tilesOf(place, plain);
    let landings = 0;
    for (const [key, tile] of dressed) {
      const old = bare.get(key);
      if (!isLanding(place, key)) { assert.deepEqual(tile, old, place.id + ' ' + key); continue; }
      landings++;
      assert.deepEqual([tile.height, tile.base, old.kind, old.prop], [old.height, old.base, STAIR.kind, undefined], place.id + ' ' + key);
      assert.deepEqual([tile.kind, tile.ground, tile.prop], [look.kind, look.kind, look.prop], place.id + ' ' + key);
      if (look.prop) assert.ok(tile.facing === 0 || tile.facing === Math.PI / 2, place.id + ' : garde-corps le long d’un côté de la volée');
    }
    assert.ok(landings >= 1, place.id);
  }
  // Un nom inconnu, ou une forme sans habillage : le palier nu.
  const mast = {id: 'p', name: 'p', shape: 'mast', at: [0, 0], size: [14, 14], h: 24, stair: 0};
  assert.deepEqual(F.islesBibleStairLookV1({...mast, stairLook: 'inconnu'}, BIBLE.rules), {kind: STAIR.kind});
  assert.deepEqual(F.islesBibleStairLookV1({...mast, shape: 'ruin'}, BIBLE.rules), {kind: STAIR.kind});
  assert.deepEqual(F.islesBibleStairLookV1({...mast, stairLook: 'pierre'}, BIBLE.rules), STAIR.looks.pierre, 'le lieu l’emporte sur la forme');
});

test('volée par-dessus un lieu nommé : un lieu `existing` muni de `stair` ne pose que ses paliers, et le générateur les pose', () => {
  const base = {id: 'p', name: 'p', shape: 'marker', at: [1, 1], size: [14, 14], h: 33, existing: true};
  for (const [key, tile] of tilesOf(base)) assert.equal(tile, null, 'sans `stair` : aucune tuile, ' + key);
  for (const [key, tile] of tilesOf({...base, existing: undefined, stair: 270})) assert.equal(tile, null, 'un repère qui n’est pas `existing` ne pose rien, ' + key);
  const flight = {...base, stair: 270, stairLook: 'pierre'}, laid = [...tilesOf(flight)].filter(([, tile]) => tile);
  assert.deepEqual(laid.map(([, tile]) => tile.height).sort((a, b) => b - a), [27, 21, 15, 9, 3]);
  for (const [key, tile] of laid) { const [u, v] = key.split(',').map(Number); assert.ok(Math.max(Math.abs(u), Math.abs(v)) === 6 && tile.kind === STAIR.looks.pierre.kind, key); }
  assert.equal(F.islesBiblePlaceIsOverV1(flight), true);
  assert.equal(F.islesBiblePlaceIsOverV1(base), false);
  // Sans un tel lieu, le générateur ne reçoit pas le crochet `over` : le monde d’avant est rendu comme avant.
  assert.equal(F.islesBibleGeneratorV1(bibleBefore(), SOURCE.seed, TILE).over, undefined);
  assert.equal(typeof F.islesBibleGeneratorV1(BIBLE, SOURCE.seed, TILE).over, 'function');
  // Dans le monde généré : le premier palier est posé contre la structure, un `rise` sous son sommet, du genre de son habillage.
  const world = worlds().after;
  for (const [id, [, [du, dv], [gu, gv]]] of Object.entries(OVER)) {
    const {zone, place} = placeOf(id), site = world.sites.find(item => item.id === zone), ax = Math.floor(site.x / TILE), az = Math.floor(site.z / TILE);
    const landing = world.tileAt(ax + du, az + dv), ground = world.tileAt(ax + gu, az + gv);
    assert.deepEqual([landing.kind, landing.height - ground.height], [STAIR.looks[LOOK_OF[id]].kind, place.h - STAIR.riseMeters], id);
    assert.equal(place.existing, true, id);
  }
  assert.deepEqual(F.islesBibleWorldValidateV1(SOURCE, BIBLE), []);
});

test('audit figé : les 14 accès du lot AL sont gardés ; deux perchoirs de plus s’atteignent (lot AS : les trois derniers aussi)', async () => {
  const {resume, perchoirs} = await audit();
  assert.deepEqual({total: resume.perchoirs.total, proceduraux: resume.perchoirs.proceduraux, mesures: resume.perchoirs.mesures, tenables: resume.perchoirs.tenables}, EXPECTED.perchoirs);
  assert.deepEqual(resume.perchoirs.acces, EXPECTED.acces);
  for (const [id, acces] of Object.entries(KEPT)) {
    const item = perchoirs.find(perch => perch.id === id);
    assert.ok(item.tenable && item.acces === acces && item.atteint >= item.besoin && item.cause === null, `${id} : ${item.acces}, ${item.atteint} m atteints pour ${item.besoin} m`);
  }
  for (const [perch] of Object.values(OVER)) {
    const item = perchoirs.find(entry => entry.id === perch);
    // Le sommet lui-même est atteint (pas seulement un palier assez haut pour tenir le perchoir).
    assert.ok(item.tenable && item.acces === 'escalade' && item.atteint === item.mesure, `${perch} : ${item.acces}, ${item.atteint} m atteints sur ${item.mesure} m`);
  }
  const closed = perchoirs.filter(item => item.acces === 'aucun');
  assert.deepEqual(closed.map(item => item.id).sort(), STILL_CLOSED);
  // Ce qui reste fermé : sa zone n’est pas une zone de la bible, qui ne peut donc rien y poser.
  for (const item of closed) { assert.equal(item.zone in BIBLE.zones, false, item.id); assert.match(item.cause, /^face de [\d.]+ m \((pillar|building)\) sans palier/, item.id); }
  assert.deepEqual(resume.traversees, EXPECTED.traversees);
  assert.deepEqual(resume.extraction, EXPECTED.extraction);
});

test('îlots : leurs perchoirs sont des points de la grille en jeu, lus sur place', async () => {
  const data = islesPerchAuditDataV1(), inputs = {source: data.source, bible: data.bible, travel: data.travel, living: data.living, nature: data.nature,
    verticalite: data.verticalite, traversee: data.traversee, missions: data.missions, underground: data.underground};
  const fifteen = F.islesLevelDesignIslandsV1(SOURCE).map(island => island.id), islets = [...new Set(Object.values(BIBLE.zones).filter(zone => zone.role === 'islet').map(zone => zone.island))];
  assert.ok(islets.length >= 1);
  assert.deepEqual(PLAY.ilots.roles, ['islet']);
  assert.deepEqual(F.islesLevelDesignPlayLandsV1(PLAY, inputs), [...fifteen, ...islets]);
  const without = {...PLAY, ilots: undefined};
  assert.deepEqual(F.islesLevelDesignPlayLandsV1(without, inputs), fifteen, 'sans `ilots` : les quinze îles, comme avant');
  const world = worlds().after, sites = world.sites.map(site => ({id: site.id, x: site.x, z: site.z})), worldOfGrid = {sites, places: BIBLE.zones, travel: data.travel};
  const points = F.islesLevelDesignPlayPointsV1(PLAY, data.grid, inputs, worldOfGrid), before = F.islesLevelDesignPlayPointsV1(without, data.grid, inputs, worldOfGrid);
  // Les points des quinze îles ne changent pas ; ceux des îlots s’ajoutent à la suite.
  assert.deepEqual(points.slice(0, before.length), before);
  const added = points.slice(before.length);
  assert.ok(added.length > 0 && added.every(point => islets.includes(point.island)) && before.every(point => fifteen.includes(point.island)));
  const perches = added.filter(point => point.rubrique === 'perchoirs');
  for (const id of ['NV.1-statue', 'BR.1-balise']) assert.ok(perches.some(point => point.id === id && point.joue && point.precis), id);
  // Lu sur place : le chasseur au sommet de la statue du Navigateur tient le perchoir, et l’embuscade s’y arme.
  const {zone, place} = placeOf('NV.1-statue'), site = sites.find(item => item.id === zone), x = site.x + place.at[0] - TILE / 2, z = site.z + place.at[1] - TILE / 2;
  const heightAt = (tx, tz) => world.tileAt(tx, tz).height, top = world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
  assert.equal(top.kind, 'pillar');
  const input = {x, y: top.height, z, grounded: true, swimming: false, sousTerre: false, nuit: false, perche: true, heightAt, sabotages: []};
  const here = F.islesLevelDesignPlayHereV1(PLAY, data.grid, points, input);
  assert.equal(here.perchoir?.id, 'NV.1-statue');
  assert.equal(F.islesLevelDesignPlayHereV1(without, data.grid, before, input).perchoir, null, 'avant le lot : rien n’est lu sur l’îlot');
  assert.equal(F.stepIslesLevelDesignPlayV1(PLAY, F.createIslesLevelDesignPlayV1(), here, 10).embuscade.perchoir, 'NV.1-statue');
  // L’audit ne marque plus aucun perchoir « hors des points en jeu ».
  const {perchoirs} = await audit();
  assert.deepEqual(perchoirs.filter(item => !item.enJeu).map(item => item.id), []);
});

test('proue des coques : sans `bowCurve` la coque du lot AH ; avec elle, une étrave arrondie, la poupe inchangée', () => {
  assert.ok(HULL.bowCurve > 1);
  assert.equal(F.ISLES_BIBLE_HULL_BOW_CURVE_DEFAULT_V1, 1);
  const straight = {...BIBLE.rules, hull: {...HULL, bowCurve: undefined}}, linear = {...BIBLE.rules, hull: {...HULL, bowCurve: 1}};
  for (const id of HULLS) {
    const {place} = placeOf(id), length = place.size[0], curved = tilesOf(place), old = tilesOf(place, straight);
    assert.deepEqual([...tilesOf(place, linear)], [...old], id + ' : courbe 1 = le biseau droit');
    // Largeur de la coque (tuiles non nulles) par rang le long de u.
    const widths = tiles => { const rows = new Map(); for (const [key, tile] of tiles) { const u = Number(key.split(',')[0]); rows.set(u, (rows.get(u) ?? 0) + (tile ? 1 : 0)); } return [...rows].sort((a, b) => a[0] - b[0]); };
    const after = widths(curved), before = widths(old), bowFrom = length * (1 - HULL.bowShare) - length / 2;
    for (const [key, tile] of curved) if (Number(key.split(',')[0]) <= bowFrom) assert.deepEqual(tile, old.get(key), id + ' : poupe et flancs inchangés, ' + key);
    for (let i = 0; i < after.length; i++) assert.ok(after[i][1] >= before[i][1], id + ' : jamais plus étroite que le biseau droit');
    if (place.wreck) continue;
    const bow = after.filter(([u]) => u > bowFrom).map(([, width]) => width);
    for (let i = 1; i < bow.length; i++) assert.ok(bow[i] <= bow[i - 1], id + ' : la coque ne se rélargit pas vers l’étrave');
    assert.ok(after.reduce((sum, row) => sum + row[1], 0) > before.reduce((sum, row) => sum + row[1], 0), id + ' : une étrave plus pleine');
    assert.ok(bow.at(-1) <= 1 + (place.size[1] / TILE) % 2, id + ' : elle se ferme sur l’étrave');
  }
});

test('effet borné : hors des volées habillées, des deux volées neuves et des coques, aucune tuile du monde généré ne change', () => {
  const {before, after} = worlds(), changed = {};
  /** Lieux dont les tuiles peuvent changer : volée dont l’habillage n’est pas le palier nu, volée neuve, coque. */
  const moved = place => (place.stair !== undefined && (place.id in OVER || STAIR.looks[LOOK_OF[place.id]].kind !== STAIR.kind || !!STAIR.looks[LOOK_OF[place.id]].prop)) || place.shape === 'hull';
  const touched = new Set(places().filter(item => moved(item.place)).map(item => item.zone));
  const inPlace = (zoneId, dx, dz) => BIBLE.zones[zoneId].places.filter(moved).some(place => {
    const a = (place.angle ?? 0) * Math.PI / 180, x = dx - place.at[0], z = dz - place.at[1];
    return Math.abs(x * Math.cos(a) + z * Math.sin(a)) <= place.size[0] / 2 + TILE && Math.abs(-x * Math.sin(a) + z * Math.cos(a)) <= place.size[1] / 2 + TILE;
  });
  for (const [zoneId, zone] of Object.entries(BIBLE.zones)) {
    const site = after.sites.find(item => item.id === zoneId);
    if (!site) continue;
    // Zones touchées : chaque tuile jusqu’à 60 m au-delà de leur portée ; les autres : une tuile sur seize (échantillon).
    const ax = Math.floor(site.x / TILE), az = Math.floor(site.z / TILE), reach = F.islesBibleZoneSeaReachV1(zone, TILE) + 30, pace = touched.has(zoneId) ? 1 : 4;
    for (let dz = -reach; dz <= reach; dz += pace) for (let dx = -reach; dx <= reach; dx += pace) {
      const a = before.tileAt(ax + dx, az + dz), b = after.tileAt(ax + dx, az + dz);
      if (a.kind === b.kind && a.height === b.height && a.prop === b.prop) continue;
      changed[zoneId] = (changed[zoneId] ?? 0) + 1;
      assert.ok(touched.has(zoneId), `${zoneId} : tuile changée hors des zones touchées`);
      assert.ok(inPlace(zoneId, (dx + 0.5) * TILE, (dz + 0.5) * TILE), `${zoneId} : tuile changée hors d’un lieu touché, à ${dx * TILE} m, ${dz * TILE} m de l’ancre`);
    }
  }
  assert.deepEqual(Object.keys(changed).sort(), [...touched].sort(), 'chaque zone touchée change, et elles seules');
  for (const site of after.sites) { const old = before.sites.find(item => item.id === site.id); assert.deepEqual([site.x, site.z], [old.x, old.z], site.id); }
});
