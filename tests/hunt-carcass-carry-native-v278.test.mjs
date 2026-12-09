import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
// The real simulation, render descriptor and rig are exposed unchanged inside
// this temporary bundle. The fixture only controls the encounter and inputs.
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, stepGame, updateHuntRitesV77,
  riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, currentHuntCarcassCarryV278, solvePlayerRigFrame,
  currentHuntSuspensionV271,
  currentHuntTrophyCueV278, trophyHarvestPoint, trophyHarvestInReach,
  drawHuntRiteCorpsesV77, createEmptyHunterAssetBank, drawHuntCompanions, companionRenderStatesV269 };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { startHuntRiteV77 } from './systems/ritesOfHuntV77';
export { createHuntInsertion } from './systems/huntInsertion';
export { expeditionMemberAppearance, expeditionMemberLoadout } from './systems/planetInsertion';
export { huntCarcassCarryCableV278 } from './systems/huntCarcassCarryPresentationV278';
export { huntSuspensionCableV271 } from './systems/huntSuspensionPresentationV271';
export { describeSuspendedCorpseV270 } from './systems/huntRitualPresentationV270';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: () => ({ getContext: () => null }) },
  navigator: { getGamepads: () => [] }, performance });
const r = compiled.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} expected ${b}`);
const history = state => plain({ receipts: state.huntRites.completedEventIds, specimens: state.huntRites.specimensV112,
  honor: state.huntRites.honorDelta, rewardHonor: state.honor, drops: state.regularTrophyDrops.map(drop => {
    // Its physical anchor follows the moving corpse; reward identity/content
    // must remain constant even though these two coordinates legitimately move.
    const identity = { ...drop }; delete identity.x; delete identity.y; return identity;
  }) });
const arms = new Set(['armFrontUpper', 'armFrontLower', 'handFront', 'armBackUpper', 'armBackLower', 'handBack']);
function fixture(nativeDimensions = false) {
  const save = r.defaultSave('2026-12-09T08:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], hazards: [], covers: [], climbables: [] };
  Object.assign(state.player, { x: 1100, y: 624 - state.player.height, previousY: 624 - state.player.height,
    grounded: true, climbing: false, velocityX: 0, velocityY: 0, maskOn: false });
  state.enemies = []; state.elapsed = 1; state.phase = 'tracking';
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  const enemy = r.makeEnemy('body', 'colonial-marine', mission.id, 1120, state.world.width, 80, 10, 0, 1, 1);
  Object.assign(enemy, { x: 1120, y: nativeDimensions ? 624 - enemy.height : 564,
    ...(nativeDimensions ? {} : { width: 40, height: 60 }), health: 80, maxHealth: 80, scanned: true });
  state.enemies.push(enemy); r.damageEnemy(state, mission, enemy, 80, 'melee');
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const f = { state, save, mission, enemy, input, tick(count = 1) {
    for (let i = 0; i < count; i++) r.stepGame(state, mission, save.loadout, save.inventory, save.appearance,
      'hunter', input, 1 / 60, () => {});
  } };
  complete(f, 'flay'); complete(f, 'harvest-skull'); return f;
}
function complete(f, action) {
  const result = r.startHuntRiteV77(f.state.huntRites, 'body', action, r.riteContextV77(f.state));
  assert.equal(result.accepted, true, result.message); f.state.huntRites = result.state;
  if (result.state.operation) f.state.riteOperationDamageStart = f.state.damageTaken;
  for (let i = 0; i < 200 && f.state.huntRites.operation; i++) {
    f.state.elapsed += .05; r.updateHuntRitesV77(f.state, .05);
  }
  assert.equal(f.state.huntRites.operation, null); r.syncCarcassTransportV112(f.state);
}
function observe(f) {
  const before = JSON.stringify(f.state.huntRites);
  const carry = r.currentHuntCarcassCarryV278(f.state);
  const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.save.appearance);
  assert.equal(JSON.stringify(f.state.huntRites), before, 'sampling cannot change the actual ledger');
  return { carry, frame, cable: carry ? r.huntCarcassCarryCableV278(carry, frame) : null };
}
function recorder() {
  const calls = [], stack = [];
  const context = new Proxy({ globalAlpha: 1, canvas: { width: 1280, height: 720 },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, {
    get(target, prop) { return prop in target ? target[prop] : (...args) => {
      calls.push([prop, ...args]); if (prop === 'save') stack.push(target.globalAlpha);
      else if (prop === 'restore') target.globalAlpha = stack.pop() ?? 1;
    }; },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  return { context, calls };
}

test('native admission, walk, direction reversal and pause keep one pure carry descriptor on the moving actor', () => {
  const f = fixture(); assert.equal(observe(f).carry, null); const original = history(f.state);
  complete(f, 'carry'); f.input.keyboardHeld.add('right'); f.tick(5);
  const moving = observe(f); assert.equal(moving.carry.corpseId, f.enemy.id); assert.equal(moving.frame.pose, 'run');
  const noCarry = { ...f.state, huntRites: { ...f.state.huntRites, carryingCorpseId: null } };
  const walk = r.solvePlayerRigFrame(noCarry, noCarry.player, undefined, undefined, f.save.appearance);
  for (const bone of Object.keys(walk.bones)) if (!arms.has(bone)) {
    assert.deepEqual(moving.frame.bones[bone], walk.bones[bone], `native locomotion ${bone}`);
  }
  assert.notDeepEqual(moving.frame.bones.handFront, walk.bones.handFront, 'the real player uses the carry grasp');
  const before = { body: f.enemy.x, player: f.state.player.x };
  f.input.keyboardHeld.delete('right'); f.input.keyboardHeld.add('left'); f.tick();
  const reversed = observe(f);
  assert.equal(reversed.frame.facing, -1); assert.ok(f.state.player.x > before.player);
  assert.ok(f.enemy.x < before.body && f.enemy.x >= before.body - 6 - 1e-8);
  near(reversed.carry.anchor.x, f.enemy.x + f.enemy.width / 2 - Math.min(92, f.enemy.height * .8) / 2);
  near(reversed.carry.anchor.y, f.enemy.y + f.enemy.height - 7);
  f.state.paused = true; f.tick(10); assert.deepEqual(observe(f), reversed);
  assert.deepEqual(history(f.state), original); assert.equal(f.state.enemies[0], f.enemy);
  assert.equal(f.state.enemies.length, 1); assert.equal(f.state.huntRites.corpses.length, 1);
});

test('native melee, jump and medicomp inputs release the carry before their own action without another harvest', () => {
  for (const action of ['melee', 'jump', 'heal']) {
    const f = fixture(); f.state.player.health = f.state.player.maxHealth - 30;
    complete(f, 'carry'); f.tick(10); assert.ok(observe(f).carry); const original = history(f.state);
    f.input.pressed.add(action); f.tick();
    assert.equal(f.state.huntRites.carryingCorpseId, null, action); assert.equal(observe(f).carry, null, action);
    if (action === 'melee') assert.notEqual(f.state.player.melee.phase, 'idle', 'combat edge is still consumed by combat');
    if (action === 'jump') assert.equal(f.state.player.grounded, false);
    if (action === 'heal') assert.equal(f.state.player.medicompTreatment?.phase, 'preparation', 'the same edge starts treatment after releasing the load');
    assert.deepEqual(history(f.state), original); assert.equal(f.state.huntRites.specimensV112.length, 1);
    assert.equal(f.state.enemies[0], f.enemy); assert.equal(f.state.enemies.length, 1);
  }
});

test('switching gore mode follows the actual native sprite origin or reduced body without changing the transported actor', () => {
  const f = fixture(); complete(f, 'carry'); f.tick(10);
  const bank = r.createEmptyHunterAssetBank();
  bank.flayedHumanV270 = { naturalWidth: 1024, naturalHeight: 1536, src: 'registered-flayed-human' };
  const before = JSON.stringify({ rites: f.state.huntRites, body: f.enemy });
  const full = observe(f), a = recorder(); r.drawHuntRiteCorpsesV77(a.context, f.state, bank, 'rear');
  assert.ok(a.calls.some(c => c[0] === 'drawImage' && c[1] === bank.flayedHumanV270));
  assert.ok(a.calls.some(c => c[0] === 'translate' && c[1] === full.carry.anchor.x && c[2] === full.carry.anchor.y),
    'full gore strap attaches to the same ankle origin as the rotated body art');
  f.state.reducedGore = true;
  const reduced = observe(f), b = recorder(); r.drawHuntRiteCorpsesV77(b.context, f.state, bank, 'rear');
  assert.equal(b.calls.some(c => c[0] === 'drawImage' && c[1] === bank.flayedHumanV270), false);
  assert.ok(b.calls.some(c => c[0] === 'ellipse' && c[1] === reduced.carry.anchor.x && c[2] === reduced.carry.anchor.y),
    'reduced gore strap stays on the actual reduced body');
  assert.notEqual(full.carry.anchor.x, reduced.carry.anchor.x);
  f.state.reducedGore = false; bank.flayedHumanV270 = null;
  const missingArt = r.currentHuntCarcassCarryV278(f.state, f.state.player, false), c = recorder();
  r.drawHuntRiteCorpsesV77(c.context, f.state, bank, 'rear');
  assert.ok(c.calls.some(call => call[0] === 'ellipse' && call[1] === missingArt.anchor.x && call[2] === missingArt.anchor.y),
    'an unavailable human sprite keeps the strap on the actually rendered fallback volume');
  const fallbackFrame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.save.appearance, false, false);
  const fallbackCable = r.huntCarcassCarryCableV278(missingArt, fallbackFrame);
  assert.deepEqual(plain(fallbackCable.anchor), plain(reduced.carry.anchor));
  assert.equal(JSON.stringify({ rites: f.state.huntRites, body: f.enemy }), before);
});

test('the native companion render facades cannot inherit the player’s carried body or change its registry', () => {
  const f = fixture(); complete(f, 'carry'); f.tick(10); const original = JSON.stringify(f.state.huntRites);
  // The supported null-prototype wire record avoids crossing the VM realm's
  // Object.prototype identity check with the test runner's object prototype.
  const plan = Object.assign(Object.create(null), { version: 1, method: 'pod', team: 'triad' });
  f.state.insertion = r.createHuntInsertion(plan, f.state.insertion.runId, f.state.world);
  f.state.cameraX = 900;
  for (const [index, member] of f.state.insertion.companions.entries()) {
    member.x = 1000 + index * 160; member.y = 624 - member.height;
  }
  const bank = r.createEmptyHunterAssetBank(); bank.insertionCompanions = {};
  for (const member of f.state.insertion.companions) bank.insertionCompanions[member.id] = {
    appearance: r.expeditionMemberAppearance(member.id), loadout: r.expeditionMemberLoadout(member.id),
    assets: r.createEmptyHunterAssetBank(),
  };
  r.drawHuntCompanions(recorder().context, f.state, bank);
  const views = r.companionRenderStatesV269.get(f.state);
  assert.equal(views.size, 2, 'both real companion render paths were reached');
  for (const owner of views.values()) {
    assert.equal(owner.huntRites.carryingCorpseId, null); assert.equal(r.currentHuntCarcassCarryV278(owner), null);
  }
  assert.ok(observe(f).carry); assert.equal(JSON.stringify(f.state.huntRites), original);
});

const contains = (bounds, point) => point.x >= bounds.x && point.x <= bounds.x + bounds.width &&
  point.y >= bounds.y && point.y <= bounds.y + bounds.height;
function observeCue(f, artwork = true) {
  const drop = f.state.regularTrophyDrops[0]; assert.ok(drop, 'the native insignia claim exists');
  const snapshot = JSON.stringify({ rites: f.state.huntRites, enemy: f.enemy, drops: f.state.regularTrophyDrops });
  const pickup = plain(r.trophyHarvestPoint(f.enemy));
  const reach = r.trophyHarvestInReach(f.state.player, pickup, f.state.world.platforms);
  const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined,
    f.save.appearance, f.state.reducedMotionV270, artwork);
  const carry = r.currentHuntCarcassCarryV278(f.state, f.state.player, artwork);
  const cue = plain(r.currentHuntTrophyCueV278(f.state, drop, f.enemy, 108, f.state.cameraX, frame, artwork));
  assert.equal(JSON.stringify({ rites: f.state.huntRites, enemy: f.enemy, drops: f.state.regularTrophyDrops }), snapshot,
    'cue sampling must leave the transported actor, drop and receipts unchanged');
  assert.deepEqual(plain(r.trophyHarvestPoint(f.enemy)), pickup, 'the displaced label is not a new pickup position');
  assert.equal(r.trophyHarvestInReach(f.state.player, pickup, f.state.world.platforms), reach);
  if (carry) {
    const cable = plain(r.huntCarcassCarryCableV278(carry, frame));
    assert.ok(cue.protectedBounds); assert.equal(cue.compact, true);
    for (const point of [cable.anchor, cable.frontGrip, cable.backGrip, cable.control, cable.tail])
      assert.ok(contains(cue.protectedBounds, point), 'the actual posed strap stays in the protected envelope');
    const halfWidth = Math.max(19, cue.labelMaxWidth / 2), bounds = cue.protectedBounds;
    assert.ok(cue.point.x + halfWidth < bounds.x || cue.point.x - halfWidth > bounds.x + bounds.width ||
      cue.point.y + 19 < bounds.y || cue.point.y - 62 > bounds.y + bounds.height,
    'the complete ring and label stay outside the carried silhouette');
  }
  return { cue, pickup, reach };
}

test('V279 moves the secondary cue away from native carrying hands and body through a real reversal and pause', () => {
  const f = fixture(); f.state.cameraX = 600; complete(f, 'carry');
  f.input.keyboardHeld.add('right'); f.tick(5);
  const first = observeCue(f), original = history(f.state);
  f.input.keyboardHeld.delete('right'); f.input.keyboardHeld.add('left'); f.tick();
  assert.equal(f.state.player.facing, -1); assert.ok(f.state.player.velocityX > 0);
  const reverse = observeCue(f);
  assert.equal(reverse.cue.side, first.cue.side, 'the cue does not swap flanks when the real body is still passing behind');
  f.state.paused = true; f.tick(12);
  assert.deepEqual(observeCue(f), reverse, 'pause preserves the actual pickup and displayed cue');
  assert.deepEqual(history(f.state), original); assert.equal(f.state.enemies[0], f.enemy);
});

test('V279 protects both gore modes and missing human artwork, then restores the native cue on drop', () => {
  const f = fixture(); f.state.cameraX = 600; complete(f, 'carry'); f.tick(10);
  const original = history(f.state);
  for (const [gore, artwork] of [[false, true], [true, true], [false, false]]) {
    f.state.reducedGore = gore; observeCue(f, artwork);
  }
  complete(f, 'drop');
  const released = observeCue(f);
  assert.equal(released.cue.protectedBounds, null); assert.equal(released.cue.compact, false);
  assert.equal(released.cue.leader, null);
  assert.deepEqual(released.cue.point, { x: released.pickup.x, y: released.pickup.y - 18 });
  assert.deepEqual(history(f.state), original); assert.equal(f.state.enemies.length, 1);
});

test('V279 protects a native-size admitted hoist through pulls, pause, interruption and reattachment', () => {
  const f = fixture(true); f.state.cameraX = 600;
  const tree = { id: 'cue-hoist-tree', x: 1018, y: 364, width: 90, height: 260,
    kind: 'tree', routeId: 'canopy', climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] };
  f.state.world.climbables = [tree]; complete(f, 'carry'); f.tick(10);
  const initialSide = observeCue(f).cue.side;
  const start = () => {
    const support = r.riteRuntimeOptionsV112(f.state).supports[0]; assert.ok(support);
    const admitted = r.startHuntRiteV77(f.state.huntRites, 'body', 'hang', r.riteContextV77(f.state), { supportId: support.id });
    assert.equal(admitted.accepted, true, admitted.message);
    f.state.huntRites = admitted.state; f.state.riteOperationDamageStart = f.state.damageTaken;
  };
  const sample = () => {
    const suspension = r.currentHuntSuspensionV271(f.state); assert.ok(suspension);
    assert.equal(r.currentHuntCarcassCarryV278(f.state), null, 'hauling owns the arms during the admitted hang');
    const observed = observeCue(f), bounds = observed.cue.protectedBounds;
    assert.ok(bounds); assert.equal(observed.cue.compact, true); assert.equal(observed.cue.side, initialSide);
    const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.save.appearance);
    const cable = r.huntSuspensionCableV271(suspension, frame);
    const pose = r.describeSuspendedCorpseV270({ corpse: f.state.huntRites.corpses[0],
      width: f.enemy.width, height: f.enemy.height, elapsed: f.state.elapsed, reducedMotion: f.state.reducedMotionV270,
      hoist: { support: suspension.anchor, progress: suspension.progress, dropHeight: 82 } });
    for (const point of [pose.anchor, pose.ankles, pose.head, pose.neck,
      cable.anchor, cable.frontGrip, cable.backGrip, cable.tail]) assert.ok(contains(bounds, point));
    return observed;
  };
  start(); sample(); f.tick(35); sample();
  f.state.reducedMotionV270 = true;
  const quiet = sample(); f.state.paused = true; f.tick(20);
  assert.deepEqual(sample(), quiet, 'the admitted hoist and its quiet annotation stop together in pause');
  f.state.paused = false; f.state.damageTaken++; f.tick();
  assert.equal(f.state.huntRites.operation, null); assert.equal(f.state.huntRites.corpses[0].supportId, null);
  assert.equal(f.state.huntRites.completedEventIds.includes('hang:body'), false);
  assert.equal(observeCue(f).cue.side, initialSide, 'an interrupted lift returns to the carried cue without swapping sides');
  f.state.reducedMotionV270 = false; start();
  for (const ticks of [40, 35, 40]) { f.tick(ticks); sample(); }
  f.tick(50); assert.ok(f.state.huntRites.corpses[0].supportId);
  assert.equal(observeCue(f).cue.compact, true);
  const receipts = plain(f.state.huntRites.completedEventIds);
  f.state.world.climbables = []; f.tick(50);
  assert.equal(f.state.huntRites.corpses[0].supportId, null);
  assert.equal(observeCue(f).cue.compact, false, 'loss of the physical attachment releases its annotation envelope');
  f.state.world.climbables = [tree]; complete(f, 'carry'); start(); f.tick(50); sample(); f.tick(110);
  assert.ok(f.state.huntRites.corpses[0].supportId); assert.equal(observeCue(f).cue.compact, true);
  assert.deepEqual(plain(f.state.huntRites.completedEventIds), receipts, 'rehanging cannot duplicate the historical receipt');
  assert.equal(f.state.enemies.length, 1); assert.equal(f.state.enemies[0], f.enemy);
});
