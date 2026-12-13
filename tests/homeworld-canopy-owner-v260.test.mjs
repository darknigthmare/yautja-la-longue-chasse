/** The actual world renderer owns the WeakMap. Terrain drawing is outside this test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export {stepCanopyGliderPresentationV260,CANOPY_GLIDER_TRANSITION_TICKS_V260} from './app/game/homeworldCanopyGliderV260';
export * from './app/game/homeworldUtilityStationsV261';
export {canopyAirborneV262,canopyGroundClearanceV262} from './app/game/systems/homeworldCanopyFlightModelV262';
export * from './app/game/homeworldUtilityFootplatesV262';
export {canopyIsCarriedV262,canopyPickupPointV262} from './app/game/systems/homeworldCanopyCarryModelV262';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const source = readFileSync(root + 'app/game/homeworldTraversalRendererV231.ts', 'utf8');
const ast = ts.createSourceFile('renderer.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const variable = name => ast.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === name));
const owner = variable('canopyPresentationsV260');
const worldRenderer = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawTraversalWorldV231');
const dependencies = ['inBounds', 'usesRoadNetworkV237', 'parkedTransportForV238'].map(variable);
assert.ok(owner && worldRenderer && dependencies.every(Boolean), 'Exercise the real world owner and its real parked-transport policy');
const compiled = ts.transpileModule([owner, ...dependencies, worldRenderer].map(node => node.getFullText(ast)).join('\n'),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

class Context {
  constructor(canvas) { this.canvas = canvas; }
  save() {} restore() {} beginPath() {} ellipse() {} stroke() {} setLineDash() {}
}
const canvas = id => {
  const c = { id, width: 800, height: 600, dataset: {}, calls: [] };
  const context = new Context(c); c.getContext = () => context;
  return c;
};
const state = (overrides = {}) => ({
  worldVersion: 231, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  modelId: 'canopy_glider', mode: 'foot', isMount: false, tick: 0,
  x: 120, y: 120, heading: 0, speed: 0, distance: 0, elevation: 0,
  instancesV241: { returnPoint: { transportEntered: true } },
  mobilityV238: { parked: { x: 150, y: 140, heading: 1.25, approach: { x: 120, y: 120 } } },
  ...overrides,
});
const options = { playerVisualV246: { appearance: { bodyMorphId: 'classic' }, armorId: 'scout', weaponIds: [] } };
const globals = {
  exports: {}, ...loaded.exports,
  activeInstanceZoneV241: () => ({ id: 'test-elite-owner', kind: 'elite-wilds' }),
  eliteZoneV242: id => ({ id, region: 'pillar-jungle' }),
  createEliteProjectionV242: () => ({ bounds: { x: -1000, y: -1000, width: 2000, height: 2000 } }),
  traversalTransportPilotVisibilityV252: () => 'visible',
  traversalMobilityActionV238: () => ({ available: true, action: 'remount' }),
  instanceAssetsStateV241: () => ({ status: 'ready' }),
  drawGroundShadow: () => {}, label: () => {},
  drawTraversalFootHunterV246: context => { context.canvas.calls.push({ kind: 'foot' }); return { selected: 15, ready: 15 }; },
  drawTransportPoseV238: (context, point, mode, modelId, heading, zoom, rider, presentation) => {
    context.canvas.calls.push({ kind: rider ? 'ridden' : 'parked', point, mode, modelId, heading, zoom,
      presentation: presentation && { ...presentation } });
    rider?.report?.(15, 15, 0, 'profile-sockets');
    return 'catalogue';
  },
  drawEliteWorldV242: (target, _state, _zone, _instanceOptions, _options, drawPlayer, enqueue) => {
    const context = target.getContext('2d'), queue = [];
    drawPlayer(context, { x: 400, y: 400 }, 1);
    enqueue(context, point => ({ ...point }), 1, queue);
    for (const actor of queue) actor.draw();
  },
};
// Every invocation below runs the unmodified production function and the same
// module-level production WeakMap. Only scenery/art drawing is replaced by spies.
const draw = new Function(...Object.keys(globals), compiled + '\nreturn drawTraversalWorldV231;')(...Object.values(globals));
const duration = loaded.exports.CANOPY_GLIDER_TRANSITION_TICKS_V260;
function render(target, s, extra = {}) {
  const before = JSON.stringify(s); target.calls.length = 0;
  draw(target, s, { ...options, ...extra });
  assert.equal(JSON.stringify(s), before, 'Presentation cache never changes the simulation or saved transport');
  const transport = target.calls.find(call => call.kind === (s.mode === 'foot' ? 'parked' : 'ridden'));
  if (s.modelId === 'canopy_glider') {
    assert.ok(transport, 'The world renderer sends its owned state to the ridden or parked transport');
    assert.equal(Number(target.dataset.canopyGliderProgressV260), transport.presentation.progress);
    assert.equal(transport.presentation.tick, s.tick);
    assert.equal(transport.presentation.mounted, s.mode === 'vehicle');
    if (s.mode === 'foot') {
      assert.equal(target.dataset.parkedTransportVisible, 'true');
      assert.equal(transport.heading, s.mobilityV238.parked.heading, 'Folding uses the parked snapshot’s heading');
    }
  }
  return { progress: Number(target.dataset.canopyGliderProgressV260), state: target.dataset.canopyGliderStateV260, transport };
}
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} should equal ${expected}`);

test('real world owner deploys, holds open at zero speed, folds while parked and reverses continuously on remount', () => {
  const c = canvas('sequence');
  assert.equal(render(c, state()).state, 'folded');
  close(render(c, state({ mode: 'vehicle', tick: 10 })).progress, 0);
  const middle = render(c, state({ mode: 'vehicle', tick: 10 + duration / 2 }));
  close(middle.progress, .5); assert.equal(middle.state, 'deploying');
  const occupied = render(c, state({ mode: 'vehicle', tick: 10 + duration, speed: 0 }));
  close(occupied.progress, 1); assert.equal(occupied.state, 'deployed');
  close(render(c, state({ mode: 'vehicle', tick: 10 + duration * 4, speed: 0, distance: 0 })).progress, 1);
  const exitTick = 10 + duration * 5;
  close(render(c, state({ tick: exitTick })).progress, 1);
  const halfFold = render(c, state({ tick: exitTick + duration / 2 }));
  close(halfFold.progress, .5); assert.equal(halfFold.state, 'folding');
  const returnTick = exitTick + duration / 2;
  const remount = render(c, state({ mode: 'vehicle', tick: returnTick }));
  close(remount.progress, halfFold.progress); assert.equal(remount.state, 'deploying');
  close(render(c, state({ mode: 'vehicle', tick: returnTick + duration / 2 })).progress, .75);
  close(render(c, state({ mode: 'vehicle', tick: returnTick + duration })).progress, 1);
  close(render(c, state({ tick: returnTick + duration * 2 })).progress, 1);
  const folded = render(c, state({ tick: returnTick + duration * 3 }));
  close(folded.progress, 0); assert.equal(folded.state, 'folded');
});

test('world owner freezes at the paused simulation tick and snaps correctly for reduced motion and rewind', () => {
  const c = canvas('pause');
  render(c, state()); render(c, state({ mode: 'vehicle', tick: 1 }));
  const tick = 1 + duration / 2;
  const paused = render(c, state({ mode: 'vehicle', tick }));
  for (const speed of [0, 100, 200]) {
    const current = render(c, state({ mode: 'vehicle', tick, speed, distance: 400 + speed }));
    close(current.progress, paused.progress);
    assert.deepEqual(current.transport.presentation, paused.transport.presentation, 'Repeated paint calls must not consume wall time');
  }
  close(render(c, state({ mode: 'vehicle', tick }), { reducedMotion: true }).progress, 1);
  close(render(c, state({ tick }), { reducedMotion: true }).progress, 0);
  close(render(c, state({ tick: tick + duration * 2 })).progress, 0);
  render(c, state({ mode: 'vehicle', tick: tick + duration * 3 }));
  close(render(c, state({ mode: 'vehicle', tick: tick + duration * 3.5 })).progress, .5);
  close(render(c, state({ tick: 0 })).progress, 0, 'A resumed older state must not inherit future transition progress');
});

test('two actual world canvases retain independent owner states and model switches clear the prior cache', () => {
  const a = canvas('a'), b = canvas('b');
  render(a, state());
  close(render(b, state({ mode: 'vehicle' })).progress, 1, 'An already occupied save initializes deployed');
  render(a, state({ mode: 'vehicle', tick: 10 }));
  close(render(a, state({ mode: 'vehicle', tick: 10 + duration / 2 })).progress, .5);
  close(render(b, state({ mode: 'vehicle', tick: 10 + duration / 2 })).progress, 1);
  close(render(b, state({ tick: 10 + duration / 2 })).progress, 1);
  close(render(a, state({ mode: 'vehicle', tick: 10 + duration / 2 })).progress, .5);
  close(render(b, state({ tick: 10 + duration })).progress, .5);
  close(render(a, state({ mode: 'vehicle', tick: 10 + duration })).progress, 1);
  render(a, state({ mode: 'vehicle', modelId: 'clan_hoverbike', tick: 10 + duration + 1 }));
  assert.equal(a.dataset.canopyGliderProgressV260, ''); assert.equal(a.dataset.canopyGliderStateV260, '');
  assert.equal(a.calls.find(call => call.kind === 'ridden').presentation, undefined);
  close(render(a, state({ tick: 10 + duration + 2 })).progress, 0, 'Re-entering the model starts from its present mounted state');
  close(render(b, state({ tick: 10 + duration })).progress, .5, 'Deleting another canvas cache cannot reset this owner');
});
