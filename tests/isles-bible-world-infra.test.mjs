import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldInfraV1";
export * from "./app/game/isles/islesBibleWorldZonesV1";
export * from "./app/game/isles/islesUndergroundInteriorsV1";
export * from "./app/game/isles/islesUndergroundV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile(`app/game/data/${name}.json`, 'utf8'));
const source = await json('islesArchipelagoV1'), living = await json('islesLivingWorldV1'), tuning = await json('islesTuningV1');
const infra = await json('islesBibleWorldInfraV1'), bible = await json('islesBibleWorldV1'), nihon = await json('islesBibleWorldNihonV1');
const existing = [...(await json('islesUndergroundCavesV1')).places, ...(await json('islesUndergroundMetroV1')).places, ...(await json('islesUndergroundInteriorsV1')).places];
const world = F.islesBibleWorldWithNihonV1(bible, nihon), merged = F.islesBibleSourceWithNihonV1(source, nihon);
const SEED = source.seed, A = [1000, 2000], B = [3000, 2600];
const turns = points => { let n = 0; for (let i = 2; i < points.length; i++) {
  const a = Math.atan2(points[i - 1][1] - points[i - 2][1], points[i - 1][0] - points[i - 2][0]), b = Math.atan2(points[i][1] - points[i - 1][1], points[i][0] - points[i - 1][0]);
  if (Math.abs(a - b) > 1e-3) n++; } return n; };

test('routes: every road type of the living data has its own trace, from end to end', () => {
  assert.deepEqual(Object.keys(infra.routes.types).sort(), Object.keys(living.roadTypes).sort());
  for (const type of Object.keys(living.roadTypes)) {
    const points = F.islesBibleRouteTraceV1(infra, type, A, B, SEED);
    assert.deepEqual([points[0], points.at(-1)], [A, B], type);
    assert.deepEqual(points, F.islesBibleRouteTraceV1(infra, type, A, B, SEED), type + ' : déterministe');
    assert.ok(F.islesBibleRouteLengthV1(points) >= Math.hypot(B[0] - A[0], B[1] - A[1]) - 1e-6);
    for (const [x, z] of points) assert.ok(Number.isFinite(x) && Number.isFinite(z));
  }
  const trace = type => F.islesBibleRouteTraceV1(infra, type, A, B, SEED), away = points => Math.max(...points.map(([x, z]) => F.islesBibleRouteDistanceV1([A, B], x, z)));
  // Straight: a bridge and a ford. Right angles: a street. Spans at 45°: a pontoon.
  assert.equal(trace('bridge').length, 2);
  assert.equal(trace('ford').length, 2);
  const street = trace('street');
  assert.equal(street.length, 3);
  assert.ok((street[1][0] === A[0] || street[1][0] === B[0]) && (street[1][1] === A[1] || street[1][1] === B[1]), 'un seul angle droit');
  const pontoon = trace('boardwalk'), [e0, e1] = [pontoon[1], pontoon[2]];
  assert.equal(Math.abs(e1[0] - e0[0]), Math.abs(e1[1] - e0[1]), 'travée à 45°');
  assert.equal(pontoon[1][1], A[1], 'puis une travée dans l’axe');
  // Winding: a track winds more than a road, which winds more than a motorway or a railway.
  assert.ok(away(trace('track')) > away(trace('road')) && away(trace('road')) > away(trace('highway')) * 0.9 && away(trace('rail')) < 31, [away(trace('track')), away(trace('road')), away(trace('highway')), away(trace('rail'))].join(' '));
  assert.ok(away(trace('track')) <= infra.routes.types.track.meander + 1e-6 && away(trace('track')) > 15);
  assert.ok(turns(trace('track')) > 20 && turns(trace('highway')) > 5);
  assert.notDeepEqual(trace('road'), F.islesBibleRouteTraceV1(infra, 'road', A, B, SEED + 1));
  // A trail on a steep slope climbs in hairpins, long enough to keep under its grade; on the flat it barely winds.
  const slope = x => (x - A[0]) * 0.5, flat = F.islesBibleRouteTraceV1(infra, 'trail', A, B, SEED, () => 0), steep = F.islesBibleRouteTraceV1(infra, 'trail', A, B, SEED, slope);
  const rise = slope(...B) - slope(...A), grade = points => rise / F.islesBibleRouteLengthV1(points) * 100;
  assert.ok(grade(flat) > 40 && grade(steep) <= infra.routes.types.trail.maxGradePct * 1.15, `${grade(flat)} → ${grade(steep)}`);
  assert.ok(F.islesBibleRouteLengthV1(steep) > F.islesBibleRouteLengthV1(flat) * 1.8);
  assert.equal(F.islesBibleRouteTraceV1(infra, 'inconnu', A, B, SEED).length, 2);
  // Lamps: along streets, pontoons, motorways and bridges; none on a track or a trail.
  const lamps = type => F.islesBibleRouteLampsV1(infra, type, trace(type));
  assert.ok(lamps('street').length > 50 && lamps('highway').length > 20 && lamps('track').length === 0 && lamps('trail').length === 0);
  for (const [x, z] of lamps('street')) assert.ok(F.islesBibleRouteDistanceV1(street, x, z) < 1e-6);
  // Every path of the plans can be traced between its two places.
  const at = id => { for (const [zone, entry] of Object.entries(world.zones)) { const place = entry.places.find(item => item.id === id);
    if (place) { const anchor = F.islesBibleAnchorV1(merged, world, zone); return [anchor.x + place.at[0], anchor.z + place.at[1]]; } } return null; };
  let count = 0;
  for (const plan of Object.values(world.plans)) for (const [from, to, type] of plan.paths) {
    assert.ok(infra.routes.types[type], type);
    const points = F.islesBibleRouteTraceV1(infra, type, at(from), at(to), SEED);
    assert.ok(points.length >= 2 && F.islesBibleRouteLengthV1(points) > 5, `${from} → ${to}`);
    count++;
  }
  assert.ok(count >= 30, 'chemins : ' + count);
});

test('far detail: rings widen with distance, landmarks stay to the horizon', () => {
  const rings = infra.far.rings;
  for (let i = 1; i < rings.length; i++) assert.ok(rings[i].to > rings[i - 1].to && rings[i].step > rings[i - 1].step && rings[i].minHeight >= rings[i - 1].minHeight);
  assert.equal(rings[0].to, 192, 'le premier anneau est ce que le jeu charge déjà : 3 zones de 64 m');
  assert.deepEqual([50, 500, 2000, 9000, 20000].map(d => F.islesBibleFarRingAtV1(infra, d)?.id ?? null), ['proche', 'moyen', 'loin', 'horizon', null]);
  const see = (height, distance, more = {}) => F.islesBibleFarVisibleV1(infra, {height, distance, ...more});
  assert.ok(see(2, 100) && !see(2, 500) && see(8, 500) && !see(8, 2000) && see(24, 2000) && !see(24, 9000) && see(120, 9000));
  // A 120 m stack is seen from the far end of the archipelago by day; a 20 m shed is not.
  const across = Math.hypot(source.sizeKm[0], source.sizeKm[1]) * source.scale * 1000;
  assert.ok(F.islesBibleHorizonV1(infra, 120) > 40000 && F.islesBibleHorizonV1(infra, 120) < across);
  assert.ok(see(120, 40000) && !see(20, 40000) && !see(120, 60000));
  assert.ok(see(1850, across), 'le mont Hollow se voit de partout');
  // Fog shortens everything; at night an unlit tower is lost, a lit one is not.
  assert.ok(!see(120, 40000, {sight: 0.3}) && !see(310, 30000, {night: true}) && see(310, 30000, {night: true, lit: true}));
  const landmarks = F.islesBibleFarLandmarksV1(merged, world, infra), ids = landmarks.map(item => item.id);
  for (const id of ['4.1-hale', '5.3-cheminee-grande', '5.4-cheminee-vieille', '12.3-torchere', '1N.4-roue', '1S.1-antenne']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('2.4-diner') && landmarks.every(item => item.height >= 30));
});

test('lights of the night: on at dusk, off by kind, blinking and turning; every light of a place is a known kind', () => {
  const L = infra.lights, level = (kind, hour, time = 0, id = '', bearing) => F.islesBibleLightLevelV1(infra, kind, hour, time, id, bearing);
  assert.deepEqual([12, L.dusk, L.dusk + L.fade, 2, L.dawn, 9].map(hour => F.islesBibleNightV1(infra, hour)), [0, 0, 1, 1, 0, 0]);
  assert.ok(F.islesBibleNightV1(infra, L.dusk + L.fade / 2) > 0.4 && F.islesBibleNightV1(infra, L.dawn - L.fade / 2) > 0.4);
  for (const kind of Object.keys(L.kinds)) {
    assert.ok(/^#[0-9a-f]{6}$/.test(L.kinds[kind].color) && L.kinds[kind].range > 0, kind);
    if (!['flare', 'glow'].includes(kind)) assert.equal(level(kind, 12), 0, kind + ' éteint à midi');
    let lit = 0;
    for (let time = 0; time < 30; time += 0.1) lit = Math.max(lit, level(kind, 21, time));
    assert.equal(lit, 1, kind + ' allumé à 21 h');
  }
  assert.ok(level('lamps', L.dusk + 0.1) > 0 && level('lamps', L.dusk + 0.1) < 1, 'allumage progressif');
  assert.equal(level('lamps', 3), 1);
  assert.equal(level('marquee', 3), 0);
  assert.equal(level('glow', 12), 1);
  // Windows: most go dark late in the night, a share stays lit.
  const late = Array.from({length: 400}, (_, i) => level('windows', 3, 0, 'fenetre-' + i)).filter(Boolean).length / 400;
  assert.ok(late > 0.05 && late < 0.3, 'fenêtres tardives : ' + late);
  // A beacon blinks; a lighthouse sweeps: bright in its beam, dim out of it.
  const blink = new Set(Array.from({length: 40}, (_, i) => level('beacon-red', 22, i * 0.25)));
  assert.deepEqual([...blink].sort(), [0, 1]);
  const sweep = Array.from({length: 100}, (_, i) => level('lighthouse', 22, i * 0.1, '', 90));
  assert.ok(sweep.filter(value => value === 1).length >= 1 && sweep.filter(value => value === 1).length <= 4 && sweep.includes(0.08));
  assert.equal(level('inconnue', 22), 0);
  const lights = F.islesBibleLightsV1(merged, world, infra);
  assert.ok(lights.length > 100, 'lumières : ' + lights.length);
  for (const zone of Object.values(world.zones)) for (const place of zone.places) if (place.light) assert.ok(L.kinds[place.light], place.id + ' : ' + place.light);
  // Lit zones of every kind of place: a town, a camp, a port, an islet, Nihon.
  for (const zone of ['2.4', '9.4', '1N.6', 'NV.1', '15.1']) assert.ok(zone === '1N.6' || lights.some(item => item.zone === zone), zone);
  assert.ok(!lights.some(item => item.zone === '1N.6'), 'le port mort d’Ashgrove reste noir');
});

test('stacks of Steelwater: 120 m, three of them, seen from afar, climbed landing by landing', () => {
  assert.equal(infra.stacks.height, living.relief.built.steelwaterStack);
  const stacks = F.islesBibleStacksV1(source, bible, infra);
  assert.equal(stacks.length, 3);
  for (const stack of stacks) {
    const zone = bible.zones[stack.zone], place = zone.places.find(item => item.id === stack.id);
    assert.deepEqual([zone.island, place.shape, place.h, place.light], ['steelwater', 'stack', 120, 'stack']);
    assert.ok(stack.seenFrom > 40000);
    const u = Math.floor(place.at[0] / 2), v = Math.floor(place.at[1] / 2), shaft = F.islesBibleWorldZoneTileV1(bible, stack.zone, u, v, source.seed, true);
    assert.deepEqual([shaft.kind, shaft.height], ['pillar', 120]);
    assert.ok(tuning.movement.climbable.includes(shaft.kind), 'le fût se grimpe');
  }
  assert.deepEqual(stacks.map(stack => stack.smoke), [true, true, false]);
  // Landings: none further apart than the hunter's climb; from the ground to the top without a gap.
  const rings = F.islesBibleStackRingsV1(infra), climb = tuning.movement.climbMaxHeight;
  assert.equal(rings.at(-1).y, 120);
  assert.ok(rings.at(-1).top && rings.filter(ring => ring.light).length >= 3);
  let y = 0, steps = 0;
  while (y < 120) { const next = F.islesBibleStackNextV1(infra, y, climb); assert.ok(next && next.y - y <= climb, 'palier à ' + y); y = next.y; steps++; }
  assert.equal(steps, 12);
  // A longer grapple skips landings; too short a reach finds none; nothing above the top.
  assert.equal(F.islesBibleStackNextV1(infra, 0, 34).y, 30);
  assert.equal(F.islesBibleStackNextV1(infra, 0, 5), null);
  assert.equal(F.islesBibleStackNextV1(infra, 120, climb), null);
});

test('underground: the Bible aligned with what exists; four new places valid for the interiors generator', t => {
  const U = infra.underground, known = new Set(existing.map(place => place.id)), fresh = F.islesBibleUndergroundPlacesV1(infra);
  for (const place of existing) assert.ok(U.align.some(row => row.status === 'done' && row.place === place.id), place.id + ' : aligné');
  for (const row of U.align) {
    assert.ok(row.bible.length > 5 && ['done', 'new', 'todo'].includes(row.status), row.zone);
    if (row.status === 'done') assert.ok(known.has(row.place), row.place);
    if (row.status === 'new') assert.ok(fresh.some(place => place.id === row.place && place.zone === row.zone), row.place);
    if (row.status === 'todo') assert.ok(row.spec.length > 15 && ['cave', 'metro', 'interior'].includes(row.generator), row.zone);
  }
  // Every lair of the living data is aligned, done or to do.
  for (const zone of Object.keys(living.people.lairs.zones)) assert.ok(U.align.some(row => /repaire|toit-refuge|cale/.test(row.bible) && row.zone === zone) || ['4.6', '5.2', '6.4', '2.2', '1S.1'].includes(zone), 'repaire de ' + zone);
  assert.equal(fresh.length, 4);
  const STRUCTURES = new Set(['crate', 'wall', 'pillar', 'building', 'ruin', 'roof']), walkable = tile => tile !== null && !STRUCTURES.has(tile.kind);
  const surface = F.createArchipelagoWorldV1(source, 64, living), blocked = [];
  for (const place of fresh) {
    assert.ok(!known.has(place.id) && place.kind === 'interior' && place.size[0] <= 400 && place.size[1] <= 400, place.id);
    const [W, H] = place.size, tiles = [];
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) tiles.push(F.islesUndergroundInteriorsTileV1(place, u, v, SEED));
    const start = place.spawn[1] * W + place.spawn[0], seen = new Uint8Array(W * H), queue = [start];
    assert.ok(walkable(tiles[start]) && tiles[start].height === 0, place.id + ' : arrivée au niveau du sol');
    seen[start] = 1;
    while (queue.length) { const i = queue.pop(), u = i % W, v = (i - u) / W;
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = u + du, y = v + dv, j = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || seen[j] || !walkable(tiles[j]) || Math.abs(tiles[j].height - tiles[i].height) > 1) continue;
        seen[j] = 1; queue.push(j); } }
    let floor = 0, low = 0;
    for (let i = 0; i < tiles.length; i++) if (walkable(tiles[i])) { floor++; assert.ok(seen[i], `${place.id} : tuile isolée ${i % W}, ${Math.floor(i / W)}`); if (tiles[i].height <= -4) low++; }
    assert.ok(floor > 250 && low > 150, `${place.id} : ${floor} tuiles, ${low} au sous-sol`);
    for (let u = 0; u < W; u++) assert.ok(!walkable(tiles[u]) && !walkable(tiles[(H - 1) * W + u]), place.id + ' : fermé');
    assert.ok(tiles.some(tile => tile?.kind === 'crate'), place.id + ' : meublé');
    // The entrance stands on a place of the Bible world, or on the named place of its zone.
    const entrance = place.entrances[0], zone = bible.zones[entrance.zone];
    assert.ok(zone.places.some(item => item.point && Math.hypot(item.at[0] - entrance.offset[0], item.at[1] - entrance.offset[1]) <= 12), place.id + ' : entrée sur un lieu');
    const anchor = F.islesBibleAnchorV1(source, bible, entrance.zone), tile = surface.tileAt(Math.floor((anchor.x + entrance.offset[0]) / 2), Math.floor((anchor.z + entrance.offset[1]) / 2));
    if (STRUCTURES.has(tile.kind) || tile.kind === 'water') blocked.push(`${place.id} (${tile.kind})`);
  }
  t.diagnostic('entrées à dégager à l’étape B (sol actuel non marchable) : ' + (blocked.join(', ') || 'aucune'));
});
