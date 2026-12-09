import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarCombatPresentationV237';", resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const frame = (time, nextEffect = 1, effects = []) => ({ mission: { id: 'W3-RTS01' }, time, nextEffect, effects });
const shot = (id, life = .22) => ({ id, kind: 'shot', sourceId: 'hunter', targetId: 'enemy', side: 'ally', x: 10, y: 20, toX: 10, toY: 40, life });

test('a committed strike remains visible after its projectile expires and is frozen by a pause', () => {
  let memory = api.updateCombatPresentationV237(undefined, frame(0));
  memory = api.updateCombatPresentationV237(memory, frame(.1, 2, [shot(1)]));
  assert.equal(memory.shots.get('hunter').at, .1);
  assert.equal(memory.shots.get('hunter').facing, Math.PI / 2);
  memory = api.updateCombatPresentationV237(memory, frame(.2, 2, [shot(1, .12)]));
  assert.equal(memory.shots.get('hunter').at, .1, 'subsequent paints do not restart the action');
  memory = api.updateCombatPresentationV237(memory, frame(.5, 2));
  assert.equal(memory.shots.get('hunter').eventId, 1, 'last attack frames survive the .22 s effect');
  const receipt = { ...memory.shots.get('hunter') };
  for (let i = 0; i < 10; i++) memory = api.updateCombatPresentationV237(memory, frame(.5, 2));
  assert.deepEqual(memory.shots.get('hunter'), receipt);
  memory = api.updateCombatPresentationV237(memory, frame(1.4, 2));
  assert.equal(memory.shots.size, 0, 'old presentation receipts are bounded');
});

test('loading, restarting or changing a battle never replays shots from the checkpoint', () => {
  let memory = api.updateCombatPresentationV237(undefined, frame(3, 5, [shot(4)]));
  assert.equal(memory.shots.size, 0);
  memory = api.updateCombatPresentationV237(memory, frame(3.1, 6, [shot(5)]));
  assert.equal(memory.shots.size, 1);
  memory = api.updateCombatPresentationV237(memory, frame(1, 3, [shot(2)]));
  assert.equal(memory.shots.size, 0);
  memory = api.updateCombatPresentationV237(memory, frame(20, 7, [shot(6)]));
  assert.equal(memory.shots.size, 0);
  memory = api.updateCombatPresentationV237(memory, { ...frame(20.1, 8, [shot(7)]), mission: { id: 'W3-RTS02' } });
  assert.equal(memory.shots.size, 0);
});

test('attack semantics distinguish actual weapon actions from the dedicated net skill', () => {
  assert.equal(api.combatShotSemanticV237('W3-U07'), 'spear-strike');
  assert.equal(api.combatShotSemanticV237('W3-U09'), 'disc-throw');
  assert.equal(api.combatShotSemanticV237('W3-U14'), 'plasma-shot');
  assert.equal(api.combatShotSemanticV237('W3-U15'), 'ranged-shot');
});

test('fog hides an unseen enemy muzzle and impact without hiding our own ordered fire', () => {
  const visible = new Set(['seen-enemy']);
  const enemyShot = { ...shot(1), side: 'enemy', sourceId: 'hidden-enemy' };
  assert.equal(api.combatEffectVisibleV237(enemyShot, visible, true), false, 'a visible target does not reveal the unseen shooter');
  assert.equal(api.combatEffectVisibleV237({ ...enemyShot, sourceId: 'seen-enemy' }, visible, false), true);
  assert.equal(api.combatEffectVisibleV237({ ...enemyShot, sourceId: undefined }, visible, true), false);
  assert.equal(api.combatEffectVisibleV237({ ...enemyShot, kind: 'impact' }, visible, false), false);
  assert.equal(api.combatEffectVisibleV237({ ...enemyShot, kind: 'impact' }, visible, true), true);
  assert.equal(api.combatEffectVisibleV237(shot(2), visible, false), true);
});
