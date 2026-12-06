import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
const R = loader.load('app/game/systems/homeworldWildsV229.ts');
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const action = { ...idle, interact: true };
const setup = { worldVersion: 231, explorationVersion: 232, companions: [], convoy: null, expeditions: [] };
const sites = E.explorationSitesV232();
const placeAt = (site, extra = {}) => ({
  ...W.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232 }),
  x: site.x, y: site.y, enemies: {}, ...extra,
});

test('V232 : 60 sites distincts, six par région, avec une approche praticable dans les deux sens', () => {
  assert.equal(sites.length, 60);
  assert.equal(new Set(sites.map(site => site.id)).size, 60);
  assert.equal(new Set(sites.map(site => site.line)).size, 60, 'les notes ne sont pas un texte générique répété');
  assert.deepEqual(['camp', 'vista', 'cache', 'archive'].map(kind => sites.filter(site => site.kind === kind).length), [10, 20, 20, 10]);
  for (const region of W.openRegionsForV231(231)) assert.equal(E.explorationSitesV232(region.id).length, 6);
  for (const site of sites) {
    assert.equal(W.regionAtV225(site, 231).id, site.region, site.id);
    assert.equal(W.openCollisionV225(site, 20, 231), false, site.id + ' position');
    assert.equal(T.sampleTerrainV231(site).damage, 0, site.id + ' sol sûr');
    const district = T.regionDistrictsV231().find(d => d.id === site.districtId);
    assert.deepEqual(site.approach[0], T.terrainDistrictApproachV231(district));
    for (let k = 1; k < site.approach.length; k++) {
      const a = site.approach[k - 1], b = site.approach[k], n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 4);
      let previous = a;
      for (let step = 1; step <= n; step++) {
        const p = { x: a.x + (b.x - a.x) * step / n, y: a.y + (b.y - a.y) * step / n };
        assert.equal(W.openCollisionV225(p, 20, 231, previous), false, site.id + ' aller');
        assert.equal(W.openCollisionV225(previous, 20, 231, p), false, site.id + ' retour');
        assert.equal(T.sampleTerrainV231(p).damage, 0, site.id + ' danger sur accès');
        previous = p;
      }
    }
  }
});

test('V232 : chaque site est utilisable avec E, sans répétition des récompenses sur touche maintenue', () => {
  for (const site of sites) {
    const start = placeAt(site);
    assert.equal(E.explorationInteractionV232(start)?.ready, true, site.id);
    const first = W.stepOpenWorldV225(start, action);
    assert.ok(first.state.discovered.includes(site.id), site.id + ' découverte');
    assert.ok(first.events.some(event => event.type === 'poi' || event.type === 'rest'), site.id + ' retour');
    assert.equal(start.discovered.includes(site.id), false, 'le pas précédent reste immuable');
    assert.equal(start.exploration.visitedSites.length, 0);
    let held = first.state;
    for (let n = 0; n < 8; n++) {
      const next = W.stepOpenWorldV225(held, action);
      assert.equal(next.events.filter(event => (event.type === 'poi' && event.poi === site.id) || event.type === 'rest').length, 0, site.id + ' pas de répétition');
      held = next.state;
    }
    const second = W.stepOpenWorldV225(W.stepOpenWorldV225(held, idle).state, action).state;
    assert.equal(second.discovered.filter(id => id === site.id).length, 1);
    assert.equal(second.exploration.visitedSites.filter(id => id === site.id).length, 1);
    assert.equal(second.looted.filter(id => id === site.id).length, site.kind === 'cache' ? 1 : 0);
    assert.equal(second.prayed.filter(id => id === site.id).length, site.kind === 'archive' ? 1 : 0);
    if (site.kind === 'vista') assert.equal(second.exploration.surveyedDistricts.length, 6);
  }
});

test('V232 : les interactions exigent portée, arrêt et activation explicite de la nouvelle exploration', () => {
  const site = sites.find(site => site.region === 'pillar-jungle' && site.kind === 'cache');
  const far = placeAt(site, { x: site.x + 180 });
  assert.equal(E.explorationInteractionV232(far)?.ready, false);
  assert.equal(W.stepOpenWorldV225(far, action).state.discovered.includes(site.id), false);
  const moving = placeAt(site, { speed: 50 });
  assert.equal(E.explorationInteractionV232(moving)?.ready, false);
  assert.equal(W.stepOpenWorldV225(moving, action).state.discovered.includes(site.id), false);
  for (const version of [225, 231]) {
    const old = { ...W.createOpenWorldV225('foot', { worldVersion: version }), x: site.x, y: site.y, enemies: {} };
    assert.equal(old.exploration, undefined);
    assert.equal(E.explorationInteractionV232(old), null);
    assert.equal(W.stepOpenWorldV225(old, action).state.discovered.includes(site.id), false);
  }
  assert.equal(W.validTravelSetupV227(setup), true);
  assert.equal(W.validTravelSetupV227({ ...setup, worldVersion: 225 }), false);
  assert.equal(W.validTravelSetupV227({ ...setup, explorationVersion: 233 }), false);
});

test('V232 : la halte soigne une seule fois, refuse une menace proche et ne répare/recharge aucun véhicule', () => {
  const camp = sites.find(site => site.kind === 'camp' && site.region === 'pillar-jungle');
  const initial = placeAt(camp, { health: 40, energy: 20 });
  const rested = W.stepOpenWorldV225(initial, action).state;
  assert.equal(rested.health, 65);
  assert.ok(rested.energy >= 55 && rested.energy < 55.02);
  assert.deepEqual(rested.exploration.restedSites, [camp.id]);
  const used = W.stepOpenWorldV225({ ...W.stepOpenWorldV225(rested, idle).state, health: 30, energy: 10 }, action).state;
  assert.equal(used.health, 30, 'la même halte ne soigne pas une seconde fois');
  assert.ok(used.energy < 10.02);
  const enemy = { x: camp.x + 300, y: camp.y, hp: 100, phase: 'attack', t: 0, cool: 1 };
  const threatened = placeAt(camp, { health: 40, energy: 20, enemies: { 'pillard#0': enemy } });
  assert.match(E.explorationInteractionV232(threatened).reason, /menace/);
  const blocked = W.stepOpenWorldV225(threatened, action);
  assert.equal(blocked.state.health, 40);
  assert.equal(blocked.state.exploration.restedSites.length, 0);
  assert.equal(blocked.state.discovered.includes(camp.id), false);
  for (const [modelId, isMount] of [['sand_skimmer', false], ['kha_rha', true]]) {
    const s = { ...W.createOpenWorldV225(modelId, { worldVersion: 231, explorationVersion: 232, isMount, energy: 20, condition: 40 }),
      x: camp.x, y: camp.y, heat: 80, enemies: {} };
    const end = W.stepOpenWorldV225(s, action).state;
    assert.equal(end.condition, 40, 'les réparations et blessures restent au registre de soins');
    assert.ok(end.heat <= 35);
    if (isMount) assert.ok(end.energy >= 55 && end.energy < 55.02);
    else assert.equal(end.energy, 20, 'pas de carburant gratuit au bivouac');
  }
  const full = W.stepOpenWorldV225(placeAt(camp, { health: 98, energy: 99 }), action).state;
  assert.equal(full.health, 100); assert.equal(full.energy, 100);
});

test('V232 : le prompt cède E à une frappe prête, et laisse les sites disponibles hors de cette priorité', () => {
  for (const kind of ['cache', 'archive', 'vista']) {
    const site = sites.find(site => site.region === 'pillar-jungle' && site.kind === kind);
    const enemy = { x: site.x + 20, y: site.y, hp: 100, phase: 'attack', t: 0, cool: 2 };
    const state = placeAt(site, { enemies: { 'pillard#0': enemy } });
    const hint = E.explorationInteractionV232(state);
    assert.equal(hint.ready, false);
    assert.match(hint.reason, /Écarte la menace/);
    const combat = W.stepOpenWorldV225(state, action);
    assert.ok(combat.events.some(event => event.type === 'hit' && event.enemy === 'pillard#0'));
    assert.ok(combat.state.enemies['pillard#0'].hp < enemy.hp);
    assert.equal(combat.state.discovered.includes(site.id), false);

    for (const changed of [
      { enemies: { 'pillard#0': { ...enemy, x: site.x + 250 } } },
      { enemies: { 'pillard#0': { ...enemy, phase: 'warning', t: 30 } } },
      { hitCooldownLife: .5 },
    ]) {
      const available = { ...state, ...changed };
      assert.equal(E.explorationInteractionV232(available).ready, true, kind + ' hors priorité de frappe');
      const used = W.stepOpenWorldV225(available, action);
      assert.equal(used.events.some(event => event.type === 'hit'), false);
      assert.equal(used.state.discovered.includes(site.id), true);
    }
  }
});

test('V232 : cache, mémoire et découvertes restent uniques après règlement et rechargement du registre', () => {
  const owner = '2026-12-04T00:00:00.000Z';
  let end = placeAt(sites[0]);
  for (const site of sites) {
    end = { ...end, x: site.x, y: site.y, enemies: {}, speed: 0 };
    end = W.stepOpenWorldV225(W.stepOpenWorldV225(end, idle).state, action).state;
  }
  assert.equal(E.explorationProgressV232(end.discovered).discovered, 60);
  const settled = R.settleWildsV229(null, owner, 'terrain-0001', end, { reserveCeded: false });
  assert.ok(settled);
  assert.equal(settled.honorDelta, 10 * R.WILD_HONOR_V229.sanctuaire);
  const saved = R.normalizeWildsV229(JSON.parse(JSON.stringify(settled.state)), owner);
  assert.ok(saved);
  assert.equal(E.explorationProgressV232(saved.discovered).discovered, 60);
  const again = R.settleWildsV229(saved, owner, 'terrain-0002', end, { reserveCeded: false });
  assert.equal(again.honorDelta, 0);
  assert.deepEqual(again.state.materials, settled.state.materials);
  assert.equal(again.state.looted.length, 20);
  assert.equal(again.state.prayed.length, 10);
  assert.equal(R.settleWildsV229(again.state, owner, 'terrain-0002', end, { reserveCeded: false }), null);
  assert.deepEqual(E.explorationProgressV232([...saved.discovered, ...saved.discovered], 'pillar-jungle'),
    { total: 6, discovered: 6, camps: 1, vistas: 2, caches: 2, archives: 1 });
});

test('V232 : ordres du chien compressés puis rejoués identiques, droits de lien toujours respectés', () => {
  const companions = [{ kind: 'hound', id: 'hound-test', name: 'Pisteur', bond: 100 }];
  const config = { ...setup, companions };
  let live = W.createOpenWorldV225('foot', { ...config, expeditions: {} });
  const segments = [];
  const sequence = [
    { ...idle, houndOrder: 'track' }, ...Array.from({ length: 10 }, () => idle),
    { ...idle, houndOrder: 'drive' }, { ...idle, houndOrder: 'attack' },
    { ...idle, houndOrder: 'recall' }, { ...idle, throttle: 1 }, { ...idle, houndOrder: 'track' },
  ];
  let ticks = 0;
  for (const input of sequence) {
    const recorded = W.recordTravelInputV231(segments, input, ticks);
    assert.equal(recorded.recorded, true); ticks = recorded.ticks;
    live = W.stepOpenWorldV225(live, input).state;
  }
  assert.equal(live.hound.order, 'track');
  assert.ok([8, 16, 24, 32].every(flag => segments.some(segment => (segment[2] & 56) === flag)));
  assert.equal(W.validTravelSegmentsV227(JSON.parse(JSON.stringify(segments))), true);
  const replay = W.replayOpenTravelV227('foot', { energy: 100, condition: 100 }, JSON.parse(JSON.stringify(config)), JSON.parse(JSON.stringify(segments)));
  assert.deepEqual(replay, live);
  const young = W.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, companions: [{ ...companions[0], bond: 0 }] });
  const refused = W.stepOpenWorldV225(young, { ...idle, houndOrder: 'track' });
  assert.equal(refused.state.hound.order, 'recall');
  assert.match(refused.state.log, /ne connaît pas/);
  assert.equal(W.validTravelSegmentsV227([[0, 0, 40, 1]]), false, 'code chien hors contrat');
  assert.equal(W.validTravelSegmentsV227([[0, 0, 32, W.OPEN_TRAVEL_MAX_TICKS_V227 + 1]]), false);
});

test('V232 : les drapeaux historiques 0–7 et les versions de terrain rejouent sans activer les nouveaux sites', () => {
  for (const worldVersion of [undefined, 225, 231]) {
    const oldSetup = { companions: [], convoy: null, expeditions: [], ...(worldVersion ? { worldVersion } : {}) };
    const segments = [];
    let live = W.createOpenWorldV225('foot', { worldVersion, energy: 80, condition: 90 });
    for (let n = 0; n < 80; n++) {
      const input = { ...idle, throttle: n % 9 ? 1 : 0, steer: n % 3 ? 0 : 1, brake: n % 11 === 0, boost: n % 2 === 0, interact: n % 7 === 0 };
      W.encodeTravelInputV227(segments, input); live = W.stepOpenWorldV225(live, input).state;
    }
    assert.ok(segments.every(segment => segment[2] <= 7));
    assert.equal(live.exploration, undefined);
    assert.deepEqual(W.replayOpenTravelV227('foot', { energy: 80, condition: 90 }, oldSetup, segments), live);
  }
});
