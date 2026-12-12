import assert from 'node:assert/strict';

/** Use with nativeApprenticeQaV3({canvas:true,canvasExports:...}). The admitted
 * Blooded rank is scenario setup; the offence, transmission, warrant and full
 * native snapshots are produced by actual V3 combat/reducers. */
export const enforcerFixtureCanvasExportsV5 = [
  'configureNativePredationV3', 'nativePredationRuntimeV3', 'checkpointNativePredationV3',
  'damageEnemy', 'deserializeActiveHuntCheckpoint',
];
export function enforcerEligibleCampaignV5(qa, { owner = '2026-12-10T12:05:00.000Z', killed = true } = {}) {
  const native = qa.load('app/game/systems/badBloodNativeV3.ts'), saves = qa.load('app/game/save.ts'), h = qa.canvas;
  let save = saves.defaultSave(owner);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 5000 };
  const order = input => {
    const changed = native.actBadBloodNativeV3(save, { ...input, expectedRevision: save.badBloodNativeV3?.revision ?? 0 });
    assert.equal(changed.ok, true, changed.message);
    assert.equal(native.badBloodNativeSuccessorV3(save, changed.save), true);
    save = changed.save; return true;
  };
  order({ type: 'start', targetId: 'NBP-01' });
  const run = save.badBloodNativeV3.active, hunt = native.createBadBloodNativeHuntV3(run.targetId);
  const state = h.makeGameState(hunt.mission, save.loadout, save.inventory, run.difficultyId, save.appearance,
    true, false, 1, undefined, undefined, undefined, undefined, hunt.level);
  h.configureNativePredationV3(state, { targetId: run.targetId, runId: run.runId, consent: true }, run.difficultyId);
  h.nativePredationRuntimeV3.set(state, {
    strike: (strike, persistence) => order({ type: 'strike', runId: run.runId, strike, persistence }),
    checkpoint: persistence => order({ type: 'checkpoint', runId: run.runId, persistence }),
    finish: (result, persistence) => order({ type: 'finish', runId: run.runId, result, persistence }), pending: null, finished: false,
  });
  assert.equal(h.checkpointNativePredationV3(state), true);
  // Damage admission calls the production hit resolver; it does not fabricate
  // a JusticeProgress object or pre-compute a guilty declaration.
  state.elapsed = 1;
  h.damageEnemy(state, hunt.mission, state.boss, 12, 'melee', 'player');
  if (killed) {
    state.elapsed = 2;
    h.damageEnemy(state, hunt.mission, state.boss, state.boss.health, 'melee', 'player');
  }
  assert.equal(save.justice.declaration, 'bad-blood');
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  // Physical return uses the original spawn and native controls/obstacles.
  for (let frame = 0; frame < 3600 && !save.badBloodNativeV3.active.result; frame++) {
    const dx = state.world.extraction.x - (state.player.x + state.player.width / 2);
    input.keyboardHeld = new Set(dx > 75 ? ['right', ...(frame % 55 < 9 ? ['jump'] : [])] : []);
    input.pressed = new Set(frame % 55 === 0 && dx > 75 ? ['jump'] : dx <= 120 && frame % 10 === 0 ? ['interact'] : []);
    h.stepGame(state, hunt.mission, save.loadout, save.inventory, save.appearance, run.difficultyId, input, 1 / 60,
      () => assert.fail('A V3 approach cannot emit an ordinary campaign result'));
    state.soundEvents.length = 0;
  }
  assert.equal(save.badBloodNativeV3.active.result?.outcome, 'success', 'the original scene has been physically exited');
  assert.ok(h.deserializeActiveHuntCheckpoint(save.badBloodNativeV3.active.persistence.snapshot, hunt.level));
  order({ type: 'settle', runId: run.runId });
  assert.equal(native.nativePredationJusticeConsistentV3(save), true);
  assert.equal(save.justice.incidents.find(i => i.id === 'predation-native01')?.kind, killed ? 'yautja-murder' : 'yautja-premeditated-assault');
  assert.equal(save.justice.evidence.some(e => e.incidentId === 'predation-native01' && e.reliability === 'authentic' && e.transmittedTo.includes('clan-core')), true);
  assert.equal(save.justice.warrants.some(w => w.incidentId === 'predation-native01' && w.status === 'active' && w.jurisdictionIds.includes('clan-core')), true);
  return save;
}
