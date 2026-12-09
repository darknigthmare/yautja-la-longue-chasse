import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Exercise the production hunt renderer and its real offscreen compositor.
// These recording canvases retain transforms and draw destinations, so a guide
// outside the allocated surface fails without a browser or a copied bounds rule.
const surfaces = [];
const identity = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const multiply = (a, b) => ({
  a: a.a * b.a + a.c * b.b, b: a.b * b.a + a.d * b.b,
  c: a.a * b.c + a.c * b.d, d: a.b * b.c + a.d * b.d,
  e: a.a * b.e + a.c * b.f + a.e, f: a.b * b.e + a.d * b.f + a.f,
});
const transformPoint = (m, x, y) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
function recordingCanvas(width = 0, height = 0) {
  const paints = [], stack = [];
  const canvas = { width, height, paints, getContext: () => context };
  let matrix = identity(), path = [];
  const state = { canvas, globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, filter: 'none' };
  const record = (op, args = []) => paints.push({ op, args, matrix: { ...matrix }, path: [...path],
    alpha: state.globalAlpha, composite: state.globalCompositeOperation,
    fill: state.fillStyle, stroke: state.strokeStyle, lineWidth: state.lineWidth });
  const methods = {
    save() { stack.push({ matrix: { ...matrix }, state: { ...state } }); },
    restore() { const previous = stack.pop(); assert.ok(previous, 'balanced Canvas save/restore');
      matrix = previous.matrix; Object.assign(state, previous.state); },
    getTransform: () => ({ ...matrix }),
    setTransform(a, b, c, d, e, f) { matrix = typeof a === 'object' ? { ...a } : { a, b, c, d, e, f }; },
    transform(a, b, c, d, e, f) { matrix = multiply(matrix, { a, b, c, d, e, f }); },
    translate(x, y) { matrix = multiply(matrix, { ...identity(), e: x, f: y }); },
    scale(x, y) { matrix = multiply(matrix, { a: x, b: 0, c: 0, d: y, e: 0, f: 0 }); },
    rotate(angle) { matrix = multiply(matrix, { a: Math.cos(angle), b: Math.sin(angle),
      c: -Math.sin(angle), d: Math.cos(angle), e: 0, f: 0 }); },
    beginPath() { path = []; },
    measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  const pathMethods = new Set(['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect', 'roundRect']);
  const context = new Proxy(state, {
    get(target, key) {
      if (key in methods) return methods[key];
      if (key in target) return target[key];
      return (...args) => {
        if (pathMethods.has(key)) path.push({ op: key, args, matrix: { ...matrix } });
        else record(key, args);
      };
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  surfaces.push(canvas);
  return canvas;
}

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77, riteContextV77,
  riteRuntimeOptionsV112, syncCarcassTransportV112, forceDecloak, currentHuntSuspensionV271,
  createEmptyHunterAssetBank, renderGame };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { getHuntFacePerformance } from './huntFacePerformance';
export { sampleYautjaCloakV267 } from './biomaskStealthEffectsV267';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: tag => {
    assert.equal(tag, 'canvas'); return recordingCanvas();
  } }, navigator: { getGamepads: () => [] } });
const r = mod.exports;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} expected ${b}`);

function fixture(facing) {
  const save = r.defaultSave('2026-12-08T00:00:00.000Z');
  save.inventory.fieldToolIds = ['flaying-tool']; save.appearance.userVariant = undefined;
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  const centerX = facing > 0 ? 300 : 900;
  state.world = { ...state.world, width: 1600, floorY: 1000, minY: 0, hazards: [], covers: [],
    platforms: [{ id: 'ledge', x: facing > 0 ? 250 : 838, y: 948, width: 112, height: 20, collision: 'solid' }],
    climbables: [{ id: 'tree', kind: 'tree', x: facing > 0 ? 318 : 618, y: 600, width: 100, height: 400,
      routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] }] };
  Object.assign(state.player, { x: centerX - 36, y: 832, width: 72, height: 116, previousY: 832,
    grounded: true, climbing: false, facing, velocityX: 0, velocityY: 0, maskOn: false });
  const enemy = r.makeEnemy('body', 'colonial-marine', mission.id, centerX, 1600, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: centerX + facing * 38 - 26, y: 876, width: 52, height: 72,
    health: 80, maxHealth: 80, scanned: true });
  state.enemies = [enemy]; state.elapsed = 1; state.phase = 'tracking';
  state.cameraX = 150.25; state.cameraY = 500.375;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  state.dropShip = null;
  r.damageEnemy(state, mission, enemy, 80, 'melee');
  const start = action => {
    const options = r.riteRuntimeOptionsV112(state);
    const started = r.startHuntRiteV77(state.huntRites, 'body', action, r.riteContextV77(state),
      { supportId: options.supports[0]?.id });
    assert.equal(started.accepted, true, `${action}: ${started.message}`);
    state.huntRites = started.state;
    if (state.huntRites.operation) state.riteOperationDamageStart = state.damageTaken;
    r.syncCarcassTransportV112(state);
  };
  const tick = () => { state.elapsed += .05; r.updateHuntRitesV77(state, .05); };
  start('flay');
  for (let i = 0; state.huntRites.operation && i < 80; i++) tick();
  assert.equal(state.huntRites.corpses[0].flayed, true, 'preparation is actually completed');
  start('carry');
  state.player.cloaked = true;
  start('hang');
  assert.equal(r.forceDecloak(state), true, 'the real menu path begins the cloak exit');
  for (let i = 0; i < 5; i++) tick();
  near(state.huntRites.operation.elapsed, .25);
  const suspension = r.currentHuntSuspensionV271(state);
  assert.ok(suspension, 'the native renderer admits this exact active hang');
  near(suspension.anchor.x, centerX + facing * 150); near(suspension.anchor.y, 858);
  const face = r.getHuntFacePerformance(state);
  const cloak = r.sampleYautjaCloakV267({ profile: 'classic-1987', cloaked: state.player.cloaked,
    now: state.elapsed, changedAt: face.cloakAt, fromAmount: face.cloakFrom, rupture: face.cloakRupture });
  assert.ok(cloak.cloakAmount > .6 && cloak.cloakAmount < .7, 'the exit is still visibly composited at .25 s');
  state.goreParticles = [];
  return { state, save, mission, suspension, assets: r.createEmptyHunterAssetBank() };
}

function render(f) {
  const main = recordingCanvas(1600, 900), firstSurface = surfaces.length;
  r.renderGame(main.getContext('2d'), f.state, f.mission, f.save.loadout, f.save.appearance,
    f.assets, 7, 1.25, false);
  // With the empty art bank, the native fallback identifies the actual body
  // surface independently of the compositor's allocation order.
  const bodies = surfaces.slice(firstSurface).filter(canvas => canvas.paints.some(paint =>
    paint.op === 'fill' && paint.fill === '#8fd3ac' && paint.path.some(part => part.op === 'roundRect')));
  assert.equal(bodies.length, 1, 'the native hunter was rendered into one real cloak surface');
  const body = bodies[0];
  const composites = main.paints.filter(paint => paint.op === 'drawImage' && paint.args[0] === body);
  assert.equal(composites.length, 1, 'the completed body surface is actually composited back into the hunt');
  const draw = composites[0];
  assert.equal(draw.args.length, 9);
  assert.ok(body.paints.some(paint => paint.op === 'drawImage' && paint.composite === 'destination-out'),
    'the real cloak coverage pass ran, rather than a direct-render fallback');
  const [, sx, sy, sw, sh, x, y, width, height] = draw.args;
  near(sx, 0); near(sy, 0); near(sw, body.width); near(sh, body.height);
  return { body, box: { x, y, width, height } };
}

for (const facing of [-1, 1]) test(`native ${facing < 0 ? 'left' : 'right'} hang keeps its hook inside the cloak composite and releases the enlarged bounds`, () => {
  const f = fixture(facing), operation = f.state.huntRites.operation;
  f.state.huntRites.operation = null;
  const ordinaryBefore = render(f);
  f.state.huntRites.operation = operation;
  const active = render(f), anchor = f.suspension.anchor;
  const guideStroke = active.body.paints.find(paint => paint.op === 'stroke' && paint.path.some(part =>
    part.op === 'arc' && part.args[0] === anchor.x && part.args[1] === anchor.y));
  assert.ok(guideStroke, 'the guide is actually stroked in the hunter surface');
  assert.ok(guideStroke.alpha > 0, 'the guide is visible at this operation time');
  const arc = guideStroke.path.find(part => part.op === 'arc');
  const center = transformPoint(arc.matrix, arc.args[0], arc.args[1]);
  const radius = (arc.args[2] + guideStroke.lineWidth / 2) * Math.hypot(arc.matrix.a, arc.matrix.b);
  assert.ok(center.x - radius >= 0 && center.x + radius <= active.body.width,
    `the full hook stroke must survive horizontal surface clipping (${center.x} ± ${radius} in ${active.body.width})`);
  assert.ok(center.y - radius >= 0 && center.y + radius <= active.body.height,
    'the full hook stroke must survive vertical surface clipping');
  assert.ok(active.body.paints.some(paint => paint.op === 'stroke' && paint.path[0]?.op === 'moveTo' &&
    paint.path[0].args[0] === anchor.x && paint.path[0].args[1] === anchor.y &&
    paint.path.filter(part => part.op === 'lineTo').length === 2), 'the actual downhaul joins the guide to both palms');
  const screenHookX = active.box.x + center.x * active.box.width / active.body.width;
  assert.ok(facing < 0 ? screenHookX < ordinaryBefore.box.x :
    screenHookX > ordinaryBefore.box.x + ordinaryBefore.box.width,
  'this admitted support genuinely falls outside the ordinary composite, so the case detects the regression');
  assert.ok(active.box.width > ordinaryBefore.box.width, 'the native composite expanded for the active guide');

  f.state.huntRites.operation = null;
  const ordinaryAfter = render(f);
  assert.deepEqual(ordinaryAfter.box, ordinaryBefore.box, 'ending the operation restores the previous allocation');
  assert.equal(ordinaryAfter.body.paints.some(paint => paint.path.some(part =>
    part.op === 'arc' && part.args[0] === anchor.x && part.args[1] === anchor.y)), false,
  'an inactive operation leaves neither a guide nor an enlarged buffer');
});
