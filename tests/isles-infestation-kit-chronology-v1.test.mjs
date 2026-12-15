import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationKitChronologyV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const C = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8')).chronology;
const F = R.freeHunt, SEED = 20261213, MIDNIGHT = 0, NOON = 12, NIGHTS = 20000;
const [DUSK, DAWN] = F.nightHours;
/** A night late enough for every condition of age, and a hunter of sufficient reputation on an allowed island. */
const OLD = F.minWorldDays + 5;
const input = (more = {}) => ({seed: SEED, worldDay: OLD, hour: DUSK, lastEventNight: null, lastRollNight: null, reputation: F.minReputation, islandId: 'verdant', ongoing: [], ...more});
/** The first night from `from` whose draw triggers (or not) for the seed. */
const nightWhere = (wanted, from = OLD) => { for (let night = from; night < from + NIGHTS; night++) if ((C.infestationNightDrawV1(SEED, night) < F.chancePerNight) === wanted) return night; throw new Error('aucune nuit'); };

test('les règles exportées sont celles du fichier ; (a) le mode à part figure au menu sans toucher la campagne', () => {
  assert.deepEqual(C.ISLES_INFESTATION_CHRONOLOGY_RULES_V1, R);
  const entry = C.infestationMenuEntryV1(R);
  assert.deepEqual(entry, R.standalone); assert.notEqual(entry, C.ISLES_INFESTATION_CHRONOLOGY_RULES_V1.standalone);
  assert.equal(entry.label, 'Infestation'); assert.equal(entry.affectsCampaign, false);
});

test('(b) campagne : ouvert à partir du rang demandé, une seule fois, avec sa date du présent fixe', async () => {
  const young = C.infestationCampaignEntryV1(R, {flags: [], rank: R.campaign.rankOrder[0]});
  assert.equal(young.available, false); assert.equal(young.reason, 'rank');
  assert.equal(C.infestationCampaignEntryV1(R, {flags: [], rank: 'rang-inconnu'}).reason, 'rank');
  for (const rank of R.campaign.rankOrder.slice(R.campaign.rankOrder.indexOf(R.campaign.requires.rank))) {
    const open = C.infestationCampaignEntryV1(R, {flags: ['autre'], rank});
    assert.equal(open.available, true); assert.equal(open.done, false); assert.equal(open.reason, 'ok');
  }
  const flags = C.completeInfestationCampaignEntryV1(R, ['autre']);
  assert.deepEqual(flags, ['autre', R.campaign.flag]);
  assert.equal(C.completeInfestationCampaignEntryV1(R, flags), flags, 'déjà tenu : même liste');
  const done = C.infestationCampaignEntryV1(R, {flags, rank: 'elder'});
  assert.equal(done.available, false); assert.equal(done.done, true); assert.equal(done.reason, 'done');
  assert.equal(R.campaign.date.year, null, 'présent fixe : aucune année');
  assert.match(done.dateLabel, /^Nuit du Semis — 13 décembre, présent fixe \(années 2020\)$/);
  const bible = await readFile(R.campaign.bible, 'utf8');
  assert.ok(bible.includes(R.campaign.flag) && bible.includes('13 décembre') && bible.includes('présent fixe'), 'l’entrée de la Bible porte le drapeau et la date');
});

test('(c) la nuit : les heures après minuit appartiennent à la nuit commencée la veille', () => {
  assert.equal(C.infestationNightV1(R, 7, DUSK), 7); assert.equal(C.infestationNightV1(R, 7, 23.9), 7);
  assert.equal(C.infestationNightV1(R, 8, MIDNIGHT), 7); assert.equal(C.infestationNightV1(R, 8, DAWN - 0.1), 7);
  assert.equal(C.infestationNightV1(R, 8, DAWN), null); assert.equal(C.infestationNightV1(R, 8, NOON), null); assert.equal(C.infestationNightV1(R, 8, DUSK - 0.1), null);
  assert.equal(C.infestationNightV1(R, 7.6, DUSK), 7); assert.equal(C.infestationNightV1(R, NaN, DUSK), null);
});

test('(c) le tirage d’une nuit est déterministe, uniforme, et propre à la graine', () => {
  let hits = 0, sum = 0;
  for (let night = 0; night < NIGHTS; night++) {
    const draw = C.infestationNightDrawV1(SEED, night);
    assert.ok(draw >= 0 && draw < 1); sum += draw; if (draw < F.chancePerNight) hits++;
  }
  assert.equal(C.infestationNightDrawV1(SEED, 41), C.infestationNightDrawV1(SEED, 41));
  assert.notEqual(C.infestationNightDrawV1(SEED, 41), C.infestationNightDrawV1(SEED + 1, 41));
  assert.ok(Math.abs(sum / NIGHTS - 0.5) < 0.02, 'moyenne ' + sum / NIGHTS);
  assert.ok(Math.abs(hits / NIGHTS - F.chancePerNight) < F.chancePerNight / 3, 'fréquence ' + hits / NIGHTS);
  assert.ok(F.chancePerNight > 0 && F.chancePerNight <= 0.1, 'événement rare');
});

test('(c) déclenchement : une nuit favorable donne un foyer, à l’échelle des données', () => {
  const night = nightWhere(true), roll = C.infestationFreeHuntRollV1(R, input({worldDay: night}));
  assert.deepEqual(roll, {trigger: true, reason: 'ok', night, rolled: true, scale: F.scale, announce: F.announce});
  assert.notEqual(roll.scale, C.ISLES_INFESTATION_CHRONOLOGY_RULES_V1.freeHunt.scale);
  assert.equal(F.scale.resinDefeat, false, 'un foyer ne fait pas perdre l’île');
  assert.deepEqual(C.infestationFreeHuntRollV1(R, input({worldDay: night + 1, hour: MIDNIGHT})), roll, 'après minuit : la même nuit');
  const quiet = nightWhere(false), miss = C.infestationFreeHuntRollV1(R, input({worldDay: quiet}));
  assert.deepEqual(miss, {trigger: false, reason: 'chance', night: quiet, rolled: true, scale: null, announce: ''});
});

test('(c) un seul tirage par nuit : recharger ou attendre ne retire pas', () => {
  const night = nightWhere(true);
  const again = C.infestationFreeHuntRollV1(R, input({worldDay: night, lastRollNight: night}));
  assert.equal(again.trigger, false); assert.equal(again.reason, 'rolled'); assert.equal(again.rolled, false);
  assert.equal(C.infestationFreeHuntRollV1(R, input({worldDay: night, hour: 23, lastRollNight: night + 3})).reason, 'rolled');
});

test('(c) chaque condition des données arrête l’événement sans dépenser le tirage', () => {
  const night = nightWhere(true);
  const cases = [
    [{hour: NOON}, 'day'], [{active: true}, 'active'], [{reputation: F.minReputation - 1}, 'reputation'], [{reputation: NaN}, 'reputation'],
    [{lastEventNight: night - F.cooldownDays + 1}, 'cooldown'],
    ...F.excludedIslands.map(islandId => [{islandId}, 'island']), ...F.blockedBy.map(id => [{ongoing: [id]}, 'blocked']),
  ];
  for (const [more, reason] of cases) {
    const roll = C.infestationFreeHuntRollV1(R, input({worldDay: night, ...more}));
    assert.equal(roll.trigger, false, reason); assert.equal(roll.reason, reason); assert.equal(roll.rolled, false, reason + ' : tirage gardé'); assert.equal(roll.scale, null);
  }
  assert.equal(C.infestationFreeHuntRollV1(R, input({worldDay: night, lastEventNight: night - F.cooldownDays})).trigger, true, 'le délai écoulé, l’événement revient');
  assert.equal(C.infestationFreeHuntRollV1(R, input({worldDay: night, ongoing: ['autre-chose']})).trigger, true);
  assert.equal(C.infestationFreeHuntRollV1({...R, freeHunt: {...F, enabled: false}}, input({worldDay: night})).reason, 'disabled');
  for (let young = 0; young < F.minWorldDays; young++) assert.equal(C.infestationFreeHuntRollV1(R, input({worldDay: young})).reason, 'young');
});

test('(c) sur une longue chasse libre, l’événement reste rare et respecte son délai', () => {
  let lastEventNight = null, lastRollNight = null;
  const events = [];
  for (let day = 0; day < 2000; day++) for (const hour of [DUSK, MIDNIGHT, NOON]) {
    const roll = C.infestationFreeHuntRollV1(R, input({worldDay: day, hour, lastEventNight, lastRollNight}));
    if (roll.rolled) lastRollNight = roll.night;
    if (roll.trigger) { lastEventNight = roll.night; events.push(roll.night); }
  }
  assert.ok(events.length >= 5 && events.length <= 2000 / F.cooldownDays, events.length + ' événements');
  for (let i = 1; i < events.length; i++) assert.ok(events[i] - events[i - 1] >= F.cooldownDays);
  assert.ok(events[0] >= F.minWorldDays);
});

test('(c) le foyer suit la section 3 : une capsule, un passage, ses œufs, pas de défaite par la résine, parti à l’aube', () => {
  const night = OLD, start = C.infestationOutbreakStartV1(R, {worldDay: night, hour: DUSK + 1});
  assert.deepEqual(start, {night, dawnHour: (night + 1) * 24 + DAWN, eggs: F.scale.eggs, capsules: 1, seederRuns: 1, resinDefeat: false, capped: false});
  assert.equal(C.infestationOutbreakStartV1(R, {worldDay: night + 1, hour: MIDNIGHT}).dawnHour, start.dawnHour, 'après minuit : la même aube');
  assert.equal(C.infestationOutbreakStartV1(R, {worldDay: night, hour: NOON}).dawnHour, start.dawnHour, 'forcé de jour : la nuit qui vient');
  const core = {seeder: {phase: 'orbit', reserve: 40}};
  C.infestationOutbreakApplyV1(start, core);
  assert.equal(core.resinDefeat, false);
  assert.deepEqual([core.seeder.reserve, start.capped], [40, false], 'en orbite : rien à couper');
  core.seeder.phase = 'capsule'; C.infestationOutbreakApplyV1(start, core);
  assert.deepEqual([core.seeder.reserve, start.capped], [F.scale.eggs, true]);
  const none = C.infestationOutbreakStartV1(R, {worldDay: night, hour: DUSK, scale: {...F.scale, seederRuns: 0}}), other = {seeder: {phase: 'rolling', reserve: 9}};
  C.infestationOutbreakApplyV1(none, other);
  assert.equal(other.seeder.reserve, 0, 'sans passage, rien n’est pondu');
  assert.equal(C.infestationOutbreakOverV1(start, start.dawnHour - 0.01), false);
  assert.equal(C.infestationOutbreakOverV1(start, start.dawnHour), true, 'l’aube l’efface');
});

test('écosystème : les prises du foyer comptent, celles du mode à part jamais', () => {
  assert.equal(C.infestationCountsInEcosystemV1(R, 'freeHunt'), true);
  assert.equal(C.infestationCountsInEcosystemV1(R, 'standalone'), false);
  assert.equal(R.standalone.affectsCampaign, false);
});

test('(b) la Nuit du Semis : un rite du menu gagné par la purge pose le drapeau une fois ; un foyer ou une défaite jamais', () => {
  const Q = (more = {}) => C.infestationCampaignQualifiesV1(R, {result: 'victoire', reason: 'purge', event: false, flags: [], ...more});
  assert.equal(Q(), true);
  assert.equal(Q({event: true}), false, 'un foyer de chasse libre n’est pas le rite');
  assert.equal(Q({result: 'defaite', reason: 'ile-submergee'}), false);
  assert.equal(Q({flags: [R.campaign.flag]}), false, 'une seule fois');
  const flags = C.completeInfestationCampaignEntryV1(R, []);
  assert.deepEqual(flags, [R.campaign.flag]);
  assert.equal(C.completeInfestationCampaignEntryV1(R, flags), flags);
  const raw = JSON.stringify({version: 1, infestationCampaignFlagsV1: flags});
  assert.deepEqual(C.infestationCampaignFlagsOfV1(raw), flags);
  assert.deepEqual([C.infestationCampaignFlagsOfV1(''), C.infestationCampaignFlagsOfV1('{oops'), C.infestationCampaignFlagsOfV1('{"infestationCampaignFlagsV1": [3]}')], [[], [], []]);
  const entry = C.infestationCampaignEntryV1(R, {flags: C.infestationCampaignFlagsOfV1(raw), rank: R.campaign.requires.rank});
  assert.deepEqual([entry.done, entry.available, entry.reason], [true, false, 'done'], 'le drapeau ferme l’entrée');
});

test('saison : celle du monde quand le mode la connaît, sinon celle par défaut', () => {
  const seasons = ['printemps', 'ete', 'automne', 'hiver'];
  assert.equal(C.infestationSeasonV1(seasons, 'hiver', 'ete'), 'hiver');
  assert.equal(C.infestationSeasonV1(seasons, '', 'ete'), 'ete');
  assert.equal(C.infestationSeasonV1(seasons, 'mousson', 'ete'), 'ete');
});
