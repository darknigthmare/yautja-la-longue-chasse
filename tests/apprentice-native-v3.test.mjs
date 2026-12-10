import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { apprenticeNativeFixtureV3 } from './fixtures/apprentice-native-v3/campaign.mjs';

const qa = await nativeApprenticeQaV3(), load = file => qa.load(file);
const native = load('app/game/systems/apprenticeNativeV3.ts');
const gate = load('app/game/systems/apprenticeDepartureV3.ts');
const mentor = load('app/game/systems/apprenticeMentorshipV2.ts');
const dossier = load('app/game/systems/apprenticeFieldDossierV3.ts');
const roster = load('app/game/systems/apprenticeRosterV2.ts');
const triad = load('app/game/systems/planetInsertion.ts');
const residence = load('app/game/systems/companionResidence.ts');
const departure = load('app/game/systems/companionDepartureV29.ts');
const insertion = load('app/game/systems/huntInsertion.ts');
const worlds = load('app/game/systems/worldBlueprints.ts');
const saves = load('app/game/save.ts');
const mastery = load('app/game/systems/companionMasteryV22.ts');
const wardrobe = load('app/game/systems/companionWardrobeV21.ts');
const clone = value => JSON.parse(JSON.stringify(value));
const fixture = options => apprenticeNativeFixtureV3(load, options);
const cached = new Map();
function ready(id = 'apprentice-kaira') {
  if (!cached.has(id)) { const f = fixture({ id }); cached.set(id, f.ready()); }
  return clone(cached.get(id));
}
function offer(f, save) {
  return departure.companionDepartureOfferV29({ save, selectedShipId: f.shipId, ownedShipIds: [f.shipId], active: true }, f.id);
}
function reload(save) {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const write = saves.writeSaveWithStatus(save, storage); assert.equal(write.persisted, true, write.failure);
  const read = saves.loadSaveWithStatus(storage); assert.equal(read.loaded, true, read.failure);
  assert.deepEqual(read.save.apprenticeMentorshipV2, save.apprenticeMentorshipV2);
  assert.deepEqual(read.save.companionResidence, save.companionResidence);
  assert.deepEqual(read.save.expeditionRoster, save.expeditionRoster);
  return read.save;
}
function outcome(f, condition = 'ready', runId = `apprentice-native-${condition}`) {
  const world = worlds.worldBlueprintFor(f.profile.missionId);
  const state = insertion.createHuntInsertion(f.plan, runId, world);
  const pupil = state.companions.find(member => member.id === f.id);
  // These are boundary fixtures for the real extraction reducer, not a played
  // native level. Root's HuntCanvas recipe covers the complete simulation path.
  for (const member of state.companions) Object.assign(member,
    { x: world.extraction.x - member.width / 2, y: world.floorY - member.height, grounded: true });
  if (condition === 'recovering') assert.equal(insertion.hurtHuntCompanion(pupil, 25), true);
  if (condition === 'missing') { assert.equal(insertion.hurtHuntCompanion(pupil, pupil.maxHealth), true); pupil.status = 'left-behind'; }
  assert.equal(insertion.beginHuntCompanionBoarding(state, world), true);
  insertion.completeHuntCompanionBoarding(state);
  return insertion.huntInsertionOutcome(state);
}
function returned(f, save, condition = 'ready', runId) {
  const insertionOutcome = outcome(f, condition, runId);
  const settled = f.hunt(save, f.plan, { insertionOutcome });
  const expeditionRoster = triad.settleExpeditionOutcome(settled.save.expeditionRoster, f.owner,
    insertionOutcome.runId, f.plan, f.shipId, insertionOutcome);
  assert.ok(expeditionRoster, 'the native outcome settles the same roster');
  return { ...settled, insertionOutcome, save: { ...settled.save, expeditionRoster } };
}

test('eighteen original identities use their own native bodies, kits, health and attacks without altering the two older cadets', () => {
  assert.equal(native.NATIVE_APPRENTICE_IDS_V3.length, 18);
  const previousIds = [
    'karhek', 'saketh', 'cold-trace', 'ash-scar', 'lance-fendue', 'cadet-sable', 'cadet-cendre',
    'serpent-vanguard', 'cinder-warden', 'avp-scar-memory', 'avp-celtic-memory', 'avp-chopper-memory',
    'phg-exalted-guest', 'avp-dark-guest', 'pred-jungle-memory', 'pred2-city-memory',
    'avpr-wolf-memory', 'pred-crucified-memory', 'pred-berserker-memory', 'pred-falconer-memory',
    'pred-tracker-memory', 'pred-fugitive-memory', 'pred-upgrade-memory',
    'avp-scar-pre2004', 'avp-celtic-pre2004', 'avp-chopper-pre2004', 'pred-jungle-pre1987',
    'pred2-city-pre1997', 'avpr-wolf-pre2004', 'pred-crucified-pre2010', 'pred-berserker-pre2010',
    'pred-falconer-pre2010', 'pred-tracker-pre2010', 'pred-fugitive-pre2018', 'pred-upgrade-pre2018',
  ];
  assert.equal(previousIds.length, 35);
  assert.deepEqual(triad.EXPEDITION_MEMBERS.filter(p => !native.isNativeApprenticeV3(p.id)).map(p => p.id).sort(), previousIds.sort());
  assert.deepEqual(triad.EXPEDITION_MEMBERS.filter(p => native.isNativeApprenticeV3(p.id)).map(p => p.id),
    [...native.NATIVE_APPRENTICE_IDS_V3]);
  assert.equal(new Set(triad.EXPEDITION_MEMBERS.map(p => p.id)).size, 53, 'all old and new people remain unique');
  const legacy = load('app/game/systems/acolyteProfilesV1.ts');
  for (const id of ['cadet-sable', 'cadet-cendre']) {
    assert.deepEqual(triad.expeditionMemberAppearance(id), legacy.acolyteAppearanceV1(id));
    assert.deepEqual(triad.expeditionMemberLoadout(id), legacy.acolyteLoadoutV1(id));
  }
  assert.equal(triad.EXPEDITION_MEMBER_HEALTH['cadet-sable'], 78);
  assert.equal(triad.EXPEDITION_MEMBER_HEALTH['cadet-cendre'], 92);
  assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK['cadet-sable'], { cooldown: 2.15, damage: 5 });
  assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK['cadet-cendre'], { cooldown: 2.4, damage: 6 });
  for (const id of native.NATIVE_APPRENTICE_IDS_V3) {
    const f = fixture({ id }), p = native.nativeApprenticeV3(id);
    assert.ok(triad.isExpeditionCrewId(id));
    assert.deepEqual(triad.expeditionMemberAppearance(id), roster.apprenticeAppearanceV2(id));
    assert.deepEqual(triad.expeditionMemberLoadout(id), roster.apprenticePreviewLoadoutV2(id));
    assert.equal(triad.EXPEDITION_MEMBER_HEALTH[id], p.health);
    assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK[id], p.attack);
    assert.ok(mastery.isCompanionMasteryEligibleV22(id)); assert.ok(wardrobe.isOriginalYautjaWardrobeEligibleV21(id));
    const world = { ...worlds.worldBlueprintFor(f.profile.missionId), platforms: [], covers: [], hazards: [], climbables: [] };
    const state = insertion.createHuntInsertion(f.plan, 'native-actor-' + id, world), member = state.companions[1];
    assert.equal(member.id, id); assert.equal(member.health, p.health);
    Object.assign(member, { x: 500, y: world.floorY - member.height, attackCooldown: 0, order: 'guard', grounded: true });
    state.companions[0].x = 1800; state.companions[0].order = 'hold';
    const enemy = { id: 'real-threat', x: 590, y: world.floorY - 100, width: 40, height: 100,
      alive: true, active: true, boss: false, pendingAttackId: 'attack', pendingAttackTargetId: id };
    const strikes = insertion.stepHuntCompanions(state, { delta: 1 / 60, elapsed: 1, world, enemies: [enemy], covers: [],
      player: { x: 200, y: world.floorY - 112, width: 64, height: 112, facing: 1 }, extracting: false,
      enemyBrains: { 'real-threat': { mode: 'engage', lostContactSeconds: 0 } } });
    assert.deepEqual(strikes.find(strike => strike.memberId === id), { memberId: id, enemyId: enemy.id, damage: p.attack.damage });
    assert.equal(member.attackCooldown, p.attack.cooldown);
  }
  assert.notEqual(native.nativeApprenticeV3('apprentice-kaira').health, native.nativeApprenticeV3('apprentice-drauk').health);
});

test('the first field undertaking needs three played camp lessons, the active accord and current official rights', () => {
  const f = fixture();
  for (const count of [0, 1, 2]) {
    const save = count ? f.trained(undefined, count) : f.fresh();
    assert.match(gate.apprenticeDepartureGateV3(save, f.id), /trois enseignements/);
    const discovered = f.perform(save, { type: 'discover' });
    assert.equal(discovered.companionResidence?.contacts.some(c => c.id === f.id) ?? false, false);
  }
  const trained = f.trained(); assert.equal(gate.apprenticeDepartureGateV3(trained, f.id), null);
  assert.equal(trained.expeditionRoster?.members.some(m => m.id === f.id) ?? false, false, 'camp study creates no field actor');
  const released = f.teach(trained, { type: 'release', acknowledge: true });
  assert.match(gate.apprenticeDepartureGateV3(released, f.id), /Reprends l’accord/);
  const badBlood = clone(trained); badBlood.justice.declaration = 'bad-blood';
  assert.match(gate.apprenticeDepartureGateV3(badBlood, f.id), /suspendu/);
  const forged = clone(trained); forged.apprenticeMentorshipV2.records[0].lessons[0].tape = ['extract'];
  assert.match(gate.apprenticeDepartureGateV3(forged, f.id), /registre/);
  const foreign = clone(trained); foreign.apprenticeMentorshipV2.ownerCreatedAt = 'foreign';
  assert.match(gate.apprenticeDepartureGateV3(foreign, f.id), /registre/);
});

test('all eighteen can finish their own real recruitment, pay for an alcove and become a ready supervised expedition member', () => {
  for (const id of native.NATIVE_APPRENTICE_IDS_V3) {
    const f = fixture({ id }), save = ready(id);
    assert.equal(residence.companionHasRecruitment(save, id), true);
    assert.equal(residence.inspectCompanionResidence(save.companionResidence, f.owner).status, 'valid');
    assert.equal(residence.evaluateCompanionResidenceCampaign(save.companionResidence, save).allowed, true);
    assert.equal(residence.expeditionCrewMatchesCabins(save), true);
    assert.equal(residence.expeditionBoardingIssue(save, id, f.shipId), null);
    assert.equal(offer(f, save).ready, true);
    assert.equal(triad.expeditionTrioReady(save.expeditionRoster, f.owner, f.shipId, f.plan), true);
    assert.equal(dossier.apprenticeFieldDossierV3(save, id).receipts.length, 0, 'recognition hunt did not include this pupil');
    const html = qa.render('app/game/ApprenticeMentorshipPanelV2.tsx', { save, onAction: () => false, onOpenCompanions() {}, onPrepareHunt() {} });
    assert.match(html, new RegExp(`data-apprentice-native-dossier="${id}"`));
    assert.match(html, /Choisis .* dans l’un des deux emplacements/);
    assert.equal(dossier.apprenticeFieldDossierV3(save, id).rank, 'Unblooded',
      'recruitment and an ordinary departure do not confer the personal trial rank');
    assert.match(html, /Rang personnel :<\/strong> Unblooded/);
    assert.match(html, /Sa propre épreuve reste à accomplir/);
    const presence = residence.companionResidencePresence(save, f.host).find(member => member.id === id);
    assert.ok(presence?.avatarVisible, `${id}: a recruited and installed person is visibly aboard`);
    const quarter = qa.render('app/game/CompanionQuartersScene.tsx',
      { save, site: 'personal', shipId: f.shipId, roomId: presence.avatarRoomId });
    assert.equal((quarter.match(new RegExp(`data-companion-avatar="${id}"`, 'g')) ?? []).length, 1);
    const look = roster.apprenticeAppearanceV2(id), kit = roster.apprenticePreviewLoadoutV2(id);
    assert.match(quarter, new RegExp(`data-body-morph="${look.bodyMorphId}"`));
    assert.match(quarter, new RegExp(`data-mask="${look.biomaskId}"`));
    assert.match(quarter, new RegExp(`data-armor="${kit.armorId}"`));
  }
});

test('actual alive extraction creates one pupil-specific field receipt; mentor-only victory and replay do not', () => {
  const f = fixture(), save = ready();
  assert.equal(dossier.apprenticeFieldDossierV3(f.hunt(save).save, f.id).mastery.hunts, 0);
  const settled = returned(f, save, 'ready', 'native-good-return');
  const view = dossier.apprenticeFieldDossierV3(settled.save, f.id);
  assert.equal(view.mastery.hunts, 1); assert.ok(view.mastery.xp > 0);
  assert.equal(view.receipts[0].runId, 'native-good-return');
  assert.equal(view.receipts[0].encounterRun, settled.binding.encounterRun);
  assert.equal(settled.save.profile.rankId, save.profile.rankId);
  assert.deepEqual(settled.save.apprenticeMentorshipV2, save.apprenticeMentorshipV2);
  assert.equal(triad.settleExpeditionOutcome(settled.save.expeditionRoster, f.owner, settled.insertionOutcome.runId, f.plan, f.shipId, settled.insertionOutcome), null);
  const replay = residence.settleCompanionResidenceMission(settled.save, settled.save, settled.result,
    { ownerSaveCreatedAt: f.owner, missionId: f.profile.missionId, encounterRun: settled.binding.encounterRun, runId: settled.insertionOutcome.runId });
  assert.equal(replay.changed, false); assert.deepEqual(replay.state?.masteryV22, settled.save.companionResidence.masteryV22);
  const reloaded = reload(settled.save); assert.equal(dossier.apprenticeFieldDossierV3(reloaded, f.id).mastery.hunts, 1);
});

test('injury and disappearance persist across save/load; missing return grants no field XP and needs repatriation then care', () => {
  const f = fixture();
  for (const condition of ['recovering', 'missing']) {
    let save = reload(returned(f, ready(), condition, 'native-' + condition).save);
    const view = dossier.apprenticeFieldDossierV3(save, f.id);
    assert.equal(view.availability, condition); assert.equal(offer(f, save).ready, false);
    assert.equal(view.mastery.hunts, condition === 'missing' ? 0 : 1);
    if (condition === 'missing') {
      const before = save.profile.clanMarks;
      save = f.perform(save, { type: 'care-expedition', id: f.id, expectedAvailability: 'missing' }, 'launch-airlock');
      assert.equal(save.profile.clanMarks, before - triad.EXPEDITION_CARE_COST.missing);
      assert.equal(dossier.apprenticeFieldDossierV3(save, f.id).availability, 'recovering');
      assert.equal(offer(f, save).ready, false);
    }
    save = f.perform(save, { type: 'care-expedition', id: f.id, expectedAvailability: 'recovering' }, 'medical-bay');
    assert.equal(offer(f, reload(save)).ready, true);
  }
});

test('suspending the teaching accord blocks a new native departure without removing the contract, berth, records or care', () => {
  const f = fixture(), initial = ready();
  const released = f.teach(initial, { type: 'release', acknowledge: true });
  assert.equal(offer(f, released).ready, false);
  assert.match(residence.expeditionBoardingIssue(released, f.id, f.shipId), /Reprends l’accord/);
  assert.deepEqual(released.companionResidence, initial.companionResidence);
  const resumed = f.teach(released, { type: 'enroll', id: f.id, style: f.profile.preferredStyle });
  assert.equal(offer(f, resumed).ready, true);
  const injured = returned(f, initial, 'recovering', 'native-medical-gate').save;
  injured.justice.declaration = 'bad-blood';
  const careOffer = offer(f, injured);
  assert.equal(careOffer.status, 'recovering'); assert.equal(careOffer.nextAction.kind, 'care');
  const next = f.perform(injured, { type: 'care-expedition', id: f.id, expectedAvailability: 'recovering' }, 'medical-bay');
  assert.equal(dossier.apprenticeFieldDossierV3(next, f.id).availability, 'ready');
  assert.equal(offer(f, next).ready, false, 'healing does not reinstate official mentorship');
});

test('a live deployment keeps the personal accord until its exact return and a rejected write does not clear it', () => {
  const f = fixture(), save = ready(), binding = { ownerCreatedAt: f.owner, missionId: f.profile.missionId,
    encounterRun: save.missionProgress[f.profile.missionId].attempts, shipId: f.shipId, insertion: f.plan };
  const bound = residence.bindCompanionResidenceMission(save, binding); assert.equal(bound.accepted, true, bound.message);
  const live = { ...save, companionResidence: bound.state };
  const blocked = mentor.actApprenticeMentorshipV2(live, { type: 'release', acknowledge: true,
    expectedRevision: live.apprenticeMentorshipV2.revision });
  assert.equal(blocked.ok, false); assert.match(blocked.message, /retour/);
  const failing = { getItem: () => null, setItem() { throw new Error('quota'); }, removeItem() {} };
  const before = JSON.stringify(live), written = saves.writeSaveWithStatus(live, failing);
  assert.equal(written.persisted, false); assert.equal(JSON.stringify(live), before);
  assert.equal(live.companionResidence.members.find(m => m.id === f.id).deployment.encounterRun, binding.encounterRun);
});

test('a real active native predation departure prevents a concurrent mentorship agreement', () => {
  const f = fixture(), save = f.fresh(), predation = load('app/game/systems/badBloodNativeV3.ts');
  const started = predation.actBadBloodNativeV3(save, { type: 'start', targetId: 'NBP-01', expectedRevision: 0 });
  assert.equal(started.ok, true, started.message);
  assert.equal(predation.inspectBadBloodNativeV3(started.save.badBloodNativeV3, f.owner).status, 'valid');
  const attempted = mentor.actApprenticeMentorshipV2(started.save,
    { type: 'enroll', id: f.id, style: f.profile.preferredStyle, expectedRevision: 0 });
  assert.equal(attempted.ok, false); assert.match(attempted.message, /sortie ou l’opération engagée/);
  assert.equal(started.save.apprenticeMentorshipV2, undefined);
});
