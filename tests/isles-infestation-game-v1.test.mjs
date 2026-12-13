// Brouillon hors dépôt : DRAFT pointe sur le dossier du brouillon ; dans le dépôt, l'import devient "./app/game/isles/islesInfestationGameV1".
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';

const ROOT = process.cwd(), DRAFT = process.env.INFESTATION_DRAFT ?? path.join(ROOT, 'app/game/isles');
const {build} = createRequire(path.join(ROOT, 'package.json'))('esbuild');
const redirect = {name: 'brouillon', setup(b) {
  b.onResolve({filter: /^\.\.?\//}, args => {
    if (!args.importer.startsWith(DRAFT) || DRAFT.startsWith(ROOT)) return null;
    if (args.path.endsWith('islesInfestationGameV1.json')) return {path: path.join(DRAFT, 'islesInfestationGameV1.json')};
    const target = args.path.startsWith('../data/') ? path.join(ROOT, 'app/game/data', args.path.slice(8)) : path.join(ROOT, 'app/game/isles', args.path.slice(2));
    return b.resolve('./' + path.relative(ROOT, target), {resolveDir: ROOT, kind: args.kind});
  });
}};
const bundled = await build({stdin: {contents: `export * from ${JSON.stringify(path.join(DRAFT, 'islesInfestationGameV1.ts'))};
export * from "./app/game/isles/islesInfestationCoreV1";
export {islesInfestationHiveSheltersV1, islesInfestationHiveCensusV1, ISLES_INFESTATION_HIVE_RULES_V1} from "./app/game/isles/islesInfestationHiveV1";
export {islesInfestationDnaEligibilityV1, ISLES_INFESTATION_DNA_CONTEXT_V1} from "./app/game/isles/islesInfestationDnaV1";
export {islesPeopleCellV1} from "./app/game/isles/islesPeopleV1";
export {islesFaunaCellV1, ISLES_FAUNA_TUNING_V1} from "./app/game/isles/islesFaunaV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: ROOT, loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: [redirect]});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const coreRules = JSON.parse(await readFile('app/game/data/islesInfestationV1.json', 'utf8'));
const G = F.ISLES_INFESTATION_GAME_RULES_V1;

/* ---------- Une vraie île : Halcyon Cay, telle que le jeu la génère ---------- */
const ISLAND = process.env.INFESTATION_ISLAND ?? 'halcyon-cay', SEED = 20261213, HOUR = coreRules.settings.defaults.hour;
const world = F.createArchipelagoWorldV1(source, 900, living, F.islesUndergroundPlacesV1());
const TILE = world.map.tileMeters, CELL = living.people.population.cellMeters, FAUNA_CELL = F.ISLES_FAUNA_TUNING_V1.cellMeters, CLOCK = {hour: HOUR, day: 0};
const plain = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const def = source.islands.find(item => item.id === ISLAND), perKm = source.scale * 1000;
const points = [def.outline, ...(def.parts ?? [])].flat();
const BOUNDS = {minX: Math.min(...points.map(p => p[0])) * perKm, maxX: Math.max(...points.map(p => p[0])) * perKm, minZ: Math.min(...points.map(p => p[1])) * perKm, maxZ: Math.max(...points.map(p => p[1])) * perKm};
const faunaMemo = new Map();
const faunaCell = (fx, fz) => { const key = fx + ':' + fz; if (!faunaMemo.has(key)) faunaMemo.set(key, F.islesFaunaCellV1(living, world, fx, fz, source.seed, CLOCK)); return faunaMemo.get(key); };
/** Les êtres d'une cellule de 64 m : les gens du monde vivant et la faune dont la place tombe dans la cellule. */
function cell(cx, cz) {
  const beings = [];
  for (const group of F.islesPeopleCellV1(living.people, world, cx, cz, source.seed, CLOCK)) group.members.forEach((member, i) => {
    const type = living.people.types[group.type] ?? {}, words = plain(group.type);
    beings.push({id: cx + ':' + cz + ':p:' + group.key + ':' + i, species: group.type, person: true,
      kind: G.census.argosWords.some(word => words.includes(word)) ? 'argos' : group.role === 'armed' || type.armed ? G.census.armedKind : 'civil', x: member.x, z: member.z});
  });
  const ratio = FAUNA_CELL / CELL;
  for (const group of faunaCell(Math.floor(cx / ratio), Math.floor(cz / ratio))) group.members.forEach((member, i) => {
    if (Math.floor(member.x / CELL) === cx && Math.floor(member.z / CELL) === cz) beings.push({id: cx + ':' + cz + ':f:' + group.key + ':' + i, species: group.species, person: false, kind: 'faune', x: member.x, z: member.z});
  });
  return beings;
}
const siteById = id => world.sites.find(site => site.id === id) ?? null;
const SHELTERS = world.underground ? F.islesInfestationHiveSheltersV1(F.ISLES_INFESTATION_HIVE_RULES_V1, F.islesUndergroundEntrancesV1(world.underground, siteById)) : [];
const EXITS = world.sites.flatMap(site => { const words = plain(site.id + ' ' + (site.name ?? '') + ' ' + site.stamp);
  const kind = G.exits.port.some(word => words.includes(word)) ? 'port' : G.exits.aeroport.some(word => words.includes(word)) ? 'aeroport' : null;
  return kind ? [{id: 'sortie-' + site.id, kind, x: site.x, z: site.z}] : []; });
const makeIsland = () => F.islesInfestationGameIslandV1({islandId: ISLAND, bounds: BOUNDS, tileMeters: TILE, tileAt: (tx, tz) => world.tileAt(tx, tz), placeAt: (x, z) => world.placeAt(x, z),
  sites: world.sites, cellMeters: CELL, cell, shelters: SHELTERS, exits: EXITS});
const island = makeIsland();
const clone = value => JSON.parse(JSON.stringify(value));
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ---------- Un chasseur d'essai ---------- */
const BOT = {health: 240, speed: 9, reach: 30, damage: 80, queenDamage: 400, queenReach: 40, taps: 3, follow: 8, step: 0.5};
const newBot = at => ({id: 'chasseur', x: at.x, z: at.z, alive: true, health: BOT.health, seen: {}});
/** Un pas de partie avec son chasseur. `purge` : il suit le Semeur et tue tout ; sinon il attend sans se défendre. */
function tick(game, bot, where, purge, ctx) {
  const core = game.core, seen = bot.seen, note = events => { for (const event of events) seen[event.type] = (seen[event.type] ?? 0) + 1; return events; };
  if (purge) {
    const things = [...core.eggs, ...core.parasites, ...core.carriers.filter(item => !item.hunter), ...core.creatures];
    const hives = game.hive.hives.filter(hive => hive.alive).map(hive => hive.site);
    const seeder = ['rolling', 'laying'].includes(core.seeder.phase) ? [{x: core.seeder.x + BOT.follow, z: core.seeder.z}] : [];
    const goal = [...things, ...(things.length ? [] : hives), ...(things.length || hives.length ? [] : seeder)].sort((a, b) => far(a, bot) - far(b, bot))[0];
    if (goal) { const gap = far(goal, bot), move = Math.min(gap, BOT.speed * BOT.step); if (gap > 1) { bot.x += (goal.x - bot.x) / gap * move; bot.z += (goal.z - bot.z) / gap * move; } }
    if (F.infestationGrabV1(core, bot.id)) for (let i = 0; i < BOT.taps; i++) note(F.infestationStruggleV1(core, bot.id));
    for (const egg of [...core.eggs]) if (far(egg, bot) <= BOT.reach) note(F.islesInfestationGameStrikeV1(game, {kind: 'egg', id: egg.id}, BOT.damage, ctx));
    for (const parasite of [...core.parasites]) if (far(parasite, bot) <= BOT.reach) note(F.islesInfestationGameStrikeV1(game, {kind: 'parasite', id: parasite.id}, BOT.damage, ctx));
    for (const creature of [...core.creatures]) if (far(creature, bot) <= BOT.reach) note(F.islesInfestationGameStrikeV1(game, {kind: 'creature', id: creature.id}, BOT.damage, ctx));
    for (const carrier of [...core.carriers]) if (!carrier.hunter && far(carrier, bot) <= BOT.reach) note(F.islesInfestationGameDeliverV1(game, carrier.hostId, ctx));
    for (const queen of F.islesInfestationGameQueensV1(game, ctx)) if (far(queen, bot) <= BOT.queenReach) note(F.islesInfestationGameStrikeV1(game, {kind: 'queen', id: queen.hive}, BOT.queenDamage, ctx));
    for (const hive of game.hive.hives) for (const cocoon of [...hive.cocoons]) if (far(cocoon, bot) <= BOT.queenReach) note(F.islesInfestationGameCocoonV1(game, cocoon.id, 'finish', ctx));
  }
  const events = note(F.islesInfestationGameStepV1(game, BOT.step, {island: where, hunters: [{id: bot.id, x: bot.x, z: bot.z, alive: bot.alive}]}, ctx));
  for (const event of events) if (event.type === 'attack' && event.hunterId === bot.id) {
    bot.health -= event.damage;
    if (bot.health <= 0) { note(F.infestationHunterDiedV1(core, bot, ctx.core)); bot.health = BOT.health; }
  }
  return events;
}
/** Joue jusqu'à la fin ou `maxSeconds`. `lazySeconds` : le chasseur laisse faire avant de purger ; `passive` : il ne purge jamais. */
function play({difficulty, lazySeconds = 0, passive = false, away = false, maxSeconds, ctx = F.islesInfestationGameContextV1(), where = island, seed = SEED}) {
  const game = F.createIslesInfestationGameV1({islandId: ISLAND, difficulty}, seed, where, ctx);
  const bot = newBot(away ? {x: BOUNDS.minX - 5000, z: BOUNDS.minZ - 5000} : {x: (BOUNDS.minX + BOUNDS.maxX) / 2, z: (BOUNDS.minZ + BOUNDS.maxZ) / 2});
  let peak = 0, hivesSeen = 0;
  while (!game.core.outcome && game.core.time < maxSeconds) {
    if (passive && !away && ['rolling', 'laying'].includes(game.core.seeder.phase)) { bot.x = game.core.seeder.x + 2; bot.z = game.core.seeder.z; }
    tick(game, bot, where, !passive && game.core.time >= lazySeconds, ctx);
    peak = Math.max(peak, F.islesInfestationGameCountV1(game).total); hivesSeen = Math.max(hivesSeen, game.hive.hives.length);
  }
  return {game, bot, peak, hivesSeen};
}
const summary = run => ({fin: run.game.core.outcome, temps: Math.round(run.game.core.time), pic: run.peak, ruches: run.hivesSeen, stats: run.game.core.stats,
  compte: F.islesInfestationGameCountV1(run.game), vus: run.bot.seen, honneur: F.islesInfestationGameHonorV1(run.game).total});

test('île réelle : sol ferme, hôtes réels, abris, grille bornée', () => {
  const grid = F.islesInfestationGameGridV1(island), beings = island.beingsNear((BOUNDS.minX + BOUNDS.maxX) / 2, (BOUNDS.minZ + BOUNDS.maxZ) / 2, 3000, 0);
  console.log('île', ISLAND, 'grille', grid.width + '×' + grid.height, 'maille', grid.cellMeters, 'êtres', beings.length, 'gens', beings.filter(b => b.person).length,
    'espèces', [...new Set(beings.map(b => b.species))].join(','), 'abris', island.shelters.length, 'sorties', island.exits.length);
  assert.ok(grid.width * grid.height <= G.grid.maxCells * 1.1);
  assert.ok(beings.length > 20, 'des êtres vivent sur l’île');
  const walled = beings.filter(b => island.blocked(b.x, b.z));
  console.log('êtres hors sol praticable (mer autour de l’île, arbres)', walled.length, [...new Set(walled.map(b => b.species))].join(','));
  assert.ok(beings.filter(b => b.person).every(b => !island.blocked(b.x, b.z)), 'aucune personne dans un mur');
  assert.ok(beings.some(b => !b.person && island.deepWater(b.x, b.z)) || walled.length > 0, 'des marins comptent parmi les hôtes');
  assert.deepEqual(makeIsland().beingsNear(BOUNDS.minX + 900, BOUNDS.minZ + 900, 400, 123).map(b => [b.id, b.x, b.z]), island.beingsNear(BOUNDS.minX + 900, BOUNDS.minZ + 900, 400, 123).map(b => [b.id, b.x, b.z]));
});

test('harmonisation : une taille de parasite, un enfant n’est jamais un hôte, une seule source d’honneur', () => {
  const ctx = F.islesInfestationGameContextV1();
  assert.equal(ctx.dna.rules.parasite.lengthMeters, coreRules.parasite.sizeMeters);
  assert.equal(ctx.dna.rules.parasite.lengthMeters / ctx.dna.rules.parasite.smallerFactor, coreRules.parasite.sizeMeters * coreRules.parasite.minHostSizeRatio);
  const none = {gone: []}, at = {x: 0, z: 0, kind: 'civil'};
  assert.equal(F.islesInfestationGameEligibleV1(none, {id: 'a', species: 'citadin', person: true, ...at}, ctx), true);
  assert.equal(F.islesInfestationGameEligibleV1(none, {id: 'b', species: 'citadin', person: true, child: true, ...at}, ctx), false);
  assert.equal(F.islesInfestationGameEligibleV1(none, {id: 'c', species: 'lyceen', person: true, ...at}, ctx), false);
  assert.equal(F.islesInfestationGameEligibleV1({gone: ['a']}, {id: 'a', species: 'citadin', person: true, ...at}, ctx), false);
  for (const caste of F.ISLES_INFESTATION_HIVE_RULES_V1.castes.list) assert.ok(G.castes.hive[caste.id], 'caste de ruche reliée : ' + caste.id);
  for (const row of [...Object.values(G.castes.hive), ...Object.values(G.castes.stages), G.castes.parasite, G.castes.default]) {
    assert.ok(row.reward in ctx.rewards.honor.kill.caste, 'caste de récompense connue : ' + row.reward);
    assert.ok(ctx.dna.rules.standard[row.mesh], 'maillage standard connu : ' + row.mesh);
  }
  assert.equal(F.ISLES_INFESTATION_HIVE_RULES_V1.resin.coverage.defeat, coreRules.end.resinDefeatShare, 'un seul seuil de défaite par la résine');
});

test('partie longue : victoire par la purge, ruche comprise', () => {
  const started = Date.now(), run = play({difficulty: 'apprenti', lazySeconds: Number(process.env.INFESTATION_LAZY ?? 900), maxSeconds: 4 * 3600});
  console.log('victoire', JSON.stringify(summary(run)), (Date.now() - started) + ' ms');
  assert.equal(run.game.core.outcome?.result, 'victoire');
  assert.equal(run.game.core.outcome.reason, 'purge');
  assert.equal(F.islesInfestationGameCountV1(run.game).total, 0);
  assert.ok(run.game.core.stats.hostsTaken > 0 && run.game.core.stats.births > 0, 'des hôtes ont été pris et des larves sont nées');
  const honor = F.islesInfestationGameHonorV1(run.game);
  assert.ok(honor.total > 0);
  assert.equal(honor.total, Math.round(honor.subtotal * honor.multiplier), 'l’honneur vient du registre des faits');
  assert.ok(!run.game.gone.some(id => island.being(id, 0)?.child), 'aucun enfant pris');
});

test('partie longue : défaite du chasseur qui ne se défend pas', () => {
  const run = play({difficulty: 'ancien', passive: true, maxSeconds: 2 * 3600});
  console.log('défaite chasseur', JSON.stringify(summary(run)));
  assert.equal(run.game.core.outcome?.result, 'defaite');
  assert.ok(['chasseur-eclos', 'chasseur-mort'].includes(run.game.core.outcome.reason));
});

test('partie longue : défaite par la résine quand la ruche s’étend sans frein', () => {
  const hive = clone(F.ISLES_INFESTATION_HIVE_RULES_V1);
  hive.resin.growth.cellsPerMinute = hive.resin.growth.maxCellsPerMinute = G.grid.maxCells;
  const run = play({difficulty: 'apprenti', passive: true, away: true, maxSeconds: 3 * 3600, ctx: F.islesInfestationGameContextV1({hive})});
  console.log('défaite résine', JSON.stringify(summary(run)));
  assert.equal(run.game.core.outcome?.result, 'defaite');
  assert.equal(run.game.core.outcome.reason, 'ile-submergee');
  assert.ok(run.game.coverage >= coreRules.end.resinDefeatShare);
});

test('sauvegarde puis reprise : la suite est identique', () => {
  const ctx = F.islesInfestationGameContextV1(), game = F.createIslesInfestationGameV1({islandId: ISLAND, difficulty: 'chasseur'}, SEED + 1, island, ctx);
  const bot = newBot({x: (BOUNDS.minX + BOUNDS.maxX) / 2, z: (BOUNDS.minZ + BOUNDS.maxZ) / 2});
  while (game.core.time < 700) tick(game, bot, island, game.core.time >= 500, ctx);
  const saved = JSON.stringify(F.islesInfestationGameSaveV1(game)), other = makeIsland(), resumed = F.islesInfestationGameLoadV1(JSON.parse(saved), other, ctx), twin = clone(bot);
  assert.ok(resumed, 'la sauvegarde se recharge');
  assert.equal(JSON.stringify(F.islesInfestationGameSaveV1(resumed)), saved);
  const a = [], b = [];
  while (game.core.time < 1100 && !game.core.outcome) { a.push(...tick(game, bot, island, true, ctx)); b.push(...tick(resumed, twin, other, true, ctx)); }
  assert.deepEqual(b, a);
  assert.equal(JSON.stringify(F.islesInfestationGameSaveV1(resumed)), JSON.stringify(F.islesInfestationGameSaveV1(game)));
  assert.equal(F.islesInfestationGameLoadV1({version: 2}, other, ctx), null);
  assert.equal(F.islesInfestationGameLoadV1(null, other, ctx), null);
});
