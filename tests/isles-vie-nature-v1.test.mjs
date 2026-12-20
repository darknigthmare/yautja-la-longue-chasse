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

test('sea bed: past 192 m from the shore the bed keeps descending over the shelf when read far (a diver), in steps the scene can afford', () => {
  // Open sea west of 1N.4: along the line out, the far reading goes on growing where the fine one has stopped.
  const [x, z] = seaFrom('1N.4', [-1, 0], 0), far = [100, 160, 240, 320].map(k => [k, V.islesVieSeaCellV1(nature.seabed, sample, x - k, z, tile, archipelago.scale, V.ISLES_VIE_FAR_REACH_V1)]);
  const fine = V.islesVieSeaCellV1(nature.seabed, sample, x - 320, z, tile, archipelago.scale);
  const open = far.filter(([k]) => V.islesVieShoreMetersV1(sample, x - k, z, tile, V.ISLES_VIE_FAR_REACH_V1) >= k * tile * 0.9);
  assert.ok(open.length >= 3, 'mer ouverte sur la ligne : ' + open.map(([k]) => k).join(', '));
  for (let i = 1; i < open.length; i++) assert.ok(open[i][1].depth > open[i - 1][1].depth, open.map(([k, c]) => k * tile + ' m : ' + c.depth.toFixed(1)).join(' < '));
  assert.ok(far[3][1].depth > fine.depth + 5, 'lu loin : ' + far[3][1].depth.toFixed(1) + ' m, lu près : ' + fine.depth.toFixed(1) + ' m');
  // The scene looks far enough for its drawn bed to reach the deepest it draws, and a diver stops there.
  const scene = V.islesVieSeaCellV1(nature.seabed, sample, x - V.ISLES_VIE_SCENE_REACH_V1, z, tile, archipelago.scale, V.ISLES_VIE_SCENE_REACH_V1);
  assert.ok(scene.depth >= V.ISLES_VIE_DRAWN_DEPTH_V1 - 1, 'fond dessiné au bout de la portée : ' + scene.depth.toFixed(1));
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
  let differ = 0, fences = 0, turned = 0;
  for (let z = cz - 280; z <= cz + 280; z += 2) for (let x = cx - 280; x <= cx + 280; x += 2) {
    const t = world.tileAt(x, z);
    kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
    // A fence is posts and rails on open ground, turned along its line (a quarter turn or none).
    // (The loose fences of the farm props stand untuned on the lanes; those of the field lines carry their facing.)
    if (t.prop === 'fence' && typeof t.facing === 'number') { fences++; assert.notEqual(t.kind, 'wall'); if (Math.abs(Math.sin(2 * t.facing)) < 0.05) turned++; }
    if (t.kind !== plain.tileAt(x, z).kind) differ++;
  }
  assert.ok(kinds.crop > 2000, 'cultures : ' + JSON.stringify(kinds));
  assert.ok(fences > 20, 'clôtures des sections (une tuile sur quatre) : ' + fences);
  assert.equal(turned, fences, 'clôtures dans l\'axe de leur ligne');
  assert.ok(kinds.mud > 500, 'chemins et sillons : ' + JSON.stringify(kinds));
  assert.ok(differ > 5000, differ + ' tuiles changées par le parcellaire');
});

test('farmland: a dry-stone wall of the terraces (11.2) stays knee-high from the field below it', () => {
  const [cx, cz] = siteTile('11.2');
  let walls = 0;
  for (let z = cz - 200; z <= cz + 200; z++) for (let x = cx - 200; x <= cx + 200; x++) {
    const t = world.tileAt(x, z);
    if (t.kind !== 'wall' || Math.abs(t.height - t.base - 0.9) > 0.01) continue;
    walls++;
    const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => world.tileAt(x + dx, z + dz).base));
    assert.ok(t.height - low < 1.5, 'muret de ' + (t.height - low).toFixed(1) + ' m en ' + x + ',' + z);
  }
  assert.ok(walls > 30, 'murets : ' + walls);
});

for (const [kind, height, axis, exits] of [['ford', -0.35, 'x', true], ['sand', 0, 'z', true], ['sand', 1, 'x', false], ['wall', 0.3, 'z', false]]) {
  test('swim: deep travel, then approach ' + kind + ' at ' + height + ' m along ' + axis, () => {
    const map = {width: 20, depth: 20, tileMeters: 2,
      sample: (x, z) => (axis === 'x' ? x : z) >= 6 ? {kind, height} : {kind: 'water', height: -1.2}};
    let a = V.createIslesActorV1(map, 5, 5, tuning.cloak);
    const step = (frames, input = {}) => {
      for (let i = 0; i < frames; i++) {
        a = V.stepIslesActorV1(a, {moveX: 0, moveZ: 0, run: false, jump: false, cloak: false, ...input},
          map, tuning.movement, tuning.cloak, 1 / 30).actor;
      }
    };
    const dive = {dive: true, diveFloor: -4}, move = {moveX: +(axis === 'x'), moveZ: +(axis === 'z')};
    step(30);
    step(90, dive);
    step(30, {...dive, ...move});
    assert.ok(a[axis] > 7 && a.y === -4 && a.swimming);
    step(90, {...dive, ...move});
    assert.ok(a[axis] > 11 && a[axis] + tuning.movement.radius <= 12 && a.y === -4);
    step(90);
    step(24, move);
    assert.equal(a.swimming, !exits);
    assert.equal(a.wading, kind === 'ford');
    assert.equal(a.y, exits ? height : tuning.movement.waterLevel - tuning.movement.swimDepth);
    assert.ok(exits ? a[axis] > 12 : a[axis] + tuning.movement.radius <= 12);
    assert.ok(a.grounded && !a.climbing && !a.cloaked && a.revealSeconds > 0);
  });
}
