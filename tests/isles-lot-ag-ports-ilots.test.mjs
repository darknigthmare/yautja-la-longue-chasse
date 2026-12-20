// Lot AG · plans en mer des deux ports (3.3 Vieux Port, 13.1 Northwick) et contenu des cinq îlots
// (docs/campagne/ISLES_LOT_AG_PORTS_ILOTS_20261219.md). Suite du lot AC, qui avait laissé les ports sans plan : un lieu
// de terre aurait élargi la terre gardée autour de l’ancre et comblé le bassin. Tout vient des données.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesArchipelagoFeaturesV1";
export * from "./app/game/isles/islesBibleSuiteWorldV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignV1'), SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), LIVING = json('islesLivingWorldV1');
const VERTICALITE = json('islesVerticaliteV1'), LIGHTS = json('islesBibleWorldInfraV1').lights.kinds;
/** Words that would name a child in a place, its people or its play text. */
const CHILD_WORDS = /(^|[^a-zà-ÿ])(enfants?|écoles?|écoliers?|élèves?)([^a-zà-ÿ]|$)/i;
const INPUTS = {source: SOURCE, bible: BIBLE, travel: json('islesHunterTravelV1'), living: LIVING, nature: json('islesTerrainNatureV1'),
  verticalite: VERTICALITE, traversee: json('islesTraverseeV1'), missions: [json('islesMissionsV1'), json('islesMissionsIlesV1')],
  underground: ['islesUndergroundInteriorsV1', 'islesUndergroundCavesV1', 'islesUndergroundMetroV1'].map(json)};
const GRID = F.islesLevelDesignGridV1(RULES, INPUTS), TILE = SOURCE.tileMeters;

/** The two ports the lot AC left without a plan: every zone of an island that carries the harbour stamp. */
const PORT_STAMP = 'harbor';
const PORTS = SOURCE.islands.flatMap(island => island.zones.filter(zone => zone.stamp === PORT_STAMP).map(zone => ({island: island.id, zone})));
/** The islets without a named place: their only content is their plan of the Bible world. Since lot AH the archipelago data
 * gives each of them one zone of stamp `none` (the anchor of that plan), where it gave none. */
const ISLETS = SOURCE.islets.filter(islet => (islet.zones ?? []).every(zone => zone.stamp === 'none'));
/** What the lot adds to each islet (ids of places of islesBibleWorldV1.json). */
const ISLET_ADDITIONS = {navigator: ['NV.1-avis'], breakwater: ['BR.1-phoques', 'BR.1-epave'], 'gull-rock': ['GR.1-rocher', 'GR.1-casiers'],
  'cinder-rocks': ['CE.1-bouche'], 'little-ember': ['PE.1-aiguille', 'PE.1-sente']};
const zoneOfIslet = id => Object.entries(BIBLE.zones).find(([, zone]) => zone.island === id);
const drawn = place => !place.existing && place.shape !== 'marker';
/** The Bible world without the plans of the ports: the world as the lot found it. */
const withoutPorts = () => { const world = structuredClone(BIBLE); for (const port of PORTS) delete world.zones[port.zone.id]; return world; };
const worldOf = bible => F.createArchipelagoWorldV1(SOURCE, 400, LIVING, undefined, F.islesBibleGeneratorV1(bible, SOURCE.seed, TILE));
/** Centres of the tiles of a footprint, in world metres. */
function tilesOf(place, anchor) {
  const a = (place.angle ?? 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), out = [];
  for (let u = -place.size[0] / 2 + TILE / 2; u < place.size[0] / 2; u += TILE) for (let v = -place.size[1] / 2 + TILE / 2; v < place.size[1] / 2; v += TILE)
    out.push([anchor.x + place.at[0] + u * cos - v * sin, anchor.z + place.at[1] + u * sin + v * cos]);
  return out;
}

test('les ports sans plan du lot AC sont le Vieux Port et Northwick, et chacun a maintenant le sien', () => {
  assert.deepEqual(PORTS.map(port => port.zone.id).sort(), ['13.1', '3.3']);
  for (const {island, zone} of PORTS) {
    const plan = BIBLE.zones[zone.id];
    assert.ok(plan, zone.id + ' : un plan');
    assert.equal(plan.island, island);
    assert.equal(plan.role, 'plan');
    assert.ok(plan.summary.length > 30 && plan.props.length >= 2 && plan.note.length > 30, zone.id);
    assert.ok(plan.places.length >= RULES.minimum.sousLieux, `${zone.id} : ${plan.places.length} lieux`);
    for (const place of plan.places) assert.ok(place.name.length >= 3 && place.sub && place.play, place.id + ' : nom, sous-lieu et ce que le chasseur y fait');
  }
});

test('un plan de port ne tient qu’en mer : la terre gardée autour de l’ancre ne s’élargit pas, le bassin reste ouvert', () => {
  for (const {zone} of PORTS) {
    const plan = BIBLE.zones[zone.id];
    for (const place of plan.places) assert.equal(place.sea, true, place.id + ' : en mer');
    assert.equal(F.islesBibleZoneReachV1(plan, TILE), 0, zone.id + ' : aucune terre gardée par le plan');
    assert.ok(F.islesBibleZoneSeaReachV1(plan, TILE) > 0, zone.id + ' : cherché sur l’eau');
    for (const place of plan.places) assert.ok(Math.hypot(place.at[0], place.at[1]) <= BIBLE.rules.maxOffsetMeters, place.id);
  }
});

test('chaque port a un plan complet : les sept rubriques de la grille, au minimum de la grille, dans sa propre zone', () => {
  const M = RULES.minimum;
  for (const {island, zone} of PORTS) {
    const grid = GRID[island], here = heading => grid[heading].filter(entry => entry.zone === zone.id), tag = zone.id + ' ' + zone.name;
    assert.ok(BIBLE.zones[zone.id].places.length >= M.sousLieux, tag + ' : sous-lieux');
    const traversees = RULES.iles[island].traversees.filter(item => item.zones.includes(zone.id));
    assert.ok(traversees.length >= M.traversees, `${tag} : traversées ${traversees.length}`);
    const perchoirs = here('perchoirs');
    assert.ok(perchoirs.length >= M.perchoirs, `${tag} : perchoirs ${perchoirs.length}`);
    for (const perch of perchoirs) assert.ok(perch.hauteurMetres >= RULES.perchoir.minMetres && perch.detail, `${tag} ${perch.id} : haut et dit ce qu’il domine`);
    assert.ok(perchoirs.some(perch => perch.origine === 'monde') && perchoirs.some(perch => perch.origine === 'grille'), tag + ' : perchoirs en mer et perchoirs écrits');
    assert.ok(here('alarmes').length >= M.alarmes, tag + ' : alarme');
    assert.ok(here('objectifs').length >= M.objectifs, tag + ' : objectif');
    assert.ok(here('extraction').length >= M.extraction, tag + ' : extraction');
    assert.ok(RULES.iles[island].nuit.includes(zone.name.replace(/^Le /, '')), tag + ' : la variante de nuit de l’île nomme le port');
    assert.ok(here('nuit').length >= M.nuit, tag + ' : les gens de nuit ne sont pas ceux du jour');
  }
  assert.deepEqual(F.islesLevelDesignValidateV1(RULES, INPUTS), []);
});

test('ce que la grille écrit pour un port nomme le lieu nommé ou un lieu en mer du plan, jamais un lieu interdit', () => {
  const forbidden = new Set([...VERTICALITE.interdits.stamps, ...VERTICALITE.interdits.enfants]);
  const types = new Set([...Object.keys(RULES.traversee.types), ...Object.keys(INPUTS.traversee.couloirs)]);
  for (const {island, zone} of PORTS) {
    assert.ok(!forbidden.has(zone.stamp), zone.id + ' : pas un lieu d’enfants, de culte ou de patrimoine');
    const written = RULES.iles[island], ids = new Set(BIBLE.zones[zone.id].places.map(place => place.id));
    for (const item of [...written.perchoirs, ...written.alarmes].filter(entry => entry.zone === zone.id))
      if (item.place !== undefined) assert.ok(ids.has(item.place), `${item.id} : lieu ${item.place} du plan du port`);
    for (const item of written.traversees.filter(entry => entry.zones.includes(zone.id))) assert.ok(types.has(item.type), item.id);
    assert.ok(written.alarmes.some(item => item.zone === zone.id && ids.has(item.place)), zone.id + ' : une alarme située sur un lieu du plan');
    // Les hauteurs écrites sont celles que le lieu nommé construit : ses grues et ses entrepôts.
    const built = new Set();
    for (let u = -F.ISLES_FEATURE_RADIUS_V1[PORT_STAMP]; u <= F.ISLES_FEATURE_RADIUS_V1[PORT_STAMP]; u++) for (let v = -F.ISLES_FEATURE_RADIUS_V1[PORT_STAMP]; v <= 0; v++) {
      const tile = F.islesFeatureTileV1(PORT_STAMP, u, v, SOURCE.seed, true);
      if (tile && (tile.kind === 'pillar' || tile.kind === 'building')) built.add(tile.height);
    }
    for (const perch of written.perchoirs.filter(entry => entry.zone === zone.id && entry.place === undefined))
      assert.ok(built.has(perch.hauteurMetres), `${perch.id} : ${perch.hauteurMetres} m est une hauteur du lieu nommé (${[...built].join(', ')})`);
  }
});

test('dans le monde généré : les lieux des ports sont posés sur l’eau, bâtis, et le port tient au niveau de ses pontons', () => {
  const before = worldOf(withoutPorts()), after = worldOf(BIBLE);
  const at = (world, x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
  for (const {zone} of PORTS) {
    const anchor = F.islesBibleAnchorV1(SOURCE, BIBLE, zone.id);
    for (const place of BIBLE.zones[zone.id].places) {
      const tiles = tilesOf(place, anchor), centre = [anchor.x + place.at[0], anchor.z + place.at[1]];
      assert.equal(at(before, ...centre).kind, 'water', place.id + ' : sur l’eau avant le lot (ni appontement, ni bateau à quai, ni rocher)');
      assert.notEqual(at(after, ...centre).kind, 'water', place.id + ' : bâti');
      const wet = tiles.filter(([x, z]) => at(before, x, z).kind === 'water').length;
      assert.ok(wet >= tiles.length * 0.9, `${place.id} : ${wet}/${tiles.length} tuiles sur l’eau`);
      if (place.h !== undefined) assert.equal(Math.max(...tiles.map(([x, z]) => at(after, x, z).height)), place.h, place.id + ' : sa hauteur au-dessus de la mer');
    }
    // La rue du port et le bout d’un appontement se tiennent à la même hauteur, à un tablier près.
    // Dans le repère du lieu nommé (u le long du quai, v vers le large) : le premier appontement, à mi-rayon.
    const street = at(after, anchor.x, anchor.z), a = (zone.angle ?? 0) * Math.PI / 180, u = TILE, v = F.ISLES_FEATURE_RADIUS_V1[PORT_STAMP] * TILE / 2;
    const dock = at(after, anchor.x + u * Math.cos(a) - v * Math.sin(a), anchor.z + u * Math.sin(a) + v * Math.cos(a));
    assert.equal(dock.kind, 'road', zone.id + ' : un appontement au large de l’ancre');
    assert.ok(Math.abs(street.height - dock.height) <= BIBLE.rules.deckHeight, `${zone.id} : rue du port à ${street.height} m, appontement à ${dock.height} m`);
    // Aucune terre de plus : à l’ancre et autour, ce qui était de l’eau et n’est pas un lieu du plan reste de l’eau.
    const footprints = BIBLE.zones[zone.id].places.map(place => F.islesBibleFootprintV1(place, anchor));
    const reach = F.islesBibleZoneSeaReachV1(BIBLE.zones[zone.id], TILE) * TILE;
    let filled = 0;
    for (let dx = -reach; dx <= reach; dx += 4 * TILE) for (let dz = -reach; dz <= reach; dz += 4 * TILE) {
      const x = anchor.x + dx, z = anchor.z + dz;
      if (at(before, x, z).kind !== 'water' || at(after, x, z).kind === 'water') continue;
      if (!footprints.some(corners => F.islesBibleFootprintGapV1(corners, [[x, z], [x, z], [x, z], [x, z]]) <= TILE)) filled++;
    }
    assert.equal(filled, 0, zone.id + ' : bassin comblé');
  }
});

test('chaque îlot sans zone a une raison d’y aller : un point d’un genre connu, dit en une phrase, et un point haut', () => {
  assert.deepEqual(ISLETS.map(islet => islet.id).sort(), Object.keys(ISLET_ADDITIONS).sort());
  const kinds = new Set(Object.keys(F.ISLES_SUITE_POINT_RULES_V1));
  for (const islet of ISLETS) {
    const [zoneId, zone] = zoneOfIslet(islet.id), added = ISLET_ADDITIONS[islet.id].map(id => zone.places.find(place => place.id === id));
    for (const [index, place] of added.entries()) {
      assert.ok(place, `${islet.id} : ${ISLET_ADDITIONS[islet.id][index]}`);
      assert.ok(place.play && place.play.length >= 20, place.id + ' : la raison, en une phrase');
    }
    assert.ok(added.some(place => kinds.has(place.point)), islet.id + ' : un point de jeu ajouté');
    const points = zone.places.filter(place => kinds.has(place.point));
    assert.ok(new Set(points.map(place => place.point)).size >= 2, `${islet.id} : deux genres de point (${points.map(place => place.point).join(', ')})`);
    const grid = F.islesLevelDesignIslandV1(RULES, INPUTS, islet.id);
    assert.ok(grid.perchoirs.length >= 1, islet.id + ' : un point haut lu par la grille');
    for (const perch of grid.perchoirs) assert.ok(perch.hauteurMetres >= RULES.perchoir.minMetres && perch.zone === zoneId, perch.id);
  }
  // Les points sont ceux que le jeu joue déjà : chaque lieu ajouté avec un point devient un point de zone.
  const anchors = id => F.islesBibleAnchorV1(SOURCE, BIBLE, id);
  for (const islet of ISLETS) {
    const [zoneId, zone] = zoneOfIslet(islet.id), anchor = anchors(zoneId);
    for (const id of ISLET_ADDITIONS[islet.id]) {
      const place = zone.places.find(item => item.id === id);
      if (!place.point) continue;
      const point = {id, name: place.name, zone: zoneId, kind: place.point, x: anchor.x + place.at[0], z: anchor.z + place.at[1]};
      const step = F.islesSuiteZonePointsStepV1(F.createIslesSuitePointStateV1(), [point], {x: point.x, z: point.z}, 0, SOURCE.seed);
      assert.equal(step.effects.length, 1, id + ' : le point joue');
    }
  }
});

test('aucune collision : le monde reste valide, et chaque lieu ajouté garde sa distance de tous les autres lieux de son île', () => {
  assert.deepEqual(F.islesBibleWorldValidateV1(SOURCE, BIBLE), []);
  const added = [...PORTS.flatMap(port => BIBLE.zones[port.zone.id].places.map(place => place.id)), ...Object.values(ISLET_ADDITIONS).flat()];
  const all = Object.entries(BIBLE.zones).flatMap(([zoneId, zone]) => zone.places.map(place => ({zoneId, island: zone.island, place,
    corners: F.islesBibleFootprintV1(place, F.islesBibleAnchorV1(SOURCE, BIBLE, zoneId))})));
  assert.equal(new Set(all.map(item => item.place.id)).size, all.length, 'identifiants uniques');
  for (const id of added) {
    const mine = all.find(item => item.place.id === id);
    assert.ok(mine, id);
    if (!drawn(mine.place)) continue;
    for (const other of all) {
      if (other === mine || other.island !== mine.island || !drawn(other.place)) continue;
      const gap = F.islesBibleFootprintGapV1(mine.corners, other.corners);
      assert.ok(gap >= BIBLE.rules.gapMeters, `${id} et ${other.place.id} : ${Math.round(gap)} m`);
    }
  }
  // Le contrôle mord : un lieu du port posé sur un autre est signalé.
  const broken = structuredClone(BIBLE), zone = broken.zones[PORTS[0].zone.id];
  zone.places[1].at = zone.places[0].at;
  assert.ok(F.islesBibleWorldValidateV1(SOURCE, broken).some(text => text.includes('se chevauchent')));
});

test('personne à protéger n’est exposé : ni lieu d’enfants, ni type de gens nouveau, ni cible civile écrite', () => {
  const types = new Set(Object.keys(LIVING.people.types));
  const zones = [...PORTS.map(port => port.zone.id), ...ISLETS.map(islet => zoneOfIslet(islet.id)[0])];
  for (const id of zones) {
    const zone = BIBLE.zones[id];
    for (const type of Object.keys({...zone.people?.day, ...zone.people?.night})) assert.ok(types.has(type), `${id} : type ${type}`);
    for (const place of zone.places) {
      assert.doesNotMatch(`${place.name} ${place.who ?? ''} ${place.play ?? ''}`, CHILD_WORDS, place.id);
      assert.ok(!place.light || LIGHTS[place.light], `${place.id} : lumière ${place.light}`);
    }
  }
});
