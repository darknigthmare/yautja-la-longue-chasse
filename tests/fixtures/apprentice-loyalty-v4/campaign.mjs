import assert from 'node:assert/strict';
import { apprenticeNativeFixtureV3 } from '../apprentice-native-v3/campaign.mjs';

/** Native reducers and extraction boundaries. Mission score/objectives are
 * prepared inputs and bodies are placed at the actual extraction boundary;
 * this fixture does not claim to play a complete HuntCanvas level. */
export function apprenticeLoyaltyFixtureV4(load, options = {}) {
  const f = apprenticeNativeFixtureV3(load, options);
  const residence = load('app/game/systems/companionResidence.ts');
  const saves = load('app/game/save.ts');
  const insertion = load('app/game/systems/huntInsertion.ts');
  const worlds = load('app/game/systems/worldBlueprints.ts');
  const contracts = load('app/game/systems/companionLoyaltyContractsV1.ts');
  const contract = contracts.companionLoyaltyContractV1(f.id);
  const arc = save => save.companionResidence?.loyalty?.find(row => row.id === f.id);
  function command(save, action, room = 'clan-archives', contextChanges = {}) {
    return residence.actCompanionResidence({ ...action, id: f.id, ownerCreatedAt: f.owner,
      expectedRevision: save.companionResidence?.revision ?? 0 }, { ...f.context(save, room), ...contextChanges });
  }
  function hunt(save, chapter = contract.chapters[arc(save)?.chapterIndex ?? 0], options = {}) {
    const missionId = options.missionId ?? chapter.missionId;
    const plan = options.plan ?? f.plan, encounterRun = save.missionProgress[missionId].attempts;
    const runId = `loyalty-v4-${f.id}-${missionId}-${encounterRun}`;
    const binding = { ownerCreatedAt: f.owner, missionId, encounterRun, shipId: f.shipId, insertion: plan };
    const bound = residence.bindCompanionResidenceMission(save, binding);
    assert.equal(bound.accepted, true, bound.message);
    const before = bound.changed ? { ...save, companionResidence: bound.state } : save;
    const world = worlds.worldBlueprintFor(missionId), state = insertion.createHuntInsertion(plan, runId, world);
    for (const body of state.companions) {
      body.x = world.extraction.x - body.width / 2; body.grounded = true;
      if (body.id === options.leftBehind) {
        insertion.hurtHuntCompanion(body, body.maxHealth + 1);
        body.status = 'left-behind'; // Prepared abandoned-companion scenario.
      }
    }
    if (state.companions.length) {
      assert.equal(insertion.beginHuntCompanionBoarding(state, world), true);
      insertion.completeHuntCompanionBoarding(state);
    }
    const outcome = insertion.huntInsertionOutcome(state, runId);
    const result = f.rawResult(missionId, { score: chapter.requiredScore, scans: chapter.requiredScans,
      insertionOutcome: outcome, ...options.result });
    const progressed = saves.applyMissionResult(before, result);
    const session = { ownerSaveCreatedAt: f.owner, missionId, encounterRun, runId: options.sessionRunId ?? runId };
    const settled = residence.settleCompanionResidenceMission(before, progressed, result, session);
    assert.equal(settled.accepted, true, settled.message);
    return { before, result, progressed, session, state, binding, outcome, settled,
      save: settled.changed ? { ...progressed, companionResidence: settled.state } : progressed };
  }
  return { ...f, contract, arc, command, fieldHunt: hunt,
    begun: () => f.perform(f.ready(), { type: 'begin-loyalty', id: f.id }) };
}

export function apprenticeLoyaltyStorageV4() {
  const data = new Map();
  return { data, fail: false,
    get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem(key, value) { if (this.fail) throw Error('quota exceeded'); data.set(key, value); },
    removeItem: key => data.delete(key) };
}
