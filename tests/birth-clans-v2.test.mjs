import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/birthClansV2';
  export * from './app/game/systems/birthOriginsV1';
  export * from './app/game/systems/nurseryOpening';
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
function start(origin, appearance) {
  const state = api.enableBirthPreludeV1(api.enableNurseryOpening(api.enableNurseryContinuityV72(api.createNurseryPrologue())), origin, appearance);
  return state.opening.birthPreludeV1;
}
function solver(origin, appearance, choice, onCommand = () => {}) {
  let entry = start(origin, appearance);
  const profile = api.birthProfileForPreludeV1(origin, `${appearance.bodyMorphId}-balanced`, entry);
  const get = () => api.replayBirthPreludeV1(profile, entry);
  const act = command => {
    const next = api.actBirthPreludeV1(profile, entry, command);
    assert(next, `${profile.clan.id}/${origin}/${choice}: ${command}, ${JSON.stringify(get())}`);
    assert(api.keepsBirthPreludeV1(entry, next)); entry = next; onCommand(entry);
  };
  const move = target => {
    for (let limit = 0; get().x !== target && limit < 80; limit++) {
      const view = get();
      const direction = view.x < target ? 'right' : 'left';
      if (api.birthMovementBlockV2(profile, view, direction)) {
        if (!view.prepared) throw new Error('test route forgot the physical preparation');
        act('wait');
      } else act(direction);
    }
    assert.equal(get().x, target);
  };
  act(choice ? 'choose-b' : 'choose-a');
  move(profile.approaches[choice].stations[0]); act('act');
  move(profile.clan.featureX); act('prepare');
  for (const target of profile.approaches[choice].stations.slice(1)) { move(target); act('act'); }
  assert(get().complete); assert(!get().continued); act('continue');
  return { entry, profile, view: get() };
}

test('six real birthplaces × six origins × both approaches finish with preparation and weather replay', () => {
  for (const appearance of appearances) for (const origin of api.BIRTH_ORIGIN_IDS_V1) for (const choice of [0, 1]) {
    const { entry, profile, view } = solver(origin, appearance, choice);
    assert.equal(view.continued, true); assert.equal(view.prepared, true); assert.equal(view.step, 3);
    assert.deepEqual(api.replayBirthPreludeV1(profile, JSON.parse(JSON.stringify(entry))), view);
    assert(entry.journal.includes('prepare'));
    assert.equal(api.actBirthPreludeV1(profile, entry, 'continue'), null);
  }
  assert.equal(new Set(appearances.map(api.birthClanForAppearanceV2)).size, 6);
  assert.equal(new Set(api.BIRTH_CLANS_V2.map(clan => clan.imageSrc)).size, 6);
  assert.equal(new Set(api.BIRTH_CLANS_V2.map(clan => clan.gestures.join('|'))).size, 6);
});

test('physical preparation, waits, crossing and target gestures cannot be fabricated or performed remotely', () => {
  for (const appearance of appearances) {
    let entry = start('O1', appearance);
    const profile = api.birthProfileForPreludeV1('O1', undefined, entry);
    entry = api.actBirthPreludeV1(profile, entry, 'choose-a');
    assert.equal(api.actBirthPreludeV1(profile, entry, 'prepare'), null);
    while (api.replayBirthPreludeV1(profile, entry).x < 3) entry = api.actBirthPreludeV1(profile, entry, 'right');
    assert(api.birthMovementBlockV2(profile, api.replayBirthPreludeV1(profile, entry), 'right'));
    assert.equal(api.actBirthPreludeV1(profile, entry, 'right'), null);
    assert.equal(api.actBirthPreludeV1(profile, entry, 'act'), null);
    const forged = { ...entry, journal: ['choose-a', 'act', 'act', 'act', 'continue'] };
    assert.equal(api.replayBirthPreludeV1(profile, forged), null);
  }
});

test('birth place identity survives future appearance changes and rejects incompatible identity edits', () => {
  const result = solver('O4', appearances[3], 1);
  const changedBody = api.birthProfileForPreludeV1('O4', 'super-colossal', result.entry);
  assert.equal(changedBody.clan.id, 'crags');
  assert.equal(changedBody.body, 'classic');
  assert.equal(changedBody.identity.build, 'balanced');
  const powerful = start('O1', { bodyMorphId: 'super', bodyBuildIdV180: 'colossal' });
  assert.equal(powerful.identity.build, 'colossal');
  assert.equal(api.birthProfileForPreludeV1('O1', 'classic-lean', powerful).identity.build, 'colossal');
  assert.equal(api.normalizeBirthPreludeV1({ ...powerful, identity: { ...powerful.identity, body: 'young' } }), null);
  assert.equal(api.birthProfileForPreludeV1('O2', undefined, result.entry), null);
  assert.equal(api.keepsBirthPreludeV1(result.entry, start('O4', appearances[0])), false);
  assert.equal(api.normalizeBirthPreludeV1({ ...result.entry, identity: { ...result.entry.identity, clanId: 'marsh' } }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 3, journal: [] }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 2, journal: [] }), null);
  assert.equal(api.normalizeBirthPreludeV1({ version: 1, journal: ['wait'] }), null);
});

test('sex, age-like presets and prosthetic references do not imply an inherited crime or a separate sex-based clan', () => {
  for (const bodyMorphId of ['classic', 'huntress', 'young', 'elder']) assert.equal(api.birthClanForAppearanceV2({ bodyMorphId }), 'canopy');
  assert.equal(api.birthClanForAppearanceV2({ bodyMorphId: 'classic', morphologyProfileIdV185: 'bionic-phg' }), 'canopy');
  assert.equal(api.birthClanForAppearanceV2({ bodyMorphId: 'feral' }), 'arid');
  assert.equal(api.birthClanForAppearanceV2({ bodyMorphId: 'super' }), 'basalt');
  assert(!Object.hasOwn(start('O4', appearances[0]), 'badBlood'));
});

test('waiting and wandering stay bounded without removing a preparation or completed action', () => {
  let entry = start('O6', appearances[1]);
  const profile = api.birthProfileForPreludeV1('O6', undefined, entry);
  entry = api.actBirthPreludeV1(profile, entry, 'choose-a');
  for (let i = 0; i < 2000; i++) {
    const prior = entry;
    entry = api.actBirthPreludeV1(profile, entry, 'wait'); assert(entry); assert(api.keepsBirthPreludeV1(prior, entry));
    if (i % 4 === 3) {
      entry = api.actBirthPreludeV1(profile, entry, 'right'); assert(entry);
      entry = api.actBirthPreludeV1(profile, entry, 'left'); assert(entry);
    }
  }
  assert(entry.journal.length < 10);
  const solved = solver('O6', appearances[1], 0);
  assert.equal(api.keepsBirthPreludeV1(solved.entry, { ...solved.entry, journal: solved.entry.journal.filter(x => x !== 'prepare') }), false);
});

test('real nursery campaign writer locks the new birth identity and preserves V1 legacy progress', () => {
  let save = { ...api.defaultSave('2026-12-09T15:00:00.000Z'), prologue: api.createNurseryCampaign(), originV151: api.createOriginV151('O3') };
  save.appearance = { ...save.appearance, ...appearances[4] };
  let state = api.enableBirthPreludeV1(api.enableNurseryOpening(api.enableNurseryContinuityV72(save.prologue.checkpoint)), 'O3', save.appearance);
  const wrong = { ...state, opening: { ...state.opening, birthPreludeV1: start('O3', appearances[0]) } };
  assert.equal(api.withNurseryCheckpoint(save, wrong), null);
  state = api.stepNurseryPrologue(state, {}, { assetsReady: true, pageVisible: true, paused: false, nextChapterReady: true }).state;
  save = api.withNurseryCheckpoint(save, state); assert(save);
  solver('O3', appearances[4], 0, progress => {
    const nextState = { ...state, opening: { ...state.opening, birthPreludeV1: progress } };
    const next = api.withNurseryCheckpoint(save, nextState); assert(next); save = next; state = nextState;
    assert.deepEqual(api.normalizeSave(JSON.parse(JSON.stringify(save))).prologue.checkpoint.opening.birthPreludeV1, progress);
  });
  assert.equal(api.withNurseryCheckpoint(save, { ...state, opening: { ...state.opening, birthPreludeV1: start('O3', appearances[0]) } }), null);
  const malformed = structuredClone(save.prologue);
  malformed.checkpoint.opening.birthPreludeV1.journal = ['choose-a', 'act', 'act', 'act', 'continue'];
  assert.equal(api.normalizeNurseryCampaign(malformed), null, 'imported V2 must replay its actual route');
  const skipped = structuredClone(save.prologue);
  skipped.checkpoint.phase = 'arrival'; skipped.checkpoint.opening.birthPreludeV1 = start('O3', appearances[4]);
  assert.equal(api.normalizeNurseryCampaign(skipped), null, 'an unfinished V2 cannot import beyond its scene');
  const legacy = { version: 1, journal: [] };
  assert(!api.birthProfileForPreludeV1('O1', 'classic-balanced', legacy).clan);
  assert.equal(api.enableBirthPreludeV1({ ...state, phase: 'duel' }, 'O3', appearances[0]).opening.birthPreludeV1.identity.clanId, 'cavern');
});
