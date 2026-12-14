import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteGrayhavenV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const G = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const R = G.ISLES_SUITE_GRAYHAVEN_RULES_V1;

// A fake Grayhaven: each zone of the island far from the others.
const ZONES = {'1N.1': {x: 0, z: 0}, '1N.2': {x: 5000, z: 0}, '1N.3': {x: 10000, z: 0}, '1N.4': {x: 15000, z: 0}, '1N.5': {x: 20000, z: 0}};
const zoneAt = id => ZONES[id] ?? null;
const at = (spot, dx = 0, dz = 0) => ({x: ZONES[spot.zone].x + spot.offset[0] + dx, z: ZONES[spot.zone].z + spot.offset[1] + dz});
const FAR = {x: -90000, z: -90000};
const OPEN = {done: {'I-GH-01': 'done'}, flags: [], sentence: null, honor: 0};
const MARA = {done: {'I-GH-01': 'done', 'I-GH-06': 'done'}, flags: ['maraSpared'], sentence: null, honor: 0};
const NOON = 12; // day 0, 12 h: not the festival
const input = (more = {}) => ({dt: 1, worldHour: NOON, island: 'grayhaven', hunter: FAR, zoneAt, holding: false, seenByRestes: false,
  restesHurt: false, attacked: false, downs: [], vehicles: [], story: OPEN, seed: 7, ...more});
const feastHour = () => G.islesSuiteGrayhavenGameDayOfV1(R, 8, 14) * 24 + 21;

test('the rules are valid: no child type in any encounter, ids unique, real festival date', () => {
  assert.deepEqual(G.islesSuiteGrayhavenValidateV1(R), []);
  for (const camp of R.camps.list) assert.ok(!['lyceen', 'enfant'].includes(camp.type));
  const bad = {...R, camps: {...R.camps, list: [{...R.camps.list[0], type: 'lyceen'}]}};
  assert.ok(G.islesSuiteGrayhavenValidateV1(bad).some(p => p.includes('lyceen')));
});

test('the game calendar puts the festival on 14 August, once per game year', () => {
  const day = G.islesSuiteGrayhavenGameDayOfV1(R, 8, 14);
  assert.equal(G.islesSuiteGrayhavenDateV1(R, day * 24).label, '14 août 2026');
  assert.equal(G.islesSuiteGrayhavenDateV1(R, 0).label, '1 janvier 2026');
  assert.equal(G.islesSuiteGrayhavenFeastWindowV1(R, day * 24 + 19).active, false);
  assert.deepEqual(G.islesSuiteGrayhavenFeastWindowV1(R, day * 24 + 20), {active: true, year: 2026});
  assert.deepEqual(G.islesSuiteGrayhavenFeastWindowV1(R, (day + 1) * 24 + 3), {active: true, year: 2026});
  assert.equal(G.islesSuiteGrayhavenFeastWindowV1(R, (day + 1) * 24 + 4).active, false);
  const next = (day + R.calendar.yearDays) * 24 + 21;
  assert.deepEqual(G.islesSuiteGrayhavenFeastWindowV1(R, next), {active: true, year: 2027});
  assert.equal(G.islesSuiteGrayhavenHoursToFeastV1(R, 0), day * 24 + 20);
  assert.equal(G.islesSuiteGrayhavenHoursToFeastV1(R, day * 24 + 21), 0);
  assert.equal(G.islesSuiteGrayhavenHoursToFeastV1(R, (day + 1) * 24 + 5), (R.calendar.yearDays - 1) * 24 + 15);
  // Faithful calendar too: with 365 days a year, game day = calendar day.
  const real = {...R, calendar: {...R.calendar, yearDays: 365}};
  assert.equal(G.islesSuiteGrayhavenDateV1(real, 225 * 24).label, '14 août 2026');
});

test('nothing opens before I-GH-01; the market needs I-GH-06 with Mara spared and not finished', () => {
  assert.deepEqual(G.islesSuiteGrayhavenOpenV1(R, {done: {}, flags: [], sentence: null, honor: 0}), {ruins: false, market: false});
  assert.deepEqual(G.islesSuiteGrayhavenOpenV1(R, OPEN), {ruins: true, market: false});
  assert.deepEqual(G.islesSuiteGrayhavenOpenV1(R, MARA), {ruins: true, market: true});
  assert.equal(G.islesSuiteGrayhavenOpenV1(R, {...MARA, flags: ['maraFinished']}).market, false);
  const water = R.help.list.find(h => h.id === 'eau-agnes');
  const out = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({story: {...OPEN, done: {}}, hunter: at(water), holding: true}));
  assert.deepEqual(out.events, []);
});

test('helping Agnès unseen gives an object of 2003 and honour; then a cooldown; then repeatable', () => {
  const water = R.help.list.find(h => h.id === 'eau-agnes');
  let s = G.createIslesSuiteGrayhavenV1(), last;
  for (let i = 0; i < water.seconds; i++) { last = G.stepIslesSuiteGrayhavenV1(R, s, input({hunter: at(water), holding: true})); s = last.state; }
  assert.ok(last.events.some(e => e.type === 'helpDone' && !e.seen));
  assert.equal(last.reward.honor, R.help.honorFirst);
  assert.equal(last.reward.items[0].kind, 'objet-2003');
  assert.equal(s.objectsGiven, 1);
  // On cooldown: nothing happens.
  const blocked = G.stepIslesSuiteGrayhavenV1(R, s, input({hunter: at(water), holding: true, worldHour: NOON + 1}));
  assert.ok(!blocked.events.some(e => e.type === 'helpDone'));
  // After the cooldown: repeat, lower honour, the next object.
  const later = NOON + R.help.cooldownHours;
  for (let i = 0; i < water.seconds; i++) { last = G.stepIslesSuiteGrayhavenV1(R, s, input({hunter: at(water), holding: true, worldHour: later})); s = last.state; }
  assert.equal(last.reward.honor, R.help.honorRepeat);
  assert.equal(last.reward.items[0].id, R.objects[1].id);
  assert.equal(s.helpCount['eau-agnes'], 2);
});

test('seen by a Resté, the help is done but gives no object, and the Resté reacts', () => {
  const station = R.help.list.find(h => h.id === 'station-benedict');
  const out = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({hunter: at(station), holding: true, seenByRestes: true}));
  assert.ok(out.events.some(e => e.type === 'helpDone' && e.seen));
  assert.deepEqual(out.reward.items, []);
  assert.equal(out.reward.honor, R.help.honorSeen);
  assert.ok(out.events.some(e => e.type === 'bark' && e.situation === 'helpSeen:station-benedict'));
  assert.equal(G.islesSuiteGrayhavenBarksV1(R, out.state, 'helpSeen:station-benedict', OPEN, NOON).length, 1);
});

test('the Pikes\' garden: scavengers (adults only) come, are brought down, the help is counted; hurting a Resté fails it', () => {
  const garden = R.help.list.find(h => h.id === 'potager-pike');
  const a = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({hunter: at(garden)}));
  const b = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({hunter: at(garden)}));
  const spawn = a.events.find(e => e.type === 'spawn');
  assert.deepEqual(spawn, b.events.find(e => e.type === 'spawn'), 'same seed, same encounter');
  assert.ok(spawn.people.length >= garden.scavengers[0] && spawn.people.length <= garden.scavengers[1]);
  assert.ok(spawn.people.every(p => p.type === 'charognard'));
  const downs = spawn.people.map(p => ({type: 'charognard', x: p.x, z: p.z}));
  const done = G.stepIslesSuiteGrayhavenV1(R, a.state, input({hunter: at(garden), downs}));
  assert.ok(done.events.some(e => e.type === 'helpDone' && e.help === 'potager-pike' && !e.seen));
  assert.equal(done.state.encounters['potager-pike'], undefined);
  const hurt = G.stepIslesSuiteGrayhavenV1(R, a.state, input({hunter: at(garden), restesHurt: true}));
  assert.ok(hurt.events.some(e => e.type === 'helpFailed' && e.fault));
  assert.equal(hurt.state.helpReadyAt['potager-pike'], NOON + R.help.hurtCooldownHours);
});

test('a camp is cleared once: all armed scavengers and the vehicles; never again', () => {
  const camp = R.camps.list.find(c => c.id === 'camp-pont');
  const a = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({hunter: at(camp)}));
  const spawn = a.events.find(e => e.type === 'spawn' && e.encounter === 'camp-pont');
  assert.equal(spawn.people.length, camp.armed);
  assert.equal(spawn.vehicles, camp.vehicles);
  const downs = spawn.people.map(p => ({type: 'charognard', x: p.x, z: p.z}));
  const notYet = G.stepIslesSuiteGrayhavenV1(R, a.state, input({hunter: at(camp), downs}));
  assert.equal(notYet.state.camps['camp-pont'], undefined, 'the vehicle still stands');
  const done = G.stepIslesSuiteGrayhavenV1(R, notYet.state, input({hunter: at(camp), vehicles: [at(camp)]}));
  assert.equal(done.state.camps['camp-pont'], 'cleared');
  assert.equal(done.reward.honor, camp.reward.honor);
  const again = G.stepIslesSuiteGrayhavenV1(R, done.state, input({hunter: at(camp)}));
  assert.ok(!again.events.some(e => e.type === 'spawn'));
});

test('Mara spared: her crew leaves the hospital camp instead of being prey', () => {
  const out = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({story: MARA}));
  assert.equal(out.state.camps['camp-hopital'], 'withdrawn');
  assert.ok(out.events.some(e => e.type === 'campWithdrawn' && e.text.includes('Mara')));
});

test('the market: prices follow honour, Mara honoured and the lantern she saw; trades respect trophies and cooldowns', () => {
  const s = G.createIslesSuiteGrayhavenV1();
  assert.deepEqual(G.islesSuiteGrayhavenMarketV1(R, s, OPEN, NOON), []);
  const base = G.islesSuiteGrayhavenMarketV1(R, s, MARA, NOON).find(o => o.id === 'objet-2003');
  assert.equal(base.price, 2);
  const low = G.islesSuiteGrayhavenMarketV1(R, s, {...MARA, honor: -10}, NOON).find(o => o.id === 'objet-2003');
  assert.equal(low.price, 3);
  const best = {...MARA, honor: 9000, flags: ['maraSpared', 'maraHonored']};
  assert.ok(G.islesSuiteGrayhavenRateV1(R, {...s, feastLanternSeen: true}, best) < G.islesSuiteGrayhavenRateV1(R, s, best));
  assert.equal(G.islesSuiteGrayhavenTradeV1(R, s, 'objet-2003', {worldHour: NOON, trophies: 1, story: MARA}).ok, false);
  const bought = G.islesSuiteGrayhavenTradeV1(R, s, 'objet-2003', {worldHour: NOON, trophies: 5, story: MARA});
  assert.equal(bought.ok, true);
  assert.equal(bought.cost, 2);
  assert.equal(bought.reward.items[0].kind, 'objet-2003');
  assert.equal(G.islesSuiteGrayhavenTradeV1(R, bought.state, 'objet-2003', {worldHour: NOON + 1, trophies: 5, story: MARA}).ok, false);
  assert.equal(G.islesSuiteGrayhavenTradeV1(R, bought.state, 'objet-2003', {worldHour: NOON + 24, trophies: 5, story: MARA}).ok, true);
  const plan = G.islesSuiteGrayhavenTradeV1(R, s, 'plan-du-mur', {worldHour: NOON, trophies: 5, story: MARA});
  assert.deepEqual(plan.reward.revealMap, ['1N.2']);
  assert.equal(G.islesSuiteGrayhavenTradeV1(R, plan.state, 'plan-du-mur', {worldHour: NOON + 99, trophies: 5, story: MARA}).ok, false);
});

test('the festival: combat forbidden; watching unseen is attended once per year; an attack breaks the night', () => {
  const h = feastHour(), sq = at(R.feast.spot);
  let s = G.createIslesSuiteGrayhavenV1(), out;
  out = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: sq}));
  assert.equal(out.combatForbidden, true);
  assert.ok(out.events.some(e => e.type === 'feastStart'));
  for (let i = 0; i < R.feast.attendSeconds; i++) { out = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: sq})); s = out.state; }
  assert.equal(s.feasts['2026'], 'attended');
  assert.equal(out.reward.honor, R.feast.honor);
  assert.ok(out.reward.codex.includes(R.feast.codex));
  const twice = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: sq}));
  assert.equal(twice.reward.honor, 0);
  const broke = G.stepIslesSuiteGrayhavenV1(R, G.createIslesSuiteGrayhavenV1(), input({worldHour: h, hunter: sq, attacked: true}));
  assert.equal(broke.state.feasts['2026'], 'broken');
  assert.equal(broke.reward.honor, R.feast.brokenHonor);
  const after = G.stepIslesSuiteGrayhavenV1(R, broke.state, input({worldHour: h + 0.5, hunter: sq}));
  assert.equal(after.combatForbidden, false, 'the lanterns are out for this year');
  assert.equal(G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: NOON, hunter: sq})).combatForbidden, false);
});

test('the visible judgement: altar mark and lantern read from the flags and the sentence', () => {
  const s = G.createIslesSuiteGrayhavenV1(), h = feastHour();
  const before = G.islesSuiteGrayhavenJudgementViewV1(R, s, OPEN, NOON);
  assert.deepEqual(before.altar, {mark: false, mask: 'absent', engraving: null});
  assert.equal(before.lanterns.vashtar, 'none');
  const keep = {...OPEN, sentence: 'keep', flags: ['vashtarKept', 'vashtarAltarMark', 'harbourFeastLantern']};
  const notYet = G.islesSuiteGrayhavenJudgementViewV1(R, s, keep, NOON);
  assert.deepEqual(notYet.altar, {mark: true, mask: 'onAltar', engraving: 'le-nom-et-la-faute'});
  assert.equal(notYet.lanterns.vashtar, 'none', 'the lantern waits for the drawing to come back to Agnès');
  const back = {...s, drawingReturned: true};
  const kept = G.islesSuiteGrayhavenJudgementViewV1(R, back, keep, NOON);
  assert.equal(kept.lanterns.vashtar, 'hung');
  assert.equal(kept.lanterns.lit, false);
  assert.equal(G.islesSuiteGrayhavenJudgementViewV1(R, s, {...keep, flags: [...keep.flags, 'vashtarDrawingReturned']}, NOON).lanterns.vashtar, 'hung');
  const night = G.islesSuiteGrayhavenJudgementViewV1(R, back, keep, h);
  assert.equal(night.lanterns.vashtar, 'lit');
  assert.equal(night.lanterns.count, before.lanterns.count + 1);
  assert.equal(before.lanterns.count, 2026 - 2003);
  const erased = G.islesSuiteGrayhavenJudgementViewV1(R, s, {...OPEN, sentence: 'erase', flags: ['vashtarErased']}, h);
  assert.deepEqual(erased.altar, {mark: false, mask: 'broken', engraving: 'la-pierre-nue'});
  assert.equal(erased.lanterns.vashtar, 'none');
  assert.equal(erased.lanterns.lit, true);
});

test('reactions only say what the speaker can perceive; the lantern line needs the flag; Mara\'s needs the night she saw', () => {
  const s = G.createIslesSuiteGrayhavenV1(), keep = {...MARA, sentence: 'keep', flags: ['maraSpared', 'vashtarAltarMark', 'harbourFeastLantern', 'vashtarDrawingReturned']};
  assert.ok(G.islesSuiteGrayhavenBarksV1(R, s, 'altar', keep, NOON).every(l => l.speaker === 'Sœur-de-Pierre'));
  assert.deepEqual(G.islesSuiteGrayhavenBarksV1(R, s, 'altar', OPEN, NOON), []);
  const feastKeep = G.islesSuiteGrayhavenBarksV1(R, s, 'feast', keep, NOON).map(l => l.id);
  assert.ok(feastKeep.includes('fete-lanterne') && feastKeep.includes('fete-mara'));
  assert.ok(!G.islesSuiteGrayhavenBarksV1(R, s, 'feast', OPEN, NOON).some(l => l.id === 'fete-lanterne'));
  assert.ok(G.islesSuiteGrayhavenBarksV1(R, s, 'feast', OPEN, NOON).some(l => l.text.includes('23')));
  for (const b of R.barks) if (b.speaker !== 'Sœur-de-Pierre') assert.ok(!/sentence|Verdant|autel/i.test(b.text), b.id);
  assert.deepEqual(G.islesSuiteGrayhavenBarksV1(R, s, 'marketLantern', keep, NOON), []);
  const seen = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: feastHour(), story: keep})).state;
  assert.equal(seen.feastLanternSeen, true);
  assert.equal(G.islesSuiteGrayhavenBarksV1(R, seen, 'marketLantern', keep, NOON).length, 1);
  const lines = G.islesSuiteGrayhavenBarksV1(R, s, 'feast', keep, NOON);
  assert.deepEqual(G.islesSuiteGrayhavenPickBarkV1(lines, 3), G.islesSuiteGrayhavenPickBarkV1(lines, 3));
});

test('save: an untouched suite saves nothing; a played one round-trips, transient fields restart', () => {
  assert.equal(G.islesSuiteGrayhavenToSaveV1(G.createIslesSuiteGrayhavenV1()), null);
  assert.deepEqual(G.normalizeIslesSuiteGrayhavenSaveV1('junk'), G.createIslesSuiteGrayhavenV1());
  const played = {...G.createIslesSuiteGrayhavenV1(), objectsGiven: 3, camps: {'camp-pont': 'cleared'}, feasts: {'2026': 'attended'}, hold: {id: 'eau-agnes', seconds: 2},
    encounters: {'camp-lisiere': {down: 1, vehicles: 0, need: 3, needVehicles: 2}}, announced: 2026};
  const saved = JSON.parse(JSON.stringify(G.islesSuiteGrayhavenToSaveV1(played)));
  const back = G.normalizeIslesSuiteGrayhavenSaveV1(saved);
  assert.equal(back.objectsGiven, 3);
  assert.deepEqual(back.camps, {'camp-pont': 'cleared'});
  assert.deepEqual(back.feasts, {'2026': 'attended'});
  assert.equal(back.announced, 2026);
  assert.deepEqual(back.hold, {id: null, seconds: 0});
  assert.deepEqual(back.encounters, {});
});

test('the lantern has a visible cause: the drawing of trace 20 brought back to Agnès, unseen, after the sentence keeps the name', () => {
  const d = R.drawing, door = at(d), h = NOON;
  const keep = {...OPEN, sentence: 'keep', flags: ['vashtarKept', 'vashtarAltarMark', 'harbourFeastLantern'], traces: [20]};
  let s = G.createIslesSuiteGrayhavenV1(), out;
  // No trace 20 read, or the name erased: nothing to bring back.
  assert.equal(G.islesSuiteGrayhavenDrawingReadyV1(R, s, {...keep, traces: [3]}), false);
  assert.equal(G.islesSuiteGrayhavenDrawingReadyV1(R, s, {...OPEN, sentence: 'erase', flags: ['vashtarErased'], traces: [20]}), false);
  assert.equal(G.islesSuiteGrayhavenDrawingReadyV1(R, s, keep), true);
  out = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: door, story: keep}));
  assert.ok(out.events.some(e => e.type === 'prompt' && e.text === d.prompt));
  // Seen by a Resté: the gesture does not progress.
  out = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: door, story: keep, holding: true, seenByRestes: true}));
  assert.equal(out.state.drawingReturned, false);
  assert.equal(out.state.hold.id, null);
  for (let i = 0; i < d.seconds; i++) { out = G.stepIslesSuiteGrayhavenV1(R, s, input({worldHour: h, hunter: door, story: keep, holding: true})); s = out.state; }
  assert.equal(s.drawingReturned, true);
  assert.ok(out.events.some(e => e.type === 'drawingReturned'));
  assert.ok(out.events.some(e => e.type === 'bark' && e.situation === 'drawingReturned'));
  assert.ok(out.reward.flags.includes(d.flag));
  assert.equal(out.reward.honor, d.honor);
  assert.equal(out.state.helpCount['eau-agnes'] ?? 0, 0, 'G at the window returns the drawing, not the water');
  // Agnès speaks of the drawing she finds, never of the sentence or of who brought it.
  const line = G.islesSuiteGrayhavenBarksV1(R, s, 'drawingReturned', keep, h);
  assert.equal(line.length, 1);
  assert.equal(line[0].speaker, 'Agnès Holloway');
  assert.ok(!/sentence|Verdant|autel|Vash/i.test(line[0].text + line[0].gesture));
  // Then the lantern hangs, and her festival line comes (state alone is enough before the host copies the flag).
  assert.equal(G.islesSuiteGrayhavenJudgementViewV1(R, s, keep, h).lanterns.vashtar, 'hung');
  assert.ok(G.islesSuiteGrayhavenBarksV1(R, s, 'feast', keep, h).some(l => l.id === 'fete-lanterne'));
  assert.ok(!G.islesSuiteGrayhavenBarksV1(R, G.createIslesSuiteGrayhavenV1(), 'feast', keep, h).some(l => l.id === 'fete-lanterne'));
  // Once only; saved.
  assert.equal(G.islesSuiteGrayhavenDrawingReadyV1(R, s, keep), false);
  const back = G.normalizeIslesSuiteGrayhavenSaveV1(JSON.parse(JSON.stringify(G.islesSuiteGrayhavenToSaveV1(s))));
  assert.equal(back.drawingReturned, true);
  assert.deepEqual(G.islesSuiteGrayhavenValidateV1(R), []);
});
