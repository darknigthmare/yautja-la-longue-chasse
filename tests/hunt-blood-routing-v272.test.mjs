import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, makeEnemy, damageEnemy, enemyVisionSignature };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { ENEMY_V7_DEFINITIONS } from './enemyRosterV7';
export { ECOLOGY_V8_ENEMIES } from './ecologyV8';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = mod.exports;

function fixture(archetype, reducedGore = false) {
  const save = r.defaultSave('2026-12-08T00:00:00.000Z');
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    reducedGore, false, 7, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.phase = 'tracking'; state.elapsed = 3;
  const enemy = r.makeEnemy('routing-prey', archetype, mission.id, 400, 1600, 100, 10, 0, 1, 1);
  Object.assign(enemy, { health: 100, maxHealth: 100, active: true, alive: true, scanned: true });
  state.enemies = [enemy];
  return { state, mission, enemy };
}

test('all six original flora identities retain their sap profile on real hit and kill events', () => {
  const plants = r.ENEMY_V7_DEFINITIONS.filter(enemy => enemy.category === 'flora');
  assert.equal(plants.length, 6);
  for (const plant of plants) for (const reducedGore of [false, true]) {
    const f = fixture(plant.id, reducedGore);
    r.damageEnemy(f.state, f.mission, f.enemy, 5, 'melee');
    assert.equal(f.enemy.health, 95);
    assert.ok(f.state.goreParticles.length > 0);
    assert.ok(f.state.goreParticles.every(particle => particle.fluid === 'flora' && particle.glow === 0), plant.id);
    if (reducedGore) assert.ok(f.state.goreParticles.length <= 3);
    f.state.goreParticles = [];
    r.damageEnemy(f.state, f.mission, f.enemy, 95, 'weapon');
    assert.equal(f.enemy.alive, false);
    assert.ok(f.state.goreParticles.every(particle => particle.fluid === 'flora' && particle.glow === 0), `${plant.id} kill`);
    if (reducedGore) assert.ok(f.state.goreParticles.length <= 6);
  }
});

test('the legacy fallback retains the newer flora, human, synthetic, Xenomorph and mechanical routes', () => {
  const plant = r.ECOLOGY_V8_ENEMIES.find(enemy => enemy.category === 'flora');
  assert.ok(plant);
  for (const [archetype, expected] of [[plant.id, 'flora'], ['colonial-marine', 'human'],
    ['weyland-synth', 'synthetic'], ['xeno-drone', 'xenomorph'], ['bad-blood-duelist', 'yautja'],
    ['ancient-guardian', 'mechanical']]) {
    const f = fixture(archetype);
    r.damageEnemy(f.state, f.mission, f.enemy, 5, 'melee');
    assert.equal(f.enemy.health, 95);
    if (expected === 'mechanical') assert.equal(f.state.goreParticles.length, 0);
    else {
      assert.ok(f.state.goreParticles.length > 0);
      assert.ok(f.state.goreParticles.every(particle => particle.fluid === expected), archetype);
      assert.ok(f.state.goreParticles.every(particle => (particle.glow > 0) === (expected === 'yautja')), archetype);
    }
  }
});

test('the six V7 plants keep a vegetation signature while alive and after their real defeat', () => {
  for (const plant of r.ENEMY_V7_DEFINITIONS.filter(enemy => enemy.category === 'flora')) {
    const f = fixture(plant.id);
    const living = r.enemyVisionSignature(f.enemy, f.state.elapsed);
    assert.equal(living.material, 'vegetation', plant.id);
    assert.equal(living.alive, true);
    r.damageEnemy(f.state, f.mission, f.enemy, 100, 'melee');
    const defeated = r.enemyVisionSignature(f.enemy, f.state.elapsed + 2, f.enemy.riteDefeatedAt);
    assert.equal(defeated.material, 'vegetation', plant.id);
    assert.equal(defeated.alive, false);
    assert.equal(defeated.deadFor, 2);
    assert.ok(f.state.goreParticles.every(particle => particle.fluid === 'flora'),
      'the body and its emitted sap retain the same source identity');
  }
});
