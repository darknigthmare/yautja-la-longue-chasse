import assert from 'node:assert/strict';
import { apprenticeTrialQaV5 } from './apprentice-trial-v5-fixture.mjs';

export const SUCCESSION_MODULES_V6 = [
  'app/game/systems/successionV6.ts', 'app/game/systems/heritageV152.ts',
  'app/game/systems/lifePathsV1.ts', 'app/game/systems/hardcoreV155.ts', 'app/game/systems/blackGodV162.ts',
  'app/game/SuccessionReviewPanelV6.tsx', 'app/game/LifeMemoryV2.tsx',
];
export const successionQaV6 = options => apprenticeTrialQaV5({ ...options,
  modules: [...SUCCESSION_MODULES_V6, ...(options?.modules ?? [])] });

/** Career rank and eligibility are admitted unit-test preconditions, using the
 * current production honor threshold so Elder survives save normalization.
 * No narrative rite is fabricated. Sealing, retirement, death and explicit
 * closure all use the current real reducers. */
export function successionFixturesV6(qa) {
  const saves = qa.load('app/game/save.ts'), heritage = qa.load('app/game/systems/heritageV152.ts');
  const life = qa.load('app/game/systems/lifePathsV1.ts'), hardcore = qa.load('app/game/systems/hardcoreV155.ts');
  const blackGod = qa.load('app/game/systems/blackGodV162.ts');
  const owner = '2026-12-01T10:00:00.000Z', sealedAt = '2026-12-02T10:00:00.000Z', closedAt = '2026-12-04T10:00:00.000Z';
  function elder() {
    const save = saves.defaultSave(owner);
    save.profile = { ...save.profile, rankId: 'elder', honor: saves.RANK_THRESHOLDS.elder, hunterName: 'Kha’ra' };
    save.appearance = { ...save.appearance, biomaskId: 'wolf' };
    return save;
  }
  function sealed(input = elder()) {
    const result = heritage.sealHeritageTestamentV152(input, { trigger: 'elder-retirement', weaponId: 'combistick' }, sealedAt);
    assert.equal(result.ok, true, result.reason);
    return { ...input, heritageV152: result.state };
  }
  function retired(input = sealed()) {
    const result = life.actLifePathV1(input, { type: 'retire', acknowledge: true, expectedRevision: input.lifePathsV1?.revision ?? 0 }, closedAt);
    assert.equal(result.ok, true, result.message);
    return { ...input, lifePathsV1: result.state };
  }
  function deathPending(input = elder()) {
    const save = { ...input, hardcoreV155: hardcore.createHardcoreStateV155(input.createdAt) };
    const result = hardcore.recordHardcoreDeathV155(save, 'jungle-vey', '2026-12-03T10:00:00.000Z');
    assert.equal(result.ok, true, result.reason);
    return { ...save, hardcoreV155: result.hardcore };
  }
  function deathClosed(input = deathPending()) {
    const result = hardcore.closeHardcoreChronicleV155(input, { weaponId: 'combistick', maskId: 'wolf' }, closedAt);
    assert.equal(result.ok, true, result.reason);
    return { ...input, hardcoreV155: result.hardcore, ...(result.heritage ? { heritageV152: result.heritage } : {}) };
  }
  function sacrificed(input = elder()) {
    // The completed Black God trial is an explicitly admitted precondition;
    // no new combat or canonical scene is asserted by this fixture.
    const save = { ...input, blackGodV162: { ...blackGod.emptyBlackGodV162(input.createdAt), victoryAt: '2026-12-03T10:00:00.000Z' } };
    const result = blackGod.sacrificeBlackGodV162(save, { weaponId: 'combistick', maskId: 'wolf', gesture: 'transmettre' }, closedAt);
    assert.equal(result.ok, true, result.reason);
    return { ...save, blackGodV162: result.state, ...(result.heritage ? { heritageV152: result.heritage } : {}) };
  }
  return { owner, sealedAt, closedAt, elder, sealed, retired, deathPending, deathClosed, sacrificed };
}
