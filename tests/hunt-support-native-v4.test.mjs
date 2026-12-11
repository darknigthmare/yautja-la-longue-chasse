import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { nativeMimicryWriterModuleV276 } from "./helpers/mimicry-native-writer-v276.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const [source, clientSource] = await Promise.all([
  readFile(root + "app/game/HuntCanvas.tsx", "utf8"), readFile(root + "app/game/GameClient.tsx", "utf8"),
]);
const nativeMimicryWriter = nativeMimicryWriterModuleV276(clientSource);
function nativeAnchor(marker, from) {
  if (typeof marker === "string") return { index: source.indexOf(marker, from), length: marker.length };
  const match = source.slice(from).match(marker);
  return { index: match ? from + match.index : -1, length: match?.[0].length ?? 0 };
}
function nativeSlice(start, end, from = 0) {
  const first = nativeAnchor(start, from);
  const last = nativeAnchor(end, first.index + first.length);
  assert.ok(first.index >= 0 && last.index > first.index, `native callback is still identifiable: ${start}`);
  return source.slice(first.index, last.index);
}
// Execute the actual component callbacks, including CSS scaling and the early
// return before melee. Only their React refs/host effects are injected; there is
// no duplicate pointer algorithm, flight controller or hound implementation.
const pointerDeclarations = nativeSlice("  const pressAction = useCallback", "  const makeHoldHandlers = useCallback");
const updatePointer = nativeSlice("  const updatePointerScreen = useCallback", "  const weapon = equippedWeapon");
const canvasStart = source.indexOf("        <canvas");
const pointerAttribute = nativeSlice("          onPointerDown={", "          onPointerUp=", canvasStart).trim();
const pointerCallback = pointerAttribute.slice("onPointerDown={".length, -1);
const blurCallback = nativeSlice("    const onBlur = () => {", "    pauseForHostRef.current=onBlur;");
const stopVocalsDeclaration = source.match(/^    const stopVocals = .*;$/m)?.[0];
assert.ok(stopVocalsDeclaration, "the real audio, face and mask release remains identifiable");
const previewLifecycleV277 = nativeSlice("    let publishedMimicryPreviewV277:", "    const stopVocals =");
const presentationGateComment = source.match(/^[ \t]*\/\/ (?:A|The) presentation gate never advances/m)?.[0];
assert.ok(presentationGateComment, "the initialization guard ends at the presentation gate");
const resumeDeclarations = [...source.matchAll(/^[ \t]*(?:const|let)\s+invalidResume\s*=/gm)];
assert.equal(resumeDeclarations.length, 1, "one real initialization resume declaration");
const apprenticeTrialGuard = nativeSlice(/^[ \t]*(?:const|let)\s+invalidApprenticeTrialV5\s*=/m,
  /^[ \t]*game\.nativeBoardingV13\s*=/m);
const resumeGuard = nativeSlice(resumeDeclarations[0][0], presentationGateComment);
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, stepGame, updateReconDrone, issueHuntScoutCommandV1, huntScoutWorldV1,
    requestHuntScoutTargetV4, clearHuntScoutTargetV4, refreshHuntScoutTargetV4,
    attachHoundV147, updateHoundV147, captureCheckpoint, restoreCheckpoint, houndTrackingCheckpointMatchesV4,
    serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, VIEW_WIDTH, VIEW_HEIGHT};
  export {defaultSave} from './save';
  import {defaultSave as nativeDefaultSaveV4, writeSaveWithStatus as nativeWriteSaveV4} from './save';
  import {createNativeMimicryWriterV276} from 'qa-native-mimicry-writer-v276';
  export {MISSION_BY_ID} from './data';
  export {createTrackMark} from './systems/huntSystems';
  export function decodeFieldCheckpointJson(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
  export function nativePointerDownV4(game, loadout, appearance, input, event) {
    const useCallback = callback => callback;
    const assetsReady = true;
    // This support scenario uses the native lateral view and the actual
    // equipped weapon; the copied pointer callback still selects its action.
    const firstPersonModeV1 = "classic", firstPersonGearV1 = null;
    const weapon = equippedWeapon(loadout, game.player.activeWeaponSlot);
    const weaponGameplay = resolveWeaponModelGameplay(weapon.id, selectedProducedArsenal(appearance, weapon.id)?.id);
    const missionOpeningActiveRef = {current: false}, inputRef = {current: input};
    const scoutTargetActionRefV4 = {current: request => requestHuntScoutTargetV4(game, loadout, appearance, request)};
    ${pointerDeclarations}
    ${updatePointer}
    return (${pointerCallback})(event);
  }
  export function nativeBlurV4(game, mission, input) {
    let lastObservedPaused = game.paused;
    let vocalAudio = null, openingInterruptedV14 = false;
    const openingActive = false;
    let mimicryStops = 0;
    const nativeMimicryAudioV275 = createMimicryAudioV275({});
    const mimicryAudioV275 = { ...nativeMimicryAudioV275,
      stop: () => { mimicryStops++; nativeMimicryAudioV275.stop(); } };
    let previewOutputStopsV277 = 0, previewOutputDisposalsV277 = 0, previewDisplayV277 = null;
    const setMimicryPreviewStateV277 = next => { previewDisplayV277 = next; };
    // Real preview controller, with a controlled output port because this
    // lifecycle VM has no WebAudio. Its native stop/publication slice is below.
    const mimicryPreviewV277 = createMimicryPreviewV277({availableClipIds: ['yautja-click'],
      createYautjaVocalAudio: () => ({setSpatial() {}, cue: () => ({duration: 1.1, time: () => 0}),
        stop() { previewOutputStopsV277++; }, dispose() { previewOutputDisposalsV277++; }}),
    });
    ${previewLifecycleV277}
    const previewBeforeV277 = mimicryPreviewV277.toggle('yautja-click',
      {nowSeconds: 1, paused: true, alive: true, hidden: false});
    publishMimicryPreviewV277(previewBeforeV277);
    ${stopVocalsDeclaration}
    const setUi = () => {}, emitPersistence = () => {}, persistHuntRef = {current: null};
    ${blurCallback}
    onBlur();
    return { lastObservedPaused, mimicryStops, previewBeforeV277, previewDisplayV277,
      previewOutputStopsV277, previewOutputDisposalsV277 };
  }
  export function nativeResumeGateV4(game, mission, snapshotText, retryText) {
    const resumeSnapshot = snapshotText === null ? null : JSON.parse(snapshotText);
    const resumeRetryCheckpoint = retryText === null ? null : JSON.parse(retryText);
    const restoredHunt = deserializeActiveHuntCheckpoint(resumeSnapshot);
    const restoredRetry = deserializeActiveHuntCheckpoint(resumeRetryCheckpoint);
    const encounterRun = Number(game.huntRites.runId.slice(mission.id.length + 1));
    const frozenReserveCaptureV2 = game.reserveCaptureV2?.config;
    // Retain the native trial initializer and its actual departure identity,
    // including the ordinary support fixture with no apprentice owner.
    const frozenApprenticeTrialV5 = game.insertion?.apprenticeTrialV5?.intent;
    ${apprenticeTrialGuard}
    let failureCalls = 0;
    const resumeFailureRef = {current: () => { failureCalls++; }};
    // The full resume slice now installs both management callbacks. Bind their
    // real writer/audio dependencies instead of approving persistence in a stub.
    const disk = new Map(), key = 'native-support-resume-v4';
    const storage = { get length() { return disk.size; }, key: index => [...disk.keys()][index] ?? null,
      getItem: name => disk.get(name) ?? null, setItem: (name, value) => disk.set(name, value),
      removeItem: name => disk.delete(name), clear: () => disk.clear() };
    const seeded = nativeWriteSaveV4(nativeDefaultSaveV4('2026-12-08T12:00:00.000Z'), storage, key);
    if (!seeded.persisted) throw Error('Native resume fixture campaign was not persisted: ' + seeded.failure);
    const saveRef = {current: seeded.save}, pendingMimicryProgramRefV276 = {current: null};
    let saveFailure = null, mimicryError = null, publishedUi = null;
    const frozenMimicryClipIdsV275 = availableMimicryClipsV275([]).map(clip => clip.id);
    const frozenMimicryProfileV276 = normalizeMimicryProfileV276(seeded.save.mimicryProfileV276,
      {owner: seeded.save.createdAt, availableClipIds: frozenMimicryClipIdsV275});
    const mimicryWriterRefV276 = {current: createNativeMimicryWriterV276({owner: seeded.save.createdAt,
      storage, key, saveRef, setSave: next => { saveRef.current = next; }, setSaveFailure: failure => { saveFailure = failure; }})};
    const mimicryProgramActionRefV275 = {current: null}, mimicryDeviceActionRefV276 = {current: null};
    const mimicryAudioV275 = createMimicryAudioV275({});
    const setMimicryPersistenceErrorV276 = message => { mimicryError = message; };
    const setUi = next => { publishedUi = next; };
    const window = {queueMicrotask: callback => callback()};
    // No companion-death callbacks are installed for this campaign fixture.
    // The real resume slice validates its known receipts and installs its
    // actual retry callback into these host refs.
    const companionDeathCallbacksRefV4 = {current: {known: [], write: undefined}};
    const retryCompanionDeathRefV4 = {current: () => undefined};
    const inputRef = {current: {pressed: new Set()}};
    ${resumeGuard}
    return {invalidResume: Boolean(invalidResume), failureCalls, game};
  }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent",
  plugins: [{ name: "native-support-campaign-writer", setup(builder) {
    builder.onResolve({ filter: /^qa-native-mimicry-writer-v276$/ }, () => ({ path: "writer", namespace: "qa" }));
    builder.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ contents: nativeMimicryWriter,
      loader: "ts", resolveDir: root + "app/game" }));
  } }],
});
const loaded = { exports: {} }, page = { focused: true, hidden: false };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { get hidden() { return page.hidden; }, hasFocus: () => page.focused },
  navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const FALCONER = "falconer-drone", WITCH = "witch-scout-drone-phg";
const hound = { id: "breche", catalogueId: "tracker-hound-2010", name: "Brèche", condition: "ready", bond: 100,
  sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null };

/** Real factory, real enemy identity, actual tracks, actual order/resource
 * pipeline. The quiet fixture only removes unrelated hazards and movement. */
function nativeFixture(kind = FALCONER) {
  page.focused = true; page.hidden = false;
  const save = m.defaultSave("2026-12-08T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "recon-drone"];
  save.inventory.weaponUpgrades["recon-drone"] = 0;
  save.appearance.producedArsenalSelections = { "recon-drone": kind };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "tracking"; state.paused = false; state.elapsed = 10; state.huntRites.elapsed = 10;
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.player.x = 200; state.player.y = state.world.floorY - state.player.height;
  state.player.previousY = state.player.y; state.player.grounded = true; state.player.climbing = false;
  state.player.velocityX = 0; state.player.velocityY = 0; state.player.facing = 1;
  state.player.activeWeaponSlot = 1; state.player.weaponAmmo = [-1, -1]; state.player.energy = 100;
  state.player.weaponCooldown = 0; state.player.attackFlash = 0; state.energyWeaponsLocked = false;
  const enemy = state.enemies[0]; assert.ok(enemy);
  Object.assign(enemy, { active: true, alive: true, health: 100, maxHealth: 100, scanned: false,
    x: state.player.x + 450, y: state.world.floorY - enemy.height,
    moveSpeed: 0, attackCooldown: 1000, damage: 0, waveActivationAt: null });
  state.enemies = [enemy]; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  m.attachHoundV147(state, hound);
  const f = { save, mission, state, enemy, input, kind };
  addTrack(f, "real-prey-footprint", state.houndFieldV147.x + 130);
  return f;
}
function addTrack(f, id, x, at = f.state.elapsed - 1) {
  const track = { ...m.createTrackMark({ id, sourceId: f.enemy.id, position: { x, y: f.state.world.floorY }, facing: 1,
    velocityX: 120, elapsedSeconds: at,
    surface: { id: "native-v4-mud", x: 0, y: f.state.world.floorY, width: f.state.world.width, height: 24,
      material: "mud", footprintPersistenceSeconds: 100, scentRetention: 1, movementMultiplier: 1, baseNoise: 0.1, mudDepth: 0.4 },
    mud: { coating: 0.2, wetness: 0.3, thermalVisibility: 1, cloakShimmer: 0, footprintMultiplier: 1, scentMultiplier: 1 } }),
    ownerId: f.enemy.id, ownerLabel: "Piste constatée", ownerSpecies: "beast", strideIndex: 1 };
  f.state.tracks.push(track); return track;
}
function houndTick(f, order = null, dt = 1 / 60) {
  m.updateHoundV147(f.state, f.mission, f.input, dt, order, null, f.save.appearance);
  f.state.elapsed += dt;
}
const activeScout = f => f.state.player.weaponMechanics?.scoutsV1?.[f.kind];
const scoutCommand = (f, command) => m.issueHuntScoutCommandV1(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, { kind: f.kind, command });
const target = (f, request) => m.requestHuntScoutTargetV4(f.state, f.save.loadout, f.save.appearance, request);
function fly(f, seconds = 1.5) {
  scoutCommand(f, { type: "deploy" }); assert.ok(activeScout(f));
  for (let frame = 0; frame < Math.ceil(seconds * 60); frame++) m.updateReconDrone(f.state, f.save.loadout, f.save.appearance, 1 / 60);
  assert.equal(activeScout(f).phase, f.kind === WITCH ? "holding" : "following");
}
function step(f, dt = 1 / 60) {
  m.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", f.input, dt, () => {});
}
function decode(checkpoint) {
  const serialized = m.serializeActiveHuntCheckpoint(checkpoint, 0); assert.ok(serialized);
  return m.decodeFieldCheckpointJson(JSON.stringify(serialized));
}

test("native direct and cycled Pister never query a living prey's coordinates and clear the old live mark", () => {
  for (const cycled of [false, true]) {
    const f = nativeFixture();
    Object.defineProperties(f.enemy, { x: { configurable: true, get() { throw new Error("Unobserved living prey x was read"); } },
      y: { configurable: true, get() { throw new Error("Unobserved living prey y was read"); } } });
    f.state.houndMarkV147 = { houndId: hound.id, preyId: f.enemy.id, until: f.state.elapsed + 6 };
    if (cycled) f.input.pressed.add("houndOrder");
    houndTick(f, cycled ? null : "track");
    assert.equal(f.state.houndFieldV147.order, "track"); assert.equal(f.state.houndTrackingV4.phase, "following");
    assert.equal(f.state.houndTrackingV4.target.x, f.state.tracks[0].x); assert.equal(f.state.houndMarkV147, null);
    houndTick(f); assert.equal(f.state.houndMarkV147, null);
  }
});

test("native moving prey without new footprints leaves the dog at the evidence and ends in trail loss", () => {
  const f = nativeFixture(), traceX = f.state.tracks[0].x;
  houndTick(f, "track");
  for (let i = 0; i < 145; i++) { f.enemy.x += 40; houndTick(f, null, 0.05); }
  assert.equal(f.state.houndTrackingV4.phase, "lost"); assert.ok(f.state.houndFieldV147.x <= traceX);
  assert.equal(f.state.houndFieldV147.ordersCompleted, 1); assert.equal(f.state.houndMarkV147, null);
  assert.equal(f.enemy.health, 100); assert.equal(f.enemy.scanned, false); assert.equal(f.state.kills, 0);
  addTrack(f, "new-observed-print", traceX + 80, f.state.elapsed);
  houndTick(f);
  assert.equal(f.state.houndTrackingV4.phase, "following"); assert.equal(f.state.houndTrackingV4.target.traceId, "track:new-observed-print");
});

test("native tracking and recall keep the whole hound body behind a solid beam while allowing one-way ledges", () => {
  for (const order of ["track", "recall"]) {
    const f = nativeFixture(), start = f.state.houndFieldV147.x, targetX = f.state.tracks[0].x;
    // This beam intersects the top of the real 54 px body, above the scent and
    // low-body rays. Only the native movement resolver can stop the animal.
    const beam = { id: "hound-head-clearance", x: start + 80, y: f.state.world.floorY - 54,
      width: 20, height: 10, collision: "solid" };
    f.state.world.platforms.push(beam);
    if (order === "recall") f.state.player.x = targetX - f.state.player.width / 2;
    houndTick(f, order);
    for (let frame = 0; frame < 60; frame++) houndTick(f);
    assert.ok(f.state.houndFieldV147.x > start, `${order}: the real command moves toward its destination`);
    assert.ok(f.state.houndFieldV147.x <= beam.x - 30 + 0.001, `${order}: the whole 60 px body stops before the beam`);
    assert.equal(f.state.houndFieldV147.y, f.state.world.floorY);
    beam.collision = "one-way";
    for (let frame = 0; frame < 60; frame++) houndTick(f);
    assert.ok(f.state.houndFieldV147.x > beam.x + beam.width, `${order}: a one-way ledge does not block ground travel`);
    assert.ok(f.state.houndFieldV147.x <= targetX, `${order}: the actual destination still bounds travel`);
  }
});

test("native checkpoint round trip restores the same hound and exact proof while discarding transient pose/target editor", () => {
  const f = nativeFixture(); houndTick(f, "track"); houndTick(f);
  assert.equal(target(f, { type: "begin", order: "scout" }), true);
  const tracking = plain(f.state.houndTrackingV4), checkpoint = m.captureCheckpoint(f.state, "resume");
  for (const key of ["scoutTargetV4", "scoutTargetPreviewsV4", "scoutTargetPreviewAtV4", "houndMotionV4"]) assert.equal(key in checkpoint, false, key);
  assert.deepEqual(plain(checkpoint.houndTrackingV4), tracking);
  const saved = decode(checkpoint); assert.ok(saved, "native semantic checkpoint decoding accepts V4 evidence");
  const restored = m.restoreCheckpoint(f.state, saved.checkpoint, "resume");
  assert.doesNotMatch(restored.message, /refusée/); assert.equal(restored.paused, true);
  assert.equal(restored.houndFieldV147.houndId, hound.id); assert.deepEqual(plain(restored.houndTrackingV4), tracking);
  assert.equal(restored.houndMotionV4, undefined); assert.equal(restored.scoutTargetV4, undefined); assert.equal(restored.houndMarkV147, null);
  restored.houndTrackingV4.target.x += 1;
  assert.deepEqual(plain(saved.checkpoint.houndTrackingV4), tracking, "restore detaches its observed point");
});

test("native resume refuses an invented evidence point and foreign hound/run even with a recomputed archive checksum", () => {
  const f = nativeFixture(); houndTick(f, "track");
  const checkpoint = m.captureCheckpoint(f.state, "resume"), original = plain(f.state.houndTrackingV4);
  const moved = { ...checkpoint, houndTrackingV4: plain(checkpoint.houndTrackingV4) }; moved.houndTrackingV4.target.x += 17;
  const decoded = decode(moved); assert.ok(decoded, "well-typed geometry reaches the scene proof check");
  const refused = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.match(refused.message, /piste du molosse.*reprise refusée/); assert.equal(refused.paused, true);
  assert.deepEqual(plain(refused.houndTrackingV4), original);
  for (const mutation of [state => { state.houndId = "foreign-hound"; }, state => { state.runId = "foreign-run"; }]) {
    const forged = { ...checkpoint, houndTrackingV4: plain(checkpoint.houndTrackingV4) }; mutation(forged.houndTrackingV4);
    assert.equal(decode(forged), null);
  }
  m.attachHoundV147(f.state, { ...hound, id: "silex" });
  const wrongHound = m.restoreCheckpoint(f.state, checkpoint, "resume");
  assert.equal(wrongHound.houndFieldV147.houndId, "silex");
  assert.equal(wrongHound.paused, true); assert.equal(wrongHound.houndTrackingV4, undefined);
  assert.equal(wrongHound.message, "Le chien enregistré ne correspond pas à cette sortie ; reprise refusée.");
});

test("pre-resume hound proof gate accepts exact/legacy evidence and rejects forged or unavailable ownership", () => {
  const f = nativeFixture(); houndTick(f, "track");
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  assert.equal(m.houndTrackingCheckpointMatchesV4(f.state, checkpoint), true);
  const forged = { ...checkpoint, houndTrackingV4: plain(checkpoint.houndTrackingV4) }; forged.houndTrackingV4.target.x += 17;
  assert.equal(m.houndTrackingCheckpointMatchesV4(f.state, forged), false);
  assert.equal(m.houndTrackingCheckpointMatchesV4(f.state, { ...checkpoint, tracks: [] }), false);
  assert.equal(m.houndTrackingCheckpointMatchesV4({ ...f.state, houndFieldV147: undefined }, checkpoint), false);
  const foreign = { ...f.state, houndFieldV147: { ...f.state.houndFieldV147, houndId: "silex" } };
  assert.equal(m.houndTrackingCheckpointMatchesV4(foreign, checkpoint), false);
  const legacy = { ...checkpoint }; delete legacy.houndTrackingV4;
  assert.equal(m.houndTrackingCheckpointMatchesV4(f.state, legacy), true);
  assert.equal(m.houndTrackingCheckpointMatchesV4({ ...f.state, houndFieldV147: undefined }, legacy), true);
});

test("actual initialization guard reports invalid tracking before resume for either archive and preserves legacy saves", () => {
  const f = nativeFixture(); houndTick(f, "track");
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const text = value => JSON.stringify(m.serializeActiveHuntCheckpoint(value, 0));
  const valid = text(checkpoint);
  const forged = { ...checkpoint, houndTrackingV4: plain(checkpoint.houndTrackingV4) }; forged.houndTrackingV4.target.x += 17;
  const bad = text(forged); assert.ok(m.decodeFieldCheckpointJson(bad), "typed evidence reaches the new strong initialization gate");
  const initial = () => {
    const game = { ...f.state, elapsed: 0, paused: false, houndTrackingV4: undefined, houndMotionV4: undefined };
    m.attachHoundV147(game, hound); return game;
  };
  const normal = m.nativeResumeGateV4(initial(), f.mission, valid, valid);
  assert.equal(normal.invalidResume, false); assert.equal(normal.failureCalls, 0);
  assert.deepEqual(plain(normal.game.houndTrackingV4), plain(checkpoint.houndTrackingV4));
  for (const [snapshot, retry] of [[bad, valid], [valid, bad]]) {
    const game = initial(), result = m.nativeResumeGateV4(game, f.mission, snapshot, retry);
    assert.equal(result.invalidResume, true); assert.equal(result.failureCalls, 1);
    assert.equal(result.game, game, "the failure path does not install a different live game");
    assert.equal(result.game.paused, true); assert.equal(result.game.houndTrackingV4, undefined);
    assert.equal(result.game.elapsed, 0);
  }
  const legacy = { ...checkpoint }; delete legacy.houndTrackingV4;
  const restoredLegacy = m.nativeResumeGateV4(initial(), f.mission, text(legacy), text(legacy));
  assert.equal(restoredLegacy.invalidResume, false); assert.equal(restoredLegacy.failureCalls, 0);
  assert.equal(restoredLegacy.game.houndTrackingV4, undefined);
  const noHound = { ...initial(), houndFieldV147: undefined };
  const missing = m.nativeResumeGateV4(noHound, f.mission, valid, null);
  assert.equal(missing.invalidResume, true); assert.equal(missing.failureCalls, 1);
});

test("native retry removes transient traces and resumes Pister seeking actual new evidence", () => {
  const f = nativeFixture(); houndTick(f, "track");
  const checkpoint = decode(m.captureCheckpoint(f.state, "retry")); assert.ok(checkpoint);
  f.state = m.restoreCheckpoint(f.state, checkpoint.checkpoint, "retry");
  assert.doesNotMatch(f.state.message, /refusée/); assert.equal(f.state.paused, false);
  assert.equal(f.state.tracks.length, 0); assert.equal(f.state.houndTrackingV4, undefined); assert.equal(f.state.houndMarkV147, null);
  const position = f.state.houndFieldV147.x;
  houndTick(f);
  assert.equal(f.state.houndTrackingV4.phase, "seeking"); assert.equal(f.state.houndTrackingV4.target, null);
  assert.equal(f.state.houndFieldV147.x, position); assert.equal(f.state.houndFieldV147.ordersCompleted, 0);
});

test("native canvas callback scales CSS coordinates with the live camera and consumes selection before melee", () => {
  const f = nativeFixture(WITCH); fly(f);
  f.state.cameraX = 400; f.state.cameraY = -180;
  assert.equal(target(f, { type: "begin", order: "patrol" }), true);
  f.state.cameraX = 620; f.state.cameraY = -100;
  const before = plain(activeScout(f)), energy = f.state.player.energy, health = f.enemy.health;
  let focused = 0, prevented = 0;
  const event = { button: 0, clientX: 90, clientY: 60, pointerId: 1,
    currentTarget: { focus() { focused++; }, getBoundingClientRect() { return { left: 30, top: 20, width: m.VIEW_WIDTH / 2, height: m.VIEW_HEIGHT / 2 }; } },
    preventDefault() { prevented++; } };
  m.nativePointerDownV4(f.state, f.save.loadout, f.save.appearance, f.input, event);
  assert.deepEqual(plain(f.input.pointerScreen), { x: 120, y: 80 });
  assert.deepEqual(plain(f.state.scoutTargetV4.point), { x: 740, y: -20 });
  assert.equal(f.state.scoutTargetV4.selecting, false); assert.equal(focused, 1); assert.equal(prevented, 1);
  assert.equal(f.input.pressed.has("melee"), false); assert.equal(f.state.projectiles.length, 0);
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(f.state.player.energy, energy); assert.equal(f.enemy.health, health);
  assert.equal(f.input.scoutCommandV1 ?? null, null, "selection never queues an order");
  // The same native callback still produces normal combat input after closing.
  m.clearHuntScoutTargetV4(f.state);
  m.nativePointerDownV4(f.state, f.save.loadout, f.save.appearance, f.input, event);
  assert.equal(f.input.pressed.has("melee"), true);
});

test("native center selection reads the camera at click time and direct numeric edits use world bounds", () => {
  const f = nativeFixture();
  f.state.cameraX = 200; f.state.cameraY = -100;
  assert.equal(target(f, { type: "begin", order: "scout" }), true);
  const initial = plain(f.state.scoutTargetV4.point);
  f.state.cameraX += 250; f.state.cameraY -= 100;
  assert.equal(target(f, { type: "center" }), true);
  assert.notDeepEqual(plain(f.state.scoutTargetV4.point), initial); assert.equal(f.state.scoutTargetV4.selecting, false);
  assert.equal(f.state.scoutTargetV4.point.x, f.state.cameraX + m.VIEW_WIDTH / 2);
  assert.equal(f.state.scoutTargetV4.point.y, f.state.cameraY + m.VIEW_HEIGHT / 2);
  assert.equal(target(f, { type: "point", point: { x: -100, y: 9999 } }), true);
  assert.deepEqual(plain(f.state.scoutTargetV4.point), { x: 9, y: f.state.world.floorY - 9 });
});

test("native point confirmation changes the actual flight once, without another launch debit or new disposable unit", () => {
  const f = nativeFixture(WITCH); fly(f);
  target(f, { type: "begin", order: "scout" });
  const point = { x: activeScout(f).x + 80, y: activeScout(f).y - 30 };
  assert.equal(target(f, { type: "point", point }), true);
  assert.equal(f.state.scoutTargetPreviewsV4.scout.accepted, true);
  const before = plain(activeScout(f)), energy = f.state.player.energy;
  assert.equal(before.phase, "holding");
  f.input.scoutCommandV1 = { kind: f.kind, command: { type: "scout", point: plain(f.state.scoutTargetV4.point) } };
  step(f);
  const after = activeScout(f);
  assert.equal(after.phase, "scouting"); assert.deepEqual(plain(after.goal), point);
  assert.equal(after.deploymentSerial, before.deploymentSerial); assert.equal(after.charges, before.charges);
  assert.ok(after.resource < before.resource, "actual simulated flight spends endurance over time");
  assert.ok(f.state.player.energy >= energy, "no second launch energy debit; passive regeneration may run");
  assert.equal(f.input.scoutCommandV1, null); assert.equal(f.enemy.health, 100); assert.equal(f.state.kills, 0);
});

test("pause in the same frame cancels a queued point order and clears preview without consuming support", () => {
  const f = nativeFixture(WITCH); fly(f);
  target(f, { type: "begin", order: "scout" });
  target(f, { type: "point", point: { x: activeScout(f).x + 90, y: activeScout(f).y } });
  const before = plain(activeScout(f)), energy = f.state.player.energy, elapsed = f.state.elapsed;
  f.input.scoutCommandV1 = { kind: f.kind, command: { type: "scout", point: plain(f.state.scoutTargetV4.point) } };
  f.input.pressed.add("pause"); step(f);
  assert.equal(f.state.paused, true); assert.equal(f.state.scoutTargetV4, undefined); assert.equal(f.state.scoutTargetPreviewsV4, undefined);
  assert.equal(f.input.scoutCommandV1, null); assert.deepEqual(plain(activeScout(f)), before);
  assert.equal(f.state.player.energy, energy); assert.equal(f.state.elapsed, elapsed);
  assert.equal(target(f, { type: "begin", order: "patrol" }), false);
  scoutCommand(f, { type: "scout", point: { x: before.x + 50, y: before.y } });
  assert.deepEqual(plain(activeScout(f)), before);
});

test("the actual blur callback clears selected point, pending commands and held inputs before freezing the native scene", () => {
  const f = nativeFixture(WITCH); fly(f);
  target(f, { type: "begin", order: "patrol" });
  target(f, { type: "point", point: { x: activeScout(f).x + 80, y: activeScout(f).y } });
  f.input.scoutCommandV1 = { kind: f.kind, command: { type: "patrol", point: plain(f.state.scoutTargetV4.point) } };
  f.input.keyboardHeld.add("right"); f.input.touchHeld.add("aim"); f.input.pressed.add("melee");
  const before = plain(activeScout(f)), energy = f.state.player.energy;
  const blurred = m.nativeBlurV4(f.state, f.mission, f.input);
  assert.equal(blurred.mimicryStops, 1, "native focus loss stops the mimicry audio player exactly once");
  assert.equal(blurred.previewBeforeV277.status, "playing");
  assert.equal(blurred.previewDisplayV277.status, "idle", "the native blur callback also clears the separate paused audition");
  assert.equal(blurred.previewOutputStopsV277, 1);
  assert.equal(blurred.previewOutputDisposalsV277, 1);
  assert.equal(blurred.lastObservedPaused, true);
  assert.equal(f.state.paused, true); assert.equal(f.state.scoutTargetV4, undefined); assert.equal(f.state.scoutTargetPreviewsV4, undefined);
  assert.equal(f.input.scoutCommandV1, null); assert.equal(f.input.pressed.size, 0); assert.equal(f.input.keyboardHeld.size, 0); assert.equal(f.input.touchHeld.size, 0);
  step(f, 2);
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(f.state.player.energy, energy);
});

test("native focus polling also discards a queued point order before a hidden page can advance it", () => {
  const f = nativeFixture(); fly(f); target(f, { type: "begin", order: "scout" });
  const before = plain(activeScout(f)), elapsed = f.state.elapsed;
  f.input.scoutCommandV1 = { kind: f.kind, command: { type: "scout", point: { x: before.x + 70, y: before.y } } };
  page.focused = false;
  try { step(f); } finally { page.focused = true; }
  assert.equal(f.state.paused, true); assert.equal(f.state.scoutTargetV4, undefined); assert.equal(f.input.scoutCommandV1, null);
  assert.deepEqual(plain(activeScout(f)), before); assert.equal(f.state.elapsed, elapsed);
});

test("native point editor gates dead/finished states, missing equipment and a different sortie model", () => {
  for (const mutate of [f => { f.state.phase = "dead"; }, f => { f.state.phase = "finished"; }, f => { f.state.player.health = 0; },
    f => { f.save.loadout.weaponIds = ["wristblades", "combistick"]; }, f => { f.state.supportLeaseV2 = { kind: WITCH }; }]) {
    const f = nativeFixture(); mutate(f);
    const energy = f.state.player.energy;
    assert.equal(target(f, { type: "begin", order: "scout" }), false); assert.equal(f.state.scoutTargetV4, undefined);
    assert.equal(f.state.player.energy, energy); assert.equal(activeScout(f), undefined);
  }
  const f = nativeFixture(); target(f, { type: "begin", order: "scout" }); f.state.paused = true;
  m.refreshHuntScoutTargetV4(f.state, true);
  assert.equal(f.state.scoutTargetV4, undefined); assert.equal(f.state.scoutTargetPreviewsV4, undefined);
});
