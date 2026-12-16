import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const residence = qa.load('app/game/systems/companionResidence.ts');
const departure = qa.load('app/game/systems/companionDepartureV29.ts');
const catalogue = qa.load('app/game/shipCatalogue.ts');
const loyalty = qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const saves = qa.load('app/game/save.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const { MISSIONS, MISSION_BY_ID } = qa.load('app/game/data.ts');
const OWNER = '2026-11-08T09:00:00.000Z';
const SHIP = 'classic-predator-spaceship', OTHER_SHIP = 'lost-tribe-spaceship';
const PERSONAL = { kind: 'personal', shipId: SHIP };
const CLAN = { kind: 'clan', shipId: 'avp-predator-mothership' };
const clone = value => JSON.parse(JSON.stringify(value));

function dock(save, status = 'docked', roomId = 'hangar', shipId = SHIP) {
  let state = docking.createClanShipDockingState(save.createdAt, shipId);
  for (const type of ['approach', 'dock', ...(status === 'aboard' ? ['board'] : [])]) {
    const result = docking.actClanShipDocking(state, { type }, { ownerCreatedAt: save.createdAt, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  if (status === 'aboard' && roomId !== 'hangar') {
    const result = docking.actClanShipDocking(state, { type: 'move-room', roomId }, { ownerCreatedAt: save.createdAt, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  return { ...save, clanShipDocking: state };
}
function context(save, roomId = 'medical-bay', site = 'personal', overrides = {}) {
  const located = site === 'clan' ? dock(save, 'aboard', roomId) : save;
  const point = site === 'personal' ? personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach
    : clan.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  return { save: located, selectedShipId: SHIP, ownedShipIds: [SHIP, OTHER_SHIP], active: true, site,
    observation: { site, roomId, x: point.x, y: point.y }, ...overrides };
}
function command(save, values) {
  return { ...values, ownerCreatedAt: save.createdAt, expectedRevision: save.companionResidence?.revision ?? 0 };
}
function reduce(save, values, roomId = 'medical-bay', site = 'personal', overrides = {}, actionOverrides = {}) {
  const ctx = context(save, roomId, site, overrides), before = JSON.stringify(ctx.save);
  const result = residence.actCompanionResidence({ ...command(save, values), ...actionOverrides }, ctx);
  assert.equal(JSON.stringify(ctx.save), before, 'the reducer never mutates its input campaign');
  if (!result.accepted) {
    assert.equal(result.changed, false); assert.equal(result.clanMarks, ctx.save.profile.clanMarks);
    assert.equal(result.expeditionRoster, undefined, 'a refusal cannot supply a partially changed roster');
  }
  return { ctx, result };
}
function perform(save, values, roomId = 'launch-airlock', site = 'personal', overrides = {}) {
  const { ctx, result } = reduce(save, values, roomId, site, overrides);
  assert.equal(result.accepted, true, `${values.type}: ${result.message}`);
  assert.equal(result.changed, true);
  const next = { ...ctx.save, companionResidence: result.state,
    profile: { ...ctx.save.profile, clanMarks: result.clanMarks },
    ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) };
  assert.equal(residence.inspectCompanionResidence(next.companionResidence, OWNER).status, 'valid');
  assert.equal(residence.evaluateCompanionResidenceCampaign(next.companionResidence, next).allowed, true);
  return next;
}
function fresh() {
  const save = saves.defaultSave(OWNER); save.profile.clanMarks = 1200;
  let roster = save.expeditionRoster;
  for (const member of triad.TRIO_MEMBERS) roster = triad.recruitExpeditionMember(roster, OWNER, member.id);
  return dock({ ...save, expeditionRoster: roster });
}
function install(save = fresh(), id = 'karhek', host = PERSONAL) {
  save = perform(save, { type: 'plan-refit', id, host }, 'clan-archives');
  save = perform(save, { type: 'fund-refit', id }, host.kind === 'clan' ? 'hangar' : 'launch-airlock', host.kind);
  return perform(save, { type: 'complete-refit', id }, host.kind === 'clan' ? 'hangar' : 'launch-airlock', host.kind);
}
let runSequence = 0;
/** Use the native extraction settlement, so injury/missing fixtures carry the
 * same medical consequences as an actually resolved triad return. */
function returned(save, id = 'karhek', availability = 'recovering') {
  const memberIds = [id, id === 'karhek' ? 'saketh' : 'karhek'];
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds };
  let roster = save.expeditionRoster;
  for (const memberId of memberIds) roster = triad.assignExpeditionMember(roster, OWNER, SHIP, memberId);
  const members = memberIds.map(memberId => ({ id: memberId,
    status: memberId === id && availability === 'missing' ? 'left-behind' : 'extracted',
    health: memberId !== id ? triad.EXPEDITION_MEMBER_HEALTH[memberId]
      : availability === 'missing' ? 0 : triad.EXPEDITION_MEMBER_HEALTH[memberId] - 25,
    maxHealth: triad.EXPEDITION_MEMBER_HEALTH[memberId] }));
  const runId = `recovery-v28-${++runSequence}`;
  const outcome = { version: 1, runId, plan, members,
    extracted: members.filter(member => member.status === 'extracted').map(member => member.id),
    leftBehind: members.filter(member => member.status === 'left-behind').map(member => member.id),
    injured: members.filter(member => member.status === 'extracted' && member.health < member.maxHealth).map(member => member.id) };
  const settled = triad.settleExpeditionOutcome(roster, OWNER, runId, plan, SHIP, outcome);
  assert.ok(settled, 'the native return must accept the medical consequence');
  return { ...save, expeditionRoster: settled };
}
function care(id = 'karhek', expectedAvailability = 'recovering') {
  return { type: 'care-expedition', id, expectedAvailability };
}
function availability(save, id = 'karhek') {
  return save.expeditionRoster.members.find(member => member.id === id).availability;
}
function memoryStorage() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function reload(save) {
  const storage = memoryStorage(), write = saves.writeSaveWithStatus(save, storage);
  assert.equal(write.persisted, true, write.failure);
  const loaded = saves.loadSaveWithStatus(storage);
  assert.equal(loaded.loaded, true, loaded.failure);
  assert.deepEqual(loaded.save.expeditionRoster, save.expeditionRoster);
  assert.deepEqual(loaded.save.companionResidence, save.companionResidence);
  assert.equal(loaded.save.profile.clanMarks, save.profile.clanMarks);
  return loaded.save;
}
function missionResult(missionId, values = {}) {
  const mission = MISSION_BY_ID[missionId];
  return { missionId, difficultyId: 'hunter', outcome: 'success', score: 90, scans: 5, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${missionId}-recovery-proof`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
    kills: 3, secondWindUsed: false, completedAt: '2026-11-08T10:00:00.000Z', ...values };
}
function recruitPilot(id, save = fresh()) {
  for (const mission of MISSIONS) save = saves.applyMissionResult(save, missionResult(mission.id));
  save = perform(save, { type: 'discover' }, 'clan-archives');
  save = perform(save, { type: 'accept-contact', id }, 'clan-archives');
  const definition = residence.companionRecruitmentDefinition(id), missionId = definition.missionId;
  const encounterRun = save.missionProgress[missionId].attempts;
  const binding = { ownerCreatedAt: OWNER, missionId, encounterRun, shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'solo' } };
  const bound = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(bound.accepted, true, bound.message);
  const before = { ...save, companionResidence: bound.state };
  const result = missionResult(missionId), progressed = saves.applyMissionResult(before, result);
  const settled = residence.settleCompanionResidenceMission(before, progressed, result,
    { ownerSaveCreatedAt: OWNER, missionId, encounterRun });
  assert.equal(settled.accepted, true, settled.message);
  save = { ...progressed, companionResidence: settled.state };
  for (const step of definition.steps) save = perform(save,
    { type: 'prepare-contact', id, stepId: step.id, choiceId: step.choices.find(choice => choice.accepted).id }, step.personalRoom);
  return perform(save, { type: 'recruit', id }, 'clan-archives');
}
function mandate(save) {
  let state = save.clanShipOperations ?? ops.createClanShipOperations(OWNER);
  for (const action of [...ops.CLAN_SHIP_ONBOARDING_STEPS.map(step => ({ type: 'onboard-step', stepId: step.id, roomId: step.roomId })),
    { type: 'accept-mandate', roomId: 'conseil' }]) {
    const { roomId, ...command } = action;
    const result = ops.actClanShipOperations(state, { ...command, expectedRevision: state.revision }, {
      ownerCreatedAt: OWNER, campaign: { ...save, clanShipOperations: state }, docking: { ownerCreatedAt: OWNER, status: 'aboard', roomId } });
    assert.equal(result.accepted, true, result.message); state = result.state;
    save = { ...save, profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
  }
  return { ...save, clanShipOperations: state };
}
function recruitClan(save, id) {
  const npc = ops.CLAN_SHIP_RECRUITS.find(entry => entry.id === id);
  function act(command, roomId) {
    const state = save.clanShipOperations;
    const result = ops.actClanShipOperations(state, { ...command, expectedRevision: state.revision }, {
      ownerCreatedAt: OWNER, campaign: save, docking: { ownerCreatedAt: OWNER, status: 'aboard', roomId } });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, clanShipOperations: result.state,
      profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
  }
  for (const contractId of npc.requiredContractIds) {
    act({ type: 'accept-contract', contractId }, 'conseil');
    for (const step of ops.clanShipContract(contractId).steps) act({ type: 'interior-step', stepId: step.id }, step.roomId);
  }
  act({ type: 'recruit', npcId: id }, npc.roomId);
  return save;
}
function chronology(save, completed) {
  const state = routes.createSpaceRoutesV159(OWNER), route = routes.SPACE_ROUTES_V159[0];
  return { ...save, spaceRoutesV159: { ...state, tripSequence: completed, currentSystemId: route.systems[1],
    location: { kind: 'system', systemId: route.systems[1] }, arrivals: [{ tripId: `voyage-v159-${completed}`,
      routeId: route.id, fromSystemId: route.systems[0], toSystemId: route.systems[1], legs: route.legs }] } };
}

function offer(save, id = 'karhek', overrides = {}) {
  const before = JSON.stringify(save);
  const context = { save, selectedShipId: SHIP, ownedShipIds: catalogue.availableShipIds(save), active: true, ...overrides };
  const result = departure.companionDepartureOfferV29(context, id);
  assert.equal(JSON.stringify(save), before, 'a departure projection cannot mutate its campaign');
  if (result?.ready) assert.equal(residence.expeditionBoardingIssue(save, id, context.selectedShipId), null,
    'every ready offer agrees with the actual boarding authority');
  return result;
}
function allLegacyFalse(value) {
  assert.deepEqual(value.legacy, { canRecruit: false, canAssign: false, canReserve: false });
}

test('legacy briefing recruitment, assignment and reserve are offered only for the existing native path', () => {
  let save = saves.defaultSave(OWNER);
  assert.equal(offer(save).status, 'unrecruited');
  assert.equal(offer(save).legacy.canRecruit, true);
  save = { ...save, expeditionRoster: triad.recruitExpeditionMember(save.expeditionRoster, OWNER, 'karhek') };
  assert.equal(offer(save).status, 'legacy-assignment');
  assert.equal(offer(save).legacy.canAssign, true);
  assert.match(offer(save).reason, /briefing/);
  save = { ...save, expeditionRoster: triad.assignExpeditionMember(save.expeditionRoster, OWNER, SHIP, 'karhek') };
  assert.equal(offer(save).ready, true);
  assert.equal(offer(save).legacy.canAssign, false);
  assert.equal(offer(save).legacy.canReserve, true);
  assert.equal(offer(save).nextAction, null);
  save = { ...save, expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, 'karhek') };
  assert.equal(offer(save).legacy.canAssign, true);
  assert.equal(offer(save).legacy.canReserve, false);
  allLegacyFalse(offer(save, 'karhek', { active: false }));
});

test('injured or missing legacy partners may enter reserve without being healed or charged', () => {
  for (const stage of ['recovering', 'missing']) {
    const save = returned(fresh(), 'karhek', stage), shown = offer(save), marks = save.profile.clanMarks;
    assert.equal(shown.status, stage);
    assert.equal(shown.legacy.canAssign, false);
    assert.equal(shown.legacy.canReserve, true);
    assert.equal(shown.nextAction.kind, 'care');
    assert.equal(shown.nextAction.expectedAvailability, stage);
    assert.match(shown.reason, /soins/);
    const reserved = { ...save, expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, 'karhek') };
    assert.equal(availability(reserved), stage);
    assert.equal(reserved.profile.clanMarks, marks);
    assert.equal(offer(reserved).nextAction.location.site, 'clan');
    assert.match(offer(reserved).reason, /soins/, 'the medical reason remains visible before the unassigned roster issue');
    assert.equal(offer(reserved).legacy.canReserve, false);
  }
});

test('a v1 legacy patient remains assigned after real care and does not receive a paid quarter requirement', () => {
  let save = returned(fresh());
  save = { ...save, expeditionRoster: { ...save.expeditionRoster, version: 1 } };
  assert.equal(offer(save).status, 'recovering');
  save = reload(perform(save, care(), 'soins', 'clan'));
  assert.equal(offer(save).ready, true);
  assert.equal(offer(save).legacy.canReserve, true);
  assert.deepEqual(save.companionResidence.members, []);
  assert.equal(save.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, SHIP);
});

test('a managed patient follows real care, reserve, refit and boarding without exposing the refused legacy buttons', () => {
  const injured = returned(install());
  assert.equal(offer(injured).status, 'recovering');
  allLegacyFalse(offer(injured));
  let save = perform(injured, care(), 'medical-bay');
  assert.equal(offer(save).ready, true);
  assert.equal(offer(save).nextAction.kind, 'quarters');
  allLegacyFalse(offer(save));
  save = reload(perform(save, { type: 'reserve', id: 'karhek' }));
  assert.equal(offer(save).status, 'quarter-required');
  assert.equal(offer(save).nextAction.location.roomId, 'launch-airlock');
  allLegacyFalse(offer(save));
  const marks = save.profile.clanMarks;
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: PERSONAL }, 'clan-archives');
  assert.equal(offer(save).status, 'refit-planned');
  save = perform(save, { type: 'fund-refit', id: 'karhek' });
  assert.equal(offer(save).status, 'refit-funded');
  assert.equal(save.profile.clanMarks, marks - 20);
  save = reload(perform(save, { type: 'complete-refit', id: 'karhek' }));
  assert.equal(offer(save).ready, true);
  assert.equal(save.profile.clanMarks, marks - 20, 'confirmation does not reserve the price again');
  assert.equal(save.companionResidence.masteryV22, undefined);
  const binding = { ownerCreatedAt: OWNER, missionId: 'jungle-vey', encounterRun: save.missionProgress['jungle-vey'].attempts,
    shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', 'saketh'] } };
  const bound = residence.bindCompanionResidenceMission(save, binding);
  assert.equal(bound.accepted, true, bound.message);
  const engaged = reload({ ...save, companionResidence: bound.state });
  assert.equal(offer(engaged).status, 'mission');
  assert.equal(offer(engaged).nextAction, null);
  allLegacyFalse(offer(engaged));
  const released = residence.releaseCompanionResidenceMission(engaged, binding);
  assert.equal(released.accepted, true, released.message);
  const returnedToShip = reload({ ...engaged, companionResidence: released.state });
  assert.equal(offer(returnedToShip).ready, true);
  assert.deepEqual(returnedToShip.expeditionRoster, engaged.expeditionRoster, 'releasing a mission lease cannot heal or reassign a person');
});

test('after medical care a clan resident still needs a personal quarter, with the docked clan hangar as the real refit post', () => {
  let save = install(returned(install(mandate(fresh()))), 'karhek', CLAN);
  assert.equal(offer(save).nextAction.location.site, 'clan');
  save = perform(save, care(), 'soins', 'clan');
  assert.equal(offer(save).status, 'quarter-required');
  assert.equal(offer(save).nextAction.location.roomId, 'hangar');
  assert.equal(offer(save).nextAction.location.site, 'clan');
  allLegacyFalse(offer(save));
  for (const command of [{ type: 'plan-refit', id: 'karhek', host: PERSONAL },
    { type: 'fund-refit', id: 'karhek' }, { type: 'complete-refit', id: 'karhek' }])
    save = perform(save, command, 'hangar', 'clan');
  assert.equal(offer(reload(save)).ready, true);
  assert.equal(save.companionResidence.members.find(member => member.id === 'karhek').assignment.kind, 'personal');
});

test('another owned hull and pending transfer point to the correct final host without selecting or transferring it', () => {
  let save = saves.applyMissionResult(fresh(), missionResult('jungle-vey'));
  assert.equal(catalogue.getShipAvailability(OTHER_SHIP, save).requirementsMet, true);
  save = install(save);
  const otherSelected = offer(save, 'karhek', { selectedShipId: OTHER_SHIP });
  assert.equal(otherSelected.status, 'other-ship');
  assert.equal(otherSelected.nextAction.kind, 'select-ship');
  assert.equal(otherSelected.nextAction.location.host.shipId, SHIP);
  save = perform(save, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: OTHER_SHIP } }, 'clan-archives');
  assert.equal(offer(save).status, 'refit-planned');
  assert.equal(offer(save).nextAction.location.host.shipId, OTHER_SHIP, 'the transfer destination takes priority over the old quarter');
  assert.equal(reduce(save, { type: 'fund-refit', id: 'karhek' }).result.accepted, false, 'the old hull cannot fund the other hull refit');
  save = dock(save, 'docked', 'hangar', OTHER_SHIP);
  save = perform(save, { type: 'fund-refit', id: 'karhek' }, 'launch-airlock', 'personal', { selectedShipId: OTHER_SHIP });
  assert.equal(offer(save).status, 'refit-funded');
  assert.equal(offer(save).nextAction.location.host.shipId, OTHER_SHIP);
  save = perform(save, { type: 'complete-refit', id: 'karhek' }, 'launch-airlock', 'personal', { selectedShipId: OTHER_SHIP });
  assert.equal(offer(save).status, 'other-ship');
  assert.equal(offer(reload(save), 'karhek', { selectedShipId: OTHER_SHIP }).ready, true);
});

test('already paid original and clan alcoves use the native field registration hook without a second refit', () => {
  for (const id of ['cadet-sable', 'ash-scar']) {
    let save = install(id === 'cadet-sable' ? recruitPilot(id) : recruitClan(mandate(fresh()), id), id);
    save = { ...save, expeditionRoster: { ...save.expeditionRoster,
      members: save.expeditionRoster.members.filter(member => member.id !== id) } };
    save = reload(save);
    const before = clone(save), shown = offer(save, id);
    assert.equal(shown.status, 'registration-required');
    assert.equal(shown.canRegisterInstalled, true);
    assert.equal(shown.nextAction, null);
    allLegacyFalse(shown);
    assert.equal(offer(save, id, { active: false }).canRegisterInstalled, false);
    const roster = residence.registerInstalledExpeditionCrew(save, id, SHIP);
    assert.ok(roster);
    const registered = reload({ ...save, expeditionRoster: roster });
    assert.equal(offer(registered, id).ready, true);
    assert.deepEqual(registered.companionResidence, before.companionResidence);
    assert.equal(registered.profile.clanMarks, before.profile.clanMarks);
  }
});

test('unrecruited cadets and clan members are guided to their actual recruitment dossier instead of a field registration', () => {
  const save = fresh();
  const cadet = offer(save, 'cadet-sable');
  assert.equal(cadet.status, 'unrecruited');
  assert.equal(cadet.nextAction.kind, 'recruitment');
  assert.equal(cadet.nextAction.location.roomId, 'clan-archives');
  allLegacyFalse(cadet); assert.equal(cadet.canRegisterInstalled, false);
  const veteran = offer(save, 'ash-scar');
  assert.equal(veteran.status, 'unrecruited');
  assert.equal(veteran.nextAction.location.site, 'clan');
  assert.equal(veteran.nextAction.location.roomId, 'entrainement');
  allLegacyFalse(veteran); assert.equal(veteran.canRegisterInstalled, false);
  assert.equal(offer(save, 'breche'), null);
});

test('suspended managed agreements resume only at the existing quay, while cancelled legacy refits retain their old boarding rights', () => {
  let save = perform(install(), { type: 'suspend', id: 'karhek' });
  assert.equal(offer(save).status, 'suspended');
  assert.equal(offer(save).nextAction.kind, 'quarters');
  allLegacyFalse(offer(save));
  save = perform(save, { type: 'resume', id: 'karhek' });
  assert.equal(offer(save).ready, true);
  let legacySave = fresh();
  legacySave = { ...legacySave, expeditionRoster: triad.assignExpeditionMember(legacySave.expeditionRoster, OWNER, SHIP, 'karhek') };
  legacySave = perform(legacySave, { type: 'plan-refit', id: 'karhek', host: PERSONAL }, 'clan-archives');
  legacySave = perform(legacySave, { type: 'cancel-refit', id: 'karhek' });
  assert.equal(legacySave.companionResidence.members[0].installation, null);
  assert.equal(offer(legacySave).ready, true, 'the projection cannot add a paid quarter requirement absent from native boarding');
  allLegacyFalse(offer(legacySave));
  assert.equal(offer(legacySave).nextAction.kind, 'quarters');
});

test('a truly completed independent alliance is not presented as a missing assignment', () => {
  const id = 'cadet-sable';
  let save = install(install(recruitPilot(id)), id);
  save = perform(save, { type: 'begin-loyalty', id }, 'clan-archives');
  for (const chapter of loyalty.companionLoyaltyContractV1(id).chapters) {
    const missionId = chapter.missionId, encounterRun = save.missionProgress[missionId].attempts;
    const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] };
    const bound = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: OWNER, missionId, encounterRun, shipId: SHIP, insertion: plan });
    assert.equal(bound.accepted, true, bound.message);
    const before = { ...save, companionResidence: bound.state }, runId = `departure-v29-loyalty-${chapter.chapter}`;
    const insertionOutcome = { version: 1, runId, plan, extracted: ['karhek', id], leftBehind: [], injured: [],
      members: plan.memberIds.map(memberId => ({ id: memberId, status: 'extracted', health: triad.EXPEDITION_MEMBER_HEALTH[memberId], maxHealth: triad.EXPEDITION_MEMBER_HEALTH[memberId] })) };
    const result = missionResult(missionId, { score: 100, scans: 5, insertionOutcome });
    const progressed = saves.applyMissionResult(before, result);
    const roster = triad.settleExpeditionOutcome(before.expeditionRoster, OWNER, runId, plan, SHIP, insertionOutcome);
    assert.ok(roster);
    const settled = residence.settleCompanionResidenceMission(before, { ...progressed, expeditionRoster: roster }, result,
      { ownerSaveCreatedAt: OWNER, missionId, encounterRun, runId });
    assert.equal(settled.accepted, true, settled.message);
    save = { ...progressed, expeditionRoster: roster, companionResidence: settled.state };
    const awaiting = offer(save, id);
    assert.equal(awaiting.ready, true, 'a pending reply is not a departure veto');
    assert.match(awaiting.reason, /rapport de chasse personnelle/);
    assert.equal(awaiting.nextAction.kind, 'archives');
    assert.deepEqual(awaiting.nextAction.location, { site: 'personal', roomId: 'clan-archives', host: PERSONAL });
    const visiting = offer(dock(save, 'aboard', 'hangar'), id);
    assert.deepEqual(visiting.nextAction.location, { site: 'clan', roomId: 'archives', host: CLAN });
    const choice = chapter.choiceOptions.find(option => option.accepted && option.ending === 'independent')
      ?? chapter.choiceOptions.find(option => option.accepted);
    const reply = { type: 'loyalty-respond', id, choiceId: choice.id };
    assert.equal(reduce(save, reply, 'launch-airlock').result.accepted, false);
    save = perform(save, reply, 'clan-archives');
    assert.notEqual(offer(save, id).nextAction?.kind, 'archives');
  }
  assert.equal(save.companionResidence.loyalty.find(arc => arc.id === id).status, 'independent');
  save = reload(perform(save, { type: 'reserve', id }));
  const shown = offer(save, id);
  assert.equal(shown.status, 'independent');
  assert.match(shown.reason, /alliance indépendante/);
  assert.equal(shown.nextAction, null);
  allLegacyFalse(shown);
  assert.equal(shown.canRegisterInstalled, false);
});

test('historical departures, foreign registries and unavailable ownership never advertise a direct boarding operation', () => {
  let historic = chronology(fresh(), 3);
  historic = { ...historic, profile: { ...historic.profile, rankId: 'elite', acquiredRankIdV166: 'elite', honor: 7000 } };
  const id = 'pred-jungle-pre1987';
  historic = install(recruitPilot(id, historic), id);
  const beforeDeparture = offer(historic, id);
  assert.equal(beforeDeparture.ready, true);
  assert.match(beforeDeparture.reason, /prochaine arrivée sur la ligne principale, en 1987/);
  assert.doesNotMatch(offer(chronology(historic, 2), id).reason, /prochaine arrivée/);
  const departed = offer(chronology(historic, 4), id);
  assert.equal(departed.status, 'historical-unavailable');
  assert.equal(departed.nextAction, null); allLegacyFalse(departed);
  const valid = install();
  const corrupted = [
    save => { save.companionResidence.ownerCreatedAt = 'foreign'; },
    save => { save.companionResidence.version = 99; },
    save => { save.expeditionRoster.ownerCreatedAt = 'foreign'; },
    save => { save.expeditionRoster.version = 99; },
  ];
  for (const corrupt of corrupted) {
    const save = clone(valid); corrupt(save);
    const shown = offer(save);
    assert.equal(shown.status, 'invalid');
    assert.equal(shown.nextAction, null); allLegacyFalse(shown);
    assert.equal(shown.canRegisterInstalled, false);
  }
  const unowned = offer(valid, 'karhek', { selectedShipId: OTHER_SHIP });
  assert.equal(unowned.status, 'invalid'); allLegacyFalse(unowned);
});

