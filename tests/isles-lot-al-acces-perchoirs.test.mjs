// Lot AL · accès aux perchoirs (docs/campagne/ISLES_LOT_AL_ACCES_PERCHOIRS_20261220.md), suite du lot AJ.
// 1. Le guet de la zone 10.4 est bâti et tenable (61 / 61). 2. Option `stair` : une volée de paliers gravissable ; l’audit dit pourquoi
//    un perchoir ne s’atteint pas. 3. `rm-canyon` reliée à pied par Dustwater. 4. Les deux sorties posées sur un toit sont au sol.
//    5. Rien d’autre ne change dans le monde généré.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {islesPerchAuditV1, islesPerchAuditDataV1} from '../scripts/audit-isles-perchoirs-v1.mjs';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {islesLevelDesignValidateV1} from "./app/game/isles/islesLevelDesignV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), GRID = json('islesLevelDesignV1'), LIVING = json('islesLivingWorldV1'), TUNING = json('islesTuningV1');
const TILE = SOURCE.tileMeters, STAIR = BIBLE.rules.stair, MOVE = TUNING.movement;
const placeOf = id => { for (const [zone, sheet] of Object.entries(BIBLE.zones)) { const place = sheet.places.find(item => item.id === id); if (place) return {zone, place}; } throw new Error(id); };
const anchorOf = id => F.islesBibleAnchorV1(SOURCE, BIBLE, id);
const worldOf = bible => F.createArchipelagoWorldV1(SOURCE, 400, LIVING, undefined, F.islesBibleGeneratorV1(bible, SOURCE.seed, TILE));

/** Les lieux qui reçoivent une volée de paliers, et le perchoir de la grille que chacun porte. */
const STAIRS = {'1N.4-roue': '1N.4-roue', '1N.6-grue-ouest': '1N.6-grue-ouest', '1S.1-antenne': '1S.1-antenne', '1S.2-ecran': '1S.2-ecran', '3.2-forage': '3.2-forage',
  '3.2-conduite': 'em-conduite', '4.1-hale': '4.1-hale', '4.5-campanile': '4.5-campanile', '4.6-refuge': 'ca-refuge', '5.3-cheminee-grande': '5.3-cheminee-grande',
  '5.4-cheminee-vieille': '5.4-cheminee-vieille', '12.3-colonnes': '12.3-colonnes', 'NV.1-statue': 'NV.1-statue', 'BR.1-balise': 'BR.1-balise',
  // Lot AN : deux volées posées par-dessus un lieu nommé du générateur (lieu `existing` muni de `stair`).
  '3.2-tours-passerelle': 'em-tours', '7.4-phare-degres': 'hl-phare',
  // Lot AS : trois zones de la bible créées pour les trois derniers (2.2, 6.6, 10.5), même voie.
  '2.2-tour-escalier': 'hp-tour', '6.6-parking-escalier': 'eb-parking', '10.5-phare-degres': 'sh-phare'};
/** Les perchoirs que le lot laisse sans accès : bâtis par un lieu nommé du générateur, pas par un lieu de la bible (limite écrite au document). */
const STILL_CLOSED = []; // lot AN : `em-tours` et `hl-phare` ont reçu leur volée ; lot AS : `hp-tour`, `eb-parking`, `sh-phare` aussi
/** Les sorties déplacées du toit d’un bâtiment au sol : nouveau repère → bâtiment d’avant. */
const EXITS = {'4.3-parvis': '4.3-arena', '5.3-cour': '5.3-camions'};
/** Résumé de l’audit attendu après le lot (mesuré le 20 décembre 2026). */
const EXPECTED = {perchoirs: {total: 112, proceduraux: 51, mesures: 61, tenables: 61}, acces: {'à pied': 11, saut: 6, escalade: 44}, // lot AN : 39 → 41, 5 → 3 ; lot AS : 41 → 44, 3 → 0
  traversees: {total: 49, surUneZone: 22, relie: {'à pied': 12, escalade: 11, saut: 1, nage: 3}}, extraction: {total: 38, acces: {'à pied': 37, saut: 1}, sansSol: []}};

/** La bible telle que le lot AJ l’a laissée, reconstruite depuis les données d’aujourd’hui. */
function bibleBefore() {
  const bible = structuredClone(BIBLE);
  delete bible.rules.stair;
  for (const zone of Object.values(bible.zones)) {
    zone.places = zone.places.filter(place => !(place.id in EXITS));
    for (const place of zone.places) {
      delete place.stair; delete place.rise;
      if (place.id === '10.4-guet') place.sea = true;
      if (Object.values(EXITS).includes(place.id)) place.point = 'transport';
    }
  }
  return bible;
}
let AUDIT, WORLDS;
const audit = () => AUDIT ??= islesPerchAuditV1(islesPerchAuditDataV1());
const worlds = () => WORLDS ??= {before: worldOf(bibleBefore()), after: worldOf(BIBLE)};
const tileOf = (place, u, v, rules = BIBLE.rules) => F.islesBiblePlaceTileV1(place, u, v, SOURCE.seed, rules, TILE);
/** Les tuiles d’un lieu posé seul, par centre de tuile : Map « u,v » → tuile. Les centres sont ceux du monde généré quand le centre
 * du lieu tombe sur un coin de tuile (`at` pair, ancre sur la grille) : à un nombre impair de mètres du centre. */
function tilesOf(place) {
  const out = new Map(), odd = half => { const list = []; for (let c = 1; c <= half; c += TILE) list.push(-c, c); return list.sort((a, b) => a - b); };
  for (const u of odd(place.size[0] / 2)) for (const v of odd(place.size[1] / 2)) out.set(u + ',' + v, tileOf(place, u, v));
  return out;
}
/** Les paliers d’un lieu, du plus haut au plus bas : [u, v, hauteur]. */
const landingsOf = place => [...tilesOf(place)].filter(([key]) => F.islesBibleStairTopV1(place, ...key.split(',').map(Number), BIBLE.rules, TILE) !== null)
  .map(([key, tile]) => [...key.split(',').map(Number), tile.height]).sort((a, b) => b[2] - a[2]);
const beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === TILE;

test('option `stair` : sans elle le lieu est inchangé ; avec elle, une volée de paliers gravissables descend du sommet au pied', () => {
  assert.deepEqual(F.ISLES_BIBLE_STAIR_DEFAULT_V1, {riseMeters: STAIR.riseMeters, kind: STAIR.kind}, 'les valeurs par défaut du code sont celles des données');
  assert.ok(STAIR.riseMeters <= MOVE.climbMaxHeight && MOVE.climbable.includes(STAIR.kind), 'un palier se gravit d’un seul tenant, sur un genre gravissable');
  const shapes = [{shape: 'mast', size: [24, 24], h: 50, ground: 'sand'}, {shape: 'wheel', size: [44, 44], h: 40, ground: 'road'}, {shape: 'stack', size: [30, 30], h: 120},
    {shape: 'block', size: [44, 44], h: 310}, {shape: 'block', size: [26, 20], h: 30}, {shape: 'block', size: [30, 4], h: 14}, {shape: 'rows', size: [54, 6], h: 30, cell: [6, 6], lane: 6, ground: 'road'}];
  for (const side of [0, 90, 180, 270]) for (const base of shapes) {
    const tag = `${base.shape} ${base.size.join('×')} côté ${side}`, plain = {id: 'p', name: 'p', at: [0, 0], ...base}, place = {...plain, stair: side};
    // Sans l’option : aucune volée, et le lieu est celui d’avant.
    assert.equal(landingsOf(plain).length, 0, tag);
    const landings = landingsOf(place), tiles = tilesOf(place), before = tilesOf(plain);
    assert.ok(landings.length >= 1, tag + ' : au moins un palier');
    // Hors de la volée, rien ne change.
    const keys = new Set(landings.map(([u, v]) => u + ',' + v));
    for (const [key, tile] of tiles) if (!keys.has(key)) assert.deepEqual(tile, before.get(key), tag + ' ' + key);
    // Lot AN : le genre d’un palier est celui de l’habillage de la volée (`rules.stair.looks`).
    for (const [u, v] of landings) assert.equal(tiles.get(u + ',' + v).kind, F.islesBibleStairLookV1(place, BIBLE.rules).kind, tag);
    // Le plus haut palier touche une tuile du sommet, à un palier sous lui.
    const heights = [...new Set(landings.map(item => item[2]))];
    assert.equal(heights[0], base.h - STAIR.riseMeters, tag + ' : premier palier');
    const tops = [...tiles].filter(([, tile]) => tile && tile.height === base.h).map(([key]) => key.split(',').map(Number));
    assert.ok(landings.filter(item => item[2] === heights[0]).some(item => tops.some(top => beside(item, top))), tag + ' : le premier palier touche le sommet');
    // Chaque palier est à un `rise` du suivant, et le touche.
    for (let i = 0; i + 1 < heights.length; i++) {
      assert.equal(heights[i] - heights[i + 1], STAIR.riseMeters, tag + ' : écart entre deux paliers');
      const upper = landings.filter(item => item[2] === heights[i]), lower = landings.filter(item => item[2] === heights[i + 1]);
      assert.ok(upper.some(a => lower.some(b => beside(a, b))), tag + ` : paliers de ${heights[i]} m et ${heights[i + 1]} m côte à côte`);
    }
    // Le plus bas palier se gravit depuis le pied (le socle d’une cheminée, le sol sinon).
    const foot = base.shape === 'stack' ? Math.min(base.h, 12) : 0;
    assert.ok(heights.at(-1) > foot && heights.at(-1) - foot <= MOVE.climbMaxHeight, tag + ' : dernier palier à ' + heights.at(-1) + ' m');
  }
  // `rise` du lieu : la conduite de vapeur (tablier `road` à 4 m) reçoit une marche que l’on saute.
  const pipe = placeOf('3.2-conduite').place, jump = MOVE.jumpSpeed ** 2 / (2 * MOVE.gravity) + MOVE.stepHeight;
  assert.ok(pipe.rise <= jump && pipe.h - pipe.rise <= jump, 'deux sauts : du sol à la marche, de la marche au tablier');
  assert.deepEqual(landingsOf(pipe).map(item => item[2]), [pipe.h - pipe.rise]);
  // Un lieu sans hauteur n’a pas de volée.
  assert.equal(landingsOf({id: 'p', name: 'p', shape: 'pad', at: [0, 0], size: [20, 20], stair: 0}).length, 0);
});

test('audit figé : 61 perchoirs tenables sur 61 ; le guet de la zone 10.4 est bâti', async () => {
  const {resume, perchoirs} = await audit();
  assert.deepEqual({total: resume.perchoirs.total, proceduraux: resume.perchoirs.proceduraux, mesures: resume.perchoirs.mesures, tenables: resume.perchoirs.tenables}, EXPECTED.perchoirs);
  assert.deepEqual(resume.perchoirs.nonTenables, []);
  const guet = perchoirs.find(item => item.id === '10.4-guet');
  assert.deepEqual([guet.tenable, guet.mesure, guet.par, guet.acces], [true, placeOf('10.4-guet').place.h, 'pillar', 'escalade']);
  // La cause mesurée : tous les lieux de la zone étaient marqués `sea`, la zone ne tenait donc aucune terre (portée 0) ; le guet est à terre.
  const zone = BIBLE.zones['10.4'], generator = F.islesBibleGeneratorV1(BIBLE, SOURCE.seed, TILE), before = F.islesBibleGeneratorV1(bibleBefore(), SOURCE.seed, TILE);
  assert.equal(before.reach['10.4'], 0, 'avant : portée de terre nulle');
  assert.ok(generator.reach['10.4'] >= generator.seaReach['10.4'], 'après : la portée de terre couvre les quatre lieux');
  assert.equal(placeOf('10.4-guet').place.sea, undefined);
  // Les quatre lieux de la zone sont bâtis dans le monde généré : tablier, cabane, caisses, mât.
  const world = worlds().after, anchor = anchorOf('10.4'), at = place => world.tileAt(Math.floor((anchor.x + place.at[0]) / TILE), Math.floor((anchor.z + place.at[1]) / TILE));
  const kinds = Object.fromEntries(zone.places.map(place => [place.id, at(place).kind]));
  assert.deepEqual([kinds['10.4-ponton'], kinds['10.4-cabane'], kinds['10.4-guet']], ['road', 'building', 'pillar']);
  let crates = 0; const boats = zone.places.find(place => place.id === '10.4-bateaux');
  for (let u = -boats.size[0] / 2; u < boats.size[0] / 2; u += TILE) for (let v = -boats.size[1] / 2; v < boats.size[1] / 2; v += TILE)
    if (world.tileAt(Math.floor((anchor.x + boats.at[0] + u) / TILE), Math.floor((anchor.z + boats.at[1] + v) / TILE)).kind === 'crate') crates++;
  assert.ok(crates > 0, 'les bateaux rapides sont posés');
  assert.deepEqual(F.islesBibleWorldValidateV1(SOURCE, BIBLE), []);
});

test('audit figé : chaque perchoir muni d’une volée s’atteint ; ceux qui restent fermés disent pourquoi', async () => {
  const {resume, perchoirs} = await audit();
  assert.deepEqual(resume.perchoirs.acces, EXPECTED.acces);
  for (const [placeId, perchId] of Object.entries(STAIRS)) {
    assert.notEqual(placeOf(placeId).place.stair, undefined, placeId);
    const item = perchoirs.find(perch => perch.id === perchId);
    assert.ok(item.tenable && item.acces !== 'aucun' && item.atteint >= item.besoin, `${perchId} : ${item.acces}, ${item.atteint} m atteints pour ${item.besoin} m`);
    assert.equal(item.cause, null, perchId);
  }
  // Aucune volée ailleurs : l’option n’est écrite que là où l’audit avait mesuré un perchoir sans accès.
  assert.deepEqual(Object.values(BIBLE.zones).flatMap(zone => zone.places).filter(place => place.stair !== undefined).map(place => place.id).sort(), Object.keys(STAIRS).sort());
  // Ce qui reste fermé : la liste exacte, chacun avec le ressaut qui ferme et sa cause en clair.
  const closed = perchoirs.filter(item => item.acces === 'aucun');
  assert.deepEqual(closed.map(item => item.id).sort(), [...STILL_CLOSED].sort());
  for (const item of closed) {
    assert.ok(item.obstacle && item.obstacle.ressaut > item.obstacle.portee && item.obstacle.grimpable, item.id + ' : une face plus haute que la prise');
    assert.match(item.cause, /^face de [\d.]+ m \((pillar|building)\) sans palier/, item.id);
  }
  // Un perchoir que l’on atteint ne porte pas de cause.
  for (const item of perchoirs.filter(perch => !perch.procedural && perch.acces !== 'aucun')) assert.equal(item.cause, null, item.id);
});

test('audit figé : `rm-canyon` reliée à pied par Dustwater, où arrive `rm-ligne` ; sorties toutes au sol', async () => {
  const {resume, traversees, extraction} = await audit();
  assert.deepEqual(resume.traversees, EXPECTED.traversees);
  const written = GRID.iles.redmesa.traversees, canyon = written.find(item => item.id === 'rm-canyon'), line = written.find(item => item.id === 'rm-ligne');
  assert.deepEqual([canyon.zones[0], canyon.zones.at(-1)], ['1S.1', '1S.6'], 'mêmes extrémités qu’avant');
  assert.ok(canyon.zones.some(zone => line.zones.includes(zone)), 'une zone commune avec la ligne électrique');
  const measured = traversees.find(item => item.id === 'rm-canyon');
  assert.deepEqual([measured.relie, measured.blocage], ['à pied', null]);
  assert.equal(traversees.filter(item => item.relie === 'aucun').length, 0);
  // Sorties : plus aucune sans sol ; les deux repères sont au sol, à pied, et les bâtiments ne portent plus l’embarquement.
  assert.deepEqual(resume.extraction, EXPECTED.extraction);
  for (const [marker, building] of Object.entries(EXITS)) {
    const exit = extraction.find(item => item.id === marker), {place} = placeOf(marker), old = placeOf(building).place;
    assert.deepEqual([exit.acces, exit.centre], ['à pied', 'road'], marker);
    assert.deepEqual([place.shape, place.point, old.point], ['marker', 'transport', undefined], marker);
    assert.equal(extraction.some(item => item.id === building), false, building);
    // Le repère est juste devant le bâtiment : à moins de 25 m de sa façade.
    const gap = Math.max(Math.abs(place.at[0] - old.at[0]) - old.size[0] / 2, Math.abs(place.at[1] - old.at[1]) - old.size[1] / 2);
    assert.ok(gap > 0 && gap <= 25, `${marker} à ${gap} m de la façade`);
  }
  const data = islesPerchAuditDataV1();
  assert.deepEqual(F.islesLevelDesignValidateV1(data.grid, {source: data.source, bible: data.bible, travel: data.travel, living: data.living, nature: data.nature,
    verticalite: data.verticalite, traversee: data.traversee, missions: data.missions, underground: data.underground}), []);
});

test('effet borné : hors des volées et de la zone 10.4, aucune tuile du monde généré ne change', () => {
  const {before, after} = worlds(), touched = new Set([...Object.keys(STAIRS).map(id => placeOf(id).zone), '10.4']), changed = {};
  /** Une tuile changée doit tomber dans l’emprise (à 2 m près) d’un lieu touché de sa zone. */
  const inPlace = (zoneId, dx, dz) => BIBLE.zones[zoneId].places.filter(place => place.stair !== undefined || zoneId === '10.4').some(place => {
    const a = (place.angle ?? 0) * Math.PI / 180, x = dx - place.at[0], z = dz - place.at[1];
    return Math.abs(x * Math.cos(a) + z * Math.sin(a)) <= place.size[0] / 2 + TILE && Math.abs(-x * Math.sin(a) + z * Math.cos(a)) <= place.size[1] / 2 + TILE;
  });
  for (const [zoneId, zone] of Object.entries(BIBLE.zones)) {
    const anchor = anchorOf(zoneId);
    if (!anchor) continue;
    // Zones touchées : chaque tuile jusqu’à 60 m au-delà de leur portée ; les autres : une tuile sur seize (échantillon).
    const ax = Math.floor(anchor.x / TILE), az = Math.floor(anchor.z / TILE), reach = F.islesBibleZoneSeaReachV1(zone, TILE) + 30, pace = touched.has(zoneId) ? 1 : 4;
    for (let dz = -reach; dz <= reach; dz += pace) for (let dx = -reach; dx <= reach; dx += pace) {
      const a = before.tileAt(ax + dx, az + dz), b = after.tileAt(ax + dx, az + dz);
      if (a.kind === b.kind && a.height === b.height) continue;
      changed[zoneId] = (changed[zoneId] ?? 0) + 1;
      assert.ok(touched.has(zoneId), `${zoneId} : tuile changée hors des zones touchées`);
      assert.ok(inPlace(zoneId, (dx + 0.5) * TILE, (dz + 0.5) * TILE), `${zoneId} : tuile changée hors d’un lieu touché, à ${dx * TILE} m, ${dz * TILE} m de l’ancre`);
    }
  }
  assert.deepEqual(Object.keys(changed).sort(), [...touched].sort(), 'chaque zone touchée change, et elles seules');
  // Les ancres ne bougent pas.
  for (const site of after.sites) { const old = before.sites.find(item => item.id === site.id); assert.deepEqual([site.x, site.z], [old.x, old.z], site.id); }
});
