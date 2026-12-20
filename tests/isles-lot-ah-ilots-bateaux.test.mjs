// Lot AH · les lieux des cinq îlots sont dessinés, les bateaux à quai se lisent comme des bateaux
// (docs/campagne/ISLES_LOT_AH_ILOTS_BATEAUX_20261219.md). Suite du lot AG, qui laissait les îlots sans ancre dans les données
// de l’archipel (aucune tuile posée) et les coques des ports en dalles de la couleur du sable.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesLevelDesignV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), LIVING = json('islesLivingWorldV1'), RULES = json('islesLevelDesignV1');
const TILE = SOURCE.tileMeters, HULL = BIBLE.rules.hull;
/** The zones of the Bible world written for an islet. */
const ISLET_ZONES = Object.entries(BIBLE.zones).filter(([, zone]) => zone.role === 'islet');
/** The archipelago data as lot AG left it: no zone on those islets. */
const sourceBefore = () => { const source = structuredClone(SOURCE); for (const islet of source.islets) if (ISLET_ZONES.some(([, zone]) => zone.island === islet.id)) delete islet.zones; return source; };
const worldOf = source => F.createArchipelagoWorldV1(source, 400, LIVING, undefined, F.islesBibleGeneratorV1(BIBLE, source.seed, TILE));
const drawn = place => !place.existing && place.shape !== 'marker';
const anchorOf = id => F.islesBibleAnchorV1(SOURCE, BIBLE, id);
/** Centres of the tiles of a footprint, in world metres. */
function tilesOf(place, anchor) {
  const a = (place.angle ?? 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), out = [];
  for (let u = -place.size[0] / 2 + TILE / 2; u < place.size[0] / 2; u += TILE) for (let v = -place.size[1] / 2 + TILE / 2; v < place.size[1] / 2; v += TILE)
    out.push([anchor.x + place.at[0] + u * cos - v * sin, anchor.z + place.at[1] + u * sin + v * cos]);
  return out;
}
const at = (world, x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
/** The two worlds, built once: before the lot (islets without anchor) and after. */
let WORLDS;
const worlds = () => WORLDS ??= {before: worldOf(sourceBefore()), after: worldOf(SOURCE)};
/** A boat written for the tests of the shape alone: 40 m long, 10 m wide, a mast of 12 m. */
const BOAT = {id: 'boat', name: 'boat', shape: 'hull', at: [0, 0], size: [40, 10], h: 12, ground: 'rail'};
const hullTile = (u, v, rules = BIBLE.rules, place = BOAT) => F.islesBiblePlaceTileV1(place, u, v, SOURCE.seed, rules, TILE);

test('chacun des cinq îlots a maintenant une zone dans les données de l’archipel : l’ancre de son plan, sans lieu nommé', () => {
  assert.equal(ISLET_ZONES.length, 5);
  for (const [id, zone] of ISLET_ZONES) {
    const islet = SOURCE.islets.find(item => item.id === zone.island);
    assert.ok(islet, id + ' : îlot ' + zone.island);
    assert.deepEqual(islet.zones, [{id, name: zone.name, at: zone.at, stamp: 'none'}], id + ' : une zone, au même endroit que le plan');
    assert.deepEqual(islet.zones[0].at, islet.center, id + ' : au centre de l’îlot');
    assert.equal(anchorOf(id).island, islet.id);
  }
  assert.deepEqual(F.islesBibleWorldValidateV1(SOURCE, BIBLE), []);
  // Le générateur ne nivelle que ces zones, sur la distance écrite dans les données.
  const generator = F.islesBibleGeneratorV1(BIBLE, SOURCE.seed, TILE);
  assert.deepEqual([...generator.level.zones].sort(), ISLET_ZONES.map(([id]) => id).sort());
  assert.equal(generator.level.blendTiles, Math.ceil(BIBLE.rules.isletBlendMeters / TILE));
  assert.equal(F.islesBibleGeneratorV1({...BIBLE, rules: {...BIBLE.rules, isletBlendMeters: 0}}, SOURCE.seed, TILE).level, undefined);
});

test('dans le monde généré : aucun lieu d’îlot n’était posé avant le lot, tous les lieux dessinés le sont après', () => {
  const {before, after} = worlds();
  for (const [id, zone] of ISLET_ZONES) {
    const anchor = anchorOf(id);
    for (const place of zone.places.filter(drawn)) {
      const tiles = tilesOf(place, anchor);
      const changed = tiles.filter(([x, z]) => { const a = at(before, x, z), b = at(after, x, z); return a.kind !== b.kind || a.height !== b.height; }).length;
      assert.ok(changed > 0, place.id + ' : rien ne change sur son emprise');
      const kinds = new Set(tiles.map(([x, z]) => at(after, x, z).kind)), top = Math.max(...tiles.map(([x, z]) => at(after, x, z).height));
      if (place.shape === 'block' || place.shape === 'rows') assert.ok(kinds.has('building'), place.id + ' : bâti');
      if (place.shape === 'mast') assert.ok(kinds.has('pillar'), place.id + ' : son pilier');
      if (place.shape === 'grove') assert.ok(kinds.has(place.tree), place.id + ' : ses arbres');
      if (place.shape === 'scatter') assert.ok(kinds.has('crate'), place.id + ' : ses objets');
      if (place.shape === 'deck') assert.ok(kinds.has(place.ground ?? 'road'), place.id + ' : son tablier');
      if (place.h !== undefined && place.shape !== 'mound' && place.shape !== 'scatter') assert.equal(top, place.h, place.id + ' : sa hauteur');
      // Une butte est échantillonnée par tuile : son sommet tient à un demi-mètre près de la hauteur écrite.
      if (place.shape === 'mound') assert.ok(top <= place.h && top >= place.h - 0.5, `${place.id} : ${top} m pour ${place.h} m`);
    }
  }
});

test('les perchoirs des îlots sont tenables à leur hauteur écrite : le sommet est à `h` mètres, le sol autour est au niveau du plan', () => {
  const {after} = worlds();
  let perches = 0;
  for (const [id, zone] of ISLET_ZONES) {
    const anchor = anchorOf(id), reach = F.islesBibleZoneReachV1(zone, TILE) * TILE;
    const written = F.islesLevelDesignIslandV1(RULES, {source: SOURCE, bible: BIBLE, travel: json('islesHunterTravelV1'), living: LIVING, nature: json('islesTerrainNatureV1'),
      verticalite: json('islesVerticaliteV1'), traversee: json('islesTraverseeV1'), missions: [json('islesMissionsV1'), json('islesMissionsIlesV1')],
      underground: ['islesUndergroundInteriorsV1', 'islesUndergroundCavesV1', 'islesUndergroundMetroV1'].map(json)}, zone.island).perchoirs;
    assert.ok(written.length >= 1, id + ' : un perchoir lu par la grille');
    for (const place of zone.places.filter(item => item.point === 'viewpoint' && item.h >= RULES.perchoir.minMetres)) {
      perches++;
      assert.ok(written.some(perch => perch.hauteurMetres === place.h), place.id + ' : sa hauteur est celle que la grille écrit');
      const tiles = tilesOf(place, anchor);
      assert.equal(Math.max(...tiles.map(([x, z]) => at(after, x, z).height)), place.h, place.id + ' : sommet à la hauteur écrite');
      // Le terrain n’est plus au-dessus du pied du lieu : pas de fosse, le perchoir domine de toute sa hauteur.
      const cx = anchor.x + place.at[0], cz = anchor.z + place.at[1], ring = Math.hypot(place.size[0], place.size[1]) / 2 + 2 * TILE;
      for (let k = 0; k < 16; k++) {
        const x = cx + Math.cos(k * Math.PI / 8) * ring, z = cz + Math.sin(k * Math.PI / 8) * ring, tile = at(after, x, z);
        if (Math.hypot(x - anchor.x, z - anchor.z) > reach || tile.kind === 'building' || tile.kind === 'pillar' || tile.kind === 'crate' || F.islesBiblePlaceAtV1(SOURCE, BIBLE, x, z)) continue;
        assert.equal(tile.height, 0, `${place.id} : sol à ${tile.height} m au pied`);
      }
    }
  }
  assert.ok(perches >= 5, perches + ' perchoirs vérifiés');
});

test('les lieux en mer des îlots sont posés sur l’eau, au bord du rivage, et bâtis', () => {
  const {before, after} = worlds();
  let sea = 0;
  for (const [id, zone] of ISLET_ZONES) for (const place of zone.places.filter(item => item.sea)) {
    sea++;
    const anchor = anchorOf(id), tiles = tilesOf(place, anchor);
    const wet = tiles.filter(([x, z]) => at(before, x, z).kind === 'water').length;
    assert.ok(wet >= tiles.length * 0.8, `${place.id} : ${wet}/${tiles.length} tuiles sur l’eau`);
    assert.notEqual(at(after, anchor.x + place.at[0], anchor.z + place.at[1]).kind, 'water', place.id + ' : bâti');
    // Le rivage est à portée : de la terre à moins de 40 m du lieu.
    let shore = false;
    for (let dx = -40; dx <= 40 && !shore; dx += TILE) for (let dz = -40; dz <= 40 && !shore; dz += TILE) shore = at(before, anchor.x + place.at[0] + dx, anchor.z + place.at[1] + dz).kind !== 'water';
    assert.ok(shore, place.id + ' : au bord du rivage');
    assert.ok(Math.hypot(place.at[0], place.at[1]) <= BIBLE.rules.maxOffsetMeters, place.id);
  }
  assert.equal(sea, 3);
});

test('effet mesuré : le rivage ne bouge pas, rien ne change au-delà du nivellement, aucune autre ancre ne bouge', () => {
  const {before, after} = worlds();
  const sites = new Map(before.sites.map(site => [site.id, site]));
  for (const site of after.sites) {
    const old = sites.get(site.id);
    if (!old) { assert.ok(ISLET_ZONES.some(([id]) => id === site.id), 'ancre nouvelle : ' + site.id); continue; }
    assert.deepEqual([site.x, site.z, after.siteAltitude(site.id)], [old.x, old.z, before.siteAltitude(old.id)], site.id);
  }
  assert.equal(after.sites.length, before.sites.length + ISLET_ZONES.length);
  for (const [id, zone] of ISLET_ZONES) {
    const anchor = anchorOf(id), reach = F.islesBibleZoneReachV1(zone, TILE) * TILE + BIBLE.rules.isletBlendMeters;
    const footprints = zone.places.filter(item => item.sea).map(place => F.islesBibleFootprintV1(place, anchor));
    assert.equal(after.siteAltitude(id), 0, id + ' : posé au niveau de la mer');
    let shoreMoved = 0, beyond = 0, levelled = 0;
    for (let dx = -1100; dx <= 1100; dx += 5 * TILE) for (let dz = -1100; dz <= 1100; dz += 5 * TILE) {
      const x = anchor.x + dx, z = anchor.z + dz, a = at(before, x, z), b = at(after, x, z);
      const onSeaPlace = footprints.some(corners => F.islesBibleFootprintGapV1(corners, [[x, z], [x, z], [x, z], [x, z]]) <= TILE);
      if ((a.kind === 'water') !== (b.kind === 'water') && !onSeaPlace) shoreMoved++;
      if (a.kind === b.kind && a.height === b.height) continue;
      if (Math.hypot(dx, dz) > reach + TILE && !onSeaPlace) beyond++; else levelled++;
    }
    assert.equal(shoreMoved, 0, id + ' : rivage');
    assert.equal(beyond, 0, id + ' : tuiles changées au-delà du nivellement');
    assert.ok(levelled > 0, id);
  }
});

test('la forme `hull` : une coque effilée, un pavois franc, un pont, une passerelle à l’arrière, un mât, une coupée', () => {
  assert.ok(BIBLE.shapes.hull?.label.length > 20, 'la forme est décrite dans les données');
  const [L, W] = BOAT.size, mid = -L / 2 + L * (HULL.cabinTo + (1 - HULL.bowShare)) / 2 - 6;
  // Hors de la coque : rien. L’étrave se resserre du côté +u jusqu’à la pointe.
  assert.equal(hullTile(0, W / 2 + 1), null);
  assert.equal(hullTile(L / 2 - 1, W / 2 - 1), null, 'à l’étrave, le bord de l’emprise est de l’eau');
  assert.ok(hullTile(L / 2 - 1, 0), 'la pointe');
  assert.ok(hullTile(-L / 2 + 1, W / 2 - 1), 'à la poupe, la coque tient toute sa largeur');
  // Le pavois : faces franches du genre écrit, à la hauteur du franc-bord ; le pont dedans, du sol écrit, plus bas.
  assert.deepEqual(hullTile(mid, -W / 2 + 1), {kind: HULL.side, height: HULL.freeboard, base: HULL.freeboard, ground: HULL.side});
  assert.deepEqual(hullTile(mid, 1), {kind: BOAT.ground, height: HULL.deck, base: HULL.deck, ground: BOAT.ground});
  assert.ok(HULL.deck < HULL.freeboard && HULL.freeboard < HULL.cabinHeight && HULL.cabinHeight < BOAT.h);
  assert.equal(hullTile(-L / 2 + 0.5, 0).kind, HULL.side, 'tableau arrière');
  // La passerelle, à l’arrière ; le mât, au milieu, à la hauteur du lieu ; sans hauteur, pas de mât.
  const cabin = hullTile(-L / 2 + L * (HULL.cabinFrom + HULL.cabinTo) / 2, 0);
  assert.deepEqual([cabin.kind, cabin.height], ['building', HULL.cabinHeight]);
  assert.ok(L * HULL.cabinTo < L / 2 - TILE, 'la passerelle est en arrière du mât');
  assert.deepEqual([hullTile(0.5, 0.5).kind, hullTile(0.5, 0.5).height], ['pillar', BOAT.h]);
  assert.equal(hullTile(0.5, 0.5, BIBLE.rules, {...BOAT, h: undefined}).kind, BOAT.ground);
  // La coupée : une tuile de pont dans le pavois, du côté +v seulement.
  assert.equal(hullTile(0.5, W / 2 - 0.5).kind, BOAT.ground);
  assert.equal(hullTile(0.5, -W / 2 + 0.5).kind, HULL.side);
  // Tout vient des données : d’autres réglages donnent une autre coque ; sans réglages, ceux par défaut, qui sont ceux du fichier.
  const other = {...BIBLE.rules, hull: {...HULL, side: 'wall', freeboard: 4, deck: 2, cabinHeight: 9}};
  assert.deepEqual([hullTile(mid, -W / 2 + 1, other).kind, hullTile(mid, -W / 2 + 1, other).height, hullTile(mid, 1, other).height, hullTile(-L / 2 + L * (HULL.cabinFrom + HULL.cabinTo) / 2, 0, other).height], ['wall', 4, 2, 9]);
  const bare = {...BIBLE.rules}; delete bare.hull;
  assert.deepEqual(F.ISLES_BIBLE_HULL_DEFAULT_V1, HULL);
  assert.deepEqual(hullTile(mid, -W / 2 + 1, bare), hullTile(mid, -W / 2 + 1));
});

test('le caboteur et le chalutier sont des coques, les pontons flottants ont leur propre teinte, les autres pontons gardent la leur', () => {
  const {after} = worlds(), SAND = new Set(['sand', 'road']);
  for (const [zoneId, placeId] of [['3.3', '3.3-caboteur'], ['13.1', '13.1-chalutier']]) {
    const place = BIBLE.zones[zoneId].places.find(item => item.id === placeId), tiles = tilesOf(place, anchorOf(zoneId)).map(([x, z]) => at(after, x, z));
    assert.equal(place.shape, 'hull', placeId);
    assert.ok(place.ground && !SAND.has(place.ground), placeId + ' : un pont qui n’a pas la teinte du sable');
    const built = tiles.filter(tile => tile.kind !== 'water');
    assert.ok(built.length >= tiles.length * 0.6 && built.length < tiles.length, `${placeId} : une coque effilée (${built.length}/${tiles.length} tuiles)`);
    for (const tile of built) assert.ok(!SAND.has(tile.kind), placeId + ' : ' + tile.kind);
    const heights = kind => new Set(built.filter(tile => tile.kind === kind).map(tile => tile.height));
    assert.deepEqual([...heights(place.ground)], [HULL.deck], placeId + ' : pont');
    assert.ok(heights('building').has(HULL.cabinHeight), placeId + ' : passerelle');
    assert.ok(heights(HULL.side).has(HULL.freeboard), placeId + ' : pavois');
    assert.deepEqual([...heights('pillar')], [place.h], placeId + ' : mât');
    assert.equal(Math.max(...built.map(tile => tile.height)), place.h);
    assert.equal(place.point, 'viewpoint');
  }
  for (const [zoneId, placeId] of [['3.3', '3.3-ponton'], ['13.1', '13.1-ponton']]) {
    const place = BIBLE.zones[zoneId].places.find(item => item.id === placeId), anchor = anchorOf(zoneId);
    assert.ok(place.shape === 'deck' && place.ground && !SAND.has(place.ground), placeId);
    const tile = at(after, anchor.x + place.at[0], anchor.z + place.at[1]);
    assert.deepEqual([tile.kind, tile.height], [place.ground, BIBLE.rules.deckHeight], placeId);
  }
  // Un ponton sans sol écrit reste une dalle : la forme `deck` ne change pour aucun autre lieu.
  const plain = {id: 'deck', name: 'deck', shape: 'deck', at: [0, 0], size: [20, 4]};
  assert.deepEqual(F.islesBiblePlaceTileV1(plain, 0, 0, 1, BIBLE.rules, TILE), {kind: 'road', height: BIBLE.rules.deckHeight, base: BIBLE.rules.deckHeight, ground: 'road'});
  const decks = [BIBLE, json('islesBibleWorldNihonV1')].flatMap(world => Object.values(world.zones).flatMap(zone => zone.places.filter(place => place.shape === 'deck')));
  assert.deepEqual(decks.filter(place => place.ground).map(place => place.id).sort(), ['13.1-ponton', '3.3-ponton', 'GR.1-cale', 'NV.1-debarcadere']);
  // Lot AJ : l’épave des Brisants est aussi une forme `hull`, marquée `wreck` ; les bateaux à quai restent ces deux-là.
  const hulls = Object.values(BIBLE.zones).flatMap(zone => zone.places.filter(place => place.shape === 'hull' && !place.wreck).map(place => place.id));
  assert.deepEqual(hulls.sort(), ['13.1-chalutier', '3.3-caboteur']);
});
