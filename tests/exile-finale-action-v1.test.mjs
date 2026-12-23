import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const bundle = await build({ stdin: { contents: `
export * from "./app/game/systems/exileFinaleActionV1";
export { normalizeHunterAppearanceV146 } from "./app/game/save";
export { USER_HUNTER_VARIANTS } from "./app/game/userHunterVariants";
`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' }).catch(() => build({ stdin: { contents: `
export * from "./app/game/systems/exileFinaleActionV1";
export { normalizeHunterAppearanceV146 } from "./app/game/save";
`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' }));
const A = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

for (const duel of ['chef', 'traque']) test(`${duel}: a valid hosted level that gives nothing and names its own adversary`, () => {
  const hunt = A.createExileDuelV1(duel);
  assert.deepEqual(hunt.errors, []);
  assert.equal(hunt.level.world.bossArena.width >= 640, true);
  assert.equal(hunt.level.world.extraction.x < hunt.level.world.width, true);
  assert.deepEqual(hunt.mission.baseRewards, { honor: 0, clanMarks: 0 });
  assert.equal(hunt.mission.objectives.every(o => o.honorBonus === 0) && hunt.mission.honorRules.every(r => r.bonus === 0 && r.violationPenalty === 0), true);
  assert.deepEqual(hunt.mission.boss.attacks.map(a => a.id), ['pariah-disc', 'pariah-plasma', 'pariah-combistick', 'pariah-purge'], 'the host engine keeps its attack ids');
  const text = JSON.stringify([hunt.mission.title, hunt.mission.briefing, hunt.mission.boss, hunt.mission.objectives.map(o => [o.label, o.description]), hunt.spec.debrief, hunt.level.text]);
  assert.doesNotMatch(text, /Paria|sanctuaire|Spiked|Lasershot|Armored|Viper/, 'neither the host place nor a franchise name reaches the player');
});

test('the adversaries wear their reference looks, in the save format of a hunter', () => {
  const chief = A.exileDuelLookV1('exile-finale-chef'), enforcer = A.exileDuelLookV1('exile-finale-traque');
  assert.equal(chief.userVariant.variantId, 'observations-spiked-tail'); assert.equal(enforcer.biomaskId, 'enforcer');
  for (const look of [chief, enforcer]) {
    const normal = A.normalizeHunterAppearanceV146(look);
    for (const key of Object.keys(look)) assert.deepEqual(normal[key], look[key], key);
  }
  assert.equal(A.exileDuelWeaponsV1('exile-finale-traque')[0], 'combistick', 'the lance is in hand');
  assert.equal(A.exileDuelLookV1('volcano'), null); assert.equal(A.exileDuelLookV1(undefined), null);
});

test('only a win, a death or a death left from its screen is recorded', () => {
  const dead = [{ id: 'hunt-failed' }];
  assert.equal(A.exileDuelOutcomeV1({ outcome: 'success', honorEvents: [] }), 'victoire');
  assert.equal(A.exileDuelOutcomeV1({ outcome: 'failed', honorEvents: dead }), 'defaite');
  assert.equal(A.exileDuelOutcomeV1({ outcome: 'abandoned', honorEvents: dead }), 'defaite');
  assert.equal(A.exileDuelOutcomeV1({ outcome: 'abandoned', honorEvents: [] }), null);
  assert.equal(A.exileDuelOutcomeV1(null), null);
});

test('the final duel cannot be replayed from its death screen', () => {
  const view = readFileSync('app/game/ExileFinaleV1.tsx', 'utf8');
  assert.match(view, /duel === "traque" \|\| !!save\.hardcoreV155/);
  assert.match(view, /hardcore=\{final\} onHardcoreDeath=\{\(\) => \{ write\("defaite"\); \}\}/);
});
