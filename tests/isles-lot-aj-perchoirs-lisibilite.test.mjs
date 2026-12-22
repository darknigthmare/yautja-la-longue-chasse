// Lot AJ · ce qui est écrit doit se voir et se tenir (docs/campagne/ISLES_LOT_AJ_LISIBILITE_PERCHOIRS_20261220.md).
// 1. Audit mesuré des perchoirs, traversées et sorties de la grille sur le monde généré (scripts/audit-isles-perchoirs-v1.mjs),
//    figé ici. 2. Buttes dessinées (plateau, gradins, bouche, rampe, genre de tuile). 3. Épave des Brisants, pavois des coques.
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
const SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), LIVING = json('islesLivingWorldV1'), LOOK = json('islesTerrainLookV1'), TUNING = json('islesTuningV1');
const TILE = SOURCE.tileMeters, MOUND = BIBLE.rules.mound, WRECK = BIBLE.rules.hull.wreck;
const placeOf = id => { for (const [zone, sheet] of Object.entries(BIBLE.zones)) { const place = sheet.places.find(item => item.id === id); if (place) return {zone, place}; } throw new Error(id); };
const anchorOf = id => F.islesBibleAnchorV1(SOURCE, BIBLE, id);
const worldOf = bible => F.createArchipelagoWorldV1(SOURCE, 400, LIVING, undefined, F.islesBibleGeneratorV1(bible, SOURCE.seed, TILE));
const at = (world, x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
/** Tiles of a footprint in the generated world: [u, v, tile], local metres from its centre. */
function tilesOf(world, id) {
  const {zone, place} = placeOf(id), anchor = anchorOf(zone), a = (place.angle ?? 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), out = [];
  for (let u = -place.size[0] / 2 + TILE / 2; u < place.size[0] / 2; u += TILE) for (let v = -place.size[1] / 2 + TILE / 2; v < place.size[1] / 2; v += TILE)
    out.push([u, v, at(world, anchor.x + place.at[0] + u * cos - v * sin, anchor.z + place.at[1] + u * sin + v * cos)]);
  return out;
}
/** The buttes the lot draws, the perches it corrects by a marker laid on what the named place builds, and the masts it moves. */
const BUTTES = ['PE.1-aiguille', 'CE.1-bouche', 'GR.1-rocher', 'BR.1-rocher-nord', 'BR.1-rocher-sud'];
const MOVED = {'5.3-cheminee-grande': [40, 150], '11.1-campanile': [100, -4]}, MARKERS = ['3.2-tours', '13.2-dome', '10.3-mats'];
const FIXED = ['em-tours', '5.3-cheminee-grande', '11.1-campanile', 'sm-cypres', 'fi-dome', 'tg-baobab', 'sh-mats'];
/** The Bible world as lot AH left it, rebuilt from the data of today. */
function bibleBefore() {
  const bible = structuredClone(BIBLE);
  bible.rules.hull.side = 'building'; delete bible.rules.hull.wreck; delete bible.rules.mound;
  for (const zone of Object.values(bible.zones)) {
    zone.places = zone.places.filter(place => !MARKERS.includes(place.id));
    for (const place of zone.places) {
      if (BUTTES.includes(place.id)) for (const key of ['stone', 'crown', 'plateau', 'tiers', 'crater', 'ramp']) delete place[key];
      if (MOVED[place.id]) place.at = MOVED[place.id];
      if (place.id === 'BR.1-epave') Object.assign(place, {shape: 'block', size: [14, 5], angle: 30, wreck: undefined, ground: undefined});
    }
  }
  return bible;
}
let WORLDS, AUDIT;
const worlds = () => WORLDS ??= {before: worldOf(bibleBefore()), after: worldOf(BIBLE)};
const audit = () => AUDIT ??= islesPerchAuditV1(islesPerchAuditDataV1());
const mound = (place, u, v, rules = BIBLE.rules) => F.islesBiblePlaceTileV1(place, u, v, SOURCE.seed, rules, TILE);
const BUTTE = {id: 'butte', name: 'butte', shape: 'mound', at: [0, 0], size: [40, 40], h: 8, ground: 'rock'};

test('audit figé : 61 perchoirs mesurés sur le monde généré, 61 tenables selon la règle en jeu du lot AE (60 avant le lot AL)', async () => {
  const {resume, perchoirs} = await audit();
  assert.deepEqual({total: resume.perchoirs.total, proceduraux: resume.perchoirs.proceduraux, mesures: resume.perchoirs.mesures, tenables: resume.perchoirs.tenables},
    {total: 112, proceduraux: 51, mesures: 61, tenables: 61});
  // Le guet du ponton des trafiquants n’était pas bâti (limite du lot AJ) ; le lot AL l’a corrigé (tests/isles-lot-al-acces-perchoirs.test.mjs).
  assert.deepEqual(resume.perchoirs.nonTenables, []);
  for (const id of FIXED) {
    const item = perchoirs.find(perch => perch.id === id);
    assert.ok(item?.tenable && item.mesure >= item.besoin, `${id} : ${item?.mesure} m mesurés pour ${item?.besoin} m`);
  }
  // Le besoin est celui de la règle en jeu : la moitié de la hauteur écrite, jamais moins que le seuil de la grille.
  const play = json('islesLevelDesignPlayV1'), grid = json('islesLevelDesignV1');
  for (const item of perchoirs) assert.equal(item.besoin, Math.max(grid.perchoir.minMetres, (item.ecrit ?? 0) * play.perchoir.partHauteur), item.id);
  // Aucun perchoir dans un lieu d’enfants, de culte ou de patrimoine : la grille reste valide après les corrections.
  const data = islesPerchAuditDataV1();
  assert.deepEqual(F.islesLevelDesignValidateV1(data.grid, {source: data.source, bible: data.bible, travel: data.travel, living: data.living, nature: data.nature,
    verticalite: data.verticalite, traversee: data.traversee, missions: data.missions, underground: data.underground}), []);
  assert.deepEqual(F.islesBibleWorldValidateV1(SOURCE, BIBLE), []);
});

test('audit figé : accès aux perchoirs tenables, traversées reliées, sorties atteignables', async () => {
  const {resume, perchoirs} = await audit();
  // Accès avec les règles du déplacement (marche, saut, escalade, prises naturelles) ; le grappin n’est pas compté.
  assert.deepEqual(resume.perchoirs.acces, EXPECTED.acces);
  // Les fûts de plus de `climbMaxHeight` sans palier : hors d’atteinte à l’escalade seule.
  for (const item of perchoirs.filter(perch => perch.acces === 'aucun' && perch.par === 'pillar')) assert.ok(item.mesure > TUNING.movement.climbMaxHeight, item.id);
  // Les trois buttes-perchoirs dessinées par le lot se gravissent.
  for (const id of ['PE.1-aiguille', 'CE.1-bouche', 'GR.1-rocher']) assert.notEqual(perchoirs.find(perch => perch.id === id).acces, 'aucun', id);
  assert.deepEqual(resume.traversees, EXPECTED.traversees);
  assert.deepEqual(resume.extraction, EXPECTED.extraction);
});

test('forme `mound` : sans option, la butte reste le dôme d’avant ; les options dessinent plateau, gradins, bouche et rampe', () => {
  for (const [u, v] of [[0, 0], [5, 3], [11, -7], [19, 0], [15, 15]]) {
    const d = Math.hypot(u / 20, v / 20), tile = mound(BUTTE, u, v);
    assert.deepEqual([tile.kind, tile.height], d >= 1 ? ['rock', 0] : ['rock', Math.round(BUTTE.h * (1 - d * d) * 2) / 2]);
  }
  assert.deepEqual(F.ISLES_BIBLE_MOUND_DEFAULT_V1, MOUND);
  const mesa = {...BUTTE, plateau: 0.5, tiers: 1, stone: 'rail', crown: 'snow'};
  assert.deepEqual([mound(mesa, 0, 0).kind, mound(mesa, 0, 0).height], ['snow', BUTTE.h], 'sommet plat, du genre de la couronne');
  assert.deepEqual([mound(mesa, 9, 0).kind, mound(mesa, 9, 0).height], ['snow', BUTTE.h], 'le plateau tient jusqu’à sa part du rayon');
  assert.deepEqual([mound(mesa, 13, 0).kind, mound(mesa, 13, 0).height], ['rock', 0], 'un seul gradin : au-delà du plateau, le pied');
  const two = {...mesa, tiers: 2, crown: undefined};
  assert.deepEqual([mound(two, 13, 0).kind, mound(two, 13, 0).height], ['rail', BUTTE.h / 2], 'deux gradins : un palier à mi-hauteur, du genre écrit');
  assert.equal(mound(two, 17, 0).height, 0);
  const vent = {...two, crater: 0.3};
  assert.equal(mound(vent, 1, 1).height, Math.round(BUTTE.h * MOUND.craterFloorShare * 2) / 2, 'la bouche : fond à la part écrite de la hauteur');
  assert.equal(mound(vent, 8, 0).height, BUTTE.h, 'la lèvre');
  // La rampe : une pente régulière du pied au plateau dans sa direction, le flanc franc ailleurs.
  const ramp = {...mesa, crown: undefined, ramp: 90}, heights = [19, 17, 15, 13, 11, 9].map(v => mound(ramp, 0, v).height);
  assert.deepEqual(heights, [...heights].sort((a, b) => a - b), 'la rampe monte sans redescendre');
  assert.ok(heights[0] > 0 && heights[heights.length - 1] === BUTTE.h && heights.every((h, i) => !i || h - heights[i - 1] <= BUTTE.h / 4 + 0.5), heights.join(' '));
  assert.equal(mound(ramp, 0, -13).height, 0, 'à l’opposé de la rampe, la falaise');
  assert.equal(mound({...ramp, ramp: 90}, 13, 0, {...BIBLE.rules, mound: {...MOUND, rampHalfDegrees: 100}}).height > 0, true, 'la largeur de la rampe vient des données');
});

test('les cinq buttes des îlots sont dessinées : sommet à la hauteur écrite, flanc franc ou gradins, genre de tuile distinct, et elles se gravissent', () => {
  const {after} = worlds(), M = TUNING.movement, prises = json('islesVerticaliteV1').prises;
  for (const id of BUTTES) {
    const {place} = placeOf(id), tiles = tilesOf(after, id), top = Math.max(...tiles.map(([, , tile]) => tile.height));
    assert.equal(top, place.h, id + ' : sommet');
    const summit = tiles.filter(([, , tile]) => tile.height === place.h);
    assert.ok(summit.length >= 6, `${id} : un plateau (${summit.length} tuiles)`);
    assert.ok(place.plateau > 0 && place.tiers >= 1 && place.ramp !== undefined, id + ' : plateau, gradins et rampe écrits');
    // Le plus grand ressaut entre deux tuiles voisines de la butte : un gradin franc, que le chasseur gravit (genre et hauteur).
    const byKey = new Map(tiles.map(([u, v, tile]) => [u + ':' + v, tile]));
    let step = 0;
    for (const [u, v, tile] of tiles) for (const [du, dv] of [[TILE, 0], [0, TILE]]) { const other = byKey.get((u + du) + ':' + (v + dv)); if (other) step = Math.max(step, Math.abs(other.height - tile.height)); }
    assert.ok(step >= place.h / place.tiers - 0.5, `${id} : ressaut de ${step} m`);
    const kind = place.stone ?? 'rock', reach = Math.max(M.climbMaxHeight, ...Object.values(prises).filter(prise => prise.kinds.includes(kind)).map(prise => prise.maxMetres));
    assert.ok(M.climbable.includes(kind) && step <= reach, `${id} : ${kind}, ${step} m`);
    if (place.crown) { assert.ok(M.climbable.includes(place.crown)); assert.ok(summit.every(([, , tile]) => tile.kind === place.crown), id + ' : couronne'); }
    if (place.stone) assert.ok(tiles.some(([, , tile]) => tile.kind === place.stone), id + ' : genre de la butte');
  }
  // Une falaise d’un seul tenant plus haute que `cliffMeters` : la scène la dessine en face franche, pas en pente.
  for (const id of ['PE.1-aiguille', 'GR.1-rocher']) assert.ok(placeOf(id).place.h > LOOK.cliffMeters && placeOf(id).place.tiers === 1, id);
  // La bouche éteinte a son fond.
  const vent = placeOf('CE.1-bouche').place, floor = tilesOf(after, 'CE.1-bouche').filter(([u, v]) => Math.hypot(u / (vent.size[0] / 2), v / (vent.size[1] / 2)) < vent.crater);
  assert.ok(floor.length >= 4 && floor.every(([, , tile]) => tile.height === Math.round(vent.h * MOUND.craterFloorShare * 2) / 2), 'fond de la bouche');
});

test('l’épave des Brisants : deux moitiés de coque décalées, l’avant au ras de l’eau, plus de bloc à fenêtres', () => {
  const {after} = worlds(), {place} = placeOf('BR.1-epave'), tiles = tilesOf(after, 'BR.1-epave');
  assert.deepEqual([place.shape, place.wreck, place.sea], ['hull', true, true]);
  assert.deepEqual(F.ISLES_BIBLE_WRECK_DEFAULT_V1, WRECK);
  const built = tiles.filter(([, , tile]) => tile.kind !== 'water'), L = place.size[0];
  assert.ok(built.length >= 12 && built.length < tiles.length, `${built.length}/${tiles.length} tuiles bâties`);
  assert.ok(built.every(([, , tile]) => tile.kind === WRECK.side || tile.kind === place.ground), 'ni bâtiment ni dalle');
  assert.equal(Math.max(...built.map(([, , tile]) => tile.height)), place.h, 'le reste de passerelle, à la hauteur écrite');
  // La cassure : une rangée d’eau en travers ; l’avant est plus bas que l’arrière et n’a plus de pont.
  const share = u => (u + L / 2) / L, gap = tiles.filter(([u]) => share(u) >= WRECK.breakFrom && share(u) < WRECK.breakTo);
  assert.ok(gap.length > 0 && gap.every(([, , tile]) => tile.kind === 'water'), 'cassure');
  const bow = built.filter(([u]) => share(u) >= WRECK.breakTo), stern = built.filter(([u]) => share(u) < WRECK.breakFrom);
  assert.ok(bow.length >= 3 && bow.every(([, , tile]) => tile.kind === WRECK.side && tile.height === WRECK.bowFreeboard), 'avant au ras de l’eau, sans pont');
  assert.ok(stern.some(([, , tile]) => tile.height === WRECK.sternFreeboard) && stern.some(([, , tile]) => tile.kind === place.ground && tile.height === WRECK.deckHeight), 'arrière');
  // Décalées : les deux moitiés ne sont pas dans le même axe.
  const mean = list => list.reduce((sum, [, v]) => sum + v, 0) / list.length;
  assert.ok(Math.abs(mean(bow) - mean(stern)) >= WRECK.shiftMeters / 2, 'moitiés décalées');
});

test('coques du caboteur et du chalutier : un pavois sans fenêtres, la passerelle seule reste un bâtiment', () => {
  const {after} = worlds(), H = BIBLE.rules.hull;
  assert.notEqual(H.side, 'building'); assert.notEqual(H.side, 'roof');
  for (const id of ['3.3-caboteur', '13.1-chalutier']) {
    const tiles = tilesOf(after, id).map(([, , tile]) => tile);
    assert.ok(tiles.some(tile => tile.kind === H.side && tile.height === H.freeboard), id + ' : pavois');
    assert.ok(tiles.filter(tile => tile.kind === 'building').every(tile => tile.height === H.cabinHeight), id + ' : seule la passerelle a des fenêtres');
  }
});

test('effet borné : seules les emprises des lieux touchés changent, les ancres ne bougent pas', t => {
  const {before, after} = worlds(), bible = bibleBefore();
  assert.deepEqual(after.sites.map(site => [site.id, site.x, site.z, after.siteAltitude(site.id)]), before.sites.map(site => [site.id, site.x, site.z, before.siteAltitude(site.id)]));
  const touched = [...BUTTES, 'BR.1-epave', ...Object.keys(MOVED), '3.3-caboteur', '13.1-chalutier'], zones = [...new Set(touched.map(id => placeOf(id).zone))];
  /** Whether a point is within 2 m of the footprint of a touched place, as it was or as it is. */
  const inside = (zone, x, z) => touched.some(id => [BIBLE, bible].some(world => {
    const place = world.zones[zone].places.find(item => item.id === id); if (!place) return false;
    const anchor = anchorOf(zone), a = (place.angle ?? 0) * Math.PI / 180, dx = x - anchor.x - place.at[0], dz = z - anchor.z - place.at[1];
    return Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) <= place.size[0] / 2 + TILE && Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)) <= place.size[1] / 2 + TILE;
  }));
  const counts = {};
  for (const zone of zones) {
    const anchor = anchorOf(zone), reach = F.islesBibleZoneSeaReachV1(BIBLE.zones[zone], TILE) * TILE + 60;
    let changed = 0;
    for (let x = anchor.x - reach; x <= anchor.x + reach; x += TILE) for (let z = anchor.z - reach; z <= anchor.z + reach; z += TILE) {
      const a = at(before, x, z), b = at(after, x, z);
      if (a.kind === b.kind && a.height === b.height) continue;
      changed++;
      assert.ok(inside(zone, x, z), `${zone} : tuile changée hors des lieux touchés, à ${Math.round(x - anchor.x)}, ${Math.round(z - anchor.z)} (${a.kind} ${a.height} → ${b.kind} ${b.height})`);
    }
    assert.ok(changed > 0, zone + ' : rien ne change');
    counts[zone] = changed;
  }
  assert.deepEqual(counts, EXPECTED.tuiles);
  t.diagnostic('tuiles changées par zone : ' + JSON.stringify(counts));
});

/** Résultat figé de l’audit et de l’effet mesuré (20 décembre 2026). */
const EXPECTED = {
  acces: {'escalade': 44, 'saut': 6, 'à pied': 11}, // lot AN : 5 → 3, 39 → 41 (volées de `em-tours` et `hl-phare`) ; lot AS : 3 → 0, 41 → 44 (zones 2.2, 6.6, 10.5)
  traversees: {'total': 49, 'surUneZone': 22, 'relie': {'à pied': 12, 'escalade': 11, 'saut': 1, 'nage': 3}},
  extraction: {'total': 38, 'acces': {'à pied': 37, 'saut': 1}, 'sansSol': []},
  tuiles: {'PE.1': 64, 'CE.1': 196, 'GR.1': 347, 'BR.1': 704, '5.3': 133, '11.1': 40, '3.3': 45, '13.1': 27} /* lot AN : 3.3 passe de 43 à 45 (proue en ogive, `rules.hull.bowCurve`) */,
};
