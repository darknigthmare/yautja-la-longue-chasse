import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, stop } from 'esbuild';
import { idleCanopyInputV262 as idle, approachCanopyForCarryV262 } from './helpers/canopy-carry-route-v262.mjs';

const buildDirectory = mkdtempSync(join(tmpdir(), 'yautja-carry-test-'));
const buildFile = join(buildDirectory, 'runtime.cjs');
await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as E from './app/game/systems/homeworldCanopyCarryEquipmentV262';
export * as P from './app/game/homeworldCanopyCarryPresentationV262';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export * as I from './app/game/systems/homeworldInstancesV241';
export * as R from './app/game/systems/homeworldRoadNetworkV237';
import {defaultSave} from './app/game/save'; export const S={defaultSave};
export * as M from './app/game/systems/mobility/ledger';
export * as V from './app/game/userHunterVariants';
export * as T from './app/game/hunterRig';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', minify: true, outfile: buildFile, write: true, logLevel: 'silent' });
stop(); global.gc?.();
const loaded = { exports: createRequire(import.meta.url)(buildFile) };
rmSync(buildDirectory, { recursive: true, force: true });
console.log('Canopy V262 focused runtime loaded; esbuild service released.');
const { W, C, E, P, CP, I, S, M, V, T } = loaded.exports;
const owner = '2026-12-10T00:00:00.000Z';
const setup = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  canopyCarryVersion: 262, canopyCarryBackBlockedV262: false, instancesVersion: 241,
  companions: [], convoy: null, expeditions: [], rulesVersion: 2, companionMotionVersion: 246 };
const start = { energy: 67, condition: 83 };
const phase = name => { global.gc?.(); console.log('Checking ' + name); };
let recorded;
function prepare() { recorded ??= approachCanopyForCarryV262(W, C, setup, start); return structuredClone(recorded.state); }
function advance(state, count, input = idle) { for (let i = 0; i < count; i++) state = W.stepOpenWorldV225(state, input).state; return state; }
function lift() { return advance(W.stepOpenWorldV225(prepare(), { ...idle, toggleCanopyCarryV262: true }).state, 73); }
function possession(state) { return Number(state.mode === 'vehicle') + Number(!!state.mobilityV238?.parked) + Number(!!state.canopyCarryV262?.carried); }

await test('V262 carry: actual approach, ownership, rigid resource owner and placement/remount', () => {
  phase('ownership');
  const before = prepare(), bytes = JSON.stringify(before), parked = structuredClone(before.mobilityV238.parked);
  let state = W.stepOpenWorldV225(before, { ...idle, toggleCanopyCarryV262: true }).state;
  assert.equal(JSON.stringify(before), bytes, 'Previous simulation state remains untouched');
  assert.equal(state.canopyCarryV262.gesture.kind, 'lift');
  for (let i = 0; i < 74; i++) { assert.equal(possession(state), 1); state = advance(state, 1); }
  assert.ok(C.canopyIsCarriedV262(state)); assert.equal(state.mobilityV238.parked, null);
  assert.deepEqual(state.canopyCarryV262.carried, parked);
  assert.equal(W.traversalMobilityActionV238(state).available, false);
  const resource = W.traversalTransportResourcesV238(state);
  state = advance(state, 120, { ...idle, throttle: 1 }); state = advance(state, 80, { ...idle, brake: true });
  assert.deepEqual(W.traversalTransportResourcesV238(state), resource, 'Walking spends foot resources, never hidden Canopy energy');
  const placement = C.canopyCarryActionV262(state); assert.equal(placement.available, true, placement.reason);
  state = W.stepOpenWorldV225(state, { ...idle, toggleCanopyCarryV262: true }).state;
  for (let i = 0; i < 74; i++) { assert.equal(possession(state), 1); state = advance(state, 1); }
  assert.equal(state.canopyCarryV262.carried, null); assert.equal(state.mobilityV238.parked.x, placement.ground.x);
  assert.equal(W.traversalMobilityActionV238(state).available, true);
  state = W.stepOpenWorldV225(state, { ...idle, toggleMobility: true }).state;
  assert.equal(state.mode, 'vehicle'); assert.equal(possession(state), 1);
  assert.equal(state.energy, parked.energy); assert.equal(state.condition, parked.condition);
});

await test('V262 carry: held button cannot repeat; interruption restores exactly one owner', () => {
  phase('interruptions');
  const ready = prepare(), original = structuredClone(ready.mobilityV238.parked);
  let state = advance(ready, 90, { ...idle, toggleCanopyCarryV262: true });
  assert.ok(C.canopyIsCarriedV262(state)); assert.equal(state.canopyCarryV262.gesture, null);
  for (const command of [{ throttle: 1 }, { steer: 1 }, { interact: true }, { toggleMobility: true }, { melee: true }]) {
    let liftState = W.stepOpenWorldV225(ready, { ...idle, toggleCanopyCarryV262: true }).state;
    liftState = advance(liftState, 30); liftState = W.stepOpenWorldV225(liftState, { ...idle, ...command }).state;
    assert.equal(liftState.canopyCarryV262.gesture, null); assert.equal(possession(liftState), 1);
    assert.deepEqual(liftState.mobilityV238.parked, original);
    assert.equal(liftState.canopyCarryV262.carried, null);
  }
  state = advance(state, 1);
  state = W.stepOpenWorldV225(state, { ...idle, toggleCanopyCarryV262: true }).state;
  assert.equal(state.canopyCarryV262.gesture.kind, 'place');
  state = advance(state, 20); state = W.stepOpenWorldV225(state, { ...idle, toggleCanopyCarryV262: true }).state;
  assert.ok(C.canopyIsCarriedV262(state)); assert.equal(state.canopyCarryV262.gesture, null); assert.equal(possession(state), 1);
});

await test('V262 carry: opt-in flags, original replay and paused/reloaded gestures are deterministic', () => {
  phase('replay');
  prepare(); const segments = structuredClone(recorded.segments), legacy = { ...setup };
  delete legacy.canopyCarryVersion; delete legacy.canopyCarryBackBlockedV262;
  assert.ok(W.validTravelSetupV227(setup)); assert.ok(W.validTravelSetupV227(legacy));
  assert.equal(W.validTravelSegmentsV227([[0, 0, 8192, 1]], legacy), false);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 8192, 1]], setup), true);
  assert.equal(W.createOpenWorldV225('canopy_glider', legacy).canopyCarryV262, undefined);
  const legacyState = W.replayOpenTravelV227('canopy_glider', start, legacy, segments);
  const currentState = W.replayOpenTravelV227('canopy_glider', start, setup, segments);
  const withoutFeature = { ...currentState }; delete withoutFeature.canopyCarryV262; delete withoutFeature.canopyCarryVersion;
  assert.deepEqual(withoutFeature, legacyState);
  let live = prepare();
  for (const input of [{ ...idle, toggleCanopyCarryV262: true }, ...Array.from({ length: 28 }, () => idle)]) {
    W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state;
  }
  const paused = JSON.stringify(live);
  const restored = W.replayOpenTravelV227('canopy_glider', start, JSON.parse(JSON.stringify(setup)), JSON.parse(JSON.stringify(segments)));
  assert.deepEqual(restored, live); assert.equal(JSON.stringify(live), paused);
  assert.deepEqual(advance(restored, 52), advance(live, 52));
});

await test('V262 carry: dorsal gear, Feral medicomp and modular backpack remain selected', () => {
  phase('dorsal selections');
  const base = S.defaultSave(owner).appearance;
  let checked = 0;
  for (const id of ['field-pack', 'feral-medicomp', ...V.USER_HUNTER_VARIANTS.map(variant => variant.id)]) {
    const appearance = id === 'field-pack' ? { ...base, backpackIdV180: 'field-pack' } : id === 'feral-medicomp' ?
      { ...base, bodyMorphId: 'feral', officialSelectionsV181: { ...base.officialSelectionsV181, dos: 'feral-medicomp' } } : V.selectUserHunterVariant(base, id);
    if (!E.canopyCarryBackBlockedV262(appearance)) { global.gc?.(); continue; }
    checked++;
    const original = JSON.stringify(appearance); assert.equal(E.canopyCarryBackBlockedV262(appearance), true);
    const state = prepare(); state.canopyCarryV262.backBlocked = E.canopyCarryBackBlockedV262(appearance);
    const action = C.canopyCarryActionV262(state); assert.equal(action.available, false); assert.match(action.reason, /dorsal/);
    const result = W.stepOpenWorldV225(state, { ...idle, toggleCanopyCarryV262: true }).state;
    assert.equal(possession(result), 1); assert.ok(result.mobilityV238.parked); assert.equal(JSON.stringify(appearance), original);
    global.gc?.();
  }
  assert.ok(checked > 2);
  const weapons = ['yautja-bow'], originalWeapons = JSON.stringify(weapons);
  assert.equal(E.canopyCarryBackBlockedV262(base, weapons), true, 'An actual long weapon keeps its dorsal slot');
  assert.equal(E.canopyCarryBackBlockedV262(base, ['combistick', 'smart-disc']), false, 'Compact hip items do not claim the dorsal slot');
  assert.equal(JSON.stringify(weapons), originalWeapons);
  const sword = { ...base, producedArsenalSelections: { sword: 'golden-angel-sword' } };
  assert.equal(E.canopyCarryBackBlockedV262(sword, ['sword']), true, 'The actual Golden Angel sheath keeps its dorsal slot');
  assert.equal(E.canopyCarryBackBlockedV262(sword, []), false, 'A remembered sword cosmetic never equips its sheath');
});

await test('V262 carry: dangerous ground, walls, threats, transport direction and airborne manipulation are refused', () => {
  phase('clearance');
  const state = lift(); assert.equal(C.canopyPlacementV262({ ...state, x: 2, y: 2 }), null);
  assert.equal(C.canopyCarryClearanceV262(state, { x: 2, y: 2, heading: 0 }), false);
  const previousFootOwner = { ...prepare(), x: 2, y: 2 };
  const currentPoint = { x: state.x, y: state.y, heading: state.heading };
  assert.equal(C.canopyCarryClearanceV262(state, currentPoint, previousFootOwner), C.canopyCarryClearanceV262(state, currentPoint),
    'A non-carrying previous pedestrian position does not create an extra vehicle sweep at ownership transfer');
  const turn = prepare(); turn.heading = Math.PI; assert.match(C.canopyCarryActionV262(turn).reason, /gauche|droite/);
  const threat = prepare(); threat.enemies = { qa: { x: threat.x, y: threat.y, phase: 'attack' } };
  assert.match(C.canopyCarryActionV262(threat).reason, /menace/);
  const air = { ...prepare(), mode: 'vehicle', canopyFlightVersion: 262, canopyFlightV262: { phase: 'gliding', altitude: 100 } };
  assert.match(C.canopyCarryActionV262(air).reason, /Atterris/);
});

await test('V262 carry: a loaded harness is placed outside before entering any instance', () => {
  phase('instances');
  const state = lift(), entrance = I.instanceEntrancesV241().find(item => item.kind !== 'elite-wilds');
  Object.assign(state, { x: entrance.x, y: entrance.y, speed: 0, enemies: {} });
  const interaction = I.instanceInteractionV241(state); assert.ok(interaction?.entrance);
  assert.equal(interaction.ready, false); assert.match(interaction.reason, /Pose le Canopy/);
  const before = JSON.stringify(state); const events = [];
  assert.equal(I.interactInstanceExteriorV241(state, true, events), true);
  assert.equal(state.instancesV241.activeZoneId, null); assert.equal(possession(state), 1);
  assert.equal(state.canopyCarryV262.carried.energy, JSON.parse(before).canopyCarryV262.carried.energy);
});

await test('V262 carry: persisted checkpoint and return settle one original vehicle, with no duplicated reward', () => {
  phase('checkpoint settlement');
  const save = S.defaultSave(owner); save.profile.rankId = 'elder'; save.profile.clanMarks = 10000;
  save.mobilityV1 = M.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  // Isolated fixture ownership only: no acquisition is granted by the feature.
  save.mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: start.condition, energy: start.energy,
    bond: 0, upgrades: { drive: 0, armor: 0, cargo: 0, cooling: 0 }, distance: 0 });
  const baseline = CP.createTraversalBaselineV236(save, { modelId: 'canopy_glider', isMount: false }, setup); assert.ok(baseline);
  const record = approachCanopyForCarryV262(W, C, baseline.setup, start);
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 90);
  const checkpoint = { ...CP.newTraversalCheckpointV236(baseline, 'qa-carry-v262-return', 'qa-carry-v262-lease', owner), sequence: 1, segments: record.segments };
  const serialized = JSON.stringify(checkpoint), loaded = JSON.parse(serialized);
  assert.equal(CP.validTraversalCheckpointV236(loaded), true);
  assert.deepEqual(CP.resumeTraversalCheckpointV236(loaded).state, record.state);
  const original = JSON.stringify(save), plan = CP.planTraversalReturnV236(save, loaded);
  assert.equal(plan.accepted, true, plan.lines.join('\n')); assert.ok(plan.update);
  assert.equal(plan.update.mobilityV1.owned.length, 1);
  assert.equal(plan.update.mobilityV1.owned[0].energy, record.state.canopyCarryV262.carried.energy);
  assert.equal(JSON.stringify(save), original);
  const again = CP.planTraversalReturnV236({ ...save, ...plan.update }, loaded);
  assert.equal(again.accepted, true); assert.equal(again.update, null);
});

await test('V262 carry: six bodies and all modular variants conserve source scale, limb lengths and two hand contacts', () => {
  phase('anatomy matrix');
  const base = S.defaultSave(owner).appearance;
  const bodies = ['classic', 'elder', 'super', 'feral', 'huntress', 'young', ...V.USER_HUNTER_VARIANTS.map(v => v.id)];
  let count = 0, worst = 0;
  for (const id of bodies) {
    const appearance = V.USER_HUNTER_VARIANTS.some(v => v.id === id) ? V.selectUserHunterVariant(base, id) : { ...base, bodyMorphId: id };
    const original = JSON.stringify(appearance), visual = { appearance, armorId: 'scout', weaponIds: [], inspectionHideEquipmentV260: true };
    for (const heading of [0, Math.PI]) for (const kind of ['lift', 'place']) for (const tick of [0, 14, 18, 24, 36, 48, 54, 58, 72]) {
      const direction = Math.cos(heading) >= 0 ? 1 : -1;
      const motion = { x: 300, y: 400, heading, speed: 0, distance: 0, tick, zoom: 1 };
      const ground = { x: -50 * direction, y: -18, heading, approach: { x: 0, y: 0 } };
      const pose = P.solveCanopyCarryPoseV262(visual, motion, { ...C.createCanopyCarryV262(),
        gesture: { kind, startTick: 0, ground, approachFrom: null } }, { x: motion.x + ground.x, y: motion.y + ground.y * .8 });
      const normal = P.canopyCarryFootFrameV262(visual, motion, Math.sin(pose.phase * Math.PI));
      assert.ok(Math.abs(Math.hypot(pose.matrix.a, pose.matrix.b) - 220 / 1536) < 1e-10, id);
      assert.ok(Math.abs(Math.abs(pose.matrix.a * pose.matrix.d - pose.matrix.b * pose.matrix.c) - (220 / 1536) ** 2) < 1e-10, id);
      for (const bone of ['armFrontUpper', 'armFrontLower', 'handFront', 'armBackUpper', 'armBackLower', 'handBack', 'legFrontUpper', 'legBackUpper']) {
        assert.equal(pose.frame.localMatrices[bone].e, normal.localMatrices[bone].e, id + ' x bind ' + bone);
        assert.equal(pose.frame.localMatrices[bone].f, normal.localMatrices[bone].f, id + ' y bind ' + bone);
      }
      assert.ok(Object.values(pose.frame.bones).every(matrix => Object.values(matrix).every(Number.isFinite)), id);
      worst = Math.max(worst, pose.contactError); assert.ok(pose.contactError < .05, `${id} ${kind} tick ${tick}: ${pose.contactError}`);
      if (tick === 0) {
        const expected = kind === 'lift' ? P.canopyGroundMatrixV262({ x: motion.x + ground.x, y: motion.y + ground.y * .8 }, heading, 1) : P.canopyBackMatrixV262(normal, 1);
        for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) assert.ok(Math.abs(expected[key] - pose.matrix[key]) < 1e-9, id + ' seamless start');
      }
      for (const point of pose.contacts) assert.ok(Number.isFinite(T.transformPoint(T.invertAffine(pose.matrix), point).x));
      count++;
    }
    assert.equal(JSON.stringify(appearance), original); global.gc?.();
  }
  assert.equal(count, bodies.length * 36);
  console.log(JSON.stringify({ kind: 'canopy-carry-anatomy-v262', bodies: bodies.length, poses: count, maximumContactError: worst }));
});
