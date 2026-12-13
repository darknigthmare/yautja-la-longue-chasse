import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesPathV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesTransportV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const tuning = JSON.parse(await readFile('app/game/data/islesTuningV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const world = A.createArchipelagoWorldV1(source, 900, living);
const {map} = world;
const perKm = source.scale * 1000 / source.tileMeters;
const island = id => source.islands.find(item => item.id === id);
const centre = id => { const o = island(id).outline; return [o.reduce((s, p) => s + p[0], 0) / o.length * perKm, o.reduce((s, p) => s + p[1], 0) / o.length * perKm].map(Math.round); };
/** Share of each tile kind on a square of `half` tiles around a point, sampled every `step`. */
function census(cx, cz, half, step = 16) {
  const count = {}; let n = 0;
  for (let z = cz - half; z <= cz + half; z += step) for (let x = cx - half; x <= cx + half; x += step) { const k = world.tileAt(x, z).kind; count[k] = (count[k] ?? 0) + 1; n++; }
  return Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v / n]));
}

test('the archipelago is at real scale and nothing of it is stored', () => {
  assert.equal(source.scale, 4);
  assert.ok(map.width * map.tileMeters >= 48000 && map.depth * map.tileMeters >= 48000, 'au moins 48 km de côté');
  assert.equal(map.width, 24000);
  assert.equal(map.kinds.length, 0);
  assert.equal(map.heights.length, 0);
  assert.equal(typeof map.sample, 'function');
});

test('the world is deterministic, and zones join without a seam', () => {
  const again = A.createArchipelagoWorldV1(source, 900, living);
  const [cx, cz] = centre('verdant');
  for (let i = 0; i < 400; i++) {
    const x = cx - 200 + i * 7 % 400, z = cz - 200 + i * 13 % 400;
    assert.deepEqual(world.tileAt(x, z), again.tileAt(x, z));
    const direct = world.tileAt(x, z), cached = map.sample(x, z);
    assert.equal(cached.kind, direct.kind);
    assert.equal(cached.height, direct.height);
  }
  // Across a zone border (x = 32 k) the cached tiles equal the direct ones on both sides.
  const bx = Math.floor(cx / 32) * 32;
  for (let z = cz; z < cz + 40; z++) for (const x of [bx - 1, bx]) assert.equal(A.kindAtV1(map, x, z), world.tileAt(x, z).kind);
});

test('the cache of computed zones stays bounded while travelling across the map', () => {
  const small = A.createArchipelagoWorldV1(source, 200, living);
  for (let i = 0; i < 1500; i++) small.map.sample(i * 16 % small.map.width, (i * 37 * 16) % small.map.depth);
  assert.ok(small.cachedZones() <= 200, small.cachedZones() + ' zones');
});

test('every island of the plan exists, with every zone anchored on land near a walkable spot', () => {
  assert.equal(world.sites.length, source.islands.reduce((s, i) => s + i.zones.length, 0) + source.chain.zones.length + source.islets.reduce((s, i) => s + (i.zones?.length ?? 0), 0));
  for (const site of world.sites) {
    const [tx, tz] = A.tileAtV1(map, site.x, site.z);
    const place = world.placeAt(site.x, site.z);
    assert.ok(place, site.id + ' ' + site.label + ' est sur terre');
    assert.equal(place.island, site.island);
    // Sites on relief (crater, cliffs, glacier) are reached by climbing; the others have flat ground within 80 m.
    assert.ok(world.tileAt(tx, tz).base >= 3 || A.nearestWalkableV1(map, tx, tz, 40), site.id + ' ' + site.label + ' a un sol praticable à moins de 80 m');
  }
});

test('islands stay apart: a strait separates neighbours whose outlines touch', () => {
  for (const [a, b] of [['grayhaven', 'redmesa'], ['hollowpine', 'grayhaven'], ['hollowpine', 'solana'], ['redmesa', 'tallgrass'], ['solana', 'calder']]) {
    const [ax, az] = centre(a), [bx, bz] = centre(b);
    let water = 0;
    for (let k = 0; k <= 2000; k++) if (world.tileAt(Math.round(ax + (bx - ax) * k / 2000), Math.round(az + (bz - az) * k / 2000)).kind === 'water') water++;
    assert.ok(water >= 8, a + ' – ' + b + ' : ' + water + ' points d’eau sur la ligne');
  }
});

test('shores are natural: neither the polygons of the plan nor circles', () => {
  // A round islet of the data: the distance from its centre to the shore varies with the bearing.
  const islet = source.chain.islets[2], cx = islet.center[0] * perKm, cz = islet.center[1] * perKm, radii = [];
  for (let a = 0; a < 64; a++) {
    const dx = Math.cos(a / 64 * Math.PI * 2), dz = Math.sin(a / 64 * Math.PI * 2);
    let r = islet.radiusKm * perKm * 2.2;
    while (r > 0 && world.tileAt(Math.round(cx + dx * r), Math.round(cz + dz * r)).kind === 'water') r -= 6;
    radii.push(r);
  }
  const mean = radii.reduce((s, r) => s + r, 0) / radii.length, spread = Math.sqrt(radii.reduce((s, r) => s + (r - mean) ** 2, 0) / radii.length) / mean;
  assert.ok(spread > 0.08, 'écart relatif du rayon ' + spread.toFixed(3));
  // Against the polygon of the plan: a real share of Verdant's tiles is land outside it or sea inside it.
  const o = island('verdant').outline.map(pt => [pt[0] * perKm, pt[1] * perKm]);
  const inside = (x, z) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > z) !== (o[j][1] > z) && x < (o[j][0] - o[i][0]) * (z - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; };
  const xs = o.map(pt => pt[0]), zs = o.map(pt => pt[1]);
  let differ = 0, total = 0;
  for (let z = Math.min(...zs) - 400; z <= Math.max(...zs) + 400; z += 24) for (let x = Math.min(...xs) - 400; x <= Math.max(...xs) + 400; x += 24) {
    const kind = world.tileAt(Math.round(x), Math.round(z)).kind, land = kind !== 'water' && kind !== 'ford';
    if (land || inside(x, z)) { total++; if (land !== inside(x, z)) differ++; }
  }
  assert.ok(differ / total > 0.08 && differ / total < 0.6, 'écart au polygone du plan : ' + (differ / total).toFixed(2));
});

test('climates are placed as on Earth: cold in the north, deserts mid-way, tropics in the south', () => {
  const south = id => centre(id)[1];
  assert.ok(south('frost-isle') < south('hollowpine') && south('highland') < south('solana'));
  assert.ok(south('hollowpine') < south('solana') && south('solana') < south('redmesa') && south('redmesa') < south('verdant'));
  assert.ok(south('ember') < south('verdant') && south('tallgrass') > south('grayhaven'));
  const frost = census(...centre('frost-isle'), 400), desert = census(...centre('redmesa'), 900), jungle = census(...centre('verdant'), 500), marsh = census(...centre('saltmarsh'), 500);
  assert.ok((frost.snow ?? 0) > 0.6, 'Frost Isle sous la neige : ' + JSON.stringify(frost));
  assert.ok((desert.sand ?? 0) + (desert.rock ?? 0) > 0.85, 'Redmesa de sable et de roche');
  assert.ok((jungle.jungle ?? 0) + (jungle.tree ?? 0) + (jungle.bush ?? 0) + (jungle.palm ?? 0) > 0.7, 'Verdant en jungle : ' + JSON.stringify(jungle));
  assert.ok((marsh.water ?? 0) + (marsh.ford ?? 0) > 0.15 && (marsh.mud ?? 0) > 0.2, 'Saltmarsh entre eau et vase');
});

test('landmarks: Ember rises to a lava crater, Calder to towers of more than 80 m on a street grid', () => {
  const [ex, ez] = centre('ember');
  let lava = 0, rim = 0;
  for (let z = ez - 60; z <= ez + 60; z += 4) for (let x = ex - 60; x <= ex + 60; x += 4) if (world.tileAt(x, z).kind === 'lava') lava++;
  assert.ok(lava > 100, 'lac de lave du cratère : ' + lava);
  for (let r = 100; r < 600; r += 20) rim = Math.max(rim, world.tileAt(ex + r, ez).base);
  assert.ok(rim >= living.relief.islands.ember.peak * 0.8 && rim <= living.relief.islands.ember.peak, 'cône de ' + rim + ' m');
  const downtown = world.sites.find(site => site.id === '4.1'), [dx, dz] = A.tileAtV1(map, downtown.x, downtown.z);
  let tallest = 0, roads = 0, n = 0;
  for (let z = dz - 150; z <= dz + 150; z += 3) for (let x = dx - 150; x <= dx + 150; x += 3) { const t = world.tileAt(x, z); n++; if (t.kind === 'building') tallest = Math.max(tallest, t.height); if (t.kind === 'road') roads++; }
  assert.ok(tallest >= 200 && tallest <= living.relief.built.calderTowerMax, 'tour de ' + tallest + ' m');
  assert.ok(roads / n > 0.15 && roads / n < 0.6, 'rues : ' + (roads / n).toFixed(2));
});

test('the hunter can walk and climb on the streamed world', () => {
  const site = world.sites.find(item => item.id === '9.1'), [tx, tz] = A.tileAtV1(map, site.x, site.z);
  const [sx, sz] = A.nearestWalkableV1(map, tx, tz, 40);
  let actor = A.createIslesActorV1(map, (sx + 0.5) * 2, (sz + 0.5) * 2, tuning.cloak);
  const start = {...actor};
  for (let i = 0; i < 600; i++) actor = A.stepIslesActorV1(actor, {moveX: 1, moveZ: 0.3, run: true, jump: false, cloak: false}, map, tuning.movement, tuning.cloak, 1 / 60).actor;
  assert.ok(Math.hypot(actor.x - start.x, actor.z - start.z) > 10, 'le chasseur avance ou grimpe : ' + JSON.stringify([actor.x - start.x, actor.y]));
  assert.ok(Number.isFinite(actor.y));
});

/** Tiles of a square of `half` tiles around a zone anchor, sampled every `step`. */
function around(id, half, step = 2) {
  const site = world.sites.find(item => item.id === id), [cx, cz] = A.tileAtV1(map, site.x, site.z), tiles = [];
  for (let z = cz - half; z <= cz + half; z += step) for (let x = cx - half; x <= cx + half; x += step) tiles.push(world.tileAt(x, z));
  return tiles;
}
const share = (tiles, test) => tiles.filter(test).length / tiles.length;

test('the three detailed plans: several lands per island, each zone on its own land', () => {
  for (const [id, parts] of [['calder', 2], ['steelwater', 3], ['eastbank', 0]]) {
    assert.equal(island(id).parts?.length ?? 0, parts, id);
    assert.equal(island(id).fidelity, true);
  }
  // The two Jumelles are lands of Calder, cut from it by water.
  const airport = world.sites.find(site => site.id === '4.16'), riverside = world.sites.find(site => site.id === '4.8');
  assert.equal(world.placeAt(airport.x, airport.z).islandId, 'calder');
  let sea = 0;
  for (let k = 0; k <= 400; k++) if (world.tileAt(Math.round((airport.x + (riverside.x - airport.x) * k / 400) / 2), Math.round((airport.z + (riverside.z - airport.z) * k / 400) / 2)).kind === 'water') sea++;
  assert.ok(sea >= 3, 'un bras de mer sépare la Jumelle ouest de Calder : ' + sea);
});

test('named places of the plans are built: runway, stadium, reservoir and dam, refinery, port, pier', () => {
  const runway = around('4.16', 60);
  assert.ok(share(runway, t => t.kind === 'road') > 0.15 && share(runway, t => t.kind === 'water') === 0, 'piste de l’aéroport de Calder');
  assert.ok(around('4.16', 200, 4).some(t => t.kind === 'pillar' && t.height === 36), 'tour de contrôle');
  const stadium = around('4.17', 130, 3);
  assert.ok(stadium.some(t => t.kind === 'building' && t.height >= 24) && share(stadium, t => t.kind === 'grass') > 0.05, 'gradins et pelouses');
  const lake = around('4.9', 130, 3);
  const dam = world.siteAltitude('4.9');
  assert.ok(dam >= 30, 'le lac de retenue est en altitude : ' + dam + ' m');
  assert.ok(share(lake, t => t.kind === 'ford' && t.base > dam - 1) > 0.2 && around('4.9', 260, 2).some(t => t.kind === 'wall' && t.height === dam + 18), 'lac de retenue et barrage');
  assert.ok(around('4.14', 60, 2).some(t => t.kind === 'building' && t.height >= 33), 'le Big Ball');
  const refinery = around('5.8', 150, 3);
  assert.ok(refinery.some(t => t.kind === 'pillar' && t.height >= 24) && share(refinery, t => t.kind === 'building') > 0.05, 'cuves et colonnes de la raffinerie');
  assert.ok(share(around('5.2', 100, 2), t => t.kind === 'crate') > 0.15, 'piles de conteneurs du port');
  assert.ok(around('5.9', 6, 1).some(t => t.kind === 'pillar' && t.height === 33), 'phare');
  assert.ok(share(around('6.1', 60, 3), t => t.kind === 'building') > 0.5, 'centre commercial');
  assert.ok(around('B.1', 100, 2).some(t => t.kind === 'wall' && t.height === 6), 'mur d’enceinte de Blackrock');
  // Gull Pier runs over the sea: road tiles above the water, far from the shore.
  const pier = world.sites.find(site => site.id === '6.4'), [px, pz] = A.tileAtV1(map, pier.x, pier.z);
  let deck = 0;
  for (let k = 60; k < 290; k += 5) { const t = world.tileAt(px - k, pz); if (t.kind === 'road' && t.height === 0.5) deck++; }
  assert.ok(deck >= 20, 'tablier de Gull Pier au-dessus de l’eau : ' + deck);
});

test('roads join the zones of an island, and bridges cross to the next one on foot', () => {
  // Calder → Eastbank by the east Jumelle, then Eastbank → Steelwater: walkable all the way.
  const from = world.sites.find(site => site.id === '4.8'), to = world.sites.find(site => site.id === '5.1');
  const start = A.nearestWalkableV1(map, ...A.tileAtV1(map, from.x, from.z), 40), goal = A.nearestWalkableV1(map, ...A.tileAtV1(map, to.x, to.z), 40);
  // Best-first walk toward the goal on walkable tiles, two tiles at a time (a bridge is 7 tiles wide).
  const far = (x, z) => Math.hypot(x - goal[0], z - goal[1]);
  const seen = new Set([start[0] + ',' + start[1]]), heap = [[far(...start), ...start]];
  const push = item => { heap.push(item); let i = heap.length - 1; while (i > 0) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  let reached = false, sea = 0;
  while (heap.length && seen.size < 600000) {
    const [left, x, z] = pop();
    if (left < 120) { reached = true; break; }
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
      const nx = x + dx, nz = z + dz, key = nx + ',' + nz;
      if (seen.has(key) || !A.isWalkableV1(map, nx, nz) || !A.isWalkableV1(map, x + dx / 2, z + dz / 2)) continue;
      seen.add(key); push([far(nx, nz), nx, nz]);
      if (world.tileAt(nx, nz).height === 0.5) sea++;
    }
  }
  assert.ok(reached, 'de Riverside aux entrepôts de Steelwater à pied, par les ponts (' + seen.size + ' cases vues)');
  assert.ok(sea > 100, 'le trajet passe sur des tabliers de pont : ' + sea);
  // A ford, not a bridge, between Redmesa and Tallgrass.
  const [a, b] = ['1S.2', '14.3'].map(id => world.sites.find(site => site.id === id)).map(site => A.tileAtV1(map, site.x, site.z));
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let ford = 0;
  for (let k = 0; k <= span; k += 4) for (let side = -100; side <= 100; side += 2) {
    if (world.tileAt(Math.round(a[0] + (b[0] - a[0]) * k / span + (b[1] - a[1]) / span * side), Math.round(a[1] + (b[1] - a[1]) * k / span - (b[0] - a[0]) / span * side)).kind === 'ford') ford++;
  }
  assert.ok(ford > 20, 'gué entre Redmesa et Tallgrass : ' + ford);
});

test('relief is at true scale: every island reaches the peak of the data, snow above the snow line', () => {
  for (const id of ['hollowpine', 'ember', 'calder', 'solana', 'frost-isle', 'redmesa', 'verdant']) {
    const o = island(id).outline.map(pt => [pt[0] * perKm, pt[1] * perKm]), xs = o.map(pt => pt[0]), zs = o.map(pt => pt[1]), peak = living.relief.islands[id].peak;
    let top = 0, snowBelow = 0, bareAbove = 0;
    for (let z = Math.min(...zs); z < Math.max(...zs); z += 24) for (let x = Math.min(...xs); x < Math.max(...xs); x += 24) {
      const t = world.tileAt(Math.round(x), Math.round(z)), place = world.placeAt(x * 2, z * 2);
      if (!place || place.islandId !== id || t.kind === 'building' || t.kind === 'pillar' || t.kind === 'wall') continue;
      top = Math.max(top, t.base);
      const line = living.relief.islands[id].snowLine;
      if (line !== null && line > 0) { if (t.ground === 'snow' && t.base < line) snowBelow++; if (t.base >= line + 3 && t.ground !== 'snow' && t.kind !== 'road' && t.kind !== 'mud') bareAbove++; }
    }
    assert.ok(top >= peak * 0.9 && top <= peak, id + ' culmine à ' + top + ' m pour ' + peak + ' m');
    assert.equal(snowBelow, 0, id + ' : pas de neige sous la limite');
    assert.equal(bareAbove, 0, id + ' : neige au-dessus de la limite');
  }
  assert.ok(living.relief.built.calderTowerMax < living.relief.islands.calder.peak);
});

test('roads have a type per island, rails stay where the bible allows them, zones stand on terraces', () => {
  const kindsNear = (id, half) => new Set(around(id, half, 3).map(t => t.kind));
  assert.ok(kindsNear('4.3', 200).has('rail'), 'voie ferrée et métro dans Midtown');
  assert.ok(kindsNear('5.2', 260).has('rail'), 'fret du port de Steelwater');
  for (const id of ['14.1', '9.4', '13.3', '7.1']) assert.ok(!kindsNear(id, 300).has('rail'), 'aucune voie ferrée près de ' + id);
  // A wild island has dirt tracks, not asphalt: the way out of the poachers' camp is mud.
  const camp = world.sites.find(site => site.id === '9.4'), [cx, cz] = A.tileAtV1(map, camp.x, camp.z);
  let mud = 0, asphalt = 0;
  for (let z = cz - 300; z <= cz + 300; z += 3) for (let x = cx - 300; x <= cx + 300; x += 3) { const t = world.tileAt(x, z); if (Math.hypot(x - cx, z - cz) > 80) { if (t.kind === 'mud') mud++; if (t.kind === 'road') asphalt++; } }
  assert.ok(mud > 50 && asphalt === 0, 'pistes de terre sur Verdant : ' + mud + ' / ' + asphalt);
  // Every built zone is level at the altitude of its anchor.
  for (const site of world.sites.filter(item => ['village', 'town', 'industrial', 'camp'].includes(item.stamp))) {
    const alt = world.siteAltitude(site.id), [sx, sz] = A.tileAtV1(map, site.x, site.z);
    for (const [dx, dz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) { const t = world.tileAt(sx + dx, sz + dz); if (t.kind !== 'water' && t.kind !== 'ford') assert.ok(t.base >= alt - 1 && t.base <= alt + 16, site.id + ' : ' + t.base + ' pour une terrasse à ' + alt); }
  }
  // Transport lines on the ground have a course that follows their road or their rails.
  for (const line of living.lines) {
    const cls = living.transports[line.kind].class;
    if (cls !== 'rail' && cls !== 'route') continue;
    const path = world.linePaths[line.id];
    assert.ok(path && path.length > 2, 'tracé de la ligne ' + line.id);
    let on = 0;
    for (const [x, z] of path) { const k = world.tileAt(Math.floor(x / 2), Math.floor(z / 2)).kind; if (k === (cls === 'rail' ? 'rail' : 'road') || k === 'mud' || k === 'rail' || k === 'road' || (line.kind === 'motoneige' && k === 'snow')) on++; }
    // A snowmobile piste over snow is packed snow (retouches of 6 December 2026: no brown track on the glacier 13.3).
    assert.ok(on / path.length > 0.6, line.id + ' suit sa voie : ' + (on / path.length).toFixed(2));
    // Review: no line climbs a building; buses stay at street level through the blocks of Calder (a terminus may be inside one).
    const onRoofs = path.slice(1, -1).filter(([x, z]) => world.tileAt(Math.floor(x / 2), Math.floor(z / 2)).kind === 'building').length;
    assert.equal(onRoofs, 0, line.id + ' passe sur ' + onRoofs + ' immeubles');
  }
});

test('flora follows the climate: cactus only in the desert, burnt trees in the quarantine, reeds in the marsh, crops on the farm', () => {
  const count = (id, half) => { const c = {}; for (const t of around(id, half, 3)) c[t.kind] = (c[t.kind] ?? 0) + 1; return c; };
  assert.ok((count('1S.1', 300).cactus ?? 0) > 5, 'cactus à Redmesa');
  assert.ok((count('1N.3', 300).deadtree ?? 0) > 20, 'arbres brûlés autour du site de l’incident');
  assert.ok((count('12.1', 300).reed ?? 0) > 20, 'roseaux des bayous');
  assert.ok((count('2.7', 400).crop ?? 0) > 200, 'cultures de Harvest Flats');
  for (const id of ['13.3', '2.1', '9.8', '14.1']) assert.equal(count(id, 300).cactus ?? 0, 0, 'aucun cactus près de ' + id);
  for (const id of ['13.3', '2.1', '7.1']) assert.equal(count(id, 300).palm ?? 0, 0, 'aucun palmier près de ' + id);
  // Giants of the canopy stand above the jungle of Verdant.
  assert.ok(around('9.8', 300, 2).some(t => t.kind === 'tree' && t.height - t.base >= 30), 'géants de la canopée');
});

test('props: each island draws from its own set, on open flat ground or a street, never on a transport way, in water or on a building', () => {
  // Tiles under the centre line of the ground transport lines.
  const lineTiles = new Set();
  for (const path of Object.values(world.linePaths)) for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], steps = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let k = 0; k <= steps; k++) { const x = Math.floor((ax + (bx - ax) * k / steps) / 2), z = Math.floor((az + (bz - az) * k / steps) / 2); lineTiles.add(x + ':' + z); }
  }
  // The island set, and the sets of the kinds of place unless the island keeps to its own (islesPropsV1.ts).
  const allowed = id => {
    const set = living.props.islands[id]; assert.ok(set, 'jeu de props pour ' + id);
    const places = set.ownOnly ? [] : [...Object.values(living.props.stamps).flatMap(place => [...(place.zone ?? []), ...(place.road ?? []), ...(place.walk ?? [])]), ...living.props.walk.props, 'traffic-light'];
    return new Set([...set.zone, ...(set.road ?? []), ...(set.wild ?? []), ...places, 'lamp']);
  };
  const seen = {};
  for (const id of ['4.3', '2.4', '1N.4', '14.3', '14.1', '1S.3', '5.1', '12.2', '9.4', '13.1']) {
    const site = world.sites.find(item => item.id === id), [cx, cz] = A.tileAtV1(map, site.x, site.z), islandId = world.placeAt(site.x, site.z).islandId;
    let count = 0, tiles = 0;
    for (let z = cz - 120; z <= cz + 120; z += 2) for (let x = cx - 120; x <= cx + 120; x += 2) {
      const t = world.tileAt(x, z), cached = map.sample(x, z);
      tiles++;
      assert.equal(cached.prop, t.prop, 'cache et calcul direct donnent le même prop');
      if (!t.prop) continue;
      count++;
      const here = world.placeAt(x * 2, z * 2)?.islandId;
      assert.ok(allowed(here).has(t.prop), t.prop + ' n’appartient pas à ' + here);
      // Parked cars and street furniture may stand on the streets of a town grid, never on a way a transport line runs on.
      assert.ok(!['water', 'ford', 'building', 'roof', 'wall', 'pillar', 'crate', 'rail'].includes(t.kind), t.prop + ' sur ' + t.kind);
      // On the carriageway of a street (marks 3 and 4): parked vehicles and what the roads of the place take; furniture stands on
      // the pavements, and the props of the place on its paved yard (a road tile without a mark, or the car park of mark 5).
      if (t.kind === 'road' && (t.mark === 3 || t.mark === 4)) {
        const roads = new Set([...(living.props.islands[here].road ?? []), ...(living.props.islands[here].ownOnly ? [] : Object.values(living.props.stamps).flatMap(place => place.road ?? [])), 'lamp']);
        assert.ok(roads.has(t.prop), t.prop + ' sur la chaussée');
      }
      assert.ok(t.mark !== 2, t.prop + ' sur un passage piéton');
      assert.ok(!lineTiles.has(x + ':' + z), t.prop + ' sur le trajet d’une ligne en ' + x + ',' + z);
      assert.equal(t.height, t.base, t.prop + ' sur un arbre ou un buisson');
      seen[islandId] = (seen[islandId] ?? new Set()).add(t.prop);
    }
    // The open savanna has few props: termite mounds and rocks only.
    assert.ok(count > (id === '14.1' ? 2 : 10) && count / tiles < 0.12, id + ' : ' + count + ' props sur ' + tiles + ' tuiles');
  }
  // Coherence: lamp posts light the towns, termite mounds stay in the savanna, containers on the docks.
  assert.ok(seen.calder.has('lamp') && seen.calder.has('car'));
  assert.ok(seen.tallgrass.has('termite') && !seen.calder.has('termite'));
  assert.ok(seen.steelwater.has('container') && !seen.hollowpine.has('container'));
  assert.ok(seen.grayhaven.has('wreck-car') && !seen.grayhaven.has('car'), 'Grayhaven n’a que des épaves');
});

test('named places of the eleven other islands and Ironhook stand in the world, at the altitude of their zone', () => {
  const built = new Set(['building', 'roof', 'pillar', 'wall', 'ruin', 'crate']);
  const expect = {'1N.2': 'wall', '1N.3': 'roof', '1S.2': 'roof', '1S.4': 'pillar', '1S.5': 'wall', '2.1': 'building', '2.2': 'pillar', '2.5': 'building', '2.7': 'pillar',
    '3.2': 'pillar', '7.1': 'roof', '7.3': 'building', '8.1': 'building', '9.1': 'rock', '9.5': 'roof', '11.4': 'pillar', '13.2': 'building', '14.2': 'roof', '14.3': 'roof', 'I.1': 'wall'};
  for (const [id, kind] of Object.entries(expect)) {
    const site = world.sites.find(item => item.id === id), stamp = site.stamp, alt = world.siteAltitude(id);
    // Small landmarks (a watch tower is 4 tiles) are searched tile by tile near the anchor; enclosures up to 260 tiles out.
    const tiles = around(id, 260, 2), have = [...around(id, 100, 1), ...tiles].filter(t => t.kind === kind);
    assert.ok(have.length > 0, id + ' (' + stamp + ') : aucune tuile ' + kind);
    assert.ok(tiles.filter(t => built.has(t.kind)).length > 20, id + ' (' + stamp + ') est bâti');
    assert.ok(have.every(t => t.base >= alt - 1), id + ' est posé sur la terrasse de sa zone (' + alt + ' m)');
  }
  // Harbours and the stilt village are built over the water: decks just above the sea.
  for (const id of ['3.3', '13.1']) assert.ok(around(id, 220, 2).some(t => t.kind === 'road' && t.height === 0.5), id + ' a des pontons sur l’eau');
  // Bayou Cross stands inland on stilts: houses and walkways among shallow water.
  const bayou = around('12.2', 160, 2);
  assert.ok(bayou.some(t => t.kind === 'roof') && bayou.filter(t => t.kind === 'ford').length > 100 && bayou.some(t => t.kind === 'road'), 'maisons sur pilotis dans le bayou');
  // The wreck of the Meridian lies on the reef of The Shallows.
  assert.ok(around('10.3', 140, 2).some(t => t.kind === 'building' && t.height >= 9), 'coque de l’épave');
  // The pyramid of the altar is climbed by its steps.
  assert.ok(Math.max(...around('9.1', 60, 1).map(t => t.height)) >= 18 + world.siteAltitude('9.1'), 'pyramide à degrés de 18 m');
});

test('air corridors keep clear of the ground at cruise altitude, except near the stops, and pass by every stop', () => {
  const routes = living.airRoutes.lines, rules = living.airCorridors, TILE = source.tileMeters;
  const air = living.lines.filter(line => living.transports[line.kind].class === 'air');
  assert.deepEqual(Object.keys(routes).sort(), air.map(line => line.id).sort(), 'un couloir par ligne aérienne');
  let detours = 0;
  for (const line of air) {
    const points = routes[line.id], ceiling = living.transports[line.kind].cruiseAltitude - rules.clearance;
    const stops = living.airRoutes.stops[line.id];
    assert.equal(stops.length, line.stops.length);
    // The corridor passes through every stop, in order.
    let from = 0;
    for (const [sx, sz] of stops) { const at = points.findIndex(([px, pz], i) => i >= from && px === sx && pz === sz); assert.ok(at >= 0 || (line.loop && sx === points[0][0]), line.id + ' passe par chaque arrêt'); from = Math.max(from, at); }
    if (points.length > line.stops.length) detours++;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / rules.sampleMeters));
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
        // Near a stop the aircraft climbs or lands.
        const t = world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
        if (t.height > ceiling) {
          const stopNear = stops.some(([px, pz]) => Math.hypot(px - x, pz - z) <= rules.stopMeters);
          assert.ok(stopNear, line.id + ' : sol de ' + t.height + ' m sous le plafond de ' + ceiling + ' m en ' + Math.round(x) + ',' + Math.round(z));
        }
      }
    }
  }
  // The helicopter of Ironhook goes round the ridges a straight line would cross.
  assert.ok(detours >= 1, 'au moins un couloir contourne le relief');
  // On the network, an aircraft in cruise flies along its corridor: never further from it than a few metres.
  const ground = (x, z) => world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE));
  let network = A.createIslesTransportNetworkV1(living, source, ground);
  for (const [id, points] of Object.entries(routes)) network = A.withIslesLinePathV1(network, id, points.map(([x, z]) => ({x, z})));
  const segment = (x, z, [ax, az], [bx, bz]) => { const l = Math.hypot(bx - ax, bz - az) || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))); return Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z); };
  for (let time = 0; time < 7200; time += 97) for (const v of A.islesVehiclesAtV1(network, time).filter(item => item.cls === 'air' && !item.stopped)) {
    const points = routes[v.lineId], loop = living.lines.find(line => line.id === v.lineId).loop;
    const pairs = points.map((p, i) => [p, points[i + 1] ?? (loop ? points[0] : null)]).filter(([, q]) => q);
    const off = Math.min(...pairs.map(([p, q]) => segment(v.x, v.z, p, q)));
    assert.ok(off < 5, v.id + ' à ' + off.toFixed(1) + ' m de son couloir');
  }
});

test('sea routes stay on the water from quay to quay, and each quay is near its stop', () => {
  const routes = living.seaRoutes.lines, metres = source.scale * 1000;
  const places = new Map([...source.islands.flatMap(i => i.zones), ...source.chain.zones, ...source.islets.flatMap(i => i.zones ?? [])].map(zone => [zone.id, zone.at]));
  for (const rig of source.seaZone.rigs) places.set('sea:' + rig.id, rig.center);
  const sea = living.lines.filter(line => living.transports[line.kind].class === 'mer');
  assert.deepEqual(Object.keys(routes).sort(), sea.map(line => line.id).sort(), 'une route par ligne de mer');
  for (const line of sea) {
    const points = routes[line.id], shallow = line.kind === 'barge';
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let k = 0; k <= n; k++) {
        const t = world.tileAt(Math.floor((ax + (bx - ax) * k / n) / 2), Math.floor((az + (bz - az) * k / n) / 2));
        assert.ok(t.kind === 'water' || (t.kind === 'road' && t.height === 0.5) || (shallow && (['ford', 'mud', 'reed'].includes(t.kind) || (t.kind === 'road' && t.height <= 0.5))), line.id + ' passe sur ' + t.kind + ' en ' + ax + ',' + az);
      }
    }
    for (const id of line.stops) {
      const [px, pz] = places.get(id), x = px * metres, z = pz * metres;
      const nearest = Math.min(...points.map(([qx, qz]) => Math.hypot(qx - x, qz - z)));
      // A ferry quay is open water: from an inland stop (Bayou Cross) it lies on the coast, up to 6 km away.
      assert.ok(nearest <= 6000, line.id + ' : quai à ' + Math.round(nearest) + ' m de ' + id);
    }
  }
});

test('the quarantine wall of Grayhaven runs from shore to shore: concrete, towers, and a checkpoint on every road', () => {
  const site = world.sites.find(s => s.id === '1N.2'), TILE = source.tileMeters;
  const tx = Math.floor(site.x / TILE), tz = Math.floor(site.z / TILE);
  let land = 0, wall = 0, crossings = 0;
  const gaps = [];
  // The wall runs north–south through the anchor (angle 90): its concrete is on the anchor's column, on Grayhaven only.
  for (let dz = -12000; dz <= 12000; dz++) {
    const t = world.tileAt(tx, tz + dz);
    if (t.kind === 'water' || t.kind === 'ford' || world.placeAt((tx + 0.5) * TILE, (tz + dz + 0.5) * TILE)?.islandId !== 'grayhaven') continue;
    land++;
    if (t.kind === 'wall' || t.kind === 'pillar') wall++;
    // Roads, rails and tracks (their surface is mud) cross it at a checkpoint.
    else if (t.kind === 'road' || t.kind === 'rail' || t.kind === 'mud') crossings++;
    else gaps.push(dz + ':' + t.kind);
  }
  assert.ok(land * TILE > 8000, 'la ligne du mur traverse Grayhaven : ' + land * TILE + ' m de terre');
  assert.deepEqual(gaps.slice(0, 5), [], 'aucune brèche hors des routes');
  assert.ok(wall >= 0.98 * land, 'mur de ' + wall * TILE + ' m sur ' + land * TILE + ' m');
  assert.ok(crossings > 0 && crossings * TILE < 200, 'les routes passent par des postes de contrôle : ' + crossings * TILE + ' m');
  // Beyond the stamp the wall follows the ground: 6 m of concrete above the slope all along.
  const far = [];
  for (let dz = -12000; dz <= 12000; dz += 50) {
    const t = world.tileAt(tx, tz + dz), beside = world.tileAt(tx - 1, tz + dz);
    if (t.kind === 'wall' && Math.abs(dz) > 450 && ['grass', 'mud', 'bush', 'tree', 'deadtree', 'rock'].includes(beside.kind)) far.push(t.height - beside.base);
  }
  assert.ok(far.length > 50 && far.every(h => h >= 5 && h <= 10), 'le mur domine le sol de 6 m : ' + Math.min(...far).toFixed(1) + ' à ' + Math.max(...far).toFixed(1));
});

test('the observatory of the Ember stands on the flank of the cone, its dome whole: the road ends at its door', () => {
  const site = world.sites.find(s => s.id === '3.4'), TILE = source.tileMeters, alt = world.siteAltitude('3.4');
  assert.ok(alt > 1000 && alt < 1400, 'sur le flanc, à ' + alt + ' m');
  const tx = Math.floor(site.x / TILE), tz = Math.floor(site.z / TILE);
  let dome = 0, road = 0;
  for (let dz = -13; dz <= 13; dz++) for (let dx = -13; dx <= 13; dx++) {
    if (Math.hypot(dx, dz) >= 13) continue;
    const t = world.tileAt(tx + dx, tz + dz);
    if (t.kind === 'building' && Math.abs(t.height - (alt + 9)) < 1e-6) dome++;
    if (t.kind === 'road') road++;
  }
  assert.equal(road, 0, 'aucune route ne traverse la coupole');
  assert.ok(dome > 450, 'coupole de 9 m entière : ' + dome + ' tuiles');
  // The summit of 3.1 stays free.
  assert.equal(world.sites.find(s => s.id === '3.1').stamp, 'none');
});

test('the allocation-free readers answer exactly like the tile sampler, across zones and outside the map', () => {
  const {map} = world;
  assert.equal(typeof map.sampleKind, 'function');
  assert.equal(typeof map.sampleHeight, 'function');
  // A stride coprime with the zone size jumps between many zones, the way a crowd of a city is read in turn.
  for (let i = 0, tx = 3, tz = 5; i < 6000; i++, tx = (tx + 977) % map.width, tz = (tz + 613) % map.depth) {
    const tile = map.sample(tx, tz);
    assert.equal(map.sampleKind(tx, tz), tile.kind);
    assert.equal(map.sampleHeight(tx, tz), tile.height);
  }
  for (const [tx, tz] of [[-1, 0], [0, -1], [map.width, 0], [0, map.depth]]) {
    assert.equal(map.sampleKind(tx, tz), map.sample(tx, tz).kind);
    assert.equal(map.sampleHeight(tx, tz), map.sample(tx, tz).height);
  }
});

test('the places of The Shallows stand on dry cayes, with open water around them and mangrove in the empty lagoons', () => {
  const WET = new Set(['water', 'ford', 'reed']);
  for (const zone of source.chain.zones) {
    const [cx, cz] = [Math.round(zone.at[0] * perKm), Math.round(zone.at[1] * perKm)];
    const share = census(cx, cz, 40, 4), wet = (share.water ?? 0) + (share.ford ?? 0) + (share.reed ?? 0);
    if (zone.stamp === 'none') {
      assert.ok(wet > 0.5 && (share.tree ?? 0) > 0.08, zone.id + ' : un lagon de palétuviers (' + JSON.stringify(share) + ')');
      continue;
    }
    assert.ok(wet < 0.2, zone.id + ' : au sec (' + JSON.stringify(share) + ')');
    assert.ok(!WET.has(world.tileAt(cx, cz).kind), zone.id + ' : son centre est hors de l’eau');
  }
  for (const id of ['10.5', '7.4']) {
    const zone = [...source.chain.zones, ...source.islands.flatMap(item => item.zones)].find(item => item.id === id);
    assert.equal(zone.stamp, 'lighthouse', id);
    // The track that serves the lighthouse may reach its door: the tower is read on the tiles around the anchor.
    const [cx, cz] = [Math.round(zone.at[0] * perKm), Math.round(zone.at[1] * perKm)], around = [];
    for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) around.push(world.tileAt(x, z));
    const base = Math.min(...around.map(tile => tile.base ?? 0));
    assert.ok(around.some(tile => tile.kind === 'pillar' && tile.height - base >= 30), id + ' : une tour de phare');
  }
});
