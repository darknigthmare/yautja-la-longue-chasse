import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { reserveCaptureDefinitionV2 } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const { reserveHuntRequiredAssetSourcesV9: sources } = modules.load('app/game/systems/reserveHuntRequiredAssetsV9.ts');
const { reserveIslesNativeArtSourcesV9, reserveIslesNativeArtFallbackV9 } = modules.load('app/game/systems/reserveIslesNativeArtV9.ts');
const jaguar = reserveCaptureDefinitionV2('isles-fauna-v1', 'jaguar').art;
const optional = reserveIslesNativeArtSourcesV9(jaguar), fallback = reserveIslesNativeArtFallbackV9(jaguar).src;
const baseUrl = 'https://reserve.example/game/';

test('slow native views are optional even when the DOM exposes absolute image URLs', () => {
  const scene = ['/game/floor.png', '/game/ship.png', '/game/cargo.png', '/game/support.png'];
  const actual = sources({ preyArt: [jaguar], requiredSources: scene,
    observedSources: [...optional.map(src => new URL(src, baseUrl).href), '/game/hunter.png'], baseUrl });
  assert.deepEqual(actual, [...scene, fallback, '/game/hunter.png']);
});

test('a scene requirement always wins over an optional presentation with the same URL', () => {
  const actual = sources({ preyArt: [jaguar], requiredSources: [optional[0]],
    observedSources: optional, baseUrl });
  assert.deepEqual(actual, [optional[0], fallback]);
});

test('ordinary bodies and unrelated or foreign images retain their readiness gate', () => {
  const original = { src: '/game/ordinary-animal.png', kind: 'image' };
  const foreign = 'https://different.example' + optional[0];
  const unrelated = '/game/assets/reserve-isles-v9/not-registered.png';
  const actual = sources({ preyArt: [jaguar, original], requiredSources: [],
    observedSources: [foreign, unrelated, original.src, fallback], baseUrl });
  assert.deepEqual(actual, [fallback, original.src, foreign, unrelated]);
});
