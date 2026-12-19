// Lot AD · les valeurs des boss « pas encore jouées » (islesStoryBossSimV2.ts) : chaque boss du jeu qui tourne sur le moteur
// islesBossV1 (Kost, Hale, Hale's Pride, le major Petrov du siège, Mara la Grise) est joué `seeds` fois par trois chasseurs
// réglés dans la donnée (`bossSim.profiles` : adroit, imprudent, maladroit). Un boss doit pouvoir être battu par le premier et
// perdu par le dernier, dans des bornes de durée et de dégâts écrites dans `bossSim.bounds`.
// Doc : docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md, § 3.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesStoryBossSimV2";
export {islesStoryBossRulesV2} from "./app/game/isles/islesStoryHuntV2";
export {islesSiegeBossRulesV1} from "./app/game/isles/islesSiegeIronhookV1";
export {islesGrayhavenBossRulesV1} from "./app/game/isles/islesGrayhavenCampaignV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const STORY = json('islesStoryV2'), SIM = STORY.bossSim, BOUNDS = SIM.bounds, SIEGE = json('islesSiegeIronhookV1'), GRAY = json('islesGrayhavenCampaignV1');
// Les mêmes règles que le jeu compose (IslesModeV1.tsx) : l'arc Hale, la proie décisive, le major du siège (seul), Mara.
const BOSSES = S.islesGrayhavenBossRulesV1(S.islesStoryBossRulesV2(S.islesSiegeBossRulesV1(json('islesBossesV1'), SIEGE, 1), STORY), GRAY);
const IDS = Object.keys(BOSSES.bosses);
const report = (id, profile) => S.simulateIslesStoryBossV2(BOSSES, SIM, id, profile);
const percent = value => Math.round(value * 100) + ' %';
const line = r => r.boss + ' / ' + r.profile + ' : ' + percent(r.winRate) + ' gagnés, ' + Math.round(r.meanSeconds) + ' s, ' + percent(r.meanDamageShare) + ' de la vie';

test('les bornes et les trois chasseurs sont dans la donnée ; tous les boss du moteur sont joués', () => {
  for (const key of ['skilledProfile', 'clumsyProfile']) assert.ok(SIM.profiles[BOUNDS[key]], key);
  assert.equal(BOUNDS.skilledProfile, SIM.criteria.beatable.profile, 'le chasseur adroit est celui du critère « battable »');
  assert.ok(BOUNDS.skilledMinSeconds > 0 && BOUNDS.skilledMinSeconds < BOUNDS.skilledMaxSeconds && BOUNDS.skilledMaxSeconds < SIM.maxSeconds);
  assert.ok(BOUNDS.skilledMinDamageShare > 0 && BOUNDS.skilledMinDamageShare < BOUNDS.skilledMaxDamageShare && BOUNDS.skilledMaxDamageShare < 1);
  assert.ok(BOUNDS.clumsyMinLosses >= 1 && BOUNDS.clumsyMinLosses <= SIM.seeds);
  const clumsy = SIM.profiles[BOUNDS.clumsyProfile], careless = SIM.profiles[SIM.criteria.dangerous.carelessProfile];
  assert.ok(clumsy.strikeHitRate < careless.strikeHitRate && clumsy.plasmaHitRate < careless.plasmaHitRate, 'le maladroit touche moins que l’imprudent');
  assert.deepEqual([...BOUNDS.bosses].sort(), [...IDS].sort(), 'la liste de la donnée est celle des boss du moteur');
  for (const id of BOUNDS.bosses) assert.ok(BOSSES.bosses[id].phases.length > 0, id);
});

for (const id of IDS) {
  test(id + ' : gagnable par un chasseur adroit, dans des bornes de durée et de dégâts', () => {
    const skilled = report(id, BOUNDS.skilledProfile);
    assert.equal(skilled.timeouts, 0, line(skilled) + ' : aucun combat sans fin');
    assert.ok(skilled.winRate >= SIM.criteria.beatable.minWinRate, line(skilled) + ' (seuil ' + percent(SIM.criteria.beatable.minWinRate) + ')');
    assert.ok(skilled.meanSeconds >= BOUNDS.skilledMinSeconds, line(skilled) + ' : un combat plus court que ' + BOUNDS.skilledMinSeconds + ' s n’en est pas un');
    assert.ok(skilled.meanSeconds <= BOUNDS.skilledMaxSeconds, line(skilled) + ' : plus long que ' + BOUNDS.skilledMaxSeconds + ' s');
    assert.ok(skilled.meanDamageShare >= BOUNDS.skilledMinDamageShare, line(skilled) + ' : le boss ne blesse pas assez');
    assert.ok(skilled.meanDamageShare <= BOUNDS.skilledMaxDamageShare, line(skilled) + ' : même bien joué, le combat coûte trop');
  });

  test(id + ' : perdable — le chasseur maladroit y tombe, et y laisse plus que les autres', () => {
    const skilled = report(id, BOUNDS.skilledProfile), careless = report(id, SIM.criteria.dangerous.carelessProfile), clumsy = report(id, BOUNDS.clumsyProfile);
    assert.equal(clumsy.timeouts + careless.timeouts, 0);
    assert.ok(clumsy.losses >= BOUNDS.clumsyMinLosses, line(clumsy) + ' : personne ne perd ce combat');
    assert.ok(clumsy.wins <= skilled.wins && clumsy.wins <= careless.wins, 'viser mal ne fait pas gagner plus souvent');
    assert.ok(clumsy.meanDamageShare > careless.meanDamageShare && careless.meanDamageShare > skilled.meanDamageShare, [line(skilled), line(careless), line(clumsy)].join(' ; '));
    assert.equal(clumsy.lowestHealth, 0);
  });
}

test('le combat le plus dur est celui de Hale, à la fin de l’arc ; le rejouer donne les mêmes nombres', () => {
  const rates = Object.fromEntries(IDS.map(id => [id, report(id, BOUNDS.clumsyProfile).winRate]));
  for (const id of IDS) if (id !== 'hale') assert.ok(rates.hale < rates[id], 'Hale (' + percent(rates.hale) + ') reste plus dur que ' + id + ' (' + percent(rates[id]) + ')');
  for (const id of IDS) assert.deepEqual(report(id, BOUNDS.clumsyProfile), report(id, BOUNDS.clumsyProfile), id);
});
