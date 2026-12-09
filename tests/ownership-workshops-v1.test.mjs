import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { PRE_V3_COMPANION_PILOT_IDS, EXPECTED_NATIVE_APPRENTICE_IDS_V3 } from './fixtures/apprentice-native-v3/identities.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const qa = homeworldSceneSsrV78();

test('seven ship liveries remain cosmetic and use the exact three persistent V1 paint zones', () => {
  const m = qa.load('app/game/systems/shipAppearance.ts');
  assert.equal(m.SHIP_LIVERIES_V1.length, 7);
  assert.deepEqual([...m.SHIP_PAINT_ZONES], ['hull', 'banner', 'trophyLight']);
  assert.deepEqual(m.SHIP_LIVERIES_V1[0].paint, m.ORIGINAL_SHIP_PAINT);
  for (const preset of m.SHIP_LIVERIES_V1) {
    const draft = m.repaintShip(undefined, 'classic-predator-spaceship', preset.paint);
    if (preset.id === 'original') {
      assert.equal(draft, null);
    } else {
      assert.ok(draft, preset.id);
      assert.deepEqual(m.shipPaintFor(draft, 'classic-predator-spaceship'),
        Object.fromEntries(Object.entries(preset.paint).map(([key, value]) => [key, value?.toLowerCase() ?? null])));
    }
  }
  assert.match(read('app/game/ShipAppearancePanel.tsx'), /data-ship-livery-presets/);
});

test('seven cosmetic animal pigment presets normalize without modifying stats or genetics', () => {
  const m = qa.load('app/game/systems/animalAppearance.ts');
  assert.equal(m.ANIMAL_PIGMENT_PALETTES_V1.length, 7);
  for (const preset of m.ANIMAL_PIGMENT_PALETTES_V1) {
    assert.deepEqual(m.normalizeAnimalAppearance(preset.appearance), preset.appearance.coat === null
      ? m.DEFAULT_ANIMAL_APPEARANCE
      : { ...preset.appearance, coat: preset.appearance.coat.toUpperCase(), harness: preset.appearance.harness.toUpperCase() });
  }
  assert.match(read('app/game/AnimalAppearanceEditor.tsx'), /data-animal-pigment-presets/);
});

test('vehicle build plans quote one real module at a time and do not mutate the owned car', () => {
  const w = qa.load('app/game/systems/mobility/workshop.ts');
  const ledger = qa.load('app/game/systems/mobility/ledger.ts');
  const m = ledger.createMobilityLedger('2026-12-07T08:00:00.000Z');
  assert.equal(w.MOBILITY_BUILD_PLANS_V1.length, 4);
  assert.equal(w.mobilityBuildNextV1(m, 'clan_hoverbike', 'convoy'), null, 'catalogue alone is not ownership');
  const bike = { id: 'clan_hoverbike', acquiredBy: 'purchase', condition: 100, energy: 100,
    bond: 0, upgrades: { drive: 0, armor: 0, cargo: 0, cooling: 0 }, distance: 0 };
  m.owned.push(bike);
  const old = JSON.stringify(m);
  const next = w.mobilityBuildNextV1(m, bike.id, 'convoy');
  assert.ok(next?.next);
  assert.equal(next.next.module, 'cargo');
  assert.equal(next.next.cost, ledger.mobilityServiceQuote(m, bike.id, 'upgrade', 'cargo'));
  assert.equal(JSON.stringify(m), old, 'preview cannot spend marks or grant modules');
  assert.match(read('app/game/MobilityGarage.tsx'), /data-mobility-build-planner/);
});

test('two original Yautja cadets are real reserve recruits through fresh bound hunt and three training choices', () => {
  const m = qa.load('app/game/systems/companionResidence.ts');
  const profiles = qa.load('app/game/systems/acolyteProfilesV1.ts');
  assert.deepEqual(profiles.ACOLYTE_PROFILES_V1.map(x=>x.id), ['cadet-sable','cadet-cendre']);
  const nativeIds = new Set(EXPECTED_NATIVE_APPRENTICE_IDS_V3);
  assert.deepEqual(m.COMPANION_PILOT_IDS.filter(id => !nativeIds.has(id)), [...PRE_V3_COMPANION_PILOT_IDS],
    'all 36 existing pilots retain their identities and relative catalogue order');
  assert.deepEqual(m.COMPANION_PILOT_IDS.filter(id => nativeIds.has(id)), [...EXPECTED_NATIVE_APPRENTICE_IDS_V3],
    'the only additional pilots are the eighteen authored native apprentices');
  assert.equal(new Set(m.COMPANION_PILOT_IDS).size,
    PRE_V3_COMPANION_PILOT_IDS.length + EXPECTED_NATIVE_APPRENTICE_IDS_V3.length,
    'a pupil cannot replace or duplicate either historical cadet or another pilot');
  for (const profile of profiles.ACOLYTE_PROFILES_V1) {
    const rec = m.companionRecruitmentDefinition(profile.id);
    const def = m.companionResidenceDefinition(profile.id);
    assert.ok(rec, profile.id);assert.ok(def, profile.id);
    assert.equal(rec.steps.length, 3, profile.id);
    assert.ok(rec.minimumScans >= 2 && rec.minimumScore >= 50, profile.id);
    assert.equal(def.source, 'pilot');
    assert.equal(def.fieldReady, true, 'field access remains gated by real recruitment, training and personal berth');
    assert.equal(def.module, 'hunterAlcove');
    assert.equal(rec.steps.every(step=>step.choices.some(c=>c.accepted) && step.choices.some(c=>!c.accepted)), true);
    assert.equal(profiles.acolyteAppearanceV1(profile.id).bodyMorphId, 'young');
    assert.equal(profiles.acolyteLoadoutV1(profile.id).weaponIds.length, 2);
    const insertion = qa.load('app/game/systems/planetInsertion.ts');
    assert.ok(insertion.EXPEDITION_MEMBERS.some(member=>member.id===profile.id));
    assert.deepEqual(insertion.expeditionMemberAppearance(profile.id), profiles.acolyteAppearanceV1(profile.id));
    assert.deepEqual(insertion.expeditionMemberLoadout(profile.id), profiles.acolyteLoadoutV1(profile.id));
    assert.ok(insertion.EXPEDITION_MEMBER_HEALTH[profile.id] < 100);
    assert.ok(insertion.EXPEDITION_MEMBER_ATTACK[profile.id].damage < 9);
  }
  assert.match(read('app/game/CompanionQuartersScene.tsx'), /data-companion-motion/);
  assert.match(read('app/game/CompanionResidencePanel.tsx'), /data-companion-acolyte-rig/);
});

test('clan crew rights and house floorplan show the saved objects instead of buying imaginary assets', () => {
  assert.match(read('app/game/ClanHullProjectPanel.tsx'), /data-clan-crew-rights/);
  assert.match(read('app/game/ClanHullProjectPanel.tsx'), /recruitedNpcIds/);
  assert.match(read('app/game/ResidencePanelV149.tsx'), /data-residence-floorplan/);
  assert.match(read('app/game/ResidencePanelV149.tsx'), /here\.filter\(object=>object\.location\.kind/);
});


test('unified registry never grants items from catalogue or an unearned Clan Ship; preserves source identities', () => {
  const saves = qa.load('app/game/save.ts');
  const registry = qa.load('app/game/systems/ownershipRegistryV1.ts');
  const dogs = qa.load('app/game/systems/huntingHoundsV147.ts');
  const OWNER = '2026-12-07T08:00:00.000Z';
  let save = saves.defaultSave(OWNER);
  assert.deepEqual(registry.ownershipRegistryV1(save), [], 'fresh save owns no extra asset');
  const registered = dogs.recruitHoundV147(dogs.emptyHuntingHoundsV147(),
    { id: 'hound-first', name: 'Veille-Aube', catalogueId: 'original-companion-01' });
  assert.equal(registered.ok, true);
  save = { ...save, houndsV147: registered.state };
  const rows = registry.ownershipRegistryV1(save);
  assert.equal(registry.ownershipCountV1(rows, 'hound'), 1);
  assert.equal(rows[0].id, 'hound-first');
  assert.equal(rows[0].source, 'huntingHoundsV147');
  assert.match(rows[0].provenance,/méthode|obtention/i,'an old hound ledger cannot pretend to prove a kennel purchase');
  assert.equal(rows[0].progress,'Lien 0/100');
  const fallen = dogs.killHoundV147(registered.state,'hound-first','2026-12-07T11:00:00.000Z');
  assert.equal(fallen.ok,true);
  const memorial = registry.ownershipRegistryV1({...save,houndsV147:fallen.state}).find(x=>x.id==='hound-first');
  assert.ok(memorial,'death is retained as an original identity');
  assert.equal(memorial.right,'memorial','fallen animals are not in the count of active possessions');
  assert.match(memorial.state,/Tombé|mémoire/);
  assert.equal(memorial.progress,'Lien 0/100');
  assert.equal(rows.some(item=>item.kind==='personal-ship' || item.kind==='clan-ship'), false);
  assert.equal(rows.some(item=>item.kind==='vehicle' || item.kind==='mount' || item.kind==='house'), false);
  assert.match(read('app/game/OwnershipRegistryPanelV1.tsx'), /data-ownership-registry-v1/);
  assert.match(read('app/game/ClanShipHub.tsx'), /OwnershipRegistryPanelV1/);
});


test('workshop ownership reads actual purchase provenance and modular level without issuing a new purchase',()=>{
  const saves = qa.load('app/game/save.ts');
  const ledger = qa.load('app/game/systems/mobility/ledger.ts');
  const registry = qa.load('app/game/systems/ownershipRegistryV1.ts');
  const OWNER='2026-12-07T08:00:00.000Z';
  const state=ledger.createMobilityLedger(OWNER);
  state.circulationPermit=true;
  let save=saves.defaultSave(OWNER);
  save={...save,profile:{...save.profile,rankId:'blooded',clanMarks:1500},
    mobilityV1:state};
  const result=ledger.actMobility(save,{
    type:'buy',modelId:'clan_hoverbike',expectedCost:420,
    expectedRevision:state.revision,ownerCreatedAt:OWNER
  });
  assert.equal(result.accepted,true,result.message);
  const readOnly={...save,profile:{...save.profile,clanMarks:result.clanMarks},
    mobilityV1:result.state};
  const before=JSON.stringify(readOnly);
  const rows=registry.ownershipRegistryV1(readOnly);
  const bike=rows.find(x=>x.kind==='vehicle'&&x.id==='clan_hoverbike');
  assert.ok(bike);
  assert.match(bike.provenance,/achat/i);
  assert.match(bike.progress,/Modules 0\/12/);
  assert.equal(bike.source,'mobilityV1');
  assert.equal(JSON.stringify(readOnly),before,'regrouping rights is not a second purchase');
  const panel=read('app/game/OwnershipRegistryPanelV1.tsx');
  assert.match(panel,/data-ownership-provenance/);
  assert.match(panel,/data-ownership-progress/);
  assert.match(panel,/entry.right !== "memorial"/);
});


test('companion registry reads native recovering/missing status without inventing a new death or berth',()=>{
  const saves=qa.load('app/game/save.ts');
  const roster=qa.load('app/game/systems/planetInsertion.ts');
  const registry=qa.load('app/game/systems/ownershipRegistryV1.ts');
  const owner='2026-12-07T08:00:00.000Z';
  const base=saves.defaultSave(owner);
  const state={version:roster.EXPEDITION_ROSTER_VERSION,ownerCreatedAt:owner,settledRunIds:[],
    members:[{id:'karhek',assignedShipId:'classic-predator-spaceship',availability:'missing'},
      {id:'saketh',assignedShipId:'classic-predator-spaceship',availability:'recovering'}]};
  assert.equal(roster.inspectExpeditionRoster(state,owner).status,'valid');
  const rows=registry.ownershipRegistryV1({...base,expeditionRoster:state});
  const missing=rows.find(x=>x.id==='karhek');
  const wounded=rows.find(x=>x.id==='saketh');
  assert.ok(missing&&wounded,'a real roster partner has a distinct identity');
  assert.match(missing.state,/Disparu/);
  assert.match(wounded.state,/Blessé/);
  assert.equal(missing.right,'recruited','missing can be recovered, not declared dead');
  assert.equal(wounded.right,'recruited','recovering companion has not broken the contract');
});
