// The Isles · mode Infestation branché dans le jeu (islesInfestationPlayV1.ts) sur l'archipel réel.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationPlayV1";
export {islesPeopleCellV1} from "./app/game/isles/islesPeopleV1";
export {islesInfestationGridCellV1} from "./app/game/isles/islesInfestationResinV1";
export {islesFaunaCellV1, ISLES_FAUNA_TUNING_V1} from "./app/game/isles/islesFaunaV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {createIslesTransportNetworkV1} from "./app/game/isles/islesTransportV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const rules = JSON.parse(await readFile('app/game/data/islesInfestationPlayV1.json', 'utf8'));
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
const spec = (settings, saved) => ({settings, seed: 4242, world, islands: source.islands, scale: source.scale, cellMeters: CELL, cell, entrances, transport: network, saved});

test('les îles du menu, et Halcyon Cay a des sorties tirées de ses quais', () => {
  const list = P.islesInfestationIslandsV1(source.islands);
  assert.ok(list.length >= 14 && list.some(item => item.id === 'halcyon-cay'));
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay', difficulty: 'apprenti'}));
  assert.ok(session.island.exits.length > 0, 'au moins une sortie d’évacuation');
  assert.ok(session.island.exits.every(exit => world.placeAt(exit.x, exit.z)?.islandId === 'halcyon-cay'));
  assert.equal(session.islandName, 'Halcyon Cay');
});

test('un enfant de la scène n’est jamais un hôte ; un adulte de la scène l’est', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay'}));
  const at = P.islesInfestationStartV1(session, world.sites);
  P.stepIslesInfestationSessionV1(session, 0, {hunter: {id: 'h', x: at.x, z: at.z, facing: 0, alive: true},
    live: [{id: 'e1', species: 'lyceen', person: true, x: at.x + 2, z: at.z}, {id: 'a1', species: 'touriste', person: true, x: at.x + 3, z: at.z}]});
  const near = session.island.beingsNear(at.x, at.z, 10, 0).map(being => being.id);
  assert.ok(!near.includes('live:p:e1'));
  assert.ok(near.includes('live:p:a1'));
});

test('une partie se joue : largage, œufs, éclosions hors champ, cibles, vue, HUD, sauvegarde et reprise', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay', difficulty: 'apprenti', seederPace: 'rapide'}));
  const at = P.islesInfestationStartV1(session, world.sites), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  const seen = {};
  let opened = 0, layAt = null;
  for (let t = 0; t < 900 && !session.game.core.outcome; t += 0.5) {
    const out = P.stepIslesInfestationSessionV1(session, 0.5, {hunter, live: []});
    for (const event of out.events) seen[event.type] = (seen[event.type] ?? 0) + 1;
    if (out.events.some(event => event.type === 'lay') && layAt === null) layAt = t;
    opened += out.events.filter(event => event.type === 'egg-open' || event.type === 'hatch').length;
  }
  assert.ok(seen.landing >= 1 && seen.lay >= 1, 'le Semeur a atterri et pondu : ' + JSON.stringify(seen));
  assert.ok(opened > 0 || seen.latch > 0, 'des œufs s’ouvrent loin du chasseur : ' + JSON.stringify(seen));
  const egg = session.game.core.eggs[0] ?? null;
  const view = P.islesInfestationViewV1(session, egg ?? session.game.core.seeder);
  assert.ok(view.bodies.length > 0, 'la scène a des corps à dessiner');
  const hud = P.islesInfestationHudV1(session, hunter);
  assert.equal(hud.island, 'Halcyon Cay');
  assert.ok(hud.count.total >= 0 && typeof hud.seeder.label === 'string');
  if (egg) {
    const target = P.islesInfestationTargetsV1(session, egg, 5).find(item => item.kind === 'egg');
    assert.ok(target, 'l’œuf est une cible');
    const hit = P.islesInfestationStrikeV1(session, target.id, 500, {weaponId: 'wristblades', contact: 'blade', distance: 1});
    assert.ok(hit.events.some(event => event.type === 'egg-destroyed'));
  }
  assert.ok(!P.islesInfestationTargetsV1(session, session.game.core.seeder, 50).some(item => item.id.includes('seeder') || item.id.includes('semeur')), 'le Semeur est intouchable');
  const saved = JSON.parse(JSON.stringify(P.islesInfestationSessionSaveV1(session, 1)));
  assert.ok(P.islesInfestationSaveResumableV1(saved) || session.game.core.outcome);
  const back = P.createIslesInfestationSessionV1(spec({islandId: 'verdant'}, saved));
  assert.equal(back.settings.islandId, 'halcyon-cay', 'la reprise garde l’île de la partie');
  assert.equal(back.game.core.time, session.game.core.time);
  assert.equal(back.game.core.eggs.length, session.game.core.eggs.length);
});

test('le lance-braise brûle un œuf devant le chasseur et se vide', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay'}));
  const at = P.islesInfestationStartV1(session, world.sites);
  const egg = {id: 'oeuf-test', x: at.x, z: at.z + 3, health: 30, state: 'dormant', timer: 0, lay: 0};
  session.game.core.eggs.push(egg);
  let destroyed = false;
  for (let i = 0; i < 20 && !destroyed; i++) {
    const out = P.stepIslesInfestationSessionV1(session, 0.1, {hunter: {id: 'h', x: at.x, z: at.z, facing: 0, alive: true}, live: [], firing: true});
    destroyed = out.events.some(event => event.type === 'egg-destroyed');
  }
  assert.ok(destroyed, 'l’œuf a brûlé');
  assert.ok(session.fire.fuel < 24);
});

test('le lance-braise se recharge et la forge répare au repaire seulement ; jamais ailleurs', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay'}));
  const at = P.islesInfestationStartV1(session, world.sites), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  session.fire = {fuel: 4, burning: false}; session.wear = {version: 1, blades: {wristblades: 0.4}, armor: 0.5};
  for (let i = 0; i < 50; i++) P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: []});
  assert.equal(session.fire.fuel, 4, 'loin du repaire, rien ne revient');
  assert.deepEqual([session.wear.blades.wristblades, session.wear.armor], [0.4, 0.5]);
  assert.equal(P.islesInfestationHudV1(session, hunter).forge, false);
  for (let i = 0; i < 10; i++) P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live: [], atForge: true});
  assert.ok(session.fire.fuel > 4, 'au repaire, le carburant revient');
  assert.ok(session.wear.blades.wristblades > 0.4 && session.wear.armor > 0.5, 'la forge répare');
  const hud = P.islesInfestationHudV1(session, hunter);
  assert.equal(hud.forge, true);
  assert.ok(hud.wear.blade > 0.4 && hud.fire.fuel > 4);
});

test('une résine qui retient un hôte vivant est épargnée par le lance-braise', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay'}));
  const game = {hive: {hives: [{alive: true, cocoons: [{x: 10, z: 10}]}, {alive: false, cocoons: [{x: 50, z: 50}]}]}};
  assert.equal(P.islesInfestationResinHoldsHostV1(game, {x: 11, z: 10}, 2), true);
  assert.equal(P.islesInfestationResinHoldsHostV1(game, {x: 20, z: 10}, 2), false);
  assert.equal(P.islesInfestationResinHoldsHostV1(game, {x: 50, z: 50}, 2), false, 'une ruche morte ne retient plus personne');
  assert.ok(session.game.hive.hives.every(hive => Array.isArray(hive.cocoons)));
});

test('le chasseur pris s’arrache à force de touches ; une issue a un texte', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay', difficulty: 'apprenti'}));
  const at = P.islesInfestationStartV1(session, world.sites);
  session.game.core.parasites.push({id: 'par-test', x: at.x, z: at.z, health: 18, state: 'latched', timer: 5, age: 0, targetId: 'h', targetHunter: true, taps: 0});
  assert.ok(P.islesInfestationHudV1(session, {...at, id: 'h'}).grab);
  let torn = false;
  for (let i = 0; i < 20 && !torn; i++) torn = P.islesInfestationStruggleV1(session, 'h').some(event => event.type === 'torn-off');
  assert.ok(torn);
  for (const reason of ['purge', 'chasseur-mort', 'chasseur-eclos', 'ile-submergee']) assert.ok(rules.texts['outcome-' + reason]);
});

test('la vue dessine la ruche : cœur, nids, hôtes collés tournés vers le dehors, résine avec bord et cœur', () => {
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay', difficulty: 'apprenti', seederPace: 'rapide'}));
  const at = P.islesInfestationStartV1(session, world.sites), grid = session.game.grid, resin = session.game.hive.resin;
  const site = {x: at.x, z: at.z}, index = 0;
  const castes = {ouvrier: 0, guerrier: 0};
  session.game.hive.hives.push({id: 'ruche-test', index, kind: 'mother', parent: null, alive: true, bornAt: 0, site, nests: [{id: 'nid-a', x: at.x + 4, z: at.z}],
    pool: {...castes}, out: {...castes}, species: {}, eggs: 0, cocoons: [{id: 'cocon-a', x: at.x, z: at.z + 6, kind: 'humain', egg: false}],
    queen: {state: 'none', health: 0, timer: 0, calm: 0, cooldown: 0, lay: 0}, boost: 0, hostsBrought: 0, abductCarry: 0, eggCarry: 0, nestTimer: 0, rivalCooldown: 0});
  // Trois cellules en ligne autour du cœur : celle du milieu est entourée sur deux côtés seulement, donc au bord.
  const middle = P.islesInfestationGridCellV1(grid, at.x, at.z);
  for (const cell of [middle - 1, middle, middle + 1]) { resin.owner[cell] = index; resin.density[cell] = 0.6; }
  const view = P.islesInfestationViewV1(session, at);
  const heart = view.bodies.find(body => body.structure === 'coeur'), nest = view.bodies.find(body => body.structure === 'nid');
  const cocoon = view.bodies.find(body => body.cocoon);
  assert.ok(heart && Math.hypot(heart.x - site.x, heart.z - site.z) < 1e-6, 'le cœur est au site de la ruche');
  assert.ok(nest, 'un nid est dessiné');
  assert.ok(cocoon && cocoon.host?.person === true, 'un hôte humain est collé à la paroi');
  assert.ok(Math.abs(cocoon.facing - Math.atan2(0, 6)) < 1e-6, 'l’hôte regarde vers le dehors, à l’opposé du cœur');
  const cells = view.resin.filter(cell => cell.owner === index);
  assert.ok(cells.length >= 3, 'la résine de la ruche est vue');
  assert.ok(cells.every(cell => cell.edge === true && cell.hx === site.x && cell.hz === site.z), 'chaque cellule connaît son bord et le cœur de sa ruche');
});

test('enfants : une seule liste de mots (celle de l’ADN), marqués protégés, jamais hôtes ni cibles', async () => {
  const dna = JSON.parse(await readFile('app/game/data/islesInfestationDnaV1.json', 'utf8'));
  assert.equal(rules.childWords, undefined, 'plus de seconde liste dans les données de la scène');
  for (const word of dna.exclusions.words.enfant) assert.equal(P.islesInfestationChildTypeV1(word), true, word);
  for (const [type, entry] of Object.entries(living.people.types)) if (entry.child || entry.minor) assert.equal(P.islesInfestationChildTypeV1(type), true, type);
  assert.equal(P.islesInfestationChildTypeV1('touriste'), false);
  assert.equal(P.islesInfestationProtectedV1({species: 'enfant', person: true}), true);
  assert.equal(P.islesInfestationProtectedV1({species: 'touriste', person: true, child: true}), true, 'le drapeau de l’appelant suffit');
  assert.equal(P.islesInfestationProtectedV1({species: 'touriste', person: true}), false);
  const session = P.createIslesInfestationSessionV1(spec({islandId: 'halcyon-cay'}));
  const at = P.islesInfestationStartV1(session, world.sites), hunter = {id: 'h', x: at.x, z: at.z, facing: 0, alive: true};
  const live = [{id: 'kid', species: 'enfant', person: true, x: at.x, z: at.z + 2}, {id: 'adult', species: 'touriste', person: true, x: at.x + 1, z: at.z + 2}];
  for (let i = 0; i < 20; i++) {
    const out = P.stepIslesInfestationSessionV1(session, 0.1, {hunter, live, firing: true});
    assert.ok(!out.removed.some(item => item.id === 'kid'));
    assert.ok(!session.live.has('live:p:kid'), 'un enfant n’entre jamais dans la partie');
  }
  assert.ok(session.live.has('live:p:adult'));
  assert.ok(P.islesInfestationTargetsV1(session, at, Infinity).every(target => !target.id.includes('kid')));
});
