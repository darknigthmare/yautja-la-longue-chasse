import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const qa = homeworldSceneSsrV78();
const rt = qa.load('app/game/systems/earthRealtimeV1.ts');
const field = qa.load('app/game/systems/earthFieldJournal.ts');
const levelApi = qa.load('app/game/systems/huntCustomLevelV1.ts');
const power = qa.load('app/game/systems/earthPowerGridV1.ts');
const CONTRACT = 'T-NY-SKINNER';

test('New York is in the real Earth register and builds a valid Yautja hunt with local power', () => {
  const contract = field.earthFieldContract(CONTRACT);
  assert.equal(contract.region, 'New York');
  assert.equal(field.EARTH_FIELD_ROUTES.filter(route => route.id === CONTRACT).length, 1);
  assert.equal(field.EARTH_FIELD_CONTRACTS.length, 57, 'the historical T-CT catalogue stays unchanged');
  assert.equal(field.earthFieldAdmissionBlocker(contract, { rank: 'blooded', era: 'E1' }), null);
  const built = rt.createEarthContractActionV1(CONTRACT);
  assert.deepEqual(built.errors, []);
  assert.equal(built.level.id, 'earth-field-t-ny-skinner');
  assert.equal(built.mission.boss.name, 'Skinner');
  assert.equal(built.level.roster.bossSpecies, 'cinder-12--bad-blood-trophy-butcher');
  assert.ok(built.level.powerGridV1.nodes.some(node => node.kind === 'generator'));
  assert.ok(built.level.powerGridV1.nodes.some(node => node.kind === 'door' && node.fallback === 'manual'));
  const street = built.level.world.hazards[0];
  const standing = { x: street.x + 30, y: built.level.world.floorY - 112, width: 48, height: 112 };
  assert.ok(power.earthPowerCameraContactsV1(built.level.powerGridV1,
    power.createEarthPowerStateV1(built.level.powerGridV1), standing, { hazardActive: () => true }).length,
  'the street camera observes a body standing on the actual floor');
  for (const hazard of built.level.world.hazards) {
    assert.equal(hazard.damagePerSecond, 0, 'optical detection is not a shock field');
    assert.equal(hazard.revealsCloak, false);
    const disabled = power.setEarthPowerControlV1(built.level.powerGridV1,
      power.createEarthPowerStateV1(built.level.powerGridV1), 'city-main', false, 1);
    assert.equal(power.earthPowerHazardEnabledV1(built.level.powerGridV1, disabled, hazard.id), false);
  }
});

test('changing the power topology invalidates an old terrain binding', () => {
  const built = rt.createEarthContractActionV1(CONTRACT), changed = structuredClone(built.level);
  const binding = levelApi.huntCustomLevelBindingV1(built.level);
  changed.powerGridV1.links = changed.powerGridV1.links.filter(link => link.to !== 'feeder-lair');
  assert.notEqual(levelApi.huntCustomLevelFingerprintV1(changed), binding.fingerprint);
  assert.ok(levelApi.huntCustomLevelResumeIssueV1(binding, changed));
});

test('a completed native New York sortie settles through the ordinary Earth journal', () => {
  const receipt = { mission: 'contract', contractId: CONTRACT, stage: 'archived', choices: {} };
  const result = rt.settleEarthRealtimeV1(null, { allowed: true, owner: '2026-12-11T08:00:00.000Z',
    hullInstanceId: 'qa-hull', fieldAdmission: { rank: 'blooded', era: 'E1' } }, receipt);
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.changed, true);
  assert.ok(result.state.orders.some(order => order.kind === 'field-prepare' && order.contractId === CONTRACT));
});
