import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const setup = { owner: 'presentation-v243', completedStages: [], completedContracts: [] };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
function modules() {
  const load = homeworldSceneSsrV78().load;
  return { content: load('app/game/systems/homeworldHuntDiscoveryV243.ts'), discovery: load('app/game/homeworldHuntDiscoveryRendererV243.ts'),
    panel: load('app/game/HomeworldHuntDiscoveryPanelV243.tsx'), hunts: load('app/game/systems/homeworldHuntsV242.ts'),
    regional: load('app/game/systems/homeworldRegionalCombatV243.ts'), render: load('app/game/homeworldHuntRendererV242.ts'),
    hud: load('app/game/HomeworldHuntPanelV242.tsx'), assets: load('app/game/homeworldHuntAssetsV242.ts'),
    elite: load('app/game/systems/homeworldEliteZonesV242.ts'), eliteRender: load('app/game/homeworldEliteRendererV242.ts'),
    world: load('app/game/systems/homeworldOpenWorldV225.ts'), instances: load('app/game/systems/homeworldInstancesV241.ts'),
    instanceAssets: load('app/game/homeworldInstanceAssetsV241.ts'), traversal: load('app/game/homeworldTraversalRendererV231.ts') };
}
function nativeImages() {
  globalThis.Image = class {
    complete = true; naturalWidth = 1024; naturalHeight = 1024;
    set src(value) { this.source = value; if (value.includes('/ecology/')) { this.naturalWidth = 1536; this.naturalHeight = 192; } this.onload?.(); }
    get src() { return this.source; }
  };
}
function combat(m, region = 'ash-marches', regional = true, role = 'boss') {
  const scene = { zoneId: 'elite-' + region, region, kind: 'elite', level: 0, width: 8000, height: 8000,
    spawn: { x: 650, y: 900 }, enemySpawns: [{ id: 'enemy-' + role, role, x: 2200, y: 2200 }], collision: () => false,
    ...(regional ? { regionalCombatVersion: 243 } : {}) };
  const hunts = m.hunts.stepHuntsV242(m.hunts.createHuntsV242({ rankId: 'elite', expeditions: [], completedContracts: [] }),
    { ...scene.spawn, health: 100, energy: 100, heading: 0 }, scene, {}, 1).hunts;
  return { hunts, scene, enemy: hunts.zones[scene.zoneId].enemies[0] };
}
const project = p => ({ x: (p.x - 1000) * .4 + 30, y: (p.y - 1000) * .32 + 40 });
const contextFor = ({ hunts, scene }) => ({ hunts, zoneId: scene.zoneId, region: scene.region, project, zoom: .4, viewport: { width: 1600, height: 900 } });
const textOf = canvas => canvas.calls.filter(call => call.kind === 'fillText').map(call => String(call.args[0])).join('\n');

test('V243 thirty discovery sites use small assemblies from their existing decoded regional pack and leave the examination approach clear', async () => {
  const m = modules(), sites = m.content.huntDiscoverySitesV243(), metadata = new Map();
  assert.equal(sites.length, 30); assert.equal(new Set(sites.map(site => site.region)).size, 10);
  for (const site of sites) {
    const parts = m.discovery.huntDiscoveryAssemblyV243(site), allowed = m.elite.eliteAssetSourcesV242(site.zoneId);
    assert.ok(parts.length >= 3 && parts.length <= 4);
    assert.equal(new Set(parts.map(part => part.id)).size, parts.length);
    for (const part of parts) {
      assert.ok(allowed.includes(part.src), part.src + ' already belongs to this zone pack');
      if (!metadata.has(part.src)) metadata.set(part.src, await sharp(await fs.readFile('public' + part.src)).metadata());
      const art = metadata.get(part.src); assert.equal(art.hasAlpha, true, part.src);
      const height = part.width * art.height / art.width;
      assert.ok(part.y - site.y + height * (1 - part.pivotY) / .8 < -15, 'the sprite bottom stays behind the clear examination point');
      assert.ok(part.width <= 210 && part.width >= 40);
    }
  }
});

test('V243 discovery presentation shares runtime positions and status, draws actual parts at sorted ground pivots and never mutates evidence', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const m = modules(), content = m.content.createHuntContentV243(setup), zoneId = 'elite-cold-crown';
    const sites = m.content.huntDiscoverySitesV243(zoneId), site = sites[0];
    content.study = { siteId: site.id, ticks: 45, start: { x: site.x, y: site.y }, health: 100, startedTick: 1 };
    const before = structuredClone(content), output = canvas(), queue = [];
    const image = src => ({ src, naturalWidth: 100, naturalHeight: 140 });
    const renderContext = { content, zoneId, zoom: 1, project: p => ({ x: p.x + 17, y: p.y * .8 + 29 }), player: site, image };
    const snapshot = m.discovery.huntDiscoveryPresentationV243(content, zoneId);
    assert.deepEqual(snapshot.map(({ id, x, y }) => ({ id, x, y })), sites.map(({ id, x, y }) => ({ id, x, y })));
    assert.equal(snapshot[0].status, 'examining'); assert.equal(snapshot[0].ticks, 45); assert.equal(snapshot[1].status, 'locked');
    const stats = m.discovery.enqueueHuntDiscoveryV243(output.getContext('2d'), renderContext, queue);
    assert.equal(stats.visibleSites, 3); assert.equal(stats.examining, 1); assert.equal(stats.nativeParts, 0);
    queue.sort((a, b) => a.depth - b.depth).forEach(command => command.draw());
    assert.equal(stats.nativeParts, snapshot.flatMap(view => view.parts).length);
    const draws = output.calls.filter(call => call.kind === 'drawImage');
    for (const [index, part] of snapshot.flatMap(view => view.parts).sort((a, b) => a.y - b.y).entries()) {
      const p = renderContext.project(part), height = part.width * 1.4;
      assert.equal(draws[index].args[0], part.src);
      for (const [coordinate, expected] of [p.x - part.width * part.pivotX, p.y - height * part.pivotY, part.width, height].entries())
        assert.ok(Math.abs(draws[index].args[coordinate + 1] - expected) < 1e-8, 'ground pivot and sprite dimensions agree');
    }
    assert.ok(output.calls.some(call => call.kind === 'stroke' && call.path.some(p => p.kind === 'ellipse' && p.args[0] === site.x + 17 && p.args[1] === site.y * .8 + 29)));
    assert.deepEqual(content, before);
    const hidden = canvas(), hiddenQueue = [];
    assert.equal(m.discovery.enqueueHuntDiscoveryV243(hidden.getContext('2d'), { ...renderContext, viewport: { width: 100, height: 100 }, project: p => ({ x: p.x + 1e6, y: p.y }) }, hiddenQueue).visibleSites, 0);
    assert.equal(hidden.calls.length, 0); assert.equal(hiddenQueue.length, 0);
  });
});

test('V243 atlas evidence markers and their selected destination use the exact site coordinate and remain opt-in', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const m = modules(), content = m.content.createHuntContentV243(setup), zone = m.elite.eliteZoneV242('elite-cold-crown');
    const site = m.content.huntDiscoverySitesV243(zone.id)[0], transform = m.eliteRender.eliteMapTransformV242(zone, 960, 720);
    const state = { huntsVersion: 242, huntContentVersion: 243, huntContentV243: content, instancesV241: { activeZoneId: zone.id }, mode: 'foot' };
    const nx = (transform.x + site.x * transform.scale) / 960, ny = (transform.y + site.y * transform.scale) / 720;
    assert.deepEqual(m.eliteRender.traversalEliteWaypointAtMapV242(state, nx, ny), { x: site.x, y: site.y, label: site.label, zoneId: zone.id });
    const legacy = { ...state }; delete legacy.huntContentVersion; delete legacy.huntContentV243;
    assert.notEqual(m.eliteRender.traversalEliteWaypointAtMapV242(legacy, nx, ny)?.label, site.label);
    const output = canvas(); m.discovery.paintHuntDiscoveryMapMarkersV243(output.getContext('2d'), { content, zoneId: zone.id, project: p => ({ x: p.x / 7 + 4, y: p.y / 7 + 8 }) });
    assert.ok(output.calls.some(call => call.kind === 'stroke' && call.path.some(p => p.kind === 'arc' && p.args[0] === site.x / 7 + 4 && p.args[1] === site.y / 7 + 8)));
    assert.ok(textOf(output).includes(site.label));
    const count = output.calls.length; m.discovery.paintHuntDiscoveryMapMarkersV243(output.getContext('2d'), { content, zoneId: 'cave-cold-crown-upper', project });
    assert.equal(output.calls.length, count);
  });
});

test('V243 journal reveals acquired fragments, guides the exact required patrol and distinguishes pending versus reported rewards', () => {
  const m = modules(), region = 'cold-crown', zoneId = 'elite-' + region, content = m.content.createHuntContentV243(setup);
  const sites = m.content.huntDiscoverySitesV243(zoneId), contract = m.content.huntContentContractViewsV243(content, region)[0];
  const props = { content, region, zoneId, onGuide: () => {} }, render = () => renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntDiscoveryPanelV243, props));
  const first = render();
  assert.equal((first.match(/data-discovery-site=/g) ?? []).length, 3); assert.doesNotMatch(first, /data-discovery-fragment=/);
  assert.match(first, /Récompense après retour/); assert.match(first, /Seules les prises accomplies après les relevés/);
  const hunt = contract.steps.find(step => step.target); assert.ok(hunt.target.label);
  assert.ok(first.includes('data-discovery-guide-objective="' + hunt.id + '"'));
  assert.ok(first.includes('Guider vers ' + hunt.target.label));
  assert.doesNotThrow(() => renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntDiscoveryPanelV243, { content, onGuide: () => {} })));
  content.completedStages.push(sites[0].stageId);
  const acquired = render(); assert.ok(acquired.includes(sites[0].fragment)); assert.ok(!acquired.includes(sites[1].fragment));
  assert.match(acquired, /Relevé · à rapporter/);
  content.setup.completedStages = contract.steps.map(step => step.id); content.setup.completedContracts = [contract.id];
  const reported = render(); assert.match(reported, /Récompense déjà consignée/); assert.match(reported, /Consigné au clan/);
  assert.doesNotMatch(reported, /data-discovery-guide-objective=/);
});

test('V243 examination HUD displays canonical hold progress and physical refusal without granting evidence', () => {
  const m = modules(), content = m.content.createHuntContentV243(setup), site = m.content.huntDiscoverySitesV243('elite-cold-crown')[0];
  const base = combat(m, 'cold-crown'), context = { zoneId: site.zoneId, region: site.region, player: { ...site, health: 100, speed: 0, mode: 'foot' }, hunts: base.hunts, tick: 1, input: {} };
  let interaction = m.content.huntContentInteractionV243(content, context);
  const render = value => renderToStaticMarkup(React.createElement(m.panel.HomeworldHuntDiscoveryHudV243, { interaction: value, onExamineHeld: () => {} }));
  assert.equal(interaction.ready, true); assert.match(render(interaction), /Maintenir · examiner/); assert.match(render(interaction), /1,5 s/);
  content.study = { siteId: site.id, ticks: 45, start: { x: site.x, y: site.y }, health: 100, startedTick: 1 };
  interaction = m.content.huntContentInteractionV243(content, context);
  const before = structuredClone(content), progress = render(interaction);
  assert.match(progress, /<progress max="90" value="45"/); assert.match(progress, /Garde <kbd>E<\/kbd> enfoncé sans bouger/);
  assert.deepEqual(content, before);
  content.study = null;
  interaction = m.content.huntContentInteractionV243(content, { ...context, player: { ...context.player, mode: 'vehicle' } });
  assert.match(render(interaction), /Descends de ton transport/); assert.match(render(interaction), /disabled=""/);
});

test('V243 secondary dangers preserve exact shared shapes, warning/active states and safe ring centres after their source is down', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const m = modules();
    for (const profile of Object.values(m.regional.REGIONAL_COMBAT_PROFILES_V243).filter(value => value.hazard)) {
      const state = combat(m, profile.id), { enemy, hunts, scene } = state;
      Object.assign(enemy, { attack: profile.hazard.on, phase: 'recovery', attackOrigin: { x: 2000, y: 2200 }, target: { x: 2450, y: 2200 }, heading: 0, attackRadius: 350 });
      if (enemy.attack === 'charge') enemy.x = 2450;
      const hazard = m.regional.createRegionalHazardV243(enemy, m.hunts.huntAttackShapeV242(enemy), 1); assert.ok(hazard);
      hunts.zones[scene.zoneId].regionalCombatV243.hazards = [hazard]; enemy.hp = 0; enemy.phase = 'down';
      const before = structuredClone(hunts), warning = canvas(), ctx = contextFor(state);
      const stats = m.render.drawHuntsV242(warning.getContext('2d'), { ...ctx, reducedMotion: true });
      assert.equal(stats.regionalHazardsV243, 1); assert.ok(textOf(warning).includes(hazard.label + ' · dans '));
      const capture = m.render.huntRegionalPresentationV243(hunts, scene.zoneId); assert.deepEqual(capture.hazards[0].shape, hazard.shape);
      assert.notEqual(capture.hazards[0].shape, hazard.shape); assert.equal(capture.guards.length, 0);
      assert.ok(warning.calls.some(call => call.kind === 'fill' && call.args[0] === 'evenodd'));
      if (hazard.shape.kind === 'ring') {
        assert.equal(m.hunts.huntShapeContainsV242(hazard.shape, hazard.shape.center, 0), false);
        assert.ok(warning.calls.some(call => call.kind === 'clip' && call.args[0] === 'evenodd' && call.path.filter(p => p.kind === 'moveTo').length === 2));
      }
      assert.deepEqual(hunts, before);
      hazard.phase = 'active'; hazard.remaining = hazard.total = hazard.activeTicks;
      const active = canvas(), activeStats = m.render.drawHuntsV242(active.getContext('2d'), ctx);
      assert.equal(activeStats.regionalHazardsV243, 1); assert.ok(textOf(active).includes(hazard.label + ' · danger actif'));
      const hidden = canvas(); m.render.drawHuntsV242(hidden.getContext('2d'), { ...ctx, zoneId: 'another-zone' }); assert.equal(hidden.calls.length, 0);
    }
  });
});

test('V243 oriented guard, real windup duration, recovery window and shared attack commitment are visible', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), state = combat(m, 'first-city-ruins'), { enemy, hunts, scene } = state;
    m.assets.requestHuntAssetsV242(scene.region);
    enemy.phase = 'windup'; enemy.phaseTicks = enemy.regionalCombatV243.windupTotal / 2;
    const before = structuredClone(hunts), output = canvas(), stats = m.render.drawHuntsV242(output.getContext('2d'), contextFor(state));
    assert.equal(stats.regionalGuardsV243, 1); assert.match(textOf(output), /Garde frontale/);
    assert.ok(output.calls.some(call => call.kind === 'stroke' && call.path.some(p => p.kind === 'ellipse' && Math.abs(p.args[6] - Math.PI / 2) < 1e-8)), 'half the actual windup draws a half-turn');
    assert.deepEqual(hunts, before);
    enemy.phase = 'recovery'; enemy.phaseTicks = 120;
    const recovery = canvas(), recoveryStats = m.render.drawHuntsV242(recovery.getContext('2d'), contextFor(state));
    assert.equal(recoveryStats.regionalGuardsV243, 0); assert.match(textOf(recovery), /Ouverture · 2.0 s/);
    hunts.regionalCombatV243.attackCommitTicks = 18;
    const html = renderToStaticMarkup(React.createElement(m.hud.HomeworldHuntHudV242, { hunts, zoneId: scene.zoneId, region: scene.region, player: enemy, onAction: () => {} }));
    assert.match(html, /Garde des pierres/); assert.match(html, /Geste en cours · 0.3 s/); assert.match(html, /Contourne-le pendant/);
    m.assets.releaseHuntAssetsV242();
  });
});

function enterNative(m, kind, region, content = true) {
  const state = m.world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
    huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [region], completedContracts: ['cave-' + region + '-guardian'] },
    ...(content ? { huntContentVersion: 243, huntContentSetupV243: setup } : {}) });
  const entrance = m.instances.instanceEntrancesV241(state).find(item => item.id === kind + '-' + region);
  Object.assign(state, { x: entrance.x, y: entrance.y, speed: 0, enemies: {}, patrols: {}, companions: [] });
  return m.world.stepOpenWorldV225(m.world.stepOpenWorldV225(state, { ...idle, interact: true }).state, idle).state;
}
test('V243 native rendering integrates site assemblies and clears discovery/secondary-danger metadata across elite, cave and surface contexts', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), elite = enterNative(m, 'elite', 'cold-crown');
    const site = m.content.huntDiscoverySitesV243(elite.instancesV241.activeZoneId)[0]; Object.assign(elite, { x: site.x, y: site.y });
    m.instanceAssets.requestInstanceAssetsV241(elite.instancesV241.activeZoneId, 'elite-wilds'); m.assets.requestHuntAssetsV242('cold-crown');
    const output = canvas(); m.traversal.drawTraversalWorldV231(output, elite);
    assert.ok(Number(output.dataset.huntDiscoveryVisibleV243) >= 1); assert.ok(Number(output.dataset.huntDiscoveryPartsV243) >= 3);
    assert.equal(output.dataset.huntRegionalHazardsV243, '0');
    const cave = enterNative(m, 'cave', 'cold-crown');
    m.instanceAssets.requestInstanceAssetsV241(cave.instancesV241.activeZoneId, 'cave'); m.traversal.drawTraversalWorldV231(output, cave);
    assert.equal(output.dataset.huntDiscoveryVisibleV243, undefined); assert.equal(output.dataset.huntDiscoveryPartsV243, undefined); assert.equal(output.dataset.huntDiscoveryExaminingV243, undefined);
    assert.equal(output.dataset.huntRegionalHazardsV243, '0');
    const surface = m.world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 });
    m.traversal.drawTraversalWorldV231(output, surface);
    assert.equal(output.dataset.huntRegionalHazardsV243, undefined); assert.equal(output.dataset.huntRegionalGuardsV243, undefined);
    assert.equal(output.dataset.huntDiscoveryVisibleV243, undefined);
    m.instanceAssets.releaseInstanceAssetsV241(); m.assets.releaseHuntAssetsV242();
  });
});

test('V242 combat canvas commands remain byte-identical without the V243 scene opt-in', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    nativeImages(); const m = modules(), commands = [];
    for (const region of Object.keys(m.regional.REGIONAL_COMBAT_PROFILES_V243)) {
      m.assets.requestHuntAssetsV242(region);
      for (const [index, role] of ['guard', 'boss', 'giant', 'world-boss'].entries()) {
        const state = combat(m, region, false, role), { enemy } = state;
        enemy.phase = ['pursuit', 'windup', 'strike', 'recovery'][index]; enemy.attack = ['claw', 'charge', 'slam', 'ring'][index];
        enemy.phaseTicks = 23; enemy.attackRadius = 350; enemy.target = { x: 2500, y: 2200 };
        const output = canvas(), stats = m.render.drawHuntsV242(output.getContext('2d'), contextFor(state));
        assert.equal(stats.regionalHazardsV243, undefined); assert.equal(stats.regionalGuardsV243, undefined); assert.equal(m.render.huntRegionalPresentationV243(state.hunts, state.scene.zoneId), null);
        commands.push({ stats, calls: output.calls });
      }
    }
    const digest = createHash('sha256').update(JSON.stringify(commands)).digest('hex');
    // Recorded from the V242 renderer at a0e77c02ed21a599507cff53513590557b055197.
    assert.equal(digest, '92a065d09c3276c08159f88a914fb1248ac4e249d4829bb4510040ff89cd2820');
    m.assets.releaseHuntAssetsV242();
  });
});
