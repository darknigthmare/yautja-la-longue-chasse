import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { reserveIslesNativeArtV9: bind, reserveIslesNativeModelV9: modelFor,
  reserveIslesNativeArtFallbackV9: fallbackArt, reserveIslesNativeArtSourcesV9: optional,
  reserveIslesNativeWorldSizeV9: worldSize } =
  modules.load('app/game/systems/reserveIslesNativeArtV9.ts');
const { reserveCaptureDefinitionV2: profileFor, RESERVE_CAPTURE_PROFILES_V2: profiles,
  reserveNativeIslesArtV2: procedural } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const { RESERVE_CAPTURE_EXTENDED_SOURCES_V2: definitions } = modules.load('app/game/systems/reserveCaptureExtendedSourcesV2.ts');
const { resolveReserveHuntArtPresentationV5: resolve, reserveHuntArtFallbackPresentationV5: fallback,
  reserveHuntArtPresentationSourcesV5: sources, reserveHuntArtRequiredSourceV5: required,
  reserveHuntArtGeometryV5: geometry } = modules.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const { drawReserveHuntArtV5: draw, preloadReserveHuntArtV5: preload } = modules.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const manifest = JSON.parse(readFileSync('app/game/data/reserveIslesNativeArtV9.json', 'utf8'));
const source = profileFor('isles-fauna-v1', 'jaguar');
const request = (profile = source, extra = {}) => ({ art: profile.art, definitionId: profile.id,
  profileSource: profile.source, sourceDefinitionId: profile.definitionId, pose: 'idle', facing: 1, tick: 0, ...extra });
const image = (width = 177, height = 85) => ({ complete: true, naturalWidth: width, naturalHeight: height });
const body = { x: 120, y: 210, width: 106.2, height: 51 };
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
function context() {
  const calls = [];
  return { calls, globalAlpha: 1, save() {}, restore() {}, translate(...args) { calls.push(['translate', ...args]); },
    scale(...args) { calls.push(['scale', ...args]); }, drawImage(...args) { calls.push(['drawImage', ...args]); } };
}

test('eight native models bind precisely eleven original source identities', () => {
  assert.equal(manifest.models.length, 8);
  const exact = profiles.filter(profile => profile.nativeVisual === 'native-isles-model');
  assert.equal(exact.length, 11);
  for (const profile of exact) {
    const definition = definitions.find(row => row.source === profile.source && row.definitionId === profile.definitionId);
    assert.equal(profile.nativeModel.modelId, profile.definitionId);
    assert.equal(profile.art.nativeProjection.identity, `${profile.source}/${profile.definitionId}`);
    assert.equal(profile.artisticStatus, undefined, 'approval belongs to art rather than gameplay');
    assert.equal(profile.art.artisticStatus, 'human-review-pending');
    assert.equal(profile.eligibility, definition.eligibility);
    assert.equal(profile.harmless, definition.harmless);
    assert.deepEqual(profile.sourcePhysical, definition.sourcePhysical, 'visual work preserves source collision/combat values');
    assert.match(profile.artGap, /cycles.*encore à produire/i);
    assert.deepEqual(fallbackArt(profile.art), { ...procedural('animal'), origin: 'procedural' });
  }
});

test('a species proxy or changed model signature cannot borrow another animal native art', () => {
  for (const id of ['morse', 'mouton', 'puma', 'hyene', 'anaconda', 'python', 'guepard', 'rhinoceros',
    'ours-polaire', 'loup-arctique', 'panthere', 'chevre', 'elan', 'crocodile-marin']) {
    const definition = definitions.find(row => row.source === 'isles-fauna-v1' && row.definitionId === id);
    assert(definition, id);
    assert.equal(bind(definition, procedural('animal')), null, id);
    assert.equal(profileFor('isles-fauna-v1', id).art.nativeProjection, undefined, id);
  }
  const definition = definitions.find(row => row.source === source.source && row.definitionId === source.definitionId);
  const changes = [{ modelId: 'lion' }, { url: '/game/isles/models/jaguar-v2.glb' }, { length: 1.91 },
    { height: 1 }, { yaw: 0 }, { tint: '#ffffff' }, { kit: '' }, { runUrl: '/run.glb' }];
  for (const change of changes) assert.equal(modelFor({ ...definition,
    nativeModel: { ...definition.nativeModel, ...change } }), null, JSON.stringify(change));
  assert.equal(modelFor({ ...definition, source: 'isles-named-v1' }), null);
  assert.equal(modelFor({ ...definition, definitionId: 'puma' }), null);
});

test('native models and all sixteen exports retain their exact recorded source bytes', () => {
  for (const model of manifest.models) {
    const bytes = readFileSync(`public${model.modelUrl}`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), model.sha256, model.id);
    assert.equal(model.inspection.animations, 0);
    assert.equal(model.inspection.skins, 0);
    assert.deepEqual(model.clips, []);
    for (const view of Object.values(model.views)) {
      assert.equal(createHash('sha256').update(readFileSync(`public${view.src}`)).digest('hex'), view.sha256);
      assert(view.alpha.visible > 0 && view.alpha.transparent > 0);
      assert(view.alpha.minX >= 12 && view.alpha.minY >= 12);
      assert(view.alpha.maxX < view.sourceWidth - 12 && view.alpha.maxY < view.sourceHeight - 12);
    }
    assert.notEqual(model.views.side.sha256, model.views.quarter.sha256);
    assert.notDeepEqual(model.views.side.camera.direction, model.views.quarter.camera.direction);
  }
});

test('native views remain static for every action and never present captivity as death', () => {
  for (const profile of profiles.filter(entry => entry.nativeVisual === 'native-isles-model')) {
    for (const view of ['side', 'quarter']) for (const pose of ['idle', 'walk', 'attack', 'hurt', 'restrained', 'stasis', 'dead']) {
      const first = resolve(request(profile, { view, pose, tick: 0 }));
      const later = resolve(request(profile, { view, pose, tick: 9999, reducedMotion: true }));
      assert.equal(first.art.src, later.art.src);
      assert.equal(first.animated, false);
      assert.equal(first.frameIndex, 0);
      assert.equal(first.clipId, `isles-v9:${profile.definitionId}:${view}:held`);
      if (['restrained', 'stasis'].includes(pose)) assert(!first.fallback.includes('death'));
      if (pose === 'dead') assert.equal(first.fallback, 'native-held-no-death-pose');
    }
  }
});

test('a mismatched supplied context and a changed signature cannot select native pixels', () => {
  for (const change of [{ definitionId: 'source-isles-fauna-v1-puma' }, { profileSource: 'isles-named-v1' },
    { sourceDefinitionId: 'lion' }]) {
    const result = resolve(request(source, change));
    assert.equal(result.fallback, 'native-isles-identity-mismatch');
    assert.equal(result.art.src, procedural('animal').src);
  }
  const mutated = JSON.parse(JSON.stringify(source.art));
  mutated.nativeProjection.modelSignature += ':modified';
  assert.deepEqual(optional(mutated), []);
  assert.equal(resolve({ ...request(), art: mutated }).art.src, procedural('animal').src);
});

test('loaded native DOM and Canvas geometry share one scale and the projected ground origin', () => {
  for (const view of ['side', 'quarter']) for (const facing of [-1, 1]) {
    const configured = request(source, { view, facing }), presentation = resolve(configured);
    const nativeFrame = manifest.models.find(model => model.id === 'jaguar').views[view];
    const world = worldSize(source.art), layout = geometry(presentation, world.width, world.maxHeight);
    near(layout.left + nativeFrame.pivot[0] * layout.scale, layout.width / 2);
    near(layout.top + nativeFrame.pivot[1] * layout.scale, layout.height);
    const ctx = context(), drawn = draw(ctx, configured,
      { [presentation.art.src]: image(nativeFrame.sourceWidth, nativeFrame.sourceHeight) },
      { ...body, height: layout.height });
    near(drawn.scale, layout.scale);
    assert.equal(drawn.flipX, facing);
    near(drawn.destination[0] + nativeFrame.pivot[0] * drawn.scale, 0);
    near(drawn.destination[1] + nativeFrame.pivot[1] * drawn.scale, 0);
    near(drawn.destination[2] / drawn.destination[3], nativeFrame.sourceWidth / nativeFrame.sourceHeight);
  }
});

test('model scale follows native metres for every animal without changing historical combat rectangles', () => {
  const lengths = {};
  for (const model of manifest.models) {
    const profile = profileFor('isles-fauna-v1', model.id), world = worldSize(profile.art);
    near(world.width, model.nativeLength * 60);
    near(world.height, model.geometry.height * 60);
    lengths[model.id] = world.width;
    const scales = [];
    for (const view of ['side', 'quarter']) {
      const selected = resolve(request(profile, { view })), frame = model.views[view];
      const drawn = draw(context(), request(profile, { view }), {
        [selected.art.src]: image(frame.sourceWidth, frame.sourceHeight),
      }, body);
      near(drawn.scale, 60 / frame.pixelsPerMetre);
      near(drawn.scale * frame.referenceBodyWidth, model.nativeLength * 60);
      scales.push(drawn.scale);
    }
    near(scales[0], scales[1]);
    assert.equal(profile.sourcePhysical.width, 106.2);
    assert.equal(profile.sourcePhysical.height, 51);
  }
  assert(lengths['ours-brun'] > lengths.loup);
  assert(lengths.crocodile > lengths['ours-brun']);
  near(lengths.crocodile / lengths.loup, 3.6 / 1.5);
});

test('absent native PNGs retain the registered original body including living captive cues', () => {
  const original = fallbackArt(source.art), bank = { [original.src]: image() };
  for (const pose of ['idle', 'restrained', 'stasis']) {
    const result = draw(context(), request(source, { pose }), bank, body);
    assert.equal(result.src, original.src);
    assert.equal(result.origin, 'procedural');
    assert.equal(result.fallback, 'native-isles-source-loading');
    assert.equal(result.frameIndex, 0);
    if (pose !== 'idle') assert.equal(result.captivityCue, pose);
  }
  // An unrelated image passed for the PNG cannot masquerade as the procedural
  // body's dimensions when the registered fallback itself did not load.
  assert.equal(draw(context(), request(), {}, body, image(590, 350)), null);
});

test('optional PNG completion cannot hold startup and later replaces only its own fallback', async () => {
  const pending = new Map(), bank = {}, requested = [];
  const configured = request(source, { pose: 'stasis', view: 'quarter' });
  const paths = sources(configured);
  assert.equal(paths[0], required(configured));
  assert.equal(paths.length, 3);
  assert.deepEqual(paths.slice(1), optional(source.art));
  const startup = preload(configured, src => {
    requested.push(src); return new Promise(resolve => pending.set(src, resolve));
  }, (src, loaded) => { bank[src] = loaded; });
  await Promise.resolve();
  assert.deepEqual(requested, paths);
  pending.get(paths[0])(image());
  await startup;
  assert.equal(draw(context(), configured, bank, body).src, paths[0]);
  assert.equal(bank[paths[1]], undefined);
  const projected = resolve(configured), rect = projected.art.nativeFrame;
  pending.get(projected.art.src)(image(rect.sourceWidth, rect.sourceHeight));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(draw(context(), configured, bank, body).src, projected.art.src);
  pending.get(paths[1])(null);
});

test('serialized registered art keeps exact identity while initial DOM markup holds an available fallback', () => {
  const roundTrip = JSON.parse(JSON.stringify(source.art));
  assert.equal(resolve({ ...request(), art: roundTrip }).art.src, source.art.src);
  const html = modules.render('app/game/ReserveHuntActorArtV5.tsx', request(source, { portrait: true, pose: 'stasis' }));
  assert.match(html, /data-reserve-art-fallback="native-isles-source-loading"/);
  assert.match(html, /data-reserve-art-source="procedural"/);
  assert(!html.includes(`data-reserve-art-src="${source.art.src}"`));
  assert.equal(fallback(request()).art.src, procedural('animal').src);
});
