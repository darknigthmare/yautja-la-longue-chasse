import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const terrain = loader.load('app/game/systems/homeworldTerrainV231.ts');
const projection = loader.load('app/game/homeworldTraversalRampProjectionV232.ts');
const ramps = terrain.terrainFeaturesV231().filter(feature => feature.kind === 'ramp');
const affected = ['leviathan-coast-district-1-rampe', 'forbidden-reserve-district-1-rampe', 'ash-marches-district-1-rampe'];

function paintedHeight(mesh, u, v) {
  for (const triangle of mesh.triangles) {
    const [a, b, c] = triangle.map(i => mesh.vertices[i]);
    const denominator = (b.v - c.v) * (a.u - c.u) + (c.u - b.u) * (a.v - c.v);
    const wa = ((b.v - c.v) * (u - c.u) + (c.u - b.u) * (v - c.v)) / denominator;
    const wb = ((c.v - a.v) * (u - c.u) + (a.u - c.u) * (v - c.v)) / denominator;
    const wc = 1 - wa - wb;
    if (Math.min(wa, wb, wc) >= -1e-8) return wa * a.elevation + wb * b.elevation + wc * c.elevation;
  }
  throw Error('Uncovered source coordinate: ' + [u, v]);
}

test('V232: crossed-road ramps follow physical heights, preserving the other 57 ramps and the terrain', () => {
  const before = structuredClone(ramps);
  assert.deepEqual(ramps.filter(f => projection.rampProjectionMeshV232(f)).map(f => f.id), affected);
  for (const id of affected) {
    const feature = ramps.find(f => f.id === id), mesh = projection.rampProjectionMeshV232(feature);
    const a = feature.points[3], b = feature.points[2], d = feature.points[0];
    let maximumError = 0, oldMaximumError = 0;
    // Sample between mesh vertices: this checks rendered surface/actor agreement,
    // not just whether a vertex was assigned its own sampled height.
    for (let row = 1; row < 64; row++) for (let column = 1; column < 64; column++) {
      const u = column / 64, v = row / 64;
      const point = { x: a.x + (b.x - a.x) * u + (d.x - a.x) * v, y: a.y + (b.y - a.y) * u + (d.y - a.y) * v };
      const physical = terrain.sampleTerrainV231(point).elevation;
      const painted = paintedHeight(mesh, .32 + .45 * u, .07 + .86 * v);
      maximumError = Math.max(maximumError, Math.abs(painted - physical));
      oldMaximumError = Math.max(oldMaximumError, Math.abs(feature.elevation * (1 - v) - physical));
    }
    assert.ok(maximumError < 15, id + ' residual height error: ' + maximumError);
    assert.ok(maximumError < oldMaximumError * .4, id + ' should substantially improve the previous affine projection');
    assert.equal(projection.rampProjectionMeshV232(feature), mesh, 'the static mesh is reused');
  }
  assert.deepEqual(ramps, before, 'render planning must not mutate terrain or collision coordinates');
});

test('V232: bounded mesh covers the complete native image, including its margins', () => {
  for (const id of affected) {
    const mesh = projection.rampProjectionMeshV232(ramps.find(f => f.id === id));
    assert.ok(mesh.triangles.length <= projection.RAMP_PROJECTION_TRIANGLE_LIMIT_V232);
    let area = 0;
    for (const triangle of mesh.triangles) {
      const [a, b, c] = triangle.map(i => mesh.vertices[i]);
      const signedArea = ((b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u)) / 2;
      assert.ok(signedArea > 0, 'no reversed or collapsed source triangle');
      area += signedArea;
    }
    assert.ok(Math.abs(area - 1) < 1e-9, id + ' retains the whole source image');
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [.02, .5], [.97, .5], [.5, .02], [.5, .97]])
      assert.ok(Number.isFinite(paintedHeight(mesh, u, v)), 'native margin remains represented');
  }
});

test('V232: corrected ramp textures compose once, then reuse one bounded raster in subsequent frames', () => {
  const original = { Image: globalThis.Image, DOMMatrix: globalThis.DOMMatrix, document: globalThis.document };
  const canvases = [];
  class NativeImage {
    complete = true; naturalWidth = 713; naturalHeight = 1024;
    set src(value) { this.source = value; }
    get src() { return this.source; }
  }
  const canvas = () => {
    const element = { width: 1600, height: 900, dataset: {}, calls: [] };
    const context = new Proxy({ canvas: element, globalAlpha: 1,
      drawImage: (...args) => element.calls.push(args), createPattern: () => ({ setTransform() {} }),
      createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    }, { get: (target, key) => key in target ? target[key] : () => {} });
    element.getContext = () => context; canvases.push(element); return element;
  };
  try {
    globalThis.Image = NativeImage; globalThis.DOMMatrix = class {};
    globalThis.document = { createElement: canvas };
    const localLoader = homeworldSceneSsrV78();
    const world = localLoader.load('app/game/systems/homeworldOpenWorldV225.ts');
    const renderer = localLoader.load('app/game/homeworldTraversalRendererV231.ts');
    const coast = ramps.find(f => f.id === affected[0]), output = canvas();
    const state = { ...world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232 }),
      x: (coast.points[0].x + coast.points[2].x) / 2, y: (coast.points[0].y + coast.points[2].y) / 2 };
    renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    const rasters = canvases.filter(c => c !== output && c.calls.some(args => args[0]?.src?.endsWith('/mountain-ramp.webp')));
    assert.equal(rasters.length, 1);
    const raster = rasters[0], composed = raster.calls.length;
    assert.equal(composed, 52); assert.ok(raster.width <= 1024 && raster.height <= 1024);
    assert.equal(output.calls.filter(args => args[0] === raster).length, 1);
    output.calls.length = 0;
    renderer.drawTraversalWorldV231(output, { ...state, tick: 1 }, { reducedMotion: true });
    assert.equal(raster.calls.length, composed, 'no repeated texture tessellation');
    assert.equal(output.calls.filter(args => args[0] === raster).length, 1, 'one corrected deck draw per frame');
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
