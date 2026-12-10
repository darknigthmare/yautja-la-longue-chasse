import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from 'esbuild';
import { preparePitDlcPacks } from '../scripts/prepare-pit-dlc-packs.mjs';

const root = new URL('../', import.meta.url);
const catalogueBytes = await readFile(new URL('app/game/systems/pitDlcCatalogue.generated.json', root));
const catalogue = JSON.parse(catalogueBytes);
const recoveredPacks = catalogue.packs.filter(pack => pack.panorama && !pack.runtimeArenaId);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = await build({ stdin: { contents: [
  'export * from "./app/game/systems/pitDlcRuntime";',
  'export * from "./app/game/pitArenaRendering";',
  'export * from "./app/game/systems/pitCombat";',
  'export * from "./app/game/systems/pitCamera";',
].join('\n'), resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' });
const p = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('all recovered entries retain the archive bytes and the catalogue retains original objectives', async () => {
  const sourceMap = JSON.parse(await readFile(new URL('dlc/the-pit/source-map.json', root)));
  assert.equal(sourceMap.archive, 'THE_PIT_DLC_V1_18_PACKS.zip');
  assert.equal(sourceMap.files.length, 238);
  for (const file of sourceMap.files.filter(file => file.disposition !== 'existing-identical')) {
    const bytes = await readFile(new URL(file.repositoryPath, root));
    assert.equal(bytes.length, file.bytes, file.repositoryPath);
    assert.equal(hash(bytes), file.sha256, file.repositoryPath);
  }
  assert.equal(sourceMap.files.filter(file => file.disposition === 'existing-identical').length, 99);
  for (const pack of recoveredPacks) {
    const bytes = await readFile(new URL(`dlc/the-pit/packs/${pack.id}/manifest.json`, root));
    const original = JSON.parse(bytes);
    assert.equal(hash(bytes), pack.manifestSha256);
    assert.deepEqual(pack.challenges, original.content.challenges);
    assert.deepEqual(pack.stages, original.content.stages);
    const png = await readFile(new URL(`public/game/dlc/the-pit/${pack.id}/assets/stages/panorama.png`, root));
    const panorama = original.files.find(file => file.path === 'assets/stages/panorama.png');
    assert.equal(hash(png), panorama.sha256);
    assert.equal(png.length, panorama.size);
    assert.equal(png.readUInt32BE(16), pack.panorama.width);
    assert.equal(png.readUInt32BE(20), pack.panorama.height);
  }
});

test('preparation marks real, missing, and corrupt resources without leaving stale installed manifests', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'pit-dlc-recovery-'));
  const pack = recoveredPacks[0];
  const source = join(fixture, 'dlc/the-pit/packs', pack.id);
  const target = join(fixture, 'public/game/dlc/the-pit', pack.id);
  try {
    await mkdir(join(fixture, 'app/game/systems'), { recursive: true });
    await writeFile(join(fixture, 'app/game/systems/pitDlcCatalogue.generated.json'), catalogueBytes);
    const manifestBytes = await readFile(new URL(`dlc/the-pit/packs/${pack.id}/manifest.json`, root));
    const manifest = JSON.parse(manifestBytes);
    await mkdir(source, { recursive: true }); await writeFile(join(source, 'manifest.json'), manifestBytes);
    for (const entry of manifest.files.filter(entry => entry.path.startsWith('assets/data/') || entry.path === 'assets/stages/panorama.png')) {
      const base = entry.path === 'assets/stages/panorama.png' ? `public/game/dlc/the-pit/${pack.id}` : `dlc/the-pit/packs/${pack.id}`;
      const destination = join(entry.path === 'assets/stages/panorama.png' ? target : source, entry.path);
      await mkdir(join(destination, '..'), { recursive: true });
      await writeFile(destination, await readFile(new URL(`${base}/${entry.path}`, root)));
    }
    const laterPack = catalogue.packs.find(entry => entry.runtimeArenaId);
    const laterManifest = join(fixture, 'public/game/dlc/the-pit', laterPack.id, 'manifest.json');
    await mkdir(join(laterManifest, '..'), { recursive: true });
    await writeFile(laterManifest, 'native-manifest-preserved');
    let status = await preparePitDlcPacks(fixture);
    assert.equal(status.packs.length, recoveredPacks.length);
    assert.equal(await readFile(laterManifest, 'utf8'), 'native-manifest-preserved');
    assert.equal(status.packs.filter(pack => pack.status === 'installed').length, 1);
    assert.deepEqual(await readFile(join(target, 'manifest.json')), manifestBytes);
    await writeFile(join(target, 'assets/stages/panorama.png'), 'corrupt image');
    status = await preparePitDlcPacks(fixture);
    assert.equal(status.packs[0].status, 'invalid');
    await assert.rejects(readFile(join(target, 'manifest.json')), { code: 'ENOENT' });
    await rm(join(source, 'manifest.json'));
    assert.equal((await preparePitDlcPacks(fixture)).packs[0].status, 'missing');
  } finally { await rm(fixture, { recursive: true, force: true }); }
});

test('runtime verifies manifests and real panorama availability while leaving the included roster and stages alone', async () => {
  const pack = recoveredPacks[0];
  const manifest = await readFile(new URL(`dlc/the-pit/packs/${pack.id}/manifest.json`, root));
  const status = { schemaVersion: 1, gameId: catalogue.gameId, contentVersion: catalogue.contentVersion,
    packs: catalogue.packs.map(entry => ({ id: entry.id, status: entry.id === pack.id ? 'installed' : 'missing' })) };
  const calls = [];
  let corruptManifest = false, missingPanorama = false;
  const fetcher = async (url, options) => {
    calls.push([url, options.method]);
    if (url.endsWith('status.json')) return Response.json(status);
    if (url.endsWith('manifest.json')) return new Response(corruptManifest ? 'changed' : manifest);
    if (url.endsWith('panorama.png')) return new Response(null, { status: missingPanorama ? 404 : 200,
      headers: { 'content-length': String(JSON.parse(manifest).files.find(file => file.path === 'assets/stages/panorama.png').size) } });
    return new Response(null, { status: 404 });
  };
  await p.refreshPitDlc(fetcher);
  assert(p.isPitDlcPackAvailable(pack.id)); assert(p.isPitDlcArenaAvailable(pack.stageIds[1]));
  assert.equal(p.isPitDlcArenaAvailable('arena-dlc-tracker-01'), false);
  assert(p.isPitDlcArenaAvailable('the-pit'));
  assert(p.PIT_FIGHTERS['tracker']); assert(p.PIT_FIGHTERS['jungle-hunter']);
  assert.equal(p.getPitDlcBlockReason([], ['the-pit']), null);
  assert.match(p.getPitDlcBlockReason([], ['arena-dlc-tracker-01']), /Contenu indisponible/);
  assert.deepEqual(calls.map(call => call[1]), ['GET', 'GET', 'HEAD']);
  corruptManifest = true;
  assert.equal((await p.refreshPitDlc(fetcher)).packs[pack.id].status, 'invalid');
  corruptManifest = false; missingPanorama = true;
  assert.equal((await p.refreshPitDlc(fetcher)).packs[pack.id].status, 'missing');
  assert.equal(p.parsePitDlcStatus({ ...status, packs: [...status.packs, status.packs[0]] })[pack.id].status, 'missing');
  assert.throws(() => p.parsePitDlcStatus({ ...status, contentVersion: 'older' }));
  await p.refreshPitDlc(async () => new Response(null, { status: 404 }));
  assert.equal(p.getPitDlcSnapshot().phase, 'error');
  assert(p.isPitDlcArenaAvailable('the-pit'));
});

test('panorama loader validates source dimensions and two sectors draw distinct crops without extra layers', async () => {
  const pack = recoveredPacks[0], imageClass = globalThis.Image;
  let invalidSize = false;
  globalThis.Image = class {
    naturalWidth = invalidSize ? 1 : pack.panorama.width; naturalHeight = pack.panorama.height;
    set src(value) { if (value) queueMicrotask(() => this.onload?.()); }
  };
  try {
    const banks = await Promise.all(pack.stageIds.map(id => p.loadPitArenaArt(id)));
    const imageDraws = [];
    for (let i = 0; i < 2; i++) {
      const id = pack.stageIds[i], bank = banks[i];
      assert.equal(bank.unavailable, false); assert.equal(bank.failedPaths.size, 0); assert.equal(bank.images.size, 1);
      assert.deepEqual([...bank.requestedPaths], [`/game/dlc/the-pit/${pack.id}/assets/stages/panorama.png`]);
      const draws = [], context = { save() {}, restore() {}, fillRect() {}, translate() {}, scale() {}, drawImage(...args) { draws.push(args); } };
      const state = p.createPitCombatState('jungle-hunter', 'city-hunter', { arenaId: id });
      const camera = { arenaId: id, centerX: 480, centerY: 270, zoom: 1, shakeX: 0, shakeY: 0 };
      const report = p.drawPitArenaBackdrop(context, state, camera, bank);
      assert.deepEqual(report, { drawnPlanes: ['P0'], missingPaths: [] });
      assert(draws.every(args => args.slice(1).every(Number.isFinite)), 'no invalid canvas coordinates');
      imageDraws.push(draws);
    }
    assert.notEqual(imageDraws[0][0][1], imageDraws[1][0][1]);
    invalidSize = true;
    const broken = await p.loadPitArenaArt(pack.stageIds[0]);
    assert.equal(broken.images.size, 0); assert.equal(broken.failedPaths.size, 1);
  } finally { globalThis.Image = imageClass; }
});
