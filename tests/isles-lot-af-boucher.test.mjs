// Lot AF · Le Boucher de Calder (I-PNJ-28, annexe I-AN-17). La Bible : « tueur en série armé, recherché par la police »,
// « nuit, après 3 crimes signalés à la radio ». Le lot T le laissait à l'IA commune des personnes et ne modélisait pas la
// radio. Ici : la radio signale au plus un crime par nuit, le compte est gardé au profil, il n'apparaît qu'au compte voulu,
// l'annexe entend les mêmes signalements ; sa conduite (gîte, filature, hachoir, rupture) est celle de la donnée du lot C,
// exécutée par la machine à états des personnes. Doc : docs/campagne/ISLES_LOT_AF_BOUCHER_IA_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBoucherV1";
export * from "./app/game/isles/islesPeopleV1";
export {islesLegendaryIslandDueV1, ISLES_LEGENDARY_MIND_RULES_V1} from "./app/game/isles/islesLegendaryMindV1";
export {ISLES_LEGENDARY_ROUTINE_RULES_V1, stepIslesLegendaryPersonsV1} from "./app/game/isles/islesLegendaryRoutineV1";
export {createIslesBibleRuntimeV1, stepIslesBibleRuntimeV1, islesBibleRuntimeSaveV1} from "./app/game/isles/islesBibleRuntimeV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const B = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = file => JSON.parse(readFileSync('app/game/data/' + file, 'utf8'));
const RULES = json('islesBoucherV1.json'), LEGENDS = json('islesLegendaryV1.json'), MINDS = json('islesLegendaryMindV1.json'), ROUTINES = json('islesLegendaryRoutinesV1.json');
const LIVING = json('islesLivingWorldV1.json'), ANNEXES = json('islesStoryAnnexesV2.json');
const ID = RULES.id, LEGEND = LEGENDS.legendaries.find(item => item.id === ID), NEEDED = LEGEND.condition.crimesMin, MIND = MINDS.minds[ID], SPEC = RULES.conducts[ID];
const [NIGHT_FROM, NIGHT_TO] = LEGENDS.nightHours, NIGHT_SPAN = ((NIGHT_TO - NIGHT_FROM) % 24 + 24) % 24, SEED = 4242;
/** World hours of the `share` of night `n`. */
const nightHour = (n, share) => NIGHT_FROM + n * 24 + share * NIGHT_SPAN;
const crimeStep = (crimes, worldHours, more = {}) => B.stepIslesBoucherCrimesV1(crimes, {worldHours, seed: SEED, taken: false, ...more});
/** Lives `nights` whole nights in steps of a tenth of an hour; returns the crimes and every report. */
function liveNights(crimes, from, nights, more = {}) {
  const reports = [];
  for (let h = from * 24; h < (from + nights) * 24; h += 0.1) { const out = crimeStep(crimes, h, more); crimes = out.crimes; if (out.report) reports.push({...out.report, at: h}); }
  return {crimes, reports};
}

test('la donnée suit la Bible : trois crimes, la nuit, à Calder ; le nombre n’est écrit qu’une fois', () => {
  assert.equal(NEEDED, 3);
  assert.equal(LEGEND.condition.night, true);
  assert.equal(B.islesBoucherCrimesNeededV1(), NEEDED);
  assert.equal(RULES.crimes.needed, undefined, 'le seuil vient du légendaire');
  assert.equal(RULES.crimes.island, LEGEND.island);
  const annex = ANNEXES.annexes.find(item => item.id === 'I-AN-17');
  assert.equal(annex.trigger.until.topic, RULES.crimes.topic);
  assert.equal(annex.trigger.count, NEEDED);
  assert.ok(RULES.crimes.takenFlags.every(flag => annex.reward.flags.includes(flag)));
  assert.ok(RULES.crimes.lines.length >= NEEDED && RULES.crimes.max >= NEEDED);
  const [from, to] = RULES.crimes.nightShare;
  assert.ok(from >= 0 && from < to && to <= 1);
  // Ce que disent les humains : ni le chasseur, ni détail sanglant.
  for (const line of [...RULES.crimes.lines, RULES.crimes.met, ...Object.values(SPEC.phases).map(p => p.line ?? '')]) assert.doesNotMatch(line, /yautja|prédateur|chasseur|sang|égorg|éventr|décapit|mutil|enfant/i, line);
});

test('la radio signale au plus un crime par nuit, jamais le jour, à une heure tirée de la graine', () => {
  assert.equal(B.islesBoucherNightV1(12), null);
  assert.deepEqual(B.islesBoucherNightV1(NIGHT_FROM), {night: 0, share: 0});
  assert.equal(B.islesBoucherNightV1(nightHour(2, 0.5)).night, 2);
  assert.ok(Math.abs(B.islesBoucherNightV1(nightHour(2, 0.5)).share - 0.5) < 1e-9);
  const share = B.islesBoucherCrimeShareV1(0, SEED);
  assert.ok(share >= RULES.crimes.nightShare[0] && share <= RULES.crimes.nightShare[1]);
  assert.equal(B.islesBoucherCrimeShareV1(0, SEED), share, 'même graine, même heure');
  assert.notEqual(B.islesBoucherCrimeShareV1(1, SEED), share);
  assert.equal(crimeStep(null, 12).report, null, 'de jour');
  assert.equal(crimeStep(null, nightHour(0, share - 0.05)).report, null, 'avant l’heure du crime');
  const told = crimeStep(null, nightHour(0, share + 0.01));
  assert.deepEqual(told.crimes, {count: 1, night: 0});
  assert.equal(told.report.topic, RULES.crimes.topic); assert.equal(told.report.island, 'calder');
  assert.equal(told.report.text, RULES.crimes.station + ' — ' + RULES.crimes.lines[0]);
  assert.equal(told.report.met, null);
  assert.equal(crimeStep(told.crimes, nightHour(0, 0.99)).report, null, 'un seul par nuit');
  const lived = liveNights(null, 0, 5);
  assert.deepEqual(lived.reports.map(r => r.count), [1, 2, 3, 4, 5]);
  assert.deepEqual(lived.reports.map(r => B.islesBoucherNightV1(r.at).night), [0, 1, 2, 3, 4]);
  assert.deepEqual(lived.reports.map(r => r.met), [null, null, RULES.crimes.met, null, null], 'la ligne du journal au troisième seulement');
  assert.deepEqual(liveNights(null, 0, 5).reports, lived.reports, 'déterministe');
});

test('la radio se tait quand il est pris, au plafond, et ne rattrape pas les nuits non vécues', () => {
  assert.equal(liveNights(null, 0, 3, {taken: true}).reports.length, 0);
  assert.equal(liveNights(null, 0, 3, {flags: RULES.crimes.takenFlags}).reports.length, 0, 'pris dans son repaire (I-AN-17)');
  assert.equal(liveNights(null, 0, RULES.crimes.max + 4).crimes.count, RULES.crimes.max);
  const first = liveNights(null, 0, 1).crimes;
  const later = crimeStep(first, nightHour(30, 0.9));
  assert.equal(later.crimes.count, 2, 'trente nuits plus tard : un seul crime de plus');
});

test('il n’apparaît à Calder que la nuit et après trois crimes signalés (condition du légendaire)', () => {
  const due = (hour, crimes) => B.islesLegendaryIslandDueV1(LEGENDS, ID, {hour, crimes});
  assert.equal(due(23, 0), false); assert.equal(due(23, NEEDED - 1), false);
  assert.equal(due(23, NEEDED), true); assert.equal(due(23, NEEDED + 2), true);
  assert.equal(due(12, NEEDED), false, 'de jour');
  const mode = readFileSync('app/game/IslesModeV1.tsx', 'utf8');
  assert.match(mode, /islesLegendaryIslandDueV1\([^;]*crimes: worldProfile\.boucherCrimesV1\?\.count \?\? 0\}\)/, 'le monde donne le compte à la condition');
  assert.match(mode, /radioReports: islesBoucherRadioReportsV1\(worldProfile\.boucherCrimesV1\)/);
});

test('le compte des crimes est gardé au profil, de façon additive', () => {
  assert.deepEqual(B.normalizeIslesBoucherCrimesV1({count: 2, night: 5}), {count: 2, night: 5});
  for (const bad of [null, undefined, 3, 'x', [], {}, {count: 'a', night: 1}, {count: 1}, {count: NaN, night: 0}]) assert.equal(B.normalizeIslesBoucherCrimesV1(bad), undefined);
  assert.deepEqual(B.normalizeIslesBoucherCrimesV1({count: -4.5, night: -9}), {count: 0, night: -1});
  const kept = B.migrateIslesProfileV1({boucherCrimesV1: {count: 2, night: 5}});
  assert.deepEqual(kept.boucherCrimesV1, {count: 2, night: 5});
  assert.equal('boucherCrimesV1' in B.migrateIslesProfileV1({}), false, 'un ancien profil reste tel quel');
});

// —— L'annexe I-AN-17 entend les crimes du monde, plus la minuterie muette ——
const NOW = Date.parse('2026-12-19T12:00:00Z'), DONE = Object.fromEntries(['I-MP-01', 'I-MP-02', 'I-MP-03', 'I-MP-04', 'I-MP-05', 'I-MP-06', 'I-MP-07', 'I-MP-08'].map(id => [id, 'done']));
const bibleStep = (rt, more = {}) => B.stepIslesBibleRuntimeV1(rt, {dt: 1, nowMs: NOW, worldSeconds: 100, day: 0, hour: 23, hunter: {x: 0, z: 0}, zoneAt: () => ({x: 5000, z: 5000}), inside: null,
  island: 'calder', night: true, weather: 'clair', reputation: 10, faults: 0, missionsDone: DONE, alert: 0, ...more});
function bibleRun(rt, seconds, more) { const notes = []; for (let i = 0; i < seconds; i++) { const out = bibleStep(rt, more); rt = out.runtime; notes.push(...out.notes); } return {rt, notes}; }
const started = notes => notes.some(note => note.startsWith('Mission annexe · Le Boucher'));

test('I-AN-17 : sans crime signalé, rester à Calder ne l’ouvre plus ; trois signalements l’ouvrent, une fois', () => {
  const topic = RULES.crimes.topic, reports = n => ({radioReports: {[topic]: n}});
  assert.deepEqual(B.islesBoucherRadioReportsV1(null), {[topic]: 0});
  assert.deepEqual(B.islesBoucherRadioReportsV1({count: 2, night: 1}), {[topic]: 2});
  const idle = bibleRun(B.createIslesBibleRuntimeV1(), 200, reports(0));
  assert.equal(started(idle.notes), false);
  assert.equal(idle.rt.annexes.triggers['I-AN-17'], undefined);
  const two = bibleRun(idle.rt, 5, reports(2));
  assert.equal(two.rt.annexes.triggers['I-AN-17'], 2, 'chaque signalement compté une fois, pas à chaque pas');
  assert.equal(started(two.notes), false);
  const three = bibleRun(two.rt, 5, reports(3));
  assert.equal(started(three.notes), true);
  assert.equal(three.notes.filter(note => note.startsWith('Mission annexe · Le Boucher')).length, 1);
  assert.ok(three.rt.annexes.active['I-AN-17']);
  // Ailleurs dans l'archipel la radio est entendue, mais l'annexe ne s'ouvre qu'à Calder (règle existante des radios d'île).
  assert.equal(started(bibleRun(B.createIslesBibleRuntimeV1(), 5, {...reports(3), island: 'verdant'}).notes), false);
  // Réputation insuffisante : rien n'est compté, puis tout est rattrapé quand l'annexe s'ouvre.
  const low = bibleRun(B.createIslesBibleRuntimeV1(), 5, {...reports(3), reputation: 1});
  assert.equal(started(low.notes), false);
  assert.equal(started(bibleRun(low.rt, 2, reports(3)).notes), true);
  // Sans `radioReports` (autres appelants), l'ancienne minuterie reste.
  assert.ok(bibleRun(B.createIslesBibleRuntimeV1(), 45).notes.some(note => note.startsWith('Mission annexe · ')));
});

// —— Sa conduite, exécutée par la machine des personnes ——
const W = 300, TILE = 2;
const map = {id: 'quai', name: 'quai', width: W, depth: W, tileMeters: TILE, kinds: new Array(W * W).fill('grass'), heights: new Float32Array(W * W), markers: {}};
const world = {map, sites: [], placeAt: () => ({islandId: 'calder', island: 'calder', zone: null})};
const peopleRules = {...LIVING.people, islands: {}}, TYPE = ROUTINES.legendaries[ID].person.type, KIND = LIVING.people.types[TYPE], T = B.ISLES_PEOPLE_TUNING_V1;
const CLOCK = {hour: 23, day: 0}, WEATHER = {humanSight: 1, noiseCover: 0}, DT = 0.1, NAME = LEGEND.name;
function boucher(x, z) {
  const health = KIND.health * ROUTINES.legendaries[ID].person.health;
  return {id: 'leg:' + ID, group: 'named', type: TYPE, label: NAME, model: TYPE, role: 'armed', armed: true, responder: false, period: null,
    x, y: 0, z, yaw: Math.PI, homeX: x, homeZ: z, goalX: x, goalZ: z, lastX: x, lastZ: z, health, maxHealth: health, state: 'idle', dead: false,
    serial: 0, bodySeen: 0, struck: false, seeing: false, seen: 0, unseen: 999, timer: 30, mind: 0, fireTimer: 0, reportTimer: 0, lookTimer: 0, turn: 1,
    aboard: null, seatAlong: 0, seatAcross: 0, aboardOpen: false, driver: false, provoked: null};
}
/** The loop of the mode: people step, lot T (memory, final flight), then the conduct handed back to the person. */
function play({meters = 10, seconds = 30, hunterAt = null, cloaked = false, wound = null, start = undefined, people = null} = {}) {
  let s = {...B.createIslesPeopleV1(7), settled: true, scanTimer: 1e9, scanCell: '2:2', people: people ?? [boucher(150, 150 + meters)]};
  let conduct = {}, persons = {}, memory = null;
  const frames = [], notes = [], events = [];
  for (let i = 1; i <= Math.round(seconds / DT); i++) {
    const t = i * DT, hunter = {x: 150, y: 0, z: 150, cloaked, moving: false, ...(hunterAt ? hunterAt(t, s.people[0]) : {})};
    const out = B.stepIslesPeopleV1({...s, scanTimer: 1e9}, peopleRules, world, hunter, CLOCK, WEATHER, DT);
    s = out.state; events.push(...out.events.map(event => ({...event, t})));
    if (wound) { const amount = wound(t, s.people[0]); if (amount > 0) s = B.damageIslesPeopleV1(s, peopleRules, 'leg:' + ID, amount).state; }
    const legend = s.people.filter(p => p.id.startsWith('leg:'));
    const seen = legend.map(p => ({id: p.id.slice(4), x: p.x, z: p.z, health: p.health, maxHealth: p.maxHealth, dead: p.dead, seeing: p.seeing, unseen: p.unseen}));
    const lotT = B.stepIslesLegendaryPersonsV1({persons: seen, hunter, memory, state: persons, names: {[ID]: NAME}, day: 3});
    persons = lotT.state; memory = lotT.memory;
    const led = B.stepIslesBoucherConductV1({persons: seen, hunter, state: conduct, memory, names: {[ID]: NAME}, flee: lotT.flee, startOf: () => start, knownSeconds: T.loseSeconds, dt: DT});
    conduct = led.state; notes.push(...led.notes.map(text => ({t, text})));
    s = B.islesBoucherApplyConductV1(s, led.conducts);
    const p = s.people.find(item => item.id === 'leg:' + ID);
    frames.push({t, phase: conduct[ID]?.phase, mode: p.conduct?.mode, state: p.state, d: Math.hypot(p.x - hunter.x, p.z - hunter.z), health: p.health, seeing: p.seeing, x: p.x, z: p.z});
  }
  return {frames, notes, events, state: s};
}
const at = (run, t) => run.frames[Math.round(t / DT) - 1];

const SIGHT = LIVING.people.perception.nightRange, BAND = SPEC.phases.suit.keepSight.map(share => share * SIGHT);
const STRIKE_NEAR = MIND.phases.suit.to.find(item => item.near !== undefined).near;

test('la conduite reprend les phases écrites au lot C, sans les recopier ; les distances tiennent dans la vue d’un homme', () => {
  assert.deepEqual(Object.keys(SPEC.phases).sort(), Object.keys(MIND.phases).sort());
  assert.equal(SPEC.phases[MIND.start].mode, 'shadow');
  assert.equal(SPEC.phases.hachoir.mode, 'strike'); assert.equal(SPEC.phases.fond.mode, 'vanish'); assert.equal(SPEC.phases.gite.mode, 'rest');
  assert.ok(BAND[0] < BAND[1] && SPEC.phases.suit.keepSight[1] < 1, 'il file sans perdre sa proie de vue');
  assert.ok(BAND[0] > STRIKE_NEAR * (1 + MIND.memory.wary * 3), 'il file hors de la distance où il frappe : ' + BAND[0] + ' m > ' + STRIKE_NEAR + ' m');
  assert.ok(STRIKE_NEAR < SIGHT, 'il ne frappe pas ce qu’il ne voit pas');
  assert.ok(MIND.phases.suit.to.some(item => item.struck && item.go === 'hachoir'), 'frappé pendant la filature, il sort le hachoir');
  assert.ok(MIND.phases[SPEC.phases.suit.strikeGo]);
  assert.equal(SPEC.weapon.melee, true);
  assert.ok(SPEC.weapon.range < 3, 'un hachoir, pas une arme de jet');
  for (const phase of Object.values(SPEC.phases)) assert.equal(phase.speed ?? phase.damage, undefined, 'vitesse et dégâts restent dans la donnée du lot C');
});

test('filature : il voit sa proie, se tient à distance sans frapper ni donner l’alerte, puis vient au hachoir', () => {
  const after = SPEC.phases.suit.strikeAfterSeconds;
  const run = play({meters: 10, seconds: after + 12});
  assert.equal(run.frames[1].phase, 'suit'); assert.equal(run.frames[1].mode, 'shadow');
  assert.ok(run.frames[2].seeing, 'la proie est en vue');
  const shadowing = run.frames.filter(f => f.phase === 'suit');
  assert.ok(shadowing.length > 100);
  for (const f of shadowing) assert.ok(f.d >= BAND[0] - 0.3 && f.d <= BAND[1] + 0.3, 'à ' + f.t.toFixed(1) + ' s il se tient à ' + f.d.toFixed(1) + ' m');
  assert.ok(shadowing.slice(3).every(f => f.state === 'alert' && f.seeing));
  const strike = run.frames.find(f => f.phase === 'hachoir');
  assert.ok(strike && strike.t >= after && strike.t <= after + 1.5, 'il vient frapper après ' + after + ' s de filature : ' + strike?.t);
  assert.equal(run.events.filter(e => e.type === 'shot' && e.t < strike.t).length, 0, 'aucun coup pendant la filature');
  const blows = run.events.filter(e => e.type === 'shot' && e.hit);
  assert.ok(blows.length >= 2, 'il frappe au contact');
  const expected = Math.round(KIND.damage * ROUTINES.legendaries[ID].person.damage * MIND.phases.hachoir.damage);
  assert.ok(blows.every(e => e.damage === expected), 'dégâts du type × ceux du légendaire × ceux de la phase : ' + expected);
  const first = run.frames.find(f => run.events.some(e => e.type === 'shot' && Math.abs(e.t - f.t) < 1e-6));
  assert.ok(first.d <= SPEC.weapon.range + 0.3, 'au hachoir, donc au contact : ' + first.d.toFixed(2) + ' m');
  assert.equal(run.state.alert.level, 0, 'un homme recherché n’appelle pas la police');
  assert.ok(run.notes.some(n => /une ruse/.test(n.text) && /suit à distance/.test(n.text)));
  assert.ok(run.notes.some(n => n.text === NAME + ' sort son hachoir et vient au contact.'));
  // The same man without the conduct (lot T): he reports and the island alert rises.
  let s = {...B.createIslesPeopleV1(7), settled: true, scanTimer: 1e9, scanCell: '2:2', people: [boucher(150, 160)]};
  for (let i = 0; i < 100; i++) s = B.stepIslesPeopleV1({...s, scanTimer: 1e9}, peopleRules, world, {x: 150, y: 0, z: 150, cloaked: false, moving: false}, CLOCK, WEATHER, DT).state;
  assert.ok(s.alert.level > 0, 'sans la conduite, il donnait l’alerte comme un homme des Docks');
});

test('filature : une proie qui s’éloigne est suivie, une proie qui avance le fait reculer ; à cinq mètres il frappe ; touché, aussi', () => {
  // The hunter walks away at 2 m/s: he follows and keeps it in view.
  const away = play({meters: 10, seconds: 12, hunterAt: t => ({z: 150 - t * 2, moving: true})});
  assert.ok(away.frames.every(f => f.phase === 'suit'));
  assert.ok(at(away, 12).z < at(away, 1).z - 15, 'il suit');
  assert.ok(away.frames.slice(10).every(f => f.d <= BAND[1] + 1), 'sans la perdre');
  // The hunter walks toward him at 0.8 m/s: slower than his back-pedal, the gap holds.
  const slow = play({meters: 9, seconds: 10, hunterAt: t => ({z: 150 + t * 0.8, moving: true})});
  assert.ok(slow.frames.every(f => f.phase === 'suit'));
  assert.ok(at(slow, 10).z > at(slow, 1).z + 3, 'il recule');
  assert.ok(slow.frames.every(f => f.d >= BAND[0] - 1));
  // A hunter who runs at him closes the gap: the hatchet comes out.
  const fast = play({meters: 10, seconds: 8, hunterAt: t => ({z: 150 + Math.min(9, t * 6), moving: true})});
  const strike = fast.frames.find(f => f.phase === 'hachoir');
  assert.ok(strike && strike.t < 3, 'avant la fin de la filature');
  assert.ok(strike.d <= STRIKE_NEAR * 1.2 + 1);
  const hit = play({meters: 10, seconds: 4, wound: t => Math.abs(t - 2) < 1e-6 ? 10 : 0});
  assert.equal(at(hit, 1.9).phase, 'suit'); assert.equal(at(hit, 2.2).phase, 'hachoir');
});

test('il ne suit que ce qu’il perçoit : un chasseur camouflé et immobile dans son dos n’est ni filé ni frappé', () => {
  const run = play({meters: -8, seconds: 25, cloaked: true});
  assert.ok(run.frames.every(f => !f.seeing));
  assert.ok(run.frames.every(f => f.phase === 'suit'), 'la filature ne compte que proie connue');
  assert.equal(run.events.filter(e => e.type === 'shot').length, 0);
  assert.ok(run.frames.every(f => f.state === 'idle' || f.state === 'walk'), 'il flâne comme son type');
});

test('blessé à la moitié, il rompt et court vingt secondes, puis revient ; sous le seuil du lot T il fuit pour de bon', () => {
  const below = MIND.phases.hachoir.to.find(item => item.below !== undefined).below, back = MIND.phases.fond.to.find(item => item.after !== undefined).after;
  const full = KIND.health * ROUTINES.legendaries[ID].person.health;
  // Struck once at 6 s, to just under half of his health.
  const run = play({meters: 4, seconds: back + 30, wound: (t, p) => Math.abs(t - 6) < 1e-6 ? p.health - full * (below - 0.02) : 0});
  assert.equal(at(run, 1).phase, 'hachoir', 'à 4 m il frappe');
  const broke = run.frames.find(f => f.phase === 'fond');
  assert.ok(broke && Math.abs(broke.t - 6.1) < 0.15, 'il rompt dès la blessure : ' + broke?.t);
  const fleeing = run.frames.filter(f => f.phase === 'fond');
  assert.ok(fleeing.every(f => f.mode === 'vanish') && fleeing.slice(1).every(f => f.state === 'flee'));
  assert.ok(fleeing.at(-1).d > broke.d + 40, 'il court : ' + broke.d.toFixed(1) + ' → ' + fleeing.at(-1).d.toFixed(1) + ' m');
  assert.equal(run.events.filter(e => e.type === 'shot' && e.t > broke.t && e.t < broke.t + back).length, 0, 'il ne se bat pas en rompant');
  const returned = run.frames.find(f => f.t > broke.t && f.phase === 'suit');
  assert.ok(returned && Math.abs(returned.t - broke.t - back) < 0.3, 'il revient après ' + back + ' s');
  assert.ok(run.notes.some(n => n.text === NAME + ' rompt et se fond dans la ville.'));
  assert.ok(run.notes.some(n => /une ruse/.test(n.text) && /se fond dans la ville/.test(n.text)));
  // Under the health of lot T (fleeAt): the flight is final, whatever the phase says.
  const fleeAt = MIND.memory.fleeAt;
  const last = play({meters: 4, seconds: back + 20, wound: (t, p) => Math.abs(t - 3) < 1e-6 ? p.health - full * (fleeAt - 0.02) : 0});
  const after = last.frames.filter(f => f.t > 3.2);
  assert.ok(after.every(f => f.mode === 'vanish'), 'plus jamais de retour');
  assert.equal(last.events.filter(e => e.type === 'shot' && e.t > 3.2).length, 0);
  assert.ok(after.at(-1).d > 80);
});

test('au gîte il ne file personne ; approché à moins de dix mètres il se lève, frappé il sort le hachoir', () => {
  const wake = MIND.phases.gite.to.find(item => item.near !== undefined).near;
  const resting = play({meters: -30, seconds: 6, cloaked: true, start: 'gite'});
  assert.ok(resting.frames.every(f => f.phase === 'gite' && f.mode === 'rest'));
  const woken = play({meters: -(wake - 2), seconds: 2, cloaked: true, start: 'gite'});
  assert.equal(at(woken, 1).phase, 'suit');
  const struck = play({meters: -30, seconds: 3, cloaked: true, start: 'gite', wound: t => Math.abs(t - 1) < 1e-6 ? 20 : 0});
  assert.equal(at(struck, 1.2).phase, 'hachoir');
});

test('rien de tout cela ne touche les autres personnes ni les enfants', () => {
  const types = LIVING.people.types, child = Object.keys(types).find(id => types[id].child), x = 150;
  const other = {...boucher(x + 6, 150 + 30), id: 'c1', type: child, label: types[child].label, role: 'civil', armed: false, health: types[child].health, maxHealth: types[child].health};
  const run = play({meters: 10, seconds: 30, people: [boucher(x, 150 + 10), {...other, z: 150 + 12}]});
  const kid = run.state.people.find(p => p.id === 'c1');
  assert.equal(kid.conduct, undefined);
  assert.equal(kid.health, types[child].health);
  assert.ok(run.events.filter(e => e.type === 'shot').every(e => e.by === 'leg:' + ID && !e.targetId), 'il ne vise que le chasseur');
  assert.deepEqual(B.islesBoucherApplyConductV1({people: [other]}, {c1: {mode: 'strike'}}).people[0].conduct, undefined);
  const plain = B.stepIslesBoucherConductV1({persons: [{id: 'le-caporal', x: 0, z: 0, health: 1, maxHealth: 1, dead: false, seeing: true, unseen: 0}], hunter: {x: 0, z: 5}, state: {}, knownSeconds: 8, dt: 0.1});
  assert.deepEqual(plain.conducts, {}, 'un légendaire sans conduite écrite garde l’IA de son type');
});
