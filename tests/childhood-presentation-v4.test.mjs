import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';

const bundle = await build({ stdin: { contents: `
export * from './app/game/nurserySceneArtV4';
export * from './app/game/systems/childhoodGestureV4';
export * from './app/game/systems/childhoodChaptersV3';
export * from './app/game/systems/birthClansV2';
export * from './app/game/trainingActorArtV214';
`, loader: 'ts', resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const manifest = api.trainingNurseryArtV214('classic-balanced'), youth = api.trainingYouthArtV214('classic-balanced').actors.player;
const dimensions = new Map();
for (const src of api.nurserySceneArtSourcesV4(manifest, youth, 'complete')) {
  const { width, height } = await sharp(`public${src}`).metadata(); dimensions.set(src, { width, height });
}
function images(auto = true) {
  const old = globalThis.Image, instances = [];
  class ImageFixture {
    onload = null; onerror = null; width = 0; height = 0; naturalWidth = 0; naturalHeight = 0; current = '';
    constructor() { instances.push(this); }
    set src(value) { this.current = value; const size = dimensions.get(value); if (size) {
      this.width = this.naturalWidth = size.width; this.height = this.naturalHeight = size.height;
      if (auto) queueMicrotask(() => this.onload?.());
    } }
    get src() { return this.current; }
    async decode() {}
  }
  globalThis.Image = ImageFixture;
  return { instances, restore: () => { globalThis.Image = old; } };
}

test('foyer loads the four actual child atlases and guide, deferring every duel/adult source', async () => {
  const loader = images();
  try {
    const bank = await api.loadNurserySceneArtV4(manifest, youth, 'foyer');
    assert.equal(loader.instances.length, 5); assert.equal(bank.images.size, 5);
    assert.equal(bank.continuityHallV72, undefined); assert.equal(bank.ceremonyPlayer, undefined);
    assert(!bank.images.has(manifest.scenes.arena.src)); assert(!bank.images.has(manifest.blade.src));
    for (const actor of Object.values(manifest.actors)) for (const atlas of Object.values(actor)) assert(bank.images.has(atlas.src));
    const bytes = sources => sources.reduce((sum, src) => { const size = dimensions.get(src); return sum + size.width * size.height * 4; }, 0);
    assert(bytes([...bank.images.keys()]) < bytes(api.nurserySceneArtSourcesV4(manifest, youth, 'complete')) * .45);
  } finally { loader.restore(); }
});

test('a later or legacy complete scene still receives the original child and adult drawings', async () => {
  const loader = images();
  try {
    const bank = await api.loadNurserySceneArtV4(manifest, youth, 'complete');
    assert(bank.continuityHallV72.naturalWidth >= 960); assert(bank.continuityCorridorV72.naturalWidth >= 960);
    assert.equal(bank.ceremonyPlayer, youth); assert(bank.images.has(manifest.scenes.arena.src));
    assert(bank.images.has(youth.left.src)); assert(bank.images.has(youth.right.src));
    assert.equal(bank.images.size, api.nurserySceneArtSourcesV4(manifest, youth, 'complete').length);
  } finally { loader.restore(); }
});

test('unmount aborts every pending source and late load events cannot settle the obsolete bank', async () => {
  const loader = images(false), controller = new AbortController();
  try {
    const loading = api.loadNurserySceneArtV4(manifest, youth, 'foyer', controller.signal);
    assert.equal(loader.instances.length, 5);
    const lateEvents = loader.instances.map(image => image.onload);
    controller.abort(); await assert.rejects(loading, { name: 'AbortError' });
    assert(loader.instances.every(image => image.src === '' && image.onload === null && image.onerror === null));
    await Promise.all(lateEvents.map(callback => callback()));
    assert(loader.instances.every(image => image.src === '' && image.onload === null));
  } finally { loader.restore(); }
});

test('an accepted spatial observation uses a real kneeling cell, freezes on pause, and changes no save data', () => {
  const identity = api.birthClanIdentityV2('O1', { bodyMorphId: 'classic', morphologyProfileIdV185: 'classic-jungle-screen' });
  let state = api.createChildhoodChaptersV3();
  for (const action of ['begin', 'right', 'right']) state = api.actChildhoodChaptersV3(identity, state, action);
  const before = api.replayChildhoodChaptersV3(identity, state), next = api.actChildhoodChaptersV3(identity, state, 'observe'); assert(next);
  const after = api.replayChildhoodChaptersV3(identity, next), snapshot = JSON.stringify(next);
  let gesture = api.childhoodGestureForCommandV4(api.childhoodSceneV3(identity, before), before, after, 'observe');
  const atlas = manifest.actors.player.right;
  assert.equal(api.childhoodActorFrameV4(atlas, gesture, false, 0, false, false), atlas.clips.ko.frames[0]);
  assert.equal(api.advanceChildhoodGestureV4(gesture, 3, true, true), gesture);
  assert.equal(api.advanceChildhoodGestureV4(gesture, 3, false, false), gesture, 'Do not kneel before reaching the observed appui');
  for (let frame = 0; frame < 60; frame++) gesture = api.advanceChildhoodGestureV4(gesture, 1, false, true);
  assert.equal(gesture, null); assert.equal(JSON.stringify(next), snapshot);
  assert.deepEqual(api.replayChildhoodChaptersV3(identity, JSON.parse(snapshot)), after);
});

test('a received signal shows the sender, recipient and departure in order; reduced motion avoids interpolation', () => {
  const gesture = { kind: 'signal', sceneId: 'test', task: 1, age: 0, duration: 60, partnerReceived: true, carryingBefore: false, carryingAfter: false };
  const atlas = manifest.actors.player.left;
  assert.equal(api.childhoodPartnerMayMoveV4(gesture, false), false);
  assert.notEqual(api.childhoodActorFrameV4(atlas, gesture, false, 0, false, false, true), atlas.clips.ready.frames[1]);
  const answer = { ...gesture, age: 20 };
  assert.equal(api.childhoodActorFrameV4(atlas, answer, false, 20, false, false), atlas.clips.ready.frames[1]);
  assert.equal(api.childhoodActorFrameV4(atlas, answer, false, 20, false, false, true), atlas.clips.ready.frames[1]);
  assert.equal(api.childhoodPartnerMayMoveV4(answer, false), false);
  assert.equal(api.childhoodPartnerMayMoveV4({ ...gesture, age: 30 }, false), true);
  assert.equal(api.childhoodPartnerMayMoveV4(gesture, true), true);
  assert.equal(api.childhoodActorFrameV4(atlas, gesture, true, 90, true, false), atlas.clips.ready.frames[1]);
});

test('a carried item is visibly set down for rest and returned to the hand, with no second item on delivery', () => {
  const hand = { x: 200, y: 120 }, ground = { x: 180, y: 180 };
  const rest = { kind: 'rest', age: 0, duration: 66, carryingBefore: true, carryingAfter: true };
  assert.deepEqual(api.childhoodCargoPositionV4(rest, true, hand, ground, false), hand);
  assert.deepEqual(api.childhoodCargoPositionV4({ ...rest, age: 33 }, true, hand, ground, false), ground);
  assert.deepEqual(api.childhoodCargoPositionV4(null, true, hand, ground, false), hand);
  const delivery = { ...rest, kind: 'deliver', duration: 38, carryingAfter: false };
  assert.deepEqual(api.childhoodCargoPositionV4(delivery, false, hand, ground, false), hand);
  assert.deepEqual(api.childhoodCargoPositionV4({ ...delivery, age: 37 }, false, hand, ground, false), ground);
  assert.equal(api.childhoodCargoPositionV4(null, false, hand, ground, false), null);
  assert.deepEqual(api.childhoodCargoPositionV4(rest, true, hand, ground, true), ground);
});
