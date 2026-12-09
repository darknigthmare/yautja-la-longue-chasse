import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createCadetMentorQaCampaignV25 } from './fixtures/cadet-mentors-v25/campaign.mjs';
import { PRE_V3_EXPEDITION_MEMBER_IDS, EXPECTED_NATIVE_APPRENTICE_IDS_V3 } from './fixtures/apprentice-native-v3/identities.mjs';

// Invoke the native component handlers with controlled hook state, then render
// their actual elements with React SSR. This is not a browser or pixel test.
const require = createRequire(import.meta.url);
const runtime = require('react/jsx-runtime');
let hooks = null, captured = null, nextDriver = 0;
/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps -- test dispatcher delegates normal rendering to React and controls only the component under event test */
const react = {
  ...React,
  useState(initial) {
    if (!hooks) return React.useState(initial);
    const { values } = hooks, index = hooks.cursor++;
    if (!Object.hasOwn(values, index)) values[index] = typeof initial === 'function' ? initial() : initial;
    return [values[index], value => { values[index] = typeof value === 'function' ? value(values[index]) : value; }];
  },
  useMemo(factory, dependencies) {
    if (!hooks) return React.useMemo(factory, dependencies);
    hooks.cursor++; return factory();
  },
  useId() {
    if (!hooks) return React.useId();
    return `v28-${hooks.id}-${hooks.cursor++}`;
  },
};
/* eslint-enable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
const jsxRuntime = Object.fromEntries(Object.entries(runtime).map(([name, value]) =>
  [name, ['jsx', 'jsxs'].includes(name) ? (type, props, ...rest) => {
    if (captured) captured.push({ type, props });
    return value(type, props, ...rest);
  } : value]));

async function loadView(file, exports = '') {
  const url = new URL(`../app/game/${file}`, import.meta.url);
  const built = await build({
    stdin: { contents: `${await readFile(url, 'utf8')}\n${exports}`,
      resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)),
      sourcefile: fileURLToPath(url), loader: 'tsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'],
    logLevel: 'silent',
  });
  const compiled = { exports: {} };
  // Keep the campaign and fixture in the same realm: production deliberately
  // rejects foreign object prototypes in its saved-state and command guards.
  const evaluate = runInThisContext(`(function(module, exports, require) {\n${built.outputFiles[0].text}\n})`,
    { filename: fileURLToPath(url) });
  evaluate(compiled, compiled.exports,
    id => id === 'react' ? react : id === 'react/jsx-runtime' ? jsxRuntime : require(id));
  return compiled.exports;
}
const [view, scene, briefing] = await Promise.all([
  loadView('CompanionResidencePanel.tsx', `
    export { ResidentCard, CompanionCareSectionV28 };
    export * from './systems/companionResidence';
    export { defaultSave } from './save';
    export { TRIO_MEMBERS, EXPEDITION_MEMBERS, recruitExpeditionMember, assignExpeditionMember } from './systems/planetInsertion';
    export { createClanShipDockingState, actClanShipDocking } from './systems/clanShipDocking';
    export { createClanShipOperations, actClanShipOperations, CLAN_SHIP_ONBOARDING_STEPS } from './systems/clanShipOperations';
    export { SHIP_INTERIOR_25D_ROOMS } from './systems/shipInterior25d';
    export { CLAN_SHIP_INTERIOR_ROOMS } from './systems/clanShipInterior';
    export { emptyHuntingHoundsV147, recruitHoundV147, woundHoundV147 } from './systems/huntingHoundsV147';
  `),
  loadView('CompanionQuartersScene.tsx', 'export { CompanionMedicalGalleryV28 };'),
  loadView('InsertionPlanPanel.tsx'),
]);
const OWNER = '2026-12-08T10:00:00.000Z';
const SHIP = 'classic-predator-spaceship', OTHER_SHIP = 'wolf-ship';
const PERSONAL = { kind: 'personal', shipId: SHIP };
const CLAN = { kind: 'clan', shipId: 'avp-predator-mothership' };
const plain = value => JSON.parse(JSON.stringify(value));

function native(Component, initialProps) {
  const state = { values: [], cursor: 0, id: ++nextDriver };
  let props = initialProps;
  return { render(nextProps = props) {
    props = nextProps; assert.equal(hooks, null); hooks = state; state.cursor = 0;
    try { return Component(props); } finally { hooks = null; }
  } };
}
function render(makeTree) {
  assert.equal(captured, null); captured = [];
  try {
    const tree = makeTree(), html = renderToStaticMarkup(tree);
    return { tree, html, elements: [...captured] };
  } finally { captured = null; }
}
const element = (rendered, attribute, value = true) => rendered.elements.find(entry => entry.props?.[attribute] === value);
const button = (rendered, attribute, value = true) => {
  const found = element(rendered, attribute, value);
  assert.equal(found?.type, 'button', `${attribute}=${value}`); return found.props;
};
function openPanel(context, onAction = () => false, options = {}) {
  let observation = context.observation;
  const driver = native(view.default.type, {
    controlled: { save: context.save, selectedShipId: context.selectedShipId,
      ownedShipIds: context.ownedShipIds, onAction },
    site: context.site, suspended: !context.active, stationId: context.observation?.roomId ?? null,
    observe: () => observation, onNavigate: options.onNavigate ?? (() => {}),
  });
  driver.render().props.onToggle({ currentTarget: { open: true } });
  return { read: () => render(() => driver.render()),
    move: next => { observation = next; } };
}
function dock(save, status = 'docked', roomId = 'hangar') {
  let state = view.createClanShipDockingState(OWNER, SHIP);
  for (const type of ['approach', 'dock', ...(status === 'aboard' ? ['board'] : [])]) {
    const result = view.actClanShipDocking(state, { type }, { ownerCreatedAt: OWNER, personalShipId: SHIP });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  if (status === 'aboard' && roomId !== 'hangar') {
    const result = view.actClanShipDocking(state, { type: 'move-room', roomId }, { ownerCreatedAt: OWNER, personalShipId: SHIP });
    assert.equal(result.accepted, true, result.message); state = result.state;
  }
  return { ...save, clanShipDocking: state };
}
function context(save, roomId = 'medical-bay', site = 'personal', extra = {}) {
  const position = site === 'personal' ? view.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach
    : view.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  return { save: site === 'clan' ? dock(save, 'aboard', roomId) : save,
    selectedShipId: SHIP, ownedShipIds: [SHIP, OTHER_SHIP], active: true, site,
    observation: { site, roomId, x: position.x, y: position.y }, ...extra };
}
function merge(save, result) {
  return { ...save, companionResidence: result.state,
    profile: { ...save.profile, clanMarks: result.clanMarks },
    ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) };
}
function transact(save, command, roomId = 'clan-archives', site = 'personal') {
  const ctx = context(save, roomId, site);
  const result = view.actCompanionResidence({ ...command, ownerCreatedAt: OWNER,
    expectedRevision: save.companionResidence?.revision ?? 0 }, ctx);
  assert.equal(result.accepted, true, result.message);
  return result.changed ? merge(ctx.save, result) : ctx.save;
}
function fresh() {
  let save = view.defaultSave(OWNER); save.profile.clanMarks = 400;
  for (const member of view.TRIO_MEMBERS)
    save.expeditionRoster = view.recruitExpeditionMember(save.expeditionRoster, OWNER, member.id);
  return dock(save);
}
function install(save = fresh(), id = 'karhek', host = PERSONAL) {
  const site = host.kind, room = site === 'personal' ? 'launch-airlock' : 'hangar';
  save = transact(save, { type: 'plan-refit', id, host });
  save = transact(save, { type: 'fund-refit', id }, room, site);
  return transact(save, { type: 'complete-refit', id }, room, site);
}
function mandate(save) {
  const step = (command, roomId) => {
    const state = save.clanShipOperations ?? view.createClanShipOperations(OWNER);
    const result = view.actClanShipOperations(state, { ...command, expectedRevision: state.revision }, {
      ownerCreatedAt: OWNER, campaign: save, docking: { ownerCreatedAt: OWNER, status: 'aboard', roomId },
    });
    assert.equal(result.accepted, true, result.message);
    save = { ...save, clanShipOperations: result.state,
      profile: { ...save.profile, clanMarks: save.profile.clanMarks + result.clanMarksReward } };
  };
  for (const entry of view.CLAN_SHIP_ONBOARDING_STEPS) step({ type: 'onboard-step', stepId: entry.id }, entry.roomId);
  step({ type: 'accept-mandate' }, 'conseil'); return save;
}
function condition(save, id, availability) {
  return { ...save, expeditionRoster: { ...save.expeditionRoster,
    members: save.expeditionRoster.members.map(entry => entry.id === id ? { ...entry, availability } : entry) } };
}
function sceneRender(save, site = 'clan', roomId = 'soins', extra = {}) {
  return render(() => React.createElement(scene.default, { save, site, roomId,
    shipId: site === 'clan' ? CLAN.shipId : SHIP, ...extra }));
}

test('V28 actual residence panels expose the exact treatment, balance and physical service on both hosts', () => {
  for (const site of ['personal', 'clan']) {
    const save = condition(install(site === 'clan' ? mandate(fresh()) : fresh(), 'karhek', site === 'clan' ? CLAN : PERSONAL), 'karhek', 'recovering');
    const ctx = context(save, site === 'clan' ? 'soins' : 'medical-bay', site), before = plain(ctx.save), calls = [];
    const panel = openPanel(ctx, (action, observation) => { calls.push({ action, observation }); return true; });
    const output = panel.read();
    assert.match(output.html, /data-companion-care-v28="karhek"/);
    assert.match(output.html, /Soins nécessaires/);
    assert.match(output.html, new RegExp(`20 marques · ${save.profile.clanMarks} marques disponibles`));
    assert.match(output.html, /Poste requis :/);
    const service = button(output, 'data-companion-action', 'care-expedition:karhek');
    assert.equal(service.disabled, false); service.onClick();
    assert.deepEqual(plain(calls), [{ action: { type: 'care-expedition', id: 'karhek', expectedAvailability: 'recovering',
      ownerCreatedAt: OWNER, expectedRevision: save.companionResidence.revision }, observation: plain(ctx.observation) }]);
    assert.deepEqual(plain(ctx.save), before, 'render and preview never spend marks or heal the saved roster');
  }
});

test('V28 native panel handlers reread position and navigate to the real required room', () => {
  const save = condition(install(), 'karhek', 'recovering'), calls = [], routes = [];
  const ctx = context(save), panel = openPanel(ctx, action => { calls.push(action); return true; }, { onNavigate: room => routes.push(room) });
  const action = button(panel.read(), 'data-companion-action', 'care-expedition:karhek');
  panel.move({ ...ctx.observation, x: 0, y: 0 }); action.onClick();
  assert.equal(calls.length, 0, 'leaving the service between rendering and clicking invalidates the preview');
  assert.match(panel.read().html, /Approche|poste/);

  const far = openPanel(context(save, 'clan-archives'), () => { calls.push('unexpected'); return true; }, { onNavigate: room => routes.push(room) }).read();
  assert.equal(button(far, 'data-companion-action', 'care-expedition:karhek').disabled, true);
  button(far, 'data-companion-action', 'care-expedition:karhek').onClick();
  assert.equal(calls.length, 0);
  button(far, 'data-companion-care-navigate-v28', 'karhek').onClick();
  assert.deepEqual(routes, ['medical-bay']);
});

test('V28 native buttons preserve separate repatriation and treatment, and report a rejected campaign write', () => {
  let confirmed = condition(install(), 'karhek', 'missing');
  const originalMarks = confirmed.profile.clanMarks, originalAssignment = plain(confirmed.companionResidence.members[0].assignment);
  const apply = (site, roomId) => (action, observation) => {
    const ctx = context(confirmed, roomId, site);
    const result = view.actCompanionResidence(action, { ...ctx, observation });
    if (!result.accepted) return false;
    confirmed = merge(ctx.save, result); return true;
  };
  const rescuePanel = openPanel(context(confirmed, 'launch-airlock'), apply('personal', 'launch-airlock'));
  const rescue = rescuePanel.read(), rescueButton = button(rescue, 'data-companion-action', 'care-expedition:karhek');
  assert.match(rescue.html, /60 marques ·/);
  assert.match(rescue.html, /Après le rapatriement, des soins de 20 marques/);
  assert.equal(rescueButton.disabled, false); rescueButton.onClick();
  assert.equal(confirmed.expeditionRoster.members[0].availability, 'recovering');
  assert.equal(confirmed.profile.clanMarks, originalMarks - 60);
  rescueButton.onClick();
  assert.equal(confirmed.profile.clanMarks, originalMarks - 60, 'a stale native button cannot pay twice');
  assert.match(rescuePanel.read().html, /La campagne n’a pas confirmé cette modification/);

  const failed = openPanel(context(confirmed), () => false);
  button(failed.read(), 'data-companion-action', 'care-expedition:karhek').onClick();
  assert.equal(confirmed.expeditionRoster.members[0].availability, 'recovering');
  assert.match(failed.read().html, /La campagne n’a pas confirmé cette modification/);

  const care = openPanel(context(confirmed), apply('personal', 'medical-bay'));
  button(care.read(), 'data-companion-action', 'care-expedition:karhek').onClick();
  assert.equal(confirmed.expeditionRoster.members[0].availability, 'ready');
  assert.equal(confirmed.profile.clanMarks, originalMarks - 80);
  assert.deepEqual(plain(confirmed.companionResidence.members[0].assignment), originalAssignment);
  assert.doesNotMatch(openPanel(context(confirmed)).read().html, /data-companion-care-v28="karhek"/);
});

test('V28 denied offers show the real reason and never navigate to another hull through a room shortcut', () => {
  const base = condition(install(), 'karhek', 'recovering');
  const scenarios = [
    { save: { ...base, profile: { ...base.profile, clanMarks: 19 } }, reason: /Ce service demande 20 marques/ },
    { save: { ...base, companionResidence: { ...base.companionResidence,
      members: base.companionResidence.members.map(entry => ({ ...entry, relation: 'suspended' })) } }, reason: /accord.*suspendu/ },
    { save: transact(base, { type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: OTHER_SHIP } }), reason: /réaménagement/ },
  ];
  for (const scenario of scenarios) {
    const rendered = openPanel(context(scenario.save)).read();
    assert.equal(button(rendered, 'data-companion-action', 'care-expedition:karhek').disabled, true);
    assert.match(rendered.html, scenario.reason);
  }
  const elsewhere = openPanel(context(base, 'medical-bay', 'personal', { selectedShipId: OTHER_SHIP })).read();
  assert.equal(button(elsewhere, 'data-companion-action', 'care-expedition:karhek').disabled, true);
  assert.match(elsewhere.html, /Rejoins la coque réellement affectée/);
  assert.equal(element(elsewhere, 'data-companion-care-navigate-v28', 'karhek'), undefined);
});

test('V28 a wounded hound card points to its existing kennel service without a Yautja care button', () => {
  const save = fresh(), definition = view.companionResidenceDefinition('breche');
  const recruited = view.recruitHoundV147(view.emptyHuntingHoundsV147(), { id: 'resident-breche', name: 'Brèche', catalogueId: 'breche' });
  assert.equal(recruited.ok, true);
  save.houndsV147 = view.woundHoundV147(recruited.state, 'resident-breche', OWNER).state;
  const state = view.createCompanionResidence(OWNER);
  const member = { id: 'breche', relation: 'active', assignment: null, installation: null,
    refit: null, legacyClanPost: false, deployment: null };
  const html = renderToStaticMarkup(React.createElement(view.ResidentCard, {
    definition, member, state, controlled: { save, selectedShipId: SHIP, ownedShipIds: [SHIP], onAction: () => false },
    site: 'personal', stationId: 'medical-bay', ready: true, atDock: false,
    careOffer: view.companionCareOfferV28(context(save), 'breche'), act: () => {}, navigate: () => {},
  }));
  assert.match(html, /data-companion-kennel-care-v28="breche"/);
  assert.match(html, /Chenil des Pisteurs/);
  assert.doesNotMatch(html, /care-expedition:breche|Rejoindre les soins|Faire soigner/);
});

test('merged resident card keeps one detailed wardrobe and the same forged bracer in its portrait and quarters', () => {
  const id = 'cadet-sable';
  let save = createCadetMentorQaCampaignV25();
  // Rendering fixture: transactions and material receipts are exercised in
  // companion-residence.test.mjs. Here the actual scene projects saved data.
  save.companionResidence.wardrobesV21 = [{ id, style: {
    dreadStyleId: 'braided', dreadTintId: 'umber', armorTintId: 'gunmetal', laserColorId: 'violet',
    plateColorsV22: { chest: '#7A8F99' }, plateDetailsV23: { chest: { secondary: '#AA9988', finish: 'matte' } },
  } }];
  save.companionResidence.bracersV24 = [{ id: 'acolyte-bracer:' + id, memberId: id,
    clanId: 'CL7', materialUnits: 3, worn: true }];
  assert.equal(view.inspectCompanionResidence(save.companionResidence, save.createdAt).status, 'valid');
  const definition = view.companionResidenceDefinition(id);
  const card = current => render(() => React.createElement(view.ResidentCard, {
    definition, member: current.companionResidence.members.find(member => member.id === id),
    state: current.companionResidence,
    controlled: { save: current, selectedShipId: SHIP, ownedShipIds: [SHIP], onAction: () => false },
    site: 'clan', stationId: 'armurerie', ready: true, atDock: true, act: () => false, navigate: () => {},
  }));
  const wardrobe = output => output.elements.filter(entry => typeof entry.type === 'function' &&
    entry.props.id === id && typeof entry.props.onApply === 'function');
  const rig = output => output.elements.find(entry => typeof entry.type === 'function' &&
    typeof entry.props.label === 'string' && (entry.props.label === definition.name ||
      definition.name.startsWith(entry.props.label + ' ·')) && entry.props.appearance);
  const rendered = card(save);
  assert.equal((rendered.html.match(/data-companion-wardrobe-v21="cadet-sable"/g) ?? []).length, 1);
  assert.equal(wardrobe(rendered).length, 1, 'a successful merge does not render two conflicting editors');
  assert.equal(wardrobe(rendered)[0].props.canCommit, true);
  assert.deepEqual(wardrobe(rendered)[0].props.saved, save.companionResidence.wardrobesV21[0].style);
  assert.ok(rig(rendered), 'the resident portrait uses its native named hunter rig');
  assert.equal(rig(rendered).props.appearance.piecesV146.bracer.accent, '#D6A272');
  assert.equal(rig(rendered).props.appearance.piecesV146.chest.primary, '#7A8F99');
  assert.equal(rig(rendered).props.appearance.piecesV146.chest.secondary, '#AA9988');
  const room = view.companionResidencePresence(save, CLAN).find(entry => entry.id === id).avatarRoomId;
  const quarters = sceneRender(save, 'clan', room);
  assert.equal((quarters.html.match(/data-companion-avatar="cadet-sable"/g) ?? []).length, 1);
  assert.deepEqual(rig(quarters).props.appearance, rig(rendered).props.appearance,
    'the dossier and the physical resident wear the same saved appearance');
  const { x, y } = view.CLAN_SHIP_INTERIOR_ROOMS.entrainement.servicePoint;
  const begun = view.actCompanionResidence({ type: 'begin-cadet-sparring', id,
    ownerCreatedAt: save.createdAt, expectedRevision: save.companionResidence.revision },
  { save, selectedShipId: SHIP, ownedShipIds: [SHIP], site: 'clan', active: true,
    observation: { site: 'clan', roomId: 'entrainement', x, y } });
  assert.equal(begun.accepted, true, begun.message);
  save = { ...save, companionResidence: begun.state };
  const occupied = card(save);
  assert.equal(wardrobe(occupied)[0].props.canCommit, false);
  assert.match(occupied.html, /data-companion-training-reservation-v25="cadet-sable"/);
  const toggle = occupied.elements.find(entry => entry.type === 'button' && entry.props.children === 'Ranger le brassard');
  assert.equal(toggle.props.disabled, true, 'the native equipment control agrees with the reserved workshop reducer');
});

test('V28 temporary clan patients exist without funds or a berth and disappear after actual treatment', () => {
  let save = fresh();
  save.expeditionRoster = view.assignExpeditionMember(save.expeditionRoster, OWNER, SHIP, 'karhek');
  save = condition(save, 'karhek', 'recovering');
  const assignment = save.expeditionRoster.members[0].assignedShipId;
  save.profile.clanMarks = 0;
  const before = plain(save), admitted = sceneRender(save);
  assert.equal((admitted.html.match(/data-companion-avatar="karhek"/g) ?? []).length, 1);
  assert.match(admitted.html, /data-companion-medical-admission="temporary"/);
  assert.match(admitted.html, /Admission temporaire/);
  assert.doesNotMatch(admitted.html, /data-companion-module=/);
  assert.doesNotMatch(sceneRender(save, 'personal', 'medical-bay').html, /data-companion-(?:medical|avatar)=/);
  assert.doesNotMatch(sceneRender(save, 'clan', 'hangar').html, /data-companion-(?:medical|avatar)=/);
  assert.doesNotMatch(sceneRender(save, 'clan', 'soins', { suppressedAvatarIds: ['karhek'] }).html, /data-companion-avatar="karhek"/);
  assert.deepEqual(plain(save), before);

  save = { ...save, profile: { ...save.profile, clanMarks: 20 } };
  save = transact(save, { type: 'care-expedition', id: 'karhek', expectedAvailability: 'recovering' }, 'soins', 'clan');
  assert.equal(save.profile.clanMarks, 0);
  assert.equal(save.expeditionRoster.members[0].assignedShipId, assignment);
  assert.equal(save.companionResidence.members.length, 0, 'temporary care creates no resident or installed alcove');
  assert.doesNotMatch(sceneRender(save).html, /data-companion-(?:medical|avatar|module)=/);
});

test('V28 installed and temporary patients share one deduplicated gallery that resets when admissions change', () => {
  let save = install(mandate(fresh()), 'karhek', CLAN);
  save = condition(condition(save, 'karhek', 'recovering'), 'saketh', 'recovering');
  const first = sceneRender(save);
  for (const id of ['karhek', 'saketh']) {
    assert.equal((first.html.match(new RegExp(`data-companion-medical="${id}"`, 'g')) ?? []).length, 1);
    assert.equal((first.html.match(new RegExp(`data-companion-avatar="${id}"`, 'g')) ?? []).length, 1);
  }
  assert.equal((first.html.match(/data-companion-medical-admission="temporary"/g) ?? []).length, 1);
  const driver = native(scene.default.type, { save, site: 'clan', shipId: CLAN.shipId, roomId: 'soins' });
  const gallery = tree => React.Children.toArray(tree.props.children).find(child => child.type === scene.CompanionMedicalGalleryV28);
  const oldGallery = gallery(driver.render());
  save = transact(save, { type: 'care-expedition', id: 'saketh', expectedAvailability: 'recovering' }, 'soins', 'clan');
  const nextGallery = gallery(driver.render({ save, site: 'clan', shipId: CLAN.shipId, roomId: 'soins' }));
  assert.notEqual(nextGallery.key, oldGallery.key, 'the native child key resets the page when admissions change');
  assert.deepEqual(nextGallery.props.patients.map(entry => entry.id), ['karhek']);
  assert.doesNotMatch(sceneRender(save).html, /data-companion-avatar="saketh"/);
});

test('V28 medical gallery paginates the 35 existing profiles and eighteen native apprentices with at most five patients per page', () => {
  // Controlled view data exercises capacity and event handling. Eligibility
  // and actual temporary admission are exercised separately above.
  const patients = view.EXPEDITION_MEMBERS.map(member => ({ id: member.id,
    definition: view.companionResidenceDefinition(member.id), location: 'medical', avatarRoomId: 'soins' }));
  const expectedIds = [...PRE_V3_EXPEDITION_MEMBER_IDS, ...EXPECTED_NATIVE_APPRENTICE_IDS_V3];
  assert.deepEqual(patients.map(patient => patient.id).sort(), expectedIds.sort(),
    'every previous hunter and each new apprentice has exactly one medical identity');
  for (const patient of patients) assert.equal(patient.definition?.id, patient.id);
  const pageCount = Math.ceil(expectedIds.length / 5);
  assert.equal(pageCount, 11);
  const props = { patients, site: 'clan', save: fresh() }, driver = native(scene.CompanionMedicalGalleryV28, props);
  const seen = new Set(); let stopped = 0;
  const event = { stopPropagation: () => { stopped++; } };
  for (let page = 0; page < pageCount; page++) {
    const output = render(() => driver.render());
    const rows = [...output.html.matchAll(/data-companion-medical="([^"]+)" data-companion-medical-x="([^"]+)" data-companion-medical-y="([^"]+)"/g)];
    assert.equal(rows.length, Math.min(5, patients.length - page * 5));
    assert.deepEqual(rows.map(row => row[1]), patients.slice(page * 5, (page + 1) * 5).map(patient => patient.id),
      'pagination preserves the exact roster order, including the final three patients');
    const x = rows.map(row => Number(row[2])).sort((a, b) => a - b);
    for (let index = 1; index < x.length; index++) assert.ok(x[index] - x[index - 1] >= 160,
      'the intended 160px patient/label rectangles do not overlap');
    for (const row of rows) { assert.equal(seen.has(row[1]), false); seen.add(row[1]); }
    const controls = element(output, 'data-companion-medical-page', page + 1);
    assert.ok(controls);
    assert.equal(controls.props['data-companion-medical-pages'], pageCount);
    if (page === 0) {
      for (const handler of ['onPointerDown', 'onPointerUp', 'onKeyDown', 'onKeyUp', 'onClick']) controls.props[handler](event);
      assert.equal(stopped, 5, 'gallery controls do not bubble into world movement');
    }
    assert.equal(button(output, 'data-companion-medical-previous').disabled, page === 0);
    const next = button(output, 'data-companion-medical-next');
    assert.equal(next.disabled, page === pageCount - 1); if (page < pageCount - 1) next.onClick(event);
  }
  assert.deepEqual([...seen].sort(), expectedIds,
    'every exact identity appears once across all eleven pages');
  const last = render(() => driver.render());
  button(last, 'data-companion-medical-previous').onClick(event);
  assert.ok(element(render(() => driver.render()), 'data-companion-medical-page', pageCount - 1));
  const afterCare = render(() => driver.render({ ...props, patients: patients.slice(0, 1) }));
  assert.equal((afterCare.html.match(/data-companion-medical=/g) ?? []).length, 1);
  assert.doesNotMatch(afterCare.html, /data-companion-medical-pages=/);
  assert.match(afterCare.html, new RegExp(`data-companion-medical="${patients[0].id}"`));
});

test('V28 briefing keeps care as navigation with a payable-at-service price even when no marks remain', () => {
  const save = condition(condition(fresh(), 'karhek', 'recovering'), 'saketh', 'missing');
  const before = plain(save), calls = [];
  const output = render(() => React.createElement(briefing.default, {
    plan: { version: 1, method: 'ship', team: 'triad' }, missionId: 'jungle-vey', shipId: SHIP,
    ownerCreatedAt: OWNER, roster: save.expeditionRoster, clanMarks: 0,
    campaignAccess: { allowed: true, reason: '' }, busy: false, boardingIssue: () => 'Soins requis.',
    onRecharge: () => {}, onChange: () => {}, onRecruit: () => {}, onAssign: () => {}, onReserve: () => {},
    onCare: (id, availability) => calls.push({ id, availability }),
  }));
  assert.match(output.html, /Rejoindre les soins.*20.*marques au poste/);
  assert.match(output.html, /Organiser le rapatriement.*60.*marques au poste/);
  const text = value => Array.isArray(value) ? value.map(text).join('')
    : typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  for (const name of ['Rejoindre les soins', 'Organiser le rapatriement']) {
    const target = output.elements.find(entry => entry.type === 'button' && text(entry.props.children).includes(name));
    assert.ok(target); assert.equal(target.props.disabled, false); target.props.onClick();
  }
  assert.deepEqual(calls, [{ id: 'karhek', availability: 'recovering' }, { id: 'saketh', availability: 'missing' }]);
  assert.deepEqual(plain(save), before, 'the briefing navigation does not heal or debit the supplied campaign');
});
