import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { resolveReserveHuntArtPresentationV5: resolve, reserveHuntArtFallbackPresentationV5: fallback,
  reserveHuntArtSourceFrameV5: frame, reserveHuntArtGeometryV5: geometry,
  reserveHuntArtPresentationSourcesV5: paths } = source.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const catalogue = source.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const hunt = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const combat = source.load('app/game/systems/clanWarCombatArtV235.ts');
const youth = source.load('app/game/systems/homeworldYouthMotionV74.ts');
const live = source.load('app/game/systems/reserveHuntLiveCapturePosesV5.ts');
const profiles = catalogue.RESERVE_CAPTURE_PROFILES_V2;
const offer = hunt.reservePreyV1('sere-voss');
const input = (art, extra = {}) => ({ art, pose: 'idle', facing: 1, tick: 0, poseOverrides: {}, ...extra });
const tree = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'HEAD', 'public/game'], { encoding: 'utf8', maxBuffer: 20e6 }).split('\n'));

test('les cellules V7/V8 conservent leurs 256×192 pixels natifs dans le cadre 4:3', () => {
  for (const id of ['sere-voss', 'marek-toll', 'ghost-amber', 'pelagos-reef-stalker']) {
    const art = hunt.reservePreyV1(id)?.art ?? { src: '/game/sprites/v8/ecology/pelagos-m/reef-stalker-sheet.png', kind: 'sheet', columns: 6, rows: 1 };
    assert.deepEqual(frame(art, 4), { sourceWidth: 1536, sourceHeight: 192, rect: [1024, 0, 256, 192] });
    const g = geometry(resolve(input(art, { pose: 'restrained' })), 144, 160);
    assert.equal(g.width / g.height, 4 / 3);
    assert.equal(g.scale, 144 / 256);
  }
});

test('aucune capture vivante du catalogue ne choisit la cellule de mort', () => {
  for (const definition of [...profiles, ...hunt.RESERVE_HUNT_OFFERS_V1, ...hunt.RESERVE_HUNT_CAPTURE_PREY_V1]) {
    for (const pose of ['restrained', 'stasis']) {
      const art = resolve(input(definition.art, { definitionId: definition.id, pose }));
      assert.equal(art.pose, pose);
      assert.notEqual(art.frameIndex, 5, definition.id);
      assert.match(art.fallback, /^living-native-/);
      assert.equal(art.animated, false);
      assert.equal(art.origin, definition.art.origin ?? (definition.art.src.startsWith('data:') ? 'procedural' : 'native'));
      assert.equal(art.artisticStatus, definition.art.artisticStatus);
      assert.notEqual(fallback(input(definition.art, { pose })).frameIndex, 5);
    }
  }
  assert.equal(resolve(input(offer.art, { pose: 'dead' })).frameIndex, 5);
  assert.equal(resolve(input(offer.art, { pose: 'hurt' })).frameIndex, 4);
});

test('les 4 faunes Badlands gardent le sens natif de leur image', () => {
  for (const id of ['prime-beetle', 'prime-scorpion', 'prime-lizard', 'prime-serpent']) {
    const p = catalogue.reserveCaptureDefinitionV2('hunt-ecology-v8', `badlands--${id}`);
    assert.equal(p.art.nativeFacing, -1);
    assert.equal(resolve(input(p.art, { facing: 1 })).flipX, -1);
    assert.equal(resolve(input(p.art, { facing: -1 })).flipX, 1);
    assert.equal(fallback(input(p.art, { facing: 1, pose: 'restrained' })).flipX, -1);
  }
});

test('30 unités RTS retrouvent leurs vraies marches et leurs 2 côtés sans miroir', () => {
  const rows = profiles.filter(p => p.source === 'war-unit-v6');
  assert.equal(rows.length, 30);
  for (const p of rows) for (const facing of [-1, 1]) {
    const expected = combat.resolveCombatArtV235(p.definitionId, facing === -1 ? 'left' : 'right', 'walk');
    const a = resolve(input(p.art, { pose: 'walk', facing, tick: 0 }));
    const b = resolve(input(p.art, { pose: 'walk', facing, tick: 12 }));
    assert.equal(a.art.src, expected.frames[0].src);
    assert(expected.frames.some(frame => frame.src === b.art.src));
    assert.notEqual(a.art.src, b.art.src, p.definitionId);
    assert.equal(a.flipX, 1);
    assert.equal(a.animated, true);
    const reduced = resolve(input(p.art, { pose: 'walk', facing, tick: 130, reducedMotion: true }));
    assert.equal(reduced.art.src, a.art.src);
    assert.equal(reduced.flipX, 1);
  }
});

test('un geste RTS spécialisé attend la bonne sémantique de combat', () => {
  const p = catalogue.reserveCaptureDefinitionV2('war-unit-v6', 'W3-U09');
  const native = combat.resolveCombatArtV235(p.definitionId, 'right', 'attack');
  assert(native.actionSemantic);
  const wrong = resolve(input(p.art, { pose: 'attack', attackKind: 'shot', attackAgeTicks: 8 }));
  assert.match(wrong.clipId, /:idle$/);
  assert.equal(wrong.fallback, 'native-action-unavailable');
  const exact = resolve(input(p.art, { pose: 'attack', attackKind: native.actionSemantic, attackAgeTicks: 8 }));
  assert.match(exact.clipId, /:attack$/);
  assert(native.frames.some(frame => frame.src === exact.art.src));
});

test('la proie de sous-bois utilise ses 4 dessins de marche gauche/droite', () => {
  const p = catalogue.reserveCaptureDefinitionV2('war-fauna-v239', 'understory-prey');
  for (const facing of [-1, 1]) {
    const clips = [0, 4, 8, 12].map(tick => resolve(input(p.art, { pose: 'walk', facing, tick })));
    assert.equal(new Set(clips.map(clip => clip.art.src)).size, 4);
    assert(clips.every(clip => clip.flipX === 1));
    assert(clips.every(clip => clip.art.src.includes(facing === -1 ? '/left/' : '/right/')));
  }
});

test('les 8 orientations Homeworld utilisent leurs fenêtres réelles et gardent les appuis', () => {
  const p = catalogue.reserveCaptureDefinitionV2('homeworld-life-v229', 'ruines-badbloods');
  const vectors = { e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1], n: [0, -1], ne: [1, -1] };
  for (const [direction, [x, y]] of Object.entries(vectors)) {
    const samples = [0, 5, 9, 14].map(tick => resolve(input(p.art, { pose: 'walk', tick, direction: { x, y } })));
    const expected = youth.HOMEWORLD_YOUTH_MOTION_ART_V74.actors[direction];
    assert.equal(new Set(samples.map(sample => sample.art.nativeFrame.rect.join(':'))).size, 4);
    for (const sample of samples) {
      assert.match(sample.clipId, new RegExp(`:${direction}:walk$`));
      assert.equal(sample.flipX, 1);
      assert(expected.walk.some(frame => frame.rect.join(':') === sample.art.nativeFrame.rect.join(':')));
      const g = geometry(sample, 168, 160);
      assert(Math.abs(g.left + sample.pivot[0] * g.scale - g.width / 2) < 1e-8);
      assert(Math.abs(g.top + sample.pivot[1] * g.scale - g.height) < 1e-8);
      assert(Math.abs(g.width / g.height - 200 / 502) < 1e-8, 'Le cadre ne grandit pas avec le pas.');
    }
  }
});

test('les précharges sont bornées à une identité et tous leurs fichiers existent dans Git', () => {
  for (const p of profiles.filter(p => ['war-unit-v6', 'war-fauna-v239'].includes(p.source))) {
    const urls = paths(input(p.art));
    assert(urls.includes(p.art.src));
    assert.equal(urls.length, new Set(urls).size);
    for (const url of urls) assert(tree.has(`public${url}`), url);
    if (p.source === 'war-unit-v6') assert(urls.every(url => !url.includes('/fauna/') && !url.includes('/youth/')));
  }
  assert.deepEqual(paths(input(offer.art)), [offer.art.src]);
});

test('une nouvelle pose ne remplace que sa source exacte et reste visible avant chargement', () => {
  const pose = { src: '/qa/living-sere.png', sourceWidth: 512, sourceHeight: 384, rect: [0, 0, 256, 192], pivot: [128, 180] };
  const poseOverrides = { [offer.art.src]: { poses: { restrained: pose } } };
  const request = input(offer.art, { pose: 'stasis', poseOverrides });
  const chosen = resolve(request);
  assert.equal(chosen.art.src, pose.src);
  assert.equal(chosen.clipId, 'source-pose:stasis');
  assert.equal(fallback(request).art.src, offer.art.src);
  assert.equal(fallback(request).frameIndex, 4);
  assert(paths(request).includes(pose.src));
  assert.equal(resolve(input(hunt.reservePreyV1('marek-toll').art, { pose: 'restrained', poseOverrides })).art.src,
    hunt.reservePreyV1('marek-toll').art.src, 'Une autre silhouette humaine ne reçoit pas cette pose.');
  const html = source.render('app/game/ReserveHuntActorArtV5.tsx', request);
  assert(html.includes(offer.art.src));
  assert(!html.includes(`background-image:url(&quot;${pose.src}`), 'Le SSR conserve la source en attendant la nouvelle image.');
});

test('les 10 poses vivantes générées se raccordent uniquement aux 5 sources exactes et gardent leur échelle', () => {
  assert.equal(live.RESERVE_LIVE_CAPTURE_POSE_RECORDS_V5.length, 5);
  for (const entry of live.RESERVE_LIVE_CAPTURE_POSE_RECORDS_V5) {
    for (const src of entry.sourceSprites) for (const pose of ['restrained', 'stasis']) {
      const art = { src, kind: 'sheet', columns: 6, rows: 1 };
      const request = { art, pose, facing: 1, tick: 90 };
      const result = resolve(request), g = geometry(result, 144, 160);
      assert.equal(result.art.src, entry.poses[pose].src);
      assert.equal(result.origin, 'generated-native-reference');
      assert.equal(result.artisticStatus, 'human-review-pending');
      assert.equal(result.referenceWidth, 768);
      assert.equal(result.referenceHeight, 576);
      assert.equal(g.width, 144); assert.equal(g.height, 108);
      assert.equal(g.scale, 144 / 768);
      assert.equal(result.animated, false);
      assert.equal(result.frameIndex, 0);
      assert(paths(request).includes(result.art.src));
      assert.equal(resolve({ ...request, poseOverrides: {} }).art.src, src);
      assert.equal(fallback(request).frameIndex, 4);
      assert.equal(fallback(request).origin, 'native');
      const [x, y, width, height] = result.art.nativeFrame.rect;
      assert(x >= 0 && y >= 0 && width > 0 && height > 0);
      assert(x + width <= 1536 && y + height <= 1024);
      assert(Math.abs(g.left + result.pivot[0] * g.scale - 72) < 1e-8);
      assert(Math.abs(g.top + result.pivot[1] * g.scale - 108) < 1e-8);
    }
  }
  const similar = catalogue.reserveCaptureDefinitionV2('hunt-ecology-v8', 'cinder-12--hell-hound-stalker');
  const defaultResult = resolve({ art: similar.art, pose: 'stasis', facing: 1, tick: 0 });
  assert.equal(defaultResult.art.src, similar.art.src, 'Une déclinaison V8 ne reçoit pas la pose V7 par homonymie.');
});

test('le portrait de stase est vivant, cadré 4:3 et réellement clipsé', () => {
  const html = source.render('app/game/ReserveHuntActorArtV5.tsx', { ...input(offer.art, { pose: 'stasis' }),
    portrait: true, width: 190, maxHeight: 150, label: offer.name });
  assert.match(html, /viewBox="1024 0 256 192"/);
  assert.match(html, /width="1536" height="192"/);
  assert.match(html, /overflow="hidden"/);
  assert.match(html, /overflow:hidden/);
  assert.doesNotMatch(html, /preserveAspectRatio="none"/);
  assert.match(html, /data-reserve-art-v5="stasis"/);
  assert.match(html, /data-reserve-art-frame="4"/);
});

test('la présentation et la liste de ressources sont déterministes, sans modifier l’entrée', () => {
  const p = catalogue.reserveCaptureDefinitionV2('war-unit-v6', 'W3-U11');
  const request = input(p.art, { pose: 'walk', tick: 64, facing: -1 });
  const before = JSON.stringify(request);
  assert.deepEqual(resolve(request), resolve(request));
  assert.deepEqual(paths(request), paths(request));
  assert.equal(JSON.stringify(request), before);
});
