import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { apprenticeNativeFixtureV3 } from './fixtures/apprentice-native-v3/campaign.mjs';

/** Native combat/return integration, NOT an unassisted traversal of eight
 * campaign maps. The fixture admits a clear arena, one genuine hostile and
 * completed pre-extraction objectives and Apex trophy. From admission onward the actual
 * stepGame, enemy AI, companion attacks, interaction and dropship own every
 * movement, wound, boarding status and MissionResult. No outcome is assembled. */
const qa = await nativeApprenticeQaV3({ canvas: true }), load = qa.load, runtime = qa.canvas;
const native = load('app/game/systems/apprenticeNativeV3.ts');
const triad = load('app/game/systems/planetInsertion.ts');
const residence = load('app/game/systems/companionResidence.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
const closeCombat = load('app/game/systems/companionCloseCombatV27.ts');
const saves = load('app/game/save.ts');
const { MISSION_BY_ID } = load('app/game/data.ts');

// Browser availability belongs to the host. There is no DOM, asset decoder,
// canvas render or gamepad in this CPU-only integration test.
const priorDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const priorNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
test.after(() => {
  for (const [key, descriptor] of [['document', priorDocument], ['navigator', priorNavigator]]) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  }
});

function admitted(id, { prolongedThreat = false } = {}) {
  const f = apprenticeNativeFixtureV3(load, { id }), save = f.ready();
  const mission = MISSION_BY_ID[f.profile.missionId], encounterRun = save.missionProgress[mission.id].attempts;
  const runId = `mentor-native-canvas-v3-${id}-${encounterRun}`;
  assert.equal(residence.expeditionBoardingIssue(save, id, f.shipId), null);
  assert.equal(triad.expeditionTrioReady(save.expeditionRoster, f.owner, f.shipId, f.plan), true);
  const binding = { ownerCreatedAt: f.owner, missionId: mission.id, encounterRun,
    shipId: f.shipId, insertion: f.plan };
  const bound = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(bound.accepted, true, bound.message);
  const before = { ...save, companionResidence: bound.state };
  const state = runtime.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    true, false, encounterRun, save.exploration, f.plan, runId, f.shipId);
  assert.deepEqual(state.insertion.plan, f.plan);
  assert.deepEqual(state.insertion.companions.map(member => member.id), f.plan.memberIds);
  const pupil = state.insertion.companions.find(member => member.id === id), partner = state.insertion.companions[0];
  assert.equal(pupil.maxHealth, native.nativeApprenticeV3(id).health);
  assert.equal(pupil.health, pupil.maxHealth);
  // Explicit scene admission. Keep native dimensions, laws of movement, AI and
  // damage; remove unrelated authored routes/waves from this integration arena.
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [], pits: [],
    extraction: { x: 1200, y: state.world.floorY } };
  state.enemies = []; state.boss.active = false;
  Object.assign(state.player, { x: 300, y: state.world.floorY - state.player.height,
    grounded: true, velocityX: 0, velocityY: 0, climbing: false, cloaked: false });
  for (const [index, member] of state.insertion.companions.entries()) Object.assign(member,
    { x: index === 0 ? 1800 : 500, y: state.world.floorY - member.height,
      grounded: true, velocityX: 0, velocityY: 0 });
  assert.equal(runtime.commandHuntCompanion(state, partner.id, 'hold'), true);
  assert.equal(runtime.commandHuntCompanion(state, id, 'hold'), true);
  const enemy = runtime.makeEnemy(`native-mentor-threat-${id}`, 'bad-blood-initiate', mission.id,
    580, state.world.width, prolongedThreat ? 2000 : native.nativeApprenticeV3(id).attack.damage * 4, 8, 24, 1, 1);
  Object.assign(enemy, { active: true, alive: true, boss: false, waveActivationAt: null, facing: -1 });
  state.enemies = [enemy]; state.aiBrains = { [enemy.id]: runtime.createAiBrain(enemy.id, enemy.kind) };
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  const results = [];
  const frame = (held = [], pressed = []) => {
    input.keyboardHeld = new Set(held); input.pressed = new Set(pressed);
    runtime.stepGame(state, mission, save.loadout, save.inventory, save.appearance,
      'hunter', input, 1 / 60, result => results.push(result));
    state.soundEvents.length = 0;
    assert.ok(Number.isFinite(pupil.x) && Number.isFinite(pupil.y) && pupil.health >= 0);
  };
  return { f, save, before, state, pupil, partner, enemy, mission, encounterRun, runId, binding, frame, results };
}

function admitExtraction(t) {
  // These are boundary inputs to the extraction scenario, not claims that
  // this test played the boss, trophy ritual and route objectives in the map.
  for (const objective of t.mission.objectives) if (objective.kind !== 'extract')
    runtime.completeObjective(t.state, t.mission, objective.id);
  t.state.trophyClaim = t.f.rawResult().trophyClaims[0];
  t.state.trophyQuality = t.state.trophyClaim.quality; t.state.trophyCarried = true;
  t.state.phase = 'extraction'; t.state.dropShip = runtime.createDropShipArrival();
  for (const member of t.state.insertion.companions) if (member.status === 'active')
    assert.equal(runtime.commandHuntCompanion(t.state, member.id, 'extract'), true);
}

function finishExtraction(t, { leaveDowned = false } = {}) {
  const start = t.pupil.x;
  for (let frame = 0; frame < 1800 && !t.results.length; frame++) {
    const center = t.state.player.x + t.state.player.width / 2;
    if (leaveDowned && t.pupil.status === 'downed' && t.state.player.grounded && Math.abs(center - 1200) <= 100)
      assert.equal(runtime.commandHuntCompanion(t.state, t.f.id, 'leave'), true, 'explicit native decision leaves the downed ally for repatriation');
    t.frame(Math.abs(center - 1200) > 30 ? [center < 1200 ? 'right' : 'left'] : [],
      frame % 20 === 0 ? ['interact'] : []);
  }
  assert.equal(t.results.length, 1, `${t.f.id}: native arrival, gathering and boarding complete once (${t.state.phase}/${t.state.dropShip?.phase})`);
  assert.equal(t.state.phase, 'finished'); assert.equal(t.state.dropShip.phase, 'complete');
  if (t.pupil.status === 'extracted') assert.ok(t.pupil.x > start + 100, 'the pupil physically walks back before boarding');
  const result = t.results[0];
  assert.equal(result.outcome, 'success'); assert.equal(result.insertionOutcome.runId, t.runId);
  assert.deepEqual(result.insertionOutcome.plan, t.f.plan);
  t.frame(); assert.equal(t.results.length, 1, 'a completed frame does not notify twice');
  return result;
}

function settle(t, result) {
  const progressed = saves.applyMissionResult(t.before, result);
  assert.equal(progressed.missionProgress[t.mission.id].attempts, t.encounterRun + 1);
  const expeditionRoster = triad.settleExpeditionOutcome(t.before.expeditionRoster, t.f.owner,
    t.runId, t.f.plan, t.f.shipId, result.insertionOutcome);
  assert.ok(expeditionRoster, 'the native result passes the production roster validator');
  const next = { ...progressed, expeditionRoster };
  const settled = residence.settleCompanionResidenceMission(t.before, next, result,
    { ownerSaveCreatedAt: t.f.owner, missionId: t.mission.id, encounterRun: t.encounterRun, runId: t.runId });
  assert.equal(settled.accepted, true, settled.message);
  const save = { ...next, companionResidence: settled.state };
  assert.equal(residence.evaluateCompanionResidenceCampaign(save.companionResidence, save).allowed, true);
  const restored = saves.parseSaveImport(saves.exportSave(save)); assert.ok(restored.save, restored.failure);
  assert.deepEqual(restored.save.companionResidence, save.companionResidence);
  assert.deepEqual(restored.save.expeditionRoster, save.expeditionRoster);
  assert.deepEqual(restored.save.apprenticeMentorshipV2, t.save.apprenticeMentorshipV2);
  return restored.save;
}

for (const id of native.NATIVE_APPRENTICE_IDS_V3) test(`${id}: real HuntCanvas AI, own strike, wound, boarding and persistent field receipt`, () => {
  const t = admitted(id), initialEnemyHealth = t.enemy.health;
  let observedHit = false, observedWound = false;
  for (let frame = 0; frame < 1500 && t.enemy.alive && t.pupil.health > 0; frame++) {
    t.frame(); observedHit ||= t.enemy.health < initialEnemyHealth; observedWound ||= t.pupil.health < t.pupil.maxHealth;
  }
  assert.ok(observedHit, `${id}: its native attack actually damages the hostile; ${JSON.stringify({
    elapsed: t.state.elapsed, phase: t.state.phase, paused: t.state.paused,
    pupil: { x: t.pupil.x, health: t.pupil.health, status: t.pupil.status, order: t.pupil.order },
    enemy: { x: t.enemy.x, health: t.enemy.health, alive: t.enemy.alive, pending: t.enemy.pendingAttackId,
      target: t.enemy.pendingAttackTargetId, brain: t.state.aiBrains[t.enemy.id]?.mode },
    player: { x: t.state.player.x, health: t.state.player.health },
  })}`);
  assert.equal(t.enemy.alive, false, `${id}: the player never attacks; the apprentice neutralizes the admitted threat`);
  assert.equal(t.state.kills, 0, 'a companion kill is not attributed to the mentor');
  assert.equal(t.state.supportKills, 1);
  assert.ok(observedWound && t.pupil.health > 0, 'native enemy AI wounds the available pupil without killing it');
  const look = runtime.companionPlayerState(t.state.player, t.pupil);
  const kit = closeCombat.companionCloseCombatKitV27(id, t.pupil.order);
  assert.equal(look.activeWeaponSlot, kit.weaponSlot);
  assert.equal(triad.expeditionMemberLoadout(id).weaponIds[look.activeWeaponSlot], kit.weaponId);
  const health = t.pupil.health;
  admitExtraction(t);
  const result = finishExtraction(t), witness = result.insertionOutcome.members.find(member => member.id === id);
  assert.equal(witness.status, 'extracted'); assert.equal(witness.health, health);
  assert.equal(result.insertionOutcome.injured.includes(id), true);
  const saved = settle(t, result), view = dossier.apprenticeFieldDossierV3(saved, id);
  assert.equal(view.availability, 'recovering'); assert.equal(view.mastery.hunts, 1);
  assert.equal(view.receipts[0].runId, t.runId); assert.equal(view.receipts[0].encounterRun, t.encounterRun);
  assert.ok(view.mastery.xp > 0);
  assert.match(mentor.getApprenticeMentorshipViewV2(saved).candidates.find(c => c.profile.id === id).status, /rite non attribué/);
  assert.equal(view.rank, 'Unblooded', 'a shared successful hunt never grants a personal rank');
  assert.equal(triad.settleExpeditionOutcome(saved.expeditionRoster, t.f.owner,
    t.runId, t.f.plan, t.f.shipId, result.insertionOutcome), null, 'the same real run cannot be paid twice');
});

test('a native downed pupil remains missing after an explicit departure without it, with no mastery or resurrection claim', () => {
  const t = admitted('apprentice-velka', { prolongedThreat: true });
  for (let frame = 0; frame < 3000 && t.pupil.health > 0; frame++) t.frame();
  assert.equal(t.pupil.health, 0); assert.equal(t.pupil.status, 'downed');
  assert.ok(t.enemy.alive && t.state.player.health > 0);
  admitExtraction(t);
  const result = finishExtraction(t, { leaveDowned: true });
  const witness = result.insertionOutcome.members.find(member => member.id === t.f.id);
  assert.equal(witness.status, 'left-behind'); assert.equal(witness.health, 0);
  assert.equal(result.insertionOutcome.extracted.includes(t.f.id), false);
  assert.equal(result.insertionOutcome.leftBehind.includes(t.f.id), true);
  const saved = settle(t, result), view = dossier.apprenticeFieldDossierV3(saved, t.f.id);
  assert.equal(view.availability, 'missing'); assert.equal(view.mastery.hunts, 0); assert.equal(view.mastery.xp, 0);
  const repatriated = t.f.perform(saved, { type: 'care-expedition', id: t.f.id, expectedAvailability: 'missing' }, 'launch-airlock');
  assert.equal(dossier.apprenticeFieldDossierV3(repatriated, t.f.id).availability, 'recovering');
  assert.equal(triad.expeditionTrioReady(repatriated.expeditionRoster, t.f.owner, t.f.shipId, t.f.plan), false,
    'repatriation retains a medical requirement before any new departure');
});
