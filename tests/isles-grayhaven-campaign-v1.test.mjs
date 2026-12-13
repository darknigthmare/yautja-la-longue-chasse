import assert from 'node:assert/strict';
import test from 'node:test';
import {load, json, LIVING, zoneAt, spot, dryOn, spotsIn, islandOfZone, WORLD} from './isles-grayhaven-helpers.mjs';

const G = await load('app/game/isles/islesGrayhavenCampaignV1');
const MI = await load('app/game/isles/islesMissionsV1');
const R = await json('app/game/data/islesGrayhavenCampaignV1.json');
const M = await json('app/game/data/islesMissionsV1.json');
const BOSSES = await json('app/game/data/islesBossesV1.json');
const HALE_DONE = Object.fromEntries(M.list.map(m => [m.id, 'done']));
const IDS = ['I-GH-01', 'I-GH-02', 'I-GH-03', 'I-GH-04', 'I-GH-05', 'I-GH-06', 'I-GH-07', 'I-GH-08'];
const base = (hunter, more = {}) => ({hunter: {x: hunter.x, y: 0, z: hunter.z}, islandId: 'grayhaven', night: true, interact: false, interactHeld: false, dt: 0.5, zoneAt,
  killed: [], civilianHurt: false, alert: 0, reported: false, contamination: 0, ...more});
const FAR = {x: zoneAt('1N.1').x, z: zoneAt('1N.1').z};

/** Plays the campaign: at each call does what the step under way asks, unless `override` says otherwise. */
function play(state, until, override = () => null, log = []) {
  let honor = 0;
  for (let i = 0; i < 6000 && !until(state); i++) {
    const m = G.islesGrayhavenMissionV1(R, state.mission.id);
    let ctx = base(FAR);
    if (m) {
      const index = state.mission.step, step = m.steps[index], gate = R.ext[m.id].gates?.[String(index)];
      const at = MI.islesMissionPointV1(step, state.mission, zoneAt) ?? FAR;
      if (gate?.kind === 'routes') { const route = gate.routes.find(r => r.id === 'poste'); ctx = base(route.listen && !state.gate.heard ? spot(route.listen) : spot(route)); }
      else if (gate?.kind === 'eliminate') ctx = base(at, {killed: [{id: 'wy:' + i, type: gate.types[i % gate.types.length]}]});
      else if (step.kind === 'clue') ctx = base(at, {interact: true});
      else if (step.kind === 'hold') ctx = base(at, {interactHeld: true});
      else if (step.kind === 'leave') ctx = base({x: at.x + 5000, z: at.z});
      else if (step.kind === 'boss') ctx = base(at, {mara: 'down'});
      else if (step.kind === 'choice') ctx = base(at, {mara: 'down', choice: 'spare'});
      else ctx = base(at);
      ctx = {...ctx, ...(override(m, index, state) ?? {})};
    }
    const out = G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, ctx);
    state = out.state; honor += out.honor; log.push(...out.events);
  }
  return {state, honor, log};
}
const doneOf = id => state => state.done[id] === 'done' || state.phase === 'failed';

test('the data: eight missions in the order of the Bible, on Grayhaven, opened by the end of the Hale arc at reputation 9', () => {
  assert.deepEqual(R.missions.list.map(m => m.id), IDS);
  assert.deepEqual(R.missions.list.map(m => m.title), ['Le mur', 'La banlieue figée', 'L’hôpital', 'Le métro noyé', 'La base', 'Mara la Grise', 'Le point zéro', 'Le retour']);
  assert.deepEqual(R.missions.list[0].opens, {reputation: 9, after: 'I-MP-08'});
  R.missions.list.slice(1).forEach((m, i) => assert.deepEqual(m.opens, {after: IDS[i]}));
  const types = G.islesGrayhavenPeopleTypesV1(LIVING.people.types, R);
  for (const m of R.missions.list) {
    assert.equal(m.island, 'grayhaven');
    assert.ok(m.id.length <= 32 && m.brief.length > 20 && m.reward.honor > 0 && m.reward.codex);
    assert.ok(R.ext[m.id], m.id + ' : ext');
    for (const step of m.steps) assert.ok(zoneAt(step.zone), m.id + ' ' + step.zone);
    for (const zone of Object.values(m.population ?? {})) for (const type of [...Object.keys(zone.day ?? {}), ...Object.keys(zone.night ?? {})]) assert.ok(types[type], type);
    for (const key of Object.keys(R.ext[m.id].gates ?? {})) assert.equal(m.steps[Number(key)].kind, 'reach', m.id + ' : une porte tient sur une étape reach');
    for (const [key, n] of Object.entries(R.ext[m.id].traces ?? {})) { assert.equal(m.steps[Number(key)].kind, 'clue'); assert.ok(R.traces.list.some(t => t.n === n)); }
  }
  // The Restés are unarmed; nobody under age is listed in the zone.
  assert.equal(types.reste.armed, false);
  assert.equal(LIVING.people.types.militaire, types.militaire);
  assert.ok(R.people.named.filter(p => p.type === 'reste').length === 4);
  assert.doesNotMatch(JSON.stringify(R.people), /enfant|lycéen|écolier/i);
  // Before the Hale arc ends, or under reputation 9, nothing opens.
  const fresh = G.createIslesGrayhavenV1();
  assert.deepEqual(G.islesGrayhavenOpenV1(R, fresh, 10, {}).map(m => m.id), []);
  assert.deepEqual(G.islesGrayhavenOpenV1(R, fresh, 8, HALE_DONE).map(m => m.id), []);
  assert.deepEqual(G.islesGrayhavenOpenV1(R, fresh, 9, HALE_DONE).map(m => m.id), ['I-GH-01']);
});

test('the missions join the list of the mode once, without changing it', async () => {
  const rules = G.islesGrayhavenMissionRulesV1(M, R);
  assert.equal(rules.list.length, M.list.length + 8);
  assert.equal(G.islesGrayhavenMissionRulesV1(rules, R), rules);
  assert.equal(M.list.length, (await json('app/game/data/islesMissionsV1.json')).list.length);
});

test('every point is placed by hand on dry walkable ground of its island; the ways in are behind the wall', () => {
  const spots = spotsIn(R);
  assert.ok(spots.length >= 45);
  for (const s of spots) { const at = spot(s); assert.ok(dryOn(at.x, at.z, islandOfZone(s.zone)), s.zone + ' ' + s.offset + ' : sol sec praticable'); }
  const wall = zoneAt('1N.2').x, routes = R.ext['I-GH-01'].gates['1'].routes;
  assert.deepEqual(routes.map(r => r.id), ['trou', 'poste', 'mer']);
  for (const r of routes) assert.ok(spot(r).x < wall - 20, r.id + ' : dans la zone murée');
  assert.ok(spot(routes[1].listen).x > wall, 'Vey se tient côté garnison');
  for (const zone of ['1N.3', '1N.4', '1N.5']) assert.ok(zoneAt(zone).x < wall);
  assert.equal(WORLD.placeAt(zoneAt('9.1').x, zoneAt('9.1').z).islandId, 'verdant');
});

test('I-GH-01: night only; Vey is heard before the post lets through; no alert and no soldier killed give the full honour', () => {
  let state = G.createIslesGrayhavenV1();
  assert.equal(G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, base(FAR, {night: false})).state.phase, 'idle');
  const log = [];
  const seen = [];
  const out = play(state, doneOf('I-GH-01'), (m, index, s) => { if (index === 1) seen.push(G.islesGrayhavenRoutesV1(R, s, zoneAt).length); return null; }, log);
  state = out.state;
  assert.equal(state.phase, 'idle');
  assert.deepEqual(seen.slice(0, 1), [3]);
  assert.equal(state.routes['I-GH-01'], 'poste');
  assert.ok(log.some(e => e.type === 'read' && /Payez et passez/.test(e.text)));
  const heard = log.findIndex(e => e.type === 'read'), route = log.findIndex(e => e.type === 'route');
  assert.ok(heard >= 0 && heard < route);
  const done = log.find(e => e.type === 'done');
  assert.equal(done.honor, 3500);
  assert.equal(done.kept, 2);
  assert.equal(out.honor, 3500);
  assert.ok(state.items.some(i => i.id === 'carte-grayhaven') && state.flags.includes('grayhavenMap'));
  assert.equal(log.find(e => e.type === 'started').mission, 'I-GH-01');
});

test('I-GH-01: the hole and the sea are ways too; a soldier killed and an alert lose their objectives', () => {
  for (const id of ['trou', 'mer']) {
    const route = R.ext['I-GH-01'].gates['1'].routes.find(r => r.id === id);
    const out = play(G.createIslesGrayhavenV1(), doneOf('I-GH-01'), (m, index) => (index === 1 ? base(spot(route)) : null));
    assert.equal(out.state.routes['I-GH-01'], id);
  }
  const log = [];
  const out = play(G.createIslesGrayhavenV1(), doneOf('I-GH-01'), (m, index, s) => (index === 0 && s.clock < 1 ? {killed: [{id: 'p:1', type: 'militaire'}], alert: 3} : null), log);
  assert.equal(log.filter(e => e.type === 'objectiveLost').length, 2);
  assert.equal(log.find(e => e.type === 'done').honor, 2500);
  assert.equal(out.honor, 2500);
});

test('the wall raises the alert to 3 at once when a post reports the hunter; during I-GH-08 it never falls under 4', () => {
  const idle = G.createIslesGrayhavenV1();
  assert.equal(G.islesGrayhavenAlertV1(R, idle, {islandId: 'grayhaven', level: 0, reportedBy: ['militaire']}), 3);
  assert.equal(G.islesGrayhavenAlertV1(R, idle, {islandId: 'grayhaven', level: 0, reportedBy: ['charognard']}), null);
  assert.equal(G.islesGrayhavenAlertV1(R, idle, {islandId: 'verdant', level: 0, reportedBy: ['militaire']}), null);
  assert.equal(G.islesGrayhavenAlertV1(R, idle, {islandId: 'grayhaven', level: 4, reportedBy: ['militaire']}), null);
  const back = {...idle, phase: 'active', mission: {...idle.mission, id: 'I-GH-08'}};
  assert.equal(G.islesGrayhavenAlertV1(R, back, {islandId: 'grayhaven', level: 1}), 4);
  assert.equal(G.islesGrayhavenAlertV1(R, back, {islandId: 'eastbank', level: 1}), null);
});

test('failure and retry: the hunter falls, the campaign waits, then goes on from the same step', () => {
  let {state} = play(G.createIslesGrayhavenV1(), s => s.mission.id === 'I-GH-01' && s.mission.step === 1);
  const out = G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, base(FAR, {dead: true}));
  assert.equal(out.state.phase, 'failed');
  assert.deepEqual(out.events.map(e => e.type), ['failed']);
  assert.equal(out.state.failed.reason, 'death');
  assert.equal(G.stepIslesGrayhavenV1(R, out.state, 9, HALE_DONE, base(FAR)).state, out.state);
  state = G.islesGrayhavenRetryV1(out.state);
  assert.equal(state.phase, 'active');
  assert.equal(state.mission.step, 1);
  assert.equal(G.islesGrayhavenRetryV1(state), state);
  assert.equal(play(state, doneOf('I-GH-01')).state.done['I-GH-01'], 'done');
});

test('the table of the campaign: only its moves change the phase', () => {
  const T = G.ISLES_GRAYHAVEN_TRANSITIONS_V1;
  assert.deepEqual(Object.keys(T).sort(), ['active', 'closed', 'failed', 'idle', 'judgement']);
  for (const moves of Object.values(T)) for (const to of Object.values(moves)) assert.ok(T[to]);
  assert.equal(G.islesGrayhavenNextPhaseV1('idle', 'sentence'), 'idle');
  assert.equal(G.islesGrayhavenNextPhaseV1('closed', 'start'), 'closed');
  assert.equal(G.islesGrayhavenNextPhaseV1('active', 'last'), 'judgement');
});

test('the whole campaign: eight missions to the altar, objectives of contamination and of the Restés, then the judgement', () => {
  const log = [];
  let {state, honor} = play(G.createIslesGrayhavenV1(), s => s.phase === 'judgement', (m, index) => {
    if (m.id === 'I-GH-04' && index === 2) return {contamination: 0.6};
    if (m.id === 'I-GH-03' && index === 1) return {hurt: [{type: 'reste', killed: false}]};
    if (m.id === 'I-GH-05' && index === 2) return {seenBy: ['synthetique-wy']};
    return null;
  }, log);
  assert.deepEqual(Object.keys(state.done), IDS);
  assert.equal(state.phase, 'judgement');
  assert.ok(honor > 28000);
  const done = Object.fromEntries(log.filter(e => e.type === 'done').map(e => [e.mission, e]));
  // I-GH-04: over 50 % in the metro loses that objective, Benedict untouched keeps the other.
  assert.equal(done['I-GH-04'].kept, 1);
  assert.equal(done['I-GH-03'].kept, 0);
  // I-GH-05: an image sent, and the teams never turned on each other.
  assert.equal(done['I-GH-05'].kept, 0);
  assert.equal(done['I-GH-02'].kept, 1);
  assert.equal(done['I-GH-07'].kept, 2);
  assert.equal(done['I-GH-06'].choice, 'spare');
  assert.ok(log.some(e => e.type === 'choice' && e.effects.scene === 'I-SC-GH-06' && /neuf ans/.test(e.effects.line.text)));
  for (const flag of ['agnesKnown', 'maraLair', 'wyRace', 'maraSpared', 'cendreHunt', 'grayhavenEnded']) assert.ok(state.flags.includes(flag), flag);
  for (const id of ['carte-memoire-crale', 'journal-crale', 'bracelet-vashtar', 'masque-vashtar']) assert.ok(state.items.some(i => i.id === id), id);
  assert.ok(log.some(e => e.type === 'reward' && e.trophies.some(t => t.kind === 'fusil-crale')));
  // Traces read by the missions: camera, net, journal, train, clocks.
  assert.deepEqual(state.traces, [2, 3, 12, 15, 16]);
  assert.equal(log.filter(e => e.type === 'trace').length, 5);
  assert.equal(log.at(-1).type, 'judgementOpen');
  // Nothing moves any more by the missions.
  assert.equal(G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, base(FAR)).state, state);
});

test('I-GH-05: the voice on the radio turns the teams on each other and keeps the objective; I-GH-07: W-Y wins the race after 420 s', () => {
  let {state} = play(G.createIslesGrayhavenV1(), s => s.mission.id === 'I-GH-05' && s.mission.step === 1);
  const action = R.ext['I-GH-05'].actions[0], log = [];
  assert.equal(G.islesGrayhavenActionNearV1(R, state, base(spot(action))).id, 'leurre');
  for (let i = 0; i < 12; i++) { const out = G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, base(spot(action), {interactHeld: true})); state = out.state; log.push(...out.events); }
  assert.equal(log.filter(e => e.type === 'action').length, 1);
  assert.ok(state.flags.includes('teamsTurned'));
  assert.equal(G.islesGrayhavenActionNearV1(R, state, base(spot(action))), null);
  let out = play(state, doneOf('I-GH-05'), () => null, log);
  assert.equal(log.find(e => e.type === 'done' && e.mission === 'I-GH-05').kept, 2);
  out = play(out.state, s => s.mission.id === 'I-GH-07' && s.mission.step === 1);
  state = out.state;
  const slow = [];
  for (let i = 0; i < 900; i++) { const o = G.stepIslesGrayhavenV1(R, state, 9, HALE_DONE, base(zoneAt('1N.3'))); state = o.state; slow.push(...o.events); }
  assert.equal(slow.filter(e => e.type === 'objectiveLost').length, 1);
  assert.match(slow.find(e => e.type === 'objectiveLost').text, /grue/);
  assert.equal(state.mission.step, 1);
});

test('the twenty traces of 2003: read once each, honour at the first reading only', () => {
  assert.deepEqual(R.traces.list.map(t => t.n), Array.from({length: 20}, (_, i) => i + 1));
  let state = G.createIslesGrayhavenV1();
  const at = spot(R.traces.list[6]);
  const nearTrace = G.islesGrayhavenTraceNearV1(R, state, {hunter: at, zoneAt});
  assert.equal(nearTrace.n, 7);
  assert.match(nearTrace.prompt, /arbre griffé/);
  const read = G.islesGrayhavenReadTraceV1(R, state, 7);
  assert.equal(read.honor, R.traces.honor);
  assert.match(read.event.text, /La nuit du 14 août/);
  state = read.state;
  assert.equal(G.islesGrayhavenReadTraceV1(R, state, 7).honor, 0);
  assert.equal(G.islesGrayhavenReadTraceV1(R, state, 21).event, null);
  assert.equal(G.islesGrayhavenTraceNearV1(R, state, {hunter: at, zoneAt}), null);
});

test('the judgement of Vash’Tar: four lines of Sœur-de-Pierre at the altar, then the hunter chooses; each sentence has its consequences', () => {
  const {state: ready} = play(G.createIslesGrayhavenV1(), s => s.phase === 'judgement');
  const altar = zoneAt('9.1');
  assert.equal(G.islesGrayhavenSentenceV1(R, ready, 'keep').verdict, null);
  // Away from the altar the scene waits.
  assert.equal(G.stepIslesGrayhavenJudgementV1(R, ready, {hunter: FAR, zoneAt, dt: 5}).state, ready);
  let state = ready;
  const lines = [];
  let awaited = null;
  for (let i = 0; i < 80 && !awaited; i++) {
    const out = G.stepIslesGrayhavenJudgementV1(R, state, {hunter: altar, zoneAt, dt: 0.5});
    state = out.state; lines.push(...out.events.filter(e => e.type === 'line')); awaited = out.events.find(e => e.type === 'choiceAwaited') ?? null;
  }
  assert.deepEqual(lines.map(l => l.text), R.judgement.beats.map(b => b.text));
  assert.ok(lines.every(l => l.speaker === 'Sœur-de-Pierre'));
  assert.deepEqual(awaited.options.map(o => o.id), ['erase', 'keep']);
  assert.equal(G.islesGrayhavenSentenceV1(R, state, 'pardon').verdict, null);
  const erase = G.islesGrayhavenSentenceV1(R, state, 'erase'), keep = G.islesGrayhavenSentenceV1(R, state, 'keep', 'argos');
  assert.equal(erase.state.phase, 'closed');
  assert.equal(erase.verdict.line.text, 'Alors il n\'a jamais chassé ici.');
  assert.equal(erase.verdict.engraving.label, 'La pierre nue');
  assert.deepEqual(erase.verdict.codexClosed, ['Vash\'Tar']);
  assert.ok(erase.verdict.shunSeconds > 0 && G.islesGrayhavenShunSecondsV1(R, erase.state) === erase.verdict.shunSeconds);
  assert.equal(erase.verdict.radio, null);
  assert.equal(keep.verdict.line.text, 'Ceux qui viendront sauront les deux.');
  assert.equal(keep.verdict.engraving.label, 'Le nom et la faute');
  assert.ok(keep.state.flags.includes('vashtarAltarMark') && keep.state.flags.includes('harbourFeastLantern') && keep.state.flags.includes('haleTrialOpens'));
  assert.equal(G.islesGrayhavenShunSecondsV1(R, keep.state), 0);
  assert.match(keep.verdict.radio, /procès/);
  for (const v of [erase.verdict, keep.verdict]) { assert.equal(v.success, 'Vash\'Tar'); assert.ok(v.codex.some(c => /responsables/.test(c)) && v.flags.includes('vashtarJudged')); }
  // Skipping with G goes line by line; the sentence is given once.
  let quick = ready, n = 0;
  while (!quick.judgement.awaiting && n++ < 10) quick = G.stepIslesGrayhavenJudgementV1(R, quick, {hunter: altar, zoneAt, dt: 0, skip: true}).state;
  assert.equal(n, 5);
  assert.equal(G.islesGrayhavenSentenceV1(R, keep.state, 'erase').verdict, null);
});

// ——— Mara la Grise ———
const BR = G.islesGrayhavenBossRulesV1(BOSSES, R);
const fight = (state, input, dt = 0.25, gift = false) => G.stepIslesGrayhavenMaraV1(BR, R, state, {hunter: {x: 3, y: 0, z: 0}, cloaked: false, moving: false, hits: [], ...input}, dt, gift);
const phaseId = s => R.mara.boss.phases[s.boss.phase]?.id;
function until(state, id, hit) {
  const events = [];
  for (let i = 0; i < 4000 && state.status === 'fighting' && phaseId(state) !== id; i++) { const out = fight(state, {hits: hit ? [hit] : []}); state = out.state; events.push(...out.events); }
  return {state, events};
}

test('Mara: three phases as the Bible writes them; the bracelet burns her too and can only be torn off during the count', () => {
  assert.deepEqual(R.mara.boss.phases.map(p => p.id), ['hauteurs', 'bracelet', 'compte', 'a-terre']);
  assert.ok(!BOSSES.bosses.mara && BR.bosses.mara && BR.bosses.hale);
  let state = G.createIslesGrayhavenMaraV1(BR, R, {x: 0, y: 0, z: 0}, 77);
  // A blow aimed at the bracelet before the count lands on the body.
  state = fight(state, {}).state;
  const early = fight(state, {hits: [{damage: 40, weapon: 'blade', target: 'bracelet'}]}).state;
  assert.equal(early.boss.parts.bracelet, 90);
  assert.ok(early.boss.health < 420);
  let out = until(state, 'bracelet', {damage: 30, weapon: 'blade'});
  assert.equal(phaseId(out.state), 'bracelet');
  // Phase 2 without a blow from the hunter: the discharges alone bring her to the count.
  out = until(out.state, 'compte', null);
  assert.equal(phaseId(out.state), 'compte');
  assert.ok(out.events.some(e => e.type === 'selfHarm'));
  assert.ok(out.state.boss.health >= R.mara.bracelet.selfFloor * 420 - 1e-6);
  assert.ok(out.events.some(e => e.type === 'line' && /Il compte/.test(e.text)));
  assert.ok(out.state.countdown > 39 && out.state.countdown <= 40);
  // The body holds during the count; plasma does nothing to the bracelet; the blade tears it off.
  let s = out.state;
  for (let i = 0; i < 8; i++) s = fight(s, {hits: [{damage: 200, weapon: 'blade'}, {damage: 200, weapon: 'plasma', target: 'bracelet'}]}).state;
  assert.equal(s.status, 'fighting');
  assert.equal(s.boss.parts.bracelet, 90);
  const torn = fight(s, {hits: [{damage: 90, weapon: 'blade', target: 'bracelet'}]});
  assert.equal(torn.state.status, 'down');
  assert.deepEqual(torn.events.find(e => e.type === 'down').options.map(o => o.id), ['spare', 'finish']);
  assert.deepEqual(G.islesGrayhavenMaraOptionsV1(R, true).map(o => o.id), ['spare', 'honor', 'finish']);
  // Down: no blow is passed on.
  const after = fight(torn.state, {hits: [{damage: 500, weapon: 'blade'}]});
  assert.equal(after.state, torn.state);
  // The count left to run: the backlash, and the duel is to be fought again.
  let t = out.state, burnt = null;
  for (let i = 0; i < 50 && !burnt; i++) { const o = fight(t, {}, 1); t = o.state; burnt = o.events.find(e => e.type === 'countdownEnded') ?? null; }
  assert.equal(t.status, 'burnt');
  assert.equal(burnt.damage, R.mara.countdown.backlash.damage);
});

test('Mara: killed weapon in hand she is a worthy prey; the choice then is made by the world; finishing her down is a grave fault', () => {
  let state = G.createIslesGrayhavenMaraV1(BR, R, {x: 0, y: 0, z: 0}, 5);
  let out = until(state, 'bracelet', {damage: 30, weapon: 'blade'});
  let dead = null;
  for (let i = 0; i < 60 && !dead; i++) { const o = fight(out.state, {hits: [{damage: 400, weapon: 'plasma'}]}); out = o; dead = o.events.find(e => e.type === 'defeated') ?? null; }
  assert.equal(out.state.status, 'dead');
  assert.equal(dead.trophy.kind, 'mara');
  const O = R.mara.choice.options;
  assert.ok(O.finish.fault && O.finish.honor < 0 && O.finish.reputation < 0);
  assert.ok(!O.spare.fault && !O.honor.fault && O.honor.requiresGift && O.fallen.hidden);
  // In the mission: Mara dead → the step of the choice ends by itself with `fallen`; `honor` without a gift is refused.
  const {state: atBoss} = play(G.createIslesGrayhavenV1(), s => s.mission.id === 'I-GH-06' && s.mission.step === 2);
  const log = [];
  const fallen = play(atBoss, doneOf('I-GH-06'), () => ({mara: 'dead', choice: null}), log);
  assert.equal(log.find(e => e.type === 'done').choice, 'fallen');
  assert.ok(fallen.state.flags.includes('maraFallen') && !fallen.state.flags.includes('maraSpared'));
  const {state: atChoice} = play(atBoss, s => s.mission.step === 3);
  const refused = G.stepIslesGrayhavenV1(R, atChoice, 9, HALE_DONE, base(FAR, {mara: 'down', choice: 'honor'}));
  assert.equal(refused.state.mission.step, 3);
  const gifted = G.islesGrayhavenGiveItemV1(atChoice, {id: 'jouet-2003', label: 'Un jouet de 2003', kind: R.mara.giftKind});
  const honored = G.stepIslesGrayhavenV1(R, gifted, 9, HALE_DONE, base(FAR, {mara: 'down', choice: 'honor'}));
  assert.ok(honored.state.flags.includes('maraHonored') && honored.state.flags.includes('maraSpared'));
  assert.ok(!honored.state.items.some(i => i.id === 'jouet-2003'));
  const finished = G.stepIslesGrayhavenV1(R, atChoice, 9, HALE_DONE, base(FAR, {mara: 'down', choice: 'finish'}));
  assert.ok(finished.events.find(e => e.type === 'choice').effects.fault);
  assert.equal(finished.honor, honored.honor - 900 - 100);
  // The count ended during the boss step: the mission fails and is retried from the duel.
  const burnt = G.stepIslesGrayhavenV1(R, atBoss, 9, HALE_DONE, base(FAR, {mara: 'burnt'}));
  assert.equal(burnt.state.failed.reason, 'countdown');
  assert.equal(G.islesGrayhavenRetryV1(burnt.state).mission.step, 2);
});
