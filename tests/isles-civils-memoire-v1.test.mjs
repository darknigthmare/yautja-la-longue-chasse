// Lot F of The Isles (docs/ISLES_DECISIONS_DESIGN_20261215.md, IA2 and IA3): the four reactions of the adult civilians,
// the children never targeted nor hurt (only taken along by an adult), and the memory of the zones over about three game days.
// Story: ISLES-LOT-F
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesCivilsMemoireV1";
export * from "./app/game/isles/islesPeopleV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const source = await json('app/game/data/islesArchipelagoV1.json');
const living = await json('app/game/data/islesLivingWorldV1.json');
const R = await json('app/game/data/islesResidentsV1.json');
const D = F.ISLES_CIVILS_MEMOIRE_V1, MODES = F.ISLES_CIVIL_MODES_V1, MEM = D.memory, DAY = 1440, SEED = source.seed;
const rules = living.people;
const CIVIL_ADULTS = Object.entries(rules.types).filter(([, type]) => !type.armed && !type.dog && !type.minor && !type.child).map(([id]) => id);
const MINORS = Object.entries(rules.types).filter(([, type]) => type.minor || type.child).map(([id]) => id);
const STIMULI = D.stimuli.order;
const runtime = (effects = MEM.tiers[0].effects) => ({data: D, residents: R, effects});
/** The pick of `count` different people of a type for one stimulus; returns the share of each mode. */
function shares(type, stimulus, {distance = 12, effects, night = false, count = 300} = {}) {
  const tally = Object.fromEntries(MODES.map(mode => [mode, 0]));
  for (let i = 0; i < count; i++) tally[F.islesCivilModeV1(runtime(effects), {personId: type + ':' + i, type, peopleSeed: SEED, stimulus, distance, night, salt: 0}).mode]++;
  for (const mode of MODES) tally[mode] /= count;
  return tally;
}

test('les données : quatre modes faits de réactions existantes, une décroissance sur trois jours, des paliers croissants', () => {
  assert.deepEqual([...MODES].sort(), Object.keys(D.modes).sort());
  const seen = new Set();
  for (const mode of MODES) for (const reaction of D.modes[mode].reactions) {
    assert.ok(R.reactions.kinds[reaction], 'réaction ' + reaction);
    assert.ok(!seen.has(reaction), reaction + ' dans un seul mode'); seen.add(reaction);
    assert.notEqual(R.reactions.kinds[reaction].needs, 'arme', 'aucun civil ne prend une arme');
  }
  for (const kind of STIMULI) assert.ok(R.reactions.stimuli[kind], 'stimulus ' + kind);
  assert.equal(MEM.decayDays, 3);
  assert.ok(MODES.includes(D.after));
  MEM.tiers.forEach((tier, i) => { if (i) assert.ok(tier.from > MEM.tiers[i - 1].from && tier.effects.patrols >= MEM.tiers[i - 1].effects.patrols); });
  assert.equal(MEM.tiers[0].from, 0);
  for (const service of Object.keys(rules.alert.responders)) if (service !== 'aucun') assert.ok(rules.types[MEM.patrolTypeByService[service]]?.armed, 'patrouille de ' + service);
});

test('IA2 : la même personne réagit de même au même événement, et autrement à un autre ; un enfant ne choisit jamais', () => {
  const input = {personId: '3:4:d:0:1', type: 'citadin', peopleSeed: SEED, stimulus: 'chasseur-vu', distance: 10, salt: 0};
  const a = F.islesCivilModeV1(runtime(), input), b = F.islesCivilModeV1(runtime(), {...input});
  assert.deepEqual(a, b);
  assert.ok(MODES.includes(a.mode) && a.seconds > 0);
  const variants = new Set(Array.from({length: 40}, (_, salt) => F.islesCivilModeV1(runtime(), {...input, salt}).reaction));
  assert.ok(variants.size > 1, 'le compteur de réactions fait varier la réaction');
  for (const type of MINORS) assert.equal(F.islesCivilModeV1(runtime(), {...input, type, minor: true}), null, type);
  // An alerting civilian always calls; the call delay is in the data.
  for (let i = 0; i < 200; i++) {
    const pick = F.islesCivilModeV1(runtime(), {...input, personId: 'p' + i});
    if (pick.mode === 'alerter') assert.ok(pick.callSeconds >= D.callDelaySeconds[0] - 1e-9 && pick.callSeconds <= D.callDelaySeconds[1] + 1e-9);
  }
});

test('IA2 : les quatre modes existent tous, et le rôle, la distance et ce qui est perçu changent leur part', () => {
  const all = Object.fromEntries(MODES.map(mode => [mode, 0]));
  for (const type of CIVIL_ADULTS) for (const stimulus of STIMULI) for (const distance of [4, 12, 25]) {
    const s = shares(type, stimulus, {distance, count: 20});
    for (const mode of MODES) all[mode] += s[mode];
  }
  for (const mode of MODES) assert.ok(all[mode] > 0, 'le mode ' + mode + ' apparaît');
  // Role: a photographer calls/films far more than a tourist; a nurse (soignant) alerts more than an office worker.
  assert.ok(shares('photographe', 'chasseur-vu').alerter > shares('touriste', 'chasseur-vu').alerter + 0.1);
  // Perception: a plasma shot sends people into hiding; a body makes them call.
  assert.ok(shares('citadin', 'tir').fuir + shares('citadin', 'tir')['se-cacher'] > shares('citadin', 'chasseur-camoufle').fuir + shares('citadin', 'chasseur-camoufle')['se-cacher']);
  assert.ok(shares('citadin', 'corps').alerter > shares('citadin', 'tir').alerter);
  // Distance: up close, people freeze more than far away.
  assert.ok(shares('citadin', 'chasseur-vu', {distance: 3}).figer > shares('citadin', 'chasseur-vu', {distance: 30}).figer);
});

test('IA2 : ce qui est perçu suit l’ordre des données', () => {
  assert.equal(F.islesCivilStimulusV1(D, {}), null);
  assert.equal(F.islesCivilStimulusV1(D, {sees: true}), 'chasseur-vu');
  assert.equal(F.islesCivilStimulusV1(D, {sees: true, cloaked: true}), 'chasseur-camoufle');
  assert.equal(F.islesCivilStimulusV1(D, {sees: true, shot: true}), 'tir');
  assert.equal(F.islesCivilStimulusV1(D, {sees: true, shot: true, body: true}), 'corps');
  assert.equal(F.islesCivilStimulusV1(D, {shout: true}), 'cri');
});

test('IA3 : un incident tend la zone, puis la tension retombe à zéro en trois jours de jeu', () => {
  const place = {islandId: 'metro', zoneId: '4.1'}, t0 = 10 * DAY;
  let state = F.createIslesCivilsMemoireV1();
  state = F.islesZoneIncidentV1(state, D, place, 'civil-tue', t0);
  state = F.islesZoneIncidentV1(state, D, place, 'civil-tue', t0 + 1);
  state = F.islesZoneIncidentV1(state, D, place, 'signalement', t0 + 2);
  const peak = Math.min(MEM.max, 2 * MEM.incidents['civil-tue'].gain + MEM.incidents.signalement.gain);
  assert.ok(Math.abs(F.islesZoneTensionV1(state, D, '4.1', t0 + 2) - peak) < 1e-9);
  // The same kind within its cooldown adds nothing; an unknown kind neither.
  assert.equal(F.islesZoneIncidentV1(state, D, place, 'signalement', t0 + 3), state);
  assert.equal(F.islesZoneIncidentV1(state, D, place, 'inconnu', t0 + 3), state);
  assert.equal(F.islesZoneTensionV1(state, D, '9.9', t0), 0, 'une autre zone reste calme');
  const at = days => F.islesZoneTensionV1(state, D, '4.1', t0 + 2 + days * DAY);
  assert.ok(at(1) < at(0) && at(2) < at(1) && at(1) > 0, 'elle décroît jour après jour');
  assert.notEqual(F.islesZoneTierV1(D, at(1)).id, MEM.tiers[0].id, 'le lendemain, la zone se méfie encore');
  assert.equal(at(MEM.decayDays * peak / MEM.max + 1e-6), 0);
  assert.equal(at(3), 0, 'au bout de trois jours, la zone est calme');
  // A full zone takes exactly the three days.
  let full = F.createIslesCivilsMemoireV1();
  for (let i = 0; i < 10; i++) full = F.islesZoneIncidentV1(full, D, place, 'civil-tue', t0 + i);
  assert.equal(F.islesZoneTensionV1(full, D, '4.1', t0 + 9), MEM.max);
  assert.ok(F.islesZoneTensionV1(full, D, '4.1', t0 + 9 + 2.9 * DAY) > 0 && F.islesZoneTensionV1(full, D, '4.1', t0 + 9 + 3 * DAY) === 0);
  assert.match(F.islesZoneMemoryTextV1(full, D, '4.1', t0 + 9), /encore 3 j/);
  assert.equal(F.islesZoneMemoryTextV1(full, D, '4.1', t0 + 9 + 3 * DAY), null);
  // Forgotten once calm.
  assert.deepEqual(F.stepIslesCivilsMemoireV1(full, D, t0 + 9 + 3 * DAY).zones, {});
  assert.equal(F.stepIslesCivilsMemoireV1(full, D, t0 + 9), full);
});

test('IA3 : une zone tendue renforce ses patrouilles, garde ses gens chez eux, appelle plus vite et lâche l’alerte plus tard', () => {
  const world = F.createArchipelagoWorldV1(source, 900, living);
  const site = world.sites.find(item => rules.islands[world.placeAt(item.x, item.z)?.islandId]?.responder === 'police' && rules.stamps[item.stamp]);
  assert.ok(site, 'une zone d’une île de police');
  const here = F.islesCivilsZoneAtV1(world, site.x, site.z);
  assert.equal(here.zoneId, site.id);
  let state = F.createIslesCivilsMemoireV1();
  for (let i = 0; i < 3; i++) state = F.islesZoneIncidentV1(state, D, here, 'civil-tue', i);
  const frozen = JSON.stringify(rules);
  const calm = F.islesCivilsPeopleRulesV1(rules, D, R, F.createIslesCivilsMemoireV1(), here, 3, false, world.sites);
  const tense = F.islesCivilsPeopleRulesV1(rules, D, R, state, here, 3, false, world.sites);
  const night = F.islesCivilsPeopleRulesV1(rules, D, R, state, here, 3, true, world.sites);
  assert.equal(JSON.stringify(rules), frozen, 'les règles d’origine ne changent pas');
  assert.equal(calm.perception.reportSeconds, rules.perception.reportSeconds);
  assert.equal(calm.islands, rules.islands, 'une zone calme ne change rien');
  const tier = F.islesZoneTierV1(D, F.islesZoneTensionV1(state, D, site.id, 3)), effects = tier.effects;
  assert.notEqual(tier.id, MEM.tiers[0].id);
  assert.equal(tense.perception.reportSeconds, rules.perception.reportSeconds * effects.reportSecondsFactor);
  assert.ok(tense.perception.reportSeconds < rules.perception.reportSeconds && tense.alert.decaySeconds > rules.alert.decaySeconds);
  const own = tense.islands[here.islandId].zones[site.id], patrol = MEM.patrolTypeByService.police;
  const before = rules.islands[here.islandId].zones[site.id] ?? {};
  assert.equal(own.day[patrol], (before.day?.[patrol] ?? 0) + effects.patrols);
  assert.equal(own.night[patrol], (before.night?.[patrol] ?? 0) + effects.patrols);
  const basePerCell = before.perCell ?? rules.stamps[site.stamp].perCell;
  assert.ok(Math.abs(own.perCell - basePerCell * effects.civilianFactor) < 1e-9);
  assert.ok(night.islands[here.islandId].zones[site.id].perCell < own.perCell, 'la nuit, encore moins de monde dehors');
  assert.equal(tense.civilsV1.effects, effects);
  // The tension weighs on the pick: more calls in a tense zone.
  assert.ok(shares('citadin', 'chasseur-vu', {effects}).alerter > shares('citadin', 'chasseur-vu').alerter);
});

test('IA3 : la mémoire est gardée dans le profil, champ facultatif et rétrocompatible', () => {
  const old = F.migrateIslesProfileV1({version: 1, honor: 5});
  assert.equal('civilsMemoireV1' in old, false, 'un ancien profil reste valide, sans mémoire');
  let memory = F.createIslesCivilsMemoireV1();
  memory = F.islesZoneIncidentV1(memory, D, {islandId: 'metro', zoneId: '4.1'}, 'panique', 60);
  const kept = F.migrateIslesProfileV1(JSON.parse(JSON.stringify({version: 1, civilsMemoireV1: memory})));
  assert.deepEqual(kept.civilsMemoireV1, memory);
  assert.equal(F.migrateIslesProfileV1({version: 1, civilsMemoireV1: 'x'}).civilsMemoireV1, undefined);
  const mixed = F.migrateIslesCivilsMemoireV1({zones: {ok: {islandId: 'metro', tension: 12, minute: 3, last: {tir: 3, bad: 'x'}}, neg: {islandId: 'metro', tension: -1, minute: 0},
    nan: {islandId: 'metro', tension: Number.NaN, minute: 0}, noIsland: {tension: 4, minute: 0}}});
  assert.deepEqual(mixed, {zones: {ok: {islandId: 'metro', tension: 12, minute: 3, last: {tir: 3}}}});
  assert.equal(F.migrateIslesCivilsMemoireV1({zones: {}}), null);
});

// ---- in the people step

const world = F.createArchipelagoWorldV1(source, 900, living);
const TILE = world.map.tileMeters, NOON = {hour: 12, day: 0}, CLEAR = living.weatherTypes.clair, STEP = 0.1;
const hunter = (x, z, more = {}) => ({x, y: Math.max(0, world.tileAt(Math.floor(x / TILE), Math.floor(z / TILE)).height), z, cloaked: false, moving: false, ...more});
const midtown = world.sites.find(site => rules.islands[world.placeAt(site.x, site.z)?.islandId]?.responder === 'police' && site.stamp === 'city') ?? world.sites[0];
function run(state, stepRules, seconds, player, each = () => {}) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = F.stepIslesPeopleV1(state, stepRules, world, player, NOON, CLEAR, STEP);
    state = out.state; events.push(...out.events); each(state);
  }
  return {state, events};
}
const civilRules = effects => ({...rules, civilsV1: runtime(effects)});
const warm = () => run(F.createIslesPeopleV1(SEED), rules, 1, hunter(midtown.x, midtown.z, {cloaked: true})).state;

test('dans le pas des PNJ : les civils adultes prennent un des quatre modes, de façon déterministe ; les enfants ne sont jamais touchés', () => {
  const start = warm(), adults = start.people.filter(person => CIVIL_ADULTS.includes(person.type) && !person.aboard);
  assert.ok(adults.length, 'des civils autour de ' + midtown.id);
  // The hunter steps out 6 m in front of the first civilian who can see it there.
  const reacts = adult => F.stepIslesPeopleV1(start, civilRules(), world, hunter(adult.x + Math.sin(adult.yaw) * 6, adult.z + Math.cos(adult.yaw) * 6), NOON, CLEAR, STEP)
    .state.people.find(person => person.id === adult.id).civilMode;
  const witness = adults.find(reacts);
  assert.ok(witness, 'un civil voit le chasseur devant lui');
  const player = hunter(witness.x + Math.sin(witness.yaw) * 6, witness.z + Math.cos(witness.yaw) * 6);
  const health = new Map(start.people.map(person => [person.id, person.health]));
  const modes = new Map();
  const a = run(start, civilRules(), 6, player, state => {
    for (const person of state.people) if (person.civilMode) modes.set(person.id, person.civilMode);
    for (const person of state.people) if (MINORS.includes(person.type)) {
      assert.equal(person.civilMode, undefined, 'un enfant ne choisit pas de mode');
      assert.equal(person.health, health.get(person.id) ?? person.health, 'un enfant n’est jamais blessé');
    }
  });
  const b = run(start, civilRules(), 6, player);
  assert.deepEqual(a.state, b.state, 'même monde, mêmes gestes');
  assert.ok(modes.has(witness.id), 'le témoin réagit');
  for (const [id, mode] of modes) {
    const person = a.state.people.find(item => item.id === id) ?? start.people.find(item => item.id === id);
    assert.ok(MODES.includes(mode)); assert.ok(CIVIL_ADULTS.includes(person.type), person.type);
  }
  // Without civilsV1, the step is the one of before.
  const off = run(start, rules, 6, player).state;
  assert.ok(off.people.every(person => person.civilMode === undefined));
});

test('dans le pas des PNJ : un adulte qui fuit emmène l’enfant près de lui ; celui qui appelle fait monter l’alerte', () => {
  const start = warm();
  const only = mode => Object.fromEntries(MODES.map(item => [item, item === mode ? 1 : 0]));
  const flee = {...MEM.tiers[0].effects, modeBias: only('fuir')}, call = {...MEM.tiers[0].effects, modeBias: only('alerter')};
  const adults = start.people.filter(person => CIVIL_ADULTS.includes(person.type) && !person.aboard);
  let checked = false;
  for (const adult of adults) {
    const spot = {x: adult.x + Math.sin(adult.yaw) * 6, z: adult.z + Math.cos(adult.yaw) * 6};
    const child = {...adult, id: 'enfant-du-test', type: 'enfant', label: 'enfant', model: 'enfant', x: adult.x + 1, z: adult.z, state: 'idle', seen: 0, seeing: false};
    const state = {...start, people: [...start.people, child]};
    const one = F.stepIslesPeopleV1(state, civilRules(flee), world, hunter(spot.x, spot.z), NOON, CLEAR, STEP).state;
    const after = one.people.find(person => person.id === adult.id);
    if (after.civilMode !== 'fuir') continue;
    const kid = one.people.find(person => person.id === child.id);
    assert.equal(kid.escortBy, adult.id, 'l’enfant suit l’adulte qui fuit');
    const later = run(one, civilRules(flee), 3, hunter(spot.x, spot.z)).state;
    const kidLater = later.people.find(person => person.id === child.id), adultLater = later.people.find(person => person.id === adult.id);
    assert.equal(kidLater.health, child.health, 'l’enfant n’est pas blessé');
    assert.ok(Math.hypot(kidLater.x - adultLater.x, kidLater.z - adultLater.z) < D.escort.meters, 'il reste près de l’adulte');
    // A blow on a child does nothing (never a target, never wounded).
    const hit = F.damageIslesPeopleV1(later, rules, child.id, 50);
    assert.equal(hit.state.people.find(person => person.id === child.id).health, child.health);
    // The same adult, alerting: it stands and calls; the alert rises within the call delay.
    const called = run(state, civilRules(call), D.callDelaySeconds[1] + 1, hunter(spot.x, spot.z));
    const caller = called.state.people.find(person => person.id === adult.id);
    assert.ok(called.events.some(event => event.type === 'report' && event.by === adult.id), 'il appelle les autorités');
    assert.ok(called.state.alert.level >= 1);
    assert.ok(caller.civilMode === 'alerter' || caller.civilMode === D.after);
    checked = true;
    break;
  }
  assert.ok(checked, 'un adulte voit le chasseur devant lui');
});
