// Lot X · vrais combats des missions (docs/campagne/ISLES_LOT_X_COMBATS_REELS_20261216.md) : les deux défauts trouvés en
// jouant les missions par le vrai combat (scripts/qa-isles-lot-x-20261216.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMissionsV1";
export * from "./app/game/isles/islesFaunaV1";
export * from "./app/game/isles/islesVieFaunaV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const BASE = json('app/game/data/islesMissionsV1.json'), ILES = json('app/game/data/islesMissionsIlesV1.json');
const LIVING = json('app/game/data/islesLivingWorldV1.json'), SOURCE = json('app/game/data/islesArchipelagoV1.json');
const MIND = json('app/game/data/islesLegendaryMindV1.json');
const RULES = F.islesMissionsWithSignatureV1(F.islesMissionsMergeV1(BASE, ILES), MIND.islands);
const world = F.createArchipelagoWorldV1(SOURCE, 900, LIVING);
const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
/** Every mission done but `keep`, so that only it can be found. */
const doneBut = keep => Object.fromEntries(RULES.list.filter(item => item.id !== keep).map(item => [item.id, 'done']));
const ctx = (over = {}) => ({hunter: {x: 0, y: 0, z: 0}, islandId: '', interact: false, interactHeld: false, dt: 0.1, zoneAt, killed: [],
  civilianHurt: false, alert: 0, reported: false, masked: true, night: false, weather: 'clair', season: 'printemps', ...over});

test('G au repère d\'une mission de nuit, de jour : la mission ne part pas, mais le repère dit de revenir de nuit', () => {
  const mission = RULES.list.find(item => item.id === 'I-IL-SW-01');
  assert.equal(mission.night, true);
  const cue = F.islesMissionCuesV1(RULES, 99, doneBut(mission.id), mission.island, zoneAt, 'clair', 'printemps').find(item => item.mission.id === mission.id);
  assert.ok(cue, 'le repère se montre de jour');
  const at = {x: cue.x + 1, y: 0, z: cue.z};
  const day = F.stepIslesMissionV1(RULES, F.createIslesMissionStateV1(), 99, doneBut(mission.id), ctx({hunter: at, islandId: mission.island, interact: true}));
  assert.equal(day.state.id, null);
  assert.deepEqual(day.events.map(event => event.type), ['read']);
  assert.match(day.events[0].text, /nuit/);
  assert.ok(day.events[0].text.includes(mission.discover.cue));
  // Sans G, rien n'est dit ; de nuit, G lance la mission comme avant.
  assert.equal(F.stepIslesMissionV1(RULES, F.createIslesMissionStateV1(), 99, doneBut(mission.id), ctx({hunter: at, islandId: mission.island})).events.length, 0);
  const night = F.stepIslesMissionV1(RULES, F.createIslesMissionStateV1(), 99, doneBut(mission.id), ctx({hunter: at, islandId: mission.island, interact: true, night: true}));
  assert.equal(night.state.id, mission.id);
});

test('une mission de jour trouvée de jour ne reçoit pas la phrase de nuit', () => {
  const mission = RULES.list.find(item => item.id === 'I-IL-HP-01');
  const cue = F.islesMissionCuesV1(RULES, 99, doneBut(mission.id), mission.island, zoneAt, 'clair', 'printemps').find(item => item.mission.id === mission.id);
  const out = F.stepIslesMissionV1(RULES, F.createIslesMissionStateV1(), 99, doneBut(mission.id), ctx({hunter: {x: cue.x, y: 0, z: cue.z}, islandId: mission.island, interact: true}));
  assert.equal(out.state.id, mission.id);
  assert.ok(!out.events.some(event => event.text?.includes(F.ISLES_MISSION_NIGHT_CUE_V1)));
});

test('étape « prey » : la bête attendue, sa zone et un id propre à chaque bête prise ; rien hors d\'une étape prey', () => {
  const mission = RULES.list.find(item => item.id === 'I-IL-HP-01'), step = mission.steps.findIndex(item => item.kind === 'prey');
  const state = {...F.createIslesMissionStateV1(), id: mission.id, step};
  assert.deepEqual(F.islesMissionPreyV1(RULES, state), {species: 'ours-brun', zone: '2.1', island: 'hollowpine', id: 'mission:I-IL-HP-01:' + step + ':0'});
  assert.equal(F.islesMissionPreyV1(RULES, {...state, prey: 1}).id, 'mission:I-IL-HP-01:' + step + ':1');
  assert.equal(F.islesMissionPreyV1(RULES, {...state, step: 0}), null);
  assert.equal(F.islesMissionPreyV1(RULES, F.createIslesMissionStateV1()), null);
  assert.ok(ILES.discovery.preyCallMeters > 0, 'distance réglable dans les données');
});

test('la bête appelée par l\'étape est un adulte ordinaire de son espèce, posé une fois sur un sol qu\'elle tient', () => {
  const at = zoneAt('2.1'), id = 'mission:I-IL-HP-01:2:0';
  const state = F.islesFaunaSpawnMissionPreyV1(F.createIslesFaunaV1(SOURCE.seed), LIVING, world, 'ours-brun', at, id);
  const bear = state.animals.find(animal => animal.id === id);
  assert.ok(bear);
  assert.equal(bear.species, 'ours-brun');
  assert.equal(bear.health, LIVING.species['ours-brun'].health);
  assert.equal(bear.honor, LIVING.species['ours-brun'].honor);
  assert.equal(bear.legendary, undefined);
  assert.ok(Math.hypot(bear.x - at.x, bear.z - at.z) < 60 * world.map.tileMeters);
  // Un adulte pour la vie des îles : sa prise n'est jamais une faute « jeune » ou « mère ».
  assert.equal(F.islesVieMemberV1({eco: {}, species: LIVING.species}, bear, 1, 0).role, 'adulte');
  assert.equal(F.islesFaunaSpawnMissionPreyV1(state, LIVING, world, 'ours-brun', at, id), state, 'posée une seule fois');
  assert.equal(F.islesFaunaSpawnMissionPreyV1(state, LIVING, world, 'inconnue', at, 'x'), state);
  // Elle meurt sous les coups comme toute bête, et rapporte son espèce (lue par l'étape prey).
  const hit = F.damageIslesFaunaV1(state, id, 9999);
  assert.equal(hit.killed, true);
  assert.equal(hit.species, 'ours-brun');
});

test('repère à portée : le rayon de sa découverte, au moins le rayon d\'interaction (le G va au repère avant un véhicule)', () => {
  const mission = RULES.list.find(item => item.id === 'I-IL-SW-01');
  const cue = {x: 100, z: 100, mission};
  const radius = Math.max(mission.discover.radius, RULES.interactRadius);
  assert.equal(F.islesMissionCueInReachV1(RULES, cue, {x: 100 + radius - 0.1, z: 100}), true);
  assert.equal(F.islesMissionCueInReachV1(RULES, cue, {x: 100 + radius + 0.1, z: 100}), false);
  assert.equal(F.islesMissionCueInReachV1(RULES, {x: 0, z: 0, mission: {}}, {x: RULES.interactRadius, z: 0}), true);
});
