import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const Q = loader.load('app/game/systems/homeworldQuestsV245.ts');
const K = loader.load('app/game/systems/homeworldQuestCatalogueV245.ts');
const P = loader.load('app/game/HomeworldQuestPanelV245.tsx');
const M = loader.load('app/game/homeworldQuestRendererV245.ts');
const quest = () => K.regionalQuestByIdV245('ash-marches-q01');
function world() {
  return W.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232,
    roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
    huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] },
    questVersion: 245, questSetupV245: { owner: 'presentation-v245', progress: {}, completed: [], legacyCompleted: [] } });
}
function past(q, stage) { return { stage, choices: Object.fromEntries(q.stages.slice(0, stage).filter(s => s.activity === 'choose').map(s => [s.id,s.choices[0].id])), encounterKills: [], dialogueLine: 0 }; }
function at(state, q, stage) {
  state.questsV245.progress[q.id] = past(q, stage);
  const site = Q.questStageSiteV245(q, state.questsV245.progress[q.id]);
  Object.assign(state, { x: site.x, y: site.y, speed: 0 }); state.instancesV241.activeZoneId = site.zoneId;
}
const journal = state => renderToStaticMarkup(React.createElement(P.default, { world: state, region: quest().regionId, onGuide: () => {} }));
const hud = (interaction, encounter = null) => renderToStaticMarkup(React.createElement(P.HomeworldQuestHudV245,
  { interaction, encounter, onExamineHeld: () => {}, onAdvance: () => {}, onChoose: () => {} }));

test('V245 journal discloses only discovered objectives and actually spoken replies without changing the state', () => {
  const state = world(), q = quest();
  assert.ok(!journal(state).includes(q.title));
  at(state, q, 1);
  const before = structuredClone(state), discovered = journal(state);
  assert.ok(discovered.includes(q.title)); assert.ok(discovered.includes(q.stages[1].objective));
  assert.ok(discovered.includes(q.stages[0].commentary)); assert.ok(!discovered.includes(q.stages[1].revelation));
  assert.ok(!discovered.includes(q.stages.at(-1).dialogue[0].text));
  assert.deepEqual(state, before);
  at(state, q, q.stages.length - 1); state.questsV245.progress[q.id].dialogueLine = 1;
  const talking = journal(state), lines = q.stages.at(-1).dialogue;
  assert.ok(talking.includes(lines[0].text)); assert.ok(!talking.includes(lines[1].text));
  assert.ok(!talking.includes(q.stages.at(-1).revelation));
});

test('V245 dialogue HUD shows the physical contact and one already spoken line, with no examination progress meter', () => {
  const state = world(), q = quest(); at(state, q, q.stages.length - 1);
  let interaction = Q.questInteractionForWorldV245(state); assert.equal(interaction.ready, true);
  const first = hud(interaction);
  assert.ok(first.includes(q.contact.name)); assert.match(first, /data-quest-speak-v245/); assert.doesNotMatch(first, /<progress/);
  assert.ok(!first.includes(q.stages.at(-1).dialogue[0].text));
  state.questsV245.progress[q.id].dialogueLine = 2;
  interaction = Q.questInteractionForWorldV245(state);
  const second = hud(interaction), before = structuredClone(state);
  assert.ok(second.includes(q.stages.at(-1).dialogue[1].text)); assert.ok(!second.includes(q.stages.at(-1).dialogue[2].text));
  assert.ok(second.includes('Toi')); assert.deepEqual(state, before);
  state.x += 180;
  assert.match(hud(Q.questInteractionForWorldV245(state)), /disabled=""/);
});

test('V245 hunt HUD counts native partial quarry and never offers E to certify combat', () => {
  const state = world(), q = quest(), stage = q.stages.findIndex(s => s.encounter?.count >= 2); at(state, q, stage);
  const ids = Q.questEncounterEnemyIdsV245(q, q.stages[stage]);
  state.questsV245.progress[q.id].encounterKills = [ids[0]];
  const before = structuredClone(state), encounter = Q.questEncounterForWorldV245(state), html = hud(null, encounter);
  assert.match(html, /data-quest-hunt-v245/); assert.ok(html.includes('1 / 2'));
  assert.ok(html.includes(q.stages[stage].objective)); assert.doesNotMatch(html, /<button|<progress|Maintenir/);
  assert.deepEqual(state, before);
});

test('V245 last reply survives completion and the personal reaction waits until it has been readable', () => {
  const state = world(), q = quest(), stage = q.stages.at(-1), line = stage.dialogue.at(-1);
  state.tick = 100;
  state.questsV245.lastSpeech = { questId: q.id, stageId: stage.id, ...line, name: line.speaker === 'hunter' ? 'Toi' : q.contact.name, tick: 100 };
  state.questsV245.lastCommentary = { questId: q.id, stageId: stage.id, text: stage.commentary, tick: 100 };
  const render = () => renderToStaticMarkup(React.createElement(P.HomeworldQuestSpeechV245, { world: state, interaction: null }));
  const first = render(); assert.ok(first.includes(line.text)); assert.ok(!first.includes(stage.commentary));
  const unrelated = { quest: { ...q, id: 'another-story' }, stage: { ...stage, id: 'another-return' }, lastDialogue: stage.dialogue[0] };
  const withOtherConversation = renderToStaticMarkup(React.createElement(P.HomeworldQuestSpeechV245, { world: state, interaction: unrelated }));
  assert.ok(withOtherConversation.includes(line.text), 'A different interrupted conversation cannot hide the reply just spoken');
  const ownConversation = { ...unrelated, quest: q, stage };
  assert.equal(renderToStaticMarkup(React.createElement(P.HomeworldQuestSpeechV245, { world: state, interaction: ownConversation })), '', 'The dialogue box already owns this same spoken line');

  state.tick += Math.max(300, Math.min(780, line.text.length * 3));
  const second = render(); assert.ok(second.includes(stage.commentary)); assert.ok(!second.includes(line.text));
  state.tick += 1000; assert.equal(render(), '');
});

test('V245 hall actors use stable adult source art at the actual dialogue coordinates; rendering certifies no progress', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    globalThis.Image = class { complete = true; naturalWidth = 1024; naturalHeight = 1536; src = ''; };
    const state = world(), q = quest(); at(state, q, q.stages.length - 1);
    const site = Q.questStageSiteV245(q, state.questsV245.progress[q.id]);
    const contact = Q.questContactsForWorldV245(state).find(c => c.questIds.includes(q.id));
    assert.ok(contact); assert.equal(contact.x, site.x); assert.equal(contact.y, site.y);
    const output = canvas(), before = structuredClone(state), queue = [];
    const project = p => ({ x: (p.x - site.x) * .5 + 400, y: (p.y - site.y) * .4 + 260 });
    const stats = M.enqueueQuestContactsV245(output.getContext('2d'), state, project, .5, { width: 800, height: 600 }, queue);
    queue.forEach(item => item.draw()); assert.ok(stats.rendered > 0);
    assert.ok(stats.sources.every(src => /^\/game\/homeworld\/v84\/npcs\//.test(src) && !src.includes('apprentice')));
    assert.ok(output.calls.some(call => call.kind === 'drawImage' && call.args[0].includes('/porter/')));
    assert.deepEqual(state, before);
    const priorSource = [...stats.sources]; M.releaseQuestContactAssetsV245();
    const again = [], second = M.enqueueQuestContactsV245(output.getContext('2d'), state, project, .5, { width: 800, height: 600 }, again);
    again.forEach(item => item.draw()); assert.deepEqual(second.sources, priorSource);
    state.instancesV241.activeZoneId = null; assert.deepEqual(Q.questContactsForWorldV245(state), []);
    M.releaseQuestContactAssetsV245();
  });
});

test('V245 the journal can point to an unused shelter, but only the physical rest gives health', () => {
  const start = world(), q = quest();
  const hall = I.instanceEntrancesV241(start).find(entry => entry.region === q.regionId && entry.kind === 'clan-hall');
  const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
  const entry = W.stepOpenWorldV225({ ...start, x: hall.x, y: hall.y }, { ...idle, interact: true });
  assert.equal(entry.state.instancesV241.returnPoint?.entranceId, hall.id);
  const state = W.stepOpenWorldV225(entry.state, idle).state;
  at(state, q, q.stages.length - 1);
  const zone = I.activeInstanceZoneV241(state), rest = zone.features.find(feature => feature.kind === 'rest');
  assert.equal(zone.kind, 'clan-hall');
  assert.doesNotMatch(journal(state), /data-quest-shelter-v245/);
  state.health = 41;
  const before = structuredClone(state), markup = journal(state);
  assert.ok(markup.includes('data-quest-shelter-v245="' + rest.id + '"'));
  assert.ok(markup.includes('Repérer la halte'));
  assert.deepEqual(state, before);
  const atRest = { ...state, x: rest.x, y: rest.y };
  assert.equal(I.instanceInteractionV241(atRest).feature.id, rest.id);
  const step = W.stepOpenWorldV225(atRest, { throttle: 0, steer: 0, brake: true, boost: false, interact: true });
  assert.ok(step.events.some(event => event.type === 'rest'));
  assert.equal(step.state.health, 66);
  assert.deepEqual(step.state.questsV245.progress, before.questsV245.progress);
  assert.doesNotMatch(journal(step.state), /data-quest-shelter-v245/);
});

test('V245 the pending reward distinguishes shelter from a rescue and offers the regional hall', () => {
  const state = world(), q = quest();
  at(state, q, q.stages.length - 1);
  state.questsV245.progress[q.id] = past(q, q.stages.length);
  const before = structuredClone(state), secured = journal(state);
  assert.match(secured, /data-quest-return-v245="secured"/);
  assert.match(secured, /Rentrer à la capitale/);
  assert.doesNotMatch(secured, /data-quest-return-guide-v245/);
  assert.deepEqual(state, before);
  const cave = I.instanceEntranceV241('cave-' + q.regionId);
  const hall = I.instanceEntrancesV241(state).find(item => item.kind === 'clan-hall' && item.region === q.regionId);
  const outside = { ...state, x: cave.x, y: cave.y, instancesV241: { ...state.instancesV241, activeZoneId: null } };
  const away = journal(outside);
  assert.match(away, /data-quest-return-v245="away"/);
  assert.ok(away.includes('data-quest-return-guide-v245="' + hall.id + '"'));
  assert.doesNotMatch(away, /Rentrer à la capitale/);
  assert.deepEqual(outside.questsV245.setup.completed, []);
});

test('V245 route feedback shows the selected waypoint and avoids a fabricated distance on refusal', () => {
  const state = world(), q = quest();
  at(state, q, 1);
  const render = guidance => renderToStaticMarkup(React.createElement(P.default,
    { world: state, region: q.regionId, onGuide: () => assert.fail('render issued a navigation command'), guidance }));
  const label = 'Halte abritée', message = 'Un détour à pied évite les bêtes au repos.';
  const ready = render({ label, distance: 620.3, message });
  assert.ok(ready.includes(label) && ready.includes(message) && ready.includes('620 u'));
  const refused = render({ label, distance: null, message: 'Passage bloqué.' });
  assert.match(refused, /Passage bloqué/);
  assert.doesNotMatch(refused, / · 0 u/);
});
