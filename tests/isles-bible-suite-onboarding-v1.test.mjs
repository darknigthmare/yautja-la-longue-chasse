import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const load = async file => {
  const bundled = await build({stdin: {contents: `export * from "./app/game/isles/${file}";`, resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
const O = await load('islesBibleSuiteOnboardingV1');
const S = await load('islesBibleSuiteSettingsV1');

const ON = {guidedHunt: true, tips: true};
const keyLabel = id => S.islesActionKeyLabelV1(S.defaultIslesBindingsV1(), id);
const frame = (state, snapshot = {}, events = [], switches = ON, dt = 1) =>
  O.stepIslesOnboardingV1(state, {dt, snapshot: {island: 'verdant', ...snapshot}, events, keyLabel}, switches);

/** Plays the whole guided hunt in order; returns the final step output and every line. */
function playGuided() {
  let s = O.createIslesOnboardingV1();
  const lines = [];
  const plan = [
    [{atAltar: true}, []],
    [{}, [{type: 'rotate'}, {type: 'zoom'}]],
    [{}, [{type: 'moved', amount: 20}]],
    [{cloaked: true}, []],
    [{}, [{type: 'mark', tag: 'sanglier'}]],
    [{}, [{type: 'kill', tag: 'sanglier'}]],
    [{}, [{type: 'mark', tag: 'braconnier-arme'}]],
    [{}, [{type: 'kill', tag: 'braconnier-arme'}]],
    [{}, [{type: 'trophy'}]],
    [{layer: 'hauteur'}, []],
    [{}, [{type: 'lairOpened'}]],
    [{}, [{type: 'trophyStored'}]],
    [{}, [{type: 'contractAccepted'}]],
  ];
  let out;
  for (const [snap, events] of plan) { out = frame(s, snap, events); s = out.state; lines.push(...out.lines); }
  return {out, lines};
}

test('the guided hunt starts only in Verdant and names Sœur-de-Pierre', () => {
  const elsewhere = O.stepIslesOnboardingV1(O.createIslesOnboardingV1(), {dt: 1, snapshot: {island: 'tallgrass'}}, ON);
  assert.equal(elsewhere.state.guided.status, 'pending');
  assert.equal(elsewhere.objective, null);
  const out = frame(O.createIslesOnboardingV1());
  assert.equal(out.state.guided.status, 'active');
  assert.equal(out.objective, 'Rejoindre Sœur-de-Pierre à l’autel');
  assert.equal(out.lines[0].speaker, 'Sœur-de-Pierre');
  assert.equal(out.lines[0].channel, 'glyphes');
});

test('every guided step completes from injected state and events, then the hunt ends', () => {
  const {out, lines} = playGuided();
  assert.equal(out.state.guided.status, 'done');
  assert.equal(out.objective, null);
  assert.ok(lines.some(l => l.id === 'guide:fin'));
  for (const step of O.ISLES_GUIDED_HUNT_STEPS_V1.slice(1)) assert.ok(lines.some(l => l.id === 'guide:' + step.id), step.id);
  // Keys are resolved from the bindings, never left as placeholders.
  assert.ok(lines.every(l => !l.text.includes('{touche:')), lines.map(l => l.text).join('\n'));
  assert.ok(lines.some(l => l.text.includes('Camouflage : C')));
});

test('a step already satisfied (cloaked early) closes at once; an armed poacher is required', () => {
  let s = frame(O.createIslesOnboardingV1(), {atAltar: true}).state;
  s = frame(s, {cloaked: true}, [{type: 'rotate'}, {type: 'zoom'}, {type: 'moved', amount: 30}]).state;
  assert.equal(O.ISLES_GUIDED_HUNT_STEPS_V1[s.guided.step].id, 'marque-sanglier');
  s = frame(s, {}, [{type: 'mark', tag: 'sanglier'}, {type: 'kill', tag: 'sanglier'}, {type: 'mark', tag: 'braconnier-arme'}]).state;
  s = frame(s, {}, [{type: 'kill', tag: 'civil'}]).state;
  assert.equal(O.ISLES_GUIDED_HUNT_STEPS_V1[s.guided.step].id, 'prise-braconnier');
});

test('a nudge comes once after the step delay', () => {
  let s = frame(O.createIslesOnboardingV1()).state;
  const first = frame(s, {}, [], ON, 61);
  assert.ok(first.lines.some(l => l.id === 'guide:arrivee:relance'));
  s = first.state;
  assert.equal(frame(s, {}, [], ON, 100).lines.filter(l => l.id.endsWith(':relance')).length, 0);
});

test('switching the guide off hides it; progress outside Verdant still counts on return', () => {
  let s = frame(O.createIslesOnboardingV1(), {atAltar: true}).state;
  const off = frame(s, {}, [{type: 'rotate'}], {guidedHunt: false, tips: true});
  assert.equal(off.objective, null);
  assert.equal(off.lines.filter(l => l.id.startsWith('guide:')).length, 0);
  s = O.stepIslesOnboardingV1(off.state, {dt: 1, snapshot: {island: 'tallgrass'}, events: [{type: 'zoom'}]}, ON).state;
  const back = frame(s);
  assert.equal(O.ISLES_GUIDED_HUNT_STEPS_V1[back.state.guided.step].id, 'marche');
});

test('a fault during the guide gets one reaction', () => {
  let s = frame(O.createIslesOnboardingV1()).state;
  const a = frame(s, {}, [{type: 'fault'}]);
  assert.ok(a.lines.some(l => l.id === 'guide:faute'));
  s = a.state;
  assert.ok(!frame(s, {}, [{type: 'fault'}]).lines.some(l => l.id === 'guide:faute'));
});

test('tips show once, respect the gap, stay silent during the guide except safety tips', () => {
  let s = frame(O.createIslesOnboardingV1()).state;
  const guiding = frame(s, {alert: 1, unarmedInSight: true});
  assert.deepEqual(guiding.lines.filter(l => l.id.startsWith('conseil:')).map(l => l.id), ['conseil:non-combattant']);
  s = O.islesOnboardingCommandV1(guiding.state, {type: 'skipGuided'}).state;
  const alert = frame(s, {alert: 1, alertLoseSeconds: 60});
  const tip = alert.lines.find(l => l.id === 'conseil:alerte');
  assert.ok(tip && tip.text.includes('60 s'), JSON.stringify(alert.lines));
  s = alert.state;
  assert.equal(frame(s, {night: true}).lines.length, 0, 'gap');
  s = frame(s, {}, [], ON, 41).state;
  const night = frame(s, {night: true, alert: 1});
  assert.deepEqual(night.lines.map(l => l.id), ['conseil:nuit']);
  const none = frame(night.state, {night: true}, [], ON, 100);
  assert.equal(none.lines.length, 0);
  assert.equal(frame(night.state, {night: true}, [], {guidedHunt: false, tips: false}, 100).lines.length, 0);
});

test('veteran saves skip the guide; commands skip, restart and reset', () => {
  assert.equal(O.createIslesOnboardingV1({veteran: true}).guided.status, 'done');
  let s = frame(O.createIslesOnboardingV1()).state;
  s = O.islesOnboardingCommandV1(s, {type: 'skipStep'}).state;
  assert.equal(s.guided.step, 1);
  const skipped = O.islesOnboardingCommandV1(s, {type: 'skipGuided'});
  assert.equal(skipped.state.guided.status, 'skipped');
  assert.equal(skipped.lines.length, 1);
  s = O.islesOnboardingCommandV1(skipped.state, {type: 'restartGuided'}).state;
  assert.equal(s.guided.status, 'pending');
  s = O.islesOnboardingCommandV1({...s, tipsShown: ['nuit']}, {type: 'resetTips'}).state;
  assert.deepEqual(s.tipsShown, []);
});

test('reverse training is offered once per side, skippable, and runs its steps', () => {
  let s = O.createIslesOnboardingV1();
  assert.ok(O.islesReverseTrainingOfferV1(s, 'humain'));
  s = O.islesOnboardingCommandV1(s, {type: 'skipTraining', side: 'humain'}).state;
  assert.equal(O.islesReverseTrainingOfferV1(s, 'humain'), null);
  assert.ok(O.islesReverseTrainingOfferV1(s, 'yautja'));
  const accepted = O.islesOnboardingCommandV1(s, {type: 'acceptTraining', side: 'yautja'}, keyLabel);
  s = accepted.state;
  assert.equal(accepted.lines[0].speaker, 'Sœur-de-Pierre');
  assert.equal(O.islesReverseTrainingOfferV1(s, 'yautja'), null);
  let out;
  for (const type of ['mark', 'isolated', 'trophy', 'proximityVoiceHeard', 'radioHeard']) {
    out = O.stepIslesReverseTrainingV1(s, 'yautja', {dt: 1, snapshot: {}, events: [{type}], keyLabel});
    s = out.state;
    assert.equal(out.finished, false);
  }
  assert.equal(out.objective, 'Voir un humain se rendre');
  out = O.stepIslesReverseTrainingV1(s, 'yautja', {dt: 1, snapshot: {}, events: [{type: 'surrenderSeen'}]});
  assert.equal(out.finished, true);
  assert.equal(out.state.reverse.yautja.status, 'done');
  // The human side, replayed from the menu, speaks as an interface aid.
  const human = O.islesOnboardingCommandV1(out.state, {type: 'acceptTraining', side: 'humain'});
  assert.equal(human.lines[0].channel, 'interface');
  assert.equal(O.stepIslesReverseTrainingV1(human.state, 'humain', {dt: 1, snapshot: {}, events: [{type: 'partFound'}]}).objective, 'Utiliser la capacité de rôle');
});

test('save round-trips, drops junk, and an interrupted training is offered again', () => {
  const {out} = playGuided();
  let s = O.islesOnboardingCommandV1({...out.state, tipsShown: ['nuit']}, {type: 'acceptTraining', side: 'humain'}).state;
  const saved = O.serializeIslesOnboardingV1(s);
  const back = O.normalizeIslesOnboardingV1(JSON.parse(JSON.stringify(saved)));
  assert.equal(back.guided.status, 'done');
  assert.deepEqual(back.tipsShown, ['nuit']);
  assert.equal(back.reverse.humain.status, 'pending');
  s = O.normalizeIslesOnboardingV1({version: 1, guided: {status: 'weird', step: -4, tally: {x: 'a'}}, tipsShown: ['nuit', 'nope', 3], tipCooldown: 1e9});
  assert.equal(s.guided.status, 'pending');
  assert.equal(s.guided.step, 0);
  assert.deepEqual(s.tipsShown, ['nuit']);
  assert.equal(s.tipCooldown, O.ISLES_TIP_GAP_SECONDS_V1);
  assert.deepEqual(O.normalizeIslesOnboardingV1(null), O.createIslesOnboardingV1());
});
