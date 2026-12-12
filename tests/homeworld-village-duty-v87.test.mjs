import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const system = name => qa.load('app/game/systems/' + name + '.ts');
const { villageDutyV87 } = system('homeworldVillageDutyV87');
const { HOMEWORLD_REGION_IDS_V68: ids, createHomeworldRegionV68 } = system('homeworldRegionsV68');
const { HOMEWORLD_VILLAGE_CLANS_V115: clans } = system('homeworldVillageServiceNpcsV115');
const { villageDestinationsV70 } = system('homeworldVillageRoutesV70');
const { HOMEWORLD_VILLAGE_ACTIVITIES_V70: activities, createVillageActivitySessionV70,
  nearestVillageActivityV70, stepVillageActivityV70 } = system('homeworldVillageActivitiesV70');
const panel = 'app/game/HomeworldVillageDutyV87.tsx';
const roles = { sort: 'escorte', calibrate: 'garde-des-ateliers', observe: 'patrouilleur', prepare: 'garde-des-reserves' };

test('Every post uses a distinct, native V4 guard portrait from its own region and clan', () => {
  const { assets } = qa.load('app/game/data/recentSpriteLibraryV85.json');
  const catalogue = qa.load('app/game/data/homeworldVillageDutyV87.json');
  const seen = new Set();
  assert.equal(ids.length, 10);
  assert.deepEqual(Object.keys(catalogue).sort(), Object.values(clans).sort());
  for (const id of ids) {
    assert.deepEqual(Object.keys(catalogue[clans[id]]).sort(), Object.values(roles).sort());
    for (const activity of activities[id]) {
      const post = villageDutyV87(id, activity);
      assert.equal(post.role, roles[activity.kind]);
      assert.equal(post.clanId, clans[id]);
      const rows = assets.filter(a => a.packId === 'guards-v4' && a.preferredVersion &&
        a.role === post.role && a.groupId === post.clanId && a.regionId === id);
      assert.equal(rows.length, 1, activity.id);
      const [art] = rows;
      assert.equal(post.id, art.identityId);
      assert.equal(post.label, art.label);
      assert.equal(post.src, art.src);
      assert.equal(art.motionStatus, 'single-pose-static');
      assert.equal(art.canonicalFidelity, 'not-certified-1-to-1');
      assert.equal(post.src, '/game/imports/v85/library/' + art.sha256 + '.png');
      const png = readFileSync('public' + post.src);
      assert.equal(png.byteLength, art.bytes);
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), 1024);
      assert.equal(png.readUInt32BE(20), 1536);
      assert.equal(png[25], 6);
      assert.equal(createHash('sha256').update(png).digest('hex'), art.sha256);
      seen.add(post.src);
    }
  }
  assert.equal(seen.size, 40);
});

test('Atlas stations and live V70 gestures drive the rendered orders for all forty posts', () => {
  for (const regionId of ids) {
    const destinations = villageDestinationsV70(regionId);
    for (const activity of activities[regionId]) {
      const start = createHomeworldRegionV68(regionId, 'v87-local-' + regionId, true);
      const point = destinations.find(d => d.id === 'activity:' + activity.id);
      const state = { ...start, actor: { x: point.x, y: point.y } };
      assert.equal(nearestVillageActivityV70(regionId, state.actor)?.id, activity.id);
      assert(destinations.some(d => d.id === activity.destinationId));
      const before = structuredClone(state);
      const post = villageDutyV87(regionId, activity);
      let session = createVillageActivitySessionV70(state.runId);
      const choose = index => stepVillageActivityV70(session, state, activity.id, index, true);
      session = choose((activity.sequence[0] + 1) % 3);
      for (let done = 0; done <= 3; done++) {
        const progress = session.progress[activity.id];
        assert.equal(progress, done);
        const html = qa.render(panel, { regionId, activity, progress });
        assert.equal((html.match(/<img\b/g) ?? []).length, 1);
        assert(html.includes('src="' + post.src + '"') && html.includes(post.label));
        assert(html.includes('data-duty-source="' + post.id + '"'));
        assert(html.includes('data-duty-clan="' + post.clanId + '"'));
        assert(html.includes('data-village-duty-v87="' + post.role + '"'));
        assert(html.includes('data-duty-progress="' + progress + '"'));
        assert.equal((html.match(/data-done="true"/g) ?? []).length, done);
        assert(html.includes(done === 3 ? activity.completion : (done + 1) + '/3 · ' + activity.steps[done]));
        if (done < 3) session = choose(activity.sequence[done]);
      }
      assert.equal(choose(activity.sequence[0]), session);
      assert.deepEqual(state, before);
    }
  }
});

test('Cross-clan, substituted or unrecognised stations can only show the instruction', () => {
  const [regionId, other] = ids;
  const [first, second] = activities[regionId];
  for (const activity of [activities[other][0], { ...first, kind: second.kind },
    { ...first, stationId: 'other' }, { ...first, id: 'unknown' }]) {
    assert.equal(villageDutyV87(regionId, activity), null);
    const html = qa.render(panel, { regionId, activity, progress: 1 });
    assert.doesNotMatch(html, /<img|data-duty-source/);
    assert(html.includes(activity.steps[1]));
  }
  assert(qa.render(panel, { regionId, activity: first, progress: 99 }).includes(first.steps[0]));
});

test('The guard is scoped to the open service between its specialist and its action buttons', () => {
  const host = readFileSync('app/game/HomeworldRegionV68.tsx', 'utf8');
  const service = host.slice(host.indexOf('data-village-service-v70'), host.indexOf('data-village-service-route-v70'));
  assert.equal((host.match(/<HomeworldVillageDutyV87\b/g) ?? []).length, 1);
  assert.match(service, /data-region-specialist-dialogue[\s\S]+<HomeworldVillageDutyV87 [^>]+activity=\{selectedActivity\} progress=\{activityProgress\}[\s\S]+data-village-activity-choice-v70[\s\S]+stepVillageActivityV70/);
});
