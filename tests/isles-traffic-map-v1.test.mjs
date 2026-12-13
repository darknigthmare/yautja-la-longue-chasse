import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTrafficMapV1";
export * from "./app/game/isles/islesTrafficRoadV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export {islesCarriagewayV1} from "./app/game/isles/islesPeopleV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesTrafficV1.json', 'utf8')).road;
const calm = {...rules, accidents: {...rules.accidents, perVehicleHour: 0}};
const TILE = 2, DT = rules.stepSeconds;

/** A drawn town of 120 × 80 tiles: an avenue along x (6 tiles wide), a street along z of the same width, a lane of 2 tiles
 * along z, crossings on the avenue on both sides of the wide junction, and a bin on one kerb. */
const AVENUE = [20, 26], STREET = [40, 46], LANE = [90, 92];
function drawn(tx, tz) {
  const inAvenue = tz >= AVENUE[0] && tz < AVENUE[1] && tx >= 0 && tx < 120, inStreet = tx >= STREET[0] && tx < STREET[1] && tz >= 0 && tz < 80, inLane = tx >= LANE[0] && tx < LANE[1] && tz >= 0 && tz < 80;
  if (!inAvenue && !inStreet && !inLane) return {kind: 'grass', height: 0};
  if (inAvenue && !inStreet && !inLane && (tx === 38 || tx === 47) && tz % 2 === 0) return {kind: 'road', height: 0, mark: 2};
  if (inAvenue && tx === 60 && tz === AVENUE[0]) return {kind: 'road', height: 0, mark: 3, prop: 'bin'};
  return {kind: 'road', height: 0, mark: inLane && !inAvenue ? 4 : 3};
}
const WINDOW = {tx0: 0, tz0: 0, tx1: 120, tz1: 80};

test('the reader finds the streets, the junctions and their rule, the crossings and the kerb places of a drawn town', () => {
  const source = F.islesTrafficGraphFromMapV1({tileMeters: TILE, sample: drawn}, WINDOW, rules);
  const node = id => source.nodes.find(n => n.id === id);
  // Junctions at the middle of both streets (tiles 43, 23 and 91, 23).
  assert.equal(node('j43:23')?.control, 'feux', 'deux rues larges : des feux');
  assert.equal(node('j91:23')?.control, 'cedez', 'une ruelle sur une avenue : cédez-le-passage');
  assert.deepEqual([node('j43:23').x, node('j43:23').z], [86, 46]);
  const gates = source.nodes.filter(n => n.gate);
  assert.equal(gates.length, 6, 'les six bouts de rue qui sortent de la fenêtre sont des portes');
  assert.equal(source.segments.length, 7);
  const avenue = source.segments.filter(s => s.width === 12 && s.street.startsWith('rue-z')), lane = source.segments.filter(s => s.width === 4);
  assert.equal(avenue.length, 3); assert.equal(lane.length, 2);
  assert.ok(avenue.every(s => s.major && s.kerbParking && s.speedLimit === 30) && lane.every(s => !s.major && !s.kerbParking && s.speedLimit === 20));
  // Crossings: tile 38 is 5 tiles west of the junction middle, tile 47 is 4 tiles east of it (middle of the tile: + 1 m).
  const west = avenue.find(s => s.b === 'j43:23'), middle = avenue.find(s => s.a === 'j43:23');
  assert.deepEqual(west.crossings, [(38.5 - 0) * TILE]); assert.deepEqual(middle.crossings, [(47.5 - 43) * TILE]);
  // Places on both kerbs, none where the bin stands (tile 60 of the north kerb: 34 m from the junction, heading east or west).
  assert.ok(middle.places.length > 10 && middle.places.some(p => p.side === 'ab') && middle.places.some(p => p.side === 'ba'));
  const north = F.islesTrafficKerbPointV1(F.createIslesTrafficGraphV1(source, calm), middle.id + '>', 10).z < 46 ? 'ab' : 'ba';
  const beside = middle.places.filter(p => p.side === north).map(p => p.at);
  assert.ok(!beside.some(at => { const head = 43 + at / TILE, tail = north === 'ab' ? head - 3 : head + 3; return Math.min(head, tail) < 61 && Math.max(head, tail) > 60; }), 'pas de place sur la poubelle');
  assert.ok(middle.places.filter(p => p.side !== north).length > beside.length);
  assert.ok(lane.every(s => !s.places.length), 'on ne se gare pas dans une ruelle');

  // The graph compiles and carries traffic: nobody runs a red light, nobody touches.
  const graph = F.createIslesTrafficGraphV1(source, calm);
  assert.ok(graph.places.length > 20 && graph.crossings.length === 2);
  let state = F.createIslesTrafficStateV1(graph, calm, 7), through = new Set();
  for (let i = 0; i < 1800; i++) {
    const before = state;
    state = F.stepIslesTrafficV1(state, graph, calm, DT, {target: 14}).state;
    const then = new Map(before.vehicles.map(v => [v.id, v]));
    for (const v of state.vehicles) {
      through.add(v.id);
      const was = then.get(v.id), e = was && graph.edges[was.edge];
      if (e && graph.nodes[e.to].control === 'feux' && was.s <= e.stopLine + 1e-6 && (v.edge !== was.edge || v.s > e.stopLine + 1e-6))
        assert.notEqual(F.islesTrafficLightV1(graph, calm, e.id, before.time), 'rouge', v.id);
    }
  }
  assert.ok(through.size > 20, 'véhicules passés : ' + through.size);
  // Mirrored side: the places change kerb.
  const mirrored = F.islesTrafficGraphFromMapV1({tileMeters: TILE, sample: drawn}, WINDOW, {...rules, keepSide: -rules.keepSide}).segments.find(s => s.id === middle.id);
  assert.equal(mirrored.places.filter(p => p.side === north).length, middle.places.filter(p => p.side !== north).length);
  assert.deepEqual(F.islesTrafficGraphFromMapV1({tileMeters: TILE}, WINDOW, rules), {nodes: [], segments: []}, 'une carte sans tuiles à la demande ne donne rien');
});

test('on the real archipelago the reader finds the grid of Calder and a small town; lanes run on carriageway tiles and places on free kerbs', async () => {
  const archipelago = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8')), living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
  const world = F.createArchipelagoWorldV1(archipelago, 900, living), tile = world.map.tileMeters;
  const windowOn = (site, half) => ({tx0: Math.floor(site.x / tile) - half, tz0: Math.floor(site.z / tile) - half, tx1: Math.floor(site.x / tile) + half, tz1: Math.floor(site.z / tile) + half});
  const downtown = world.sites.find(site => site.id === '4.1'), town = world.sites.find(site => site.stamp === 'town');
  assert.ok(downtown && town);
  for (const [name, site, half, wantsLights] of [['Calder', downtown, 110, true], [town.id, town, 60, false]]) {
    const source = F.islesTrafficGraphFromMapV1(world.map, windowOn(site, half), rules), graph = F.createIslesTrafficGraphV1(source, calm);
    assert.ok(source.segments.length >= 8 && source.nodes.length >= 6, name + ' : ' + source.segments.length + ' segments, ' + source.nodes.length + ' nœuds');
    assert.ok(source.nodes.some(n => n.gate), name + ' : des portes au bord de la fenêtre');
    if (wantsLights) {
      assert.ok(source.nodes.filter(n => n.control === 'feux').length >= 4, name + ' : des carrefours à feux');
      assert.ok(graph.crossings.length >= 8, name + ' : passages piétons lus : ' + graph.crossings.length);
      assert.ok(graph.places.length >= 20, name + ' : places le long des trottoirs : ' + graph.places.length);
    }
    // Every lane, sampled every 4 m outside the junctions, lies on a tile where traffic runs or on a crossing.
    for (const e of graph.edges) for (let s = e.entry + 1; s < e.stopLine - 1; s += 4) {
      const x = e.ax + e.dx * s + graph.side * e.dz * e.offset, z = e.az + e.dz * s - graph.side * e.dx * e.offset;
      const mark = world.map.sample(Math.floor(x / tile), Math.floor(z / tile)).mark;
      assert.ok(mark === 2 || mark === 3 || mark === 4, name + ' : la voie ' + e.id + ' quitte la chaussée à ' + s + ' m (marque ' + mark + ')');
    }
    // A crossing of the graph is a crossing of the map: people may walk there.
    for (const zone of graph.crossings) assert.equal(F.islesCarriagewayV1(world.map, Math.floor(zone.x / tile), Math.floor(zone.z / tile)), false, name + ' : passage ' + zone.id);
    for (const place of graph.places) {
      const read = world.map.sample(Math.floor(place.x / tile), Math.floor(place.z / tile));
      assert.ok(read.mark === 3 && !read.prop, name + ' : place ' + place.id + ' sur ' + read.mark + (read.prop ? ' avec ' + read.prop : ''));
    }
    let state = F.createIslesTrafficStateV1(graph, calm, archipelago.seed);
    const target = Math.max(12, F.islesTrafficTargetV1(graph, calm, 18));
    let moved = 0;
    for (let i = 0; i < 1200; i++) { state = F.stepIslesTrafficV1(state, graph, calm, DT, {target}).state; for (const v of state.vehicles) moved += v.v * DT; }
    assert.ok(state.vehicles.length >= 6 && moved > 3000, name + ' : ' + state.vehicles.length + ' véhicules, ' + Math.round(moved) + ' m parcourus');
  }
});

test('a road on a slant is read from end to end and tied to the junction of the straight streets (ISLES-VIE-B)', () => {
  // The drawn town, plus a road of 4 tiles wide running at 45° from the avenue down to the corner of the window.
  const slanted = (tx, tz) => {
    const along = tx - tz - 20, below = tz >= AVENUE[1] && tz < 80 && tx >= 60;
    if (below && along >= 30 && along < 34) return {kind: 'road', height: 0, mark: 3};
    return drawn(tx, tz);
  };
  const before = F.islesTrafficGraphFromMapV1({tileMeters: TILE, sample: drawn}, WINDOW, rules);
  const source = F.islesTrafficGraphFromMapV1({tileMeters: TILE, sample: slanted}, WINDOW, rules);
  const oblique = source.segments.filter(s => s.street.startsWith('route-oblique'));
  assert.ok(oblique.length >= 1, 'la route oblique est lue');
  assert.equal(source.segments.length - oblique.length, before.segments.length, 'les rues droites ne changent pas');
  for (const segment of oblique) {
    const a = source.nodes.find(n => n.id === segment.a), b = source.nodes.find(n => n.id === segment.b);
    assert.ok(a && b, 'ses deux bouts sont des nœuds');
    assert.ok(Math.abs(a.x - b.x) > 20 && Math.abs(a.z - b.z) > 20, 'elle court en biais');
    assert.ok(segment.width >= 4 && segment.width <= 12);
  }
  // It reaches the edge of the window (a gate), and the road graph compiles and drives vehicles on it.
  assert.ok(oblique.some(s => [s.a, s.b].some(id => source.nodes.find(n => n.id === id)?.gate)));
  const graph = F.createIslesTrafficGraphV1(source, calm);
  let state = F.createIslesTrafficStateV1(graph, calm, 7, {vehicles: 12});
  for (let i = 0; i < 600; i++) state = F.stepIslesTrafficV1(state, graph, calm, DT, {target: 12}).state;
  const lanes = new Set(graph.edges.filter(e => e.street.startsWith('route-oblique')).map(e => e.index));
  assert.ok(lanes.size >= 2, 'deux voies sur la route oblique');
});
