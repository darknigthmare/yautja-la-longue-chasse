import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesStoryEventsV2";
export * from "./app/game/isles/islesStoryScenesV2";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const rules = await json('islesStoryScenesV2'), missions = await json('islesMissionsV1'), archipelago = await json('islesArchipelagoV1');
const bible = await readFile('docs/campagne/ISLES_FICHES_MISSIONS_20261122.md', 'utf8');
const production = await readFile('docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md', 'utf8');

const STEP = 0.5;
const sceneOf = id => rules.scenes.find(scene => scene.id === id);
// I-SC-12 takes its beats from the scene of the siege (one source, step B): its texts for a room are the Bible's words.
const siegeScene = await json('islesGrayhavenSiegeV1');
const beatsOf = scene => scene.beatsFrom === 'islesGrayhavenSiegeV1.json' ? siegeScene.beats.map(beat => ({kind: beat.kind, seconds: beat.seconds, ...(beat.speaker ? {speaker: beat.speaker} : {}), text: beat.text})) : scene.beats;
const scriptsOf = scene => scene.variants ? Object.entries(scene.variants).map(([variant, item]) => ({variant, beats: item.beats})) : [{variant: null, beats: beatsOf(scene)}];
const zoneIds = new Set([...archipelago.islands, archipelago.chain, ...archipelago.islets].flatMap(island => (island.zones ?? []).map(zone => zone.id)));
/** Plays events then lets time pass until nothing is shown any more (or `limit` seconds). */
function play(state, events, limit = 200) {
  const shown = [];
  let out = S.stepIslesStoryScenesV2(rules, state, events, 0);
  shown.push(...out.events);
  for (let t = 0; t < limit && out.state.active && S.islesStorySceneViewV2(rules, out.state).beat.kind !== 'await'; t += STEP) {
    out = S.stepIslesStoryScenesV2(rules, out.state, [], STEP);
    shown.push(...out.events);
  }
  return {state: out.state, shown};
}
const fresh = () => S.createIslesStoryScenesStateV2();
const linesOf = shown => shown.filter(event => event.type === 'line').map(event => event.text);

test('patterns: equality, lists, distances and levels', () => {
  const at = {type: 'at', anchor: 'autel', meters: 30, night: true};
  assert.ok(S.islesStoryMatchesV2({type: 'at', anchor: 'autel', withinMeters: 30}, at));
  assert.ok(!S.islesStoryMatchesV2({type: 'at', anchor: 'autel', withinMeters: 29}, at));
  assert.ok(S.islesStoryMatchesV2({type: 'at', anchor: 'autel', beyondMeters: 30, night: true}, at));
  assert.ok(!S.islesStoryMatchesV2({type: 'at', anchor: 'radar', withinMeters: 100}, at));
  assert.ok(!S.islesStoryMatchesV2({type: 'at', withinMeters: 100}, {type: 'at'}), 'sans distance, rien n’est à portée');
  assert.ok(S.islesStoryMatchesV2({type: 'killed', tag: ['rook', 'vale']}, {type: 'killed', tag: 'vale'}));
  assert.ok(!S.islesStoryMatchesV2({type: 'killed', tag: ['rook', 'vale']}, {type: 'killed', tag: 'garde'}));
  assert.ok(S.islesStoryMatchesV2({type: 'alert', atLeast: 1}, {type: 'alert', level: 2}) && !S.islesStoryMatchesV2({type: 'alert', atLeast: 1}, {type: 'alert', level: 0}));
  assert.ok(S.islesStoryMatchesV2({type: 'alert', atMost: 1}, {type: 'alert', level: 1}) && !S.islesStoryMatchesV2({type: 'alert', atMost: 1}, {type: 'alert', level: 2}));
  assert.equal(S.islesStoryCountV2({type: 'interact', tag: 'cage'}, [{type: 'interact', tag: 'cage'}, {type: 'interact', tag: 'porte'}, {type: 'interact', tag: 'cage'}]), 2);
});

test('anchors: a zone centre moved by its offset; a place is reached only from inside it', () => {
  const zoneAt = id => id === '9.1' ? {x: 100, z: 200} : null, placeAt = (place, u, v) => ({x: u, z: v});
  const anchors = {autel: {zone: '9.1', offset: [10, -20]}, salle: {zone: '8.1', place: 'manoir', tile: [3, 4]}, ailleurs: {zone: 'inconnue'}};
  assert.deepEqual(S.islesStoryAnchorPointV2(anchors.autel, {zoneAt}), {x: 110, z: 180});
  const outside = S.islesStoryAtEventsV2(anchors, {hunter: {x: 110, z: 150}, zoneAt, placeAt, night: true, weather: 'pluie'});
  assert.deepEqual(outside, [{type: 'at', anchor: 'autel', meters: 30, night: true, weather: 'pluie'}]);
  const inside = S.islesStoryAtEventsV2(anchors, {hunter: {x: 3, z: 8}, zoneAt, placeAt, inside: 'manoir'});
  assert.deepEqual(inside, [{type: 'at', anchor: 'salle', meters: 4, night: false, weather: null}]);
  assert.deepEqual(S.islesStoryAtEventsV2(anchors, {hunter: {x: 3, z: 8}, zoneAt, placeAt, inside: 'autre'}), []);
});

test('the data holds the thirteen scenes of the Bible, I-SC-01 to I-SC-13, with its lengths', () => {
  assert.deepEqual(rules.scenes.map(scene => scene.id), Array.from({length: 13}, (_, i) => 'I-SC-' + String(i + 1).padStart(2, '0')));
  for (const scene of rules.scenes) {
    const row = production.split('\n').find(line => line.startsWith('| ' + scene.id + ' |'));
    assert.ok(row, scene.id + ' est dans l’inventaire de production');
    const [minutes, seconds] = row.match(/(\d+):(\d\d) \|$/).slice(1).map(Number);
    assert.equal(scene.durationSeconds, minutes * 60 + seconds, scene.id + ' : durée de la Bible');
    for (const {variant, beats} of scriptsOf(scene)) {
      assert.ok(beats.length > 0, scene.id + ' a des temps');
      const timed = beats.reduce((sum, beat) => sum + (beat.kind === 'await' ? 0 : beat.seconds), 0);
      assert.ok(timed > 0 && timed <= scene.durationSeconds, scene.id + (variant ?? '') + ' : ' + timed + ' s au plus ' + scene.durationSeconds);
    }
  }
  assert.equal(Object.keys(sceneOf('I-SC-10').variants).length, 3, 'trois fins');
  assert.equal(Object.keys(sceneOf('I-SC-13').variants).length, 6, 'six saisons');
});

test('every line is a line of the Bible, word for word; the scene the Bible does not write has no line', () => {
  let lines = 0;
  for (const scene of rules.scenes) for (const {beats} of scriptsOf(scene)) for (const beat of beats) {
    if (beat.kind !== 'line') continue;
    lines += 1;
    assert.ok(scene.written, scene.id + ' : une scène non écrite ne parle pas');
    assert.ok(bible.includes(beat.text.replaceAll('"', '"')), scene.id + ' : « ' + beat.text + ' » est dans la fiche');
  }
  assert.ok(lines >= 20);
  assert.deepEqual(rules.scenes.filter(scene => !scene.written).map(scene => scene.id), ['I-SC-04'], 'seule I-SC-04 n’est pas écrite dans la fiche');
  assert.ok(!bible.includes('### I-SC-04'));
});

test('every pattern uses a known event, every anchor a known zone, every mission step exists', () => {
  const patterns = S.islesStoryPatternsOfV2(rules);
  assert.ok(patterns.length >= 20);
  for (const pattern of patterns) {
    assert.ok(S.ISLES_STORY_EVENT_TYPES_V2.includes(pattern.type), pattern.type);
    if (pattern.anchor !== undefined) assert.ok(rules.anchors[pattern.anchor], 'ancre ' + pattern.anchor);
    if (pattern.type === 'mission') {
      const mission = missions.list.find(item => item.id === pattern.mission);
      assert.ok(mission, pattern.mission);
      // One more step than the data when the decisive prey is added to I-MP-02.
      if (pattern.step !== undefined) assert.ok(pattern.step <= mission.steps.length, pattern.mission + ' étape ' + pattern.step);
    }
  }
  for (const [id, anchor] of Object.entries(rules.anchors)) assert.ok(zoneIds.has(anchor.zone), id + ' : zone ' + anchor.zone);
  for (const scene of rules.scenes) for (const id of scene.requires?.missionActive ? [scene.requires.missionActive] : []) assert.ok(missions.list.some(item => item.id === id));
});

test('I-SC-01 is played in the world: the image, the way to the altar, then the three lines and the outcome', () => {
  let {state, shown} = play(fresh(), [{type: 'session', first: true}]);
  assert.deepEqual(shown.map(event => event.type), ['sceneStarted', 'caption', 'objective']);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-01'), 'playing');
  // Far from the altar, nothing moves, however long.
  ({state, shown} = play(state, [{type: 'at', anchor: 'autel', meters: 400}], 50));
  assert.deepEqual(shown, []);
  ({state, shown} = play(state, [{type: 'at', anchor: 'autel', meters: 40}]));
  assert.equal(linesOf(shown).length, 3);
  assert.ok(linesOf(shown)[0].startsWith('Bienvenue sur le terrain commun'));
  const ended = shown.at(-1);
  assert.deepEqual([ended.type, ended.flags, ended.codex], ['sceneEnded', ['islesWelcomed'], ['Le terrain commun']]);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-01'), 'done');
  // Done for good: a second first session shows nothing.
  assert.deepEqual(play(state, [{type: 'session', first: true}]).shown, []);
  assert.deepEqual(play(fresh(), [{type: 'session', first: false}]).shown, [], 'pas à la deuxième partie');
});

test('I-SC-01 does not follow the hunter to another island: a journey elsewhere ends it, a journey to Verdant does not', () => {
  // Waiting for the altar, the hunter goes by the map to Grayhaven: the arrival is played, its lines left unsaid.
  let {state, shown} = play(fresh(), [{type: 'session', first: true}]);
  ({state, shown} = play(state, [{type: 'travel', zone: '1N.3'}]));
  assert.deepEqual(shown.map(event => [event.type, event.released ?? null]), [['sceneEnded', true]]);
  assert.deepEqual(shown[0].flags, ['islesWelcomed']);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-01'), 'done');
  assert.equal(S.islesStorySceneViewV2(rules, state), null, 'plus rien à l’écran');
  // A journey to Verdant, where the scene sends him, keeps it; at the altar the lines play.
  ({state, shown} = play(fresh(), [{type: 'session', first: true}]));
  ({state, shown} = play(state, [{type: 'travel', zone: rules.anchors.autel.zone}]));
  assert.deepEqual(shown, []);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-01'), 'playing');
  // Then leaving Verdant while Sister-of-Stone speaks: the rest is not said across the sea.
  let out = S.stepIslesStoryScenesV2(rules, state, [{type: 'at', anchor: 'autel', meters: 40}], 0);
  out = S.stepIslesStoryScenesV2(rules, out.state, [], 2);
  assert.equal(S.islesStorySceneViewV2(rules, out.state).beat.kind, 'line');
  out = S.stepIslesStoryScenesV2(rules, out.state, [{type: 'travel', zone: '2.6'}], 0.5);
  assert.deepEqual(out.events.map(event => event.type), ['sceneEnded']);
  assert.equal(S.islesStorySceneViewV2(rules, out.state), null);
  // A scene with no `release` is not touched by a journey.
  const fight = play(fresh(), [{type: 'mission', mission: 'I-MP-03', status: 'started'}]);
  assert.equal(S.islesStorySceneStatusV2(fight.state, 'I-SC-04'), 'playing');
  assert.equal(S.islesStorySceneStatusV2(play(fight.state, [{type: 'travel', zone: '1N.3'}]).state, 'I-SC-04'), 'playing');
});

test('timed beats follow the clock exactly, and a skip passes one of them', () => {
  const scene = sceneOf('I-SC-07');
  let out = S.stepIslesStoryScenesV2(rules, fresh(), [{type: 'mission', mission: 'I-MP-06', status: 'step', step: 2}], 5);
  assert.deepEqual(out.events.map(event => event.type), ['sceneStarted', 'caption'], 'le pas du déclenchement ne compte pas');
  out = S.stepIslesStoryScenesV2(rules, out.state, [], scene.beats[0].seconds - 0.1);
  assert.deepEqual(out.events, []);
  out = S.stepIslesStoryScenesV2(rules, out.state, [], 0.1 + scene.beats[1].seconds / 2);
  assert.deepEqual(out.events.map(event => event.speaker), ['Radio ARGOS']);
  assert.equal(S.islesStorySceneViewV2(rules, out.state).progress, 0.5);
  out = S.stepIslesStoryScenesV2(rules, out.state, [{type: 'skip'}], 0);
  assert.deepEqual(out.events.map(event => event.speaker), ['Émissaire de Hale']);
  out = S.stepIslesStoryScenesV2(rules, out.state, [], scene.beats[2].seconds);
  assert.deepEqual(out.events.map(event => event.type), ['sceneEnded']);
  assert.equal(S.islesStorySceneViewV2(rules, out.state), null);
});

test('a located scene needs its mission: the trophy room plays only during I-MP-07', () => {
  const near = {type: 'at', anchor: 'salle-trophees', meters: 5};
  assert.deepEqual(play(fresh(), [near]).shown, []);
  const {state, shown} = play(fresh(), [{type: 'mission', mission: 'I-MP-07', status: 'started'}, near]);
  assert.deepEqual(linesOf(shown), ['Tu vois ? Moi aussi, je garde ce que je prends. Moi aussi, j\'ai des règles.', 'Cette vitrine t\'attend depuis 1962.']);
  assert.ok(state.flags.includes('haleFled'));
  // The mission done, another one does not start it again elsewhere.
  const later = play(fresh(), [{type: 'mission', mission: 'I-MP-07', status: 'done'}, near]);
  assert.deepEqual(later.shown, []);
});

test('the three ends of Hale: each choice plays its own end, said at the altar; then the weapon is returned', () => {
  const ends = {finish: 'Un vieillard sans arme. Tu sais ce que tu es devenu.', cold: 'Le froid l\'a jugé. Pas toi.', argos: 'Les Oomans jugeront l\'un des leurs. C\'est bien ainsi.'};
  for (const [choice, line] of Object.entries(ends)) {
    let {state, shown} = play(fresh(), [{type: 'choice', boss: 'hale', choice}]);
    assert.equal(shown[0].variant, choice);
    assert.deepEqual(linesOf(shown), [], 'rien n’est dit avant l’autel');
    assert.deepEqual(play(state, [{type: 'at', anchor: 'autel', meters: 5}]).shown.filter(event => event.type === 'line').map(event => event.text), [line]);
    ({state} = play(state, [{type: 'at', anchor: 'autel', meters: 5}]));
    assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-10', choice), 'done');
    assert.ok(state.flags.includes('haleArcEnded'));
    // I-SC-11: at the altar, G lays the weapon down.
    ({state, shown} = play(state, [{type: 'at', anchor: 'autel', meters: 5}]));
    assert.equal(shown[0].scene, 'I-SC-11');
    ({state, shown} = play(state, [{type: 'interact', tag: 'autel'}]));
    assert.ok(linesOf(shown)[0].startsWith('Cette arme appartenait à un chasseur tombé'));
    assert.ok(state.flags.includes('weaponReturned'));
  }
  assert.deepEqual(play(fresh(), [{type: 'choice', boss: 'hale', choice: 'inconnu'}]).shown, [], 'un choix inconnu ne joue rien');
  assert.deepEqual(play(fresh(), [{type: 'choice', boss: 'kost', choice: 'finish'}]).shown, []);
});

test('I-SC-11 is abandoned when the hunter walks away, and plays again from its start', () => {
  const ready = {...fresh(), flags: ['haleArcEnded']};
  let {state, shown} = play(ready, [{type: 'at', anchor: 'autel', meters: 10}]);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-11'), 'playing');
  ({state, shown} = play(state, [{type: 'at', anchor: 'autel', meters: 300}]));
  assert.deepEqual(shown.map(event => event.type), ['sceneAbandoned']);
  assert.equal(S.islesStorySceneStatusV2(state, 'I-SC-11'), 'idle');
  ({state, shown} = play(state, [{type: 'at', anchor: 'autel', meters: 10}]));
  assert.deepEqual(shown.map(event => event.type), ['sceneStarted', 'objective']);
});

test('the six season openings: each once, by its own name; one scene at a time, the others wait', () => {
  const seasons = Object.keys(sceneOf('I-SC-13').variants);
  let state = fresh();
  const first = S.stepIslesStoryScenesV2(rules, state, seasons.map(season => ({type: 'season', season})), 0);
  assert.equal(first.state.queue.length, 5);
  assert.equal(S.islesStorySceneStatusV2(first.state, 'I-SC-13', seasons[1]), 'queued');
  const all = play(first.state, [], 400);
  assert.equal(linesOf(all.shown).length + linesOf(first.events).length, 6);
  assert.deepEqual(all.state.done.sort(), seasons.map(season => 'I-SC-13:' + season).sort());
  state = all.state;
  assert.deepEqual(play(state, [{type: 'season', season: 'ouragan'}]).shown, [], 'une saison ne s’ouvre qu’une fois');
  assert.deepEqual(play(state, [{type: 'season', season: 'cendres'}]).shown, [], 'une saison hors de la Bible n’a pas d’ouverture écrite');
});

test('the transition table holds, the save keeps what was played, and the same events give the same scenes', () => {
  assert.deepEqual(S.ISLES_STORY_SCENE_TRANSITIONS_V2, {idle: ['queued'], queued: ['playing'], playing: ['done', 'idle'], done: []});
  const script = [[{type: 'session', first: true}], [{type: 'cordon', status: 'refused'}], [{type: 'at', anchor: 'autel', meters: 10}], [], [], []];
  const run = () => { let state = fresh(); const shown = []; for (const events of script) { const out = play(state, events); state = out.state; shown.push(...out.shown); } return {state, shown}; };
  const a = run(), b = run();
  assert.deepEqual(a, b);
  assert.deepEqual(a.state.done, ['I-SC-01', 'I-SC-02']);
  const saved = JSON.parse(JSON.stringify(S.islesStoryScenesSaveV2(a.state)));
  const back = S.createIslesStoryScenesStateV2(saved);
  assert.deepEqual([back.done, back.flags, back.active, back.queue], [a.state.done, a.state.flags, null, []]);
  for (const junk of [null, 3, 'x', [], {done: 'x', flags: [1, {}, 'ok']}]) assert.ok(S.createIslesStoryScenesStateV2(junk).done.length === 0);
  assert.deepEqual(S.createIslesStoryScenesStateV2({flags: [1, {}, 'ok']}).flags, ['ok']);
  const input = fresh(), frozen = JSON.stringify(input);
  S.stepIslesStoryScenesV2(rules, input, [{type: 'session', first: true}, {type: 'flag', flag: 'x'}], 1);
  assert.equal(JSON.stringify(input), frozen, 'l’état reçu n’est pas modifié');
});
