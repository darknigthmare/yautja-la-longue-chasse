import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { recordedPolylineV237, withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const COLOR = '#9cc9df';
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const close = (a, b) => Math.abs(a - b) < 1e-6;
const samePath = (a, b) => a?.length === b.length && a.every((p, index) => close(p.x, b[index].x) && close(p.y, b[index].y));
const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'),
    renderer: loader.load('app/game/homeworldTraversalRendererV231.ts'),
    network: loader.load('app/game/systems/homeworldRoadNetworkV237.ts'),
    exploration: loader.load('app/game/systems/homeworldExplorationV232.ts') };
};
const nativeImages = () => {
  globalThis.Image = class {
    complete = true; naturalWidth = 713; naturalHeight = 1024;
    set src(value) { this.source = value; }
    get src() { return this.source; }
  };
};
const symbols = output => output.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === COLOR
  && call.path.length === 7 && call.path.at(-1).kind === 'closePath');
const blueRoutes = output => output.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === COLOR
  && recordedPolylineV237(call)?.length > 2);
const finalMarkers = output => output.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === '#eed39a'
  && call.path.length === 1 && call.path[0].kind === 'arc');
const projectAtlas = point => ({ x: point.x / 96000 * 960, y: point.y / 72000 * 720 });
const projectMini = point => ({ x: 1386 + point.x / 96000 * 190, y: 602.5 + point.y / 72000 * 142.5 });
function transferScene(world, modelId = 'sand_skimmer', isMount = false) {
  const state = world.createOpenWorldV225(modelId, { ...versions, isMount });
  const transfer = { x: state.x + 90, y: state.y + 70, label: 'Dépose · rejoindre le sentier', footRoute: [] };
  const waypoint = { x: state.x + 1800, y: state.y + 1200, label: 'Destination finale' };
  transfer.footRoute = [transfer, { x: transfer.x + 420, y: transfer.y - 100 }, waypoint].map(p => ({ x: p.x, y: p.y }));
  const route = [{ x: state.x, y: state.y }, { x: state.x + 60, y: state.y + 20 }, { x: transfer.x, y: transfer.y }];
  return { state, transfer, waypoint, route };
}

test('V239: without a transfer, V238 native foot, vehicle, mount and parked drawing fingerprints remain exact', () => {
  // Captured before renderer edits at f40c3fc9595a28e9b5ee9dbeb7b6247a037aa867.
  const cases = [
    { name: 'foot', modelId: 'foot', isMount: false, drawCalls: 2020, sha256: '4463abf73a4ed9514d3a41816988539a1cefdfbc45c60a307ee6739634570453' },
    { name: 'vehicle', modelId: 'sand_skimmer', isMount: false, drawCalls: 2040, sha256: 'eb711d95b262bffbedebd1c64f380889f5dc92de07e041c6f76857a0592c77b4' },
    { name: 'mount', modelId: 'kha_rha', isMount: true, drawCalls: 2020, sha256: '7919e5d4627548f57c36a2bca91936fe8e510fb7f6fcbc39b89b26c21baf8e3f' },
    { name: 'parked', modelId: 'sand_skimmer', isMount: false, parked: true, drawCalls: 2038, sha256: 'ccd3c4f641792a9cf8c50a5d95fbe577a6dcff6637ef9ab3a966d639dc39b9ce' },
  ];
  for (const spec of cases) withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    nativeImages(); const { world, renderer } = modules();
    let state = world.createOpenWorldV225(spec.modelId, { ...versions, isMount: spec.isMount });
    if (spec.parked) state = world.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    const waypoint = { x: state.x + 700, y: state.y + 500, label: 'Destination finale' };
    const route = [{ x: state.x, y: state.y }, { x: state.x + 300, y: state.y + 200 }, waypoint];
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, waypoint, route,
      nextPassage: { ...route[1], label: 'Prochain passage', distance: 500 } });
    const atlas = canvas(960, 720); renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route);
    assert.equal(canvases.reduce((count, item) => count + item.calls.length, 0), spec.drawCalls, spec.name);
    assert.equal(createHash('sha256').update(JSON.stringify(canvases.map(item => item.calls))).digest('hex'), spec.sha256, spec.name);
    assert.equal(output.dataset.transferWorldVisibleV239, 'false');
  });
});

test('V239: atlas separates the active transport leg, future walking leg, dismount point and final destination', () => {
  const { world, renderer } = modules();
  for (const [modelId, isMount] of [['sand_skimmer', false], ['kha_rha', true]]) withTraversalCanvasRecorderV237(({ canvas }) => {
    const { state, transfer, waypoint, route } = transferScene(world, modelId, isMount), before = structuredClone(state), atlas = canvas(960, 720);
    renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route, transfer);
    const secondary = blueRoutes(atlas); assert.equal(secondary.length, 1);
    assert.ok(samePath(recordedPolylineV237(secondary[0]), transfer.footRoute.map(projectAtlas)), 'full future foot leg');
    assert.ok(secondary[0].state.dash.length > 0);
    const active = atlas.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === '#f3db9f');
    assert.equal(active.length, route.length - 1);
    active.forEach((call, index) => assert.ok(samePath(recordedPolylineV237(call), route.slice(index, index + 2).map(projectAtlas))));
    assert.ok(active.every(call => call.state.lineWidth > secondary[0].state.lineWidth), 'active leg has greater weight');
    assert.ok(atlas.calls.indexOf(secondary[0]) < atlas.calls.indexOf(active[0]), 'the active leg stays readable over a shared segment');
    const marker = symbols(atlas); assert.equal(marker.length, 1);
    assert.ok(close(marker[0].state.matrix[4], projectAtlas(transfer).x));
    assert.ok(close(marker[0].state.matrix[5], projectAtlas(transfer).y));
    const final = finalMarkers(atlas); assert.equal(final.length, 1);
    assert.ok(close(final[0].path[0].args[0], projectAtlas(waypoint).x));
    assert.ok(close(final[0].path[0].args[1], projectAtlas(waypoint).y));
    assert.ok(atlas.calls.some(call => call.kind === 'fillText' && call.args[0] === transfer.label));
    assert.equal(atlas.dataset.roadNetworkMode, isMount ? 'mount' : 'vehicle', 'foot preview does not change current road access');
    assert.deepEqual(state, before, 'a route preview never moves, dismounts or edits resources');
    const base = atlas.calls.find(call => call.kind === 'drawImage').args[0];
    const changed = { ...transfer, x: transfer.x + 600, footRoute: transfer.footRoute.map(p => ({ x: p.x + 600, y: p.y })) };
    atlas.calls.length = 0; renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route, changed);
    assert.equal(atlas.calls.find(call => call.kind === 'drawImage').args[0], base, 'the geographic cache is independent of the live transfer');
    assert.ok(close(symbols(atlas)[0].state.matrix[4], projectAtlas(changed).x));
  });
});

test('V239: world dismount signal uses terrain elevation while the minimap alone draws the secondary walking route', () => {
  const { world, renderer, network, exploration } = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const site = exploration.explorationSitesV232().find(point => network.sampleRoadTerrainV237(point).elevation > 35);
    assert.ok(site, 'an elevated site exercises the shared terrain projection');
    const { state, transfer, waypoint, route } = transferScene(world);
    Object.assign(state, { x: site.x - 180, y: site.y - 110 });
    Object.assign(transfer, { x: site.x, y: site.y, footRoute: [site, { x: site.x + 260, y: site.y + 240 }, waypoint] });
    const nextPassage = { x: state.x + 40, y: state.y + 20, label: 'Passage actuel', distance: 500 };
    const output = canvas(), before = structuredClone(state);
    renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, waypoint, route, nextPassage, transferV239: transfer });
    assert.equal(output.dataset.transferWorldVisibleV239, 'true');
    const zoom = 1600 / 1440, expected = { x: 800 + (transfer.x - state.x) * zoom,
      y: 504 + (transfer.y - state.y) * zoom * .8 - (network.sampleRoadTerrainV237(transfer).elevation - network.sampleRoadTerrainV237(state).elevation) * zoom * .6 };
    const ring = output.calls.find(call => call.kind === 'stroke' && call.state.strokeStyle === COLOR
      && call.path.some(command => command.kind === 'ellipse' && close(command.args[2], 42 * zoom)));
    assert.ok(ring); assert.ok(close(ring.path[0].args[0], expected.x)); assert.ok(close(ring.path[0].args[1], expected.y));
    const secondary = blueRoutes(output); assert.equal(secondary.length, 1, 'no second walking path is painted into the world');
    assert.ok(samePath(recordedPolylineV237(secondary[0]), transfer.footRoute.map(projectMini)));
    assert.ok(secondary[0].state.dash.length > 0);
    assert.ok(symbols(output).some(call => close(call.state.matrix[4], projectMini(transfer).x) && close(call.state.matrix[5], projectMini(transfer).y)));
    assert.equal(output.dataset.nextPassageX, String(nextPassage.x));
    assert.equal(output.dataset.nextPassageY, String(nextPassage.y));
    assert.ok(output.calls.some(call => call.kind === 'fillText' && call.args[0].startsWith('Prochain passage ·')));
    assert.deepEqual(state, before);
  });
});

test('V239: secondary route never paints an unmarked desert corridor into a physical road', () => {
  const { world, renderer, network } = modules();
  const natural = network.roadNetworkRoutesV237().find(route => route.kind === 'unmarked' && route.regions.includes('glass-desert'));
  assert.ok(natural);
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const state = { ...world.createOpenWorldV225('sand_skimmer', versions), ...network.roadNetworkMidpointV237(natural) };
    const transfer = { x: state.x + 50, y: state.y + 50, label: 'Dépose dans le désert', footRoute: natural.points };
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, transferV239: transfer });
    const zoom = 1600 / 1440, projected = natural.points.map(p => ({ x: 800 + (p.x - state.x) * zoom,
      y: 504 + (p.y - state.y) * zoom * .8 - (network.sampleRoadTerrainV237(p).elevation - network.sampleRoadTerrainV237(state).elevation) * zoom * .6 }));
    assert.ok(Number(output.dataset.visibleUnmarkedCorridors) > 0);
    assert.equal(output.calls.some(call => call.kind === 'stroke' && samePath(recordedPolylineV237(call), projected)), false,
      'neither the secondary route nor an approach decal becomes a ground stripe');
    const mini = output.calls.find(call => call.kind === 'stroke' && call.state.strokeStyle === COLOR
      && samePath(recordedPolylineV237(call), natural.points.map(projectMini)));
    assert.ok(mini); assert.ok(mini.state.dash.length > 0, 'the desert preview stays a dashed map overlay');
  });
});

test('V239: after dismounting, removing the transfer leaves the same final destination and the independent parked marker', () => {
  const { world, renderer } = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const { state, transfer, waypoint, route } = transferScene(world), atlas = canvas(960, 720);
    renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route, transfer);
    assert.equal(symbols(atlas).length, 1);
    const walking = world.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
    assert.equal(walking.mode, 'foot'); assert.ok(walking.mobilityV238.parked);
    const footRoute = [{ x: walking.x, y: walking.y }, transfer.footRoute[1], waypoint];
    atlas.calls.length = 0; renderer.drawTraversalMapV231(atlas, walking, waypoint, false, [], footRoute);
    assert.equal(symbols(atlas).length, 0); assert.equal(blueRoutes(atlas).length, 0);
    assert.ok(atlas.calls.some(call => call.kind === 'stroke' && call.state.strokeStyle === '#86ddd0'
      && call.path.some(command => command.kind === 'rect')), 'parked transport remains a different marker');
    assert.equal(atlas.dataset.roadNetworkMode, 'foot');
    const final = finalMarkers(atlas); assert.equal(final.length, 1);
    assert.ok(close(final[0].path[0].args[0], projectAtlas(waypoint).x));
    assert.ok(close(final[0].path[0].args[1], projectAtlas(waypoint).y));
  });
});

test('V239: distant dismount points stay on the map without a floating world label, and route work is bounded', () => {
  const { world, renderer } = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const { state, transfer, waypoint } = transferScene(world), output = canvas();
    const distant = { ...transfer, x: transfer.x + 15000, y: transfer.y + 9000 };
    renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, waypoint, transferV239: distant });
    assert.equal(output.dataset.transferWorldVisibleV239, 'false');
    assert.equal(symbols(output).length, 1, 'only the compact atlas carries the distant dismount symbol');
    assert.equal(output.calls.some(call => call.kind === 'fillText' && call.args[0] === transfer.label), false);
    const atlas = canvas(960, 720), oversized = { ...transfer, footRoute: Array.from({ length: 1025 }, () => ({ x: transfer.x, y: transfer.y })) };
    renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], [], oversized);
    assert.equal(blueRoutes(atlas).length, 0, 'an over-budget preview does not start painting a truncated false route');
    assert.equal(symbols(atlas).length, 1, 'the independently valid dismount point remains visible');
  });
});
