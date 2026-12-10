import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const residence = qa.load('app/game/systems/companionResidence.ts');
const departure = qa.load('app/game/systems/companionDepartureV29.ts');
const triad = qa.load('app/game/systems/planetInsertion.ts');
const saves = qa.load('app/game/save.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const personal = qa.load('app/game/systems/shipInterior25d.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const ops = qa.load('app/game/systems/clanShipOperations.ts');
const { MISSIONS, MISSION_BY_ID } = qa.load('app/game/data.ts');
const require = createRequire(import.meta.url), runtime = require('react/jsx-runtime');
let captured = null;
const jsxRuntime = Object.fromEntries(Object.entries(runtime).map(([name, value]) =>
  [name, ['jsx', 'jsxs'].includes(name) ? (type, props, ...rest) => {
    if (captured && typeof type === 'string') captured.push({ type, props });
    return value(type, props, ...rest);
  } : value]));

// Render the production components with React. Capturing their actual element
// props lets these tests invoke native handlers without claiming browser clicks.
async function loadView(file, exports = '') {
  const url = new URL(`../app/game/${file}`, import.meta.url);
  const built = await build({ stdin: { contents: `${await readFile(url, 'utf8')}\n${exports}`,
    resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(url), loader: 'tsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
  const compiledModule = { exports: {} };
  runInThisContext(`(function(module, exports, require) {\n${built.outputFiles[0].text}\n})`, { filename: fileURLToPath(url) })(
    compiledModule, compiledModule.exports, id => id === 'react/jsx-runtime' ? jsxRuntime : require(id));
  return compiledModule.exports;
}
const [briefing, quarters] = await Promise.all([
  loadView('InsertionPlanPanel.tsx'),
  loadView('CompanionResidencePanel.tsx', 'export { ResidentCard, CompanionDepartureSectionV29 };'),
]);
const OWNER = '2026-12-08T10:00:00.000Z', SHIP = 'classic-predator-spaceship', OTHER = 'wolf-ship';
const PERSONAL = { kind: 'personal', shipId: SHIP }, CLAN = { kind: 'clan', shipId: 'avp-predator-mothership' };
const plain = value => JSON.parse(JSON.stringify(value));
const offer = (save, id, shipId = SHIP, active = true) => departure.companionDepartureOfferV29({
  save, selectedShipId: shipId, ownedShipIds: [SHIP, OTHER], active,
}, id);
function render(component, props) {
  assert.equal(captured, null); captured = [];
  try { return { html: renderToStaticMarkup(React.createElement(component, props)), elements: captured }; }
  finally { captured = null; }
}
const find = (output, attribute, value) => output.elements.find(entry => entry.props?.[attribute] === value);
function button(output, attribute, value) {
  const found = find(output, attribute, value);
  assert.equal(found?.type, 'button', `${attribute}=${value}`); return found.props;
}
function row(output, id) {
  const found = find(output, 'data-expedition-member', id); assert.ok(found);
  return renderToStaticMarkup(React.createElement(found.type, found.props));
}
function prepareView(save, overrides = {}) {
  const calls = { recruit: [], assign: [], reserve: [], prepare: [], care: [], change: [] };
  const shipId = overrides.shipId ?? SHIP;
  const props = { plan: { version: 1, method: 'ship', team: 'triad' }, missionId: 'jungle-vey', shipId,
    ownerCreatedAt: OWNER, roster: save.expeditionRoster, clanMarks: save.profile.clanMarks,
    campaignAccess: { allowed: true, reason: '' }, busy: false,
    boardingIssue: id => residence.expeditionBoardingIssue(save, id, shipId),
    departureFor: id => offer(save, id, shipId), onPrepare: (id, hull) => calls.prepare.push([id, hull]),
    onRecharge: () => {}, onChange: plan => calls.change.push(plan), onRecruit: id => calls.recruit.push(id),
    onAssign: (id, hull) => calls.assign.push([id, hull]), onReserve: (id, hull) => calls.reserve.push([id, hull]),
    onCare: (id, availability) => calls.care.push([id, availability]), ...overrides };
  return { ...render(briefing.default, props), calls };
}
function cardView(save, id, { site = 'personal', shipId = SHIP, active = true } = {}) {
  const state = residence.inspectCompanionResidence(save.companionResidence, OWNER).state ?? residence.createCompanionResidence(OWNER);
  const navigations = [], actions = [];
  const output = render(quarters.ResidentCard, {
    definition: residence.companionResidenceDefinition(id), member: state.members.find(member => member.id === id), state,
    controlled: { save, selectedShipId: shipId, ownedShipIds: [SHIP, OTHER], onAction: () => false },
    site, stationId: site === 'personal' ? 'medical-bay' : 'soins', ready: active, atDock: false, canNavigate: active,
    act: command => actions.push(command), navigate: room => navigations.push(room),
  });
  return { ...output, navigations, actions };
}
function dock(save, status = 'docked', roomId = 'hangar') {
  let state = docking.createClanShipDockingState(OWNER, SHIP);
  for (const type of ['approach', 'dock', ...(status === 'aboard' ? ['board'] : [])]) {
    const result = docking.actClanShipDocking(state, { type }, { ownerCreatedAt: OWNER, personalShipId: SHIP });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  if (status === 'aboard' && roomId !== 'hangar') {
    const result = docking.actClanShipDocking(state, { type: 'move-room', roomId }, { ownerCreatedAt: OWNER, personalShipId: SHIP });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  return { ...save, clanShipDocking: state };
}
function fresh() {
  const save = saves.defaultSave(OWNER); save.profile.clanMarks = 1200;
  for (const member of triad.TRIO_MEMBERS) save.expeditionRoster = triad.recruitExpeditionMember(save.expeditionRoster, OWNER, member.id);
  return dock(save);
}
function transact(save, command, roomId = 'launch-airlock', site = 'personal') {
  const located = site === 'clan' ? dock(save, 'aboard', roomId) : save;
  const position = site === 'personal' ? personal.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach
    : clan.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  const result = residence.actCompanionResidence({ ...command, ownerCreatedAt: OWNER,
    expectedRevision: located.companionResidence?.revision ?? 0 }, {
    save: located, selectedShipId: SHIP, ownedShipIds: [SHIP, OTHER], active: true, site,
    observation: { site, roomId, x: position.x, y: position.y },
  });
  assert.equal(result.accepted, true, `${command.type}: ${result.message}`);
  return result.changed ? { ...located, companionResidence: result.state,
    profile: { ...located.profile, clanMarks: result.clanMarks },
    ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) } : located;
}
function install(save = fresh(), id = 'karhek', host = PERSONAL) {
  save = transact(save, { type: 'plan-refit', id, host }, 'clan-archives');
  const room = host.kind === 'clan' ? 'hangar' : 'launch-airlock';
  save = transact(save, { type: 'fund-refit', id }, room, host.kind);
  return transact(save, { type: 'complete-refit', id }, room, host.kind);
}
function mandate(save) {
  let state = save.clanShipOperations ?? ops.createClanShipOperations(OWNER);
  for (const action of [...ops.CLAN_SHIP_ONBOARDING_STEPS.map(step => ({ type: 'onboard-step', stepId: step.id, roomId: step.roomId })),
    { type: 'accept-mandate', roomId: 'conseil' }]) {
    const { roomId, ...command } = action;
    const result = ops.actClanShipOperations(state, { ...command, expectedRevision: state.revision }, {
      ownerCreatedAt: OWNER, campaign: { ...save, clanShipOperations: state }, docking: { ownerCreatedAt: OWNER, status: 'aboard', roomId } });
    assert.equal(result.accepted, true, result.message); state = result.state;
    save = { ...save, profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
  }
  return { ...save, clanShipOperations: state };
}
function missionResult(missionId) {
  const mission = MISSION_BY_ID[missionId];
  return { missionId, difficultyId: 'hunter', outcome: 'success', score: 90, scans: 5, elapsedSeconds: 240,
    completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: `${missionId}-departure-proof`, definitionId: mission.trophy.id,
      targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
    kills: 3, secondWindUsed: false, completedAt: '2026-12-08T11:00:00.000Z' };
}
function recruitCadet() {
  const id = 'cadet-sable'; let save = fresh();
  for (const mission of MISSIONS) save = saves.applyMissionResult(save, missionResult(mission.id));
  save = transact(save, { type: 'discover' }, 'clan-archives');
  save = transact(save, { type: 'accept-contact', id }, 'clan-archives');
  const definition = residence.companionRecruitmentDefinition(id), missionId = definition.missionId;
  const encounterRun = save.missionProgress[missionId].attempts;
  const bound = residence.bindCompanionResidenceMission(save, { ownerCreatedAt: OWNER, missionId, encounterRun,
    shipId: SHIP, insertion: { version: 1, method: 'ship', team: 'solo' } });
  assert.equal(bound.accepted, true, bound.message);
  const before = { ...save, companionResidence: bound.state }, result = missionResult(missionId);
  const progressed = saves.applyMissionResult(before, result);
  const settled = residence.settleCompanionResidenceMission(before, progressed, result, { ownerSaveCreatedAt: OWNER, missionId, encounterRun });
  assert.equal(settled.accepted, true, settled.message); save = { ...progressed, companionResidence: settled.state };
  for (const step of definition.steps) save = transact(save,
    { type: 'prepare-contact', id, stepId: step.id, choiceId: step.choices.find(choice => choice.accepted).id }, step.personalRoom);
  return transact(save, { type: 'recruit', id }, 'clan-archives');
}
function injured(save, id) {
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] };
  let roster = save.expeditionRoster;
  for (const memberId of plan.memberIds) roster = triad.assignExpeditionMember(roster, OWNER, SHIP, memberId);
  const outcome = { version: 1, runId: 'v29-view-return', plan,
    members: plan.memberIds.map(memberId => ({ id: memberId, status: 'extracted',
      health: triad.EXPEDITION_MEMBER_HEALTH[memberId] - (memberId === id ? 25 : 0), maxHealth: triad.EXPEDITION_MEMBER_HEALTH[memberId] })),
    extracted: [...plan.memberIds], leftBehind: [], injured: [id] };
  const settled = triad.settleExpeditionOutcome(roster, OWNER, outcome.runId, plan, SHIP, outcome);
  assert.ok(settled); return { ...save, expeditionRoster: settled };
}

test('V29 keeps the native recruit, assignment and reserve buttons for legacy triads only', () => {
  const unregistered = prepareView(saves.defaultSave(OWNER));
  button(unregistered, 'data-companion-recruit-v29', 'karhek').onClick();
  assert.deepEqual(unregistered.calls.recruit, ['karhek']);
  const save = fresh(), before = plain(save), reserved = prepareView(save);
  button(reserved, 'data-companion-assign-v29', 'karhek').onClick();
  assert.deepEqual(reserved.calls.assign, [['karhek', SHIP]]);
  assert.equal(find(reserved, 'data-companion-prepare-v29', 'karhek'), undefined);
  const assignedSave = { ...save, expeditionRoster: triad.assignExpeditionMember(save.expeditionRoster, OWNER, SHIP, 'karhek') };
  const assigned = prepareView(assignedSave);
  button(assigned, 'data-companion-reserve-v29', 'karhek').onClick();
  assert.deepEqual(assigned.calls.reserve, [['karhek', SHIP]]);
  const card = cardView(assignedSave, 'karhek');
  assert.match(card.html, /data-companion-departure-status="ready"/);
  assert.match(card.html, /Prêt pour la triade/);
  assert.doesNotMatch(card.html, /disponibles qu’après accord, installation/);
  assert.deepEqual(plain(save), before);
});

test('V29 managed triads navigate to the quay instead of offering callbacks that always refuse', () => {
  const installed = install(), before = plain(installed), ready = prepareView(installed);
  assert.equal(find(ready, 'data-companion-reserve-v29', 'karhek'), undefined);
  assert.equal(find(ready, 'data-companion-assign-v29', 'karhek'), undefined);
  button(ready, 'data-companion-prepare-v29', 'karhek').onClick();
  assert.deepEqual(ready.calls.prepare, [['karhek', SHIP]]);
  assert.deepEqual(ready.calls.assign, []); assert.deepEqual(ready.calls.reserve, []);
  assert.match(row(ready, 'karhek'), /Gérer au quai/);
  const reserve = transact(installed, { type: 'reserve', id: 'karhek' }), output = prepareView(reserve);
  assert.match(row(output, 'karhek'), /data-companion-departure-status="quarter-required"/);
  assert.equal(find(output, 'data-companion-assign-v29', 'karhek'), undefined);
  button(output, 'data-companion-prepare-v29', 'karhek').onClick();
  assert.deepEqual(output.calls.prepare, [['karhek', SHIP]]);
  assert.deepEqual(plain(installed), before, 'navigation does not move a companion or install a berth');
});

test('V29 a healed reserve acolyte reaches actual refit stages before becoming selectable', () => {
  const id = 'cadet-sable'; let save = injured(install(recruitCadet(), id), id);
  save = transact(save, { type: 'reserve', id });
  save = transact(save, { type: 'care-expedition', id, expectedAvailability: 'recovering' }, 'soins', 'clan');
  const healed = plain(save), before = prepareView(save);
  assert.match(row(before, id), /data-companion-departure-status="quarter-required"/);
  assert.equal(find(before, 'data-companion-assign-v29', id), undefined);
  assert.equal(find(before, 'data-companion-recruit-v29', id), undefined);
  button(before, 'data-companion-prepare-v29', id).onClick();
  assert.deepEqual(before.calls.prepare, [[id, SHIP]]);
  find(before, 'data-expedition-slot', 2).props.onChange({ target: { value: id } });
  assert.deepEqual(before.calls.change, [], 'medical recovery alone cannot select a reserve partner');
  const card = cardView(save, id, { site: 'clan' });
  assert.doesNotMatch(card.html, /Prêt pour la triade/);
  button(card, 'data-companion-departure-navigate-v29', id).onClick();
  assert.deepEqual(card.navigations, ['hangar']); assert.deepEqual(card.actions, []);
  assert.deepEqual(plain(save), healed);

  save = transact(save, { type: 'plan-refit', id, host: PERSONAL }, 'hangar', 'clan');
  assert.match(row(prepareView(save), id), /data-companion-departure-status="refit-planned"/);
  save = transact(save, { type: 'fund-refit', id }, 'hangar', 'clan');
  assert.match(row(prepareView(save), id), /data-companion-departure-status="refit-funded"/);
  save = transact(save, { type: 'complete-refit', id }, 'hangar', 'clan');
  const prepared = prepareView(save);
  assert.match(row(prepared, id), /data-companion-departure-status="ready"/);
  find(prepared, 'data-expedition-slot', 2).props.onChange({ target: { value: id } });
  assert.deepEqual(plain(prepared.calls.change), [{ version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', id] }]);
  assert.equal(save.profile.clanMarks, healed.profile.clanMarks - residence.companionResidenceDefinition(id).installationCost);
});

test('V29 an older installed acolyte can register its paid berth without being sent through another refit', () => {
  const id = 'cadet-sable', installed = install(recruitCadet(), id);
  const save = { ...installed, expeditionRoster: { ...installed.expeditionRoster,
    members: installed.expeditionRoster.members.filter(member => member.id !== id) } };
  const before = plain(save), output = prepareView(save);
  assert.match(row(output, id), /data-companion-departure-status="registration-required"/);
  button(output, 'data-companion-recruit-v29', id).onClick();
  assert.deepEqual(output.calls.recruit, [id]);
  assert.equal(find(output, 'data-companion-prepare-v29', id), undefined);
  assert.match(cardView(save, id).html, /inscription de terrain dans le briefing/);
  assert.deepEqual(plain(save), before);
});

test('V29 original and clan recruitment rows lead to the real dossier instead of a premature register command', () => {
  const save = fresh(), output = prepareView(save);
  for (const id of ['cadet-sable', 'ash-scar']) {
    assert.equal(offer(save, id).status, 'unrecruited');
    assert.equal(find(output, 'data-companion-recruit-v29', id), undefined);
    button(output, 'data-companion-prepare-v29', id).onClick();
    assert.match(row(output, id), /dossier de recrutement/);
  }
  assert.deepEqual(output.calls.prepare, [['cadet-sable', SHIP], ['ash-scar', SHIP]]);
});

test('V29 residence facts distinguish the selected hull, clan quarters, suspended agreements and invalid registers', () => {
  const installed = install();
  const elsewhere = cardView(installed, 'karhek', { shipId: OTHER });
  assert.match(elsewhere.html, /data-companion-departure-status="other-ship"/);
  assert.doesNotMatch(elsewhere.html, /Prêt pour la triade/);
  assert.equal(find(elsewhere, 'data-companion-departure-navigate-v29', 'karhek'), undefined,
    'a room shortcut cannot select a different hull');
  const clanSave = install(mandate(fresh()), 'karhek', CLAN), clanCard = cardView(clanSave, 'karhek', { site: 'clan' });
  assert.match(clanCard.html, /Son quartier reste au Clan Ship/);
  assert.match(clanCard.html, /data-companion-departure-status="quarter-required"/);
  button(clanCard, 'data-companion-departure-navigate-v29', 'karhek').onClick();
  assert.deepEqual(clanCard.navigations, ['hangar']);
  const suspended = transact(installed, { type: 'suspend', id: 'karhek' });
  const suspendedCard = cardView(suspended, 'karhek');
  assert.match(suspendedCard.html, /data-companion-departure-status="suspended"/);
  assert.doesNotMatch(suspendedCard.html, /Prêt pour la triade/);
  const invalid = { ...installed, companionResidence: { ...installed.companionResidence, revision: -1 } };
  const invalidCard = cardView(invalid, 'karhek', { active: false });
  assert.match(invalidCard.html, /data-companion-departure-status="invalid"/);
  assert.doesNotMatch(invalidCard.html, /Prêt pour la triade/);
  assert.equal(find(invalidCard, 'data-companion-departure-navigate-v29', 'karhek'), undefined);
});

test('V29 preparation clicks respect suspension and never become a paid assignment', () => {
  const save = transact(install(), { type: 'reserve', id: 'karhek' }), before = plain(save);
  const output = prepareView(save, { busy: true });
  const control = button(output, 'data-companion-prepare-v29', 'karhek');
  assert.equal(control.disabled, true); control.onClick();
  assert.deepEqual(output.calls.prepare, []);
  const card = cardView(save, 'karhek', { active: false });
  const route = button(card, 'data-companion-departure-navigate-v29', 'karhek');
  assert.equal(route.disabled, true); route.onClick();
  assert.deepEqual(card.navigations, []); assert.deepEqual(card.actions, []);
  assert.deepEqual(plain(save), before);
});

test('V29 medical guidance keeps the existing paid-at-station route ahead of assignment', () => {
  let save = injured(fresh(), 'saketh');
  save = { ...save, profile: { ...save.profile, clanMarks: 0 },
    expeditionRoster: triad.reserveExpeditionMember(save.expeditionRoster, OWNER, 'saketh') };
  const before = plain(save), output = prepareView(save);
  assert.match(row(output, 'saketh'), /data-companion-departure-status="recovering"/);
  assert.match(row(output, 'saketh'), /doit recevoir ses soins/);
  assert.match(row(output, 'saketh'), /20 marques au poste/);
  assert.equal(find(output, 'data-companion-prepare-v29', 'saketh'), undefined);
  assert.equal(find(output, 'data-companion-assign-v29', 'saketh'), undefined);
  const route = output.elements.find(entry => entry.type === 'button' &&
    React.Children.toArray(entry.props.children).join('').includes('Rejoindre les soins'));
  assert.ok(route); assert.equal(route.props.disabled, false); route.props.onClick();
  assert.deepEqual(output.calls.care, [['saketh', 'recovering']]);
  assert.deepEqual(output.calls.prepare, []);
  assert.deepEqual(plain(save), before);
});
