import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({ entryPoints: ['app/game/systems/pitCampaignMelee.ts'], platform: 'node', bundle: true, format: 'esm', write: false });
const { createCampaignMelee, stepCampaignMelee } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rivals = ['campaign-tirra', 'campaign-arok', 'campaign-lenh'];
const fight = () => createCampaignMelee(rivals, 'ash-courtyard');

test('the fourth-rank melee puts three distinct conscious opponents around one player on the first tick', () => {
  const game = fight();
  assert.deepEqual(game.rivals.map(r => r.fighter.definitionId), rivals);
  assert.equal(game.outcome, null);
  assert.ok(game.rivals.every(r => r.fighter.health === r.maxHealth && r.maxHealth > 0));
  const before = game.rivals.map(r => r.fighter.x);
  for (let i = 0; i < 15; i++) stepCampaignMelee(game, {});
  assert.ok(game.rivals.every((r,i) => before[i] !== r.fighter.x));
  assert.ok(game.rivals.some(r => r.fighter.x < game.player.fighter.x));
  assert.ok(game.rivals.some(r => r.fighter.x > game.player.fighter.x));
});

test('a single frontal attack connects with two nearby rivals but leaves the rear rival healthy', () => {
  const game = fight();
  for (const [i, rival] of game.rivals.entries()) {
    rival.fighter.x = game.player.fighter.x + [37, 44, -120][i];
    rival.nextStrike = 400;
  }
  for (let i = 0; i < 28; i++) stepCampaignMelee(game, { right: true, attack: 'heavy' });
  assert.ok(game.rivals[0].fighter.health < game.rivals[0].maxHealth);
  assert.ok(game.rivals[1].fighter.health < game.rivals[1].maxHealth);
  assert.equal(game.rivals[2].fighter.health, game.rivals[2].maxHealth);
});

test('three real KOs are required, and a held attack cannot repeatedly win by itself', () => {
  const held = fight();
  for (let tick = 0; tick < 500 && !held.outcome; tick++) stepCampaignMelee(held, { attack: 'heavy' });
  assert.ok(held.rivals.some(rival => rival.fighter.health > 0));
  const game = fight();
  for (let tick = 0; tick < 7500 && !game.outcome; tick++)
    stepCampaignMelee(game, tick % 10 === 0 ? { attack: 'heavy' } : {});
  assert.equal(game.outcome, 'victory');
  assert.ok(game.rivals.every(rival => rival.fighter.health === 0));
  assert.ok(game.player.fighter.health > 0 && game.player.fighter.health < game.player.maxHealth);
});

test('group can defeat a stationary player and a terminal result cannot advance twice', () => {
  const game = fight();
  for (let i = 0; i < 9000 && !game.outcome; i++) stepCampaignMelee(game, {});
  assert.equal(game.outcome, 'defeat');
  const frame = game.scene.frame;
  stepCampaignMelee(game, { attack: 'heavy' });
  assert.equal(game.scene.frame, frame);
});

test('defeating the last rival wins the group fight without a subsequent wave or another round', () => {
  const game = fight();
  for (const rival of game.rivals.slice(0, 2)) rival.fighter.health = 0;
  const last = game.rivals[2];
  last.fighter.health = 1; last.fighter.x = game.player.fighter.x + 50;
  for (let i = 0; i < 70 && !game.outcome; i++) stepCampaignMelee(game, { attack: 'light' });
  assert.equal(game.outcome, 'victory');
  assert.throws(() => createCampaignMelee([rivals[0], rivals[1], rivals[0]], 'the-pit'));
});
