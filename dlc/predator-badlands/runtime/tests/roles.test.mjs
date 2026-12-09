import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const sandbox = vm.createContext({});
sandbox.window = sandbox;
for (const path of ['../../v0.1.0/src/badlands-data.js', '../../v0.2.0/src/data.js', '../expedition-data.js', '../../v0.2.0/src/core.js', '../hunt-kit.js', '../expedition.js', '../roles.js']) {
  vm.runInContext(read(path), sandbox, {filename: path});
}
const {BADLANDS_V2_DATA: data, BADLANDS_V2: game, BADLANDS_ROLES: roles} = sandbox;
const sprites = JSON.parse(read('../sprites.json'));
for (const sprite of JSON.parse(read('../new-sprites.json')).sprites) sprites[sprite.id] = sprite;
const check = key => assert.ok(sprites[key], 'Missing sprite for ' + key);

test('every encounter, loadout and rendered role resolves in all three campaigns', () => {
  for (const id of Object.keys(data.enemies)) {
    for (const windup of [0, 0.15]) check(roles.enemyArt({id, windup}));
  }
  for (const id of Object.keys(data.weapons)) check(id);
  for (const campaign of data.campaigns) {
    for (const scene of campaign.scenes) {
      const state = game.create(campaign.id, scene.id);
      for (const moving of [false, true]) {
        const carrying = state.companions.some(c => c.id === 'Thia') && scene.chapter < roles.chapters.pred_rescue;
        check(roles.playerArt(state, scene, moving, carrying));
        for (const companion of state.companions) check(roles.drawnCompanion(companion, scene, moving));
      }
      state.nodes.forEach((_, i) => check(roles.nodeArt(scene, i)));
    }
  }
});

test('distinct actors retain their identities at the spacecraft, nest, laboratory and clan', () => {
  const actor = (campaign, id, carrying = false) => {
    const state = game.create(campaign, id);
    return roles.playerArt(state, game.scene(state), false, carrying);
  };
  assert.equal(actor('weyland', 'wy_recovery'), 'tessa');
  assert.equal(actor('weyland', 'wy_loader'), 'power_loader');
  assert.equal(actor('predator', 'pred_orbit'), 'kwei_ship');
  assert.equal(actor('predator', 'pred_pod'), 'escape_pod');
  assert.equal(actor('predator', 'pred_thia', true), 'dek_carries_thia');
  assert.equal(actor('predator', 'pred_organic'), 'dek_organic');
  assert.equal(actor('predator', 'pred_return'), 'dek_final');
  assert.equal(actor('expedition', 'bl_coast'), 'dek_unarmed');
  assert.equal(actor('predator', 'pred_father'), 'dek_unarmed');
  const ids = ['thia_legs', 'debris', 'clan_guard', 'razor_grass', 'rock_biter', 'imbre_anguis'];
  for (const id of ids) assert.equal(roles.enemyArt({id, windup: 0}), id);
});
