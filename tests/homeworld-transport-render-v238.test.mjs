import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-7, message + ': ' + actual + ' / ' + expected);
const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'),
    renderer: loader.load('app/game/homeworldTraversalRendererV231.ts') };
};
const nativeImages = () => {
  globalThis.Image = class {
    complete = true; naturalWidth = 713; naturalHeight = 1024;
    set src(value) { this.source = value; }
    get src() { return this.source; }
  };
};
function parkedScene(world, modelId = 'sand_skimmer', isMount = false) {
  const start = world.createOpenWorldV225(modelId, { worldVersion: 231, explorationVersion: 232,
    roadNetworkVersion: 237, traversalMobilityVersion: 238, isMount, energy: 79, condition: 83 });
  // Use one real transition only to establish a valid presentation fixture; replay and economy have their own tests.
  const result = world.stepOpenWorldV225(start, { ...idle, toggleMobility: true }).state;
  assert.equal(result.mode, 'foot'); assert.ok(result.mobilityV238.parked);
  return result;
}
const imageCalls = (output, suffix) => output.calls.filter(call => call.kind === 'drawImage' && call.args[0].endsWith(suffix));
const markerCalls = (output, compact) => output.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle === '#86ddd0'
  && call.path.some(command => command.kind === 'rect' && command.args[2] === (compact ? 10 : 18)));

test('V238: absence of the mobility version preserves the three native V237 drawing references', () => {
  const { world, renderer } = modules();
  const fixture = JSON.parse(fs.readFileSync('tests/fixtures/homeworld-transport-render-legacy-v237.json', 'utf8'));
  for (const spec of fixture.cases) withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    nativeImages();
    const state = world.createOpenWorldV225(spec.modelId, { worldVersion: 231, explorationVersion: 232,
      roadNetworkVersion: 237, isMount: spec.isMount });
    delete state.traversalMobilityVersion; delete state.mobilityV238;
    assert.equal(state.x, spec.x); assert.equal(state.y, spec.y);
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    assert.equal(output.dataset.traversalMobilityVersion, 'legacy');
    assert.equal(output.dataset.parkedTransportVisible, 'false');
    assert.equal(canvases.reduce((count, item) => count + item.calls.length, 0), spec.drawCalls, spec.name);
    assert.equal(createHash('sha256').update(JSON.stringify(canvases.map(item => item.calls))).digest('hex'), spec.sha256,
      spec.name + ' remains equal to ' + fixture.baseline);
  });
});

test('V238: the parked native pose keeps its world position and heading while the hunter moves independently', () => {
  for (const [modelId, isMount, suffix] of [['sand_skimmer', false, '/sand-skimmer-traversal.webp'], ['kha_rha', true, '/kha-rha-traversal.webp']]) {
    const { world, renderer } = modules();
    withTraversalCanvasRecorderV237(({ canvas }) => {
      nativeImages();
      const state = parkedScene(world, modelId, isMount), before = structuredClone(state), output = canvas();
      renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
      assert.equal(output.dataset.parkedTransportArt, 'native');
      assert.equal(imageCalls(output, suffix).length, 1, 'one parked transport');
      assert.ok(output.calls.some(call => call.kind === 'drawImage' && call.args[0].includes('/homeworld/v74/youth/')), 'the hunter is drawn separately');
      const first = imageCalls(output, suffix)[0].state.matrix;
      const moved = { ...state, x: state.x + 120, y: state.y + 55, heading: state.heading - 1.4 };
      output.calls.length = 0;
      renderer.drawTraversalWorldV231(output, moved, { reducedMotion: true });
      const second = imageCalls(output, suffix)[0].state.matrix, zoom = 1600 / 1440;
      for (let i = 0; i < 4; i++) close(second[i], first[i], modelId + ' keeps the parked orientation');
      close(second[4] - first[4], -120 * zoom, 'camera translation in X');
      close(second[5] - first[5], -55 * zoom * .8, 'camera translation in Y');
      close(moved.x + (second[4] - 800) / zoom, state.mobilityV238.parked.x, 'unchanged physical parking X');
      close(moved.y + (second[5] - 504) / (zoom * .8), state.mobilityV238.parked.y, 'unchanged physical parking Y');
      assert.deepEqual(state, before, 'rendering does not move or mutate the simulation');
    });
  }
});

test('V238: atlas and minimap mark the physical parked location outside the cached map layer', () => {
  const { world, renderer } = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const state = parkedScene(world), parked = state.mobilityV238.parked, atlas = canvas(960, 720);
    renderer.drawTraversalMapV231(atlas, state);
    const first = markerCalls(atlas, false); assert.equal(first.length, 1);
    close(first[0].state.matrix[4], parked.x / 96000 * 960, 'atlas parking X');
    close(first[0].state.matrix[5], parked.y / 72000 * 720, 'atlas parking Y');
    const base = atlas.calls.find(call => call.kind === 'drawImage').args[0];
    const another = { ...state, mobilityV238: { ...state.mobilityV238, parked: { ...parked, x: parked.x + 1400,
      approach: { ...parked.approach, x: parked.approach.x + 1400 } } } };
    atlas.calls.length = 0; renderer.drawTraversalMapV231(atlas, another);
    assert.equal(atlas.calls.find(call => call.kind === 'drawImage').args[0], base, 'the geographic atlas is reused');
    close(markerCalls(atlas, false)[0].state.matrix[4], (parked.x + 1400) / 96000 * 960, 'the live marker follows the current parked snapshot');
    const output = canvas(); renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const mini = markerCalls(output, true); assert.equal(mini.length, 1);
    close(mini[0].state.matrix[4], 1600 - 190 - 24 + parked.x / 96000 * 190, 'minimap parking X');
    close(mini[0].state.matrix[5], 900 - 142.5 - 155 + parked.y / 72000 * 142.5, 'minimap parking Y');
    assert.equal(output.dataset.parkedTransportX, String(parked.x));
    assert.equal(output.dataset.parkedApproachX, String(parked.approach.x));
  });
});

test('V238: selecting the parked atlas marker returns the boarding approach, without creating an exploration site', () => {
  const { world, renderer } = modules(), state = parkedScene(world), before = structuredClone(state), parked = state.mobilityV238.parked;
  const target = renderer.traversalWaypointAtMapV232(state, parked.x / 96000, parked.y / 72000);
  assert.ok(target); assert.equal(target.transportId, state.modelId); assert.equal(target.siteId, undefined);
  assert.deepEqual({ x: target.x, y: target.y }, parked.approach);
  assert.notDeepEqual({ x: target.x, y: target.y }, { x: parked.x, y: parked.y });
  assert.deepEqual(state, before, 'map selection never moves the actor or changes parked resources');
  const historical = { ...state }; delete historical.traversalMobilityVersion;
  assert.equal(renderer.traversalWaypointAtMapV232(historical, parked.x / 96000, parked.y / 72000)?.transportId, undefined);
});

test('V238: boarding prompts follow the shared action helper and parking markers disappear after remounting', () => {
  const { world, renderer } = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages();
    const state = parkedScene(world), output = canvas(), ready = world.traversalMobilityActionV238(state);
    assert.equal(ready.available, true);
    renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    assert.equal(output.dataset.parkedRemountReady, 'true');
    assert.ok(output.calls.some(call => call.kind === 'fillText' && call.args[0] === 'F · Remonter'));
    const moving = { ...state, speed: 5 }, blocked = world.traversalMobilityActionV238(moving);
    assert.equal(blocked.available, false);
    output.calls.length = 0; renderer.drawTraversalWorldV231(output, moving, { reducedMotion: true });
    assert.equal(output.dataset.parkedRemountReady, 'false');
    assert.ok(output.calls.some(call => call.kind === 'fillText' && call.args[0] === blocked.reason));
    assert.equal(output.calls.some(call => call.kind === 'fillText' && call.args[0] === 'F · Remonter'), false);
    const released = world.stepOpenWorldV225(state, idle).state;
    const remounted = world.stepOpenWorldV225(released, { ...idle, toggleMobility: true }).state;
    assert.equal(remounted.mode, 'vehicle');
    output.calls.length = 0; renderer.drawTraversalWorldV231(output, remounted, { reducedMotion: true });
    assert.equal(output.dataset.parkedTransportVisible, 'false'); assert.equal(output.dataset.parkedTransportArt, 'none');
    assert.equal(markerCalls(output, true).length, 0);
    assert.equal(imageCalls(output, '/sand-skimmer-traversal.webp').length, 1, 'the transport is drawn once, as the active actor');
  });
});
