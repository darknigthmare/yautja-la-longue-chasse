import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({
  stdin: { contents: `export * from "./app/game/youthNativeSupplementArt"; export {preloadSceneImagesV94} from "./app/game/systems/nativeImagePreloadV94"; export {loadTempleArtV70, TEMPLE_DRONE_V70} from "./app/game/firstHuntSoloV70Rendering"; export {loadTrainingArtV90} from "./app/game/firstHuntSoloV90Rendering";`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
});
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

async function fixture(run, decode = async () => {}) {
  const prior = globalThis.Image, created = [];
  class ImageFixture {
    naturalWidth = 10000; naturalHeight = 10000; decoding = '';
    width = 10000; height = 10000; _src = ''; onload = null; onerror = null;
    constructor() { created.push(this); }
    set src(value) {
      this._src = value;
      if (value.includes('temple-modules.png')) {
        this.naturalWidth = this.width = 1536; this.naturalHeight = this.height = 1024;
      }
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
    decode() { return decode(this); }
    removeAttribute() { this.detached = true; this._src = ''; }
  }
  globalThis.Image = ImageFixture;
  try { await run(created); }
  finally { globalThis.Image = prior; }
}
const bank = () => ({ manifest: { retained: true }, images: new Map([['/game/existing.png', { retained: true }]]) });

test('scene supplement publishes only the exact decoded originals and leaves its owner bank intact', () => fixture(async created => {
  const original = bank(), sources = [{ src: '/game/new.png' }, { src: '/game/new.png' }];
  const output = await api.loadYouthNativeSupplementArt(original, sources);
  assert.notEqual(output.images, original.images);
  assert.equal(output.manifest, original.manifest);
  assert.equal(created.length, 1);
  assert.equal(output.images.get('/game/new.png'), created[0]);
  assert.equal(output.images.get('/game/existing.png'), original.images.get('/game/existing.png'));
  assert.deepEqual([...original.images.keys()], ['/game/existing.png']);
  assert.deepEqual(sources, [{ src: '/game/new.png' }, { src: '/game/new.png' }]);
}));

test('a supplement enforces measured atlas dimensions before admission', () => fixture(async () => {
  const original = bank();
  await assert.rejects(api.loadYouthNativeSupplementArt(original, [
    { src: '/game/measured.png', sourceWidth: 1024, sourceHeight: 1536 },
  ]), /Dimensions/);
  assert.equal(original.images.size, 1);
}));

test('decode rejection and empty decoded pixels refuse the supplementary bank', async () => {
  await fixture(async () => {
    await assert.rejects(api.loadYouthNativeSupplementArt(bank(), [{ src: '/game/broken.png' }]), /décoder/);
  }, async () => { throw new Error('bad PNG'); });
  await fixture(async () => {
    await assert.rejects(api.loadYouthNativeSupplementArt(bank(), [{ src: '/game/empty.png' }]), /Dimensions/);
  }, async image => { image.naturalWidth = 0; });
});

test('a stalled decoder expires and releases the pending original', () => fixture(async created => {
  await assert.rejects(api.loadYouthNativeSupplementArt(bank(), [{ src: '/game/stalled.png' }], { timeoutMs: 15 }), /Délai/);
  assert.equal(created[0].detached, true);
}, () => new Promise(() => {})));

test('a late decode after cancellation never reaches the consumer image bank', async () => {
 let complete;
 await fixture(async created => {
  const reports = [], decoded = [];
  const request = api.preloadSceneImagesV94({
    urls: ['/game/cancelled.png'],
    onDecoded: (...args) => decoded.push(args),
    onProgress: report => reports.push(report),
  });
  request.cancel();
  await request.done;
  complete();
  await Promise.resolve();
  assert.equal(created[0].detached, true);
  assert.equal(decoded.length, 0);
  assert.deepEqual(reports, [{ ready: false, error: null, loaded: 0, total: 1 }]);
}, () => new Promise(resolve => { complete = resolve; }));
});

test('a fresh supplementary attempt recovers without inheriting the failed bank', () => fixture(async () => {
  const original = bank();
  await assert.rejects(api.loadYouthNativeSupplementArt(original, [{ src: '/game/retry.png', sourceWidth: 1, sourceHeight: 1 }]), /Dimensions/);
  const retry = await api.loadYouthNativeSupplementArt(original, [{ src: '/game/retry.png' }]);
  assert.equal(retry.images.size, 2);
  assert.equal(original.images.size, 1);
}));

test('contradictory or partial source metadata fails before requesting pixels', () => fixture(async created => {
  await assert.rejects(api.loadYouthNativeSupplementArt(bank(), [{ src: '/game/x.png', sourceWidth: 1 }]), /invalides/);
  await assert.rejects(api.loadYouthNativeSupplementArt(bank(), [
    { src: '/game/x.png', sourceWidth: 1, sourceHeight: 1 }, { src: '/game/x.png' },
  ]), /contradictoires/);
  assert.equal(created.length, 0);
}));

test('actual temple and triad callers share verified additional images without rewriting URLs', () => fixture(async created => {
  const temple = await api.loadTempleArtV70(true, true, true);
  for (const suffix of ['temple-modules.png', 'xeno-drone-sheet.png', 'rifle-soldier.png', '025_oeuf_ferme.png',
    '026_oeuf_ouvert.png', '058_facehugger.png', '059_matriarche_intacte.png']) {
    const src = [...temple.images.keys()].find(src => src.endsWith(suffix));
    assert.ok(src, suffix);
    assert.ok(created.includes(temple.images.get(src)), 'bank contains its decoded image: ' + suffix);
  }
  const training = await api.loadTrainingArtV90();
  assert.ok(training.images.has(api.TEMPLE_DRONE_V70));
  assert.ok([...training.images.keys()].some(src => src.endsWith('temple-modules.png')));
}));

test('the actual temple loader refuses a native drone that cannot be decoded', () => fixture(async () => {
  await assert.rejects(api.loadTempleArtV70(), /xeno-drone-sheet/);
}, async image => { if (image.src.endsWith('xeno-drone-sheet.png')) throw new Error('invalid native pixels'); }));

test('optional signal art remains optional while sharing the bounded decoder', () => fixture(async () => {
  const original = bank();
  const output = await api.loadYouthNativeSupplementArt(original, [{ src: '/game/required.png' }], {
    optionalSources: [{ src: '/game/optional.png' }], timeoutMs: 15,
  });
  assert.ok(output.images.has('/game/required.png'));
  assert.equal(output.images.has('/game/optional.png'), false);
  assert.equal(original.images.size, 1);
}, image => image.src.endsWith('/optional.png') ? new Promise(() => {}) : Promise.resolve()));
