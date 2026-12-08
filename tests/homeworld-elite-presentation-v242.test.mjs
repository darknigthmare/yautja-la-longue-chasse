import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const R = loader.load('app/game/homeworldEliteRendererV242.ts');
const Component = loader.load('app/game/HomeworldInstancePanelV241.tsx').default;
const zone = E.eliteZoneV242('elite-cold-crown');
const initial = W.createOpenWorldV225('clan_hoverbike', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237,
  traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242,
  huntsSetupV242: { rankId: 'elite', expeditions: ['cold-crown'], completedContracts: ['cave-cold-crown-guardian'] } });
function state() {
  return { ...initial, x: zone.spawn.x, y: zone.spawn.y, mode: 'foot', instancesV241: { ...initial.instancesV241, activeZoneId: zone.id,
    returnPoint: { x: 17805, y: 4074, heading: 0, elevation: 0, entranceId: zone.id, transportEntered: true } },
    mobilityV238: { ...initial.mobilityV238, parked: { x: 900, y: 900, approach: { x: 964, y: 900 }, heading: 0, energy: 62, condition: 71, heat: 12, hitCooldown: 0, overheated: false } } };
}
const props = current => ({ zone, state: current, tab: 'atlas', mapRef: { current: null }, waypoint: null, route: null, knownDiscoveries: [], onChoose() {} });
const walkElements = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(walkElements)
  : [node, ...walkElements(node.props?.children)];

test('V242 elite panel exposes six sectors, three major quarry, eight patrols and the actual parked transport', () => {
  const current = state(), markup = loader.render('app/game/HomeworldInstancePanelV241.tsx', props(current));
  assert.equal((markup.match(/data-elite-sector-v242=/g) ?? []).length, 6);
  assert.equal((markup.match(/data-elite-quarry-v242=/g) ?? []).length, 3);
  assert.equal((markup.match(/data-elite-patrol-v242=/g) ?? []).length, 8);
  assert.match(markup, /data-elite-transport-v242/); assert.match(markup, /Territoire élite · plein air/);
  assert.match(markup, /Corniche · à pied uniquement/); assert.match(markup, /monture uniquement/);
  assert.doesNotMatch(markup, /par les galeries/); assert.doesNotMatch(markup, /Accueil du clan/);
  const noLocalTransport = { ...current, instancesV241: { ...current.instancesV241, returnPoint: { ...current.instancesV241.returnPoint, transportEntered: false } } };
  assert.doesNotMatch(loader.render('app/game/HomeworldInstancePanelV241.tsx', props(noLocalTransport)), /data-elite-transport-v242/);
});

test('V242 elite journal tracks the two shelters independently and the destination callback uses the real boarding approach', () => {
  const current = state(), rests = zone.features.filter(feature => feature.kind === 'rest');
  current.instancesV241.restedZones = [rests[0].id];
  const markup = loader.render('app/game/HomeworldInstancePanelV241.tsx', { ...props(current), tab: 'journal' });
  const first = markup.split(`data-instance-feature="${rests[0].id}"`)[1].split('</article>')[0];
  const second = markup.split(`data-instance-feature="${rests[1].id}"`)[1].split('</article>')[0];
  assert.match(first, /Halte utilisée/); assert.match(second, /repos disponible/);
  let selected = null;
  const tree = Component({ ...props(current), onChoose: point => { selected = point; } });
  const button = walkElements(tree).find(element => element.props?.['data-elite-transport-v242'] !== undefined);
  assert.ok(button); button.props.onClick();
  assert.deepEqual(selected, { x: 964, y: 900, label: 'Reprendre le véhicule' });
  const boss = walkElements(tree).find(element => element.props?.['data-elite-quarry-v242'] === zone.encounters.find(site => site.kind === 'world-boss').id);
  boss.props.onClick(); assert.equal(selected.x, zone.districts[5].x); assert.equal(selected.y, zone.districts[5].y);
});

test('V242 elite map hit testing uses the same letterboxed projection and ignores foreign or invalid maps', () => {
  const current = state(), width = 960, height = 720, transform = R.eliteMapTransformV242(zone, width, height);
  for (const point of [zone.portals[0], zone.features[0], zone.districts[3], zone.districts[5], current.mobilityV238.parked.approach]) {
    const selected = R.traversalEliteWaypointAtMapV242(current, (transform.x + point.x * transform.scale) / width,
      (transform.y + point.y * transform.scale) / height, width, height);
    assert.ok(selected); assert.equal(selected.zoneId, zone.id); assert.ok(Math.hypot(selected.x - point.x, selected.y - point.y) < .001);
  }
  assert.equal(R.traversalEliteWaypointAtMapV242(current, -1, .5), null);
  assert.equal(R.traversalEliteWaypointAtMapV242(current, NaN, .5), null);
  assert.equal(R.traversalEliteWaypointAtMapV242({ ...current, huntsVersion: undefined }, .5, .5), null);
  assert.equal(R.traversalEliteWaypointAtMapV242({ ...current, instancesV241: { ...current.instancesV241, activeZoneId: 'cave-cold-crown-upper' } }, .5, .5), null);
});
