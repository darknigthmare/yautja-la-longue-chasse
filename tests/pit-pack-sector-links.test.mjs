import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const root = process.cwd();
const result = await build({
  stdin: { resolveDir: root, contents: [
    'export {default as Flow} from "./app/game/PitSelectionFlow";',
    'export * from "./app/game/systems/pitDlcRuntime";',
    'export * from "./app/game/systems/pitDlcCatalogue";',
    'export {createPitCombatState} from "./app/game/systems/pitCombat";',
    'export {createPitDlcChallengeSession} from "./app/game/systems/pitDlcChallenges";',
  ].join('\n') },
  bundle: true, packages: 'external', platform: 'node', format: 'cjs',
  write: false, jsx: 'automatic', logLevel: 'silent',
  plugins: [{ name: 'stage-screen', setup(b) {
    // Start at the arena screen after two confirmations on the real reducer.
    b.onResolve({ filter: /^\.\/systems\/pitSelectionFlow$/ }, () => ({ path: 'confirmed', namespace: 'fixture' }));
    b.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ resolveDir: root, contents: [
      'import {createPitSelectionState as initial, reducePitSelection} from "./app/game/systems/pitSelectionFlow";',
      'export * from "./app/game/systems/pitSelectionFlow";',
      'export const createPitSelectionState = () => [0,1].reduce(s => reducePitSelection(s, {type:"confirm",player:"p1",opponent:"p2"}), initial());',
    ].join('\n') }));
    b.onLoad({ filter: /usePitDlc\.ts$/ }, () => ({ resolveDir: root, contents: 'export {getPitDlcSnapshot as usePitDlc} from "./app/game/systems/pitDlcRuntime"' }));
    b.onLoad({ filter: /(?:PitStagePreview|PitDlcPackPanel|PitWorkbookAnimationViewerV100|PitDlcSilhouette|PitExtensionPortrait)\.tsx$/ },
      () => ({ contents: 'export default () => null; export const pitStageThumbnail = () => null;' }));
    b.onLoad({ filter: /\.css$/ }, () => ({ contents: 'export default {}', loader: 'js' }));
  }}],
});
const mod = { exports: {} };
compileFunction(result.outputFiles[0].text, ['module','exports','require'])(mod, mod.exports, createRequire(import.meta.url));
const p = mod.exports;

test('only eligible installed CPU sectors lead to the corresponding live challenge', async t => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', { configurable: true, value: { protocol: 'yautja:' } });
  t.after(() => prev ? Object.defineProperty(globalThis, 'location', prev) : Reflect.deleteProperty(globalThis, 'location'));
  const [base, rival] = p.PIT_BASE_VERSUS_FIGHTER_IDS;
  const [a, boss, other] = ['user-ahab','kok-warlord','stone-heart'].map(p.getPitDlcPack);
  const installedPackIds = [a.id, boss.id, other.id];
  async function scan(ids) {
    const s = await p.refreshPitDlc(async () => Response.json({schemaVersion:1, packs:ids.map(id => ({id, status:'installed'}))}));
    assert.equal(s.phase, 'ready');
  }
  await scan(installedPackIds);
  function check(playerId, opponentId, packs, options = {}) {
    const changes = [], buttons = [];
    const props = {playerId, opponentId, arenaId:'the-pit', mode:'cpu', imposed:false, locked:false, eventOnly:false,
      playerVariantId:null, opponentVariantId:null, playerPreview:null, opponentPreview:null,
      onArenaChange: id => changes.push(id), onLaunch: () => assert.fail('no auto-launch'), ...options};
    function Probe() {
      const tree = p.Flow.render(props, null);
      function visit(n) {
        if (Array.isArray(n)) return n.forEach(visit);
        if (!n?.props) return;
        if (n.type === 'button' && n.props['data-pit-pack-sector']) buttons.push(n.props);
        visit(n.props.children);
      }
      visit(tree);
      return tree;
    }
    const html = renderToStaticMarkup(createElement(Probe));
    assert.match(html, /data-pit-selection-step="stage"/);
    const expected = packs.flatMap(pack => pack.stageIds).sort();
    assert.deepEqual([...html.matchAll(/data-pit-pack-sector="([^"]+)"/g)].map(m=>m[1]).sort(), expected);
    for (const button of buttons) {
      const arenaId = button['data-pit-pack-sector'];
      assert(!button.disabled);
      button.onClick();
      const session = p.createPitDlcChallengeSession(p.createPitCombatState(playerId, opponentId, {arenaId}), {
        mode:'cpu', playerSlot:0, installedPackIds, ownerSaveCreatedAt:'2026-09-20T12:00:00.000Z', resultId:'pit-dlc-result-1'
      });
      assert.equal(session?.packId, p.getPitDlcStagePack(arenaId).id, arenaId);
    }
    assert.deepEqual(changes.sort(), expected);
  }
  check(a.fighterId, base, [a]);
  check(base, a.fighterId, []);
  check(base, boss.fighterId, [boss]);
  check(base, other.fighterId, [other]);
  check(a.fighterId, boss.fighterId, [a,boss]);
  check(boss.fighterId, base, []);
  check(base, rival, []);
  for (const mode of ['local','training','arcade','circuit','descent']) check(a.fighterId, base, [], {mode});
  check(a.fighterId, base, [], {imposed:true});
  check(a.fighterId, base, [], {personalOption:{selected:true,available:true,name:"Anonyme"}});
  await scan([]);
  check(a.fighterId, base, []);
  check(base, boss.fighterId, []);
});
