import assert from 'node:assert/strict';
import { reserveHuntDriverV2 } from './reserve-hunt-driver-v2.mjs';

export const RESERVE_INTAKE_FIXTURE_V1 = Object.freeze({
  owner: '2026-12-09T12:00:00.000Z', rank: 'elder', honor: 25000, marks: 50000,
  completedPlanetaryHunts: { 'ice-cryostalker': 2 },
  reserveSurveyArchived: true,
  note: 'Established rank, honor, balance, earlier planetary successes and reserve survey are declared fixture prerequisites. Clan foundation and ship acquisition use their real reducers; the source capture, admission and Reserve sortie use the canonical writer.',
});
export const RESERVE_INTAKE_RULES_V1 = Object.freeze({
  layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v4',
  rescueRules: 'support-rescue-v1', medicalRules: 'recovery-v1',
});

export function reserveIntakeStorageV1(key = 'reserve-intake-campaign-v1') {
  const values = new Map(), writes = [];
  return {
    values, writes, failPrimary: false, failNextReadback: false, pendingReadback: false,
    getItem(name) {
      if (name === key && this.pendingReadback) {
        this.pendingReadback = false;
        throw new Error('QA readback unavailable after a successful primary write');
      }
      return values.get(name) ?? null;
    },
    setItem(name, value) {
      if (name === key && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError');
      values.set(name, value); writes.push({ key: name, bytes: value.length });
      if (name === key && this.failNextReadback) {
        this.failNextReadback = false; this.pendingReadback = true;
      }
    },
    removeItem(name) { values.delete(name); },
  };
}

function declaredCampaign(source, owner) {
  const saves = source.load('app/game/save.ts');
  const leaderApi = source.load('app/game/systems/clanLeaderV212.ts');
  const queens = source.load('app/game/systems/queenDescent.ts');
  const initial = saves.defaultSave(owner);
  initial.profile = { ...initial.profile, rankId: 'elder', acquiredRankIdV166: 'elder',
    hunterName: 'Darknigthmare', honor: RESERVE_INTAKE_FIXTURE_V1.honor, clanMarks: RESERVE_INTAKE_FIXTURE_V1.marks };
  initial.missionProgress = { ...initial.missionProgress, 'ice-cryostalker': {
    ...initial.missionProgress['ice-cryostalker'], completions: RESERVE_INTAKE_FIXTURE_V1.completedPlanetaryHunts['ice-cryostalker'],
  } };
  let leader = leaderApi.emptyClanLeaderV212(owner);
  const leaderContext = { owner, rank: 'elder', honor: initial.profile.honor, reserveSurveyArchived: true };
  const foundation = [];
  function act(command) {
    const result = leaderApi.actClanLeaderV212(leader, command, leaderContext);
    assert(result.ok, result.message); leader = result.state; foundation.push(command);
  }
  for (const hive of leaderApi.WRITTEN_HIVES_V212) {
    for (let guard = 0; guard < 600 && !leader.hives[hive.id]?.crest; guard++) {
      const entry = leader.hives[hive.id], run = entry?.descent.run;
      const action = !run ? 'enter' : run.enemyHealth === 0 ? run.floor >= 5 ? 'extract' : 'advance'
        : run.lane === queens.queenDescentDanger(run.floor, run.turn).opening ? 'strike' : 'guard';
      act({ type: 'hive', hiveId: hive.id, action, revision: entry?.descent.revision ?? 0 });
    }
    assert(leader.hives[hive.id]?.crest, 'the written hive is completed through its reducer');
  }
  for (const command of [{ type: 'choose-path', path: 'fondation' }, { type: 'recruit', followerId: 'saar' },
    { type: 'recruit', followerId: 'vek' }, { type: 'declare', name: 'Les Veilleurs du Givre' },
    { type: 'claim-reserve' }]) act(command);
  initial.clanLeaderV212 = leader;
  assert(leaderApi.normalizeClanLeaderV212(leader, owner));
  return { initial, foundation };
}

/** Every operation after the declared initial state is persisted and parsed.
 * The Reserve API receives no supplied ship context. Its hull comes only from
 * the completed V161 acquisition; source gates come from the campaign itself. */
export function reserveIntakeCampaignV1(source, options = {}) {
  const saves = source.load('app/game/save.ts');
  const domain = source.load('app/game/systems/reserveHuntV1.ts');
  const endgame = source.load('app/game/systems/endgameV213.ts');
  const campaign = source.load('app/game/systems/endgameCampaignV213.ts');
  const hunts = source.load('app/game/systems/earthFieldHunts.ts');
  const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
  const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
  const ship = source.load('app/game/systems/shipAcquisitionV89.ts');
  const shipReceipts = source.load('app/game/systems/shipReceiptV161.ts');
  const key = options.key ?? 'reserve-intake-campaign-v1', owner = options.owner ?? RESERVE_INTAKE_FIXTURE_V1.owner;
  const { initial, foundation } = declaredCampaign(source, owner);
  if (options.legacyHold?.length) initial.endgameV213 = {
    ...endgame.emptyEndgameV213(owner), hold: [...options.legacyHold],
  };
  const storage = reserveIntakeStorageV1(key);
  const first = saves.writeSaveWithStatus(initial, storage, key); assert(first.persisted, first.failure);
  const game = { save: first.save, storage, key, commands: [], foundation, fixture: RESERVE_INTAKE_FIXTURE_V1 };
  let serial = 0;
  function restored() {
    const parsed = saves.parseSaveImport(storage.getItem(key)); assert(parsed.save, parsed.failure); return parsed.save;
  }
  function commit(prepared) {
    const written = saves.writeSaveWithStatus(prepared.candidate, storage, key);
    assert(written.persisted, prepared.system + ':' + prepared.command.type + ': ' + written.failure);
    game.save = written.save; game.commands.push({ system: prepared.system, command: structuredClone(prepared.command) });
    assert.deepEqual(restored(), game.save, 'the exact durable campaign reopens through the parser');
    return prepared.command;
  }
  function sourceProposal(command) {
    const before = JSON.stringify(game.save);
    const result = endgame.actEndgameV213(game.save.endgameV213, command, campaign.endgameContextFromSaveV213(game.save));
    assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
    return { system: 'endgame', command: structuredClone(command), candidate: { ...game.save, endgameV213: result.state } };
  }
  function reserveProposal(payload) {
    const command = { ...payload, ownerCreatedAt: owner, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
      commandId: 'reserve-intake:' + (++serial) };
    const before = JSON.stringify(game.save), result = domain.runReserveHuntCommand(game.save, command);
    assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
    return { system: 'reserve', command, candidate: { ...game.save, ...result.update } };
  }
  const sourceAct = command => commit(sourceProposal(command));
  const reserve = payload => commit(reserveProposal(payload));
  const b = ship.SHIP_ACQUISITION_BINDING_V89;
  function shipAct(command) {
    const result = ship.actShipAcquisitionV89(game.save.shipAcquisitionV89 ?? null, command, {
      save: game.save, active: true, focused: true, suspended: false, ...ship.shipAcquisitionSceneFactsV89(),
      authority: shipReceipts.shipAcquisitionAuthorityV161(game.save),
    });
    assert(result.accepted, result.message);
    commit({ system: 'ship', command, candidate: { ...game.save, shipAcquisitionV89: result.state } });
  }
  function walk(x) {
    while ((game.save.shipAcquisitionV89?.actor.x ?? b.spawnX) !== x)
      shipAct({ kind: 'walk', direction: x > (game.save.shipAcquisitionV89?.actor.x ?? b.spawnX) ? 1 : -1 });
  }
  shipAct({ kind: 'intent', option: 'A' }); walk(480); shipAct({ kind: 'inspect-hull' });
  walk(792); shipAct({ kind: 'inspect-load' }); walk(1080); shipAct({ kind: 'test-sas' });
  shipAct({ kind: 'align-latch', direction: 1 }); shipAct({ kind: 'align-latch', direction: 1 });
  shipAct({ kind: 'seat-latch' }); shipAct({ kind: 'lock-latch' }); shipAct({ kind: 'test-sas' });
  walk(144); shipAct({ kind: 'report' }); shipAct({ kind: 'request-rights' }); walk(b.entryX);
  assert(shipReceipts.shipReceiptV161(game.save).receipt, 'the personal ship is physically acquired before capture');
  assert.equal(domain.getReserveHuntView(game.save).accessReason, null, 'Reserve derives its own real ship context');
  const beforeCapture = structuredClone(game.save);
  const counter = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
  function startCapture(mission = false) {
    return sourceAct(mission
      ? { type: 'hunt-capture', missionId: 'ice-cryostalker', intakeRules: 'reserve-v1' }
      : { type: 'capture-start', captive: 'cryostalker', intakeRules: 'reserve-v1' });
  }
  function captureToDecision() {
    for (let guard = 0; guard < 40 && game.save.endgameV213.capture?.view.phase === 'duel'; guard++) {
      const { view, captive } = game.save.endgameV213.capture;
      const hunt = endgame.RESERVE_CAPTIVES_V213[captive].hunt;
      sourceAct({ type: 'capture', action: view.opening ? 'strike' : counter[hunts.currentHuntCue(hunt, view).kind] });
    }
    assert.equal(game.save.endgameV213.capture?.view.phase, 'decision');
  }
  function capture(mission = false) {
    startCapture(mission); captureToDecision(); sourceAct({ type: 'capture', action: 'spare' });
    const pending = domain.getReserveHuntView(game.save).intake.pending; assert(pending, 'a played live capture awaits admission');
    return pending.captureId;
  }
  function admissionProposal() {
    const pending = domain.getReserveHuntView(game.save).intake.pending; assert(pending);
    return reserveProposal({ type: 'admit-capture', captureId: pending.captureId, expectedSourceRevision: pending.sourceRevision });
  }
  function fillStasis(count = 16) {
    while (domain.getReserveHuntView(game.save).quote.stasisUsed < count) {
      const view = domain.getReserveHuntView(game.save), offer = view.offers.find(item => item.available);
      if (offer) reserve({ type: 'buy', offerId: offer.id });
      else { assert(view.restock.available, view.restock.reason); reserve({ type: 'restock' }); }
    }
  }
  function advance(choose, stop, limit = 12000) {
    let steps = 0;
    while (!stop(game.save.reserveHuntV1.active) && steps < limit) {
      let predicted = game.save.reserveHuntV1.active; const frames = [];
      while (frames.length < 120 && steps < limit && !stop(predicted) && !['returned', 'incapacitated'].includes(predicted.phase)) {
        const input = choose(predicted); frames.push(input); predicted = sim.stepReserveHuntField(predicted, input); steps++;
        assert(sim.reserveHuntFieldValidV1(predicted), 'the played simulation remains valid at tick ' + predicted.tick);
      }
      assert(frames.length, 'the hunt remains playable until its intended destination');
      reserve({ type: 'field-advance', frames });
      assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'the writer replays the exact physical inputs');
    }
    assert(stop(game.save.reserveHuntV1.active), 'the physical objective is reached within ' + limit + ' ticks');
  }
  function launch(captureId, worldId = 'vharuun', rules = RESERVE_INTAKE_RULES_V1) {
    reserve({ type: 'configure', draft: { ...domain.getReserveHuntView(game.save).state.draft,
      worldId, preyIds: [captureId], doctrine: 'clan', headStartSeconds: 0, dropZoneId: 'near' } });
    reserve({ type: 'launch', ...rules });
  }
  const pilot = reserveHuntDriverV2(worlds);
  function returnToShip() {
    const world = worlds.reserveHuntWorldV2(game.save.reserveHuntV1.active.worldId);
    advance(field => field.hybrid.sceneId !== world.extraction.sceneId
      ? pilot.travel(field, world.extraction.sceneId)
      : { ...pilot.toward(field, world.extraction), extract: true },
    field => ['returned', 'incapacitated'].includes(field.phase));
    assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  }
  function recaptureAndReturn() {
    advance(field => {
      if (field.phase === 'insertion') return {};
      const target = field.prey[0], location = field.hybrid.actors[target.id];
      return location.sceneId !== field.hybrid.sceneId ? pilot.travel(field, location.sceneId)
        : { ...pilot.toward(field, target), attack: 'stun', capture: true };
    }, field => field.prey[0].status === 'captured');
    returnToShip();
  }
  return { game, beforeCapture, restored, commit, sourceProposal, sourceAct, reserveProposal, reserve,
    startCapture, captureToDecision, capture, admissionProposal, fillStasis, advance, launch,
    returnToShip, recaptureAndReturn, pilot, saves, domain, endgame, campaign, hunts, sim, worlds, shipReceipts };
}
