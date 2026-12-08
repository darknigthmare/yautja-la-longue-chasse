import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Execute the production projection and residence card. This checks the data
// sent to the rig and the rendered readout, not sprite pixels or animation art.
async function loadView(file, exports) {
  const url = new URL(`../app/game/${file}`, import.meta.url);
  const source = await readFile(url, 'utf8');
  const built = await build({
    stdin: {
      contents: `${source}\n${exports}`,
      resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)),
      sourcefile: fileURLToPath(url),
      loader: 'tsx',
    },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.module.css': 'empty' },
    external: ['react', 'react/jsx-runtime', 'react-dom'],
    logLevel: 'silent',
  });
  const compiled = { exports: {} };
  runInNewContext(built.outputFiles[0].text, {
    module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  });
  return compiled.exports;
}

const hunt = await loadView('HuntCanvas.tsx', `
export { companionPlayerState, selectedHandWeapon, makeGameState, makeEnemy, createAiBrain,
  snapshot, CompanionMeleeStatusV27, updateHuntInsertionCompanions, captureCheckpoint,
  serializeActiveHuntCheckpoint };
export * from './systems/planetInsertion';
export { companionCloseCombatKitV27 } from './systems/companionCloseCombatV27';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export const testPlan = () => ({ version: 1, method: 'ship', team: 'triad' });
`);
const residence = await loadView('CompanionResidencePanel.tsx', `
export { ResidentCard };
export { COMPANION_RESIDENCE_DEFINITIONS, createCompanionResidence } from './systems/companionResidence';
`);
const plain = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = hunt.defaultSave('2026-12-08T10:00:00.000Z');
  const state = hunt.makeGameState(hunt.MISSION_BY_ID['jungle-vey'], save.loadout,
    save.inventory, 'hunter', save.appearance, false, false, 44, save.exploration,
    hunt.testPlan(), 'v27-view', 'wolf-ship');
  return { save, state };
}

test('V27 rig projection uses every companion’s equipped melee slot in both directions', () => {
  const { state } = fixture();
  Object.assign(state.player, { cloaked: true, aiming: true, activeWeaponSlot: 1,
    bladeExtension: 1, weaponCooldown: 2, weaponChargeSeconds: 3 });
  const playerBefore = plain(state.player);
  for (const entry of hunt.EXPEDITION_MEMBERS) {
    const loadout = hunt.expeditionMemberLoadout(entry.id);
    for (const order of ['follow', 'hold', 'guard', 'regroup', 'extract']) {
      const kit = hunt.companionCloseCombatKitV27(entry.id, order);
      for (const facing of [-1, 1]) {
        const member = { ...state.insertion.companions[0], id: entry.id, order, facing,
          x: 510, y: 430, health: 37, attackFlash: .18 };
        const memberBefore = plain(member);
        const projected = hunt.companionPlayerState(state.player, member);
        assert.equal(loadout.weaponIds[projected.activeWeaponSlot], kit.weaponId,
          `${entry.id}/${order}/${facing}: visible slot must use the recorded weapon`);
        assert.equal(hunt.selectedHandWeapon(loadout, projected.activeWeaponSlot),
          kit.weaponId === 'combistick' ? 'combistick' : null);
        assert.equal(projected.bladeExtension === 1, kit.weaponId === 'wristblades',
          'only a wristblade strike extends the blades fully');
        assert.equal(projected.facing, facing);
        assert.equal(projected.x, member.x);
        assert.equal(projected.y, member.y);
        assert.equal(projected.health, member.health);
        assert.equal(projected.cloaked, false);
        assert.equal(projected.aiming, false);
        assert.equal(projected.weaponCooldown, 0);
        assert.equal(projected.weaponChargeSeconds, 0);
        assert.deepEqual(plain(member), memberBefore);
      }
    }
  }
  assert.deepEqual(plain(state.player), playerBefore,
    'projecting a companion never switches or spends the player’s own equipment');
});

test('V27 wristblade feedback returns to the resting extension after the strike', () => {
  const { state } = fixture();
  const member = { ...state.insertion.companions[0], order: 'hold', attackFlash: .18 };
  const attacking = hunt.companionPlayerState(state.player, member);
  member.attackFlash = 0;
  const resting = hunt.companionPlayerState(state.player, member);
  assert.equal(attacking.bladeExtension, 1);
  assert.ok(resting.bladeExtension < attacking.bladeExtension);
  assert.equal(resting.attackFlash, 0);
  assert.equal(resting.activeWeaponSlot, attacking.activeWeaponSlot);
});

test('V27 residence readout renders each individual’s stats and every tactical stance', () => {
  const { save } = fixture();
  const before = plain(save);
  for (const id of ['karhek', 'cadet-sable']) {
    const definition = residence.COMPANION_RESIDENCE_DEFINITIONS.find(entry => entry.id === id);
    assert.ok(definition, id);
    const html = renderToStaticMarkup(React.createElement(residence.ResidentCard, {
      definition, state: residence.createCompanionResidence(save.createdAt),
      controlled: { save, selectedShipId: 'classic-predator-spaceship',
        ownedShipIds: ['classic-predator-spaceship'], onAction: () => false },
      site: 'personal', stationId: 'clan-archives', ready: true, atDock: false,
      act: () => {}, navigate: () => {},
    }));
    const section = html.match(/<section[^>]*data-companion-kit-v27="[^"]+"[^>]*>(.*?)<\/section>/s)?.[1];
    assert.ok(section, `${id}: melee facts must be present in the rendered card`);
    assert.ok(section.includes(`${hunt.EXPEDITION_MEMBER_HEALTH[id]} PV`));
    assert.ok(section.includes(`${hunt.EXPEDITION_MEMBER_ATTACK[id].damage} dégâts de base`));
    assert.ok(section.includes(`${hunt.EXPEDITION_MEMBER_ATTACK[id].cooldown} s entre les frappes`));
    assert.match(section, /Suivre \/ Couvrir/);
    assert.match(section, /Tenir \/ Regrouper \/ Extraire/);
    assert.match(section, /portée 146/);
    assert.match(section, /portée 108/);
    assert.doesNotMatch(section, /sprite|non certifiée|non simulée|XP ou rang/);
  }
  assert.deepEqual(plain(save), before, 'reading equipment does not modify campaign ownership or XP');
});

function combatFixture() {
  const f = fixture(), g = f.state, mission = hunt.MISSION_BY_ID['jungle-vey'];
  g.world = { ...g.world, platforms: [], hazards: [], covers: [], climbables: [] };
  const actor = g.insertion.companions[0], partner = g.insertion.companions[1];
  Object.assign(g.player, { x: 300, y: g.world.floorY - g.player.height,
    velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  Object.assign(actor, { x: 500, y: g.world.floorY - actor.height,
    velocityX: 0, velocityY: 0, grounded: true, status: 'active',
    attackCooldown: 0, attackFlash: 0, order: 'guard' });
  Object.assign(partner, { x: 1900, y: g.world.floorY - partner.height,
    velocityX: 0, velocityY: 0, grounded: true, status: 'active',
    attackCooldown: 2, attackFlash: 0, order: 'hold' });
  const enemy = hunt.makeEnemy('view-v27-front', 'bad-blood-initiate', mission.id,
    630, g.world.width, 100, 18, 0, 1, 1);
  Object.assign(enemy, { x: 630, y: g.world.floorY - actor.height,
    width: actor.width, height: actor.height, health: 100, maxHealth: 100,
    active: true, alive: true, boss: false, waveActivationAt: null,
    pendingAttackId: 'view-v27-live-telegraph', pendingAttackTargetId: 'hunter' });
  g.enemies = [enemy];
  g.aiBrains = { [enemy.id]: { ...hunt.createAiBrain(enemy.id, enemy.kind),
    mode: 'engage', lostContactSeconds: 0 } };
  const read = () => hunt.snapshot(g, mission).insertion.members[0];
  const render = () => {
    const member = read();
    return renderToStaticMarkup(React.createElement(hunt.CompanionMeleeStatusV27,
      { id: member.id, readiness: member.meleeV27 }));
  };
  return { ...f, mission, actor, partner, enemy, read, render };
}

test('V27 native snapshot and rendered HUD identify the player or partner screening the strike', () => {
  const f = combatFixture();
  f.state.player.x = 565;
  assert.equal(f.read().meleeV27.reason, 'player-in-lane');
  assert.match(f.render(), /Dégage sa trajectoire pour le laisser frapper/);
  hunt.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(f.enemy.health, 100);

  f.state.player.x = 300; f.partner.x = 565;
  assert.equal(f.read().meleeV27.reason, 'ally-in-lane');
  assert.match(f.render(), /son équipier dégage la trajectoire/);
  hunt.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(f.enemy.health, 100);

  f.partner.x = 1900;
  assert.equal(f.read().meleeV27.reason, 'ready');
  assert.match(f.render(), /Prêt à frapper/);
  hunt.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(f.enemy.health, 91);
  assert.equal(f.read().meleeV27.reason, 'recovering');
  assert.equal(f.read().meleeV27.cooldownSeconds, f.actor.attackCooldown);
});

test('V27 HUD keeps a safe alternate target ready instead of reporting the blocked nearest enemy', () => {
  const f = combatFixture();
  f.partner.x = 565; f.enemy.x = 610;
  const alternative = { ...f.enemy, id: 'view-v27-clear', x: 370 };
  f.state.enemies.push(alternative);
  f.state.aiBrains[alternative.id] = { ...f.state.aiBrains[f.enemy.id] };
  assert.equal(f.read().meleeV27.reason, 'ready');
  assert.match(f.render(), /Prêt à frapper/);
  hunt.updateHuntInsertionCompanions(f.state, f.mission, 0);
  assert.equal(f.enemy.health, 100);
  assert.equal(alternative.health, 91);
});

test('V27 HUD follows native inactive, perception, recovery and range priorities', () => {
  const f = combatFixture();
  f.actor.status = 'downed';
  assert.equal(f.read().meleeV27.reason, 'inactive');
  assert.equal(f.render(), '', 'the health/status header already explains an inactive companion');
  f.actor.status = 'active'; f.actor.attackCooldown = .8;
  f.state.aiBrains[f.enemy.id].mode = 'flee';
  assert.equal(f.read().meleeV27.reason, 'watching');
  assert.match(f.render(), /Surveille les environs/);
  f.state.aiBrains[f.enemy.id].mode = 'engage';
  f.state.player.x = 565;
  assert.equal(f.read().meleeV27.reason, 'recovering');
  assert.match(f.render(), /Reprend sa garde · 0,8 s/);
  f.actor.attackCooldown = 0;
  assert.equal(f.read().meleeV27.reason, 'player-in-lane');
  f.state.player.x = 300; f.actor.order = 'follow'; f.enemy.x = 680;
  assert.equal(f.read().meleeV27.reason, 'out-of-reach');
  assert.match(f.render(), /Cible hors de portée/);
  f.state.aiBrains[f.enemy.id].lostContactSeconds = 1;
  assert.equal(f.read().meleeV27.reason, 'watching', 'the HUD must not reacquire stale enemy memory');
});

test('V27 snapshot uses live surviving covers and never persists or advances its derived status', () => {
  const f = combatFixture();
  f.state.world.covers = [{ id: 'view-v27-cover', x: 580, y: 0, width: 20,
    height: f.state.world.floorY, protection: 1, destructible: true }];
  assert.equal(f.read().meleeV27.reason, 'watching');
  f.state.brokenPillarIds.add('view-v27-cover');
  assert.equal(f.read().meleeV27.reason, 'ready', 'destroyed cover no longer screens a live target');
  f.actor.attackCooldown = .8;
  const before = plain(f.state);
  const beforeCoverIds = [...f.state.brokenPillarIds];
  const archive = () => hunt.serializeActiveHuntCheckpoint(hunt.captureCheckpoint(f.state, 'resume'), 0);
  const beforeArchive = plain(archive());
  for (let count = 0; count < 4; count++) {
    assert.equal(f.read().meleeV27.reason, 'recovering');
    assert.match(f.render(), /Reprend sa garde · 0,8 s/);
  }
  assert.deepEqual(plain(f.state), before);
  assert.deepEqual([...f.state.brokenPillarIds], beforeCoverIds);
  assert.deepEqual(plain(archive()), beforeArchive);
  assert.ok(f.state.insertion.companions.every(member => !Object.hasOwn(member, 'meleeV27')));
  assert.doesNotMatch(JSON.stringify(archive()), /meleeV27|player-in-lane|ally-in-lane/);
});
