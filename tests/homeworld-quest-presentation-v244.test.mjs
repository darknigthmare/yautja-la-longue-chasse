import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { withTraversalCanvasRecorderV237 } from './helpers/traversal-render-recorder-v237.mjs';

const loader = homeworldSceneSsrV78();
const runtime = () => ({ world: loader.load('app/game/systems/homeworldOpenWorldV225.ts'),
  quests: loader.load('app/game/systems/homeworldQuestsV244.ts'), catalogue: loader.load('app/game/systems/homeworldQuestCatalogueV244.ts'),
  panel: loader.load('app/game/HomeworldQuestPanelV244.tsx'), markers: loader.load('app/game/homeworldQuestRendererV244.ts') });
function nativeWorld(m, enabled = true) {
  return m.world.createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232,
    roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
    huntsVersion: 242, huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] },
    ...(enabled ? { questVersion: 244, questSetupV244: { owner: 'presentation-v244', progress: {}, completed: [] } } : {}) });
}
const text = canvas => canvas.calls.filter(call => call.kind === 'fillText').map(call => String(call.args[0])).join('\n');

test('V244 journal exposes only discovered stories, prior revelations and the current objective', () => {
  const m = runtime(), world = nativeWorld(m), quest = m.catalogue.regionalQuestByIdV244('ash-marches-q01');
  const render = () => renderToStaticMarkup(React.createElement(m.panel.default, { world, region: quest.regionId, onGuide: () => {} }));
  const empty = render(); assert.match(empty, /La région garde encore ses histoires/); assert.ok(!empty.includes(quest.title));
  world.questsV244.progress[quest.id] = { stage: 1, choices: {} };
  const before = structuredClone(world), discovered = render();
  assert.ok(discovered.includes(quest.title)); assert.ok(discovered.includes(quest.stages[0].revelation));
  assert.ok(discovered.includes(quest.stages[1].objective)); assert.ok(!discovered.includes(quest.stages[1].revelation));
  assert.ok(!discovered.includes(quest.stages.at(-1).revelation));
  assert.ok(!discovered.includes(m.catalogue.regionalQuestByIdV244('ash-marches-q02').title));
  assert.match(discovered, /data-quest-guide-v244="ash-marches-q01"/);
  assert.deepEqual(world, before, 'reading a journal cannot certify progress');
});

test('V244 journal follows the chosen next action and distinguishes a physical return from campaign credit', () => {
  const m = runtime(), world = nativeWorld(m), quest = m.catalogue.regionalQuestByIdV244('ash-marches-q01');
  const index = quest.stages.findIndex(stage => stage.activity === 'choose'), decision = quest.stages[index], choice = decision.choices[1];
  const progress = { stage: index + 1, choices: { [decision.id]: choice.id } };
  world.questsV244.progress[quest.id] = progress;
  const render = () => renderToStaticMarkup(React.createElement(m.panel.default, { world, region: quest.regionId, onGuide: () => {} }));
  const branch = render(); assert.ok(branch.includes(choice.nextObjective)); assert.ok(branch.includes(choice.consequence));
  assert.ok(!branch.includes(decision.choices[0].nextObjective));
  progress.stage = quest.stages.length;
  const returned = render(); assert.match(returned, /À consigner au retour/); assert.match(returned, /Récompense après consignation de la sortie/);
  assert.doesNotMatch(returned, /data-quest-guide-v244=/);
  world.questsV244.setup.completed.push(quest.id);
  const claimed = render(); assert.match(claimed, /Ces engagements sont déjà consignés/);
  assert.doesNotMatch(claimed, /Récompense après consignation de la sortie/);
});

test('V244 field HUD shows hold progress and disabled physical constraints without exposing the revelation', () => {
  const m = runtime(), world = nativeWorld(m), quest = m.catalogue.regionalQuestByIdV244('ash-marches-q01');
  const site = m.quests.questStageSiteV244(quest); Object.assign(world, { x: site.x, y: site.y, speed: 0 });
  let interaction = m.quests.questInteractionForWorldV244(world); assert.equal(interaction.ready, true);
  const render = value => renderToStaticMarkup(React.createElement(m.panel.HomeworldQuestHudV244, { interaction: value, onExamineHeld: () => {}, onChoose: () => {} }));
  const before = structuredClone(world), first = render(interaction);
  assert.match(first, /Une histoire à découvrir/); assert.ok(!first.includes(quest.title));
  assert.ok(!first.includes(quest.stages[0].revelation));
  assert.match(first, /<progress max="90" value="0"/); assert.deepEqual(world, before);
  world.questsV244.study = { key: site.id, ticks: 42, x: site.x, y: site.y, health: world.health };
  assert.match(render(m.quests.questInteractionForWorldV244(world)), /<progress max="90" value="42"/);
  world.mode = 'vehicle'; interaction = m.quests.questInteractionForWorldV244(world);
  assert.match(render(interaction), /Descends pour examiner la piste/); assert.match(render(interaction), /disabled=""/);
});

test('V244 choices appear only at their field act and cannot grant progress through rendering', () => {
  const m = runtime(), world = nativeWorld(m), quest = m.catalogue.regionalQuestByIdV244('ash-marches-q01');
  const index = quest.stages.findIndex(stage => stage.activity === 'choose');
  world.questsV244.progress[quest.id] = { stage: index, choices: {} };
  const site = m.quests.questStageSiteV244(quest, world.questsV244.progress[quest.id]);
  world.instancesV241.activeZoneId = site.zoneId; Object.assign(world, { x: site.x, y: site.y, speed: 0 });
  const interaction = m.quests.questInteractionForWorldV244(world); assert.equal(interaction.stage.activity, 'choose');
  const before = structuredClone(world), html = renderToStaticMarkup(React.createElement(m.panel.HomeworldQuestHudV244,
    { interaction, onExamineHeld: () => {}, onChoose: () => {} }));
  assert.equal((html.match(/data-quest-choice-v244=/g) ?? []).length, 2);
  assert.match(html, /aria-keyshortcuts="1"/); assert.match(html, /aria-keyshortcuts="2"/);
  assert.ok(!html.includes(quest.stages[index].revelation)); assert.deepEqual(world, before);
  const journal = renderToStaticMarkup(React.createElement(m.panel.default, { world, region: quest.regionId, onGuide: () => {} }));
  assert.doesNotMatch(journal, /data-quest-choice-v244=/); assert.match(journal, /La décision se prend sur place/);
});

test('V244 markers share exact simulation points, cull unseen stories and perform no canvas operations in older outings', () => {
  withTraversalCanvasRecorderV237(({ canvas }) => {
    const m = runtime(), world = nativeWorld(m), quest = m.catalogue.regionalQuestByIdV244('ash-marches-q01');
    const site = m.quests.questStageSiteV244(quest); Object.assign(world, { x: site.x, y: site.y });
    const project = p => ({ x: (p.x - site.x) * .5 + 400, y: (p.y - site.y) * .4 + 260 });
    const output = canvas(), before = structuredClone(world);
    assert.ok(m.markers.paintQuestWorldMarkersV244(output.getContext('2d'), world, project, .5, { width: 800, height: 600 }) >= 1);
    assert.ok(text(output).includes(site.label)); assert.ok(!text(output).includes(quest.title));
    assert.ok(output.calls.some(call => call.kind === 'stroke' && call.path.some(path => path.kind === 'ellipse' && path.args[0] === 400 && path.args[1] === 260)));
    assert.deepEqual(world, before);
    const culled = canvas(); m.markers.paintQuestWorldMarkersV244(culled.getContext('2d'), world, () => ({ x: -1e6, y: -1e6 }), .5, { width: 800, height: 600 });
    assert.equal(culled.calls.length, 0);
    const legacy = nativeWorld(m, false), oldCanvas = canvas();
    assert.equal(m.markers.paintQuestWorldMarkersV244(oldCanvas.getContext('2d'), legacy, project, .5, { width: 800, height: 600 }), 0);
    m.markers.paintQuestMapMarkersV244(oldCanvas.getContext('2d'), legacy, project, false);
    assert.equal(oldCanvas.calls.length, 0);
    world.questsV244.progress[quest.id] = { stage: 0, choices: {} };
    const map = canvas(); m.markers.paintQuestMapMarkersV244(map.getContext('2d'), world, project, false);
    assert.ok(map.calls.some(call => call.kind === 'stroke' && call.state.matrix[4] === 400 && call.state.matrix[5] === 260));
  });
});
