import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
  export * from './app/game/systems/huntCustomLevelV1';
  export { buildPlanetaryExpeditionLevelV1 } from './app/game/systems/planetaryExpeditionV1';
` }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
await stop();
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const level = () => ({ ...api.buildPlanetaryExpeditionLevelV1('planet-oseris-vi', 'low'), id: 'cavern-contract-proof',
  backdrop: { variant: 'natural-cavern', cavernFamily: 'karst', cavernSeed: 47,
    cavernSpan: { x: 1200, width: 2300, exterior: 'high-massif' } } });

test('the twelve cavern families accept a bounded span without mutating a valid native level', () => {
  for (const family of api.HUNT_CUSTOM_CAVERN_FAMILIES_V1) {
    const candidate = level(); candidate.backdrop.cavernFamily = family;
    const before = structuredClone(candidate);
    assert.deepEqual(api.validateHuntCustomLevelV1(candidate), [], family);
    assert.deepEqual(candidate, before);
  }
});

test('malformed cave family, seed, panorama or extent cannot enter the level contract', () => {
  const cases = [
    { cavernFamily: 'unknown' }, { cavernSeed: -1 }, { cavernSeed: 0.5 }, { cavernSeed: 0x100000000 },
    { cavernSpan: null }, { cavernSpan: { x: 1200, width: 10, exterior: 'high-massif' } },
    { cavernSpan: { x: -1, width: 300, exterior: 'high-massif' } },
    { cavernSpan: { x: 1200, width: 2300, exterior: 'natural-cavern' } },
    { cavernSpan: { x: 100_000, width: 2300, exterior: 'high-massif' } },
    { image: '/game/old-panorama.png' }, { variant: 'high-massif' },
  ];
  for (const change of cases) {
    const candidate = level(); Object.assign(candidate.backdrop, change);
    assert.ok(api.validateHuntCustomLevelV1(candidate).some(error => /cavern/.test(error)), JSON.stringify(change));
  }
});

test('historical backdrops remain valid and a decorative cave does not change collision identity', () => {
  const a = level(), b = structuredClone(a);
  b.backdrop = { variant: 'high-massif' };
  assert.deepEqual(api.validateHuntCustomLevelV1(b), []);
  assert.equal(api.huntCustomLevelFingerprintV1(a), api.huntCustomLevelFingerprintV1(b));
  for (const variant of api.HUNT_CUSTOM_BACKDROP_VARIANTS_V1) {
    b.backdrop = { variant };
    assert.deepEqual(api.validateHuntCustomLevelV1(b), [], variant);
  }
});
