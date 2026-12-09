import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const qa = homeworldSceneSsrV78();
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const charter = qa.load('app/game/systems/clanShipCharterV209.ts');
const saves = qa.load('app/game/save.ts');
const owner = '2026-11-05T12:00:00.000Z';
function request(state, roomId, fields, ctx = {}) {
  return ops.actClanShipOperations(state, { expectedRevision: state.revision, ...fields }, {
    ownerCreatedAt: owner, campaign: saves.defaultSave(owner), docking: { ownerCreatedAt: owner, roomId, status: 'aboard' }, ...ctx,
  });
}
function accept(state, roomId, action, ctx) {
  const r = request(state, roomId, action, ctx);
  assert.ok(r.accepted && r.changed, r.reason + ': ' + r.message);
  assert.equal(ops.inspectClanShipOperations(r.state, owner).status, 'valid');
  return r.state;
}
function mandate() {
  let state = ops.createClanShipOperations(owner);
  for (const step of ops.CLAN_SHIP_ONBOARDING_STEPS)
    state = accept(state, step.roomId, {type:'onboard-step', stepId:step.id});
  return accept(state, 'conseil', {type:'accept-mandate'});
}
function withGuard() {
  let state = accept(mandate(), 'conseil', {type:'accept-contract', contractId:'ship-seal-check'});
  for (const step of ops.clanShipContract('ship-seal-check').steps)
    state = accept(state, step.roomId, {type:'interior-step',stepId:step.id});
  return accept(state, 'hangar', {type:'recruit',npcId:'threshold-guard'});
}
const work = (kind, member) => ({type:'charter-work',order:member ? {kind, member} : {kind}});
const embark = {type:'accept-contract',contractId:'space-screening'};
test('a legacy mandate stays byte-stable on read; charter values initialise on the first real command', () => {
  const state = mandate();
  assert.equal(state.charter, undefined);
  const before = JSON.stringify(state);
  assert.equal(charter.charterOf(state).provisions, 64);
  assert.equal(JSON.stringify(state), before);
  assert.equal(request(state,'conseil',work('unload')).accepted,false);
  assert.equal(request(state,'hangar',work('unload'),{docking:{ownerCreatedAt:owner,status:'docked',roomId:'hangar'}}).accepted,false);
  const loaded = accept(state, 'hangar', work('unload'));
  assert.deepEqual([loaded.charter.provisions,loaded.charter.materials],[88,64]);
  const fixed = accept(loaded,'hangar',work('repair'));
  assert.deepEqual([fixed.charter.hull,fixed.charter.materials],[100,52]);
  assert.equal(request(fixed, 'hangar',work('repair')).changed,false);
  assert.equal(request(fixed,'conseil',{...work('share'),expectedRevision:state.revision}).reason,'stale-revision');
  const fed = accept(fixed,'conseil',work('share'));
  assert.deepEqual([fed.charter.provisions,fed.charter.morale],[80,81]);
});
test('launch/return account exactly once and only a member who sailed tires', () => {
  let state = withGuard();
  const offBoard = accept(state,'conseil',embark,{availableCrewIds:[]});
  assert.deepEqual(offBoard.charter.fatigue,{});
  state = accept(state, 'conseil', embark, {availableCrewIds:['threshold-guard']});
  assert.deepEqual([state.charter.provisions,state.charter.hull,state.charter.fatigue['threshold-guard']],[56,83,18]);
  assert.equal(request(state,'soins',work('relieve','threshold-guard')).changed,false);
  const during = accept(state,'conseil',{type:'space-command',command:{type:'scan',expectedTurn:0}});
  assert.deepEqual(during.charter,state.charter);
  const back = accept(during,'conseil',{type:'space-command',command:{type:'withdraw',expectedTurn:1}});
  assert.equal(back.charter.morale,60);
  assert.ok(back.charter.fatigue['threshold-guard']>18);
  assert.equal(request(back,'soins',work('relieve','threshold-guard'),{availableCrewIds:[]}).accepted,false);
  const rested = accept(back,'soins',work('relieve','threshold-guard'));
  assert.equal(rested.charter.fatigue['threshold-guard'],0);
  assert.equal(rested.charter.provisions,52);
});
test('fatigue, provisions, hull and morale affect the next real crew or departure, with a recovery path', () => {
  let state = withGuard();
  state = {...state,charter:{...charter.charterOf(state),fatigue:{'threshold-guard':75}}};
  const tired=accept(state,'conseil',embark);
  assert.equal(tired.spaceEncounter.crewRoles.includes('warden'),false);
  for (const field of ['provisions','hull','morale']) {
    const low = {...state,charter:{...state.charter,[field]:0}};
    assert.equal(request(low,'conseil',embark).accepted,false,field);
    assert.equal(ops.evaluateClanShipContract(low,'space-screening',saves.defaultSave(owner)).allowed,false,field);
  }
  let low={...state,charter:{...state.charter,provisions:0,hull:20,morale:12}};
  low=accept(low,'hangar',work('unload'));
  low=accept(low,'hangar',work('repair'));
  low=accept(low,'conseil',work('share'));
  low=accept(low,'soins',work('relieve','threshold-guard'));
  assert.equal(accept(low,'conseil',embark).spaceEncounter.crewRoles.includes('warden'),true);
});
test('successful crewed escort raises morale, charges the launch once and preserves the ordinary proof', () => {
  let state = accept(withGuard(),'conseil',embark);
  for (const type of ['scan','manoeuvre','brace','brace','extract'])
    state = accept(state,'conseil',{type:'space-command',command:{type,expectedTurn:state.spaceEncounter.turn}});
  assert.equal(state.spaceEncounter.status,'victory');
  assert.equal(state.charter.morale,75);
  assert.equal(state.charter.provisions,56);
  assert.ok(state.completedContracts.some(r=>r.contractId==='space-screening'));
  assert.equal(ops.inspectClanShipOperations(state,owner).status,'valid');
});
test('save import preserves the charter; future and malformed ledgers refuse import', () => {
  const save = saves.defaultSave(owner);
  const good=accept(mandate(),'hangar',work('unload'));
  save.clanShipOperations=good;
  assert.deepEqual(saves.parseSaveImport(JSON.stringify(save)).save.clanShipOperations.charter,good.charter);
  for(const [patch,expected] of [[{version:2},'future-version'],[{fatigue:{intruder:20}},'invalid-save'],[{hull:-1},'invalid-save'],[{extra:true},'invalid-save']]) {
    save.clanShipOperations={...good,charter:{...good.charter,...patch}};
    assert.equal(saves.parseSaveImport(JSON.stringify(save)).failure,expected);
  }
});
