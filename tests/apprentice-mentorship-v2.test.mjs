import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { createCadetMentorQaCampaignV25 } from './fixtures/cadet-mentors-v25/campaign.mjs';

const qa = homeworldSceneSsrV78(), mentor = qa.load('app/game/systems/apprenticeMentorshipV2.ts');
const roster = qa.load('app/game/systems/apprenticeRosterV2.ts'), saves = qa.load('app/game/save.ts');
const data = qa.load('app/game/data.ts'), justice = qa.load('app/game/systems/justice.ts');
const residence = qa.load('app/game/systems/companionResidence.ts'), training = qa.load('app/game/systems/companionTrainingV23.ts');
const clanInterior = qa.load('app/game/systems/clanShipInterior.ts');
const OWNER = '2026-12-01T10:00:00.000Z', NOW = '2026-12-09T12:00:00.000Z';
const clone = value => JSON.parse(JSON.stringify(value));
const profile = id => roster.apprenticeProfileV2(id);
function adult() {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 1500 };
  // Existing compatible adult fixture. Unlocking is not part of this test.
  for (const p of Object.values(save.missionProgress)) p.status = 'available';
  return save;
}
function order(save, command) { return mentor.actApprenticeMentorshipV2(save, { ...command, expectedRevision: save.apprenticeMentorshipV2?.revision ?? 0 }); }
function act(save, command) {
  const before = JSON.stringify(save), result = order(save, command);
  assert.equal(result.ok, true, `${JSON.stringify(command)}: ${result.message}`);
  assert.equal(JSON.stringify(save), before, 'a command never mutates its campaign');
  assert.equal(mentor.inspectApprenticeMentorshipV2(result.state, save.createdAt).status, 'valid');
  const next = { ...save, apprenticeMentorshipV2: result.state };
  assert.equal(mentor.apprenticeMentorshipSuccessorV2(save, next), true);
  return next;
}
function enroll(save, id) { return act(save, { type: 'enroll', id, style: profile(id).preferredStyle }); }
function hunt(save, id, outcome = 'success') {
  const mission = data.MISSION_BY_ID[id];
  const result = { missionId: id, difficultyId: 'hunter', outcome, score: 80, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(o => o.required || o.kind === 'extract').map(o => o.id),
    honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${id}-${save.missionProgress[id].attempts}`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
    kills: 3, scans: 3, secondWindUsed: false, completedAt: NOW };
  const next = saves.applyMissionResult(save, result);
  assert.equal(next.missionProgress[id].attempts, save.missionProgress[id].attempts + 1);
  return next;
}
// Independent shortest-path planner, controlling both bodies through the public
// input protocol. All walls are respected; the lesson reducer is not replaced.
function path(plan, start, end) {
  const queue = [{ ...start, actions: [] }], seen = new Set([`${start.x},${start.y}`]);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]; if (here.x === end.x && here.y === end.y) return here.actions;
    for (const [action, dx, dy] of [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]]) {
      const x = here.x + dx, y = here.y + dy, key = `${x},${y}`;
      if (seen.has(key) || x < 0 || y < 0 || x >= 9 || y >= 5 || plan.walls.some(p => p.x === x && p.y === y)) continue;
      seen.add(key); queue.push({ x, y, actions: [...here.actions, action] });
    }
  }
  throw Error('unreachable authored goal');
}
function solution(p, stage) {
  const plan = mentor.apprenticeLessonPlanV2(p, stage); let run = mentor.createApprenticeFieldV2(p, stage); const tape = [];
  const send = action => { const next = mentor.stepApprenticeFieldV2(p, stage, run, action); assert.ok(next, `${p.id}:${stage}:${action} after ${tape.join(',')}`); tape.push(action); run = next; };
  send('call');
  for (const goal of [...plan.goals, plan.exit]) {
    for (const action of path(plan, run.mentor, goal)) {
      send(action);
      while (run.stamina < 2) send('rest');
      if (run.cover === 0) send('cover');
      send('call');
    }
    if (run.objective < 2) { send('observe'); send('guide'); }
  }
  send('extract'); assert.equal(run.phase, 'complete'); return tape;
}
function complete(save) {
  const active = mentor.getApprenticeMentorshipViewV2(save).active;
  for (const action of solution(active.profile, active.lesson.stage)) save = act(save, { type: 'field', action });
  assert.equal(save.apprenticeMentorshipV2.records.find(r => r.id === save.apprenticeMentorshipV2.activeId).lessons.length, active.lesson.stage, 'played geometry alone does not write a lesson receipt');
  return act(save, { type: 'debrief' });
}

test('twenty people have distinct identities, individual histories and applied faculties; all sixty combinations are playable', () => {
  assert.equal(roster.APPRENTICE_ROSTER_V2.length, 20);
  for (const key of ['id', 'name', 'history', 'mentality', 'appearance', 'portrait']) assert.equal(new Set(roster.APPRENTICE_ROSTER_V2.map(p => p[key])).size, 20, key);
  assert.deepEqual(new Set(roster.APPRENTICE_ROSTER_V2.map(p => p.sex)), new Set(['mâle', 'femelle']));
  assert.deepEqual(new Set(roster.APPRENTICE_ROSTER_V2.map(p => p.phenotype)), new Set(['classique', 'Feral', 'Super']));
  for (const p of roster.APPRENTICE_ROSTER_V2) {
    assert.equal(p.provenance, 'original-game'); assert.equal(p.chapters.length, 3);
    assert.ok(Object.values(p.stats).every(v => Number.isInteger(v) && v >= 4 && v <= 10));
    for (let stage = 0; stage < 3; stage++) {
      const tape = solution(p, stage), run = mentor.replayApprenticeFieldV2(p.id, stage, tape);
      assert.equal(run.phase, 'complete'); assert.ok(tape.length < mentor.APPRENTICE_FIELD_LIMIT_V2); assert.ok(run.stamina >= 0);
    }
  }
  const agile = mentor.apprenticeLessonPlanV2(profile('apprentice-kaira'), 0), enduring = mentor.apprenticeLessonPlanV2(profile('apprentice-drauk'), 0);
  assert.ok(agile.coverSteps > enduring.coverSteps); assert.ok(enduring.maxStamina > agile.maxStamina);
  assert.ok(mentor.apprenticeLessonPlanV2(profile('apprentice-keshri'), 0).observeRadius > mentor.apprenticeLessonPlanV2(profile('apprentice-azhra'), 0).observeRadius);
  assert.ok(mentor.apprenticeLessonPlanV2(profile('apprentice-vorr'), 0).restGain > mentor.apprenticeLessonPlanV2(profile('apprentice-yhara'), 0).restGain);
});

test('individual modular recipes use registered original masks and skin grades without altering the older cadets', () => {
  const legacy = qa.load('app/game/systems/acolyteProfilesV1.ts');
  const masks = new Set(qa.load('app/game/biomaskCatalogueV62.ts').PRESERVED_BIOMASKS_V62.map(mask => mask.id));
  const skins = new Set(qa.load('app/game/hunterSkinTones.ts').HUNTER_SKIN_TONES.map(skin => skin.id));
  const originals = roster.APPRENTICE_ROSTER_V2.filter(p => !p.legacyCadet);
  assert.equal(Object.keys(roster.APPRENTICE_NATIVE_LOOKS_V2).length, 18);
  assert.equal(new Set(originals.map(p => JSON.stringify(roster.apprenticeAppearanceV2(p.id)))).size, 18);
  for (const p of originals) {
    const appearance = roster.apprenticeAppearanceV2(p.id);
    assert.ok(masks.has(appearance.biomaskId), `${p.id}: an original preserved mask is registered`);
    assert.ok(skins.has(appearance.skinId), `${p.id}: the skin grade exists`);
    assert.equal(appearance.headStyleId, 'legacy-clan');
  }
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    assert.deepEqual(roster.apprenticeAppearanceV2(id), legacy.acolyteAppearanceV1(id));
    assert.deepEqual(roster.apprenticePreviewLoadoutV2(id), legacy.acolyteLoadoutV1(id));
  }
  const vorr = roster.apprenticeAppearanceV2('apprentice-vorr'), torek = roster.apprenticeAppearanceV2('apprentice-torek');
  assert.equal(vorr.armorPlateStyles.chest, 'chest-city'); assert.equal(vorr.armorPlateStyles.shoulder, 'shoulder-classic');
  assert.equal(torek.armorPlateStyles.shoulder, 'shoulder-feral'); assert.ok(vorr.piecesV146); assert.ok(torek.piecesV146);
  assert.equal(roster.apprenticeAppearanceV2('unknown-person'), null);
});

test('a new apprentice requires one fresh actual mentor victory per lesson, a played return and a separate debrief', () => {
  const id = 'apprentice-selka', p = profile(id); let save = hunt(adult(), p.missionId);
  save = enroll(save, id);
  assert.equal(order(save, { type: 'start-lesson' }).ok, false, 'a hunt before the accord does not create its first lesson');
  save = hunt(save, p.missionId, 'failed');
  assert.equal(order(save, { type: 'start-lesson' }).ok, false, 'a failed hunt is not a successful field report');
  const beforeProfile = clone(save.profile), beforeResidence = clone(save.companionResidence ?? null);
  for (let stage = 0; stage < 3; stage++) {
    save = hunt(save, p.missionId);
    save = act(save, { type: 'start-lesson' });
    assert.equal(order(save, { type: 'debrief' }).ok, false);
    save = complete(save);
    assert.equal(save.apprenticeMentorshipV2.records[0].lessons.length, stage + 1);
    assert.equal(order(save, { type: 'start-lesson' }).ok, false, 'a settled hunt cannot open another lesson');
  }
  assert.equal(save.profile.rankId, beforeProfile.rankId, 'three teachings do not automatically pronounce a Blooded rite');
  assert.deepEqual(save.companionResidence ?? null, beforeResidence, 'camp study does not invent a ship berth or expedition member');
  assert.equal(mentor.getApprenticeMentorshipViewV2(save).candidates.find(c => c.profile.id === id).status, 'Prêt pour une épreuve personnelle · rite non attribué');
});

test('only one personal accord, fixed individual teaching preferences and resumable released history', () => {
  const id = 'apprentice-selka'; let save = enroll(adult(), id);
  assert.equal(order(save, { type: 'enroll', id: 'apprentice-drauk', style: 'question' }).ok, false);
  assert.equal(mentor.getApprenticeMentorshipViewV2(save).candidates.find(c => c.profile.id === id).trust, 60);
  save = hunt(save, profile(id).missionId); save = act(save, { type: 'start-lesson' });
  assert.equal(order(save, { type: 'release', acknowledge: true }).ok, false);
  const frozen = clone(save.apprenticeMentorshipV2.active); save = act(save, { type: 'field', action: 'call' });
  assert.deepEqual(frozen.tape, [], 'commands do not mutate a captured checkpoint');
  save = act(save, { type: 'abandon' }); save = act(save, { type: 'release', acknowledge: true });
  const record = clone(save.apprenticeMentorshipV2.records[0]);
  assert.equal(order(save, { type: 'enroll', id, style: 'question' }).ok, false, 'release does not reroll a teaching bonus');
  save = enroll(save, id); assert.deepEqual(save.apprenticeMentorshipV2.records[0], record);
  assert.equal(mentor.getApprenticeMentorshipViewV2(save).canStart, true, 'an abandoned exercise can reuse its unconsumed report');
});

test('a single report cannot be duplicated across two camp apprentices', () => {
  let save = enroll(adult(), 'apprentice-selka'); save = hunt(save, 'jungle-vey');
  save = complete(act(save, { type: 'start-lesson' })); save = act(save, { type: 'release', acknowledge: true });
  save = enroll(save, 'apprentice-korr');
  assert.equal(order(save, { type: 'start-lesson' }).ok, false);
  save = hunt(save, 'jungle-vey'); assert.equal(order(save, { type: 'start-lesson' }).ok, true);
});

test('walls, actual sight, communication and stamina constrain apprentice orders', () => {
  const p = profile('apprentice-azhra'); let run = mentor.createApprenticeFieldV2(p, 0);
  assert.equal(mentor.stepApprenticeFieldV2(p, 0, run, 'extract'), null);
  assert.equal(mentor.stepApprenticeFieldV2(p, 0, run, 'guide'), null, 'an unseen goal cannot be followed');
  assert.equal(mentor.stepApprenticeFieldV2(p, 0, run, 'rest'), null, 'full resources cannot farm a rest reaction');
  for (const action of ['right', 'up']) run = mentor.stepApprenticeFieldV2(p, 0, run, action);
  assert.equal(mentor.stepApprenticeFieldV2(p, 0, run, 'right'), null, 'a wall prevents mentor movement');
  for (const action of ['down', 'down', 'right', 'right', 'right', 'right']) run = mentor.stepApprenticeFieldV2(p, 0, run, action);
  assert.equal(mentor.stepApprenticeFieldV2(p, 0, run, 'call'), null, 'distant apprentice does not receive a magical signal');
  assert.equal(mentor.replayApprenticeFieldV2(p.id, 0, ['extract']), null);
});

function trainOldCadet(save, id) {
  const point = clanInterior.CLAN_SHIP_INTERIOR_ROOMS.entrainement.servicePoint;
  const execute = command => {
    const result = residence.actCompanionResidence({ ...command, ownerCreatedAt: save.createdAt, expectedRevision: save.companionResidence.revision }, {
      save, site: 'clan', active: true, selectedShipId: 'classic-predator-spaceship', ownedShipIds: ['classic-predator-spaceship'],
      observation: { site: 'clan', roomId: 'entrainement', ...point },
    });
    assert.equal(result.accepted, true, result.message); save = { ...save, companionResidence: result.state };
  };
  execute({ type: 'begin-cadet-drill', id });
  for (const step of training.cadetDrillProgramV23(id).stages) execute({ type: 'cadet-drill-choice', id, stepId: step.id, choiceId: step.choices.find(c => c.accepted).id });
  return save;
}
test('the two older cadets preserve real residence agreements and consume their own V23 proof', () => {
  assert.equal(order(adult(), { type: 'enroll', id: 'cadet-sable', style: 'question' }).ok, false);
  let save = createCadetMentorQaCampaignV25();
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: Math.max(1500, save.profile.honor) };
  save = enroll(save, 'cadet-sable');
  assert.equal(order(save, { type: 'start-lesson' }).ok, false);
  save = trainOldCadet(save, 'cadet-sable');
  const recovering = { ...save, expeditionRoster: { ...save.expeditionRoster,
    members: save.expeditionRoster.members.map(m => m.id === 'cadet-sable' ? { ...m, availability: 'recovering' } : m) } };
  const medicallyBlocked = order(recovering, { type: 'start-lesson' });
  assert.equal(medicallyBlocked.ok, false); assert.match(medicallyBlocked.message, /soins/);
  save = act(save, { type: 'start-lesson' });
  assert.equal(save.apprenticeMentorshipV2.active.proof.kind, 'cadet-drill');
  const residenceBefore = clone(save.companionResidence); save = complete(save);
  assert.deepEqual(save.companionResidence, residenceBefore, 'the second circle never mints additional V23 XP or receipts');
  save = act(save, { type: 'release', acknowledge: true }); save = enroll(save, 'cadet-cendre');
  assert.equal(order(save, { type: 'start-lesson' }).ok, false, 'Saar-Kesh proof never becomes Vrakh-Sen proof');
});

test('current clan rights suspend teaching, without erasing the pupil or blocking safe withdrawal', () => {
  let save = enroll(adult(), 'apprentice-selka'); save = act(hunt(save, 'jungle-vey'), { type: 'start-lesson' });
  const exiled = justice.applyJusticeAction(justice.defaultJusticeProgress(), { type: 'choose-origin', choice: 'rupture' });
  assert.equal(exiled.ok, true);
  const suspended = { ...save, justice: exiled.progress };
  assert.equal(order(suspended, { type: 'field', action: 'call' }).ok, false);
  assert.equal(order(suspended, { type: 'debrief' }).ok, false);
  assert.equal(mentor.getApprenticeMentorshipViewV2(suspended).candidates.find(c => c.profile.id === 'apprentice-selka').record.id, 'apprentice-selka');
  const withdrawn = act(suspended, { type: 'abandon' });
  assert.equal(order(withdrawn, { type: 'release', acknowledge: true }).ok, true);
  for (const patch of [{ lifePathsV1: { active: {} } }, { badBloodPredationV2: { active: {} } }, { reserveHuntV1: { active: {} } }, { spaceRoutesV159: { trip: {} } }])
    assert.equal(order({ ...adult(), ...patch }, { type: 'enroll', id: 'apprentice-selka', style: 'demonstrate' }).ok, false);
});

test('the roster rejects stale edits, foreign and future records, sparse tapes and fabricated completion', () => {
  let save = enroll(adult(), 'apprentice-selka'); save = act(hunt(save, 'jungle-vey'), { type: 'start-lesson' });
  assert.equal(mentor.actApprenticeMentorshipV2(save, { type: 'field', action: 'call', expectedRevision: 0 }).ok, false);
  assert.equal(mentor.inspectApprenticeMentorshipV2({ version: 3 }, OWNER).status, 'future-version');
  assert.equal(mentor.inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, NOW).status, 'invalid-save');
  for (const modify of [
    state => { state.records.push(clone(state.records[0])); },
    state => { state.records[0].lessons = [{ ...state.active, tape: ['extract'] }]; state.active = null; },
    state => { state.active.tape = [undefined]; },
    state => { state.active.tape = Array(3); },
    state => { state.records[0].withdrawals = -1; },
    state => { state.records[0].baseline['jungle-vey'] = -1; },
    state => { state.active.proof.completions = 0; },
    state => { state.inventedRank = 'blooded'; },
  ]) {
    const state = clone(save.apprenticeMentorshipV2); modify(state);
    assert.equal(mentor.inspectApprenticeMentorshipV2(state, OWNER).status, 'invalid-save');
  }
  const accessor = clone(save.apprenticeMentorshipV2); Object.defineProperty(accessor.active, 'tape', { enumerable: true, get() { throw Error('must not invoke accessors'); } });
  assert.equal(mentor.inspectApprenticeMentorshipV2(accessor, OWNER).status, 'invalid-save');
  assert.equal(mentor.apprenticeMentorshipSuccessorV2(save, { ...save, apprenticeMentorshipV2: undefined }), false);
});

test('the actual save writer preserves partial lessons and refuses stale or failed writes', () => {
  const values = new Map(), storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const start = saves.replaceSaveWithStatus(adult(), storage); assert.equal(start.persisted, true, start.failure);
  let save = enroll(start.save, 'apprentice-selka');
  let result = saves.writeSaveWithStatus(save, storage); assert.equal(result.persisted, true, result.failure); save = result.save;
  assert.equal(saves.writeSaveWithStatus(start.save, storage).persisted, false);
  save = hunt(save, 'jungle-vey'); result = saves.writeSaveWithStatus(save, storage); assert.equal(result.persisted, true, result.failure);
  save = act(result.save, { type: 'start-lesson' }); result = saves.writeSaveWithStatus(save, storage); assert.equal(result.persisted, true, result.failure);
  const prior = result.save, played = act(prior, { type: 'field', action: 'call' });
  const refusing = { ...storage, setItem() { throw Error('QuotaExceededError'); } };
  assert.equal(saves.writeSaveWithStatus(played, refusing).persisted, false);
  const round = saves.parseSaveImport(saves.exportSave(prior)); assert.ok(round.save, round.failure);
  assert.deepEqual(round.save.apprenticeMentorshipV2.active.tape, []);
  result = saves.writeSaveWithStatus(played, storage); assert.equal(result.persisted, true, result.failure);
  const loaded = saves.parseSaveImport(saves.exportSave(result.save)); assert.ok(loaded.save, loaded.failure);
  assert.deepEqual(loaded.save.apprenticeMentorshipV2.active.tape, ['call']);
  assert.equal(saves.parseSaveImport(JSON.stringify({ ...prior, apprenticeMentorshipV2: { version: 3 } })).failure, 'future-version');
});

test('the real panel renders all candidates, their differences and the actual cooperative return controls', () => {
  const html = qa.render('app/game/ApprenticeMentorshipPanelV2.tsx', { save: adult(), onAction: () => true });
  assert.equal((html.match(/data-apprentice-select=/g) ?? []).length, 20);
  assert.ok(html.includes('Vingt apprentis, vingt engagements')); assert.ok(html.includes('Saar-Kesh'));
  let save = enroll(adult(), 'apprentice-selka'); save = act(hunt(save, 'jungle-vey'), { type: 'start-lesson' });
  const field = qa.render('app/game/ApprenticeMentorshipPanelV2.tsx', { save, onAction: () => true });
  assert.ok(field.includes('data-apprentice-exercise="apprentice-selka"')); assert.ok(field.includes('Observer et transmettre'));
  assert.ok(field.includes('Interrompre l’exercice')); assert.ok(field.includes('Reprendre le souffle'));
});
