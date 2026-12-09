import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { recordedPolylineV237, withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'),
    network: loader.load('app/game/systems/homeworldRoadNetworkV237.ts'),
    terrain: loader.load('app/game/systems/homeworldTerrainV231.ts'),
    projection: loader.load('app/game/homeworldTraversalRampProjectionV232.ts'),
    renderer: loader.load('app/game/homeworldTraversalRendererV231.ts') };
};
const close = (a, b) => Math.abs(a - b) < 1e-5;
const samePath = (a, b) => a?.length === b.length && a.every((p, index) => close(p.x, b[index].x) && close(p.y, b[index].y));
const projectedRoad = (route, state, sample) => route.points.map(p => ({
  x: (p.x - state.x) * (1600 / 1440) + 800,
  y: (p.y - state.y) * (1600 / 1440) * .8 - (sample(p).elevation - sample(state).elevation) * (1600 / 1440) * .6 + 504,
}));

test('V237: journeys without a road version retain recorded V225/V231 Canvas commands', () => {
  const { world, renderer } = modules();
  const fixture = JSON.parse(fs.readFileSync('tests/fixtures/homeworld-road-render-legacy-v236.json', 'utf8'));
  for (const spec of fixture.cases) withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: spec.worldVersion, explorationVersion: spec.explorationVersion }), x: spec.x, y: spec.y };
    delete state.roadNetworkVersion;
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    assert.equal(output.dataset.roadNetworkVersion, 'legacy');
    assert.equal(canvases.reduce((sum, item) => sum + item.calls.length, 0), spec.drawCalls, spec.name);
    assert.equal(createHash('sha256').update(JSON.stringify(canvases.map(item => item.calls))).digest('hex'), spec.sha256,
      spec.name + ' remains equal to baseline ' + fixture.baseline);
  });
});

test('V237: an unmarked corridor has no ground stroke, including legacy site approaches; selected atlas guidance stays dashed', () => {
  const { world, network, renderer } = modules();
  const route = network.roadNetworkRoutesV237().find(r => r.kind === 'unmarked'
    && network.roadNetworkAtV237(network.roadNetworkMidpointV237(r))?.kind === 'unmarked');
  assert.ok(route);
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 }),
      ...network.roadNetworkMidpointV237(route) };
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const expected = projectedRoad(route, state, network.sampleRoadTerrainV237);
    assert.ok(Number(output.dataset.visibleUnmarkedCorridors) >= 1);
    assert.equal(output.calls.some(call => call.kind === 'stroke' && samePath(recordedPolylineV237(call), expected)), false,
      route.id + ' must not acquire either a V237 road decal or a historical approach stripe');
    const atlas = canvas(960, 720);
    renderer.drawTraversalMapV231(atlas, state, null, false, [], route.points);
    const guidance = atlas.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === '#f3db9f');
    assert.ok(guidance.length > 0);
    assert.ok(guidance.every(call => call.state.dash.length > 0), 'natural-corridor guidance remains a dashed sensor overlay');
  });
});

test('V237: world road widths follow the physical lanes and clearly distinguish vehicle, mount and foot passages', () => {
  const { world, network, renderer } = modules();
  const widths = {};
  for (const kind of ['vehicle-road', 'foot-trail', 'mount-pass']) withTraversalCanvasRecorderV237(({ canvas }) => {
    const route = network.roadNetworkRoutesV237().find(r => r.kind === kind && (kind !== 'vehicle-road' || r.role === 'radial'));
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 }),
      ...network.roadNetworkMidpointV237(route) };
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const expected = projectedRoad(route, state, network.sampleRoadTerrainV237);
    const strokes = output.calls.filter(call => call.kind === 'stroke' && samePath(recordedPolylineV237(call), expected));
    assert.ok(strokes.length > 0, 'visible physical surface for ' + kind);
    widths[kind] = Math.max(...strokes.map(call => call.state.lineWidth)) / (1600 / 1440);
    assert.ok(close(widths[kind], route.width), 'surface envelope agrees with collision width for ' + kind);
    if (kind !== 'vehicle-road') {
      assert.ok(strokes.every(call => call.state.dash.length === 0), 'foot and mount paths have no dashed centre stripe');
      assert.ok(output.calls.some(call => call.kind === 'fill' && typeof call.state.fillStyle === 'object'
        && call.path.length > route.points.length * 4), 'a textured irregular ground ribbon replaces the narrow road stripe');
    }
  });
  assert.ok(widths['vehicle-road'] >= widths['foot-trail'] * 4);
  assert.ok(widths['mount-pass'] >= widths['foot-trail'] * 1.5);
});

test('V237: small deterministic road materials are composed once and reused on following frames', () => {
  const { world, network, renderer } = modules();
  const route = network.roadNetworkRoutesV237().find(r => r.kind === 'foot-trail');
  withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 }),
      ...network.roadNetworkMidpointV237(route) };
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const materials = canvases.filter(item => item.width === 128 && item.height === 128);
    assert.ok(materials.length >= 1 && materials.length <= 3, 'only visible surface classes need material tiles');
    const calls = materials.map(item => item.calls.length);
    renderer.drawTraversalWorldV231(output, { ...state, tick: state.tick + 1, x: state.x + 1 }, { reducedMotion: true });
    assert.deepEqual(canvases.filter(item => item.width === 128 && item.height === 128), materials, 'camera motion does not allocate new noise tiles');
    assert.deepEqual(materials.map(item => item.calls.length), calls, 'no material painting work repeats during the next frame');
  });
});

test('V237: atlas cache separates mode and road version; incompatible passages carry closure marks', () => {
  const { world, renderer } = modules();
  withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    const foot = world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 });
    const vehicle = world.createOpenWorldV225('sand_skimmer', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 });
    const render = state => { const output = canvas(960, 720); renderer.drawTraversalMapV231(output, state); return output.calls.find(call => call.kind === 'drawImage').args[0]; };
    const footMap = render(foot), vehicleMap = render(vehicle), repeated = render(foot);
    const old = { ...foot }; delete old.roadNetworkVersion;
    const legacy = render(old);
    assert.notEqual(footMap, vehicleMap, 'access markings are keyed by actual transport mode');
    assert.notEqual(legacy, footMap, 'old journeys cannot reuse the new network atlas');
    assert.equal(repeated, footMap, 'unchanged atlas layers are reused');
    const marks = key => canvases[Number(key.split(':')[1])].calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === '#df9a85').length;
    assert.equal(marks(footMap), 10, 'the ten mount-only shortcuts are unavailable on foot');
    assert.equal(marks(vehicleMap), 20, 'a vehicle cannot take either exclusive passage class');
  });
});

test('V237: nearby exclusive entrances explain the restriction in the world view', () => {
  const { world, network, renderer } = modules();
  for (const [kind, label] of [['foot-trail', 'À pied uniquement'], ['mount-pass', 'Monture uniquement']]) {
    const route = network.roadNetworkRoutesV237().find(r => r.kind === kind);
    withTraversalCanvasRecorderV237(({ canvas }) => {
      const state = { ...world.createOpenWorldV225('sand_skimmer', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237 }), ...route.points[0] };
      const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
      assert.ok(Number(output.dataset.visibleRoadAccessMarkers) >= 1);
      assert.ok(output.calls.some(call => call.kind === 'fillText' && call.args[0] === label && call.state.fillStyle === '#f0ab93'),
        'an incompatible vehicle sees a readable restriction before entering ' + kind);
    });
  }
});

function paintedRampHeight(mesh, u, v) {
  for (const triangle of mesh.triangles) {
    const [a, b, c] = triangle.map(index => mesh.vertices[index]);
    const denominator = (b.v - c.v) * (a.u - c.u) + (c.u - b.u) * (a.v - c.v);
    const wa = ((b.v - c.v) * (u - c.u) + (c.u - b.u) * (v - c.v)) / denominator;
    const wb = ((c.v - a.v) * (u - c.u) + (a.u - c.u) * (v - c.v)) / denominator;
    const wc = 1 - wa - wb;
    if (Math.min(wa, wb, wc) >= -1e-8) return wa * a.elevation + wb * b.elevation + wc * c.elevation;
  }
  throw Error('Uncovered ramp texture coordinate');
}

test('V237: the sixty ramp textures follow the versioned physical ground between mesh vertices', () => {
  const { network, terrain, projection } = modules();
  const ramps = terrain.terrainFeaturesV231().filter(feature => feature.kind === 'ramp');
  assert.equal(ramps.length, 60);
  for (const feature of ramps) {
    const historical = projection.rampProjectionMeshV232(feature);
    const mesh = projection.rampProjectionMeshV232(feature, network.sampleRoadTerrainV237);
    assert.ok(mesh, feature.id);
    assert.notEqual(mesh, historical, 'a versioned sampler has its own cached mesh');
    assert.equal(projection.rampProjectionMeshV232(feature), historical, 'new sampling never replaces the historical cache');
    assert.ok(mesh.triangles.length <= projection.RAMP_PROJECTION_TRIANGLE_LIMIT_V237);
    const a = feature.points[3], b = feature.points[2], d = feature.points[0];
    let maximumError = 0;
    for (let row = 1; row < 32; row++) for (let column = 1; column < 32; column++) {
      const u = column / 32, v = row / 32;
      const point = { x: a.x + (b.x - a.x) * u + (d.x - a.x) * v, y: a.y + (b.y - a.y) * u + (d.y - a.y) * v };
      const physical = network.sampleRoadTerrainV237(point).elevation;
      maximumError = Math.max(maximumError, Math.abs(paintedRampHeight(mesh, .32 + .45 * u, .07 + .86 * v) - physical));
    }
    assert.ok(maximumError < 15, feature.id + ' vertical residual: ' + maximumError);
  }
});

test('V237: switching road versions cannot reuse a raster composed for an older ramp profile', () => {
  withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    globalThis.Image = class {
      complete = true; naturalWidth = 713; naturalHeight = 1024;
      set src(value) { this.source = value; }
      get src() { return this.source; }
    };
    const { world, terrain, renderer } = modules();
    const ramp = terrain.terrainFeaturesV231().find(f => f.id === 'leviathan-coast-district-1-rampe');
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232 }),
      x: (ramp.points[0].x + ramp.points[2].x) / 2, y: (ramp.points[0].y + ramp.points[2].y) / 2 };
    const output = canvas();
    const rasters = () => canvases.filter(c => c !== output && c.calls.some(call => call.kind === 'drawImage' && call.args[0].endsWith('/mountain-ramp.webp')));
    renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const before = rasters(); assert.equal(before.length, 1);
    output.calls.length = 0;
    renderer.drawTraversalWorldV231(output, { ...state, roadNetworkVersion: 237 }, { reducedMotion: true });
    const after = rasters(); assert.equal(after.length, 2);
    const newest = after[1];
    assert.ok(output.calls.some(call => call.kind === 'drawImage' && call.args[0] === 'canvas:' + newest.id));
    assert.equal(output.calls.some(call => call.kind === 'drawImage' && call.args[0] === 'canvas:' + before[0].id), false);
    assert.ok(newest.width <= 1024 && newest.height <= 1024, 'the denser mesh still composes into one bounded raster');
  });
});
