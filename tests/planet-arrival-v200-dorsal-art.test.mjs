import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { MISSIONS } = qa.load('app/game/data.ts');
const { createPlanetArrival, planetArrivalAssets } = qa.load('app/game/systems/planetArrival.ts');
const { ARRIVAL_DESCENT_HEADINGS } = qa.load('app/game/systems/planetArrivalArt.ts');

function assetsFor(missionId, personalShipId, method, shipCloak = false) {
  const state = createPlanetArrival({
    runId: 'v200-descent', encounterRun: 1, ownerCreatedAt: '2026-11-01T00:00:00.000Z',
    missionId, personalShipId, hunterPresetId: 'wolf',
    insertion: { version: 1, method, team: 'solo', ...(shipCloak ? { shipCloak } : {}) },
  });
  return planetArrivalAssets(state);
}

test('each destination preloads its own 16:9 orbital horizon', async () => {
  const horizons = MISSIONS.map(mission => assetsFor(mission.id, 'wolf-ship', 'pod').orbitalHorizon);
  assert.equal(new Set(horizons).size, MISSIONS.length);
  for (const path of horizons) {
    const image = await sharp(`public${path}`).metadata();
    assert.deepEqual([image.format, image.width, image.height], ['webp', 2560, 1440], path);
  }
});

test('descent angles are transparent, specific to their hull and only preloaded for their insertion', async () => {
  const pod = assetsFor('jungle-vey', 'wolf-ship', 'pod');
  assert.equal(pod.shipDescent, undefined);
  assert.equal(pod.podRear, '/game/planet-arrival/pod-flight-rear-v2.webp');
  const paths = [pod.podRear];
  for (const id of Object.keys(ARRIVAL_DESCENT_HEADINGS)) {
    const assets = assetsFor('jungle-vey', id, 'ship');
    assert.equal(assets.podRear, undefined);
    assert.ok(assets.shipDescent.endsWith(`/${id}.webp`));
    paths.push(assets.shipDescent);
  }
  for (const path of paths) {
    const image = await sharp(`public${path}`).metadata();
    assert.deepEqual([image.format, image.width, image.height, image.hasAlpha], ['webp', 1536, 1024, true], path);
  }
  assert.equal(assetsFor('jungle-vey', 'wolf-ship', 'ship', true).shipDescent, undefined);
  assert.equal(assetsFor('jungle-vey', 'project-original-wolf-ship', 'ship').shipDescent, undefined);
});
