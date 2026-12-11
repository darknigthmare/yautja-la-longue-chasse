import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './app/game/systems/childhoodChaptersV3';
export * from './app/game/systems/birthClansV2';
export * from './app/game/systems/birthOriginsV1';
export * from './app/game/systems/nurseryCampaign';
export * from './app/game/systems/nurseryPrologue';
export * from './app/game/systems/nurseryContinuityV72';
export { createOriginV151 } from './app/game/systems/originsV151';
export { defaultSave, normalizeSave } from './app/game/save';
`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const appearances = [
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'classic-jungle-screen' },
  { bodyMorphId: 'feral', morphologyProfileIdV185: 'feral-prey-screen' },
  { bodyMorphId: 'super', morphologyProfileIdV185: 'super-berserker-screen' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'hornhead-life-and-death' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'alpha-neca-founder' },
  { bodyMorphId: 'classic', morphologyProfileIdV185: 'viper-serpent-clan' },
];
function birth(origin, appearance, extended = true) {
  const state = api.enableBirthPreludeV1(api.enableNurseryOpening(api.enableNurseryContinuityV72(api.createNurseryPrologue())), origin, appearance, extended);
  let entry = state.opening.birthPreludeV1;
  const profile = api.birthProfileForPreludeV1(origin, undefined, entry);
  const view = () => api.replayBirthPreludeV1(profile, entry);
  const act = command => { entry = api.actBirthPreludeV1(profile, entry, command); assert(entry, command); };
  const move = target => { for (let i = 0; view().x !== target && i < 80; i++) {
    const direction = view().x < target ? 'right' : 'left';
    act(api.birthMovementBlockV2(profile, view(), direction) ? 'wait' : direction);
  } assert.equal(view().x, target); };
  act('choose-a'); move(profile.approaches[0].stations[0]); act('act');
  move(profile.clan.featureX); act('prepare');
  for (const point of profile.approaches[0].stations.slice(1)) { move(point); act('act'); }
  act('continue');
  return { state: { ...state, opening: { ...state.opening, birthPreludeV1: entry } }, entry, profile };
}
function player(identity, initial = api.createChildhoodChaptersV3(), onCommand = () => {}) {
  let entry = initial;
  const view = () => api.replayChildhoodChaptersV3(identity, entry);
  const act = command => {
    const next = api.actChildhoodChaptersV3(identity, entry, command);
    assert(next, `${identity.clanId}/${identity.originId} ${command}: ${JSON.stringify(view())}`);
    assert(api.keepsChildhoodChaptersV3(entry, next));
    entry = next; assert.deepEqual(api.replayChildhoodChaptersV3(identity, JSON.parse(JSON.stringify(entry))), view()); onCommand(entry, view());
  };
  const waitFor = command => { for (let i = 0; !api.childhoodCommandAllowedV3(identity, view(), command) && i < 12; i++) act('wait'); assert(api.childhoodCommandAllowedV3(identity, view(), command)); };
  const gather = () => {
    for (let i = 0; view().allyJoined && view().allyX !== view().x && i < 20; i++) {
      if (api.childhoodCommandAllowedV3(identity, view(), 'signal')) act('signal'); else act('wait');
    }
    if (view().allyJoined) assert.equal(view().allyX, view().x);
  };
  const move = target => {
    for (let i = 0; view().x !== target && i < 80; i++) {
      gather(); const direction = view().x < target ? 'right' : 'left';
      if (api.childhoodMoveBlockV3(identity, view(), direction)) act('wait'); else act(direction);
    }
    assert.equal(view().x, target); gather();
  };
  const finishChapter = () => {
    act('begin'); const scene = api.childhoodSceneV3(identity, view());
    for (const objective of scene.tasks) {
      move(objective.x);
      if (objective.kind === 'inspect') { waitFor('observe'); act('observe'); }
      if (objective.kind === 'relay') { waitFor('signal'); act('signal'); }
      act('act');
    }
    assert.equal(view().phase, 'return'); move(0); assert(api.childhoodCanReportV3(view()));
    act('report'); assert.equal(view().phase, 'debrief'); act('continue');
  };
  return { view, act, move, finishChapter, get entry() { return entry; } };
}

test('twelve authored scenes play across all six family origins, with real returns and separate reports', () => {
  const scenes = new Set(), reports = [];
  for (const appearance of appearances) for (const originId of api.BIRTH_ORIGIN_IDS_V1) {
    const identity = api.birthClanIdentityV2(originId, appearance);
    const runner = player(identity, undefined, (entry, view) => { if (entry.journal.at(-1) === 'report') reports.push(view.message); });
    scenes.add(api.childhoodSceneV3(identity, runner.view()).id); runner.finishChapter();
    scenes.add(api.childhoodSceneV3(identity, runner.view()).id); runner.finishChapter();
    assert.equal(runner.view().phase, 'complete'); assert.equal(runner.view().x, 0);
    assert.equal(runner.entry.journal.filter(x => x === 'report').length, 2);
    assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'continue'), null);
  }
  assert.equal(scenes.size, 12); assert.equal(reports.length, 72);
  assert(reports.some(x => x.includes('Dhera'))); assert(reports.some(x => x.includes('Evar')));
  assert.equal(new Set(appearances.map(a => api.childhoodBackdropSrcV3(api.birthClanForAppearanceV2(a)))).size, 6);
});

test('evidence requires spatial observation; a hidden trace, remote action or invented return is refused', () => {
  const identity = api.birthClanIdentityV2('O2', appearances[0]);
  const runner = player(identity); runner.act('begin');
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'act'), null);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'report'), null);
  runner.move(2); assert.equal(runner.view().weather, 2);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'observe'), null);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'act'), null);
  runner.act('wait'); runner.act('wait'); runner.act('observe'); runner.act('act');
  assert.equal(runner.view().task, 1);
  assert.equal(api.replayChildhoodChaptersV3(identity, { version: 1, journal: ['begin', 'act', 'act', 'act', 'report', 'continue'] }), null);
});

test('carried objects consume actual souffle, require their attachment and stay present after reload', () => {
  const identity = api.birthClanIdentityV2('O1', appearances[2]), runner = player(identity);
  runner.act('begin'); runner.move(6); runner.act('act');
  assert(runner.view().carrying); assert(!runner.view().secured);
  runner.move(5); runner.act('act'); assert(runner.view().secured); assert.equal(runner.view().stamina, 5);
  for (let i = 0; i < 5; i++) runner.act('left');
  assert.equal(runner.view().x, 0); assert.equal(runner.view().stamina, 0);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'right'), null);
  runner.act('wait'); assert.equal(runner.view().stamina, 3);
  assert(api.replayChildhoodChaptersV3(identity, structuredClone(runner.entry)).carrying);
  runner.act('act'); assert(!runner.view().carrying); assert.equal(runner.view().phase, 'return');
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'continue'), null);
  runner.act('report'); assert.equal(runner.view().phase, 'debrief');
});

test('a partner moves only on a received signal, cannot teleport or be reported from a different appui', () => {
  const identity = api.birthClanIdentityV2('O1', appearances[0]), runner = player(identity);
  runner.finishChapter(); runner.act('begin'); runner.move(2); runner.act('act');
  const allyStart = runner.view().allyX; runner.act('right'); runner.act('right'); runner.act('right');
  assert.equal(runner.view().allyX, allyStart); assert.equal(runner.view().x, 5);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'signal'), null, 'the youngling is beyond reception range');
  runner.act('left'); runner.act('signal'); assert.equal(runner.view().allyX, 3);
  runner.move(7); runner.act('act'); runner.move(0); runner.act('act');
  assert.equal(runner.view().phase, 'return'); assert.equal(runner.view().allyX, 0);
  runner.act('report'); assert.match(runner.view().message, /deux retours/);
});

test('relay acknowledgment requires its own visible response and does not invent an inherited moral status', () => {
  const identity = api.birthClanIdentityV2('O4', appearances[3]), runner = player(identity);
  runner.act('begin'); runner.move(1); runner.act('observe'); runner.act('act'); runner.move(4);
  assert.equal(api.actChildhoodChaptersV3(identity, runner.entry, 'act'), null);
  runner.act('signal'); assert(runner.view().signalReceived); runner.act('act');
  assert(!runner.view().signalReceived); runner.move(7); runner.act('act'); runner.move(0); runner.act('report');
  assert.match(runner.view().message, /dossier de l’ancêtre reste distinct/);
  assert(!Object.hasOwn(runner.entry, 'badBlood')); assert(!Object.hasOwn(runner.entry, 'honor'));
});

test('only pristine new departures gain the extension; legacy V2 and immutable identity keep their old route', () => {
  const legacy = birth('O3', appearances[1], false);
  assert.equal(legacy.entry.chaptersV3, undefined);
  assert.equal(api.enableBirthPreludeV1(legacy.state, 'O3', appearances[1], true).opening.birthPreludeV1.chaptersV3, undefined);
  const fresh = birth('O3', appearances[1]); assert(fresh.entry.chaptersV3);
  assert.equal(api.keepsBirthPreludeV1(fresh.entry, { ...fresh.entry, chaptersV3: undefined }), false);
  assert.equal(api.keepsBirthPreludeV1(legacy.entry, { ...legacy.entry, chaptersV3: api.createChildhoodChaptersV3() }), false);
  assert.equal(api.birthProfileForPreludeV1('O3', 'super-colossal', fresh.entry).identity.clanId, 'arid');
  assert.equal(api.normalizeBirthPreludeV1({ ...fresh.entry, chaptersV3: { version: 3, journal: [] } }), null);
  assert.equal(api.normalizeBirthPreludeV1({ ...fresh.entry, journal: [], chaptersV3: { version: 1, journal: ['begin'] } }), null);
  assert.equal(api.normalizeChildhoodChaptersV3({ version: 1, journal: new Array(3) }), null);
  const getter = {}; Object.defineProperty(getter, 'version', { get() { throw new Error('must not execute'); } });
  assert.equal(api.normalizeChildhoodChaptersV3(getter), null);
});

test('nursery writer and real save import require both completed chapter reports before the common cohort', () => {
  let save = { ...api.defaultSave('2026-12-09T22:00:00.000Z'), prologue: api.createNurseryCampaign(), originV151: api.createOriginV151('O6') };
  save.appearance = { ...save.appearance, ...appearances[5] };
  const first = birth('O6', save.appearance); let state = first.state;
  state = api.stepNurseryPrologue(state, {}, { assetsReady: true, pageVisible: true, paused: false, nextChapterReady: true }).state;
  save = api.withNurseryCheckpoint(save, state); assert(save);
  assert.equal(api.withNurseryCheckpoint(save, { ...state, phase: 'arrival' }), null);
  const runner = player(first.entry.identity, first.entry.chaptersV3, entry => {
    const nextState = { ...state, opening: { ...state.opening, birthPreludeV1: { ...first.entry, chaptersV3: entry } } };
    const next = api.withNurseryCheckpoint(save, nextState); assert(next); save = next; state = nextState;
  });
  runner.finishChapter(); runner.finishChapter();
  const loaded = api.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert(loaded); assert.deepEqual(loaded.prologue.checkpoint.opening.birthPreludeV1.chaptersV3, runner.entry);
  assert.equal(api.replayChildhoodChaptersV3(first.entry.identity, loaded.prologue.checkpoint.opening.birthPreludeV1.chaptersV3).phase, 'complete');
  for (let i = 0; i < 180 && state.phase === 'prompt'; i++) state = api.stepNurseryPrologue(state, i % 25 === 24 ? { confirm: true } : {},
    { assetsReady: true, pageVisible: true, paused: false, nextChapterReady: true }).state;
  assert.equal(state.phase, 'arrival');
  const entered = api.withNurseryCheckpoint(save, state); assert(entered);
  const incomplete = structuredClone(entered.prologue); incomplete.checkpoint.opening.birthPreludeV1.chaptersV3 = api.createChildhoodChaptersV3();
  assert.equal(api.normalizeNurseryCampaign(incomplete), null);
});

test('exploration and waits remain bounded while reported outcomes cannot be removed', () => {
  const identity = api.birthClanIdentityV2('O1', appearances[0]), runner = player(identity); runner.act('begin');
  for (let i = 0; i < 600; i++) { runner.act('right'); runner.act('left'); runner.act('wait'); }
  assert(runner.entry.journal.length < 10);
  assert.equal(runner.view().facing, -1, 'compacting a return must preserve the direction of the last real step');
  const complete = player(identity); complete.finishChapter(); const prior = complete.entry;
  assert.equal(api.keepsChildhoodChaptersV3(prior, { version: 1, journal: [] }), false);
  assert.equal(api.keepsChildhoodChaptersV3(prior, { ...prior, journal: prior.journal.filter(x => x !== 'report') }), false);
});
