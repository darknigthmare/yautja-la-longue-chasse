import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { endgameCaptureArtV2: artFor } = source.load('app/game/systems/endgameCaptureArtV2.ts');
const { resolveReserveHuntArtPresentationV5: resolve, reserveHuntArtGeometryV5: geometry,
  reserveHuntArtPresentationSourcesV5: sources, reserveHuntArtFallbackPresentationV5: fallback,
} = source.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const { drawReserveHuntArtV5: draw, preloadReserveHuntArtV5: preload } = source.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const manifest = JSON.parse(readFileSync('app/game/data/reserveOriginalFaunaMotionV6.json', 'utf8'));
const successor = JSON.parse(readFileSync('app/game/data/reserveOriginalFaunaActionsV7.json', 'utf8'));
const actionFor = entry => successor.entries.find(row => row.id === entry.id);
const motionFor = entry => actionFor(entry)?.motion ?? entry;
const provenance = JSON.parse(readFileSync('docs/art/reserve-original-fauna-v6-provenance.json', 'utf8'));
const request = (entry, extra = {}) => ({ art: artFor(entry.id), pose: 'walk', facing: 1, tick: 0, ...extra });
const near = (a, b) => assert(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);

test('six espèces originales conservent leurs références exactes et 36 fenêtres sans chevauchement', () => {
  assert.equal(manifest.entries.length, 6);
  assert.equal(new Set(manifest.entries.map(row => row.sourceSprite)).size, 6);
  for (const entry of manifest.entries) {
    const proof = provenance.entries.find(row => row.id === entry.id);
    const bytes = readFileSync('public' + entry.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    assert.equal(proof.sha256, entry.sha256);
    assert.equal(bytes.readUInt32BE(16), entry.sourceWidth);
    assert.equal(bytes.readUInt32BE(20), entry.sourceHeight);
    assert.equal(createHash('sha256').update(readFileSync(proof.reference.path)).digest('hex'), proof.reference.sha256);
    assert.equal(artFor(entry.id).src, entry.sourceSprite);
    const idle = resolve(request(entry, { pose: 'idle' }));
    assert.equal(idle.pivot[1], proof.reference.alphaBounds32[3] - entry.sourceRect[1],
      'Le pied du dessin original, et non sa marge transparente, rejoint le sol.');
    assert.deepEqual(fallback(request(entry)).pivot, idle.pivot);
    assert.equal(resolve({ ...request(entry, { pose: 'idle' }), art: { ...artFor(entry.id),
      nativeFrame: { ...artFor(entry.id).nativeFrame, rect: [0, 0, 20, 20] } } }).pivot, undefined,
      'Une autre fenêtre du PNG ne reçoit pas le pivot réservé à cette source.');
    assert.equal(entry.origin, 'generated-original');
    assert.equal(entry.artisticStatus, 'human-review-pending');
    assert.equal(entry.frames.walk.length, 4);
    assert.equal(new Set(entry.frames.walk.map(frame => frame.rect.join(':'))).size, 4);
    for (const [index, frame] of [...entry.frames.walk, entry.frames.restrained, entry.frames.stasis].entries()) {
      const [x, y, width, height] = frame.rect, [px, py] = frame.pivot;
      assert(x >= index % 3 * 512 && x + width <= (index % 3 + 1) * 512, entry.id);
      assert(y >= Math.floor(index / 3) * 512 && y + height <= (Math.floor(index / 3) + 1) * 512, entry.id);
      assert(width > 0 && height > 0 && px > 0 && px < width && py > 0 && py <= height, entry.id);
      const bounds = proof.measurements[index].alphaBoundsLocal['128'];
      assert(bounds[0] > 0 && bounds[2] < 512, 'Le corps opaque reste dans sa propre cellule.');
    }
  }
});

test('les marches V6 conservées ou V7 mesurées utilisent les ticks existants et reviennent au premier appui', () => {
  for (const entry of manifest.entries) {
    const samples = [0, 5, 10, 15, 20].map(tick => resolve(request(entry, { tick })));
    assert.deepEqual(samples.map(row => row.frameIndex), [0, 1, 2, 3, 0]);
    for (const [index, sample] of samples.entries()) {
      assert.equal(sample.art.src, motionFor(entry).src);
      assert.equal(sample.origin, 'generated-original');
      assert.equal(sample.artisticStatus, 'human-review-pending');
      assert.equal(sample.animated, true);
      assert.equal(sample.fallback, null);
      assert.deepEqual(sample.art.nativeFrame.rect, motionFor(entry).frames.walk[index % 4].rect);
      assert.equal(sample.flipX, 1);
      assert.equal(resolve(request(entry, { facing: -1, tick: index * 5 })).flipX, -1);
    }
    const paused = request(entry, { tick: 11 });
    assert.deepEqual(resolve(paused), resolve(paused));
    for (const tick of [0, 5, 1000, NaN, Infinity, -10]) {
      const held = resolve(request(entry, { tick, reducedMotion: true }));
      assert.equal(held.frameIndex, 0);
      assert.equal(held.animated, false);
    }
  }
});

test('la contention et la stase restent des poses vivantes, distinctes de toute mort', () => {
  for (const entry of manifest.entries) {
    for (const pose of ['restrained', 'stasis']) {
      const selected = resolve(request(entry, { pose, tick: 500 }));
      assert.equal(selected.art.src, motionFor(entry).src);
      assert.equal(selected.frameIndex, 0, 'Un index de cellule brute ne devient pas un état de mort.');
      assert.deepEqual(selected.art.nativeFrame.rect, motionFor(entry).frames[pose].rect);
      assert.equal(selected.animated, false);
      assert.equal(selected.fallback, null);
      assert.equal(selected.origin, 'generated-original');
      assert.equal(fallback(request(entry, { pose })).art.src, entry.sourceSprite);
      assert.match(fallback(request(entry, { pose })).fallback, /^living-native-/);
      assert.equal(resolve(request(entry, { pose, poseOverrides: {} })).art.src, entry.sourceSprite);
    }
    assert.notDeepEqual(entry.frames.restrained.rect, entry.frames.stasis.rect);
    const idle = resolve(request(entry, { pose: 'idle' }));
    assert.equal(idle.art.src, entry.sourceSprite);
    assert.equal(idle.animated, false);
    for (const [pose, frameIndex] of [['attack', 0], ['hurt', 4], ['dead', 11]]) {
      const action = resolve(request(entry, { pose }));
      assert.equal(action.art.src, actionFor(entry).src, 'Les actions disposent désormais de leurs dessins V7 mesurés.');
      assert.equal(action.frameIndex, frameIndex);
      assert.equal(action.animated, false, 'Sans âge observé, aucune nouvelle transition n’est inventée.');
      assert.equal(action.fallback, null);
      assert.match(action.clipId, new RegExp('^original-v7:' + entry.id + ':'));
    }
  }
});

test('échelle uniforme, empreinte native et appui au sol restent stables pour toutes les poses', () => {
  for (const entry of manifest.entries) for (const width of [64, 145, 190]) {
    const base = geometry(resolve(request(entry, { pose: 'idle' })), width, 160);
    for (const options of [{ pose: 'walk', tick: 0 }, { pose: 'walk', tick: 5 }, { pose: 'walk', tick: 10 },
      { pose: 'walk', tick: 15 }, { pose: 'restrained' }, { pose: 'stasis' }]) {
      const selected = resolve(request(entry, options)), box = geometry(selected, width, 160);
      near(box.width, base.width); near(box.height, base.height);
      near(box.left + selected.pivot[0] * box.scale, box.width / 2);
      near(box.top + selected.pivot[1] * box.scale, box.height);
      near(box.spriteWidth / box.spriteHeight, selected.art.nativeFrame.rect[2] / selected.art.nativeFrame.rect[3]);
    }
  }
});

test('aucune identité proche ou nom de définition ne peut emprunter les nouvelles planches', () => {
  for (const entry of manifest.entries) {
    assert.deepEqual(sources(request(entry)), [entry.sourceSprite, motionFor(entry).src, actionFor(entry).src]);
    const foreign = { src: '/game/qa/unrelated-creature.png', kind: 'image' };
    const selected = resolve({ ...request(entry), art: foreign, definitionId: entry.reserveDefinitionId, sourceDefinitionId: entry.id });
    assert.equal(selected.art.src, foreign.src);
    assert.equal(selected.animated, false);
    assert.deepEqual(sources({ art: foreign, definitionId: entry.reserveDefinitionId }), [foreign.src]);
  }
});

test('la précharge optionnelle ne bloque jamais la reprise du corps original', async () => {
  const entry = manifest.entries[0], loaded = [];
  let release;
  const optional = new Promise(resolve => { release = resolve; });
  await preload(request(entry), src => src === entry.sourceSprite ? Promise.resolve({ src }) : optional,
    (src, image) => loaded.push({ src, image }));
  assert.deepEqual(loaded.map(row => row.src), [entry.sourceSprite]);
  release(null);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(loaded.map(row => row.src), [entry.sourceSprite, motionFor(entry).src, actionFor(entry).src]);
  assert(loaded.slice(1).every(row => row.image === null));
});

test('Canvas conserve le corps original si la nouvelle planche est indisponible', () => {
  const entry = manifest.entries[0], native = artFor(entry.id);
  const calls = [];
  const context = { globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {},
    drawImage(...args) { calls.push(args); } };
  const image = { complete: true, naturalWidth: 1536, naturalHeight: 1024 };
  for (const pose of ['walk', 'restrained', 'stasis']) {
    const rendered = draw(context, { ...request(entry, { pose }), captivityCue: false }, { [native.src]: image },
      { x: 10, y: 20, width: 160, height: 100 });
    assert.equal(rendered.src, native.src);
    assert.equal(rendered.animated, false);
    assert.equal(rendered.frameIndex, 0);
    assert(rendered.fallback);
  }
  assert.equal(calls.length, 3);
});
