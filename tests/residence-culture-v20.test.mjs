import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { createResidenceCultureFixtureV20, residenceCultureContextV20 } from './helpers/residence-culture-v20.mjs';

const source = homeworldSceneSsrV78();
const R = source.load('app/game/systems/residenceV149.ts');
const L = source.load('app/game/systems/residenceLifeV150.ts');
const S = source.load('app/game/systems/residenceScenesV154.ts');
const D = source.load('app/game/systems/houseDialogueV154.ts');
const P = source.load('app/game/systems/pathObjectsV158.ts');
const Save = source.load('app/game/save.ts');
const corpus = JSON.parse(readFileSync(new URL('../app/game/data/dialoguesV6-401-500.json', import.meta.url), 'utf8'));
const unwrap = result => { assert.equal(result.ok, true, result.reason); return result.state; };
const fixture = (house, guests) => createResidenceCultureFixtureV20({ R, L }, house, guests);
const at = (f, tick, life) => residenceCultureContextV20(S, f, tick, life);
const step = (state, f, index, context, id = 'V5-HOME-CM15-S3') =>
  S.sceneGestureV154(state, f.residence, id, index, context);

test('V20: a real departing guide pauses the visit; a second invitation resumes its saved gesture', () => {
  const f = fixture();
  const present = at(f, f.ticks.arrived), absent = at(f, f.ticks.departed);
  assert.deepEqual(present.guestsPresent, ['guide']);
  assert.deepEqual(absent.guestsPresent, []);
  let scenes = unwrap(step(S.emptyResidenceScenesV154(), f, 0, present));
  const before = JSON.stringify(scenes);
  const refused = step(scenes, f, 1, absent);
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /pisteur du clan/);
  assert.equal(JSON.stringify(scenes), before);

  let life = L.settleResidenceLifeV150(f.life, f.residence, f.region(f.ticks.gone)).state;
  assert.equal(life.history.length, 1);
  life = unwrap(L.inviteGuestV150(life, f.residence, 'guide', f.context));
  life = L.settleResidenceLifeV150(life, f.residence, f.region(f.ticks.gone + 1)).state;
  const returned = at(f, f.ticks.gone + 1 + f.ticks.arrived, life);
  assert.deepEqual(returned.guestsPresent, ['guide']);
  scenes = unwrap(step(scenes, f, 1, returned));
  assert.equal(scenes.scenes['V5-HOME-CM15-S3'].gestures, 2);
  assert.equal(life.history.length, 1, 'reading/resuming creates no extra historical visit');
});

test('V20: a pending decision requires the guide, preserves the record, and opens no fictional exercise', () => {
  const f = fixture(), present = at(f, f.ticks.arrived), absent = at(f, f.ticks.departed);
  let scenes = S.emptyResidenceScenesV154();
  for (let index = 0; index < 4; index++) scenes = unwrap(step(scenes, f, index, present));
  const before = JSON.stringify(scenes), objects = P.emptyPathObjectsV158();
  const rejected = P.applySceneActionWithStockV158(scenes, objects, f.residence,
    { kind: 'choose', sceneId: 'V5-HOME-CM15-S3', choice: 1 }, absent);
  assert.equal(rejected.ok, false);
  assert.equal(JSON.stringify(scenes), before);
  assert.deepEqual(objects, P.emptyPathObjectsV158());
  const accepted = S.sceneChooseV154(scenes, f.residence, 'V5-HOME-CM15-S3', 1, present);
  scenes = unwrap(accepted);
  assert.equal(scenes.scenes['V5-HOME-CM15-S3'].choice, 1);
  assert.match(accepted.message, /demande de leçon.*conservée/);
  assert.doesNotMatch(accepted.message, /ouvre un exercice|compétence universelle/);
});

test('V20: the two-guest story cannot continue with only one actual visitor', () => {
  const f = fixture('HOME-CM04', ['guide', 'artisan']);
  const together = at(f, f.ticks.arrived), alone = at(f, f.ticks.firstDeparted);
  assert.equal(together.guestsPresent.length, 2, 'both real routes arrive within the visit interval');
  assert.equal(alone.guestsPresent.length, 1);
  const scenes = unwrap(step(S.emptyResidenceScenesV154(), f, 0, together, 'V5-HOME-CM04-S2'));
  const refused = step(scenes, f, 1, alone, 'V5-HOME-CM04-S2');
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /2 invités présents/);
  assert.equal(scenes.scenes['V5-HOME-CM04-S2'].gestures, 1);
});

test('V20: departure cannot consume materials for a collective decision left pending', () => {
  const f = fixture('HOME-CM04'), id = 'V5-HOME-CM04-S3';
  const present = at(f, f.ticks.arrived), absent = at(f, f.ticks.departed);
  let scenes = S.emptyResidenceScenesV154();
  for (let index = 0; index < S.sceneGesturesV154(S.sceneV154(id)).length; index++) {
    scenes = unwrap(step(scenes, f, index, present, id));
  }
  const objects = { ...P.emptyPathObjectsV158(), materials: { matériau: 2 } };
  const command = { kind: 'choose', sceneId: id, choice: 1 };
  const rejected = P.applySceneActionWithStockV158(scenes, objects, f.residence, command, absent);
  assert.equal(rejected.ok, false);
  assert.equal(objects.materials.matériau, 2);
  assert.deepEqual(objects.receipts, []);
  assert.equal(scenes.scenes[id].choice, null);
  const accepted = P.applySceneActionWithStockV158(scenes, objects, f.residence, command, present);
  assert.equal(accepted.ok, true, accepted.reason);
  assert.equal(accepted.objects.materials.matériau, 1);
  assert.deepEqual(accepted.objects.receipts, [id + ':materials']);
});

test('V20: an expired invitation is no longer pending; past field triggers still allow solitary work', () => {
  const f = fixture('HOME-CM08');
  assert.equal(at(f, f.ticks.arrived).invitationPending, true);
  assert.equal(at(f, f.ticks.departed).invitationPending, false);
  assert.equal(at(f, f.ticks.gone).invitationPending, false);
  const context = { ...f.context, runId: 'culture-prerequisite-3' };
  let scenes = unwrap(step(S.emptyResidenceScenesV154(), f, 0, context, 'V5-HOME-CM08-S1'));
  assert.equal(S.sceneTriggerV154(S.sceneV154('V5-HOME-CM08-S1'), f.residence, f.context).reached, false);
  scenes = unwrap(step(scenes, f, 1, f.context, 'V5-HOME-CM08-S1'));
  assert.equal(scenes.scenes['V5-HOME-CM08-S1'].gestures, 2);
});

test('V20: completed legacy memories survive export/import and remain reviewable without any visitor', () => {
  const f = fixture(), present = at(f, f.ticks.arrived);
  let scenes = S.emptyResidenceScenesV154();
  for (let index = 0; index < 4; index++) scenes = unwrap(step(scenes, f, index, present));
  scenes = unwrap(S.sceneChooseV154(scenes, f.residence, 'V5-HOME-CM15-S3', 0, present));
  const original = JSON.stringify(scenes);
  const save = { ...Save.defaultSave('2026-12-06T10:20:00.000Z'), residenceV149: f.residence, residenceScenesV154: scenes };
  const parsed = Save.parseSaveImport(Save.exportSave(save));
  assert.ok(parsed.save, parsed.failure);
  assert.equal(JSON.stringify(parsed.save.residenceScenesV154), original);
  const html = source.render('app/game/HouseScenesPanelV154.tsx', {
    house: f.house, residence: f.residence, scenes, life: f.life,
    region: { runId: f.context.runId, tick: f.ticks.departed }, rankId: 'elite', disabled: false,
    regionAllowed: () => true, onAction: () => ({ ok: false, message: '' }),
  });
  assert.match(html, /<button data-house-scene-review="V5-HOME-CM15-S3">Relire le souvenir de la scène/);
  assert.doesNotMatch(html, /data-house-scene-live-line|ouvre un exercice/);
});

test('V20: only the specifically bound guide and keeper speak under their real names', () => {
  for (const [sceneId, houseId, guestId] of [
    ['V5-HOME-CM15-S3', 'HOME-CM15', 'guide'], ['V5-HOME-CM17-S3', 'HOME-CM17', 'keeper'],
  ]) {
    const house = R.houseV149(houseId), person = L.guestResidentV150(house.regionId, guestId);
    const dialogue = D.houseDialogueFromChunkV154(corpus, sceneId), moment = { kind: 'opening' };
    const correct = D.houseDialogueCompanyV154(dialogue, moment, [{ id: guestId, name: person.name }]);
    assert.equal(correct.live.length, 1);
    assert.equal(correct.live[0].speaker, person.name);
    const healer = { id: 'healer', name: L.guestResidentV150(house.regionId, 'healer').name };
    const wrong = D.houseDialogueCompanyV154(dialogue, moment, [healer]);
    assert.deepEqual(wrong.live, []);
    assert.equal(wrong.story.length, 1);
    const html = source.render('app/game/HouseSceneConversationV154.tsx', { guests: [healer], dialogue, moment });
    assert.doesNotMatch(html, /data-house-scene-live-line/);
    assert.match(html, /<details data-house-scene-story/);
  }
});

test('V20: an unbound authored role stays in a separate story and a memory invents no live witness', () => {
  const dialogue = D.houseDialogueFromChunkV154(corpus, 'V5-HOME-CM07-S1');
  const html = source.render('app/game/HouseSceneConversationV154.tsx', {
    guests: [{ id: 'healer', name: 'Tho’kar' }], dialogue, moment: { kind: 'opening' },
  });
  assert.match(html, /Présent dans la maison : Tho’kar/);
  assert.match(html, /Lire le récit associé/);
  assert.match(html, /Charpentière des Pilotis Calmes/);
  assert.doesNotMatch(html, /data-house-scene-live-line|Répliques du corpus/);
  const memory = source.render('app/game/HouseSceneConversationV154.tsx', {
    guests: [], dialogue: D.houseDialogueFromChunkV154(corpus, 'V5-HOME-CM15-S3'),
    moment: { kind: 'response', choice: 1 }, memory: true,
  });
  assert.match(memory, /Souvenir de la scène/);
  assert.doesNotMatch(memory, /data-house-scene-live-line|data-house-scene-guests/);
});
