import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const flush = () => Promise.resolve().then(() => Promise.resolve());
async function images(run) {
  const previous = globalThis.Image, created = [];
  globalThis.Image = class {
    naturalWidth = 512; naturalHeight = 512; complete = false;
    constructor() { created.push(this); this.decoded = new Promise((resolve, reject) => { this.resolve = resolve; this.reject = reject; }); }
    decode() { return this.decoded; }
    set src(value) { this.source = value; } get src() { return this.source; }
    load() { this.complete = true; this.onload?.(); }
    finish() { this.load(); this.resolve(); }
  };
  const assetModule = homeworldSceneSsrV78().load('app/game/homeworldInstanceAssetsV241.ts');
  try { await run(assetModule, created); }
  finally { assetModule.releaseInstanceAssetsV241(); if (previous === undefined) delete globalThis.Image; else globalThis.Image = previous; }
}

test('V241 assets: a level owns one twelve-piece pack plus its continuous ground material and repeated requests keep a stable snapshot', async () => images(async (m, created) => {
  assert.equal(m.instanceAssetsStateV241().status, 'idle');
  let notifications = 0; const unsubscribe = m.subscribeInstanceAssetsV241(() => { notifications++; });
  const first = m.requestInstanceAssetsV241('cave-cold-crown-upper', 'cave');
  assert.equal(first.status, 'loading'); assert.equal(first.total, 13); assert.equal(created.length, 13);
  assert.equal(m.requestInstanceAssetsV241('cave-cold-crown-upper', 'cave'), first); assert.equal(m.instanceAssetsStateV241(), first);
  for (const image of created) image.load(); await flush();
  assert.equal(m.instanceAssetsStateV241().loaded, 0, 'network onload alone cannot unpause a decoding scene');
  for (const image of created) image.resolve(); await flush();
  const ready = m.instanceAssetsStateV241(); assert.equal(ready.status, 'ready'); assert.equal(ready.loaded, 13);
  assert.equal(m.instanceAssetImageV241(created[0].src), created[0]);
  assert.ok(notifications >= 2); unsubscribe(); const before = notifications;
  m.releaseInstanceAssetsV241(); assert.equal(m.instanceAssetsStateV241().status, 'idle'); assert.equal(notifications, before);
}));

test('V241 assets: failure is explicit, retry creates a complete replacement and stale callbacks cannot complete it', async () => images(async (m, created) => {
  m.requestInstanceAssetsV241('cave-thermal-caves-upper', 'cave');
  const old = created.slice(), oldFailure = old[0].onerror;
  old[0].onerror(); for (const image of old.slice(1)) image.finish(); await flush();
  const failed = m.instanceAssetsStateV241(); assert.equal(failed.status, 'error'); assert.equal(failed.loaded, 12); assert.deepEqual(failed.failed, [old[0].src]);
  m.retryInstanceAssetsV241(); assert.equal(created.length, 26);
  assert.equal(m.instanceAssetsStateV241().status, 'loading'); assert.equal(m.instanceAssetsStateV241().loaded, 0);
  oldFailure(); for (const image of old) image.resolve(); await flush();
  assert.equal(m.instanceAssetsStateV241().loaded, 0);
  for (const image of created.slice(13)) image.finish(); await flush();
  assert.equal(m.instanceAssetsStateV241().status, 'ready'); assert.deepEqual(m.instanceAssetsStateV241().failed, []);
}));

test('V241 assets: changing floors releases pending decode results and rejects a different pack inside the active level', async () => images(async (m, created) => {
  m.requestInstanceAssetsV241('cave-cold-crown-upper', 'cave');
  const old = created.slice(); for (const image of old) image.load();
  m.requestInstanceAssetsV241('cave-cold-crown-lower', 'cave');
  for (const image of old) image.resolve(); await flush();
  assert.equal(m.instanceAssetsStateV241().zoneId, 'cave-cold-crown-lower'); assert.equal(m.instanceAssetsStateV241().loaded, 0);
  assert.equal(m.instanceAssetImageV241(m.INSTANCE_ART_ROOT_V241 + 'gate-left.webp'), null);
  assert.equal(created.length, 26, 'a visible lookup cannot silently fetch a neighbouring pack');
  for (const image of created.slice(13)) image.finish(); await flush();
  m.requestInstanceAssetsV241('capital-clan-heart-hall', 'capital');
  assert.equal(created.length, 39); assert.equal(m.instanceAssetImageV241(old[0].src), null);
  assert.ok(created.slice(26).every(image => !image.src.includes('cavern-')));
}));

test('V241 assets: exterior sprites load only on lookup and entering an instance evicts their decoded ownership', async () => images(async (m, created) => {
  assert.equal(created.length, 0);
  const source = m.INSTANCE_ART_ROOT_V241 + 'gate-left.webp';
  assert.equal(m.instanceAssetImageV241(source), null); assert.equal(created.length, 1);
  created[0].finish(); await flush(); assert.equal(m.instanceAssetImageV241(source), created[0]);
  assert.equal(m.instanceAssetsStateV241().status, 'idle');
  m.requestInstanceAssetsV241('cave-first-city-ruins-upper', 'cave');
  assert.equal(created.length, 14); assert.equal(m.instanceAssetImageV241(source), null);
  m.releaseInstanceAssetsV241(); assert.equal(m.instanceAssetImageV241(source), null); assert.equal(created.length, 15);
  created[14].finish(); await flush();
}));
