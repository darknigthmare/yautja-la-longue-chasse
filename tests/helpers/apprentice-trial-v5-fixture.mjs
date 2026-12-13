import assert from 'node:assert/strict';
import { nativeApprenticeQaV3 } from './apprentice-native-v3.mjs';
import { apprenticeNativeFixtureV3 } from '../fixtures/apprentice-native-v3/campaign.mjs';

export const APPRENTICE_TRIAL_QA_MODULES_V5 = [
  'app/game/systems/apprenticeTrialV5.ts', 'app/game/systems/apprenticeTrialNativeV5.ts',
  'app/game/systems/apprenticeTrialProfilesV5.ts', 'app/game/systems/planetArrival.ts',
  'app/game/systems/companionTrainingV23.ts', 'app/game/ApprenticeTrialPanelV5.tsx',
  'app/game/ecologyV8.ts', 'app/game/enemyRosterV7.ts',
];
export async function apprenticeTrialQaV5(options = {}) {
  return nativeApprenticeQaV3({ ...options, canvas: options.canvas ?? true,
    canvasExports: ['configureApprenticeTrialV5', 'apprenticeTrialCheckpointMatchesV5', 'persistencePayloadFor',
      'restoreCheckpoint', 'deserializeActiveHuntCheckpoint', 'damageEnemy', ...(options.canvasExports ?? [])],
    modules: [...APPRENTICE_TRIAL_QA_MODULES_V5, ...(options.modules ?? [])] });
}
const clone = value => JSON.parse(JSON.stringify(value));

/** Formation/recruitment use production reducers. Combat admits a clear test
 * arena and an ordinary hostile from that mission; it does not claim a whole authored
 * map traversal. Movement, own strikes, the witness and extraction then use
 * the actual HuntCanvas frame loop. */
export function apprenticeTrialFixtureV5(qa, options = {}) {
  const { load, canvas } = qa, f = apprenticeNativeFixtureV3(load, options);
  const trial = load('app/game/systems/apprenticeTrialV5.ts');
  const native = load('app/game/systems/apprenticeTrialNativeV5.ts');
  const profiles = load('app/game/systems/apprenticeTrialProfilesV5.ts');
  const mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
  const residence = load('app/game/systems/companionResidence.ts');
  const triad = load('app/game/systems/planetInsertion.ts');
  const insertion = load('app/game/systems/huntInsertion.ts');
  const arrival = load('app/game/systems/planetArrival.ts');
  const docking = load('app/game/systems/clanShipDocking.ts');
  const training = load('app/game/systems/companionTrainingV23.ts');
  const saves = load('app/game/save.ts');
  const { MISSION_BY_ID } = load('app/game/data.ts');
  const mission = MISSION_BY_ID[f.profile.missionId], family = profiles.apprenticeTrialProfileV5(f.id).family;
  const difficultyId = options.difficultyId ?? 'young-blood';

  function nativeExtraction(runId) {
    const world = load('app/game/systems/worldBlueprints.ts').worldBlueprintFor(mission.id);
    const bodies = insertion.createHuntInsertion(f.plan, runId, world);
    for (const body of bodies.companions) { body.x = world.extraction.x - body.width / 2; body.grounded = true; }
    assert.equal(insertion.beginHuntCompanionBoarding(bodies, world), true);
    insertion.completeHuntCompanionBoarding(bodies);
    return insertion.huntInsertionOutcome(bodies, runId);
  }
  function trained() {
    if (!f.profile.legacyCadet) return f.ready();
    let save = f.ready(f.recruited(f.fresh()));
    save = f.teach(save, { type: 'enroll', id: f.id, style: f.profile.preferredStyle });
    for (let stage = 0; stage < 3; stage++) {
      const runId = `trial-v5-cadet-teaching-${f.id}-${stage}`;
      save = f.hunt(save, f.plan, { insertionOutcome: nativeExtraction(runId) }).save;
      save = f.perform(save, { type: 'begin-cadet-drill', id: f.id }, 'training-arena');
      for (const step of training.cadetDrillProgramV23(f.id).stages)
        save = f.perform(save, { type: 'cadet-drill-choice', id: f.id, stepId: step.id,
          choiceId: step.choices.find(choice => choice.accepted).id }, 'training-arena');
      save = f.teach(save, { type: 'start-lesson' }); save = f.lesson(save);
    }
    return save;
  }
  function prepared() { return f.teach(trained(), { type: 'trial-prepare', id: f.id }); }
  function departure(input = prepared(), runSuffix = 'first') {
    let save = clone(input);
    if (save.clanShipDocking?.status === 'docked') {
      const undocked = docking.actClanShipDocking(save.clanShipDocking, { type: 'undock' }, { ownerCreatedAt: f.owner, personalShipId: f.shipId });
      assert.equal(undocked.accepted, true, undocked.message); save.clanShipDocking = undocked.state;
    }
    const encounterRun = save.missionProgress[mission.id].attempts, runId = `trial-v5-${f.id}-${runSuffix}-${encounterRun}`;
    const intent = trial.apprenticeTrialIntentForHuntV5(save, f.plan, f.shipId, { runId, missionId: mission.id, encounterRun });
    assert.ok(intent, `new ${f.id} trial departure: ${trial.apprenticeTrialPreparationReasonV5(save, f.id)}`);
    const bound = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: f.owner, missionId: mission.id,
      encounterRun, shipId: f.shipId, insertion: f.plan });
    assert.equal(bound.accepted, true, bound.message);
    const landing = arrival.completePlanetArrivalHandoff(arrival.requestPlanetArrivalHandoff(arrival.createPlanetArrival({
      ownerCreatedAt: f.owner, missionId: mission.id, encounterRun, runId, personalShipId: f.shipId,
      hunterPresetId: save.appearance.presetId, insertion: f.plan })));
    const configuration = { inventory: save.inventory, loadout: save.loadout, appearance: save.appearance,
      prostheticsV1: null, gauntletVariantId: 'standard', elapsedSeconds: 0, insertion: clone(f.plan), insertionShipId: f.shipId,
      visualOptions: { screenShake: true, reducedGore: false, highContrastVision: false }, apprenticeTrialV5: clone(intent) };
    const before = { ...save, companionResidence: bound.state, planetArrival: landing, planetArrivalRun: {
      version: 1, ownerCreatedAt: f.owner, runId, startedAt: f.now, difficultyId, configuration } };
    return { f, save, before, runId, encounterRun, intent, mission, family, configuration };
  }
  function admitted(input) {
    assert.ok(canvas, 'Canvas must be bundled for native field scenarios');
    const t = departure(input);
    const state = canvas.makeGameState(mission, t.before.loadout, t.before.inventory, difficultyId, t.before.appearance,
      true, false, t.encounterRun, t.before.exploration, f.plan, t.runId, f.shipId);
    assert.equal(canvas.configureApprenticeTrialV5(state, t.intent, t.encounterRun), true);
    const candidates = state.enemies.filter(enemy => !enemy.boss && !enemy.authoredActorIdV1 && enemy.y + enemy.height >= state.world.floorY - 5);
    const category = enemy => (load('app/game/ecologyV8.ts').ecologyV8EnemyForId(enemy.archetype) ??
      load('app/game/enemyRosterV7.ts').enemyV7ForId(enemy.archetype))?.category;
    const enemy = candidates.find(enemy => enemy.kind === 'beast' && category(enemy) !== 'flora') ?? candidates[0];
    assert.ok(enemy, `${mission.id}: a native ground opponent is available`);
    const enemyX = family === 'approach' ? 1100 : family === 'observe' ? 1000 : 780;
    const assistedStart = enemy.maxHealth > 75;
    const witnessOnLedge = assistedStart || family === 'hold' || family === 'regroup';
    const witnessX = enemyX + (witnessOnLedge ? 30 : 400);
    state.world = { ...state.world, platforms: witnessOnLedge ? [{ id: 'admitted-witness-ledge', x: witnessX - 100, y: state.world.floorY - 200,
      width: 280, height: 24, collision: 'one-way', kind: 'stone' }] : [], covers: [], hazards: [], climbables: [], pits: [],
      extraction: { x: 1800, y: state.world.floorY } };
    state.enemies = []; state.boss.active = false;
    Object.assign(state.player, { x: ['approach', 'observe'].includes(family) ? enemyX + 250 : 400, y: state.world.floorY - state.player.height,
      grounded: true, velocityX: 0, velocityY: 0, climbing: false, cloaked: false });
    const pupil = state.insertion.companions.find(body => body.id === f.id);
    const witness = state.insertion.companions.find(body => body.id === t.intent.witnessId);
    Object.assign(pupil, { x: 500, y: state.world.floorY - pupil.height, grounded: true, velocityX: 0, velocityY: 0 });
    Object.assign(witness, { x: witnessX, y: state.world.floorY - (witnessOnLedge ? 200 : 0) - witness.height, grounded: true, velocityX: 0, velocityY: 0 });
    assert.equal(canvas.commandHuntCompanion(state, witness.id, 'hold'), true);
    assert.equal(canvas.commandHuntCompanion(state, f.id, family === 'approach' ? 'follow' : 'hold'), true);
    Object.assign(enemy, { x: enemyX, patrolLeft: enemyX - 190, patrolRight: enemyX + 190,
      active: true, alive: true, waveActivationAt: null, facing: -1 });
    state.enemies = [enemy]; state.aiBrains = { [enemy.id]: canvas.createAiBrain(enemy.id, enemy.kind) };
    // Explicit assisted-prey boundary for high-health encounters. The existing
    // damage resolver attributes this prior wound to the player. Max health,
    // retaliation and AI remain native; the pupil must personally earn the
    // remaining 55% and its own lethal hit. No trial counter is assigned.
    if (assistedStart) canvas.damageEnemy(state, mission, enemy, enemy.maxHealth * .45, 'melee', 'player');
    const inputState = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
      previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
    const results = [];
    const frame = (held = [], pressed = []) => {
      inputState.keyboardHeld = new Set(held); inputState.pressed = new Set(pressed);
      canvas.stepGame(state, mission, t.before.loadout, t.before.inventory, t.before.appearance,
        difficultyId, inputState, 1 / 60, result => results.push(result));
      state.soundEvents.length = 0;
    };
    return { ...t, state, pupil, witness, enemy, frame, results, assistedStart, witnessOnLedge };
  }
  function performNativeTrial(t) {
    const observationFrames = family === 'hold' ? 190 : family === 'observe' ? 130 : 0;
    for (let frame = 0; frame < observationFrames; frame++) t.frame();
    assert.equal(canvas.commandHuntCompanion(t.state, f.id, 'follow'), true);
    for (let frame = 0; frame < 4200 && t.enemy.alive && t.state.player.health > 0; frame++) {
      if (t.state.aiBrains[t.enemy.id]?.mode === 'flee' && t.witness.order !== 'regroup')
        assert.equal(canvas.commandHuntCompanion(t.state, t.witness.id, 'regroup'), true);
      if (t.pupil.health < t.pupil.maxHealth * .55) canvas.commandHuntCompanion(t.state, f.id, 'aid');
      const easternMentor = ['approach', 'observe'].includes(family);
      const engaged = t.state.insertion.apprenticeTrialV5.opponents.some(row => row.strikes > 0);
      const direction = t.witnessOnLedge ? 1 : Math.sign(t.enemy.x + t.enemy.width / 2 - t.pupil.x - t.pupil.width / 2) || 1;
      const desired = t.pupil.x - direction * 90, gap = desired - t.state.player.x;
      const move = easternMentor && !engaged ? [] : Math.abs(gap) > 10 ? [gap > 0 ? 'right' : 'left'] : [];
      t.frame(move, engaged && (t.state.player.x - t.pupil.x) * direction > 50 && frame % 45 === 0 ? ['jump'] : []);
    }
    assert.equal(t.enemy.alive, false, `native ${family} engagement failed: ${JSON.stringify({ pupil: t.pupil,
      enemy: { x: t.enemy.x, health: t.enemy.health, active: t.enemy.active }, trial: t.state.insertion.apprenticeTrialV5 })}`);
    assert.equal(t.enemy.riteClaimantV18, f.id, 'pre-existing native kill journal identifies this individual');
    if (family === 'regroup') {
      assert.equal(canvas.commandHuntCompanion(t.state, f.id, 'hold'), true);
      assert.equal(canvas.commandHuntCompanion(t.state, t.witness.id, 'hold'), true);
      const centreX = body => body.x + body.width / 2;
      const outward = centreX(t.pupil) + 600 < t.state.world.width ? 1 : -1;
      const away = outward > 0 ? 'right' : 'left';
      // Walk and jump past the actual allied bodies, then stop far enough away
      // that regroup must cover the required distance under ordinary physics.
      for (let frame = 0; frame < 240 && (centreX(t.state.player) - centreX(t.pupil)) * outward < 420; frame++)
        t.frame([away], frame % 45 === 0 ? ['jump'] : []);
      for (let frame = 0; frame < 120 && !t.state.player.grounded; frame++) t.frame();
      assert.ok((centreX(t.state.player) - centreX(t.pupil)) * outward >= 360, 'mentor physically cleared the held companions');
      assert.equal(canvas.commandHuntCompanion(t.state, f.id, 'regroup'), true);
      for (let frame = 0; frame < 360 && !native.apprenticeTrialNativeReadoutV5(t.state.insertion.apprenticeTrialV5)?.ready; frame++) {
        const row = t.state.insertion.apprenticeTrialV5.opponents.find(row => row.enemyId === t.enemy.id);
        // The second formation slot stops 105 px behind the mentor, with a
        // 16 px movement dead zone. Meet the returning pupil with real steps
        // once its own 160 px return is complete; never assign trial counters.
        const meet = row?.regroupDistance >= 160 && Math.abs(centreX(t.state.player) - centreX(t.pupil)) < 150;
        t.frame(meet ? [centreX(t.state.player) > centreX(t.pupil) ? 'left' : 'right'] : []);
      }
    }
    const evidence = native.apprenticeTrialEvidenceV5(t.state.insertion.apprenticeTrialV5, t.state.enemies);
    assert.ok(evidence, `${f.id}: native family proof ${JSON.stringify(t.state.insertion.apprenticeTrialV5)}`);
    return evidence;
  }
  function extract(t) {
    // The test admits objective/trophy completion at the extraction boundary;
    // the real boarding runtime still requires both walking bodies to arrive.
    for (const objective of mission.objectives) if (objective.kind !== 'extract') canvas.completeObjective(t.state, mission, objective.id);
    t.state.trophyClaim = f.rawResult().trophyClaims[0]; t.state.trophyQuality = t.state.trophyClaim.quality; t.state.trophyCarried = true;
    t.state.phase = 'extraction'; t.state.dropShip = canvas.createDropShipArrival();
    for (const body of t.state.insertion.companions) if (body.status === 'active')
      assert.equal(canvas.commandHuntCompanion(t.state, body.id, 'extract'), true);
    for (let frame = 0; frame < 2400 && !t.results.length; frame++) {
      const x = t.state.player.x + t.state.player.width / 2;
      t.frame(Math.abs(x - 1800) > 25 ? [x < 1800 ? 'right' : 'left'] : [], frame % 20 === 0 ? ['interact'] : []);
    }
    assert.equal(t.results.length, 1, `paired native extraction: ${t.state.phase}/${t.state.dropShip?.phase}`);
    const result = t.results[0]; assert.equal(result.outcome, 'success');
    assert.deepEqual([...result.insertionOutcome.extracted].sort(), [...f.plan.memberIds].sort());
    assert.ok(result.apprenticeTrialV5); return result;
  }
  function settle(t, result) {
    const progressed = saves.applyMissionResult(t.before, result);
    const expeditionRoster = triad.settleExpeditionOutcome(t.before.expeditionRoster, f.owner, t.runId, f.plan, f.shipId, result.insertionOutcome);
    assert.ok(expeditionRoster);
    let after = { ...progressed, expeditionRoster, planetArrival: null, planetArrivalRun: null };
    const session = { ownerSaveCreatedAt: f.owner, missionId: mission.id, encounterRun: t.encounterRun, runId: t.runId };
    const returned = residence.settleCompanionResidenceMission(t.before, after, result, session);
    assert.equal(returned.accepted, true, returned.message); after = { ...after, companionResidence: returned.state };
    const recognized = trial.settleApprenticeTrialV5(t.before, after, result, session);
    assert.equal(recognized?.ok, true, recognized?.message); after = { ...after, apprenticeMentorshipV2: recognized.state };
    assert.equal(mentor.apprenticeMentorshipSuccessorV2(t.before, after), true);
    assert.equal(trial.apprenticeTrialCampaignConsistencyV5(after).allowed, true);
    return { ...t, result, after, session };
  }
  function heal(save) {
    for (const id of f.plan.memberIds) if (save.expeditionRoster.members.find(row => row.id === id)?.availability === 'recovering') {
      save = f.perform(save, { type: 'care-expedition', id, expectedAvailability: 'recovering' }, 'medical-bay');
    }
    return save;
  }
  function returned(input) { const t = admitted(input); performNativeTrial(t); return settle(t, extract(t)); }
  return { ...f, family, nativeExtraction, trained, prepared, departure, admitted, performNativeTrial, extract, settle, heal, returned };
}

/** Install only for the CPU integration runner; no document is emulated in the
 * browser QA, which uses Chromium's own page and localStorage. */
export function apprenticeTrialBrowserGlobalsV5() {
  const previous = ['document', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
  return () => { for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  } };
}
