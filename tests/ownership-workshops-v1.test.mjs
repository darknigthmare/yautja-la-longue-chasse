import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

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
  assert.equal(m.COMPANION_PILOT_IDS.length, 18);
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
  assert.equal(rows.some(item=>item.kind==='personal-ship' || item.kind==='clan-ship'), false);
  assert.equal(rows.some(item=>item.kind==='vehicle' || item.kind==='mount' || item.kind==='house'), false);
  assert.match(read('app/game/OwnershipRegistryPanelV1.tsx'), /data-ownership-registry-v1/);
  assert.match(read('app/game/ClanShipHub.tsx'), /OwnershipRegistryPanelV1/);
});
