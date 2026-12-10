import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1, RESERVE_INTAKE_RULES_V1 } from './helpers/reserve-intake-campaign-v1.mjs';
import { reserveRescueCampaignV1 } from './helpers/reserve-rescue-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const saves = source.load('app/game/save.ts');
const reserve = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const hybrid = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const presentation = source.load('app/game/systems/reserveHuntPresentationV1.ts');
const deployment = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
const { expeditionMember, expeditionMemberAppearance } = source.load('app/game/systems/planetInsertion.ts');
const { emptyCustomizationV146 } = source.load('app/game/systems/hunterCustomizationV146.ts');
const { companionWardrobeAppearanceV21 } = source.load('app/game/systems/companionWardrobeV21.ts');
const RULES = { ...RESERVE_INTAKE_RULES_V1, deploymentRules: 'airdrop-v1', presentationRules: 'loadout-v1' };
const OWNER = '2026-12-10T09:00:00.000Z';
const never = () => assert.fail('Read-only rendering may not dispatch a transaction.');
const wardrobe = { dreadStyleId: 'veteran', dreadTintId: 'ashen', armorTintId: 'obsidian', laserColorId: 'violet' };

/** These direct factories are appearance fixtures, not a claim that the ally's
 * acquisition or a cosmetic reward was played. Writer tests below use the
 * existing, declared endgame-capture campaign prerequisites. */
function fixture(equipment = 'standard', enabled = true) {
  const save = saves.defaultSave(OWNER), state = reserve.createReserveHuntV1(OWNER);
  save.profile.hunterName = 'Chasseur du départ';
  save.appearance = { ...save.appearance, dreadTintId: 'umber' };
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  save.customizationV146 = emptyCustomizationV146();
  save.customizationV146.heavyWear = { biomask: 2 };
  save.companionResidence = { ...save.companionResidence, wardrobesV21: [{ id: 'cadet-sable', style: wardrobe }] };
  const draft = { ...state.draft, equipment, headStartSeconds: 0, preyIds: ['stasis:1:sere-voss'], allyIds: ['cadet-sable'] };
  let field = sim.createReserveHuntFieldV1({ runId: `reserve:${OWNER}:1`, shipId: 'game-preserve-ship', draft, loadout: save.loadout,
    paidCost: 124, launchRevision: 1, prey: [{ id: draft.preyIds[0], definitionId: 'sere-voss', source: 'stasis' }],
    supports: [{ id: 'cadet-sable', kind: 'acolyte', name: expeditionMember('cadet-sable').name, maxHealth: 100 }] });
  field = hybrid.upgradeReserveHuntFieldV2(field);
  for (const [file, name, extra] of [['reserveHuntTacticsV1', 'enableReserveHuntTacticsV1'],
    ['reserveHuntHabitatV1', 'enableReserveHuntHabitatV1', 3], ['reserveHuntCanopyV1', 'enableReserveHuntCanopyV1'],
    ['reserveHuntRescueV1', 'enableReserveHuntRescueV1']]) field = source.load(`app/game/systems/${file}.ts`)[name](field, extra);
  if (enabled) field = presentation.enableReserveHuntPresentationV1(field, save);
  field = deployment.enableReserveHuntDeploymentV1(field);
  save.reserveHuntV1 = { ...state, draft, active: field };
  return { save, field };
}
function scene(item) {
  return source.render('app/game/ReserveHuntDeploymentSceneV1.tsx', { ...item, readout: deployment.reserveHuntDeploymentReadoutV1(item.field),
    viewport: { width: 1200, height: 560 }, paused: true, reducedMotion: true,
    handoff: { x: 0, y: 0, scale: 1, sceneId: item.field.hybrid.sceneId }, onSkip: never });
}

test('departure appearance uses the campaign outfit and actual ally wardrobe, with independent normalized values', () => {
  const item = fixture(), old = fixture('standard', false);
  const saved = item.field.presentationV1;
  assert(sim.reserveHuntFieldValidV1(item.field));
  assert.deepEqual(saved.player.appearance, saves.normalizeHunterAppearanceV146(item.save.appearance));
  assert.deepEqual(saved.player.heavyWear, { biomask: 2 });
  assert.deepEqual(saved.acolytes[0].appearance, saves.normalizeHunterAppearanceV146(companionWardrobeAppearanceV21(expeditionMemberAppearance('cadet-sable'), wardrobe)));
  assert.equal(saved.acolytes[0].appearance.dreadTintId, 'ashen');
  assert.equal(old.field.presentationV1, undefined);
  assert.deepEqual(presentation.reserveHuntPlayerPresentationV1(old.field, old.save).appearance, old.save.appearance);
  const outfit = { ...old.save.appearance, dreadTintId: 'obsidian', armorTintId: 'gunmetal' };
  old.save.customizationV146.outfits[0] = { name: 'Tenue des dunes', savedAt: OWNER, appearance: outfit };
  old.save.customizationV146.modeOutfits.campaign = 0;
  const frozen = presentation.enableReserveHuntPresentationV1(old.field, old.save);
  assert.equal(frozen.presentationV1.player.outfitName, 'Tenue des dunes');
  assert.equal(frozen.presentationV1.player.appearance.dreadTintId, 'obsidian');
  old.save.customizationV146.outfits[0].appearance.dreadTintId = 'ashen';
  assert.equal(frozen.presentationV1.player.appearance.dreadTintId, 'obsidian');
});

test('changing current campaign name, appearance, wardrobe and inventory cannot change either committed renderer', () => {
  const item = fixture(), manifest = JSON.stringify(item.field.presentationV1), first = scene(item);
  const fieldBefore = source.render('app/game/ReserveHuntFieldV2.tsx', { save: item.save, onCommand: never, onExit: never });
  item.save.profile.hunterName = 'Nom modifié à bord';
  item.save.appearance.bodyMorphId = 'elder'; item.save.appearance.dreadTintId = 'obsidian';
  item.save.loadout.weaponIds[1] = 'combistick'; item.save.loadout.gearIds[0] = 'snare';
  item.save.customizationV146.heavyWear.biomask = 3;
  item.save.companionResidence.wardrobesV21[0].style = { ...wardrobe, dreadTintId: 'umber', armorTintId: 'bronze' };
  assert.equal(scene(item), first);
  assert.equal(source.render('app/game/ReserveHuntFieldV2.tsx', { save: item.save, onCommand: never, onExit: never }), fieldBefore);
  assert.equal(JSON.stringify(item.field.presentationV1), manifest);
  const ready = hybrid.skipReserveHuntDeploymentV1(item.field);
  assert.deepEqual(ready.presentationV1, item.field.presentationV1);
  assert.equal(presentation.reserveHuntPlayerPresentationV1(ready, item.save).name, 'Chasseur du départ');
});

test('standard, blades and unarmed show only the effective equipment without consuming or awarding items', () => {
  for (const mode of ['standard', 'blades', 'unarmed']) {
    const item = fixture(mode), before = JSON.stringify(item.save);
    const kit = presentation.reserveHuntEquipmentReadoutV1(item.field, item.field.presentationV1.player.appearance);
    const html = scene(item), player = html.split('data-deployment-actor="player"')[1].split('data-reserve-equipment-manifest')[0];
    assert.deepEqual(kit.weaponIds, mode === 'standard' ? item.field.loadout.weaponIds : mode === 'blades' ? ['wristblades'] : []);
    assert.deepEqual(kit.gearIds, mode === 'standard' ? item.field.loadout.gearIds : []);
    assert.equal(kit.maskWorn, mode === 'standard');
    assert.match(html, new RegExp(`data-reserve-equipment-manifest="${mode}"`));
    if (mode !== 'standard') {
      assert.match(player, /data-armor-equipped="none"/); assert.match(player, /data-mask="off"/);
      assert.match(player, /data-gauntlet-equipped="none"/);
      assert.equal(kit.gear.length, 0);
    }
    assert.equal(JSON.stringify(item.save), before);
  }
});

test('malformed, future, foreign or extra presentation payloads are rejected without repairing a frozen identity', () => {
  const { field } = fixture();
  const mutate = [p => p.version++, p => p.rules = 'future', p => p.runId = 'another-run', p => p.player.name = '',
    p => p.player.appearance.bodyMorphId = 'unknown', p => p.player.appearance.future = 1,
    p => p.player.appearance.piecesV146 = { biomask: { primary: '#ffffff', bad: 10 } },
    p => p.player.heavyWear.biomask = 10, p => p.player.gauntletVariantId = 'unknown',
    p => p.acolytes[0].id = 'karhek', p => p.acolytes[0].loadout.gearIds = ['bogus', 'netgun'],
    p => p.acolytes.push(structuredClone(p.acolytes[0])), p => p.extra = true];
  for (const change of mutate) { const forged = structuredClone(field); change(forged.presentationV1); assert.equal(sim.reserveHuntFieldValidV1(forged), false); }
  const future = structuredClone(field); future.presentationV1 = null;
  assert.equal(sim.reserveHuntFieldValidV1(future), false);
  const reordered = structuredClone(field); reordered.presentationV1.player.appearance = Object.fromEntries(Object.entries(reordered.presentationV1.player.appearance).reverse());
  assert(sim.reserveHuntFieldValidV1(reordered), 'valid JSON property order is irrelevant');
  const raw = reserve.createReserveHuntV1(OWNER); raw.active = undefined; raw.revision = 1;
  raw.lastCommand = { type: 'configure', ownerCreatedAt: OWNER, expectedRevision: 0, commandId: 'valid:prior', draft: structuredClone(raw.draft) };
  raw.lastContext = { shipId: 'game-preserve-ship', personalShipAvailable: true };
  assert.equal(reserve.normalizeReserveHuntV1(raw, OWNER), null);
  const advanced = sim.stepReserveHuntField(fixture('standard', false).field);
  assert.throws(() => presentation.enableReserveHuntPresentationV1(advanced, saves.defaultSave(OWNER)));
});

test('the real launch persists one appearance snapshot through quota failure, readback retry, skip and reload', () => {
  const campaign = reserveIntakeCampaignV1(source); const id = campaign.capture(); campaign.commit(campaign.admissionProposal());
  const draft = { ...reserve.getReserveHuntView(campaign.game.save).state.draft, preyIds: [id], headStartSeconds: 0 };
  campaign.reserve({ type: 'configure', draft });
  const before = structuredClone(campaign.game.save), proposal = campaign.reserveProposal({ type: 'launch', ...RULES });
  const frozen = proposal.candidate.reserveHuntV1.active.presentationV1;
  assert(frozen); assert(reserve.reserveHuntSuccessor(before, proposal.candidate));
  campaign.game.storage.failPrimary = true;
  assert.equal(campaign.saves.writeSaveWithStatus(proposal.candidate, campaign.game.storage, campaign.game.key).persisted, false);
  assert.deepEqual(campaign.restored(), before);
  campaign.game.storage.failPrimary = false; campaign.game.storage.failNextReadback = true;
  const ambiguous = campaign.saves.writeSaveWithStatus(proposal.candidate, campaign.game.storage, campaign.game.key);
  assert.equal(ambiguous.persisted, false);
  assert.deepEqual(campaign.restored().reserveHuntV1.active.presentationV1, frozen);
  const writes = campaign.game.storage.writes.length;
  const reconciled = campaign.saves.reconcileSaveWrite(ambiguous, campaign.game.save.createdAt, campaign.game.storage, campaign.game.key);
  assert.equal(reconciled.status, 'confirmed'); campaign.game.save = reconciled.save;
  assert.equal(campaign.game.storage.writes.length, writes, 'confirmation reads do not charge or write the launch again');
  const marks = campaign.game.save.profile.clanMarks;
  assert.deepEqual(reserve.runReserveHuntCommand(campaign.game.save, proposal.command).update, {});
  campaign.reserve({ type: 'deployment-skip' });
  assert.deepEqual(campaign.restored().reserveHuntV1.active.presentationV1, frozen);
  assert.equal(campaign.game.save.profile.clanMarks, marks);
  const illegal = structuredClone(campaign.game.save);
  illegal.reserveHuntV1.active.presentationV1.player.appearance.dreadTintId = 'ashen';
  assert.equal(reserve.reserveHuntSuccessor(campaign.game.save, illegal), false, 'a schema-valid appearance cannot rewrite the recorded departure');
  const stripped = structuredClone(campaign.game.save); delete stripped.reserveHuntV1.active.presentationV1;
  assert.equal(reserve.reserveHuntSuccessor(campaign.game.save, stripped), false);
});

test('legacy launch receipts still have no presentation payload; invalid feature flags cannot charge a departure', () => {
  const campaign = reserveIntakeCampaignV1(source); const id = campaign.capture(); campaign.commit(campaign.admissionProposal());
  campaign.reserve({ type: 'configure', draft: { ...reserve.getReserveHuntView(campaign.game.save).state.draft, preyIds: [id] } });
  const save = campaign.game.save, bytes = JSON.stringify(save);
  for (const payload of [{ presentationRules: 'future', layout: 'hybrid-v2' }, { presentationRules: 'loadout-v1' }]) {
    const result = reserve.runReserveHuntCommand(save, { type: 'launch', ...payload, ownerCreatedAt: save.createdAt,
      expectedRevision: save.reserveHuntV1.revision, commandId: 'invalid:appearance' });
    assert.equal(result.ok, false); assert.equal(JSON.stringify(save), bytes);
  }
  campaign.reserve({ type: 'launch', ...RESERVE_INTAKE_RULES_V1, deploymentRules: 'airdrop-v1' });
  assert.equal(campaign.restored().reserveHuntV1.active.presentationV1, undefined);
});

/** Read the real rendered rig subtrees, including their original body images.
 * This is SSR composition coverage, not image decoding or browser qualification. */
function renderedRigs(html) {
  const tags = [...html.matchAll(/<\/?div\b[^>]*>/g)], rigs = [];
  for (const [index, tag] of tags.entries()) {
    if (!/\bdata-hunter-rig=""/.test(tag[0])) continue;
    let depth = 1, end = index;
    while (depth && ++end < tags.length) depth += tags[end][0].startsWith('</') ? -1 : 1;
    assert.equal(depth, 0, 'A complete rendered rig subtree is required.');
    rigs.push(html.slice(tag.index, tags[end].index + tags[end][0].length));
  }
  return rigs;
}

function clinicalArmStates(owner, slot) {
  const medical = source.load('app/game/systems/playerProstheticsV1.ts');
  const now = '2026-12-10T11:00:00.000Z';
  const context = { ownerCreatedAt: owner, now, clanMarks: 0, isBadBlood: false,
    presence: { kind: 'homeworld-interior', buildingId: 'clan-lodge', pointId: 'medbay-service', inInteractionRange: true } };
  const severe = medical.transactPlayerProstheticsV1(null, context,
    { id: 'reserve-clinical-mode', expectedRevision: 0, action: 'set-mode', mode: 'severe' });
  assert(severe.ok, severe.reason);
  const injury = medical.recordPlayerSevereInjuryV1(severe.state, owner, {
    id: `reserve-render-${slot}`, sessionId: 'declared-prior-hunt', missionId: 'ruins-ancient-guardian',
    slot, source: 'boss-finisher', severity: 'severed', at: now,
  }, { confirmedSevere: true, protectedEncounter: false });
  assert(injury.ok, injury.reason);
  const restored = medical.transactPlayerProstheticsV1(injury.state, context,
    { id: `reserve-clinical-care-${slot}`, expectedRevision: injury.state.revision, action: 'restore', slot });
  assert(restored.ok, restored.reason);
  return { absent: injury.state, reconstructed: restored.state };
}

test('Reserve deployment, field and debrief keep only the player’s real absent or reconstructed arm, outside the frozen outfit', () => {
  const item = fixture(), playerDrop = item.field.deploymentV1.events.find(event => event.kind === 'player');
  while (item.field.tick < playerDrop.openTick + 8) item.field = sim.stepReserveHuntField(item.field, {});
  item.save.reserveHuntV1.active = item.field;
  const droppedSave = structuredClone(item.save);
  while (item.field.phase !== 'hunt' || deployment.reserveHuntDeploymentActiveV1(item.field)) {
    assert(item.field.tick < 2000, 'The real drop must complete.');
    item.field = sim.stepReserveHuntField(item.field, {});
  }
  item.save.reserveHuntV1.active = item.field;
  const campaign = reserveRescueCampaignV1(source, { presentationRules: 'loadout-v1' });
  campaign.advance(() => ({}), field => field.phase === 'hunt', 200);
  const extraction = campaign.worlds.reserveHuntWorldV2('vharuun').extraction;
  campaign.advance(field => ({ ...campaign.pilot.toward(field, extraction), extract: true }), field => field.phase === 'returned', 300);
  const hosts = [
    { name: 'deployment', save: droppedSave, render: save => scene({ save, field: save.reserveHuntV1.active }) },
    { name: 'field', save: item.save, render: save => source.render('app/game/ReserveHuntFieldV2.tsx', { save, onCommand: never, onExit: never }) },
    { name: 'debrief', save: campaign.game.save, render: save => source.render('app/game/ReserveHuntCommandV1.tsx',
      { save, context: campaign.game.context, onCommand: never, onClose: never }) },
  ];
  for (const host of hosts) {
    const healthy = renderedRigs(host.render(host.save));
    assert(healthy.length >= 2, `${host.name}: the actual player and an acolyte must both render.`);
    for (const slot of ['left-arm', 'right-arm']) {
      const side = slot === 'left-arm' ? 'front' : 'back', opposite = side === 'front' ? 'back' : 'front';
      for (const [status, medical] of Object.entries(clinicalArmStates(host.save.createdAt, slot))) {
        const save = { ...host.save, playerProstheticsV1: medical }, before = JSON.stringify(save);
        const rigs = renderedRigs(host.render(save));
        const ownerTag = `data-prosthesis-owner="${save.createdAt}"`, ownerIndex = rigs.findIndex(rig => rig.includes(ownerTag));
        assert(ownerIndex >= 0, `${host.name}/${slot}/${status}: the player owns the clinical projection.`);
        assert.equal(rigs.filter(rig => rig.includes(ownerTag)).length, 1, 'No acolyte receives the player’s clinical record.');
        for (const [index, rig] of rigs.entries()) if (index !== ownerIndex) assert.equal(rig, healthy[index], 'Acolyte anatomy and equipment remain unchanged.');
        const player = rigs[ownerIndex];
        for (const part of ['upper-arm', 'lower-arm', 'hand']) {
          assert(healthy[ownerIndex].includes(`data-rig-slot="body-${part}-${side}"`));
          assert(!player.includes(`data-rig-slot="body-${part}-${side}"`), 'No biological duplicate of the lost arm.');
          assert(player.includes(`data-rig-slot="body-${part}-${opposite}"`), 'The opposite arm stays intact.');
        }
        assert.equal((player.match(/data-prosthesis-arm=/g) ?? []).length, status === 'reconstructed' ? 3 : 0);
        if (status === 'absent') assert(player.includes(`data-prosthesis-missing-arms="${slot}"`));
        else for (const part of [`upper-arm-${side}`, `forearm-${side}`, `hand-${side}`]) {
          assert(player.includes(`data-prosthesis-source-part="ref12-crowned-cyber-hunter-${part}"`));
        }
        assert.equal(JSON.stringify(save), before, 'Rendering changes neither the clinical record nor the departure manifest.');
      }
      const foreign = { ...host.save, playerProstheticsV1: clinicalArmStates('2026-12-08T10:00:00.000Z', slot).reconstructed };
      assert.deepEqual(renderedRigs(host.render(foreign)), healthy, 'Another owner’s medical dossier cannot replace this hunter’s arm.');
    }
  }
});
