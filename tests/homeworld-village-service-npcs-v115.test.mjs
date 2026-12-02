import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { regionGroundRouteV68 } from '../scripts/homeworld-region-navigation-v68.mjs';

const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/homeworldVillageServiceNpcsV115';
  export * from './app/game/systems/homeworldRegionsV68';
  export * from './app/game/systems/homeworldVillageLifeV69';
  export * from './app/game/systems/homeworldVillageActivitiesV70';
  export * from './app/game/systems/homeworldVillageOcclusionV70';
`, resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const hosts = api.HOMEWORLD_VILLAGE_SERVICE_NPCS_V115, specialists = api.HOMEWORLD_VILLAGE_SPECIALISTS_V115;
function advance(state, target) {
  let n = 0;
  for (; n < 12000 && Math.hypot(state.actor.x - target.x, state.actor.y - target.y) > 4; n++) {
    const dx = target.x - state.actor.x, dy = target.y - state.actor.y, distance = Math.hypot(dx / 330, dy / 260);
    state = api.stepHomeworldRegionV68(state, { x: dx / 330 / distance, y: dy / 260 / distance });
    assert.equal(state.pendingFieldEvent, null);
  }
  assert(n < 12000, `Native motion reaches ${JSON.stringify(target)} from ${JSON.stringify(state.actor)}`);
  assert.deepEqual(api.normalizeHomeworldRegionV68(state), state);
  return state;
}
function walk(state, target) {
  const route = regionGroundRouteV68(api, state.regionId, state.zone, state.actor, target, state.tick, state.buildingId);
  for (const point of route.slice(1)) state = advance(state, point);
  return state;
}
function proof(state) {
  return JSON.stringify([state.greeted, state.traces, state.eventReceipts, state.recovered, state.reported, state.protectedPosts]);
}

test('40 supplemental service identities preserve the 300 existing village residents and historic cast', async () => {
  assert.equal(hosts.length, 40);
  assert.equal(new Set([...hosts, ...specialists].map(n => n.id)).size, 44);
  const oldCast = JSON.parse(await readFile('app/game/data/homeworldNpcCastV84.json', 'utf8'));
  assert.equal(oldCast.cast.length, 444);
  const oldIds = new Set(oldCast.cast.map(n => n.id));
  let population = 0;
  for (const id of api.HOMEWORLD_REGION_IDS_V68) {
    const current = hosts.filter(n => n.regionId === id);
    assert.deepEqual(current.map(n => n.buildingId), ['hall', 'forge', 'clinic', 'archive']);
    assert.deepEqual(current.map(n => n.role), ['herald', 'forge-master', 'healer', 'archivist']);
    for (const npc of current) {
      assert.equal(npc.id, `${id}:service:${npc.buildingId}`);
      assert.equal(npc.groupId, `region-service:${id}`);
      assert.equal(npc.clanId, api.HOMEWORLD_VILLAGE_CLANS_V115[id]);
      assert(!oldIds.has(npc.id));
      assert.equal(api.homeworldVillageServiceNpcV115(id, npc.buildingId), npc);
    }
    assert.equal(api.homeworldVillageServiceNpcV115(id, 'house-n-0'), null);
    assert.equal(api.HOMEWORLD_REGIONS_V68[id].residents.length, 12);
    assert.equal(api.HOMEWORLD_VILLAGE_LIFE_V69[id].residents.length, 18);
    population += api.HOMEWORLD_REGIONS_V68[id].residents.length + api.HOMEWORLD_VILLAGE_LIFE_V69[id].residents.length;
  }
  assert.equal(population, 300);
});

test('each of the 40 native rooms supports the host and a walked entry-service-exit circuit without proof changes', () => {
  for (const host of hosts) {
    let state = api.createHomeworldRegionV68(host.regionId, 'service-host-native-qa', true);
    state = { ...state, zone: 'interior', buildingId: host.buildingId, visitedBuildings: [host.buildingId],
      actor: { ...state.actor, ...api.HOMEWORLD_REGION_INTERIOR_V68.entry } };
    const before = proof(state);
    assert(api.isHomeworldRegionWalkableV68(host.regionId, 'interior', host.point, 0, host.buildingId), host.id);
    // The full actor, not a dot, reaches the left socket and passes its front.
    state = walk(state, { x: 245, y: 310 });
    state = walk(state, host.point);
    state = walk(state, { x: 245, y: 310 });
    state = walk(state, { x: 380, y: 310 });
    assert.equal(api.homeworldRegionInteractionV68(state)?.kind, 'service', host.id);
    state = api.stepHomeworldRegionV68(state, { interact: true });
    assert.equal(proof(state), before);
    state = walk(state, api.HOMEWORLD_REGION_INTERIOR_V68.entry);
    state = api.stepHomeworldRegionV68(state, { interact: true });
    assert.equal(state.zone, 'village');
    assert.equal(proof(state), before);
    assert.deepEqual(api.normalizeHomeworldRegionV68(state), state);
  }
});

test('four corrected native routines keep stable identities and clear every actor footprint throughout both directions', () => {
  for (const [regionId, npcId] of [['thermal-caves', 'hunter-b'], ['cold-crown', 'hunter-b'], ['ash-marches', 'porter-b'], ['first-city-ruins', 'porter-b']]) {
    const npc = api.HOMEWORLD_REGIONS_V68[regionId].residents.find(n => n.id === npcId);
    assert.equal(npc.morphId, 'huntress');
    assert.equal(npc.route.length, 2, 'The repositioned hunter yields instead of introducing a saved-floor collider');
    assert.equal(npc.x, npc.route[0].x);
    assert.equal(npc.y, npc.route[0].y);
    const distance = Math.hypot(npc.route[1].x - npc.route[0].x, npc.route[1].y - npc.route[0].y);
    const cycle = Math.ceil(distance / npc.speed * 120);
    for (let tick = 0; tick <= cycle; tick += 7) {
      const p = api.regionResidentPositionV68(npc, tick);
      assert(api.isHomeworldRegionWalkableV68(regionId, 'village', p, tick), `${regionId}:${npcId} at ${tick} ${JSON.stringify(p)}`);
      assert(!api.villagePaintOccludedV70(api.HOMEWORLD_REGIONS_V68[regionId].buildings, p, p), `${regionId}:${npcId} at ${tick} stays in front of native facades: ${JSON.stringify(p)}`);
    }
    let saved = api.createHomeworldRegionV68(regionId, 'routine-saved-floor', true);
    saved.actor = { ...saved.actor, ...npc.route[0] };
    assert.deepEqual(api.normalizeHomeworldRegionV68(saved), saved, 'Supplemental bodies do not invalidate accessible saved floor');
    assert.equal(api.stepHomeworldRegionV68(saved, { x: 1 }, true), saved, 'Pause keeps exact snapshot');
    saved = walk(saved, npc.route[1]);
    assert.deepEqual(api.normalizeHomeworldRegionV68(saved), saved);
  }
});

test('four regional specialists attach only to native accessible trades; walking, three choices and return grant no evidence', () => {
  assert.equal(specialists.length, 4);
  for (const npc of specialists) {
    const activity = api.HOMEWORLD_VILLAGE_ACTIVITIES_V70[npc.regionId].find(a => a.id === npc.activityId);
    assert(activity, npc.id);
    assert.deepEqual(npc.approach, activity.approach);
    assert.equal(npc.groupId, `region-specialists:${npc.regionId}`);
    assert(api.isHomeworldRegionWalkableV68(npc.regionId, 'village', npc.point, 0));
    assert(!api.villagePaintOccludedV70(api.HOMEWORLD_REGIONS_V68[npc.regionId].buildings, npc.point, npc.approach));
    let state = api.createHomeworldRegionV68(npc.regionId, 'specialist-native-qa', true);
    const before = proof(state);
    state = walk(state, npc.approach);
    assert.equal(api.homeworldRegionInteractionV68(state), null, 'Specialist never replaces a door, witness or other native interaction');
    assert.equal(api.nearestHomeworldVillageSpecialistV115(npc.regionId, state.actor)?.id, npc.id);
    let session = api.createVillageActivitySessionV70(state.runId);
    for (const choice of activity.sequence) session = api.stepVillageActivityV70(session, state, activity.id, choice, true);
    assert.equal(session.progress[activity.id], 3, 'Existing native métier is playable at this exact approach');
    assert.equal(proof(state), before);
    state = walk(state, { x: 520, y: 2800 });
    assert.equal(proof(state), before);
    assert.equal(api.nearestHomeworldVillageSpecialistV115(npc.regionId, state.actor), null);
  }
});
