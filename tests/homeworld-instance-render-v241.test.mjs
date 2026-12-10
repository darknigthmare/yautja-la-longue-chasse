import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { recordedPolylineV237, withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'), renderer: loader.load('app/game/homeworldTraversalRendererV231.ts'),
    local: loader.load('app/game/homeworldInstanceRendererV241.ts'), instances: loader.load('app/game/systems/homeworldInstancesV241.ts'),
    assets: loader.load('app/game/homeworldInstanceAssetsV241.ts'), landmarks: loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts'),
    terrain: loader.load('app/game/systems/homeworldTerrainV231.ts') };
};
function nativeImages() {
  const requested = [];
  globalThis.Image = class {
    complete = true; naturalWidth = 512; naturalHeight = 512;
    set src(value) { this.source = value; requested.push(value); this.onload?.(); } get src() { return this.source; }
  };
  return requested;
}
function enter(m, kind = 'cave', region = 'cold-crown') {
  const entrance = m.instances.instanceEntrancesV241().find(item => item.kind === kind && (region ? item.region === region : true));
  const before = m.world.createOpenWorldV225('foot', versions);
  Object.assign(before, { x: entrance.x, y: entrance.y, speed: 0, enemies: {}, patrols: {}, companions: [] });
  const result = m.world.stepOpenWorldV225(before, { ...idle, interact: true });
  const zone = m.instances.activeInstanceZoneV241(result.state);
  assert.equal(zone?.id, entrance.zoneId, 'the renderer fixture enters through the production interaction');
  m.assets.requestInstanceAssetsV241(zone.id, zone.kind);
  return { state: result.state, zone, entrance };
}
const texts = canvas => canvas.calls.filter(call => call.kind === 'fillText').map(call => call.args[0]);

test('V241 render: entering loads only the current pack and draws a separate floor map without exterior actors or geography', () => {
  withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    const requested = nativeImages(), m = modules(), { state, zone } = enter(m), before = structuredClone(state);
    const localRoute = [state, { x: state.x + 100, y: state.y - 100 }], exteriorRoute = [{ x: 48000, y: 31200 }, { x: 72000, y: 7200 }];
    const view = { zoneId: zone.id, waypoint: { ...localRoute[1], label: 'Galerie' }, route: localRoute };
    const output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { route: exteriorRoute, instancesV241: view });
    assert.equal(output.dataset.instanceZoneV241, zone.id); assert.equal(output.dataset.instanceLevelV241, '-1');
    assert.equal(output.dataset.weatherKind, 'interior'); assert.equal(output.dataset.weatherParticles, '0');
    assert.equal(output.dataset.parkedTransportVisible, 'false'); assert.equal(output.dataset.visibleExplorationSites, '0');
    assert.equal(output.dataset.traversalRoutePoints, '0'); assert.equal(output.dataset.instanceRoutePointsV241, '2');
    assert.ok(Number(output.dataset.loadedInstancePiecesV241) > 4); assert.ok(Number(output.dataset.visibleInstancePiecesV241) < 70);
    assert.deepEqual(requested.filter(path => path.includes('/traversal-v23')), [m.assets.INSTANCE_GROUND_TEXTURES_V241.cave], 'only the reused continuous material is loaded, never exterior geography or actors');
    assert.equal(requested.filter(path => path.startsWith(m.assets.INSTANCE_ART_ROOT_V241)).length, 12);
    assert.equal(canvases.length, 1, 'no surface atlas or world-size texture is allocated');
    const atlas = canvas(960, 720); m.renderer.drawTraversalMapV231(atlas, state, null, false, [], exteriorRoute, null, null, view);
    assert.ok(texts(atlas).includes(zone.label)); assert.ok(texts(atlas).includes('Niveau inférieur'));
    assert.equal(atlas.calls.some(call => call.kind === 'drawImage'), false, 'local atlas paints the current collision floor only');
    assert.equal(atlas.dataset.instanceRoutePointsV241, '2'); assert.deepEqual(state, before);
    m.assets.releaseInstanceAssetsV241();
  });
});

test('V241 render: internal floor seams stay open and every visible wall separates floor from void', () => {
  withTraversalCanvasRecorderV237(() => {
    const m = modules();
    for (const meta of m.instances.instanceZoneMetadataV241()) {
      const zone = m.instances.instanceZoneV241(meta.id), boundaries = m.local.instanceBoundarySegmentsV241(zone.floors);
      assert.equal(m.local.instanceBoundarySegmentsV241(zone.floors), boundaries, 'cached per actual floor union');
      assert.ok(boundaries.length >= 4 && boundaries.length <= 60);
      const floorAt = point => zone.floors.some(f => point.x >= f.x && point.x <= f.x + f.width && point.y >= f.y && point.y <= f.y + f.height);
      for (const edge of boundaries) {
        const mid = { x: (edge.a.x + edge.b.x) / 2, y: (edge.a.y + edge.b.y) / 2 };
        assert.equal(floorAt({ x: mid.x + edge.normal.x * .5, y: mid.y + edge.normal.y * .5 }), false, meta.id + ' outside');
        assert.equal(floorAt({ x: mid.x - edge.normal.x * .5, y: mid.y - edge.normal.y * .5 }), true, meta.id + ' inside');
      }
    }
  });
});

test('V241 render: local atlas click matches aspect-preserving projection, snaps portals and refuses walls and surface targets', () => {
  withTraversalCanvasRecorderV237(() => {
    nativeImages(); const m = modules(), { state, zone } = enter(m);
    for (const [width, height] of [[960, 720], [480, 720], [1280, 480]]) {
      const transform = m.local.instanceMapTransformV241(zone, width, height);
      for (const portal of zone.portals) {
        const nx = (transform.x + portal.x * transform.scale) / width, ny = (transform.y + portal.y * transform.scale) / height;
        const selected = m.renderer.traversalInstanceWaypointAtMapV241(state, nx, ny, width, height);
        assert.deepEqual(selected, { x: portal.x, y: portal.y, label: portal.label, zoneId: zone.id, portalId: portal.id });
      }
      assert.equal(m.renderer.traversalInstanceWaypointAtMapV241(state, 0, 0, width, height), null);
    }
    assert.equal(m.renderer.traversalWaypointAtMapV232(state, .5, .5), null);
    assert.equal(m.renderer.traversalInstanceWaypointAtMapV241(state, NaN, .5), null);
    assert.equal(m.renderer.traversalInstanceWaypointAtMapV241(state, .5, .5, 0, 720), null);
    m.assets.releaseInstanceAssetsV241();
  });
});

test('V241 render: moving to the lower floor changes the plan and suppresses a stale previous-floor route', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), { state, zone } = enter(m);
    const descent = zone.portals.find(portal => portal.kind === 'stairs-down');
    const ready = m.world.stepOpenWorldV225({ ...state, x: descent.x, y: descent.y, speed: 0 }, idle).state;
    const result = m.world.stepOpenWorldV225(ready, { ...idle, interact: true });
    const lower = m.instances.activeInstanceZoneV241(result.state); assert.equal(lower.level, -2);
    m.assets.requestInstanceAssetsV241(lower.id, lower.kind);
    const oldView = { zoneId: zone.id, route: [state, descent], waypoint: { ...descent, label: descent.label } };
    const atlas = canvas(960, 720); m.renderer.drawTraversalMapV231(atlas, result.state, null, false, [], [], null, null, oldView);
    assert.equal(atlas.dataset.instanceRoutePointsV241, '0'); assert.ok(texts(atlas).includes(lower.label));
    assert.ok(texts(atlas).includes('Niveau supérieur')); assert.ok(!texts(atlas).includes('Niveau inférieur'));
    assert.ok(!atlas.calls.some(call => call.kind === 'stroke' && call.state.strokeStyle === '#eed6a0' && recordedPolylineV237(call)?.length > 1));
    assert.notEqual(lower.layout, zone.layout); m.assets.releaseInstanceAssetsV241();
  });
});

test('V241 render: exterior settlements and cave thresholds draw several native pieces and atlas clicks lead to their true entrances', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), state = m.world.createOpenWorldV225('foot', versions);
    const assemblies = m.landmarks.homeworldLandmarkAssembliesV241();
    for (const kind of ['cave', 'clan-hall', 'capital']) {
      const assembly = assemblies.find(item => item.kind === kind);
      Object.assign(state, { x: assembly.entrance.x, y: assembly.entrance.y + 250, speed: 0 });
      const output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
      assert.ok(Number(output.dataset.visibleLandmarkAssembliesV241) >= 1);
      assert.ok(Number(output.dataset.loadedLandmarkPiecesV241) >= 7, kind);
      const draws = output.calls.filter(call => call.kind === 'drawImage' && call.args[0].startsWith?.(m.assets.INSTANCE_ART_ROOT_V241));
      assert.ok(new Set(draws.map(call => call.args[0])).size >= 5, 'independent constituent sprites, not one whole building');
      const selected = m.renderer.traversalWaypointAtMapV232(state, assembly.entrance.x / 96000, assembly.entrance.y / 72000);
      assert.equal(selected.x, assembly.entrance.x); assert.equal(selected.y, assembly.entrance.y); assert.ok(selected.label.includes(assembly.label));
    }
    const atlas = canvas(960, 720); m.renderer.drawTraversalMapV231(atlas, state);
    assert.ok(atlas.calls.filter(call => call.kind === 'fillRect' && call.state.fillStyle === '#cbb68b').length > 50);
  });
});

test('V241 render: vertical boundary faces have area and an incomplete or failed pack never reveals the exterior world', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const requested = [];
    globalThis.Image = class {
      complete = false; naturalWidth = 0; naturalHeight = 0;
      set src(value) { this.source = value; requested.push(this); } get src() { return this.source; }
    };
    const m = modules(), { state, zone } = enter(m);
    assert.equal(m.assets.instanceAssetsStateV241().status, 'loading');
    const view = { zoneId: 'another-level', waypoint: { x: 48000, y: 31200, label: 'Extérieur' }, route: [{ x: 48000, y: 31200 }, state] };
    for (const phase of ['loading', 'error']) {
      if (phase === 'error') requested[0].onerror();
      const output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { instancesV241: view });
      assert.equal(output.dataset.instanceZoneV241, zone.id); assert.equal(output.dataset.instanceAssetStatusV241, phase);
      assert.equal(output.dataset.instanceRoutePointsV241, '0'); assert.equal(output.dataset.weatherKind, 'interior');
      assert.equal(output.dataset.visibleLandmarkAssembliesV241, '0');
      assert.equal(output.calls.some(call => call.kind === 'drawImage'), false, 'no surface map or previously loaded sprite is reused');
      const faces = output.calls.filter(call => call.kind === 'fill' && call.state.fillStyle === zone.palette.wall);
      assert.ok(faces.length >= 2);
      for (const face of faces) {
        const points = face.path.filter(command => command.kind === 'moveTo' || command.kind === 'lineTo').map(command => command.args);
        const area = Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p[0] * q[1] - p[1] * q[0]; }, 0)) / 2;
        assert.ok(area > 1, 'every wall face is a polygon, including north/south oriented boundaries');
      }
    }
    m.assets.releaseInstanceAssetsV241();
  });
});

test('V241 render: architecture bounds oversized scenery without moving or hiding an uncovered collision foot', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), state = m.world.createOpenWorldV225('foot', versions);
    const assemblies = m.landmarks.homeworldLandmarkAssembliesV241(), village = assemblies.find(a => a.kind === 'clan-hall' && a.region === 'glass-desert');
    Object.assign(state, village.entrance);
    const crystal = m.terrain.terrainDetailsInCellV231(133, 99).find(detail => detail.id === 'v231-133:99-3');
    assert.ok(crystal, 'the crystal observed in the native village recipe is a real procedural detail');
    const original = structuredClone(crystal), originalWidth = Math.max(65, crystal.radius * 3.2) * crystal.scale;
    const decoration = { ...crystal, width: originalWidth, height: originalWidth, pivotY: .75 };
    const limited = m.renderer.traversalDecorClearanceV241(state, decoration);
    assert.deepEqual(limited, { hidden: false, limited: true, width: crystal.radius * 2 });
    const before = structuredClone(state), output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { reducedMotion: true });
    assert.ok(Number(output.dataset.boundedTerrainPropsV241) > 0);
    const zoom = 1600 / 1440, project = p => ({ x: (p.x - state.x) * zoom + 800, y: (p.y - state.y) * zoom * .8 + 900 * .56 });
    const foot = project(crystal), close = (a, b) => Math.abs(a - b) < 1e-5;
    const actual = output.calls.find(call => call.kind === 'drawImage' && call.args[0].endsWith?.('/glass-spire-cluster.webp')
      && close(call.args[1] + call.args[3] / 2, foot.x) && close(call.args[2] + call.args[4] * .75, foot.y));
    assert.ok(actual, 'the same physical foot remains visible'); assert.ok(close(actual.args[3], 2 * crystal.radius * zoom));
    assert.deepEqual(crystal, original); assert.deepEqual(state, before);
    const legacy = { ...state, instancesVersion: undefined, instancesV241: undefined };
    assert.deepEqual(m.renderer.traversalDecorClearanceV241(legacy, decoration), { hidden: false, limited: false, width: originalWidth });
    const older = canvas(); m.renderer.drawTraversalWorldV231(older, legacy, { reducedMotion: true });
    const oldDraw = older.calls.find(call => call.kind === 'drawImage' && call.args[0].endsWith?.('/glass-spire-cluster.webp')
      && close(call.args[1] + call.args[3] / 2, foot.x) && close(call.args[2] + call.args[4] * .75, foot.y));
    assert.ok(oldDraw); assert.ok(close(oldDraw.args[3], originalWidth * zoom));
    const solid = village.pieces.find(piece => piece.assetId === 'gate-left'), rect = m.landmarks.landmarkPieceFootprintV241(solid);
    const covered = { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2, radius: 10, elevation: 0, width: 130, height: 190, pivotY: .75 };
    assert.equal(m.renderer.traversalDecorClearanceV241(state, covered).hidden, true, 'full suppression requires a fully covered circle');
    assert.equal(m.renderer.traversalDecorClearanceV241(state, { ...covered, x: rect.right - 5 }).hidden, false, 'a partially exposed obstacle cannot become invisible');
    for (const assembly of assemblies) {
      const point = { ...assembly.entrance, radius: 20, elevation: 0, width: 250, height: 375, pivotY: .75 };
      const result = m.renderer.traversalDecorClearanceV241(state, point);
      assert.equal(result.hidden, false, assembly.id + ' keeps the threshold open');
      assert.equal(result.limited, true, assembly.id + ' reserves the visible threshold');
    }
  });
});
