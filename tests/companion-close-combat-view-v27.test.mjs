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
export { companionPlayerState, selectedHandWeapon, makeGameState };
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
