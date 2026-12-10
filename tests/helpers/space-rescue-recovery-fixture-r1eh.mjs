import assert from 'node:assert/strict';
import {createRescuePlayerJourneyR1EE} from './space-rescue-player-campaign-r1ee.mjs';

/** A canonical tribunal verdict models a valid historical E arrival in exile. */
export function withRescueRecoveryExileR1EH(qa, save) {
  const saves = qa.load('app/game/save.ts');
  const tribunal = qa.load('app/game/systems/honorTribunalV147.ts');
  const now = '2026-12-08T16:00:00.000Z';
  const recorded = saves.recordInfractionOnSaveV147(save, {
    kind:'kill-pregnant-or-child', jurisdiction:'internal', recordedAt:now,
    witnesses:[{id:'recovery-witness', name:'Témoin du tribunal', role:'accuser', account:'confirms-accusation'}],
    traces:[{id:'recovery-recording', kind:'mask-recording', label:'Enregistrement du masque', shows:'act'}],
  });
  assert.ok(recorded);
  let next = {...save, tribunalV147:recorded.tribunalV147};
  for (const action of [{type:'open-trial', infractionId:recorded.infractionId},
    {type:'hear-accusation'}, {type:'close-evidence'}, {type:'close-witnesses'}, {type:'hear-verdict'}]) {
    const verdict = saves.applyTribunalActionToSaveV147(next, action, now);
    assert.equal(verdict.result.ok, true, verdict.result.message);
    next = {...next, ...verdict.update};
  }
  assert.equal(tribunal.tribunalAccessV147(next.tribunalV147).clanShip, false);
  assert.ok(saves.parseSaveImport(saves.exportSave(next)).save);
  return next;
}

/** Real E reception followed by a paid H rotation. Coordinates are explicit
 * model-test observations; browser harnesses must obtain them by walking. */
export function createRescueRecoveryJourneyR1EH(qa, options = {}) {
  const extraction = createRescuePlayerJourneyR1EE(qa, {hullLeft:10, ...options});
  const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
  const saves = qa.load('app/game/save.ts');
  const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
  const presence = qa.load('app/game/systems/spaceRescueRecoveryPresenceR1EH.ts');
  const walk = qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
  const mission = save => presence.currentSpaceRescueRecoveryR1EH(save);
  const read = save => mission(save)?.readout ?? null;
  const order = (command, extra = {}) => ({kind:'rescue-recovery', command, ...extra});
  const observe = (space, checkpoint) => {
    const point = walk.rescueWalkCheckpointR1EE(space, checkpoint);
    assert.ok(point);
    return {space, x:point.x, y:point.y};
  };
  const enter = order('enter', {observation:{roomId:'hangar',
    x:walk.RESCUE_CLAN_ENTRY_R1EE.x, y:walk.RESCUE_CLAN_ENTRY_R1EE.y}});
  function attempt(save, action) {
    const arrival = save.clanShipDocking?.arrival;
    return routes.actSpaceRoutesV159(save.spaceRoutesV159, action, {
      ownerCreatedAt:save.createdAt, ship:routes.spacePersonalShipV159(save),
      clanMarks:save.profile.clanMarks, rescueCrewProof:crew.spaceRescueCrewProofR1E(save),
      rescueRecoveryArrival:arrival ? {...arrival, roomId:save.clanShipDocking.roomId} : null,
    });
  }
  function propose(save, action) {
    const result = attempt(save, action);
    assert.equal(result.accepted, true, result.message);
    return presence.spaceRescueRecoveryCampaignR1EH({...save, spaceRoutesV159:result.state,
      ...(result.clanMarksAfterRescueR1EB === undefined ? {} : {
        profile:{...save.profile, clanMarks:result.clanMarksAfterRescueR1EB},
      })});
  }
  const snapshots = [extraction.received];
  const commands = [];
  function take(save, action) {
    const candidate = propose(save, action);
    const parsed = saves.parseSaveImport(saves.exportSave(candidate));
    assert.ok(parsed.save, parsed.failure);
    snapshots.push(parsed.save);
    commands.push(action);
    return parsed.save;
  }
  let save = take(extraction.received, order('reserve'));
  const prepared = save;
  save = take(save, enter);
  const clanPassage = [];
  clanPassage[2] = save;
  for (const checkpoint of [1, 0]) {
    save = take(save, order('walk', {direction:-1, observation:observe('reception', checkpoint)}));
    clanPassage[checkpoint] = save;
  }
  for (let count = 0; read(save).phase !== 'source-passage'; count++) {
    assert.ok(count < 64, 'the real outbound pilot and docking converge');
    save = take(save, order('flight-step'));
  }
  const sourcePassage = [];
  sourcePassage[6] = save;
  for (let checkpoint = 5; checkpoint >= 0; checkpoint--) {
    save = take(save, order('walk', {direction:-1, observation:observe('transfer', checkpoint)}));
    sourcePassage[checkpoint] = save;
  }
  save = take(save, order('confirm-source'));
  const emptyReturn = save;
  let beforeClosed = save;
  for (let count = 0; read(save).phase !== 'closed-returned'; count++) {
    assert.ok(count < 64, 'the empty cutter physically returns before the campaign resumes');
    beforeClosed = save;
    save = take(save, order('flight-step'));
  }
  return {extraction, received:extraction.received, prepared, clanPassage, sourcePassage,
    source6:sourcePassage[6], source3:sourcePassage[3], source0:sourcePassage[0],
    emptyReturn, beforeClosed, returned:save, snapshots, commands,
    mission, read, order, observe, enter, attempt, propose};
}
