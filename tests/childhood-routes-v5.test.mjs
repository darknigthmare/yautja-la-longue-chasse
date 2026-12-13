import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { childhoodRouteDriverV5 } from './helpers/childhood-routes-v5.mjs';

const bundle = await build({ stdin: { contents: `
export * from './app/game/systems/childhoodChaptersV3';
export * from './app/game/systems/childhoodRoutesV5';
export * from './app/game/systems/childhoodFieldV5';
export * from './app/game/systems/childhoodGestureV4';
export * from './app/game/systems/birthClansV2';
export * from './app/game/systems/birthOriginsV1';
export * from './app/game/systems/nurseryPrologue';
export * from './app/game/systems/nurseryContinuityV72';
export * from './app/game/systems/nurseryCampaign';
export { defaultSave, normalizeSave, parseSaveImport } from './app/game/save';
export { createOriginV151 } from './app/game/systems/originsV151';
`, loader: 'ts', resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const appearances = [
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'classic-jungle-screen' },
  { bodyMorphId: 'feral', morphologyProfileIdV185: 'feral-prey-screen' },
  { bodyMorphId: 'super', morphologyProfileIdV185: 'super-berserker-screen' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'hornhead-life-and-death' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'alpha-neca-founder' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'viper-serpent-clan' },
];
function runner(identity, start = api.createChildhoodChaptersV5(), accepted = () => {}) {
  let entry = start;
  const read = () => api.replayChildhoodChaptersV3(identity, entry);
  const act = command => {
    const before = read(), next = api.actChildhoodChaptersV3(identity, entry, command);
    assert(next, `${identity.clanId}: ${command} at ${JSON.stringify(before)}`);
    assert(api.keepsChildhoodChaptersV3(entry, next));
    entry = next; assert.deepEqual(api.replayChildhoodChaptersV3(identity, JSON.parse(JSON.stringify(entry))), read());
    accepted(entry, read(), command, before);
  };
  return { read, act, ...childhoodRouteDriverV5(api, identity, read, act), get entry() { return entry; } };
}
function birth(origin, appearance, edition = 'routes-v5') {
  let state = api.enableBirthPreludeV1(api.enableNurseryOpening(api.enableNurseryContinuityV72(api.createNurseryPrologue())), origin, appearance, edition);
  let entry = state.opening.birthPreludeV1;
  const profile = api.birthProfileForPreludeV1(origin, undefined, entry);
  const read = () => api.replayBirthPreludeV1(profile, entry);
  const act = command => { entry = api.actBirthPreludeV1(profile, entry, command); assert(entry); };
  const move = target => { for (let limit = 0; read().x !== target && limit < 80; limit++) {
    const command = read().x < target ? 'right' : 'left'; act(api.birthMovementBlockV2(profile, read(), command) ? 'wait' : command);
  } assert.equal(read().x, target); };
  act('choose-a'); move(profile.approaches[0].stations[0]); act('act'); move(profile.clan.featureX); act('prepare');
  for (const x of profile.approaches[0].stations.slice(1)) { move(x); act('act'); } act('continue');
  state = { ...state, opening: { ...state.opening, birthPreludeV1: entry } };
  return { state, entry };
}

test('all twelve V5 routes play across six origins, with both physical ways and two separate returns', async () => {
  const scenes = new Set(), reports = [];
  for (const appearance of appearances) for (const origin of api.BIRTH_ORIGIN_IDS_V1) {
    const identity = api.birthClanIdentityV2(origin, appearance);
    const play = runner(identity, undefined, (_entry, view, command, before) => {
      if (command === 'report') { assert.equal(before.fieldV5.lane, 0); reports.push(view.message); }
      if (command === 'signal' && before.allyJoined) assert(Math.abs(view.allyX - before.allyX) + Math.abs(view.fieldV5.allyLane - before.fieldV5.allyLane) === 1);
    });
    for (let chapter = 0; chapter < 2; chapter++) { scenes.add(api.childhoodSceneV3(identity, play.read()).id); await play.finishChapter(); }
    assert.equal(play.read().phase, 'complete'); assert.equal(play.entry.version, 2);
    assert.equal(play.entry.journal.filter(command => command === 'report').length, 2);
    assert(play.entry.journal.includes('change-route')); assert(play.entry.journal.includes('prepare-route'));
  }
  assert.equal(scenes.size, 12); assert.equal(reports.length, 72);
  assert(reports.every(message => message.includes('Trajet parcouru')));
});

test('choosing the low way outward and the alternate way back remains completable for every foyer', async () => {
  for (const appearance of appearances) {
    const identity = api.birthClanIdentityV2('O1', appearance), play = runner(identity);
    await play.finishChapter('main', 'alternate'); await play.finishChapter('main', 'alternate');
    assert.equal(play.read().phase, 'complete');
  }
});

test('only explicit fresh V5 departures select edition two; saved historical editions cannot be upgraded or downgraded', () => {
  const old = birth('O3', appearances[0], true), fresh = birth('O3', appearances[0]);
  assert.equal(old.entry.chaptersV3.version, 1); assert.equal(fresh.entry.chaptersV3.version, 2);
  assert.equal(api.enableBirthPreludeV1(old.state, 'O3', appearances[0], 'routes-v5'), old.state);
  assert.equal(api.replayChildhoodChaptersV3(old.entry.identity, old.entry.chaptersV3).fieldV5, undefined);
  assert.equal(api.keepsChildhoodChaptersV3(old.entry.chaptersV3, fresh.entry.chaptersV3), false);
  assert.equal(api.keepsChildhoodChaptersV3(fresh.entry.chaptersV3, old.entry.chaptersV3), false);
  assert.equal(api.normalizeChildhoodChaptersV3({ version: 3, journal: [] }), null);
  assert.equal(api.normalizeChildhoodChaptersV3({ version: 1, journal: ['begin', 'prepare-route'] }), null);
  assert.equal(api.replayChildhoodChaptersV3(fresh.entry.identity, { version: 2, journal: ['begin', 'change-route'] }), null);
  assert.equal(api.normalizeChildhoodChaptersV3({ version: 2, journal: new Array(2) }), null);
});

test('equivalent exploration across a junction stays bounded without erasing a prepared support or a received signal', async () => {
  const identity = api.birthClanIdentityV2('O1', appearances[0]), play = runner(identity);
  play.act('begin'); await play.move(2, 0, 'main'); play.act('prepare-route');
  for (let i = 0; i < 600; i++) { play.act('change-route'); play.act('change-route'); play.act('wait'); }
  assert(play.entry.journal.length < 24); assert.equal(play.read().fieldV5.prepared, 1);
  assert.equal(play.read().fieldV5.lane, 0); assert(play.entry.journal.includes('prepare-route'));
});

test('preparation and route changes require the real junction; a high trace cannot be taken from underneath', async () => {
  const identity = api.birthClanIdentityV2('O1', appearances[0]), play = runner(identity);
  play.act('begin'); assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'prepare-route'), null);
  await play.move(2, 0, 'main');
  assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'change-route'), null);
  play.act('prepare-route'); assert.equal(play.read().fieldV5.prepared, 1);
  assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'prepare-route'), null);
  while (!api.childhoodCommandAllowedV3(identity, play.read(), 'observe')) play.act('wait');
  play.act('observe'); play.act('act'); await play.move(5, 0, 'main');
  assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'observe'), null);
  assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'act'), null);
  assert.equal(api.actChildhoodChaptersV3(identity, play.entry, 'change-route'), null);
  await play.move(5, 1); while (!api.childhoodCommandAllowedV3(identity, play.read(), 'observe')) play.act('wait');
  play.act('observe'); play.act('act'); assert.equal(play.read().task, 2);
});

test('foyer preparations change real movement, breath and nearby perception; an old tide probe expires', async () => {
  const arid = api.birthClanIdentityV2('O1', appearances[1]), basalt = api.birthClanIdentityV2('O1', appearances[2]);
  for (const [identity, x, to] of [[arid, 3, 4], [basalt, 3, 4]]) {
    const source = api.replayChildhoodChaptersV3(identity, api.createChildhoodChaptersV5()), scene = api.childhoodSceneV3(identity, source);
    const view = { ...source, phase: 'field', x, carrying: true, secured: true, fieldV5: { ...source.fieldV5, lane: 0 } };
    assert.equal(api.childhoodFieldMoveCostV5(scene, view, to), 2);
    assert.equal(api.childhoodFieldMoveCostV5(scene, { ...view, fieldV5: { ...view.fieldV5, lane: 1 } }, to), 1);
    if (identity.clanId === 'arid') assert.equal(api.childhoodFieldRestGainV5(scene, { ...view, fieldV5: { ...view.fieldV5, lane: 1 } }), 3);
  }
  const cave = api.birthClanIdentityV2('O1', appearances[4]), c = runner(cave); c.act('begin'); await c.move(2, 0, 'main');
  while (c.read().weather <= 1) c.act('wait');
  assert.equal(api.childhoodCommandAllowedV3(cave, c.read(), 'observe'), false);
  c.act('prepare-route'); assert(api.childhoodCommandAllowedV3(cave, c.read(), 'observe'));
  const far = { ...c.read(), x: 7, task: 2 }; assert.equal(api.childhoodFieldCanObserveV5(api.childhoodSceneV3(cave, far), far), false);
  const marsh = api.birthClanIdentityV2('O1', appearances[5]), m = runner(marsh); m.act('begin'); await m.move(2, 0, 'main');
  m.act('prepare-route'); assert.equal(m.read().fieldV5.surveyedWeather, m.read().weather);
  for (let i = 0; i < 4; i++) m.act('wait'); assert.equal(m.read().fieldV5.surveyedWeather, null);
  m.act('right'); assert.match(api.childhoodMoveBlockV3(marsh, m.read(), 'right'), /Sonde/);
  m.act('left'); m.act('prepare-route'); m.act('right'); m.act('right'); assert.equal(m.read().x, 4);
});

test('the partner receives a junction signal before taking that connector; saved routes and observations stay authoritative', async () => {
  const identity = api.birthClanIdentityV2('O1', appearances[0]), play = runner(identity);
  await play.finishChapter(); play.act('begin'); await play.move(2, 0, 'main'); play.act('act');
  play.act('prepare-route'); const before = play.read(); play.act('change-route');
  assert.equal(play.read().fieldV5.lane, 1); assert.equal(play.read().fieldV5.allyLane, 0); assert.equal(play.read().allyX, before.allyX);
  const waiting = play.read(); play.act('signal'); assert.equal(play.read().fieldV5.allyLane, 1); assert.equal(play.read().allyX, waiting.allyX);
  const gesture = api.childhoodGestureForCommandV4(api.childhoodSceneV3(identity, waiting), waiting, play.read(), 'signal');
  assert(gesture.partnerReceived); assert.equal(api.childhoodPartnerMayMoveV4(gesture, false), false);
  const restored = api.replayChildhoodChaptersV3(identity, structuredClone(play.entry)); assert.deepEqual(restored, play.read());
  const erased = { ...play.entry, journal: play.entry.journal.filter(command => command !== 'prepare-route') };
  assert.equal(api.keepsChildhoodChaptersV3(play.entry, erased), false);
});

test('the high roots remain a complete alternative with an unprobed flooded bank and a real carried return', () => {
  const identity = api.birthClanIdentityV2('O1', appearances[5]), play = runner(identity);
  play.act('begin'); play.act('right'); play.act('right'); play.act('wait');
  assert.equal(play.read().weather, 2); assert.equal(play.read().fieldV5.prepared, 0);
  play.act('change-route'); for (let x = 0; x < 4; x++) play.act('right'); play.act('change-route');
  play.act('right'); play.act('act'); play.act('left'); play.act('act');
  assert(play.read().carrying && play.read().secured); play.act('change-route');
  for (let x = 0; x < 4; x++) play.act('left');
  play.act('wait'); play.act('change-route');
  for (let x = 0; x < 2; x++) { while (!api.childhoodCommandAllowedV3(identity, play.read(), 'left')) play.act('wait'); play.act('left'); }
  play.act('act'); play.act('report'); assert.equal(play.read().phase, 'debrief');
  assert.equal(play.read().fieldV5.prepared, 0); assert.equal(play.read().fieldV5.usedRoutes, 2);
  assert.match(play.read().message, /sans prétendre avoir vérifié/); assert(!play.entry.journal.includes('prepare-route'));
});

test('the real nursery campaign and save parser retain V5 cargo, route and reception, without allowing an earlier journal to erase them', async () => {
  let save = { ...api.defaultSave('2026-12-10T12:00:00.000Z'), prologue: api.createNurseryCampaign(), originV151: api.createOriginV151('O6') };
  save.appearance = { ...save.appearance, ...appearances[5] };
  const first = birth('O6', save.appearance); let state = api.stepNurseryPrologue(first.state, {}, { assetsReady: true, pageVisible: true, paused: false, nextChapterReady: true }).state;
  save = api.withNurseryCheckpoint(save, state); assert(save);
  let sawCargo = false, sawConnector = false, sawReception = false;
  const play = runner(first.entry.identity, first.entry.chaptersV3, (entry, view, command) => {
    const candidate = { ...state, opening: { ...state.opening, birthPreludeV1: { ...first.entry, chaptersV3: entry } } };
    const next = api.withNurseryCheckpoint(save, candidate); assert(next); save = next; state = candidate;
    if (view.carrying || command === 'change-route' || command === 'signal') {
      const parsed = api.parseSaveImport(JSON.stringify(save)); assert(parsed.save);
      assert.deepEqual(parsed.save.prologue.checkpoint.opening.birthPreludeV1.chaptersV3, entry);
      sawCargo ||= view.carrying; sawConnector ||= command === 'change-route'; sawReception ||= command === 'signal';
    }
  });
  await play.finishChapter(); await play.finishChapter();
  assert(sawCargo && sawConnector && sawReception);
  assert.equal(api.withNurseryCheckpoint(save, { ...state, opening: { ...state.opening, birthPreludeV1: first.entry } }), null);
  assert.equal(api.normalizeSave(JSON.parse(JSON.stringify(save))).prologue.checkpoint.opening.birthPreludeV1.chaptersV3.version, 2);
});
