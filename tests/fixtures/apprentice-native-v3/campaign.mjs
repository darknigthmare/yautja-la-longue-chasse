import assert from 'node:assert/strict';

/** Disposable campaign built with real reducers. Mission result inputs below
 * are prepared test data, not a claim that HuntCanvas was manually played. */
export function apprenticeNativeFixtureV3(load, options = {}) {
  const mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
  const roster = load('app/game/systems/apprenticeRosterV2.ts');
  const saves = load('app/game/save.ts');
  const residence = load('app/game/systems/companionResidence.ts');
  const triad = load('app/game/systems/planetInsertion.ts');
  const docking = load('app/game/systems/clanShipDocking.ts');
  const personal = load('app/game/systems/shipInterior25d.ts');
  const { MISSION_BY_ID, MISSIONS } = load('app/game/data.ts');
  const owner = options.owner ?? '2026-12-01T10:00:00.000Z';
  const now = options.now ?? '2026-12-09T15:00:00.000Z';
  const shipId = options.shipId ?? 'classic-predator-spaceship';
  const id = options.id ?? 'apprentice-kaira';
  const profile = roster.apprenticeProfileV2(id);
  const host = { kind: 'personal', shipId };

  function rawResult(missionId = profile.missionId, values = {}) {
    const mission = MISSION_BY_ID[missionId];
    return { missionId, difficultyId: 'hunter', outcome: 'success', score: 80, scans: 3, elapsedSeconds: 240,
      completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
      honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${missionId}-native-apprentice-proof`, definitionId: mission.trophy.id,
        targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
      kills: 3, secondWindUsed: false, completedAt: now, ...values };
  }
  function context(save, roomId = 'clan-archives') {
    const point = personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach;
    return { save, selectedShipId: shipId, ownedShipIds: [shipId], active: true, site: 'personal',
      observation: { site: 'personal', roomId, x: point.x, y: point.y } };
  }
  function perform(save, command, roomId = 'clan-archives') {
    const result = residence.actCompanionResidence({ ...command, ownerCreatedAt: owner,
      expectedRevision: save.companionResidence?.revision ?? 0 }, context(save, roomId));
    assert.equal(result.accepted, true, `${command.type}: ${result.message}`);
    return result.changed ? { ...save, companionResidence: result.state,
      profile: { ...save.profile, clanMarks: result.clanMarks },
      ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) } : save;
  }
  function teach(save, command) {
    const result = mentor.actApprenticeMentorshipV2(save, { ...command, expectedRevision: save.apprenticeMentorshipV2?.revision ?? 0 });
    assert.equal(result.ok, true, `${command.type}: ${result.message}`);
    const next = { ...save, apprenticeMentorshipV2: result.state };
    assert.equal(mentor.apprenticeMentorshipSuccessorV2(save, next), true);
    return next;
  }
  function fresh() {
    let save = saves.defaultSave(owner);
    save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 1500, clanMarks: 1400 };
    // The real normalizer derives route access from the preceding hunt. Play
    // the prepared campaign results in order instead of forging availability.
    for (const mission of MISSIONS) save = saves.applyMissionResult(save, rawResult(mission.id));
    let dock = docking.createClanShipDockingState(owner, shipId);
    for (const type of ['approach', 'dock']) {
      const step = docking.actClanShipDocking(dock, { type }, { ownerCreatedAt: owner, personalShipId: shipId });
      assert.equal(step.accepted, true, step.message); dock = step.state;
    }
    return { ...save, clanShipDocking: dock };
  }
  // Independent path search uses only the public plan's walls and endpoints.
  function path(plan, start, end) {
    const queue = [{ ...start, actions: [] }], seen = new Set([`${start.x},${start.y}`]);
    for (let i = 0; i < queue.length; i++) {
      const here = queue[i]; if (here.x === end.x && here.y === end.y) return here.actions;
      for (const [action, dx, dy] of [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]]) {
        const x = here.x + dx, y = here.y + dy, key = `${x},${y}`;
        if (seen.has(key) || x < 0 || y < 0 || x >= plan.width || y >= plan.height || plan.walls.some(p => p.x === x && p.y === y)) continue;
        seen.add(key); queue.push({ x, y, actions: [...here.actions, action] });
      }
    }
    throw Error('unreachable authored lesson endpoint');
  }
  function lesson(save) {
    const active = mentor.getApprenticeMentorshipViewV2(save).active, plan = active.plan;
    const send = action => { save = teach(save, { type: 'field', action }); };
    const run = () => mentor.getApprenticeMentorshipViewV2(save).active.run;
    send('call');
    for (const goal of [...plan.goals, plan.exit]) {
      for (const action of path(plan, run().mentor, goal)) {
        send(action);
        while (run().stamina < 2) send('rest');
        if (!run().cover) send('cover');
        send('call');
      }
      if (run().objective < plan.goals.length) { send('observe'); send('guide'); }
    }
    send('extract');
    return teach(save, { type: 'debrief' });
  }
  function trained(save = fresh(), count = 3) {
    save = teach(save, { type: 'enroll', id, style: profile.preferredStyle });
    for (let stage = 0; stage < count; stage++) {
      save = saves.applyMissionResult(save, rawResult());
      save = teach(save, { type: 'start-lesson' }); save = lesson(save);
    }
    return save;
  }
  function hunt(save, insertion = { version: 1, method: 'ship', team: 'solo' }, values = {}) {
    const encounterRun = save.missionProgress[profile.missionId].attempts;
    const binding = { ownerCreatedAt: owner, missionId: profile.missionId, encounterRun, shipId, insertion };
    const bound = residence.bindCompanionResidenceMission(save, binding);
    assert.equal(bound.accepted, true, bound.message);
    const before = bound.changed ? { ...save, companionResidence: bound.state } : save;
    const result = rawResult(profile.missionId, values), progressed = saves.applyMissionResult(before, result);
    const settled = residence.settleCompanionResidenceMission(before, progressed, result,
      { ownerSaveCreatedAt: owner, missionId: profile.missionId, encounterRun,
        ...(result.insertionOutcome ? { runId: result.insertionOutcome.runId } : {}) });
    assert.equal(settled.accepted, true, settled.message);
    return { before, result, binding, save: settled.changed ? { ...progressed, companionResidence: settled.state } : progressed };
  }
  function recruited(save = trained()) {
    save = perform(save, { type: 'discover' });
    save = perform(save, { type: 'accept-contact', id });
    save = hunt(save).save;
    for (const step of residence.companionRecruitmentDefinition(id).steps)
      save = perform(save, { type: 'prepare-contact', id, stepId: step.id, choiceId: step.choices.find(c => c.accepted).id }, step.personalRoom);
    return perform(save, { type: 'recruit', id });
  }
  function install(save, memberId) {
    save = perform(save, { type: 'plan-refit', id: memberId, host });
    save = perform(save, { type: 'fund-refit', id: memberId }, 'launch-airlock');
    return perform(save, { type: 'complete-refit', id: memberId }, 'launch-airlock');
  }
  function ready(save = recruited()) {
    save = install(save, id);
    save = { ...save, expeditionRoster: triad.recruitExpeditionMember(save.expeditionRoster, owner, 'karhek') };
    return install(save, 'karhek');
  }
  return { id, profile, owner, now, shipId, host, rawResult, context, perform, teach,
    fresh, trained, lesson, hunt, recruited, install, ready,
    plan: { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] } };
}
