import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const modules = () => {
  const loader = homeworldSceneSsrV78();
  return { assets: loader.load('app/game/homeworldHuntAssetsV242.ts'), render: loader.load('app/game/homeworldHuntRendererV242.ts'),
    runtime: loader.load('app/game/systems/homeworldHuntsV242.ts'), panel: loader.load('app/game/HomeworldHuntPanelV242.tsx') };
};
const setup = { rankId: 'elite', expeditions: ['cold-crown'], completedContracts: [] };
function nativeImages() {
  const requested = [];
  globalThis.Image = class {
    complete = true; naturalWidth = 1536; naturalHeight = 192;
    set src(value) { this.source = value; requested.push(value); this.onload?.(); }
    get src() { return this.source; }
  };
  return requested;
}
function huntState(runtime, level = -2) {
  const scene = { zoneId: `cave-cold-crown-${level === -2 ? 'lower' : 'upper'}`, region: 'cold-crown', kind: 'cave', level,
    width: 4800, height: 2560, spawn: { x: 650, y: 2050 }, collision: () => false };
  const hunts = runtime.stepHuntsV242(runtime.createHuntsV242(setup), { ...scene.spawn, heading: 0, health: 100, energy: 100 }, scene, {}, 1).hunts;
  return { hunts, scene };
}

test('V242 art bindings reference existing complete six-pose sheets and distinguish roles without inventing asset counts', async () => {
  const { assets } = modules(), sources = new Set();
  assert.equal(Object.keys(assets.HUNT_CREATURE_ART_V242).length, 10);
  for (const [region, entries] of Object.entries(assets.HUNT_CREATURE_ART_V242)) {
    assert.deepEqual(Object.keys(entries).sort(), ['boss', 'giant', 'guard', 'world-boss']);
    const regionSources = assets.huntAssetSourcesV242(region); assert.ok(regionSources.length >= 1 && regionSources.length <= 3);
    for (const entry of Object.values(entries)) {
      assert.equal(entry.provenance, 'existing-v8-original-art'); assert.equal(entry.frameWidth, 256); assert.equal(entry.frameHeight, 192);
      sources.add(entry.src);
    }
    assert.equal(entries.giant.src, entries['world-boss'].src, 'a stronger older regional specimen deliberately reuses its anatomy');
  }
  assert.equal(sources.size, 27);
  for (const source of sources) {
    const bytes = await fs.readFile('public' + source), metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, 1536, source); assert.equal(metadata.height, 192, source); assert.equal(metadata.hasAlpha, true, source);
    const pixels = await sharp(bytes).ensureAlpha().raw().toBuffer();
    for (let frame = 0; frame < 6; frame++) {
      let occupied = 0;
      for (let y = 0; y < 192; y++) for (let x = frame * 256; x < (frame + 1) * 256; x++) if (pixels[(y * 1536 + x) * 4 + 3] > 30) occupied++;
      assert.ok(occupied > 300, source + ' frame ' + frame + ' contains visible anatomy');
    }
  }
});

test('V242 art loader owns at most one regional pack, is idempotent and never loads through an image lookup', () => {
  withTraversalCanvasRecorderV237(() => {
    const requested = nativeImages(), { assets } = modules(); let changes = 0;
    const unsubscribe = assets.subscribeHuntAssetsV242(() => changes++);
    const first = assets.requestHuntAssetsV242('cold-crown'); assert.equal(first.status, 'ready'); assert.equal(first.total, 3);
    assert.equal(assets.requestHuntAssetsV242('cold-crown'), first); assert.equal(requested.length, 3);
    assert.ok(assets.huntAssetImageV242(assets.huntCreatureArtV242('cold-crown', 'guard').src));
    assert.equal(assets.huntAssetImageV242('/game/unrelated.png'), null); assert.equal(requested.length, 3);
    const second = assets.requestHuntAssetsV242('storm-chain'); assert.equal(second.total, 1); assert.equal(second.status, 'ready');
    assert.equal(assets.huntAssetImageV242(assets.huntCreatureArtV242('cold-crown', 'guard').src), null);
    assert.equal(requested.length, 4); assert.ok(changes >= 3);
    assets.releaseHuntAssetsV242(); assert.equal(assets.huntAssetsStateV242().status, 'idle'); unsubscribe();
  });
});

test('V242 art loader ignores stale scene callbacks, rejects invalid sheets and retries a failed pack', () => {
  withTraversalCanvasRecorderV237(() => {
    const requested = [];
    globalThis.Image = class { naturalWidth = 1536; naturalHeight = 192;
      set src(value) { this.source = value; requested.push(this); } get src() { return this.source; } };
    const { assets } = modules(); assets.requestHuntAssetsV242('cold-crown');
    const oldFinish = requested[0].onload;
    assets.requestHuntAssetsV242('storm-chain'); oldFinish();
    assert.equal(assets.huntAssetsStateV242().region, 'storm-chain'); assert.equal(assets.huntAssetsStateV242().loaded, 0);
    const malformed = requested.at(-1); malformed.naturalWidth = 512; malformed.onload();
    assert.equal(assets.huntAssetsStateV242().status, 'error'); assert.equal(assets.huntAssetsStateV242().failed.length, 1);
    assets.retryHuntAssetsV242(); assert.equal(assets.huntAssetsStateV242().status, 'loading'); requested.at(-1).onload();
    assert.equal(assets.huntAssetsStateV242().status, 'ready'); assets.releaseHuntAssetsV242();
  });
});

test('V242 telegraphs project the simulation cone, charge capsule, disc and ring with its safe centre', () => {
  const { render, runtime } = modules(), { hunts, scene } = huntState(runtime), enemy = hunts.zones[scene.zoneId].enemies.at(-1);
  Object.assign(enemy, { x: 1500, y: 1200, attackOrigin: { x: 1500, y: 1200 }, target: { x: 1750, y: 1200 }, heading: 0, attackRadius: 300 });
  for (const attack of ['claw', 'charge', 'slam', 'ring']) {
    enemy.attack = attack;
    const shape = runtime.huntAttackShapeV242(enemy), polygons = render.huntTelegraphPolygonsV242(shape);
    assert.ok(polygons.every(polygon => polygon.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))));
    if (attack === 'ring') {
      assert.equal(polygons.length, 2); assert.equal(runtime.huntShapeContainsV242(shape, enemy.attackOrigin, 0), false);
      for (const p of polygons[0]) assert.ok(Math.abs(Math.hypot(p.x - 1500, p.y - 1200) - shape.outerRadius) < .001);
      for (const p of polygons[1]) assert.ok(Math.abs(Math.hypot(p.x - 1500, p.y - 1200) - shape.innerRadius) < .001);
    } else if (attack === 'charge') {
      assert.equal(polygons.length, 1);
      assert.equal(Math.max(...polygons[0].map(p => p.x)), enemy.target.x + shape.radius);
      assert.equal(Math.min(...polygons[0].map(p => p.x)), enemy.attackOrigin.x - shape.radius);
    } else if (attack === 'slam') {
      assert.equal(Math.max(...polygons[0].map(p => p.x)), enemy.target.x + shape.radius);
    } else assert.deepEqual(polygons[0][0], enemy.attackOrigin);
  }
});

test('V242 renderer selects native poses, preserves the simulation and joins the scene depth queue', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), { hunts, scene } = huntState(m.runtime);
    m.assets.requestHuntAssetsV242(scene.region);
    const enemies = hunts.zones[scene.zoneId].enemies;
    enemies[0].phase = 'pursuit'; enemies[1].phase = 'strike'; enemies[2].hp = 0; enemies[2].phase = 'down';
    const boss = enemies.at(-1); boss.phase = 'windup'; boss.attack = 'ring'; boss.attackRadius = 300; boss.phaseTicks = 33;
    hunts.effects.push({ id: 'foreign', zoneId: 'elite-glass-desert', kind: 'plasma', x: 1130, y: 2050, target: { x: 1200, y: 2050 }, ttl: 18, total: 18 });
    const before = structuredClone(hunts), output = canvas(), context = { hunts, zoneId: scene.zoneId, region: scene.region,
      project: p => ({ x: p.x / 4, y: p.y / 4 }), zoom: .25, viewport: { width: 1600, height: 900 }, reducedMotion: true };
    const queue = [{ depth: 1000, draw: () => {} }], stats = m.render.enqueueHuntsV242(output.getContext('2d'), context, queue);
    assert.equal(stats.visibleEnemies, 4); assert.equal(stats.telegraphs, 2); assert.equal(stats.effects, 0, 'old scene effects are not shown');
    assert.equal(queue.length, 5); assert.equal(stats.nativeSprites, 0);
    queue.sort((a, b) => a.depth - b.depth); queue.forEach(command => command.draw()); assert.equal(stats.nativeSprites, 4);
    const draws = output.calls.filter(call => call.kind === 'drawImage'); assert.equal(draws.length, 4);
    assert.ok(draws.some(draw => draw.args[1] === 256), 'move pose A'); assert.ok(draws.some(draw => draw.args[1] === 768), 'attack pose');
    assert.ok(draws.some(draw => draw.args[1] === 1280), 'death pose');
    assert.ok(output.calls.some(call => call.kind === 'fill' && call.args[0] === 'evenodd'), 'ring centre remains unfilled');
    assert.deepEqual(hunts, before); m.assets.releaseHuntAssetsV242();
  });
});

test('V242 map and world culling keep local positions and omit other scenes', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const m = modules(), { hunts, scene } = huntState(m.runtime), output = canvas();
    const context = { hunts, zoneId: scene.zoneId, region: scene.region, project: p => ({ x: p.x / 10 + 3, y: p.y / 10 + 7 }), zoom: 1,
      viewport: { width: 100, height: 100 } };
    const stats = m.render.drawHuntsV242(output.getContext('2d'), { ...context, project: p => ({ x: p.x + 100000, y: p.y }) });
    assert.equal(stats.visibleEnemies, 0); assert.equal(output.calls.length, 0);
    m.render.paintHuntMapMarkersV242(output.getContext('2d'), context);
    const boss = hunts.zones[scene.zoneId].enemies.at(-1), marker = output.calls.find(call => call.kind === 'fill' && call.path.some(p => p.kind === 'moveTo' && Math.abs(p.args[0] - (boss.x / 10 + 3)) < .001));
    assert.ok(marker); const count = output.calls.length;
    m.render.paintHuntMapMarkersV242(output.getContext('2d'), { ...context, zoneId: 'not-this-scene' }); assert.equal(output.calls.length, count);
  });
});

test('V242 HUD and journal expose actual boss phases, combat costs and pending versus claimed rewards', () => {
  const m = modules(), { hunts, scene } = huntState(m.runtime), enemy = hunts.zones[scene.zoneId].enemies.at(-1);
  enemy.phase = 'recovery'; enemy.phaseIndex = 2; hunts.rangedCooldown = 30;
  const hud = renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntHudV242, { hunts, zoneId: scene.zoneId, region: scene.region,
    player: { ...enemy, energy: 15 }, onAction: () => {} }));
  assert.match(hud, /phase 2\/3/); assert.match(hud, /Ouverture · dégâts renforcés/); assert.match(hud, /<kbd>X<\/kbd>/);
  assert.match(hud, /<kbd>C<\/kbd>/); assert.match(hud, /<kbd>V<\/kbd>/); assert.match(hud, /0\.5 s/); assert.match(hud, /Énergie insuffisante/);
  assert.match(hud, /aria-label="Santé de/); assert.match(hud, /data-hunt-boss=/);
  const journal = renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntJournalV242, { hunts, region: scene.region, zoneId: scene.zoneId, onGuide: () => {} }));
  assert.equal((journal.match(/<article /g) ?? []).length, 3); assert.match(journal, /Récompense après retour/); assert.match(journal, /Accès différé/);
  assert.match(journal, /Guider vers/); assert.match(journal, /un secours ne les consigne pas/);
  hunts.progression.completedContracts.push('cave-cold-crown-guardian');
  const claimed = renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntJournalV242, { hunts, region: scene.region }));
  assert.match(claimed, /Récompense déjà consignée/); assert.doesNotMatch(claimed, /Accès différé/);
});

test('V242 integration draws native cave opponents in the real renderer and keeps legacy cave frames free of hunts', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const loader = homeworldSceneSsrV78(), world = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
    const instances = loader.load('app/game/systems/homeworldInstancesV241.ts'), instanceAssets = loader.load('app/game/homeworldInstanceAssetsV241.ts');
    const huntAssets = loader.load('app/game/homeworldHuntAssetsV242.ts'), renderer = loader.load('app/game/homeworldTraversalRendererV231.ts');
    const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
    const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
    const entrance = instances.instanceEntrancesV241().find(entry => entry.kind === 'cave' && entry.region === 'cold-crown');
    const start = world.createOpenWorldV225('foot', { ...versions, huntsVersion: 242, huntsSetupV242: setup });
    Object.assign(start, { x: entrance.x, y: entrance.y, speed: 0, enemies: {}, patrols: {}, companions: [] });
    let active = world.stepOpenWorldV225(start, { ...idle, interact: true }).state;
    active = world.stepOpenWorldV225(active, idle).state;
    const zone = instances.activeInstanceZoneV241(active); assert.equal(zone.kind, 'cave');
    instanceAssets.requestInstanceAssetsV241(zone.id, zone.kind); huntAssets.requestHuntAssetsV242(zone.region);
    const output = canvas(), before = structuredClone(active); renderer.drawTraversalWorldV231(output, active);
    assert.ok(Number(output.dataset.huntRenderedEnemiesV242) > 0);
    assert.ok(output.calls.some(call => call.kind === 'drawImage' && call.args[0].includes('/ecology/nivalis-k/snow-prowler-sheet.png')));
    assert.deepEqual(active, before);
    const legacy = { ...active }; delete legacy.huntsVersion; delete legacy.huntsV242;
    const old = canvas(); renderer.drawTraversalWorldV231(old, legacy);
    assert.equal(old.dataset.huntRenderedEnemiesV242, undefined);
    assert.ok(!old.calls.some(call => call.kind === 'drawImage' && call.args[0].includes('/ecology/')));
    instanceAssets.releaseInstanceAssetsV241(); huntAssets.releaseHuntAssetsV242();
  });
});

test('V242 integration selects elite thresholds, renders an outdoor extension and preserves a truly local parked transport pose', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const loader = homeworldSceneSsrV78(), world = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
    const instances = loader.load('app/game/systems/homeworldInstancesV241.ts'), instanceAssets = loader.load('app/game/homeworldInstanceAssetsV241.ts');
    const renderer = loader.load('app/game/homeworldTraversalRendererV231.ts'), elite = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
    const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
      huntsVersion: 242, huntsSetupV242: { ...setup, completedContracts: ['cave-cold-crown-guardian'] } };
    const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
    const entrance = instances.instanceEntrancesV241({ huntsVersion: 242 }).find(entry => entry.id === 'elite-cold-crown');
    const start = world.createOpenWorldV225('sand_skimmer', versions);
    Object.assign(start, { x: entrance.x, y: entrance.y, speed: 0, enemies: {}, patrols: {}, companions: [] });
    const selected = renderer.traversalWaypointAtMapV232(start, entrance.x / 96000, entrance.y / 72000);
    assert.deepEqual(selected, { x: entrance.x, y: entrance.y, label: 'Territoire élite · ' + entrance.label });
    const surface = canvas(); renderer.drawTraversalWorldV231(surface, start);
    assert.ok(surface.calls.some(call => call.kind === 'fillText' && String(call.args[0]).includes('Territoire élite')));
    let active = world.stepOpenWorldV225(start, { ...idle, interact: true }).state;
    assert.equal(active.instancesV241.activeZoneId, entrance.zoneId); assert.equal(active.instancesV241.returnPoint.transportEntered, true);
    active = world.stepOpenWorldV225(active, idle).state;
    active = world.stepOpenWorldV225(active, { ...idle, toggleMobility: true }).state;
    assert.equal(active.mode, 'foot'); const parked = structuredClone(active.mobilityV238.parked);
    const zone = elite.eliteZoneV242(entrance.zoneId); instanceAssets.requestInstanceAssetsV241(zone.id, zone.kind);
    const output = canvas(); renderer.drawTraversalWorldV231(output, active);
    assert.equal(output.dataset.eliteZoneV242, zone.id); assert.equal(output.dataset.weatherKind, 'elite');
    assert.equal(output.dataset.parkedTransportVisible, 'true'); assert.equal(output.dataset.parkedTransportArt, 'native');
    assert.equal(output.dataset.parkedTransportX, String(parked.x)); assert.equal(output.dataset.parkedTransportY, String(parked.y));
    const transportDraw = output.calls.find(call => call.kind === 'drawImage' && call.args[0].endsWith('/sand-skimmer-traversal.webp'));
    assert.ok(transportDraw); assert.deepEqual(active.mobilityV238.parked, parked);
    const noLocalTransport = { ...active, instancesV241: { ...active.instancesV241, returnPoint: { ...active.instancesV241.returnPoint, transportEntered: false } } };
    const hidden = canvas(); renderer.drawTraversalWorldV231(hidden, noLocalTransport);
    assert.equal(hidden.dataset.parkedTransportVisible, 'false'); assert.equal(hidden.dataset.parkedTransportArt, 'none');
    assert.ok(!hidden.calls.some(call => call.kind === 'drawImage' && call.args[0].endsWith('/sand-skimmer-traversal.webp')));
    instanceAssets.releaseInstanceAssetsV241();
  });
});
