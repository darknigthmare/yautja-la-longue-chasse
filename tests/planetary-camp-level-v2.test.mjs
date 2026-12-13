import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
  export { validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
  export { beginPlanetaryExpeditionV2, buildPlanetaryExpeditionLevelV2, emptyPlanetaryExpeditionsV2 } from './app/game/systems/planetaryExpeditionV2';
` }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
await stop();
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('a declared authored camp return is hosted without weakening old hunts or unsafe support checks', () => {
  const owner = '2026-12-10T20:22:00.000Z';
  const begun = api.beginPlanetaryExpeditionV2(api.emptyPlanetaryExpeditionsV2(owner), owner,
    { bodyId: 'planet-oseris-vi', regionId: 'planet-oseris-vi-region-1', routeId: 'low' });
  assert.equal(begun.accepted, true);
  // This fixture tests hosting geometry. Rights and kit ownership are tested
  // separately by the real reducers and by the browser installation scenario.
  const camp = api.buildPlanetaryExpeditionLevelV2({ ...begun.state.active,
    insertionSiteId: 'camp', campEstablishedAtDeparture: true });
  assert.ok(camp.world.extraction.x < camp.world.spawn.x);
  assert.equal(camp.authoredScene.allowReturnExtraction, true);
  assert.notEqual(camp.restrictions?.observationOnly, true, 'The camp contract must not disable modern scan or wrist equipment');
  assert.deepEqual(api.validateHuntCustomLevelV1(camp), []);
  const ordinary = structuredClone(camp); delete ordinary.authoredScene.allowReturnExtraction;
  assert.ok(api.validateHuntCustomLevelV1(ordinary).includes('extraction must lie east of the spawn'));
  const noScene = structuredClone(camp); delete noScene.authoredScene;
  assert.ok(api.validateHuntCustomLevelV1(noScene).includes('extraction must lie east of the spawn'));
  const invalidScene = structuredClone(camp); invalidScene.authoredScene.objectives = [];
  assert.ok(api.validateHuntCustomLevelV1(invalidScene).includes('extraction must lie east of the spawn'));
  for (const invalid of [false, 'true', 1, null, {}]) {
    const malformed = structuredClone(camp); malformed.authoredScene.allowReturnExtraction = invalid;
    assert.ok(api.validateHuntCustomLevelV1(malformed).includes('authored allowReturnExtraction must be true when declared'));
    assert.ok(api.validateHuntCustomLevelV1(malformed).includes('extraction must lie east of the spawn'));
  }
  const unsafe = structuredClone(camp);
  unsafe.world.pits = [{ id: 'camp-proof-pit', x: unsafe.world.spawn.x - 80, width: 240, damage: 25, lethal: false }];
  assert.ok(api.validateHuntCustomLevelV1(unsafe).some(error => /pit/.test(error)));
});
