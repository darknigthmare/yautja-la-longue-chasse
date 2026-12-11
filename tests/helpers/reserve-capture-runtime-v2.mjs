import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1 } from './reserve-intake-campaign-v1.mjs';

const caches = new WeakMap();
/** Load the real closed-over Canvas functions, sharing every dependency with
 * the campaign loader. No alternate physics, capture reducer or writer exists
 * in this harness. This compiles in memory and writes no bundle to disk. */
export function reserveCaptureRuntimeV2(source = homeworldSceneSsrV78(), root = process.cwd()) {
  if (caches.has(source)) return caches.get(source);
  const file = path.resolve(root, 'app/game/HuntCanvas.tsx');
  const exported = fs.readFileSync(file, 'utf8') + '\nexport { makeGameState, activateGearSlot, updateHuntTraps, manageNativeHuntDeviceV276, interact, updateRegularEnemy, stepGame, resultFor, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint, hurtPlayer, commandHunterBiomaskV1, updateHunterBiomaskV1, beginBoardingDecisionV13, boardingDecisionReportV13, beginBoardingReturnV13, stepBoardingNativeReturnV13, boardingNativeHuntPersistenceKeyV14, HuntHeldControls };\n';
  const code = ts.transpileModule(exported, { fileName: file, compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText.replace(/\bimport\.meta\.url\b/g, JSON.stringify(pathToFileURL(file).href));
  const requirePackage = createRequire(path.join(root, 'package.json')), mod = { exports: {} };
  const localRequire = specifier => {
    if (!specifier.startsWith('.')) return requirePackage(specifier);
    const candidate = path.resolve(path.dirname(file), specifier);
    const resolved = [candidate, candidate + '.ts', candidate + '.tsx', candidate + '.json']
      .find(value => fs.existsSync(value) && fs.statSync(value).isFile());
    assert(resolved, 'real Canvas dependency exists: ' + specifier);
    return source.load(path.relative(root, resolved));
  };
  new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
  const runtime = mod.exports;
  const api = source.load('app/game/systems/reserveCaptureExpeditionV2.ts');
  const proof = source.load('app/game/systems/huntCaptureV2.ts');
  const catalogue = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
  const result = { source, runtime, api, proof, catalogue };
  caches.set(source, result); return result;
}

export const RESERVE_CAPTURE_FIXTURE_V2 = Object.freeze({
  source: 'hunt-ecology-v8', definitionId: 'oseris-iv--amber-jaw-stalker',
  marine: { source: 'isles-fauna-v1', definitionId: 'requin' },
  flying: { source: 'isles-fauna-v1', definitionId: 'aigle' },
  note: 'Rank, past hunts and an owned netgun are declared prerequisites. Clan foundation and personal ship acquisition use their real reducers. All capture, restraint, securing and boarding inputs are played by the native Canvas engine; no body position, health, restraint, receipt or counter is injected.',
});

/** Shared canonical departure for source, writer, and browser fixtures. */
export function reserveCaptureCampaignV2(options = {}) {
  const source = options.source ?? homeworldSceneSsrV78();
  const campaign = reserveIntakeCampaignV1(source, { owner: options.owner ?? '2026-12-09T15:00:00.000Z',
    key: options.key ?? 'reserve-capture-expedition-v2' });
  const ready = campaign.game.save;
  const prerequisite = { ...ready, inventory: { ...ready.inventory,
    unlockedGearIds: [...new Set([...ready.inventory.unlockedGearIds, 'netgun'])] } };
  const written = campaign.saves.writeSaveWithStatus(prerequisite, campaign.game.storage, campaign.game.key);
  assert(written.persisted, written.failure); campaign.game.save = written.save;
  return { ...campaign, ...reserveCaptureRuntimeV2(source), fixture: RESERVE_CAPTURE_FIXTURE_V2 };
}

export function reserveCaptureNativeStateV2(harness, save, session) {
  const { runtime, api } = harness, scene = api.reserveCaptureExpeditionSceneV2(session.config);
  assert(scene, 'the selected source has its real authored approach');
  const shipId = harness.source.load('app/game/systems/shipReceiptV161.ts').shipReceiptV161(save).receipt?.shipId;
  assert(shipId, 'native expedition uses the acquired personal ship');
  const state = runtime.makeGameState(scene.mission, session.loadout, save.inventory, save.settings.difficultyId,
    session.biomaskV3?.appearance ?? save.appearance, false, false, session.config.sourceBatch, save.exploration,
    { version: 1, method: 'ship', team: 'solo' }, session.config.sourceRunId, shipId, scene.level,
    undefined, [], session.recoveryV2.moveSpeedMultiplier, undefined, undefined, session.recoveryV2.mode, true, session.config, session.biomaskV3?.flight ?? undefined);
  const input = { keyboardHeld: new Set(), touchHeld: new runtime.HuntHeldControls(), gamepadHeld: new Set(), pressed: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  return { scene, state, input };
}

/** Walk, aim, use the actual owned net slot, secure at hand reach, walk back,
 * board, and let the native dropship complete. Only the public input sets and
 * pointer coordinates are written. Observation never changes simulation data.
 * The default persists every relevant transition through the canonical writer. */
export function playReserveCaptureV2(harness, options = {}) {
  const { api, runtime, game, saves, proof } = harness;
  const commands = [], inputs = [];
  function commit(command) {
    const previous = game.save, result = api.runReserveCaptureExpeditionCommandV2(previous, command);
    assert(result.ok, command.type + ': ' + result.message);
    const proposed = { ...previous, ...result.update };
    assert.equal(api.reserveCaptureExpeditionSuccessorV2(previous, proposed), true, 'the source command replays exactly');
    if (options.persist !== false) {
      const written = saves.writeSaveWithStatus(proposed, game.storage, game.key);
      assert(written.persisted, command.type + ': ' + written.failure); game.save = written.save;
    } else game.save = proposed;
    commands.push(structuredClone(command)); return game.save.reserveCaptureExpeditionV2;
  }
  const before = structuredClone(game.save);
  let session = commit({ type: 'start', profileSource: options.source ?? RESERVE_CAPTURE_FIXTURE_V2.source,
    profileDefinitionId: options.definitionId ?? RESERVE_CAPTURE_FIXTURE_V2.definitionId,
    expectedRevision: game.save.reserveCaptureExpeditionV2?.revision ?? 0,
    commandId: `capture-fixture-start:${(game.save.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1}` });
  const startSave = structuredClone(game.save);
  const { scene, state, input } = reserveCaptureNativeStateV2(harness, game.save, session);
  let report = null, lastKey = '', lastTime = -1;
  const actor = state.enemies[0], observed = { wasRestrained: false, securedAt: null, boardPhases: [], aquaticPositions: [], flyingPositions: [] };
  function persistState() {
    const snapshot = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
    assert(snapshot, 'the native checkpoint serializes');
    assert(runtime.deserializeActiveHuntCheckpoint(snapshot, scene.level), 'the full native checkpoint decoder accepts the source');
    session = commit(api.reserveCaptureCheckpointCommandV2(session, { snapshot, elapsed: state.elapsed }));
    lastKey = JSON.stringify([state.reserveCaptureV2, state.dropShip?.phase ?? null, state.arsenal.sequence,
      state.arsenal.recoveredDevicesV276 ?? []]); lastTime = state.elapsed;
  }
  persistState();
  const netSlot = session.loadout.gearIds.indexOf('netgun');
  const profile = harness.catalogue.reserveCaptureDefinitionV2(session.config.profileSource, session.config.profileDefinitionId);
  for (let frame = 0; frame < (options.maxFrames ?? 4_800) && !report; frame++) {
    input.keyboardHeld.clear(); input.pressed.clear();
    const playerX = state.player.x + state.player.width / 2, playerY = state.player.y + state.player.height / 2;
    const targetX = actor.x + actor.width / 2, targetY = actor.y + actor.height / 2;
    if (!state.reserveCaptureV2.secure) {
      const nearestX = Math.max(actor.x, Math.min(actor.x + actor.width, playerX));
      const nearestY = Math.max(actor.y, Math.min(actor.y + actor.height, playerY));
      const reach = Math.hypot(nearestX - playerX, nearestY - playerY);
      if (actor.restrainedUntil > state.elapsed && state.reserveCaptureV2.net && reach <= proof.HUNT_CAPTURE_REACH_V2) input.pressed.add('interact');
      else if (Math.abs(targetX - playerX) > 65) input.keyboardHeld.add(targetX > playerX ? 'right' : 'left');
      if ((!state.reserveCaptureV2.net || actor.restrainedUntil <= state.elapsed) && Math.hypot(targetX - playerX, targetY - playerY) < 400 &&
          state.arsenal.slots[netSlot].charges > 0 && state.arsenal.slots[netSlot].cooldownRemainingSeconds === 0) {
        input.keyboardHeld.add('aim');
        input.pointerScreen = { x: targetX - state.cameraX, y: targetY - (state.cameraY ?? 0) };
        input.pressed.add(netSlot === 0 ? 'gearOne' : 'gearTwo');
      }
    } else if (Math.abs(playerX - state.world.extraction.x) > 55) input.keyboardHeld.add(playerX < state.world.extraction.x ? 'right' : 'left');
    else if (state.dropShip?.phase === 'hover') input.pressed.add('interact');
    if (input.pressed.size || frame % 60 === 0) inputs.push({ frame, held: [...input.keyboardHeld], pressed: [...input.pressed], pointer: input.pointerScreen && { ...input.pointerScreen } });
    runtime.stepGame(state, scene.mission, session.loadout, game.save.inventory, game.save.appearance,
      game.save.settings.difficultyId, input, 1 / proof.HUNT_CAPTURE_TICKS_V2, result => { report = result; });
    if (state.reserveCaptureV2.net) observed.wasRestrained = true;
    if (state.reserveCaptureV2.secure && observed.securedAt === null) observed.securedAt = state.reserveCaptureV2.secure.tick;
    if (state.dropShip && observed.boardPhases.at(-1) !== state.dropShip.phase) observed.boardPhases.push(state.dropShip.phase);
    if (!state.reserveCaptureV2.secure && frame % 30 === 0) {
      if (profile.sourcePhysical.waterOnly) observed.aquaticPositions.push({ x: actor.x, y: actor.y, width: actor.width, height: actor.height });
      if (profile.sourcePhysical.mobility === 'flying') observed.flyingPositions.push({ x: actor.x, y: actor.y, height: actor.height });
    }
    assert.notEqual(state.phase, 'dead', 'driver survives by using restraint, never injected health');
    const key = JSON.stringify([state.reserveCaptureV2, state.dropShip?.phase ?? null, state.arsenal.sequence,
      state.arsenal.recoveredDevicesV276 ?? []]);
    if (!report && (key !== lastKey || state.elapsed - lastTime >= 15)) persistState();
  }
  assert(report, 'native inputs reach a physical ship return within the bounded driver');
  assert(report.reserveCaptureDeliveryV2, 'the same actually restrained individual was boarded');
  assert(report.reserveCaptureReturnV2, 'the native body and charge report accompanies the return');
  assert.equal(state.kills, 0); assert.equal(actor.alive, true);
  const preFinish = structuredClone(game.save);
  session = commit(api.reserveCaptureFinishCommandV2(session, report));
  assert.equal(session.status, 'terminal');
  return { before, startSave, preFinish, terminalSave: structuredClone(game.save), session, report, state, scene, commands, inputs, observed,
    commit, settle() { return commit({ type: 'settle', expectedRevision: game.save.reserveCaptureExpeditionV2.revision,
      commandId: `capture-fixture-settle:${session.config.sourceBatch}` }); } };
}
