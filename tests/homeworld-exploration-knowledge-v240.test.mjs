import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const K = loader.load('app/game/systems/homeworldExplorationKnowledgeV240.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const Y = loader.load('app/game/systems/homeworldWildsV229.ts');
const sites = E.explorationSitesV232(), districts = T.regionDistrictsV231();
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const options = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238 };
const owner = '2026-12-04T10:00:00.000Z';
const fresh = () => W.createOpenWorldV225('foot', options);
function atSite(site, modelId = 'foot') {
  return { ...W.createOpenWorldV225(modelId, options), x: site.x, y: site.y, speed: 0,
    enemies: {}, companions: [], patrols: {} };
}
function interact(site) {
  const before = atSite(site), result = W.stepOpenWorldV225(before, { ...idle, interact: true });
  assert.ok(result.state.discovered.includes(site.id), 'the production interaction really accepted this field site');
  return { before, ...result };
}

test('V240 makes a real lookout survey legible and reconstructs its six districts from campaign reports in all ten regions', () => {
  const regions = [...new Set(sites.map(site => site.region))]; assert.equal(regions.length, 10);
  for (const [index, region] of regions.entries()) {
    const lookout = sites.find(site => site.region === region && site.kind === 'vista');
    const { state } = interact(lookout), original = JSON.stringify(state), live = K.explorationKnowledgeV240(state);
    const expected = T.regionDistrictsV231(region).map(district => district.id);
    assert.deepEqual(live.chartedDistrictIds, expected); assert.deepEqual(live.outingDistrictIds, expected);
    assert.deepEqual(live.reportedDistrictIds, []); assert.deepEqual(live.knownSiteIds, [lookout.id]);
    assert.equal(live.bySiteId[lookout.id].status, 'recorded'); assert.equal(live.counts.known, 1);
    for (const neighbour of sites.filter(site => site.region === region && site.id !== lookout.id))
      assert.equal(live.bySiteId[neighbour.id].status, 'unexplored', 'seeing a district does not visit its sites');
    const settled = Y.settleWildsV229(undefined, owner, 'knowledge-region-' + index, state, { reserveCeded: false });
    const next = fresh(), recalled = K.explorationKnowledgeV240(next, settled.state.discovered);
    assert.deepEqual(recalled.chartedDistrictIds, expected); assert.deepEqual(recalled.reportedDistrictIds, expected);
    assert.deepEqual(recalled.outingDistrictIds, []); assert.deepEqual(recalled.knownSiteIds, [lookout.id]);
    assert.equal(recalled.bySiteId[lookout.id].status, 'reported'); assert.equal(recalled.counts.recorded, 0);
    assert.equal(JSON.stringify(state), original); assert.deepEqual(next.exploration.surveyedDistricts, []);
  }
});

test('V240 keeps campaign and outing provenance distinct, deduplicates surveys and rejects foreign identifiers', () => {
  const cold = sites.filter(site => site.region === 'cold-crown'), glass = sites.filter(site => site.region === 'glass-desert');
  const lookout = cold.filter(site => site.kind === 'vista'), cache = cold.find(site => site.kind === 'cache');
  const camp = cold.find(site => site.kind === 'camp'), unknownCamp = glass.find(site => site.kind === 'camp');
  const state = { ...fresh(), discovered: [lookout[0].id, cache.id, cache.id, 'legacy-cache', '__proto__'],
    exploration: { ...E.emptyExplorationV232(), surveyedDistricts: [cold[0].districtId, glass[0].districtId, glass[0].districtId, 'unknown-district'],
      restedSites: [camp.id, unknownCamp.id, cache.id] } };
  const reported = [lookout[0].id, lookout[1].id, camp.id, camp.id, 'unknown-site', glass[0].districtId];
  const before = JSON.stringify({ state, reported }), knowledge = K.explorationKnowledgeV240(state, reported);
  assert.equal(knowledge.counts.known, 4); assert.equal(knowledge.counts.reported, 3);
  assert.equal(knowledge.counts.recorded, 2); assert.equal(knowledge.counts.newlyRecorded, 1);
  assert.equal(knowledge.counts.charted, 7, 'two regional lookouts still reveal six districts, plus one actual other survey');
  assert.equal(knowledge.reportedDistrictIds.length, 6); assert.equal(knowledge.outingDistrictIds.length, 2);
  assert.equal(knowledge.bySiteId[lookout[0].id].status, 'reported'); assert.equal(knowledge.bySiteId[lookout[0].id].recorded, true);
  assert.equal(knowledge.bySiteId[cache.id].status, 'recorded'); assert.equal(knowledge.bySiteId[cache.id].rested, false);
  assert.equal(knowledge.bySiteId[camp.id].status, 'rested'); assert.equal(knowledge.bySiteId[camp.id].reported, true);
  assert.equal(knowledge.bySiteId[unknownCamp.id].status, 'unexplored', 'an inconsistent rest list does not invent a discovery');
  assert.equal(knowledge.counts.rested, 1); assert.equal(knowledge.bySiteId['unknown-site'], undefined);
  assert.equal(knowledge.bySiteId.__proto__, undefined); assert.equal(knowledge.bySiteId.constructor, undefined);
  assert.equal(JSON.stringify({ state, reported }), before);
});

test('V240 distinguishes a used halt this outing from the same halt already reported on a later outing', () => {
  const camp = sites.find(site => site.kind === 'camp'), { state } = interact(camp);
  const current = K.explorationKnowledgeV240(state), alreadyReported = K.explorationKnowledgeV240(state, [camp.id]);
  assert.equal(current.bySiteId[camp.id].status, 'rested'); assert.equal(current.bySiteId[camp.id].statusLabel, 'Halte utilisée');
  assert.equal(current.bySiteId[camp.id].recorded, true); assert.equal(current.bySiteId[camp.id].reported, false);
  assert.equal(alreadyReported.bySiteId[camp.id].status, 'rested'); assert.equal(alreadyReported.bySiteId[camp.id].reported, true);
  const next = fresh(), later = K.explorationKnowledgeV240(next, [camp.id]);
  assert.equal(later.bySiteId[camp.id].status, 'reported'); assert.equal(later.bySiteId[camp.id].rested, false);
  assert.deepEqual(next.exploration.restedSites, [], 'presentation knowledge never spends a new outing\'s halt');
});

test('V240 presents known sites as consultations while preserving real refusal rules and an unused halt', () => {
  for (const [kind, expected] of [['vista', 'Relire le relevé'], ['cache', 'Consulter la cache'], ['archive', 'Relire la mémoire']]) {
    const site = sites.find(candidate => candidate.kind === kind), state = atSite(site);
    const real = E.explorationInteractionV232(state), original = JSON.stringify(real);
    assert.ok(real); const knowledge = K.explorationKnowledgeV240(state, [site.id]);
    const shown = K.explorationInteractionPresentationV240(real, knowledge);
    assert.equal(shown.action, expected); assert.equal(shown.site, real.site);
    assert.equal(shown.ready, real.ready); assert.equal(shown.reason, real.reason); assert.equal(JSON.stringify(real), original);
    const denied = E.explorationInteractionV232({ ...state, speed: 20 }); assert.equal(denied.ready, false);
    const blocked = K.explorationInteractionPresentationV240(denied, knowledge);
    assert.equal(blocked.action, expected); assert.equal(blocked.ready, false); assert.equal(blocked.reason, denied.reason);
    assert.equal(K.explorationInteractionPresentationV240(real, K.explorationKnowledgeV240(state)), real);
    assert.equal(K.explorationInteractionPresentationV240(real, null), real);
  }
  const camp = sites.find(site => site.kind === 'camp'), state = atSite(camp), real = E.explorationInteractionV232(state);
  const shown = K.explorationInteractionPresentationV240(real, K.explorationKnowledgeV240(state, [camp.id]));
  assert.equal(shown, real); assert.equal(shown.action, 'Se reposer'); assert.equal(shown.ready, true);
  const used = interact(camp).state, reread = E.explorationInteractionV232(used);
  assert.equal(K.explorationInteractionPresentationV240(reread, K.explorationKnowledgeV240(used, [camp.id])).action, 'Relire la halte');
  assert.equal(K.explorationInteractionPresentationV240(null, K.explorationKnowledgeV240(state)), null);
});

test('V240 returns deterministic catalogue-bounded frozen views and stays disabled for historical non-exploration worlds', () => {
  const state = fresh(), ids = sites.map(site => site.id), garbage = Array.from({ length: 2000 }, (_, i) => 'foreign-' + i);
  const reported = [...garbage, ...ids, ...ids].reverse(), first = K.explorationKnowledgeV240(state, reported);
  assert.deepEqual(first, K.explorationKnowledgeV240(state, ids));
  assert.equal(first.sites.length, 60); assert.equal(Object.keys(first.bySiteId).length, 60);
  assert.equal(first.knownSiteIds.length, 60); assert.equal(first.chartedDistrictIds.length, 60);
  assert.equal(first.counts.unexplored, 0); assert.equal(first.counts.totalDistricts, districts.length);
  assert.throws(() => first.knownSiteIds.push('injected'), TypeError);
  assert.throws(() => { first.sites[0].status = 'unexplored'; }, TypeError);
  assert.throws(() => { first.counts.reported = 0; }, TypeError);
  assert.deepEqual(state.discovered, []); assert.deepEqual(state.exploration.surveyedDistricts, []);
  for (const old of [{ ...state, worldVersion: 225 }, { ...state, worldVersion: undefined },
    { ...state, explorationVersion: undefined }, { ...state, explorationVersion: 240 }])
    assert.equal(K.explorationKnowledgeV240(old, ids), null);
});

test('V240 feedback follows accepted production visits and rests, with a separate reread and no held-key repetition', () => {
  for (const kind of ['vista', 'cache', 'archive', 'camp']) {
    const site = sites.find(candidate => candidate.region === 'cold-crown' && candidate.kind === kind);
    const { before, state, events } = interact(site), original = JSON.stringify({ before, state, events });
    const feedback = K.explorationFeedbackV240(before, state, events);
    assert.deepEqual(feedback, { siteId: site.id, kind, x: site.x, y: site.y, label: site.label,
      tick: state.tick, action: kind === 'camp' ? 'rested' : 'recorded' });
    const newLabels = { vista: 'Paysage relevé', cache: 'Cache fouillée', archive: 'Mémoire honorée', camp: 'Halte utilisée' };
    const consultLabels = { vista: 'Relevé consulté', cache: 'Cache consultée', archive: 'Mémoire relue', camp: 'Halte consultée' };
    assert.equal(K.explorationFeedbackLabelV240(feedback, K.explorationKnowledgeV240(state)), newLabels[kind]);
    assert.equal(K.explorationFeedbackLabelV240(feedback, K.explorationKnowledgeV240(state, [site.id])),
      kind === 'camp' ? 'Halte utilisée' : consultLabels[kind], 'an already settled site never advertises another first collection');
    assert.equal(JSON.stringify({ before, state, events }), original);
    const held = W.stepOpenWorldV225(state, { ...idle, interact: true });
    assert.equal(K.explorationFeedbackV240(state, held.state, held.events), null);
    const released = W.stepOpenWorldV225(held.state, idle), reread = W.stepOpenWorldV225(released.state, { ...idle, interact: true });
    const rereadFeedback = K.explorationFeedbackV240(released.state, reread.state, reread.events);
    assert.equal(rereadFeedback?.action, 'reread'); assert.equal(K.explorationFeedbackLabelV240(rereadFeedback), consultLabels[kind]);
  }
});

test('V240 feedback excludes denied E, simultaneous F priority, unrelated POIs and restoration snapshots', () => {
  const site = sites.find(candidate => candidate.kind === 'cache');
  const moving = { ...atSite(site), speed: 30 }, refused = W.stepOpenWorldV225(moving, { ...idle, interact: true });
  assert.equal(refused.state.discovered.includes(site.id), false);
  assert.equal(K.explorationFeedbackV240(moving, refused.state, refused.events), null);
  const camp = sites.find(candidate => candidate.kind === 'camp' && candidate.region === 'pillar-jungle');
  const threatened = { ...atSite(camp), enemies: { 'pillard#0': { x: camp.x + 300, y: camp.y, hp: 100, phase: 'attack', t: 0, cool: 1 } } };
  const blocked = W.stepOpenWorldV225(threatened, { ...idle, interact: true });
  assert.ok(blocked.events.some(event => event.type === 'rest'), 'a real refused camp interaction also emits a rest event');
  assert.equal(blocked.state.discovered.includes(camp.id), false);
  assert.equal(K.explorationFeedbackV240(threatened, blocked.state, blocked.events), null);
  const aboard = atSite(site, 'clan_hoverbike'), dismounted = W.stepOpenWorldV225(aboard, { ...idle, interact: true, toggleMobility: true });
  assert.equal(dismounted.state.mode, 'foot'); assert.equal(dismounted.state.discovered.includes(site.id), false);
  assert.equal(K.explorationFeedbackV240(aboard, dismounted.state, dismounted.events), null);
  const accepted = interact(site);
  assert.equal(K.explorationFeedbackV240(accepted.state, accepted.state, accepted.events), null);
  assert.equal(K.explorationFeedbackV240(accepted.before, { ...accepted.state, tick: accepted.state.tick + 1 }, accepted.events), null);
  assert.equal(K.explorationFeedbackV240(accepted.before, accepted.state, [{ type: 'poi', poi: 'legacy-cache', text: 'Autre lieu' }]), null);
  assert.equal(K.explorationFeedbackV240({ ...accepted.before, worldVersion: 225 }, accepted.state, accepted.events), null);
});

test('V240 campaign knowledge never enters replay state, rest charges, site rewards or settlement idempotence', () => {
  const setup = { ...options, companions: [], convoy: null, expeditions: [], net: false, mountBond: 0 };
  const segments = [[1, 0, 0, 60], [0, 0, 0, 60]], baseline = { energy: 100, condition: 100 };
  const replay = W.replayOpenTravelV227('foot', baseline, setup, segments), original = JSON.stringify(replay);
  const expected = Y.settleWildsV229(undefined, owner, 'knowledge-unvisited', replay, { reserveCeded: false });
  const knowledge = K.explorationKnowledgeV240(replay, sites.map(site => site.id));
  assert.equal(knowledge.counts.reported, 60); assert.equal(knowledge.counts.charted, 60);
  assert.equal(JSON.stringify(replay), original); assert.deepEqual(replay.exploration.restedSites, []);
  assert.deepEqual(W.replayOpenTravelV227('foot', baseline, setup, segments), replay);
  assert.deepEqual(Y.settleWildsV229(undefined, owner, 'knowledge-unvisited', replay, { reserveCeded: false }), expected);
  assert.deepEqual(expected.state.materials, {}); assert.equal(expected.honorDelta, 0);
  const cache = sites.find(site => site.kind === 'cache'), visited = interact(cache).state;
  const actualReward = Y.settleWildsV229(undefined, owner, 'knowledge-actual-cache', visited, { reserveCeded: false });
  K.explorationKnowledgeV240(visited, sites.map(site => site.id));
  assert.deepEqual(Y.settleWildsV229(undefined, owner, 'knowledge-actual-cache', visited, { reserveCeded: false }), actualReward);
  assert.ok(Object.keys(actualReward.state.materials).length > 0, 'only the real E interaction supplies this cache reward');
  assert.equal(Y.settleWildsV229(actualReward.state, owner, 'knowledge-actual-cache', visited, { reserveCeded: false }), null);
});
