import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const residence = qa.load('app/game/systems/companionResidence.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const saves = qa.load('app/game/save.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const { MISSIONS, MISSION_BY_ID } = qa.load('app/game/data.ts');
const OWNER = '2026-11-08T09:00:00.000Z';
const SHIP = 'classic-predator-spaceship', OTHER_SHIP = 'wolf-ship';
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

test('an installed personal patient receives native paid care and persists only medical state, balance and revision', () => {
  const save = returned(install()), before = clone(save);
  const offer = residence.companionCareOfferV28(context(save), 'karhek');
  assert.equal(offer.allowed, true); assert.equal(offer.cost, triad.EXPEDITION_CARE_COST.recovering);
  assert.deepEqual(offer.location, { site: 'personal', roomId: 'medical-bay', host: PERSONAL });
  assert.equal(residence.expeditionBoardingIssue(save, 'karhek', SHIP), 'Des soins du clan sont nécessaires.');
  const healed = reload(perform(save, care(), 'medical-bay'));
  assert.equal(availability(healed), 'ready');
  assert.equal(healed.profile.clanMarks, save.profile.clanMarks - 20);
  assert.equal(healed.companionResidence.revision, save.companionResidence.revision + 1);
  assert.deepEqual({ ...healed.companionResidence, revision: save.companionResidence.revision }, save.companionResidence);
  assert.deepEqual(healed.expeditionRoster.settledRunIds, save.expeditionRoster.settledRunIds);
  assert.deepEqual(healed.expeditionRoster.members.find(member => member.id === 'saketh'), save.expeditionRoster.members.find(member => member.id === 'saketh'));
  assert.deepEqual(save, before);
  assert.equal(residence.expeditionBoardingIssue(healed, 'karhek', SHIP), null);
  assert.equal(residence.companionCareOfferV28(context(healed), 'karhek'), null);
});

test('missing personal hunters require a docked repatriation and a separate medical visit and payment', () => {
  const save = returned(install(), 'karhek', 'missing');
  assert.equal(reduce(save, care('karhek', 'missing'), 'medical-bay').result.accepted, false);
  const repatriated = reload(perform(save, care('karhek', 'missing'), 'launch-airlock'));
  assert.equal(availability(repatriated), 'recovering');
  assert.equal(repatriated.profile.clanMarks, save.profile.clanMarks - 60);
  assert.equal(reduce(repatriated, care(), 'launch-airlock').result.accepted, false);
  assert.equal(residence.expeditionBoardingIssue(repatriated, 'karhek', SHIP), 'Des soins du clan sont nécessaires.');
  const healed = reload(perform(repatriated, care(), 'medical-bay'));
  assert.equal(availability(healed), 'ready');
  assert.equal(healed.profile.clanMarks, save.profile.clanMarks - 80);
  assert.deepEqual(healed.companionResidence.members, save.companionResidence.members);
});

test('clan hangar can recover the docked personal hull, while its patient remains on that hull for care', () => {
  const save = returned(install(), 'karhek', 'missing');
  const repatriated = perform(save, care('karhek', 'missing'), 'hangar', 'clan');
  assert.equal(availability(repatriated), 'recovering');
  const offer = residence.companionCareOfferV28(context(repatriated, 'soins', 'clan'), 'karhek');
  assert.equal(offer.allowed, false);
  assert.deepEqual(offer.location, { site: 'personal', roomId: 'medical-bay', host: PERSONAL });
  assert.deepEqual(residence.companionTemporaryPatientsV28(repatriated, CLAN), []);
  assert.equal(reduce(repatriated, care(), 'soins', 'clan').result.accepted, false);
});

test('an installed clan patient is treated only at the actual boarded medical post', () => {
  const injured = returned(install(mandate(fresh())));
  const save = install(injured, 'karhek', CLAN);
  assert.equal(reduce(save, care(), 'medical-bay').result.accepted, false);
  assert.equal(reduce(save, care(), 'hangar', 'clan').result.accepted, false);
  const offer = residence.companionCareOfferV28(context(save, 'soins', 'clan'), 'karhek');
  assert.equal(offer.allowed, true);
  const healed = reload(perform(save, care(), 'soins', 'clan'));
  assert.equal(availability(healed), 'ready');
  assert.equal(healed.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, null);
  assert.deepEqual(healed.companionResidence.members, save.companionResidence.members);
});

test('reserve and legacy triads use two clan services without acquiring a residence or assignment', () => {
  for (const kind of ['reserve', 'legacy', 'legacy-v1']) {
    let save = returned(fresh(), 'karhek', 'missing');
    if (kind === 'reserve') save = { ...save, expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, 'karhek') };
    if (kind === 'legacy-v1') save = { ...save, expeditionRoster: { ...save.expeditionRoster, version: 1 } };
    const assignment = save.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId;
    assert.equal(residence.companionCareOfferV28(context(save, 'launch-airlock'), 'karhek').allowed, false);
    const repatriated = reload(perform(save, care('karhek', 'missing'), 'hangar', 'clan'));
    assert.equal(availability(repatriated), 'recovering');
    assert.equal(repatriated.profile.clanMarks, save.profile.clanMarks - 60);
    assert.deepEqual(repatriated.companionResidence.members, []);
    assert.equal(repatriated.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, assignment);
    assert.deepEqual(residence.companionResidencePresence(repatriated, CLAN), []);
    const patients = residence.companionTemporaryPatientsV28(repatriated, CLAN);
    assert.deepEqual(patients.map(patient => patient.id), ['karhek']);
    assert.equal(Object.hasOwn(patients[0], 'installation'), false);
    assert.deepEqual(residence.companionTemporaryPatientsV28(repatriated, PERSONAL), []);
    const healed = reload(perform(repatriated, care(), 'soins', 'clan'));
    assert.equal(availability(healed), 'ready');
    assert.equal(healed.profile.clanMarks, save.profile.clanMarks - 80);
    assert.equal(healed.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, assignment);
    assert.deepEqual(healed.companionResidence.members, []);
    assert.deepEqual(residence.companionTemporaryPatientsV28(healed, CLAN), []);
    if (kind === 'reserve') assert.equal(residence.expeditionBoardingIssue(healed, 'karhek', SHIP), 'Affectation à cette coque requise.');
  }
});

test('a genuinely recruited acolyte can recover in reserve without losing its wardrobe or inventing field progression', () => {
  const id = 'cadet-sable';
  let save = install(recruitPilot(id), id);
  const style = qa.load('app/game/systems/companionWardrobeV21.ts').companionWardrobeBaseV21(triad.expeditionMemberAppearance(id));
  style.laserColorId = style.laserColorId === 'amber' ? 'red' : 'amber';
  save = perform(save, { type: 'equip-wardrobe', id, style }, 'appearance-forge');
  save = returned(save, id, 'missing');
  save = perform(save, { type: 'reserve', id });
  const members = clone(save.companionResidence.members), wardrobes = clone(save.companionResidence.wardrobesV21);
  const repatriated = perform(save, care(id, 'missing'), 'hangar', 'clan');
  assert.equal(residence.companionTemporaryPatientsV28(repatriated, CLAN).some(patient => patient.id === id), true);
  const healed = reload(perform(repatriated, care(id), 'soins', 'clan'));
  assert.equal(availability(healed, id), 'ready');
  assert.deepEqual(healed.companionResidence.members, members);
  assert.deepEqual(healed.companionResidence.wardrobesV21, wardrobes);
  assert.equal(healed.companionResidence.masteryV22, undefined);
  assert.equal(healed.expeditionRoster.members.find(member => member.id === id).assignedShipId, null);
});

test('temporary medical presence persists when payment or the current interaction is unavailable', () => {
  const save = returned(fresh()), before = JSON.stringify(save);
  const emptyPurse = { ...save, profile: { ...save.profile, clanMarks: 0 } };
  const patient = residence.companionTemporaryPatientsV28(emptyPurse, CLAN);
  assert.deepEqual(patient.map(entry => entry.id), ['karhek']);
  assert.equal(residence.companionCareOfferV28(context(emptyPurse, 'soins', 'clan'), 'karhek').allowed, false);
  const inactive = residence.companionCareOfferV28(context(save, 'hangar', 'clan', { active: false }), 'karhek');
  assert.equal(inactive.allowed, false);
  assert.deepEqual(inactive.location, { site: 'clan', roomId: 'soins', host: CLAN });
  assert.deepEqual(residence.companionTemporaryPatientsV28(save, CLAN), patient);
  assert.equal(JSON.stringify(save), before);
  const reserved = { ...save, expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, 'karhek') };
  const planned = perform(reserved, { type: 'plan-refit', id: 'karhek', host: PERSONAL }, 'clan-archives');
  assert.deepEqual(residence.companionTemporaryPatientsV28(planned, CLAN).map(entry => entry.id), ['karhek']);
  assert.equal(reduce(planned, care(), 'soins', 'clan').result.accepted, false);
  const combat = { ...reserved, clanShipOperations: { ...ops.createClanShipOperations(OWNER), spaceEncounter: { status: 'active' } } };
  assert.deepEqual(residence.companionTemporaryPatientsV28(combat, CLAN).map(entry => entry.id), ['karhek']);
  assert.equal(reduce(combat, care(), 'soins', 'clan').result.accepted, false);
});

test('a legacy clan patient leaves its old service post during recovery and resumes it after actual paid care', () => {
  const id = 'ash-scar';
  let save = recruitClan(mandate(fresh()), id);
  save = perform(save, { type: 'plan-refit', id, host: PERSONAL }, 'clan-archives');
  save = perform(save, { type: 'cancel-refit', id });
  let roster = triad.recruitExpeditionMember(save.expeditionRoster, OWNER, id, save.clanShipOperations, save.companionResidence);
  save = returned({ ...save, expeditionRoster: roster }, id);
  save = { ...save, expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, id) };
  save = reload(save);
  assert.equal(save.companionResidence.members.find(member => member.id === id).legacyClanPost, true);
  assert.equal(residence.companionTemporaryPatientsV28(save, CLAN).some(patient => patient.id === id), true);
  assert.equal(residence.companionUsesLegacyClanPost(save, id), false, 'the same patient cannot also occupy its old training post');
  assert.equal(residence.availableClanResidenceCrew(save).includes(id), false);
  assert.equal(residence.clanResidenceCrewPostRooms(save)[id], undefined);
  const healed = reload(perform(save, care(id), 'soins', 'clan'));
  assert.equal(residence.companionTemporaryPatientsV28(healed, CLAN).some(patient => patient.id === id), false);
  assert.equal(residence.companionUsesLegacyClanPost(healed, id), true);
  assert.equal(residence.availableClanResidenceCrew(healed).includes(id), true);
  assert.equal(residence.clanResidenceCrewPostRooms(healed)[id], 'entrainement');
  assert.deepEqual(healed.companionResidence.members, save.companionResidence.members);
  assert.equal(healed.expeditionRoster.members.find(member => member.id === id).assignedShipId, null);
});

test('actual station observation, ownership, active context and selected hull are required', () => {
  const save = returned(install());
  for (const overrides of [
    { active: false }, { ownedShipIds: [] }, { selectedShipId: OTHER_SHIP }, { observation: null },
    { observation: { site: 'clan', roomId: 'soins', x: 0, y: 0 } },
    { observation: { site: 'personal', roomId: 'medical-bay', x: -99999, y: -99999 } },
    { observation: { site: 'personal', roomId: 'medical-bay', x: NaN, y: 0 } },
  ]) assert.equal(reduce(save, care(), 'medical-bay', 'personal', overrides).result.accepted, false);
  assert.equal(reduce(save, care(), 'clan-archives').result.accepted, false);
  const missing = returned(install(), 'karhek', 'missing');
  const undocked = { ...missing, clanShipDocking: docking.createClanShipDockingState(OWNER, SHIP) };
  assert.equal(reduce(undocked, care('karhek', 'missing'), 'launch-airlock').result.accepted, false);
  const wrongHull = dock(missing, 'docked', 'hangar', OTHER_SHIP);
  assert.equal(reduce(wrongHull, care('karhek', 'missing'), 'launch-airlock').result.accepted, false);
  const clanReady = context(returned(fresh()), 'soins', 'clan');
  assert.equal(reduce(clanReady.save, care(), 'soins', 'clan', { save: dock(clanReady.save) }).result.accepted, false);
  assert.equal(reduce(clanReady.save, care(), 'soins', 'clan', { save: dock(clanReady.save, 'aboard', 'soins', OTHER_SHIP) }).result.accepted, false);
});

test('refits, suspended agreements and unfinished mission contexts cannot be healed remotely', () => {
  const save = returned(install());
  const suspended = perform(save, { type: 'suspend', id: 'karhek' });
  assert.equal(reduce(suspended, care()).result.accepted, false);
  const planned = perform(save, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: OTHER_SHIP } }, 'clan-archives');
  assert.equal(reduce(planned, care()).result.accepted, false);
  const funded = perform(dock(planned, 'docked', 'hangar', OTHER_SHIP), { type: 'fund-refit', id: 'karhek' },
    'launch-airlock', 'personal', { selectedShipId: OTHER_SHIP });
  assert.equal(reduce(funded, care()).result.accepted, false);
  const activeField = { ...save, planetArrival: { personalShipId: SHIP, insertion: { team: 'triad', memberIds: ['karhek', 'saketh'] } } };
  assert.equal(reduce(activeField, care()).result.accepted, false);
  const activeClan = { ...save, clanShipOperations: { ...ops.createClanShipOperations(OWNER), spaceEncounter: { status: 'active' } } };
  assert.equal(reduce(activeClan, care()).result.accepted, false);
  const staleLease = clone(save);
  staleLease.companionResidence.members[0].deployment = { missionId: 'jungle-vey', encounterRun: staleLease.missionProgress['jungle-vey'].attempts, shipId: SHIP };
  assert.equal(reduce(staleLease, care()).result.accepted, false);
});

test('non-field identities, absent contracts and malformed ledgers fail closed without patients or payment', () => {
  const save = returned(install());
  for (const id of ['breche', 'silex', 'rhazor', 'opale', 'eclisse', 'cadet-sable', 'unknown']) {
    assert.equal(residence.companionCareOfferV28(context(save), id), null);
    assert.equal(reduce(save, care(id)).result.accepted, false);
  }
  const invalidCases = [
    value => { value.expeditionRoster.ownerCreatedAt = 'foreign'; },
    value => { value.expeditionRoster.version = 99; },
    value => { value.companionResidence.version = 99; },
    value => { value.companionResidence.members[0].installation = null; },
    value => { value.companionResidence.ownerCreatedAt = 'foreign'; },
  ];
  for (const corrupt of invalidCases) {
    const broken = clone(save); corrupt(broken);
    assert.equal(reduce(broken, care()).result.accepted, false);
    assert.deepEqual(residence.companionTemporaryPatientsV28(broken, CLAN), []);
  }
  const forged = returned(fresh());
  forged.expeditionRoster.members.push({ id: 'cadet-sable', assignedShipId: null, availability: 'recovering' });
  assert.equal(residence.companionCareOfferV28(context(forged, 'soins', 'clan'), 'cadet-sable'), null);
  assert.equal(residence.companionTemporaryPatientsV28(forged, CLAN).some(patient => patient.id === 'cadet-sable'), false);
});

test('an alive historical guest can recover, while a passed film departure cannot become a medical resurrection', () => {
  let save = chronology(fresh(), 3);
  save = { ...save, profile: { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', honor: 7000 } };
  const id = 'pred-jungle-pre1987';
  save = returned(install(recruitPilot(id, save), id), id);
  assert.equal(residence.companionCareOfferV28(context(save), id).allowed, true);
  const departed = chronology(save, 4);
  assert.equal(residence.companionCareOfferV28(context(departed), id).allowed, false);
  assert.equal(reduce(departed, care(id)).result.accepted, false);
  assert.deepEqual(residence.companionTemporaryPatientsV28(departed, CLAN), []);
});

test('stale, duplicate, foreign and forged actions cannot repeat either charge', () => {
  const save = returned(install(), 'karhek', 'missing');
  const original = command(save, care('karhek', 'missing'));
  const repatriated = perform(save, care('karhek', 'missing'), 'launch-airlock');
  assert.equal(reduce(repatriated, care('karhek', 'missing'), 'launch-airlock', 'personal', {}, original).result.accepted, false);
  assert.equal(reduce(repatriated, care('karhek', 'missing'), 'launch-airlock').result.accepted, false);
  for (const overrides of [{ ownerCreatedAt: 'foreign' }, { expectedRevision: -1 }, { expectedRevision: 9999 },
    { cost: 0 }, { expectedAvailability: 'ready' }, { expectedAvailability: 'missing' }])
    assert.equal(reduce(repatriated, care(), 'medical-bay', 'personal', {}, overrides).result.accepted, false);
  const healed = perform(repatriated, care(), 'medical-bay');
  assert.equal(reduce(healed, care()).result.accepted, false);
  // Another existing native service may have advanced the roster without
  // touching the residence revision; the expected medical stage still guards it.
  const concurrent = triad.careForExpeditionMember(save.expeditionRoster, OWNER, 'karhek', save.profile.clanMarks, 'missing');
  const concurrentlyAdvanced = { ...save, expeditionRoster: concurrent.roster, profile: { ...save.profile, clanMarks: concurrent.clanMarks } };
  assert.equal(reduce(concurrentlyAdvanced, care('karhek', 'missing'), 'launch-airlock').result.accepted, false);
});

test('insufficient funds refuse the complete transaction, and exact native costs are accepted', () => {
  for (const stage of ['recovering', 'missing']) {
    const save = returned(install(), 'karhek', stage), cost = triad.EXPEDITION_CARE_COST[stage];
    const room = stage === 'recovering' ? 'medical-bay' : 'launch-airlock';
    const poor = { ...save, profile: { ...save.profile, clanMarks: cost - 1 } };
    assert.equal(reduce(poor, care('karhek', stage), room).result.accepted, false);
    const exact = { ...save, profile: { ...save.profile, clanMarks: cost } };
    const next = perform(exact, care('karhek', stage), room);
    assert.equal(next.profile.clanMarks, 0);
  }
});

test('a failed normal save write retains the old medical state, balance and revision together', () => {
  const confirmed = returned(install()), storage = memoryStorage();
  assert.equal(saves.writeSaveWithStatus(confirmed, storage).persisted, true);
  const bytes = [...storage.values], candidate = perform(confirmed, care(), 'medical-bay');
  storage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  const failed = saves.writeSaveWithStatus(candidate, storage);
  assert.equal(failed.persisted, false); assert.deepEqual([...storage.values], bytes);
  const reloaded = saves.loadSaveWithStatus(storage);
  assert.equal(reloaded.loaded, true);
  assert.equal(availability(reloaded.save), 'recovering');
  assert.equal(reloaded.save.profile.clanMarks, confirmed.profile.clanMarks);
  assert.equal(reloaded.save.companionResidence.revision, confirmed.companionResidence.revision);
  assert.equal(availability(candidate), 'ready', 'only the unacknowledged candidate contains the care');
});
