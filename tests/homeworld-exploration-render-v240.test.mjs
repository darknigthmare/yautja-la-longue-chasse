import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { recordedPolylineV237, withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238 };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const close = (a, b) => Math.abs(a - b) < 1e-6;
const atlasPoint = p => ({ x: p.x / 100, y: p.y / 100 });
const feedbackColors = { camp: '#b8d7a2', vista: '#a4ded2', cache: '#f0ce8b', archive: '#cbc2e1' };
const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'),
    renderer: loader.load('app/game/homeworldTraversalRendererV231.ts'),
    knowledge: loader.load('app/game/systems/homeworldExplorationKnowledgeV240.ts'),
    exploration: loader.load('app/game/systems/homeworldExplorationV232.ts'),
    terrain: loader.load('app/game/systems/homeworldTerrainV231.ts'),
    network: loader.load('app/game/systems/homeworldRoadNetworkV237.ts') };
};
const nativeImages = () => {
  globalThis.Image = class {
    complete = true; naturalWidth = 713; naturalHeight = 1024;
    set src(value) { this.source = value; } get src() { return this.source; }
  };
};
const contours = output => output.calls.filter(call => call.kind === 'stroke' && call.state.strokeStyle.startsWith?.('#a7c7b1')
  && call.path.length === 1 && call.path[0].kind === 'ellipse');
const feedbackCalls = (output, kind) => output.calls.filter(call => call.state.strokeStyle === feedbackColors[kind]
  || call.kind === 'fillText' && call.state.fillStyle === feedbackColors[kind]);
function acceptedSite(m, kind, region = 'cold-crown') {
  const site = m.exploration.explorationSitesV232(region).find(site => site.kind === kind);
  const before = { ...m.world.createOpenWorldV225('foot', versions), x: site.x, y: site.y, speed: 0, enemies: {}, patrols: {}, companions: [] };
  const step = m.world.stepOpenWorldV225(before, { ...idle, interact: true });
  const feedback = m.knowledge.explorationFeedbackV240(before, step.state, step.events);
  assert.equal(feedback?.siteId, site.id, 'the feedback comes from a real accepted production step');
  return { site, before, state: step.state, feedback, knowledge: m.knowledge.explorationKnowledgeV240(step.state) };
}

test('V240: absent exploration presentation retains exact V239 native vehicle and mount drawings with both route legs', () => {
  // Captured at a12fa440dbeac14e3651873a1c0970ef12bb6803 before V240 renderer edits.
  const cases = [
    { modelId: 'sand_skimmer', isMount: false, calls: 2532, sha256: 'c7385613483f4fb97a0a5de5d50f0ad30b9b849182ca0ad8321de9b01851274a' },
    { modelId: 'kha_rha', isMount: true, calls: 2512, sha256: 'de0b9af8cf22095923e155f2c689a3d029e28cc8d7693c496e45cffc0cac1bb0' },
  ];
  for (const spec of cases) withTraversalCanvasRecorderV237(({ canvas, canvases }) => {
    nativeImages(); const m = modules();
    const state = m.world.createOpenWorldV225(spec.modelId, { ...versions, isMount: spec.isMount });
    const site = m.exploration.explorationSitesV232('ash-marches').find(site => site.kind === 'vista');
    Object.assign(state, { x: site.x - 160, y: site.y - 80, tick: 270 });
    const waypoint = { x: site.x + 1800, y: site.y + 1200, label: 'Destination finale' };
    const transfer = { x: site.x, y: site.y, label: 'Dépose · rejoindre le sentier',
      footRoute: [site, { x: site.x + 420, y: site.y - 100 }, waypoint].map(p => ({ x: p.x, y: p.y })) };
    const route = [{ x: state.x, y: state.y }, { x: site.x - 60, y: site.y - 20 }, { x: site.x, y: site.y }], known = [site.id];
    const output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, waypoint, route,
      knownDiscoveries: known, transferV239: transfer, nextPassage: { ...transfer, label: 'Dépose', distance: 180 } });
    m.renderer.drawTraversalMapV231(canvas(960, 720), state, waypoint, false, known, route, transfer);
    assert.equal(canvases.reduce((count, item) => count + item.calls.length, 0), spec.calls);
    assert.equal(createHash('sha256').update(JSON.stringify(canvases.map(item => item.calls))).digest('hex'), spec.sha256);
    assert.equal(output.dataset.explorationPresentationVersion, 'legacy');
    assert.equal(output.dataset.explorationFeedbackVisibleV240, 'false');
  });
});

test('V240: an accepted lookout adds real sector bounds and approaches outside the base cache, below both V239 legs', () => {
  const m = modules(), accepted = acceptedSite(m, 'vista', 'ash-marches');
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const atlas = canvas(960, 720), { state, site, knowledge } = accepted, before = structuredClone(state);
    const waypoint = { x: site.x + 1600, y: site.y + 1000, label: 'Destination finale' };
    const transfer = { x: site.x + 300, y: site.y + 80, label: 'Dépose', footRoute: [site, { x: site.x + 400, y: site.y + 900 }, waypoint] };
    const route = [site, { x: site.x + 160, y: site.y + 50 }, transfer];
    m.renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route, transfer);
    const base = atlas.calls.find(call => call.kind === 'drawImage').args[0]; assert.equal(contours(atlas).length, 0);
    atlas.calls.length = 0;
    m.renderer.drawTraversalMapV231(atlas, state, waypoint, false, [], route, transfer, { knowledge, focusRegion: site.region });
    assert.equal(atlas.calls.find(call => call.kind === 'drawImage').args[0], base, 'surveying does not duplicate or invalidate geography');
    const districts = m.terrain.regionDistrictsV231(site.region), rings = contours(atlas); assert.equal(rings.length, 6);
    for (const [index, district] of districts.entries()) {
      const expected = atlasPoint(district.center), args = rings[index].path[0].args;
      assert.ok(close(args[0], expected.x) && close(args[1], expected.y));
      assert.ok(close(args[2], district.radius / 100) && close(args[3], district.radius / 100));
      const approach = atlasPoint(m.terrain.terrainDistrictApproachV231(district));
      assert.ok(atlas.calls.some(call => call.kind === 'stroke' && call.state.strokeStyle === '#b5d7b6'
        && recordedPolylineV237(call)?.some(p => close(p.x, approach.x) && close(p.y, approach.y))), 'existing entrance, not an invented path');
    }
    const future = atlas.calls.findIndex(call => call.kind === 'stroke' && call.state.strokeStyle === '#9cc9df' && recordedPolylineV237(call)?.length === 3);
    const active = atlas.calls.findIndex(call => call.kind === 'stroke' && call.state.strokeStyle === '#f3db9f');
    assert.ok(atlas.calls.indexOf(rings.at(-1)) < future && future < active, 'both navigation legs stay in the foreground');
    assert.equal(atlas.calls.slice(2, future).some(call => call.kind === 'fillRect' || call.kind === 'fill'), false, 'survey adds no opaque map mask');
    assert.equal(atlas.dataset.chartedDistrictsV240, '6'); assert.equal(atlas.dataset.exploredSites, '1');
    assert.equal(knowledge.sites.filter(site => site.status === 'recorded').length, 1, 'nearby sector sites remain unexplored');
    assert.deepEqual(state, before);
  });
});

test('V240: a complete campaign remains bounded to six focused atlas labels and leaves the minimap without sector text', () => {
  const m = modules(), state = m.world.createOpenWorldV225('foot', versions);
  const knowledge = m.knowledge.explorationKnowledgeV240(state, m.exploration.explorationSitesV232().map(site => site.id));
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const atlas = canvas(960, 720), focusRegion = 'glass-desert', districts = m.terrain.regionDistrictsV231();
    m.renderer.drawTraversalMapV231(atlas, state, null, false, [], [], null, { knowledge, focusRegion });
    assert.equal(contours(atlas).length, 60); assert.equal(atlas.dataset.chartedDistrictsV240, '60');
    const names = new Set(districts.map(d => d.name)), labels = atlas.calls.filter(call => call.kind === 'fillText' && names.has(call.args[0]));
    assert.equal(labels.length, 6); assert.deepEqual(new Set(labels.map(call => call.args[0])), new Set(m.terrain.regionDistrictsV231(focusRegion).map(d => d.name)));
    assert.ok(labels.every(call => call.args[1] >= 8 && call.args[1] <= 952 && call.args[2] >= 5 && call.args[2] <= 682));
    const mini = canvas(190, 142.5); m.renderer.drawTraversalMapV231(mini, state, null, true, [], [], null, { knowledge, focusRegion });
    assert.equal(contours(mini).length, 60);
    assert.equal(mini.calls.some(call => call.kind === 'fillText' && names.has(call.args[0])), false);
    assert.equal(mini.dataset.exploredSites, '60'); assert.deepEqual(state.discovered, []); assert.deepEqual(state.exploration.surveyedDistricts, []);
  });
});

test('V240: four functions have distinct silhouettes and consistent statuses and prompts without changing interaction availability', () => {
  const m = modules(), state = m.world.createOpenWorldV225('foot', versions);
  const sites = m.exploration.explorationSitesV232('cold-crown'), byKind = Object.fromEntries(['camp', 'vista', 'cache', 'archive'].map(kind => [kind, sites.find(site => site.kind === kind)]));
  state.discovered = [byKind.camp.id, byKind.cache.id]; state.exploration.restedSites = [byKind.camp.id];
  const knowledge = m.knowledge.explorationKnowledgeV240(state, [byKind.archive.id]);
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const atlas = canvas(960, 720); m.renderer.drawTraversalMapV231(atlas, state, null, false, [], [], null, { knowledge });
    const colors = { camp: '#a9aaa0', vista: '#c1cbbf', cache: '#e5c789', archive: '#94c9b0' }, shapes = [];
    for (const kind of Object.keys(byKind)) {
      const p = atlasPoint(byKind[kind]), color = colors[kind];
      const body = atlas.calls.find(call => call.kind === 'stroke' && call.state.strokeStyle === color
        && close(call.state.matrix[4], p.x) && close(call.state.matrix[5], p.y) && call.path.at(-1)?.kind === 'closePath');
      assert.ok(body, kind); shapes.push(JSON.stringify(body.path.map(command => [command.kind, command.args])));
      assert.equal(body.state.fillStyle, kind === 'vista' ? '#14251f' : color);
    }
    assert.equal(new Set(shapes).size, 4, 'function is not conveyed by colour alone');
    const site = byKind.archive, nearby = { ...state, x: site.x, y: site.y, speed: 0 };
    const historical = m.renderer.traversalInteractionHintV232(nearby), shown = m.renderer.traversalInteractionHintV232(nearby, knowledge);
    assert.equal(shown.action, 'Relire la mémoire'); assert.equal(shown.visited, true); assert.equal(historical.visited, false);
    assert.equal(shown.ready, historical.ready); assert.equal(shown.reason, historical.reason); assert.equal(shown.distance, historical.distance);
    const blockedState = { ...nearby, speed: 20 }, blocked = m.renderer.traversalInteractionHintV232(blockedState);
    const shownBlocked = m.renderer.traversalInteractionHintV232(blockedState, knowledge);
    assert.equal(shownBlocked.ready, false); assert.equal(shownBlocked.reason, blocked.reason);
  });
});

test('V240: accepted feedback for every function is terrain-anchored, simulation-timed and static with reduced motion', () => {
  const m = modules();
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages();
    for (const kind of ['camp', 'vista', 'cache', 'archive']) {
      const accepted = acceptedSite(m, kind), { site, knowledge, feedback } = accepted;
      const state = { ...accepted.state, x: site.x - 180, y: site.y - 250 }, original = structuredClone(state);
      const draw = (tick, reducedMotion) => {
        const output = canvas(); m.renderer.drawTraversalWorldV231(output, { ...state, tick }, { reducedMotion, explorationV240: { knowledge, feedback } }); return output;
      };
      const output = draw(state.tick, true), later = draw(state.tick + 60, true);
      assert.equal(output.dataset.explorationFeedbackVisibleV240, 'true'); assert.equal(output.dataset.explorationFeedbackSiteV240, site.id);
      const zoom = 1600 / 1440, expected = { x: 800 + (site.x - state.x) * zoom,
        y: 504 + (site.y - state.y) * zoom * .8 - (m.network.sampleRoadTerrainV237(site).elevation - m.network.sampleRoadTerrainV237(state).elevation) * zoom * .6 };
      const ring = feedbackCalls(output, kind).find(call => call.kind === 'stroke' && call.path.length === 1 && call.path[0].kind === 'ellipse');
      assert.ok(ring); assert.ok(close(ring.path[0].args[0], expected.x) && close(ring.path[0].args[1], expected.y));
      assert.ok(output.calls.some(call => call.kind === 'fillText' && call.args[0] === m.knowledge.explorationFeedbackLabelV240(feedback, knowledge)));
      assert.deepEqual(feedbackCalls(output, kind), feedbackCalls(later, kind), 'reduced motion is static throughout the accepted signal');
      const moving = draw(state.tick + 60, false), movingRing = feedbackCalls(moving, kind).find(call => call.kind === 'stroke' && call.path.length === 1 && call.path[0].kind === 'ellipse');
      assert.ok(movingRing.path[0].args[2] > ring.path[0].args[2], 'the small normal-motion pulse advances only with simulation ticks');
      const expired = draw(state.tick + m.knowledge.EXPLORATION_FEEDBACK_TICKS_V240, true);
      assert.equal(expired.dataset.explorationFeedbackVisibleV240, 'false'); assert.equal(feedbackCalls(expired, kind).length, 0);
      assert.deepEqual(state, original);
    }
  });
});

test('V240: absent, future and distant feedback never creates a local confirmation or new physical route', () => {
  const m = modules(), accepted = acceptedSite(m, 'vista', 'glass-desert');
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const { state, feedback, knowledge } = accepted;
    for (const [snapshot, signal] of [[state, null], [state, { ...feedback, tick: state.tick + 1 }],
      [{ ...state, x: 48000, y: 36000 }, feedback]]) {
      const output = canvas(); m.renderer.drawTraversalWorldV231(output, snapshot, { reducedMotion: true, explorationV240: { knowledge, feedback: signal } });
      assert.equal(output.dataset.explorationFeedbackVisibleV240, 'false'); assert.equal(feedbackCalls(output, 'vista').length, 0);
      assert.equal(output.dataset.chartedDistrictsV240, '6', 'knowledge survives without replaying a confirmation');
    }
    const output = canvas(); m.renderer.drawTraversalWorldV231(output, state, { reducedMotion: true, explorationV240: { knowledge } });
    assert.ok(Number(output.dataset.visibleUnmarkedCorridors) > 0);
    assert.equal(output.dataset.paintedRoadNetworkRoutes, String(Number(output.dataset.visibleRoadNetworkRoutes) - Number(output.dataset.visibleUnmarkedCorridors)));
    const miniContours = contours(output); assert.equal(miniContours.length, 6);
    assert.ok(miniContours.every(call => call.path[0].args[0] >= 1386 && call.path[0].args[0] <= 1576
      && call.path[0].args[1] >= 602.5 && call.path[0].args[1] <= 745), 'sector annotations remain on the minimap, not the physical terrain');
  });
});
