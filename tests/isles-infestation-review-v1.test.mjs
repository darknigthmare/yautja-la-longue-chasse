// The Isles · Infestation · remarks of the review of PR #333 (Codex): what the game charges, credits and tells.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationPlayV1";
export {islesInfestationSlotKeyV1} from "./app/game/isles/islesSceneV1";
export {islesPeopleCellV1} from "./app/game/isles/islesPeopleV1";
export {islesFaunaCellV1, ISLES_FAUNA_TUNING_V1} from "./app/game/isles/islesFaunaV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {createIslesTransportNetworkV1} from "./app/game/isles/islesTransportV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const world = P.createArchipelagoWorldV1(source, 900, living, P.islesUndergroundPlacesV1());
const ground = (x, z) => world.tileAt(Math.floor(x / world.map.tileMeters), Math.floor(z / world.map.tileMeters));
const network = P.createIslesTransportNetworkV1(living, source, ground);
const CELL = living.people.population.cellMeters, FAUNA_CELL = P.ISLES_FAUNA_TUNING_V1.cellMeters, CLOCK = {hour: 21, day: 0};
const siteById = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const entrances = world.underground ? P.islesUndergroundEntrancesV1(world.underground, siteById) : [];
const faunaMemo = new Map();
function cell(cx, cz) {
  const beings = [];
  for (const group of P.islesPeopleCellV1(living.people, world, cx, cz, source.seed, CLOCK)) group.members.forEach((member, i) =>
    beings.push({id: cx + ':' + cz + ':p:' + group.key + ':' + i, species: group.type, person: true, child: P.islesInfestationChildTypeV1(group.type),
      kind: group.role === 'armed' ? 'arme' : 'civil', x: member.x, z: member.z}));
  const ratio = FAUNA_CELL / CELL, fx = Math.floor(cx / ratio), fz = Math.floor(cz / ratio), key = fx + ':' + fz;
  if (!faunaMemo.has(key)) faunaMemo.set(key, P.islesFaunaCellV1(living, world, fx, fz, source.seed, CLOCK));
  for (const group of faunaMemo.get(key)) group.members.forEach((member, i) => {
    if (Math.floor(member.x / CELL) === cx && Math.floor(member.z / CELL) === cz) beings.push({id: cx + ':' + cz + ':f:' + group.key + ':' + i, species: group.species, person: false, kind: 'faune', x: member.x, z: member.z});
  });
  return beings;
}
const spec = settings => ({settings, seed: 4242, world, islands: source.islands, scale: source.scale, cellMeters: CELL, cell, entrances, transport: network});
const KIT = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8'));
const CORE = JSON.parse(await readFile('app/game/data/islesInfestationV1.json', 'utf8'));
const MODE = await readFile('app/game/IslesModeV1.tsx', 'utf8');
const SCENE = await readFile('app/game/isles/islesSceneV1.ts', 'utf8');
const fresh = () => { const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay', difficulty: 'apprenti'}));
  return {session, at: P.islesInfestationStartV1(session, world.sites)}; };

test('remarque 1 : une impulsion du pisteur coûte l’énergie du camouflage, et le jeu la débite', () => {
  const {session, at} = fresh(), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  const out = P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: [], trackerToggle: true, maskOnline: true, energy: 100});
  assert.equal(out.trackerEnergy, KIT.tracker.energyPerPulse, 'le coût de l’impulsion est rendu');
  const quiet = P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: [], maskOnline: true, energy: 100});
  assert.equal(quiet.trackerEnergy ?? 0, 0, 'pas d’impulsion, pas de coût');
  assert.match(MODE, /out\.trackerEnergy\) \{ actor = \{\.\.\.actor, cloakEnergy: Math\.max\(0, actor\.cloakEnergy - out\.trackerEnergy\)\}/);
});

test('remarque 2 : l’honneur d’un foyer purgé va au profil, que le HUD lit et que persist() garde', () => {
  assert.match(MODE, /if \(worldProfile && purged\) worldProfile\.honor \+= purged;/);
});

test('remarque 3 : la pause coupe les boucles de l’infestation et la reprise les relance', () => {
  assert.match(MODE, /setPaused\(next\);\s*\n\s*\/\/[^\n]*\n\s*infestationAudio\?\.setPaused\(next\);/);
});

test('remarque 4 : s’opérer soi-même au médikit coûte la vie prévue', () => {
  const {session, at} = fresh(), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  session.game.core.carriers.push({hostId: 'h', hunter: true, species: 'yautja', kind: 'humain', sizeClass: 'moyen', x: at.x, z: at.z, remaining: 600, total: 600});
  const begun = P.islesInfestationActV1(session, hunter, true);
  assert.ok(begun.message, 'extraction commencée');
  let damage = 0, done = false;
  for (let t = 0; t < CORE.gestation.extraction.selfSeconds + 5 && !done; t += 0.5) {
    const out = P.stepIslesInfestationSessionV1(session, 0.5, {hunter, live: []});
    done = out.events.some(event => event.type === 'extraction-done');
    if (done) damage = out.hunterDamage;
  }
  assert.ok(done, 'extraction finie');
  assert.ok(damage >= CORE.gestation.extraction.selfDamage, 'dégâts de l’extraction comptés : ' + damage);
});

test('remarque 5 : un corps qui mue à l’écran change de clé, le pool le reconstruit', () => {
  const larva = P.islesInfestationSlotKeyV1({mesh: 'larve'}), adult = P.islesInfestationSlotKeyV1({mesh: 'guerrier', dna: 'dna:touriste'});
  assert.notEqual(larva, adult);
  assert.notEqual(P.islesInfestationSlotKeyV1({mesh: 'guerrier'}), adult, 'une forme ADN est un autre corps');
  assert.equal(P.islesInfestationSlotKeyV1({mesh: 'oeuf', progress: 0.1}), P.islesInfestationSlotKeyV1({mesh: 'oeuf', progress: 0.9}), 'grandir ne reconstruit pas');
  assert.match(SCENE, /slot\.infestationKey !== islesInfestationSlotKeyV1\(entity\.infestation\)/);
});

test('remarque 6 : un hôte de la scène tué par une autre main emporte sa larve', () => {
  const {session, at} = fresh(), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  const adult = {id: 'a1', species: 'touriste', person: true, x: at.x + 3, z: at.z};
  P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: [adult]});
  session.game.core.carriers.push({hostId: 'live:p:a1', hunter: false, species: 'touriste', kind: 'humain', sizeClass: 'moyen', x: adult.x, z: adult.z, remaining: 3, total: 600});
  const out = P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: [], dead: [adult]});
  assert.ok(out.events.some(event => event.type === 'host-lost'), 'la mort est entendue : ' + out.events.map(e => e.type));
  assert.ok(!session.game.core.carriers.some(carrier => carrier.hostId === 'live:p:a1'));
  let births = 0;
  for (let t = 0; t < 6; t += 0.5) births += P.stepIslesInfestationSessionV1(session, 0.5, {hunter, live: []}).events.filter(event => event.type === 'birth').length;
  assert.equal(births, 0, 'aucune larve ne sort d’un mort');
  assert.deepEqual(out.removed, [], 'déjà mort côté scène : pas de seconde annonce');
});
