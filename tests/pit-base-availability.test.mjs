import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/systems/pitDlcCatalogue";',
    'export * from "./app/game/systems/pitWebPackInstall";',
    'export * from "./app/game/systems/pitDlcRuntime";',
    'export * from "./app/game/systems/pitRosterExpansion";',
  ].join('\n'), resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const pit = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const base = pit.PIT_BASE_VERSUS_FIGHTER_IDS;
const optional = pit.PIT_OPTIONAL_DLC_PACKS;
const rivals = JSON.parse(await readFile('app/game/data/pitCampaignRivals.json', 'utf8'));
const aStage = pack => pack.stageIds[0];

function assertBasePlayable() {
  for (const id of base) {
    const stage = rivals.find(rival => rival.id === id).stageId;
    assert.equal(pit.getPitDlcPack(id), undefined);
    const opponent = pit.defaultPitOpponent(id);
    assert(base.includes(opponent) && opponent !== id);
    assert.equal(pit.isPitDlcFighterAvailable(id), true);
    assert.equal(pit.isPitDlcArenaAvailable(stage), true);
    assert.equal(pit.pitEntriesNeedDlcScan([id, opponent], [stage, 'the-pit']), false);
    assert.equal(pit.getPitDlcBlockReason([id, opponent], [stage, 'the-pit']), null);
  }
}

test('base duels and their sectors remain available before a scan, after failure and with zero DLC', async () => {
  assert.equal(base.length, 30);
  assert.equal(new Set([...base, ...optional.map(item => item.fighterId)]).size, pit.PIT_VERSUS_FIGHTER_IDS.length);
  assert.deepEqual(pit.PIT_ORDERED_VERSUS_FIGHTER_IDS.slice(0, base.length), base);
  assertBasePlayable();
  const failed = await pit.refreshPitDlc(async () => { throw Error('offline'); });
  assert.equal(failed.phase, 'error');
  assertBasePlayable();
  const calls = [];
  const none = await pit.refreshPitDlc(async url => {
    calls.push(url); return Response.json({ schemaVersion: 1, packs: [] });
  });
  assert.equal(none.phase, 'ready');
  assert.deepEqual(calls, ['/game/dlc/the-pit/status.json']);
  assertBasePlayable();
  for (const pack of optional) {
    assert.equal(pit.isPitDlcFighterAvailable(pack.fighterId), false);
    assert.equal(pit.isPitDlcArenaAvailable(aStage(pack)), false);
    assert.ok(pit.getPitDlcBlockReason([base[0], pack.fighterId], [aStage(pack)]));
  }
});

test('the browser rescans an opted-in pack while disregarding legacy status entries for the base roster', async t => {
  const receipts = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    location: { protocol: 'https:' },
    localStorage: { getItem: key => receipts.get(key) ?? null, setItem: (key, value) => receipts.set(key, value) },
  } });
  t.after(() => previous ? Object.defineProperty(globalThis, 'window', previous) : Reflect.deleteProperty(globalThis, 'window'));
  const pack = pit.getPitDlcPack('user-ahab');
  await pit.installPitWebPack(pack, async url => new Response(await readFile('public' + decodeURIComponent(url))));
  const manifest = await readFile('public/game/dlc/the-pit/' + pack.id + '/manifest.json');
  const listed = [...base.map(id => 'pit-' + id), pack.id].map(id => ({ id, status: 'installed' }));
  const calls = [];
  await pit.refreshPitDlc(async url => {
    calls.push(url);
    return url.endsWith('/status.json') ? Response.json({schemaVersion: 1, packs: listed}) : new Response(manifest);
  });
  assert.deepEqual(calls, ['/game/dlc/the-pit/status.json', '/game/dlc/the-pit/' + pack.id + '/manifest.json']);
  assert(pit.isPitDlcFighterAvailable(pack.fighterId));
  assert.equal(pit.getPitDlcBlockReason([base[0], pack.fighterId], [aStage(pack)]), null);
  assertBasePlayable();
});
