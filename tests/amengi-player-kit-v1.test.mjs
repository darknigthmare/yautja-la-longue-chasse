import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { defaultSave } = qa.load('app/game/save.ts');
const { amengiPlayerKitV1 } = qa.load('app/game/systems/amengiPlayerKitV1.ts');
const { findBiomaskEdition } = qa.load('app/game/biomaskEditions.ts');
const { producedArsenalById } = qa.load('app/game/producedArsenal.ts');
const { AMENGI_CAMPAIGN_MISSIONS_V1 } = qa.load('app/game/systems/amengiCampaignV1.ts');

function campaign() {
  const save = defaultSave('2026-12-09T08:00:00.000Z');
  save.appearance.producedArsenalSelections = { 'plasma-caster': 'dek-plasmacaster' };
  save.appearance.backpackIdV180 = 'caster-rack';
  save.inventory.weaponUpgrades['plasma-caster'] = 2;
  save.inventory.weaponUpgrades.combistick = 2;
  save.inventory.gearUpgrades.netgun = 2;
  return save;
}

test('all present missions borrow detached copies of the actual player kit', () => {
  const save = campaign(), before = structuredClone(save);
  for (const mission of AMENGI_CAMPAIGN_MISSIONS_V1.filter(item => item.era === 'present')) {
    const kit = amengiPlayerKitV1(save, mission.id);
    assert.deepEqual(kit.appearance, save.appearance);
    assert.deepEqual(kit.inventory, save.inventory);
    assert.deepEqual(kit.loadout, save.loadout);
    kit.appearance.skinId = 'sand';
    kit.inventory.weaponUpgrades.combistick = 0;
    kit.loadout.weaponIds[0] = 'hook';
  }
  assert.deepEqual(save, before);
});

test('all ancestral missions isolate the present inventory, equipment and upgrades', () => {
  const save = campaign(), before = structuredClone(save);
  for (const mission of AMENGI_CAMPAIGN_MISSIONS_V1.filter(item => item.era === 'ancestral')) {
    const kit = amengiPlayerKitV1(save, mission.id);
    assert.equal(kit.appearance.presetId, 'alpha');
    assert.equal(kit.appearance.backpackIdV180, 'none');
    assert.equal(kit.appearance.userVariant, undefined);
    assert.equal(kit.inventory.harvestV112, undefined);
    assert.equal(kit.loadout.weaponIds.some(id => /plasma|rifle|cannon|drone|grappling/.test(id)), false);
    assert.equal(Object.values(kit.inventory.weaponUpgrades).every(value => value === 0), true);
    assert.equal(Object.values(kit.inventory.gearUpgrades).every(value => value === 0), true);
    assert.equal(Object.values(kit.inventory.armorUpgrades).every(value => value === 0), true);
    assert.deepEqual(kit.inventory.unlockedWeaponIds, kit.loadout.weaponIds);
    kit.inventory.weaponUpgrades.combistick = 2;
  }
  assert.deepEqual(save, before);
});

test('the first nine memories have no final trophy mask or final Alpha weapon selection', () => {
  const save = campaign();
  for (let i = 1; i < 10; i++) {
    const kit = amengiPlayerKitV1(save, `AME-A-M${String(i).padStart(2, '0')}`);
    assert.equal(kit.appearance.biomaskId, null);
    assert.equal(kit.appearance.producedArsenalSelections, undefined);
  }
});

test('the final memory uses the actual archived Alpha mask and matching physical weapon families', () => {
  const kit = amengiPlayerKitV1(campaign(), 'AME-A-M10');
  const mask = findBiomaskEdition(kit.appearance.biomaskId);
  assert(mask);
  assert.equal(mask.id, 'archive-phg-alpha');
  assert.equal(mask.face, '/game/customisation/biomasks/archives/phg-alpha/a-rig.png');
  for (const [family, model] of Object.entries(kit.appearance.producedArsenalSelections)) {
    assert(kit.loadout.weaponIds.includes(family));
    assert.equal(producedArsenalById(model).binding.id, family);
  }
});
