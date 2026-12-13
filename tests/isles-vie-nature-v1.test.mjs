// Nature of the archipelago wired into the game (ISLES-VIE-B, point 4): the sea bed and the dive, the vegetation belts
// by altitude, the field systems of the farm zones.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {tileAtV1} from "./app/game/isles/islesMapV1";
export {createIslesActorV1, stepIslesActorV1} from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesVieSeaV1";
export {islesTerrainStrataV1} from "./app/game/isles/islesTerrainFloraV1";`, resolveDir: process.cwd(), loader: 'ts', sourcefile: 'entry.ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', loader: {'.json': 'json'}});
const V = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => readFile('app/game/data/' + name, 'utf8').then(JSON.parse);
const [archipelago, living, nature, tuning] = await Promise.all(['islesArchipelagoV1.json', 'islesLivingWorldV1.json', 'islesTerrainNatureV1.json', 'islesTuningV1.json'].map(json));
const world = V.createArchipelagoWorldV1(archipelago, 900, {...living, floraBelts: nature.flora, farmland: nature.farmland});
const plain = V.createArchipelagoWorldV1(archipelago, 900, living);
const tile = world.map.tileMeters, sample = (x, z) => world.tileAt(x, z);
const siteTile = id => { const site = world.sites.find(item => item.id === id); return V.tileAtV1(world.map, site.x, site.z); };

/** First open water met walking from a site in a direction, then `out` tiles further. */
function seaFrom(id, [dx, dz], out) {
  let [x, z] = siteTile(id);
  for (let k = 0; k < 3000 && sample(x, z).kind !== 'water'; k++) { x += dx; z += dz; }
  return [x + dx * out, z + dz * out];
}

test('sea bed: the depth grows away from the shore, the floor is one of the data, the scene draws it below the sea', () => {
  const [x, z] = seaFrom('4.13', [-1, 0], 0);
  const depths = [3, 20, 60].map(k => V.islesVieSeaCellV1(nature.seabed, sample, x - k, z, tile, archipelago.scale));
  assert.ok(depths[0].depth < depths[1].depth && depths[1].depth < depths[2].depth, depths.map(c => c.depth).join(' < '));
  for (const cell of depths) assert.ok(nature.seabed.floors[cell.floor], cell.floor);
  assert.ok(V.islesVieShoreMetersV1(sample, x - 20, z, tile) >= 20 * tile * 0.7);
  for (const floor of Object.keys(nature.seabed.floors)) assert.ok(V.ISLES_VIE_FLOOR_TILE_V1[floor], 'couleur du fond ' + floor);
  const reading = V.islesVieDiveReadingV1(nature.seabed, depths[2], 6, 12);
  assert.ok(reading.light < 1 && reading.light > 0 && reading.visibilityMeters > 0 && reading.pressureBar > 1.5, JSON.stringify(reading));
});

test('dive: Space held while swimming goes down to the bed, released the hunter comes back up', () => {
  // Out to sea until the bed lies more than 4 m down.
  let [x, z] = seaFrom('4.13', [-1, 0], 10), bed = V.islesVieSeaCellV1(nature.seabed, sample, x, z, tile, archipelago.scale);
  for (let k = 0; k < 200 && (bed.depth < 4 || sample(x, z).kind !== 'water'); k++) { x -= 2; bed = V.islesVieSeaCellV1(nature.seabed, sample, x, z, tile, archipelago.scale); }
  const map = world.map;
  let actor = V.createIslesActorV1(map, (x + 0.5) * tile, (z + 0.5) * tile, tuning.cloak);
  const still = {moveX: 0, moveZ: 0, run: false, jump: false, cloak: false};
  for (let i = 0; i < 60; i++) actor = V.stepIslesActorV1(actor, still, map, tuning.movement, tuning.cloak, 1 / 30).actor;
  assert.ok(actor.swimming, 'le chasseur nage');
  const floor = -bed.depth + V.ISLES_VIE_DIVE_CLEARANCE_V1, surface = actor.y;
  for (let i = 0; i < 600; i++) actor = V.stepIslesActorV1(actor, {...still, dive: true, diveFloor: floor}, map, tuning.movement, tuning.cloak, 1 / 30).actor;
  assert.ok(actor.swimming && Math.abs(actor.y - floor) < 0.2, 'au fond : ' + actor.y + ' pour ' + floor);
  assert.ok(actor.y < surface - 2, 'plus bas que la nage en surface');
  for (let i = 0; i < 600; i++) actor = V.stepIslesActorV1(actor, still, map, tuning.movement, tuning.cloak, 1 / 30).actor;
  assert.ok(Math.abs(actor.y - surface) < 0.1 && actor.diveDepth === 0, 'remonté : ' + actor.y);
});

test('flora by belts: on Hollowpine the broadleaves of the hill belt give way to pines higher up, nothing grows above the tree line', () => {
  const lines = living.relief.islands.hollowpine, belts = V.islesTerrainStrataV1(nature.flora, 'forêt de pins', lines);
  assert.deepEqual(belts.map(b => b.id), ['littoral', 'collineen', 'montagnard', 'subalpin', 'alpin', 'nival']);
  const count = {low: {tree: 0, pine: 0}, high: {tree: 0, pine: 0}, above: 0};
  const [cx, cz] = siteTile('2.1');
  for (let z = cz - 900; z <= cz + 900; z += 3) for (let x = cx - 900; x <= cx + 900; x += 3) {
    const t = world.tileAt(x, z), place = world.placeAt(x * tile, z * tile);
    if (place?.islandId !== 'hollowpine' || (t.kind !== 'tree' && t.kind !== 'pine')) continue;
    if (t.base < belts[1].to - 40) count.low[t.kind]++;
    else if (t.base > belts[2].to + 40 && t.base < lines.treeLine) count.high[t.kind]++;
    if (t.base > lines.treeLine + 30) count.above++;
  }
  assert.ok(count.low.tree > count.low.pine * 3, 'feuillus en bas : ' + JSON.stringify(count));
  assert.ok(count.high.pine > count.high.tree * 3, 'pins en haut : ' + JSON.stringify(count));
  assert.equal(count.above, 0, 'aucun arbre au-dessus de la limite');
});

test('farmland: the fields of Harvest Flats (2.7) are crops in rows, lanes and fences, and the farm zones differ from the plain world', () => {
  const [cx, cz] = siteTile('2.7'), kinds = {};
  let differ = 0;
  for (let z = cz - 280; z <= cz + 280; z += 2) for (let x = cx - 280; x <= cx + 280; x += 2) {
    const t = world.tileAt(x, z);
    kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
    if (t.kind !== plain.tileAt(x, z).kind) differ++;
  }
  assert.ok(kinds.crop > 2000, 'cultures : ' + JSON.stringify(kinds));
  assert.ok(kinds.wall > 50, 'clôtures des sections : ' + JSON.stringify(kinds));
  assert.ok(kinds.mud > 500, 'chemins et sillons : ' + JSON.stringify(kinds));
  assert.ok(differ > 5000, differ + ' tuiles changées par le parcellaire');
});
