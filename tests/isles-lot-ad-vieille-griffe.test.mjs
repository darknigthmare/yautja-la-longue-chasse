// Lot AD · Vieille-Griffe (Hollowpine) était le seul légendaire d'île sans crochet de mission (lot W, « Choix à valider » 5).
// Le crochet vit dans islesStoryV2.json (`legendaryHooks`), comme la proie décisive : une étape `legendary` ajoutée au
// chargement à la fin de « L'ours de la scierie » (I-IL-HP-01), sans toucher à islesMissionsIlesV1.json.
// Doc : docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md, § 5.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMissionsV1";
export {islesStoryLegendaryHooksV2, islesStoryMissionRulesV2} from "./app/game/isles/islesStoryHuntV2";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const STORY = json('islesStoryV2'), HOOKS = STORY.legendaryHooks, LIVING = json('islesLivingWorldV1'), MIND = json('islesLegendaryMindV1'), ROUTINES = json('islesLegendaryRoutinesV1');
const ARCHIPELAGO = json('islesArchipelagoV1'), BASE = M.islesMissionsMergeV1(json('islesMissionsV1'), json('islesMissionsIlesV1'));
const RULES = M.islesStoryLegendaryHooksV2(BASE, HOOKS), LEGEND = 'vieille-griffe', DT = 0.1;
const zoneAt = id => ({x: Number(id.split('.')[0].replace(/\D/g, '')) * 5000 + Number(id.split('.')[1]) * 700, z: 0});
const hooked = rules => rules.list.filter(mission => mission.steps.some(step => step.kind === 'legendary' && step.legendary === LEGEND));

test('le crochet : une étape `legendary` de plus à la fin d’une mission de Hollowpine, dans une zone de l’île, pour un adulte', () => {
  const hook = HOOKS.list.find(item => item.step.legendary === LEGEND), legend = LIVING.legendaries.find(item => item.id === LEGEND);
  assert.ok(hook && legend);
  assert.equal(hooked(BASE).length, 0, 'le fichier des missions des îles ne l’accroche pas lui-même');
  const [mission] = hooked(RULES), before = BASE.list.find(item => item.id === hook.mission);
  assert.equal(hooked(RULES).length, 1);
  assert.deepEqual([mission.id, mission.island, legend.island, MIND.islands[mission.island].legendary], [hook.mission, 'hollowpine', 'hollowpine', LEGEND]);
  assert.deepEqual(mission.steps, [...before.steps, hook.step], 'les pas d’avant sont intacts, le légendaire vient en dernier');
  assert.deepEqual(mission.reward, before.reward, 'la mission allongée garde sa récompense (règle du lot W)');
  const island = ARCHIPELAGO.islands.find(item => item.id === mission.island), zones = JSON.stringify(island);
  assert.ok(zones.includes('"' + hook.step.zone + '"'), 'zone ' + hook.step.zone + ' de Hollowpine');
  assert.ok([legend.zone, ROUTINES.legendaries?.[LEGEND]?.routine.den ?? ROUTINES[LEGEND]?.routine.den].includes(hook.step.zone), 'là où elle vit ou gîte');
  assert.ok(!/jeune|petit|ourson/i.test(hook.step.text) && hook.step.text.includes('Vieille-Griffe'));
  assert.notEqual(LEGEND, STORY.decisivePrey.legendary);
});

test('chaque légendaire d’île a maintenant son crochet ; les autres missions ne changent pas ; le crochet ne se pose qu’une fois', () => {
  for (const [island, mind] of Object.entries(MIND.islands)) {
    // Les bêtes seulement : Le Boucher de Calder est un Ooman, accroché par l'annexe I-AN-17 (lot AD, § 6).
    if (!mind.legendary || mind.legendary === STORY.decisivePrey.legendary || !LIVING.legendaries.some(item => item.id === mind.legendary)) continue;
    const missions = RULES.list.filter(mission => mission.island === island);
    if (!missions.length) continue; // une île sans mission d'île (Shallows) n'a rien où l'accrocher
    assert.ok(missions.some(mission => mission.steps.some(step => step.kind === 'legendary' && step.legendary === mind.legendary)), island + ' : ' + mind.legendary);
  }
  for (const mission of BASE.list) if (!HOOKS.list.some(hook => hook.mission === mission.id)) assert.equal(RULES.list.find(item => item.id === mission.id), mission);
  assert.deepEqual(M.islesStoryLegendaryHooksV2(RULES, HOOKS), RULES, 'déjà accrochée : rien de plus');
  assert.equal(M.islesStoryLegendaryHooksV2(BASE, undefined), BASE, 'une donnée sans crochets ne change rien');
  assert.deepEqual(M.islesStoryLegendaryHooksV2(BASE, {list: [{mission: 'I-INCONNUE', step: HOOKS.list[0].step}]}).list, BASE.list, 'mission inconnue : ignorée');
  // Le crochet se compose avec la proie décisive, dans l'ordre que le jeu emploie.
  const both = M.islesStoryMissionRulesV2(RULES, STORY);
  assert.ok(hooked(both).length === 1 && both.list.find(item => item.id === STORY.decisivePrey.mission).steps.some(step => step.kind === 'boss'));
});

test('« L’ours de la scierie » jouée : l’ours pris, la mission continue ; Vieille-Griffe prise à la lame la finit, objectifs tenus', () => {
  const source = hooked(RULES)[0], mission = {...source, opens: {}}; delete mission.discover;
  const rules = {...RULES, list: [mission]}, log = [];
  let state = M.createIslesMissionStateV1(), honor = 0;
  const step = (hunter, extra = {}) => { const out = M.stepIslesMissionV1(rules, state, 0, {}, {hunter: {y: 0, ...hunter}, islandId: mission.island, night: false, interact: false, interactHeld: false, dt: DT, zoneAt,
    killed: [], civilianHurt: false, alert: 0, reported: false, ...extra}); state = out.state; honor += out.honor; log.push(...out.events); };
  for (const [index, now] of mission.steps.entries()) {
    const at = M.islesMissionPointV1(now, {...state, id: mission.id, step: index}, zoneAt) ?? zoneAt(now.zone);
    if (now.kind === 'reach') step(at);
    else if (now.kind === 'clue') step(at, {interact: true});
    else if (now.kind === 'prey') {
      assert.equal(M.islesMissionLegendaryV1(rules, state), null);
      step(at, {preyKilled: [{species: now.species, weapon: 'blade'}]});
      assert.equal(state.id, mission.id, 'l’ours ordinaire ne finit plus la mission');
      assert.equal(M.islesMissionLegendaryV1(rules, state), LEGEND, 'le jeu appelle Vieille-Griffe à ses heures');
      assert.ok(M.islesMissionWantsBeastV1(rules, state, {species: 'ours-brun', legendary: LEGEND, island: mission.island}), 'sa prise est celle de la mission (I-AN-01)');
      step(at, {preyKilled: [{species: now.species, weapon: 'plasma'}]});
      assert.equal(state.id, mission.id, 'un autre ours ne compte pas pour elle');
    } else if (now.kind === 'legendary') step(at, {legendaryKilled: [{id: now.legendary, weapon: 'blade'}]});
  }
  const done = log.find(event => event.type === 'done');
  assert.deepEqual([done.mission, done.kept], [mission.id, mission.objectives.length]);
  assert.equal(honor, Math.round(mission.reward.honor * (1 + RULES.objectiveBonus * mission.objectives.length)));
  assert.ok(log.some(event => event.type === 'read' && event.text === HOOKS.list.find(item => item.step.legendary === LEGEND).step.read));
});

test('Vieille-Griffe déjà prise : l’étape se valide d’elle-même (pas de mission bloquée) ; au plasma, l’objectif de la lame est perdu', () => {
  const source = hooked(RULES)[0], mission = {...source, opens: {}}; delete mission.discover;
  const rules = {...RULES, list: [mission]}, index = mission.steps.findIndex(step => step.kind === 'legendary');
  const at = {state: {...M.createIslesMissionStateV1(), id: mission.id, step: index}};
  const ctx = extra => ({hunter: {x: 0, y: 0, z: 0}, islandId: mission.island, night: false, interact: false, interactHeld: false, dt: DT, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false, ...extra});
  const taken = M.stepIslesMissionV1(rules, at.state, 0, {}, ctx({legendariesTaken: [LEGEND]}));
  assert.ok(taken.events.some(event => event.type === 'done' && event.kept === mission.objectives.length));
  const plasma = M.stepIslesMissionV1(rules, at.state, 0, {}, ctx({legendaryKilled: [{id: LEGEND, weapon: 'plasma'}]}));
  assert.ok(plasma.events.some(event => event.type === 'objectiveLost') && plasma.events.some(event => event.type === 'done' && event.kept === mission.objectives.length - 1));
});
