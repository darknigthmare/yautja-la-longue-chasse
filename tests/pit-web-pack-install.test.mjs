import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { build } from 'esbuild';

const bundled = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    'export * from "./app/game/systems/pitWebPackInstall";',
    'export * from "./app/game/systems/pitDlcCatalogue";',
    'export * from "./app/game/systems/pitDlcRuntime";',
  ].join('\n') }, bundle: true, platform: 'node', format: 'esm', write: false,
});
const pit = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const [ahab, albino] = ['user-ahab', 'user-albino'].map(id => pit.getPitDlcPack(id));
const hosted = async url => new Response(await readFile('public' + decodeURIComponent(url)));

function browser(t, protocol = 'https:') {
  const receipts = new Map();
  const store = { getItem: key => receipts.get(key) ?? null, setItem: (key, val) => receipts.set(key, val) };
  t.mock.method(globalThis, 'fetch', hosted);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const window = { location: { protocol }, localStorage: store };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window });
  t.after(() => descriptor ? Object.defineProperty(globalThis, 'window', descriptor) : Reflect.deleteProperty(globalThis, 'window'));
  return { receipts, store, window };
}

test('hosting and receipt are independent; installation checks each real asset, persists and can be removed', async t => {
  const { receipts, store } = browser(t);
  assert.equal(pit.readInstalledWebPackIds().size, 0);
  const manifest = await (await hosted('/game/dlc/the-pit/' + ahab.id + '/manifest.json')).json();
  const calls = [];
  const fetcher = async url => { calls.push(url); return hosted(url); };
  await pit.installPitWebPack(ahab, fetcher);
  assert.deepEqual(calls, ['manifest.json', ...manifest.files.map(file => file.path)].map(path => '/game/dlc/the-pit/' + ahab.id + '/' + path));
  assert.equal(receipts.size, 1);
  const [key, receipt] = [...receipts][0];
  assert.equal(receipt, ahab.manifestSha256);
  assert.deepEqual([...pit.readInstalledWebPackIds()], [ahab.id]);
  assert(pit.isPitWebPackStorageKey(key) && pit.isPitWebPackStorageKey(null));
  assert(!pit.isPitWebPackStorageKey('campaign.save'));
  await pit.removePitWebPack(ahab);
  assert.equal(pit.readInstalledWebPackIds().size, 0);
  await pit.installPitWebPack(ahab, hosted);
  store.setItem(key, 'older-version-sha');
  assert.equal(pit.readInstalledWebPackIds().size, 0);
});

test('a corrupt manifest, response failure, truncated or altered asset never grants a receipt', async t => {
  const { receipts } = browser(t);
  for (const path of ['manifest.json', 'assets/roster-icon.webp']) {
    const corrupt = async url => {
      const response = await hosted(url);
      if (!url.endsWith(path)) return response;
      const bytes = Buffer.from(await response.arrayBuffer());
      bytes[0] ^= 1;
      return new Response(bytes);
    };
    await assert.rejects(pit.installPitWebPack(ahab, corrupt), /SHA-256/);
  }
  await assert.rejects(pit.installPitWebPack(ahab, async url => url.endsWith('.webp') ? new Response('x') : hosted(url)), /taille/);
  await assert.rejects(pit.installPitWebPack(ahab, async () => new Response('', {status: 404})), /télécharger/);
  assert.equal(receipts.size, 0);
});

test('a delayed first installation cannot restore a removed pack; concurrent independent packs keep both receipts', async t => {
  browser(t);
  const entered = Promise.withResolvers(), resume = Promise.withResolvers();
  const inFlight = pit.installPitWebPack(ahab, async url => {
    if (url.endsWith('.webp')) { entered.resolve(); await resume.promise; }
    return hosted(url);
  });
  await entered.promise;
  await pit.removePitWebPack(ahab);
  resume.resolve();
  await assert.rejects(inFlight, /annulée/);
  assert.equal(pit.readInstalledWebPackIds().size, 0);
  await Promise.all([pit.installPitWebPack(ahab, hosted), pit.installPitWebPack(albino, hosted)]);
  assert.deepEqual(pit.readInstalledWebPackIds(), new Set([ahab.id, albino.id]));
  await pit.removePitWebPack(ahab);
  assert.deepEqual(pit.readInstalledWebPackIds(), new Set([albino.id]));
});

test('storage write failures keep the last durable choices; unavailable storage and Electron grant no web receipts', async t => {
  const { store, window } = browser(t);
  await pit.installPitWebPack(ahab, hosted);
  const fail = t.mock.method(store, 'setItem', () => { throw new Error('quota'); });
  await assert.rejects(pit.removePitWebPack(ahab), /quota/);
  await assert.rejects(pit.installPitWebPack(albino, hosted), /quota/);
  assert.deepEqual(pit.readInstalledWebPackIds(), new Set([ahab.id]));
  fail.mock.restore();
  window.location.protocol = 'yautja:';
  assert.equal(pit.readInstalledWebPackIds().size, 0);
  await assert.rejects(pit.installPitWebPack(ahab, hosted), /indisponible/);
  window.location.protocol = 'https:';
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
  assert.equal(pit.readInstalledWebPackIds().size, 0);
  await assert.rejects(pit.removePitWebPack(albino), /indisponible/);
});

test('a fresh browser retains the native campaign roster with every optional pack hosted; an opt-in opens only its fighter and sector', async t => {
  browser(t);
  const snapshot = await pit.refreshPitDlc(hosted);
  assert.equal(snapshot.phase, 'ready');
  for (const fighter of pit.PIT_BASE_VERSUS_FIGHTER_IDS) assert(pit.isPitDlcFighterAvailable(fighter));
  for (const pack of pit.PIT_OPTIONAL_DLC_PACKS) assert(!pit.isPitDlcFighterAvailable(pack.fighterId));
  const native = { id: "pit-" + pit.PIT_BASE_VERSUS_FIGHTER_IDS[0] };
  await assert.rejects(pit.installPitWebPack(native, hosted), /optionnel/);
  await pit.installPitWebPack(ahab, hosted);
  await pit.refreshPitDlc(hosted);
  assert(pit.isPitDlcFighterAvailable(ahab.fighterId));
  assert(pit.isPitDlcArenaAvailable(ahab.stageIds[0]));
  assert(!pit.isPitDlcFighterAvailable(albino.fighterId));
  await pit.removePitWebPack(ahab);
  await pit.refreshPitDlc(hosted);
  assert(!pit.isPitDlcFighterAvailable(ahab.fighterId));
  assert(!pit.isPitDlcArenaAvailable(ahab.stageIds[0]));
});
