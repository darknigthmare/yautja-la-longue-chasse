import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createElement } from 'react';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Execute the production React components and their real registries. These
// assertions cover selected image records and CSS geometry, not decoded pixels,
// browser interaction, animation playback or canonical artistic approval.
const qa = homeworldSceneSsrV78();
const original = qa.load('app/game/systems/homeworldNpcVariantsV84.ts');
const supplemental = qa.load('app/game/systems/homeworldNpcCastingV115.ts');
const clans = qa.load('app/game/systems/homeworldClanCastingV115.ts');
const clanManifest = JSON.parse(fs.readFileSync('app/game/data/homeworldClanCastingV115.json', 'utf8'));
const castManifest = JSON.parse(fs.readFileSync('app/game/data/homeworldNpcCastV115.json', 'utf8'));
const library = JSON.parse(fs.readFileSync('app/game/data/recentSpriteLibraryV85.json', 'utf8'));
const CLAN = 'app/game/HomeworldClanNpcSpriteV115.tsx';
const VARIANT = 'app/game/HomeworldNpcSpriteV84.tsx';
const EXPECTED_CLAN_SHA256 = {
  "ash-marches": "74e2c0138e8e9ad930027708ccf3a907bf0d47d6187025861e54ad0639177f4a",
  "glass-desert": "809ed1eee6f766d67c387aa296f70f834f88eb335f8bf6a70368ea331d39db60",
  "pillar-jungle": "c75054df4d665f3041b94de9d5884f3a11823175a8e6af2a9d0f430b01eab553",
  "luminous-marshes": "a2e7df861d3c19e22a3bf098af9aa9476f1bbc7954907c4f95d51fd421b6de22",
  "storm-chain": "23635c50b6383fcfd0872276370ea6efcb20f2852aafcf120bfeccbc067a2b74",
  "leviathan-coast": "451c5b285a79cbb128a25c5d8cb9fa6f99d7cb62cddfe86dc2637fd974be022a",
  "thermal-caves": "ac5c7e6604f3665f421929f5af33ebd9365ea2e12cf94c88334052077233c564",
  "cold-crown": "889752a98b6a2a8532b82366417682505568fd38c8386dd1f93c8fc6a59ea4bf",
  "first-city-ruins": "4ff912f362ddd9112342060df17502f622758e9e1b500595986b2fc6716131e4",
  "forbidden-reserve": "e18431bf734d76b99cce729c43ed39e727349422cc26787e6f09af5a07d757c3"
};
const nativeChild = createElement('span', { 'data-existing-native-cycle': 'walk-idle-owner' },
  createElement('b', { 'data-existing-native-frame': '7' }, 'Existing native sprite'));

const imageRecords = html => [...html.matchAll(/<img\b([^>]*)>/g)].map(match =>
  Object.fromEntries([...match[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map(attribute => [attribute[1], attribute[2]])));
const sprite = (html, attribute) => {
  const images = imageRecords(html).filter(record => Object.hasOwn(record, attribute));
  assert.equal(images.length, 1, 'one selected physical sprite');
  return images[0];
};
const css = record => Object.fromEntries(record.style.split(';').filter(Boolean).map(declaration => {
  const separator = declaration.indexOf(':');
  return [declaration.slice(0, separator), declaration.slice(separator + 1)];
}));
const number = (style, property) => {
  const value = Number.parseFloat(style[property]);
  assert.ok(Number.isFinite(value), property + ' is a finite rendered CSS coordinate');
  return value;
};
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-8,
  message + ': ' + actual + ' versus ' + expected);
const nativeFallback = (path, props) => {
  const html = qa.render(path, { ...props, children: nativeChild });
  assert.equal((html.match(/data-existing-native-cycle="walk-idle-owner"/g) ?? []).length, 1);
  assert.match(html, /data-existing-native-frame="7">Existing native sprite/);
  assert.equal(imageRecords(html).filter(record => Object.hasOwn(record, 'data-homeworld-clan-npc-v115')
    || Object.hasOwn(record, 'data-homeworld-npc-variant-v84')).length, 0,
  'a stationary image does not replace the child');
  return html;
};

test('SSR clan bodies use the ten exact independent V85 imports and retain source provenance', () => {
  assert.equal(clans.HOMEWORLD_CLAN_NPC_SOURCES_V115.length, 10);
  assert.equal(clanManifest.bindings.length, 10);
  assert.deepEqual(Object.keys(EXPECTED_CLAN_SHA256).sort(),
    clans.HOMEWORLD_CLAN_NPC_SOURCES_V115.map(source => source.regionId).sort());
  for (const source of clans.HOMEWORLD_CLAN_NPC_SOURCES_V115) {
    const asset = library.assets.find(asset => asset.packId === 'clans-v5' &&
      asset.groupId === source.clanId && asset.role === 'Chefs de clan');
    assert.ok(asset, source.regionId + ' has its own existing native source');
    const expectedHash = EXPECTED_CLAN_SHA256[source.regionId];
    const expectedSrc = '/game/imports/v85/library/' + expectedHash + '.png';
    assert.equal(asset.sha256, expectedHash);
    assert.equal(asset.src, expectedSrc);
    const image = sprite(qa.render(CLAN, { npcId: source.npcId, regionId: source.regionId }),
      'data-homeworld-clan-npc-v115');
    assert.equal(image.src, expectedSrc);
    assert.equal(image['data-native-source'], expectedSrc);
    assert.equal(image['data-native-sha256'], expectedHash);
    assert.equal(image['data-homeworld-clan-npc-v115'], asset.id);
    assert.equal(image['data-homeworld-npc-identity-v115'], source.npcId);
    assert.equal(image['data-homeworld-npc-clan-v115'], source.clanId);
    assert.equal(image['data-homeworld-npc-role-v115'], 'clan-representative');
    assert.equal(Number(image.width), asset.width);
    assert.equal(Number(image.height), asset.height);
    assert.equal(image['data-native-animation-status'], 'single-pose-static');
    assert.equal(image['data-native-clip'], 'idle');
    assert.equal(image['data-native-frame'], '0');
    assert.equal(image['data-actor-moving'], 'false');
    assert.equal(image['aria-hidden'], 'true');
    assert.equal(image.draggable, 'false');
  }
});

test('SSR clan scale measures anatomical body height and places the measured soles at ground zero', () => {
  assert.ok(clans.HOMEWORLD_CLAN_NPC_SOURCES_V115.some(source => source.alphaBounds.height !== source.bodyHeightPixels),
    'the actual sources distinguish weapon/alpha bounds from body height');
  for (const source of clans.HOMEWORLD_CLAN_NPC_SOURCES_V115) {
    for (const height of [undefined, 137.5]) {
      const expectedHeight = height ?? source.heightWorld;
      const image = sprite(qa.render(CLAN, { npcId: source.npcId, regionId: source.regionId, height }),
        'data-homeworld-clan-npc-v115');
      const style = css(image), scale = number(style, 'width') / source.sourceWidth;
      close(scale, expectedHeight / source.bodyHeightPixels, source.npcId + ' body scale');
      close(number(style, 'height'), source.sourceHeight * scale, 'native bitmap ratio');
      close(number(style, 'left') + source.pivot.x * scale, 0, 'horizontal foot anchor');
      close(number(style, 'top') + source.pivot.y * scale, 0, 'vertical foot anchor');
      close(number(style, 'top') + source.soleY * scale, 0, 'measured sole at world ground');
      close(number(style, 'top') + source.bodyTopY * scale, -expectedHeight, 'head to sole height');
      assert.equal(Number(image['data-native-body-height-v115']), source.bodyHeightPixels);
      assert.equal(Number(image['data-native-sole-y-v115']), source.soleY);
    }
  }
});

test('SSR clan drawings keep their native orientation for either requested facing', () => {
  for (const source of clans.HOMEWORLD_CLAN_NPC_SOURCES_V115) {
    const right = sprite(qa.render(CLAN, { npcId: source.npcId, regionId: source.regionId, facing: 1 }),
      'data-homeworld-clan-npc-v115');
    const left = sprite(qa.render(CLAN, { npcId: source.npcId, regionId: source.regionId, facing: -1 }),
      'data-homeworld-clan-npc-v115');
    assert.equal(right.src, left.src);
    assert.deepEqual(css(right), css(left), 'requesting the opposite direction cannot mirror source details');
    for (const image of [right, left]) {
      assert.equal(image['data-native-facing'], '1');
      assert.equal(image['data-display-facing'], '1');
      assert.equal(css(image).transform, undefined);
      assert.equal(css(image).scale, undefined);
    }
    assert.equal(right['data-requested-facing'], '1');
    assert.equal(left['data-requested-facing'], '-1');
  }
});

test('SSR clan casting requires the exact hall and region, including every cross-clan mismatch', () => {
  const sources = clans.HOMEWORLD_CLAN_NPC_SOURCES_V115;
  for (const source of sources) {
    const local = sprite(qa.render(CLAN, { npcId: 'service:hall', regionId: source.regionId }),
      'data-homeworld-clan-npc-v115');
    assert.equal(local['data-homeworld-npc-identity-v115'], source.npcId);
    assert.equal(local.src, source.src);
    for (const other of sources.filter(other => other.regionId !== source.regionId)) {
      assert.equal(clans.homeworldClanNpcSourceV115(source.npcId, other.regionId), null);
      nativeFallback(CLAN, { npcId: source.npcId, regionId: other.regionId });
    }
    for (const npcId of ['hall', 'service:forge', 'greyback', 'golden-angel', 'unknown-civic-host']) {
      nativeFallback(CLAN, { npcId, regionId: source.regionId });
    }
  }
  nativeFallback(CLAN, { npcId: 'service:hall', regionId: 'unknown-region' });
});

test('SSR clan walking and retained native motion use the exact native children', () => {
  for (const source of clans.HOMEWORLD_CLAN_NPC_SOURCES_V115) {
    for (const guard of [{ moving: true }, { preserveNativeMotion: true },
      { moving: true, preserveNativeMotion: true }]) {
      nativeFallback(CLAN, { npcId: source.npcId, regionId: source.regionId, ...guard });
    }
  }
  const source = clans.HOMEWORLD_CLAN_NPC_SOURCES_V115[0];
  for (const height of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    nativeFallback(CLAN, { npcId: source.npcId, regionId: source.regionId, height });
  }
});

test('SSR all fifty supplemental actors use their assigned V115 role despite a wrong caller fallback', () => {
  assert.equal(castManifest.cast.length, 50);
  assert.equal(supplemental.HOMEWORLD_NPC_SUPPLEMENTAL_CAST_V115.length, 50);
  for (const actor of castManifest.cast) {
    assert.equal(original.HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.castById.has(actor.id), false);
    const expected = supplemental.HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.assignments.get(actor.id);
    assert.ok(expected, actor.id + ' has an allocated same-role source');
    assert.equal(expected.role, actor.role);
    const height = 123.5;
    const image = sprite(qa.render(VARIANT, { npcId: actor.id, regionId: actor.regionId, role: 'guard', height, facing: -1 }),
      'data-homeworld-npc-variant-v84');
    assert.equal(image['data-homeworld-npc-identity-v84'], actor.id);
    assert.equal(image['data-homeworld-npc-variant-v84'], expected.id);
    assert.equal(image['data-homeworld-npc-role-v84'], actor.role);
    assert.equal(image.src, expected.src);
    assert.equal(image['data-native-source'], expected.src);
    assert.equal(image['data-native-animation-status'], 'single-pose-static');
    const style = css(image), scale = height / expected.alphaBounds.height;
    close(number(style, 'width'), expected.sourceWidth * scale, 'original bitmap width');
    close(number(style, 'height'), expected.sourceHeight * scale, 'original bitmap height');
    close(number(style, 'left') + expected.pivot.x * scale, 0, 'V84 horizontal foot pivot');
    close(number(style, 'top') + expected.pivot.y * scale, 0, 'V84 vertical foot pivot');
    assert.equal(style.transform, 'scaleX(' + -expected.nativeFacing + ')',
      'V84 keeps its existing directional contract');
  }
});

test('SSR each supplemental actor keeps the native child during movement and after stopping when native motion is owned', () => {
  for (const actor of castManifest.cast) {
    nativeFallback(VARIANT, { npcId: actor.id, role: actor.role, moving: true });
    nativeFallback(VARIANT, { npcId: actor.id, role: actor.role, moving: false, preserveNativeMotion: true });
  }
});

test('SSR all 444 historical identities retain the original picture or their two protected native bodies', () => {
  const historical = original.HOMEWORLD_NPC_VARIANT_CATALOGUE_V84;
  assert.equal(historical.cast.length, 444);
  const before = historical.cast.map(actor => {
    const variant = original.homeworldNpcVariantV84(actor.id, 'courier');
    return [actor.id, variant?.id ?? null, variant?.src ?? null];
  });
  let protectedBodies = 0;
  for (const actor of historical.cast) {
    const expected = original.homeworldNpcVariantV84(actor.id, 'courier');
    if (!expected) {
      protectedBodies++;
      nativeFallback(VARIANT, { npcId: actor.id, role: 'courier' });
      continue;
    }
    const image = sprite(qa.render(VARIANT, { npcId: actor.id, role: 'courier' }), 'data-homeworld-npc-variant-v84');
    assert.equal(image['data-homeworld-npc-identity-v84'], actor.id);
    assert.equal(image['data-homeworld-npc-variant-v84'], expected.id);
    assert.equal(image['data-homeworld-npc-role-v84'], expected.role);
    assert.equal(image.src, expected.src);
    assert.equal(supplemental.homeworldNpcVariantV115(actor.id, 'courier'), expected);
  }
  assert.equal(protectedBodies, 2);
  assert.deepEqual(historical.cast.map(actor => {
    const variant = original.homeworldNpcVariantV84(actor.id, 'courier');
    return [actor.id, variant?.id ?? null, variant?.src ?? null];
  }), before, 'rendering new and old actors cannot rewrite the historical allocation');
});

test('SSR unknown identities keep the original V84 fallback semantics and regional keys', () => {
  nativeFallback(VARIANT, { npcId: 'unregistered-without-role' });
  for (const role of original.HOMEWORLD_NPC_VARIANT_ROLES_V84) {
    const npcId = 'unregistered-npc-' + role;
    const expected = original.homeworldNpcVariantV84(npcId, role);
    const image = sprite(qa.render(VARIANT, { npcId, role }), 'data-homeworld-npc-variant-v84');
    assert.equal(image.src, expected.src);
    assert.equal(image['data-homeworld-npc-role-v84'], role);
  }
  for (const actor of castManifest.cast.filter(actor => actor.source === 'village-interior-host-v115')) {
    const localId = actor.id.slice(actor.regionId.length + 1);
    const image = sprite(qa.render(VARIANT, { npcId: localId, regionId: actor.regionId, role: 'guard' }),
      'data-homeworld-npc-variant-v84');
    assert.equal(image['data-homeworld-npc-identity-v84'], actor.id);
    assert.equal(image.src, supplemental.homeworldNpcVariantV115(actor.id).src);
  }
});

test('SSR visible subsets and reverse iteration do not reroll supplemental appearances', () => {
  const selected = new Map(castManifest.cast.map(actor => [actor.id,
    sprite(qa.render(VARIANT, { npcId: actor.id, role: 'guard' }), 'data-homeworld-npc-variant-v84')]));
  for (const actor of [...castManifest.cast].reverse().filter((_actor, index) => index % 3 !== 0)) {
    const image = sprite(qa.render(VARIANT, { npcId: actor.id, role: 'guard' }), 'data-homeworld-npc-variant-v84');
    assert.equal(image.src, selected.get(actor.id).src);
    assert.equal(image['data-homeworld-npc-variant-v84'], selected.get(actor.id)['data-homeworld-npc-variant-v84']);
    assert.deepEqual(css(image), css(selected.get(actor.id)));
  }
});
