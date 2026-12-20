// Story ISLES-LOT-E: squads of armed humans (IA1), four means of detection and the weather (IA7), the lockdown of ARGOS at
// alert 5 and its tiers (IA8), forbidden zones always open but heavily guarded (LD9).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesSquadsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const R = JSON.parse(await readFile('app/game/data/islesSquadsV1.json', 'utf8'));

const W = 300, TILE = 2;
const map = {id: 'meadow', name: 'meadow', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'nowhere', island: 'nowhere', zone: null})};
const rules = {...living.people, islands: {}};
const NOON = {hour: 12, day: 0}, NIGHT = {hour: 2, day: 0}, CLEAR = {humanSight: 1, noiseCover: 0};
const hunter = (x, z, more = {}) => ({x, y: 0, z, cloaked: false, moving: false, ...more});

function person(id, type, x, z, more = {}) {
  const kind = living.people.types[type];
  return {id, group: 'test', type, label: kind.label, model: type, role: kind.armed ? 'armed' : 'civil', armed: kind.armed, responder: false, period: null,
    x, y: 0, z, yaw: 0, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health: kind.health, maxHealth: kind.health, state: 'idle', dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 0, timer: 5, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null, ...more};
}
const crowd = (people, alert = {}) => ({...F.createIslesPeopleV1(7), settled: true, people, alert: {...F.createIslesPeopleV1(7).alert, ...alert}});
const byId = (state, id) => state.people.find(p => p.id === id);
/** One step of the lot E on a people state. */
function lotE(state, people, more = {}) {
  return F.stepIslesSquadsV1(state, R, {people, peopleRules: rules, world, hunter: hunter(200, 200), island: 'nowhere', dt: 0.1, weatherType: 'clair',
    sites: [], ...more});
}
const patrol = () => crowd([person('m1', 'militaire', 100, 100), person('m2', 'militaire', 106, 100), person('m3', 'militaire', 100, 108),
  person('a1', 'argos', 104, 104), person('kid', 'enfant', 102, 102), person('dog', 'chien', 101, 99), person('cop', 'policier', 400, 400)]);

test('the data never puts a minor in a squad, a post or a wave, and every type exists', () => {
  assert.deepEqual(F.islesSquadsCheckV1(R, rules), []);
  const bad = {...R, lockdown: {...R.lockdown, tiers: [...R.lockdown.tiers, {after: 999, label: 'x', drones: 1, wave: {enfant: 1}}]}};
  assert.ok(F.islesSquadsCheckV1(bad, rules).some(text => text.includes('enfant')));
  assert.equal(R.forbidden.open, true);
});

test('IA1 · armed people close together form one squad: the highest rank leads, roles follow, no child nor dog inside', () => {
  const out = lotE(F.createIslesSquadsV1(), patrol());
  const squads = Object.values(out.state.squads);
  assert.equal(squads.length, 1, 'the far policeman stays alone');
  const [squad] = squads;
  assert.deepEqual([...squad.members].sort(), ['a1', 'm1', 'm2', 'm3']);
  assert.equal(squad.leader, 'a1', 'the ARGOS agent outranks the soldiers');
  assert.equal(squad.roles.a1, 'chef');
  assert.deepEqual(['m1', 'm2', 'm3'].map(id => squad.roles[id]), ['couverture', 'flanc-gauche', 'flanc-droit']);
  assert.equal(byId(out.people, 'kid').squad, undefined);
  assert.equal(byId(out.people, 'dog').squad, undefined);
  assert.equal(byId(out.people, 'm1').squadRole, 'couverture');
  // A child in the data marked armed by mistake would still be kept out.
  assert.equal(F.islesSquadEligibleV1(R, {types: {...rules.types, enfant: {...rules.types.enfant, armed: true}}}, person('kid2', 'enfant', 0, 0, {armed: true})), false);  // Lot AF: a person under a conduct (Le Boucher) hunts alone; without it the same soldier is eligible.
  assert.equal(F.islesSquadEligibleV1(R, rules, person('m9', 'militaire', 0, 0, {armed: true})), true);
  assert.equal(F.islesSquadEligibleV1(R, rules, person('m9', 'militaire', 0, 0, {armed: true, conduct: {mode: 'shadow', silent: true}})), false);
});

test('IA1 · radio: what one member sees reaches the others through the leader after the delay', () => {
  let people = patrol();
  let state = lotE(F.createIslesSquadsV1(), people).state;
  people = {...people, people: people.people.map(p => p.id === 'm1' ? {...p, seeing: true, state: 'combat', lastX: 150, lastZ: 140} : p)};
  let out = lotE(state, people);
  assert.equal(byId(out.people, 'm2').state, 'idle', 'not before the delay');
  state = out.state; people = out.people;
  const heard = [];
  for (let i = 0; i < 16; i++) { out = lotE(state, people); state = out.state; people = out.people; heard.push(...out.events); }
  const m2 = byId(people, 'm2');
  assert.equal(m2.state, 'search');
  assert.deepEqual([m2.lastX, m2.lastZ], [150, 140]);
  assert.ok(heard.some(e => e.type === 'radio' && e.leader === 'a1'));
  assert.equal(byId(people, 'kid').state, 'idle', 'a child is never put on the hunt');
  // A member beyond the reach of the radio hears nothing (the policeman is not of this squad anyway).
  assert.equal(byId(people, 'cop').state, 'idle');
});

test('IA1 · flanking and cover: in combat, flankers go round the last known point, the cover holds', () => {
  let people = patrol();
  let state = lotE(F.createIslesSquadsV1(), people).state;
  people = {...people, people: people.people.map(p => p.id === 'a1' ? {...p, seeing: true, state: 'combat', lastX: 104, lastZ: 140} : p)};
  const out = lotE(state, people);
  const left = byId(out.people, 'm2'), right = byId(out.people, 'm3'), cover = byId(out.people, 'm1');
  assert.equal(cover.squadHold, true);
  assert.ok(Number.isFinite(left.squadGoalX) && Number.isFinite(right.squadGoalX));
  // Both goals stand flank.meters from the point, on either side of the axis point → leader.
  for (const p of [left, right]) assert.ok(Math.abs(Math.hypot(p.squadGoalX - 104, p.squadGoalZ - 140) - R.squads.flank.meters) < 1e-6);
  assert.ok(Math.sign(left.squadGoalX - 104) !== Math.sign(right.squadGoalX - 104), 'one on each side');
  const point = F.islesSquadFlankPointV1(R, {x: 0, z: 0}, {x: 0, z: -10}, 1);
  const angle = Math.atan2(point.x, point.z) * 180 / Math.PI;
  assert.ok(Math.abs(Math.abs(angle) - (180 - R.squads.flank.degrees)) < 1e-6);
  state = out.state;
});

test('IA1 · the people step follows the flank goal out of sight, and the cover does not close in', () => {
  const goal = {squadGoalX: 60, squadGoalZ: 100};
  const fighter = more => crowd([person('f', 'militaire', 100, 100, {state: 'combat', unseen: 0.5, lastX: 100, lastZ: 200, ...more})]);
  const step = (s, player, weather = CLEAR) => F.stepIslesPeopleV1(s, rules, world, player, NOON, weather, 0.25).state;
  let a = fighter({}), b = fighter(goal);
  for (let i = 0; i < 8; i++) { a = step(a, hunter(100, 260)); b = step(b, hunter(100, 260)); }
  assert.ok(byId(a, 'f').z > 101 && Math.abs(byId(a, 'f').x - 100) < 1, 'alone it runs to the last known point');
  assert.ok(byId(b, 'f').x < 99, 'a flanker runs to its flank goal');
  // Cover: the hunter in sight, in range but beyond keepFactor; without hold the soldier closes in.
  const sharp = {humanSight: 2, noiseCover: 0};
  let c = crowd([person('c', 'militaire', 100, 100, {state: 'combat', yaw: 0, seen: 3, fireTimer: 99})]);
  let d = crowd([person('c', 'militaire', 100, 100, {state: 'combat', yaw: 0, seen: 3, fireTimer: 99, squadHold: true})]);
  for (let i = 0; i < 4; i++) { c = step(c, hunter(100, 127), sharp); d = step(d, hunter(100, 127), sharp); }
  assert.ok(byId(c, 'c').z > 100.5);
  assert.equal(byId(d, 'c').z, 100);
});

test('IA1 · fallback: the leader down, the squad falls back and the next in rank takes command', () => {
  let people = patrol();
  let state = lotE(F.createIslesSquadsV1(), people).state;
  people = {...people, people: people.people.map(p => p.id === 'a1' ? {...p, dead: true, state: 'dead', health: 0}
    : ['m1', 'm2', 'm3'].includes(p.id) ? {...p, state: 'combat', seeing: true, lastX: 104, lastZ: 140} : p)};
  const out = lotE(state, people);
  assert.ok(out.events.some(e => e.type === 'fallback' && e.why === 'leader'));
  assert.ok(out.events.some(e => e.type === 'command' && e.leader === 'm1'));
  for (const id of ['m1', 'm2', 'm3']) assert.ok(byId(out.people, id).retreat > 0);
  assert.equal(Object.values(out.state.squads)[0].leader, 'm1');
  // A leader merely gone (despawned far away) hands over without a fallback.
  const away = {...people, people: people.people.filter(p => p.id !== 'a1')};
  const handed = lotE(lotE(F.createIslesSquadsV1(), patrol()).state, away);
  assert.ok(!handed.events.some(e => e.type === 'fallback' || e.type === 'command'));
  assert.equal(Object.values(handed.state.squads)[0].leader, 'm1');
  // Losses: half of a squad down also sends it back.
  const four = crowd([person('s1', 'militaire', 0, 0), person('s2', 'militaire', 4, 0), person('s3', 'militaire', 0, 4), person('s4', 'policier', 4, 4)]);
  let s2 = lotE(F.createIslesSquadsV1(), four).state;
  const hit = {...four, people: four.people.map(p => ['s3', 's4'].includes(p.id) ? {...p, dead: true, state: 'dead'} : {...p, state: 'combat'})};
  const lost = lotE(s2, hit);
  assert.ok(lost.events.some(e => e.type === 'fallback' && e.why === 'losses'));
});

test('IA7 · the weather and the smoke degrade or help each means', () => {
  const clear = F.islesDetectionFactorsV1(R, 'clair', 0), rain = F.islesDetectionFactorsV1(R, 'pluie', 0), smoke = F.islesDetectionFactorsV1(R, 'clair', 1);
  assert.ok(rain.chiens < clear.chiens, 'rain washes the trail');
  assert.ok(rain.thermique > clear.thermique, 'rain sharpens the heat of a body');
  assert.ok(rain.capteurs < clear.capteurs && rain.drones < clear.drones);
  assert.ok(smoke.vision < clear.vision && smoke.chiens < clear.chiens);
  assert.equal(smoke.thermique, clear.thermique, 'smoke does not blind the thermal');
  assert.equal(living.weatherTypes.pluie.thermalContrast, R.detection.weather.pluie.thermique);
  // Ash counts as smoke on its own.
  assert.ok(F.islesDetectionFactorsV1(R, 'cendres', 0).vision < 1);
  const w = F.islesDetectionPeopleWeatherV1(R, {humanSight: 0.8, noiseCover: 0.3, thermalContrast: 1.15}, 'pluie', 0);
  assert.equal(w.scentFactor, 0.55); assert.equal(w.humanSight, 0.8); assert.equal(w.thermalContrast, 1.15);
  assert.ok(F.islesDetectionPeopleWeatherV1(R, CLEAR, 'clair', 1).humanSight < 1);
});

test('IA7 · dogs: the flair finds a cloaked hunter behind their back, the rain washes it out', () => {
  const dog = () => crowd([person('d', 'chien', 100, 100, {yaw: 0})]);
  const near = hunter(100, 90, {cloaked: true});
  const dry = F.stepIslesPeopleV1(dog(), rules, world, near, NIGHT, F.islesDetectionPeopleWeatherV1(R, CLEAR, 'clair', 0), 0.1).state;
  const wet = F.stepIslesPeopleV1(dog(), rules, world, near, NIGHT, F.islesDetectionPeopleWeatherV1(R, CLEAR, 'pluie', 0), 0.1).state;
  assert.equal(byId(dry, 'd').seeing, true);
  assert.equal(byId(wet, 'd').seeing, false);
});

test('IA7 · thermal drones: launched by the alert, they see heat, not a hunter under mud or a roof, and raise the alert', () => {
  const quiet = lotE(F.createIslesSquadsV1(), crowd([], {level: 3, x: 100, z: 100}));
  assert.equal(quiet.state.drones.length, 0);
  const four = lotE(F.createIslesSquadsV1(), crowd([], {level: 4, x: 100, z: 100}), {hunter: hunter(400, 400)});
  assert.equal(four.state.drones.length, 1);
  const drone = four.state.drones[0];
  const f = F.islesDetectionFactorsV1(R, 'clair', 0);
  assert.equal(F.islesDroneSeesV1(R, drone, hunter(drone.x + 40, drone.z, {cloaked: true}), f), true, 'the heat of a cloaked hunter');
  assert.equal(F.islesDroneSeesV1(R, drone, hunter(drone.x + 40, drone.z, {cloaked: true, thermalVisible: false}), f), false, 'the mud hides it');
  assert.equal(F.islesDroneSeesV1(R, drone, hunter(drone.x + 30, drone.z), F.islesDetectionFactorsV1(R, 'clair', 1)), true, 'smoke: the thermal still sees');
  assert.equal(F.islesDroneSeesV1(R, drone, hunter(drone.x + 40, drone.z), F.islesDetectionFactorsV1(R, 'tempete', 0)), false, 'a storm grounds the sight');
  // Under it: the alert moves onto the hunter and rises.
  const people = crowd([], {level: 4, x: 100, z: 100});
  const seen = lotE(four.state, people, {hunter: hunter(drone.x + 5, drone.z + 5)});
  assert.ok(seen.events.some(e => e.type === 'detected' && e.by === 'drone'));
  assert.equal(seen.people.alert.level, 5);
  assert.ok(Math.hypot(seen.people.alert.x - drone.x - 5, seen.people.alert.z - drone.z - 5) < 1e-6);
  const roof = lotE(four.state, people, {hunter: hunter(drone.x + 5, drone.z + 5), covered: true});
  assert.ok(!roof.events.some(e => e.type === 'detected'));
});

test('IA7 · sensors and traps ring each forbidden zone: motion trips a sensor, a wire trips even a still cloaked hunter', () => {
  const sites = [{id: 'I.1', x: 300, z: 300}];
  const ring = F.islesSensorsV1(R, sites);
  assert.equal(ring.length, R.detection.sensors.count);
  assert.deepEqual([...new Set(ring.map(s => s.kind))].sort(), ['capteur', 'piege']);
  for (const s of ring) assert.ok(Math.abs(Math.hypot(s.x - 300, s.z - 300) - R.detection.sensors.ringMeters) < 1e-6);
  const sensor = ring.find(s => s.kind === 'capteur'), trap = ring.find(s => s.kind === 'piege');
  const clear = F.islesDetectionFactorsV1(R, 'clair', 0), rain = F.islesDetectionFactorsV1(R, 'pluie', 0);
  assert.equal(F.islesSensorTripsV1(R, sensor, hunter(sensor.x + 8, sensor.z, {moving: true, cloaked: true}), clear), true);
  assert.equal(F.islesSensorTripsV1(R, sensor, hunter(sensor.x + 8, sensor.z, {moving: false}), clear), false, 'still: nothing moves');
  assert.equal(F.islesSensorTripsV1(R, sensor, hunter(sensor.x + 8, sensor.z, {moving: true}), rain), false, 'the rain drums over the steps');
  assert.equal(F.islesSensorTripsV1(R, trap, hunter(trap.x + 2, trap.z, {cloaked: true}), rain), true);
  const out = lotE(F.createIslesSquadsV1(), crowd([]), {sites, hunter: hunter(trap.x + 1, trap.z, {cloaked: true})});
  assert.ok(out.events.some(e => e.type === 'detected' && e.by === 'piege'));
  assert.equal(out.people.alert.level, 1);
  // Rearmed only after its delay: the same wire does not ring twice in a row.
  const again = lotE(out.state, out.people, {sites, hunter: hunter(trap.x + 1, trap.z, {cloaked: true})});
  assert.ok(!again.events.some(e => e.type === 'detected' && e.id === out.events.find(x => x.type === 'detected').id));
});

test('IA8 · alert 5 locks the island down, then ARGOS rises by tiers; leaving is seen; it lifts with the alert', () => {
  const people = crowd([], {level: 5, x: 150, z: 150, reinforced: 5});
  const first = lotE(F.createIslesSquadsV1(), people, {island: 'ironhook'});
  assert.ok(first.events.some(e => e.type === 'lockdown' && e.island === 'ironhook'));
  assert.equal(first.state.lockdown.tier, 0);
  assert.equal(F.islesSquadsSealedV1(first.state), 'ironhook');
  assert.equal(first.state.drones.length, R.lockdown.tiers[0].drones);
  // 45 s later: the second tier lets ARGOS loose (3 agents and a dog), responders that comb the alert point.
  const second = lotE(first.state, first.people, {island: 'ironhook', dt: 45});
  const tier = second.events.find(e => e.type === 'tier');
  assert.equal(tier.tier, 1); assert.equal(tier.label, 'Ratissage');
  const wave = second.people.people.filter(p => p.id.startsWith('argos:'));
  assert.equal(wave.length, 4);
  assert.ok(wave.every(p => p.responder && p.state === 'search' && !rules.types[p.type].minor));
  assert.deepEqual(wave.map(p => p.type).sort(), ['argos', 'argos', 'argos', 'chien']);
  const third = lotE(second.state, second.people, {island: 'ironhook', dt: 80});
  assert.equal(third.state.lockdown.tier, 2);
  assert.equal(third.state.drones.length, 3);
  assert.equal(F.islesLockdownTierV1(R, 300), 3);
  // Leaving the island under lockdown: the boats see it, the alert follows the hunter.
  const left = lotE(third.state, third.people, {island: 'sea', hunter: hunter(250, 20)});
  assert.ok(left.events.some(e => e.type === 'breach'));
  assert.deepEqual([left.people.alert.x, left.people.alert.z], [250, 20]);
  // Back at a lair: the alert falls, the lockdown lifts.
  const calm = F.islesPeopleClearAlertV1(left.people, rules);
  const lifted = lotE(left.state, calm, {island: 'sea'});
  assert.ok(lifted.events.some(e => e.type === 'lifted'));
  assert.equal(lifted.state.lockdown, null);
  assert.equal(lifted.state.drones.length, 0);
});

test('LD9 · forbidden zones stay open but are heavily guarded; a guard killed does not come back at once', () => {
  for (const zone of Object.keys(living.people.restricted.zones)) {
    const access = F.islesForbiddenAccessV1(R, rules, zone);
    assert.equal(access.open, true, zone + ' is never walled');
    assert.ok(access.guards >= 5, zone + ' is heavily guarded');
  }
  const sites = [{id: 'B.1', x: 300, z: 300}];
  const far = lotE(F.createIslesSquadsV1(), crowd([]), {sites, hunter: hunter(10, 10)});
  assert.equal(far.people.people.length, 0);
  const near = lotE(far.state, far.people, {sites, hunter: hunter(300, 520)});
  const guards = near.people.people.filter(p => p.id.startsWith('poste:B.1:'));
  assert.equal(guards.length, 7);
  assert.ok(guards.every(p => !rules.types[p.type].minor && (p.armed || rules.types[p.type].dog)));
  assert.ok(guards.every(p => Math.abs(Math.hypot(p.x - 300, p.z - 300) - R.forbidden.postMeters) < 3));
  assert.ok(near.events.some(e => e.type === 'post' && e.count === 7));
  // The guards form squads of their own.
  assert.ok(Object.values(near.state.squads).some(s => s.members.some(id => id.startsWith('poste:B.1:'))));
  // One killed, then the hunter walks away (everyone despawns) and comes back: the dead one stays missing.
  const killed = {...near.people, people: near.people.people.map(p => p.id === 'poste:B.1:0' ? {...p, dead: true, state: 'dead'} : p)};
  const marked = lotE(near.state, killed, {sites, hunter: hunter(300, 520)});
  const gone = {...marked.people, people: []};
  const back = lotE(marked.state, gone, {sites, hunter: hunter(300, 520)});
  assert.equal(back.people.people.filter(p => p.id.startsWith('poste:B.1:')).length, 6);
  const later = lotE(back.state, {...back.people, people: []}, {sites, hunter: hunter(300, 520), dt: R.forbidden.respawnSeconds + 1});
  assert.equal(later.people.people.filter(p => p.id.startsWith('poste:B.1:')).length, 7);
});

test('the notes come from the data, throttled', () => {
  const people = crowd([], {level: 5, x: 150, z: 150});
  const out = lotE(F.createIslesSquadsV1(), people, {island: 'ironhook'});
  assert.ok(out.notes.includes(R.text.lockdown));
});
