import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTrafficRoadV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const R = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesTrafficV1.json', 'utf8')).road;
/** The same rules without random accidents, for the scenarios that count on a traffic that flows. */
const calm = {...rules, accidents: {...rules.accidents, perVehicleHour: 0}};
const DT = rules.stepSeconds, GAP = rules.minGapMeters, BLOCK = 100, SEED = 20261213, TINY = 1e-6;
const CROSS = rules.crossings.halfDepthMeters;

/** A grid of streets `cols` × `rows`, a block of 100 m, a crossing 12 m from each junction and kerb places in the middle of each block. */
function grid(cols, rows, control, more = {}) {
  const nodes = [], segments = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push({id: c + ':' + r, x: c * BLOCK, z: r * BLOCK, control});
  const street = (id, a, b, name) => segments.push({id, a, b, street: name, width: 12, speedLimit: 30, kerbParking: true, crossings: [12, BLOCK - 12],
    places: [30, 36, 42, 48, 54, 60, 66].flatMap(at => [{at, side: 'ab'}, {at, side: 'ba'}]), ...more});
  for (let r = 0; r < rows; r++) for (let c = 0; c + 1 < cols; c++) street('h' + c + ':' + r, c + ':' + r, (c + 1) + ':' + r, 'rue ' + r);
  for (let c = 0; c < cols; c++) for (let r = 0; r + 1 < rows; r++) street('v' + c + ':' + r, c + ':' + r, c + ':' + (r + 1), 'avenue ' + c);
  return {nodes, segments};
}
const compile = (source, with_ = calm) => R.createIslesTrafficGraphV1(source, with_);
/** Runs `seconds` of traffic one step at a time; `watch(before, after, events)` sees every step. */
function run(state, graph, with_, seconds, input, watch) {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const given = typeof input === 'function' ? input(state) : input;
    const out = R.stepIslesTrafficV1(state, graph, with_, DT, given);
    watch?.(state, out.state, out.events, given);
    state = out.state;
  }
  return state;
}
/** Lanes of a state, front vehicle first. */
function lanesOf(state, graph) {
  const lanes = graph.edges.map(() => []);
  for (const v of state.vehicles) lanes[v.edge].push(v);
  for (const lane of lanes) lane.sort((a, b) => b.s - a.s);
  return lanes;
}
/** No vehicle touches the one ahead: in its lane, and across the junction on the lane it enters. */
function assertNoContact(state, graph, label) {
  const lanes = lanesOf(state, graph);
  lanes.forEach((lane, index) => {
    for (let i = 1; i < lane.length; i++) {
      const room = lane[i - 1].s - lane[i - 1].length - lane[i].s;
      assert.ok(room >= GAP - TINY, label + ' : ' + lane[i].id + ' à ' + room.toFixed(3) + ' m de ' + lane[i - 1].id);
    }
    const front = lane[0];
    if (!front || front.next < 0) return;
    const ahead = lanes[front.next].at(-1);
    // A vehicle that turns in from another street still has its tail in the junction: the junction rule keeps them apart.
    if (ahead && ahead !== front && (ahead.s - ahead.length >= 0 || ahead.from === index)) {
      const room = graph.edges[index].length - front.s + ahead.s - ahead.length;
      assert.ok(room >= GAP - TINY, label + ' : ' + front.id + ' à ' + room.toFixed(3) + ' m de ' + ahead.id + ' au carrefour');
    }
  });
}

test('graph: one lane each way on the right of the street, stop lines before the junctions, places kept off crossings and junctions', () => {
  const source = grid(3, 3, 'feux');
  source.segments[0].places.push({at: 13, side: 'ab'}, {at: 4, side: 'ab'}, {at: BLOCK - 3, side: 'ba'});
  source.segments[0].busStops = [{id: 'arret', at: 80, side: 'ab'}];
  source.segments[0].places.push({at: 78, side: 'ab'});
  const graph = compile(source);
  assert.equal(graph.edges.length, source.segments.length * 2);
  assert.equal(graph.droppedPlaces, 5, 'sur le passage, dans le carrefour (deux fois), à l’arrêt de bus (celle ajoutée et celle qui s’y trouvait)');
  assert.ok(Math.abs(graph.laneKm - source.segments.length * 2 * BLOCK / 1000) < 1e-9);
  for (const e of graph.edges) {
    assert.ok(e.stopLine < e.length && e.stopLine > e.entry, e.id);
    assert.equal(graph.edges[e.reverse].reverse, e.index);
    for (const c of e.crossings) assert.ok(c.line < c.at - CROSS && c.line >= 0, e.id);
    // The right of a driver, y up, as islesTransportV1 keeps it: x - cos(yaw), z + sin(yaw) (keepSide -1 of the data).
    const yaw = Math.atan2(e.dx, e.dz), kerb = R.islesTrafficKerbPointV1(graph, e.id, 50);
    const dx = kerb.x - (e.ax + e.dx * 50), dz = kerb.z - (e.az + e.dz * 50);
    assert.ok(Math.abs(dx + Math.cos(yaw) * e.width / 2) < 1e-9 && Math.abs(dz - Math.sin(yaw) * e.width / 2) < 1e-9, e.id);
  }
  for (const p of graph.places) {
    const e = graph.edges[p.edge];
    assert.ok(p.at >= e.entry + calm.parking.noParkingNearJunctionMeters && p.at <= e.stopLine - calm.parking.noParkingNearJunctionMeters, p.id);
    for (const c of e.crossings) assert.ok(Math.abs(c.at - p.at) >= CROSS + calm.parking.noParkingNearCrossingMeters, p.id);
  }
  // A mirrored side puts every kerb on the other hand.
  const mirrored = compile(source, {...calm, keepSide: -calm.keepSide}), e = graph.edges[0], m = mirrored.edges[0];
  assert.ok(Math.abs(R.islesTrafficKerbPointV1(graph, e.id, 50).z + R.islesTrafficKerbPointV1(mirrored, m.id, 50).z - 2 * e.az) < 1e-9);
  assert.throws(() => compile({nodes: [{id: 'a', x: 0, z: 0}], segments: [{id: 's', a: 'a', b: 'z'}]}), /carrefours/);
});

test('lights: two phases never open together, an all-red clearance, an amber sized on the speed, a green wave along each street, heads in line', () => {
  const graph = compile(grid(4, 3, 'feux')), S = calm.signals;
  const node = graph.nodes.find(n => n.id === '1:1'), ins = node.ins.map(i => graph.edges[i]);
  assert.equal(ins.length, 4);
  let allRed = 0, greenSeen = new Set();
  for (let t = 0; t < S.cycleSeconds * 2; t += 0.25) {
    const lights = ins.map(e => R.islesTrafficLightV1(graph, calm, e.id, t));
    ins.forEach((e, i) => ins.forEach((f, j) => {
      if (e.group === f.group) assert.equal(lights[i], lights[j], 'deux feux face à face montrent la même couleur');
      else assert.ok(lights[i] === 'rouge' || lights[j] === 'rouge', 'deux rues qui se croisent ne passent jamais ensemble (t=' + t + ')');
    }));
    if (lights.every(l => l === 'rouge')) allRed += 0.25;
    lights.forEach((l, i) => { if (l === 'vert') greenSeen.add(ins[i].group); });
  }
  assert.equal(greenSeen.size, 2, 'chaque axe a son vert');
  assert.ok(Math.abs(allRed - 2 * 2 * S.allRedSeconds) <= 1, 'rouge intégral entre deux phases : ' + allRed);
  assert.ok(node.amber >= S.amberSeconds && node.amber >= 30 / 3.6 / (2 * S.comfortBrake) + S.amberMarginSeconds - 1e-9);
  assert.ok(Math.abs(node.green + node.amber + S.allRedSeconds - S.cycleSeconds / 2) < 1e-9);
  // Green wave: along a street, each light turns green as late as the wave takes to come from the one before.
  const mod = (a, n) => ((a % n) + n) % n;
  for (let c = 0; c + 1 < 4; c++) {
    const a = graph.nodes.find(n => n.id === c + ':1'), b = graph.nodes.find(n => n.id === (c + 1) + ':1');
    assert.ok(Math.abs(mod(b.offset - a.offset, S.cycleSeconds) - mod(BLOCK / S.waveSpeed, S.cycleSeconds)) < 1e-9, 'rue 1, feu ' + c);
  }
  // A faster road gets a longer amber, and a cycle too short for it is refused.
  const fast = compile(grid(3, 3, 'feux', {speedLimit: 70}));
  assert.ok(fast.nodes.find(n => n.id === '1:1').amber > node.amber);
  assert.throws(() => compile(grid(3, 3, 'feux'), {...calm, signals: {...S, cycleSeconds: 8}}), /Cycle de feux/);
  // Heads: one per approach, at the stop line, on the kerb; those of a street stand on the same line of kerb.
  const heads = R.islesTrafficSignalsV1(graph, calm, 12), east = heads.filter(h => /^h\d:1>$/.test(h.edge));
  assert.equal(heads.length, graph.nodes.filter(n => n.control === 'feux').reduce((sum, n) => sum + n.ins.length, 0));
  assert.ok(east.length >= 2 && east.every(h => Math.abs(h.z - east[0].z) < 1e-9 && Math.abs(Math.abs(h.z - BLOCK) - (6 + S.headSetbackMeters)) < 1e-9), 'têtes alignées le long de la rue');
  for (const h of heads) if (h.walk) assert.equal(h.light, 'rouge', 'le piéton passe quand les voitures de la branche ont le rouge');
  assert.ok(heads.some(h => h.walk) && heads.some(h => h.light === 'vert'));
});

test('no vehicle passes a stop line on red, and none touches the one ahead, in ten minutes of a city grid with lights', () => {
  const graph = compile(grid(4, 4, 'feux'));
  let state = R.createIslesTrafficStateV1(graph, calm, SEED, {vehicles: 45});
  assert.ok(state.vehicles.length >= 40, 'véhicules placés : ' + state.vehicles.length);
  let passed = 0, onAmber = 0, stoppedAtRed = 0, travelled = 0;
  state = run(state, graph, calm, 600, {}, (before, after) => {
    const then = new Map(before.vehicles.map(v => [v.id, v]));
    for (const v of after.vehicles) {
      const was = then.get(v.id);
      if (!was) continue;
      const e = graph.edges[was.edge], node = graph.nodes[e.to];
      travelled += v.edge === was.edge ? v.s - was.s : e.length - was.s + v.s;
      if (node.control !== 'feux' || was.s > e.stopLine + TINY) continue;
      const light = R.islesTrafficLightV1(graph, calm, e.id, before.time);
      if (v.edge !== was.edge || v.s > e.stopLine + TINY) {
        assert.notEqual(light, 'rouge', v.id + ' franchit la ligne au rouge (t=' + before.time.toFixed(1) + ')');
        passed++; if (light === 'orange') onAmber++;
      } else if (light === 'rouge' && v.v === 0 && e.stopLine - v.s < 1) stoppedAtRed++;
    }
    assertNoContact(after, graph, 't=' + after.time.toFixed(1));
  });
  assert.ok(passed > 150, 'lignes franchies : ' + passed);
  assert.ok(stoppedAtRed > 100, 'des véhicules attendent au rouge, à la ligne');
  assert.ok(onAmber < passed / 5, 'l’orange reste l’exception : ' + onAmber + ' / ' + passed);
  assert.ok(travelled / state.vehicles.length > 1200, 'la circulation avance : ' + Math.round(travelled / state.vehicles.length) + ' m par véhicule');
  assert.ok(state.vehicles.every(v => v.idle < 90), 'personne ne reste bloqué');
});

test('junctions without lights: priority to the right and give way never bring two vehicles together, and nobody waits for ever', () => {
  for (const control of ['droite', 'cedez']) {
    const source = grid(4, 4, control);
    for (const seg of source.segments) if (seg.id.startsWith('h')) seg.major = true;
    const graph = compile(source);
    let state = R.createIslesTrafficStateV1(graph, calm, SEED + 1, {vehicles: 40}), travelled = 0, nearest = Infinity;
    state = run(state, graph, calm, 400, {}, (before, after) => {
      assertNoContact(after, graph, control + ' t=' + after.time.toFixed(1));
      const views = R.islesTrafficViewV1({...after, parked: {}}, graph, calm);
      for (let i = 0; i < views.length; i++) for (let j = i + 1; j < views.length; j++) nearest = Math.min(nearest, Math.hypot(views[i].x - views[j].x, views[i].z - views[j].z));
      for (const v of after.vehicles) travelled += v.v * DT;
    });
    assert.ok(nearest > 1.5, control + ' : deux véhicules à ' + nearest.toFixed(2) + ' m l’un de l’autre');
    assert.ok(travelled / state.vehicles.length > 900, control + ' : ' + Math.round(travelled / state.vehicles.length) + ' m par véhicule');
    assert.ok(state.vehicles.every(v => v.idle < 60), control + ' : personne ne reste bloqué');
  }
});

test('give way: on the minor road a vehicle lets the traffic of the major road pass', () => {
  // A crossroads: a major road west to east with a stream of vehicles, a minor road from the south.
  const source = {nodes: [{id: 'w', x: -300, z: 0, gate: true}, {id: 'c', x: 0, z: 0, control: 'cedez'}, {id: 'e', x: 300, z: 0, gate: true}, {id: 's', x: 0, z: 150}, {id: 'n', x: 0, z: -150, gate: true}],
    segments: [{id: 'west', a: 'w', b: 'c', major: true, oneWay: true}, {id: 'east', a: 'c', b: 'e', major: true, oneWay: true}, {id: 'south', a: 's', b: 'c', oneWay: true}, {id: 'north', a: 'c', b: 'n', oneWay: true}]};
  const graph = compile(source), minor = graph.edges.find(e => e.id === 'south>'), major = graph.edges.find(e => e.id === 'west>');
  const car = (id, edge, s, v) => ({id, type: 'voiture', length: 4.4, edge: edge.index, s, v, next: graph.nodes[edge.to].outs.find(o => graph.edges[o].id === (edge === minor ? 'north>' : 'east>')),
    from: -1, wait: 0, idle: 0, hold: 0, target: -1, busy: 0, crash: null, siren: false, route: null, honked: false, hard: false, braking: false});
  const stream = [0, 1, 2, 3, 4].map(i => car('m' + i, major, major.stopLine - 20 - i * 25, 8));
  let state = {time: 0, seed: 1, serial: 0, vehicles: [car('minor', minor, minor.stopLine - 30, 8), ...stream], parked: {}, accidents: []};
  let enteredAt = null, majorsLeft = 0, hardBrakes = 0;
  run(state, graph, calm, 60, {}, (before, after, events) => {
    hardBrakes += events.filter(e => e.type === 'freinage-urgence').length;
    const me = after.vehicles.find(v => v.id === 'minor'), was = before.vehicles.find(v => v.id === 'minor');
    if (enteredAt === null && was && was.edge === minor.index && (!me || me.edge !== minor.index || me.s > minor.stopLine + TINY)) {
      enteredAt = before.time;
      majorsLeft = before.vehicles.filter(v => v.edge === major.index && v.s <= major.stopLine).length;
    }
  });
  assert.ok(enteredAt !== null, 'le véhicule de la route secondaire finit par passer');
  assert.equal(majorsLeft, 0, 'il laisse passer toute la file de la route prioritaire');
  assert.equal(hardBrakes, 0, 'personne ne pile');
});

test('an engaged pedestrian has priority: no vehicle crosses the line of an occupied crossing, and the traffic starts again after', () => {
  const graph = compile(grid(3, 3, 'feux'));
  let state = R.createIslesTrafficStateV1(graph, calm, SEED + 2, {vehicles: 30});
  const zones = graph.crossings, walkers = new Map();
  let engaged = 0, waited = 0, refused = 0, step = 0;
  state = run(state, graph, calm, 420, current => {
    // Every 2 s a pedestrian wants to cross somewhere; he steps down only when the road lets him, then walks 8 s across.
    if (step++ % 20 === 0) {
      const zone = zones[(step * 7) % zones.length];
      if (R.islesTrafficMayWalkV1(current, graph, calm, zone.id).free) walkers.set(zone.id, current.time + 8); else refused++;
    }
    for (const [id, until] of walkers) if (current.time >= until) walkers.delete(id);
    return {pedestrians: [...walkers.keys()].map(id => { const z = zones.find(item => item.id === id); return {x: z.x + z.dz * 2, z: z.z - z.dx * 2}; })};
  }, (before, after) => {
    const then = new Map(before.vehicles.map(v => [v.id, v]));
    for (const v of after.vehicles) {
      const was = then.get(v.id);
      if (!was) continue;
      // The crossings the vehicle meets during the step: on its lane, and on the next one when it changes lane.
      const checks = graph.edges[was.edge].crossings.map(c => ({c, from: was.s, to: v.edge === was.edge ? v.s : Infinity}));
      if (v.edge !== was.edge) for (const c of graph.edges[v.edge].crossings) checks.push({c, from: -1, to: v.s});
      for (const {c, from, to} of checks) {
        if (!walkers.has(c.id) || from > c.line + TINY) continue;
        assert.ok(to <= c.line + TINY, v.id + ' s’engage sur le passage ' + c.id + ' occupé (t=' + before.time.toFixed(1) + ')');
        if (v.v === 0 && c.line - to < 1 && to >= 0) waited++;
      }
    }
    engaged += walkers.size ? 1 : 0;
    assertNoContact(after, graph, 't=' + after.time.toFixed(1));
  });
  assert.ok(engaged > 1000 && waited > 50, 'des véhicules attendent devant un passage occupé : ' + waited);
  assert.ok(refused > 0, 'un piéton ne descend pas du trottoir devant une voiture qui ne peut plus s’arrêter');
  assert.ok(state.vehicles.every(v => v.idle < 90), 'la circulation repart');

  // Even a pedestrian who steps out without looking is never run over by a vehicle that has not reached the line.
  const lone = compile({nodes: [{id: 'a', x: 0, z: 0}, {id: 'b', x: 200, z: 0}], segments: [{id: 'rue', a: 'a', b: 'b', crossings: [100]}]});
  const e = lone.edges[0], c = e.crossings[0];
  let solo = {time: 0, seed: 1, serial: 0, vehicles: [{id: 'x', type: 'voiture', length: 4.4, edge: 0, s: c.line - 4, v: 8, next: 1, from: -1, wait: 0, idle: 0, hold: 0, target: -1, busy: 0, crash: null,
    siren: false, route: null, honked: false, hard: false, braking: false}], parked: {}, accidents: []};
  assert.equal(R.islesTrafficMayWalkV1(solo, lone, calm, c.id).free, false);
  const squeals = [];
  solo = run(solo, lone, calm, 5, {pedestrians: [{x: 100, z: 1}]}, (b, a, events) => squeals.push(...events));
  assert.ok(solo.vehicles[0].s <= c.line + TINY && solo.vehicles[0].v === 0);
  assert.ok(squeals.some(ev => ev.type === 'freinage-urgence' && ev.vehicle === 'x'), 'le freinage d’urgence est signalé');
  solo = run(solo, lone, calm, 6, {});
  assert.ok(solo.vehicles[0].s > c.at + CROSS, 'il repart une fois le piéton passé');
});

test('parking: vehicles take real places with a manoeuvre, never two in one place, and pull out when the lane is free', () => {
  const eager = {...calm, parking: {...calm.parking, seekChance: 0.6, dwellSeconds: [20, 60], initialOccupancy: 0.5}};
  const source = grid(3, 3, 'droite');
  source.segments[0].places.push({at: 50, side: 'ab', kind: 'parking', capacity: 5});
  const graph = compile(source, eager);
  let state = R.createIslesTrafficStateV1(graph, eager, SEED + 3, {vehicles: 25});
  const startParked = Object.values(state.parked).flat().length, total = startParked + state.vehicles.length;
  assert.ok(startParked > graph.places.length * 0.3 && startParked < graph.places.length, 'places occupées au départ : ' + startParked);
  let parkedEvents = 0, leftEvents = 0, manoeuvres = 0;
  state = run(state, graph, eager, 300, {}, (before, after, events) => {
    parkedEvents += events.filter(e => e.type === 'stationne').length; leftEvents += events.filter(e => e.type === 'depart').length;
    for (const place of graph.places) assert.ok((after.parked[place.id]?.length ?? 0) <= place.capacity, place.id);
    for (const v of after.vehicles) if (v.busy > 0) { manoeuvres++; assert.equal(v.v, 0); assert.ok(Math.abs(graph.places[v.target].at - v.s) <= 1.2, 'la manœuvre se fait devant la place'); }
    const ids = [...after.vehicles.map(v => v.id), ...Object.values(after.parked).flat().map(p => p.id)];
    assert.equal(new Set(ids).size, ids.length, 'un véhicule est sur la chaussée ou garé, jamais les deux');
    assert.equal(ids.length, total, 'aucun véhicule ne se perd');
    assertNoContact(after, graph, 't=' + after.time.toFixed(1));
  });
  assert.ok(parkedEvents > 10 && leftEvents > 10 && manoeuvres > 100, parkedEvents + ' stationnements, ' + leftEvents + ' départs');
  const views = R.islesTrafficViewV1(state, graph, eager), parked = views.filter(v => v.parked);
  assert.ok(parked.length > 0 && parked.every(v => v.speed === 0));
  for (const view of parked.slice(0, 20)) {
    const lane = R.islesTrafficNearestLaneV1(graph, view.x, view.z, 12);
    assert.ok(lane && lane.across > 1.5, 'un véhicule garé est hors de la voie de circulation');
  }
});

test('accident: the lane is cut, a queue forms, the emergency vehicle comes by the road, then the tow gives the lane back', () => {
  const source = grid(3, 3, 'droite');
  source.nodes.find(n => n.id === '2:2').service = 'secours';
  const graph = compile(source);
  let state = R.createIslesTrafficStateV1(graph, calm, SEED + 4, {vehicles: 30});
  state = run(state, graph, calm, 20, {});
  const victim = state.vehicles.find(v => v.v > 3 && v.from < 0 && v.s < graph.edges[v.edge].stopLine - 20);
  const hit = R.islesTrafficCrashV1(state, graph, calm, victim.id, true);
  assert.deepEqual(hit.events.map(e => e.type), ['accident', 'appel-secours']);
  assert.ok(hit.events[0].text.length > 0 && hit.events[0].serious);
  const accident = hit.state.accidents[0], order = [], during = [];
  let sirens = 0, entered = 0;
  state = run(hit.state, graph, calm, calm.accidents.callSeconds + calm.accidents.maxResponseSeconds + calm.accidents.interventionSeconds + calm.accidents.towSeconds + 30, {}, (before, after, events) => {
    for (const e of events) if (e.id === accident.id) order.push(e.type);
    if (after.accidents.length) {
      const wreck = after.vehicles.find(v => v.id === victim.id);
      assert.ok(wreck && wreck.v === 0 && wreck.s === victim.s, 'l’épave ne bouge pas');
      during.push(after.vehicles.filter(v => v.edge === accident.edge && !v.crash && v.v < 0.1 && v.s < accident.at).length);
      // Those who were elsewhere when the street was cut do not turn into it any more.
      const then = new Map(before.vehicles.map(v => [v.id, v]));
      for (const v of after.vehicles) if (v.edge === accident.edge && then.get(v.id)?.edge !== accident.edge && !v.siren && then.has(v.id) && before.time > hit.state.time + 15) entered++;
    }
    sirens += after.vehicles.some(v => v.siren && !v.crash) ? 1 : 0;
    assertNoContact(after, graph, 't=' + after.time.toFixed(1));
  });
  assert.deepEqual(order.filter(t => t !== 'bouchon'), ['secours-en-route', 'secours-sur-place', 'depannage', 'voie-degagee']);
  assert.ok(sirens > 20, 'un véhicule de secours roule vers l’accident');
  assert.equal(entered, 0, 'la rue coupée est évitée');
  assert.equal(state.accidents.length, 0);
  assert.ok(!state.vehicles.some(v => v.id === victim.id), 'l’épave est enlevée');
  assert.ok(state.vehicles.every(v => !v.crash && !v.siren));
  assert.ok(R.islesTrafficViewV1(hit.state, graph, calm).find(v => v.id === victim.id).hazard, 'feux de détresse');

  // A fender-bender on a busy one-way street: report on the spot, queue and horns behind, and everybody leaves after.
  const line = compile({nodes: [{id: 'a', x: 0, z: 0, gate: true}, {id: 'b', x: 400, z: 0, gate: true}], segments: [{id: 'rue', a: 'a', b: 'b', oneWay: true}]});
  let jam = run(R.createIslesTrafficStateV1(line, calm, 5), line, calm, 60, {target: 8});
  const lead = [...jam.vehicles].sort((p, q) => q.s - p.s)[0];
  const bump = R.islesTrafficCrashV1(jam, line, calm, lead.id, false);
  const seen = new Set(bump.events.map(e => e.type));
  jam = run(bump.state, line, calm, calm.accidents.constatSeconds + 5, {target: 8}, (b, a, events) => { for (const e of events) seen.add(e.type); assertNoContact(a, line, 'constat'); });
  for (const type of ['accident', 'bouchon', 'klaxon', 'voie-degagee']) assert.ok(seen.has(type), type);
  assert.ok(!seen.has('secours-en-route'), 'un simple constat n’appelle pas les secours');
  jam = run(jam, line, calm, 40, {target: 8});
  assert.ok(jam.vehicles.some(v => v.v > 5), 'la file repart');

  // Random accidents happen at the rate of the data, from the seed alone.
  const risky = {...rules, accidents: {...rules.accidents, perVehicleHour: 30}};
  let count = 0;
  run(R.createIslesTrafficStateV1(graph, risky, SEED, {vehicles: 30}), graph, risky, 120, {}, (b, a, events) => { count += events.filter(e => e.type === 'accident').length; });
  assert.ok(count >= 3, 'accidents tirés au sort : ' + count);
});

test('gates, weather and density: vehicles come in and go out, bad weather slows the traffic and lengthens the distances', () => {
  const source = {nodes: [{id: 'a', x: 0, z: 0, gate: true}, {id: 'b', x: 600, z: 0, gate: true}], segments: [{id: 'route', a: 'a', b: 'b', speedLimit: 70}]};
  const graph = compile(source);
  const measure = weather => {
    const state = R.createIslesTrafficStateV1(graph, calm, 9); let speed = 0, samples = 0, gapSum = 0, gaps = 0;
    const ids = new Set();
    run(state, graph, calm, 240, {target: 10, weather}, (b, after) => {
      assert.ok(after.vehicles.length <= 10);
      for (const v of after.vehicles) { ids.add(v.id); if (v.s > 150 && v.s < 450) { speed += v.v; samples++; } }
      if (after.time > 120) lanesOf(after, graph).forEach(lane => { for (let i = 1; i < lane.length; i++) if (lane[i].v > 5) { gapSum += (lane[i - 1].s - lane[i - 1].length - lane[i].s) / lane[i].v; gaps++; } });
      assertNoContact(after, graph, String(weather));
    });
    return {speed: speed / samples, through: ids.size, headway: gapSum / Math.max(1, gaps), gaps};
  };
  const clear = measure('clair'), snow = measure('neige');
  assert.ok(clear.through > 12, 'des véhicules entrent et sortent par les portes : ' + clear.through);
  assert.ok(clear.speed > 12 && clear.speed <= 70 / 3.6 * 1.1 + 1e-9, 'vitesse par temps clair : ' + clear.speed.toFixed(1));
  assert.ok(snow.speed < clear.speed * 0.7, 'la neige ralentit : ' + snow.speed.toFixed(1));
  assert.ok(snow.gaps === 0 || clear.gaps === 0 || snow.headway > clear.headway, 'distances de sécurité plus longues sur la neige');
  // Density by the hour: a rush at 8 h and at 18 h, almost nobody at 3 h, never above the ceiling.
  const town = compile(grid(3, 3, 'feux')), at = hour => R.islesTrafficTargetV1(town, calm, hour);
  assert.ok(at(8) > at(12) && at(18) > at(12) && at(3) < at(12) / 4, [at(3), at(8), at(12), at(18)].join(' '));
  assert.equal(R.islesTrafficTargetV1(compile(grid(8, 8, 'feux')), calm, 8), calm.density.maxVehicles);
});

test('timetable vehicles: a bus is held at a red light, behind a queue and before an engaged crossing; it is an obstacle for the cars behind', () => {
  const graph = compile(grid(3, 3, 'feux')), e = graph.edges.find(item => item.id === 'h0:1>'), S = calm.signals;
  let red = 0; while (R.islesTrafficLightV1(graph, calm, e.id, red) !== 'rouge') red += 0.5;
  let green = red; while (R.islesTrafficLightV1(graph, calm, e.id, green) !== 'vert') green += 0.5;
  const yaw = Math.atan2(e.dx, e.dz), right = 1.75;
  const bus = (at, speed) => ({id: 'B1#1', x: e.ax + e.dx * at + Math.cos(yaw) * right, z: e.az + e.dz * at - Math.sin(yaw) * right, yaw, length: 12, speed});
  const empty = time => ({time, seed: 1, serial: 0, vehicles: [], parked: {}, accidents: []});
  assert.deepEqual(R.islesTrafficHoldsV1(empty(red), graph, calm, [bus(e.stopLine - 8, 2)]), {'B1#1': 'stop'});
  assert.deepEqual(R.islesTrafficHoldsV1(empty(green + 1), graph, calm, [bus(e.stopLine - 8, 2)]), {});
  assert.deepEqual(R.islesTrafficHoldsV1(empty(red), graph, calm, [bus(40, 2)]), {}, 'loin du feu, le bus roule encore');
  const zone = graph.crossings.find(c => c.id === e.crossings[1].id);
  assert.deepEqual(R.islesTrafficHoldsV1(empty(green + 1), graph, calm, [bus(e.crossings[1].line - 9, 2)], [{x: zone.x, z: zone.z}]), {'B1#1': 'stop'});
  // A car behind a stopped bus stops behind it.
  const car = {id: 'c', type: 'voiture', length: 4.4, edge: e.index, s: 20, v: 8, next: graph.nodes[e.to].outs[0], from: -1, wait: 0, idle: 0, hold: 0, target: -1, busy: 0, crash: null, siren: false,
    route: null, honked: false, hard: false, braking: false};
  let state = {...empty(green + 1), vehicles: [car]};
  state = run(state, graph, calm, 15, {obstacles: [bus(60, 0)]});
  assert.ok(state.vehicles[0].v === 0 && state.vehicles[0].s <= 60 - 6 - GAP + TINY && state.vehicles[0].s > 45, 'arrêt derrière le bus : ' + state.vehicles[0].s.toFixed(1));
  assert.ok(S.cycleSeconds > 0);
});

test('deterministic and pure: same seed and same steps give the same traffic, the state given is left untouched, and a step of any length is safe', () => {
  const graph = compile(grid(3, 3, 'feux'), rules);
  const start = R.createIslesTrafficStateV1(graph, rules, SEED, {vehicles: 25}), frozen = JSON.stringify(start);
  const a = run(start, graph, rules, 60, {target: 25}), b = run(start, graph, rules, 60, {target: 25});
  assert.equal(JSON.stringify(start), frozen);
  assert.deepEqual(a, b);
  assert.notDeepEqual(run(R.createIslesTrafficStateV1(graph, rules, SEED + 9, {vehicles: 25}), graph, rules, 60, {}).vehicles.map(v => v.s), a.vehicles.map(v => v.s));
  // Frames of uneven length (a slow frame, a fast one): still no contact, still no red light run.
  let state = start;
  const frames = [0.016, 0.033, 0.25, 0.008, 0.1, 0.5, 0.02];
  for (let i = 0; i < 3000; i++) {
    const before = state;
    state = R.stepIslesTrafficV1(state, graph, calm, frames[i % frames.length]).state;
    assertNoContact(state, graph, 'pas ' + i);
    assert.ok(state.time - before.time <= frames[i % frames.length] + 1e-9);
  }
  assert.ok(JSON.parse(JSON.stringify(state)).vehicles.length === state.vehicles.length, 'l’état se sauvegarde tel quel');
});
