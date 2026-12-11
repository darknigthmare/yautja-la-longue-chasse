import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import ts from 'typescript';
import { activeLifeActivityV2 } from '../app/game/systems/lifeActivitiesV2.ts';
import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';

const warpSearchBundle = await build({
  stdin: { contents: "export { activeWarpPrototypeSearchV10 } from './app/game/systems/warpPrototypeSearchCampaignV10';",
    resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const { activeWarpPrototypeSearchV10 } = await import('data:text/javascript;base64,' +
  Buffer.from(warpSearchBundle.outputFiles[0].text).toString('base64'));

const source = readFileSync(new URL('../app/game/GameClient.tsx', import.meta.url), 'utf8');
const tree = ts.createSourceFile('GameClient.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

function nodeWhere(predicate) {
  let found;
  const visit = node => {
    if (!found && predicate(node)) found = node;
    if (!found) ts.forEachChild(node, visit);
  };
  visit(tree);
  assert(found, 'le propriétaire de navigation existe dans le vrai GameClient');
  return found;
}

function actualFunction(node, environment) {
  attachGameClientPlanetaryWriteV1(environment);
  environment.activeLifeActivityV2 = activeLifeActivityV2;
  environment.activeWarpPrototypeSearchV10 = activeWarpPrototypeSearchV10;
  const compiled = ts.transpileModule(`const actual = ${node.getText(tree)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  return runInNewContext(`(() => { ${compiled}; return actual; })()`, environment);
}

function callback(name, environment) {
  const declaration = nodeWhere(node => ts.isVariableDeclaration(node) && node.name.getText(tree) === name);
  return actualFunction(declaration.initializer.arguments[0], environment);
}

function captureWriteRef() {
  const declaration = nodeWhere(node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'reserveCapturePendingUpdateRefV1');
  return actualFunction(declaration.initializer, { useRef: current => ({ current }) });
}

function effectWith(fragment, environment) {
  const call = nodeWhere(node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect' &&
    node.arguments[0]?.getText(tree).includes(fragment));
  return actualFunction(call.arguments[0], environment);
}

// These minimal fixtures exercise routing ownership only. The actual engine's
// capture, settlement and durable state validity are covered by the sibling tests.
for (const phase of ['insertion', 'hunt', 'extraction', 'returned', 'incapacitated']) {
  test(`navigation réelle : le manifeste ${phase} possède la scène jusqu’à son archivage`, () => {
    const screens = [];
    const current = { reserveHuntV1: { active: { phase } }, planetArrival: { status: 'complete' } };
    const before = JSON.stringify(current);
    const environment = { screen: 'reserve-command', badlandsNativePlayingV1: false,
      reserveCapturePendingUpdateRefV1: captureWriteRef(),
      saveRef: { current }, setScreen: value => screens.push(value), setToast() {} };

    assert.equal(callback('mountArrivalHunt', environment)({}, {}), false);
    callback('resumeActiveHunt', environment)();
    callback('go', environment)('deck');
    assert.deepEqual(screens, ['reserve-command', 'reserve-command']);
    callback('go', environment)('medbay');
    assert.deepEqual(screens, ['reserve-command', 'reserve-command', 'reserve-command'],
      'le bloc médical ne remplace pas un manifeste actif, même déjà terminal');
    const medicalSave = { createdAt: '2026-12-08T14:00:00.000Z', reserveHuntV1: current.reserveHuntV1 };
    const medicalBefore = JSON.stringify(medicalSave);
    const medicalEnvironment = { saveRef: { current: medicalSave },
      sessionAliveRef: { current: true }, entry: { ownerCreatedAt: medicalSave.createdAt },
      screen: 'medbay', gameFocusedV89: true, settingsOpen: false, archiveTransferBusy: false,
      archiveRecoveryIssue: null, campaignSaveBusy: false, pendingHuntResult: null,
      resumableHunt: null, activeHuntSessionRef: { current: null },
    };
    assert.equal(callback('commitPlayerProstheticsV1', medicalEnvironment)({}).ok, false,
      'un ancien callback du poste médical refuse avant toute intervention ou écriture');
    assert.equal(JSON.stringify(medicalSave), medicalBefore);
    assert.equal(callback('openGameReserveV66', environment)(true, 6), false);
    assert.equal(JSON.stringify(current), before, 'les gardes ne modifient aucun checkpoint');
  });

  test(`reprise réelle : une ancienne arrivée ne remplace pas le manifeste ${phase}`, () => {
    const current = { reserveHuntV1: { active: { phase } }, planetArrival: { status: 'complete' } };
    const before = JSON.stringify(current), events = [];
    const environment = {
      saveRef: { current }, save: current, hydrated: true, sessionAliveRef: { current: true },
      arrivalStartupRef: { current: false }, startupResumeRef: { current: false },
      entry: { location: 'mission' }, resumableHunt: { runId: 'old-hunt' },
      window: { setTimeout(fn) { events.push('scheduled'); fn(); return 1; }, clearTimeout() {} },
      resumeActiveHunt() { throw Error('Une ancienne chasse ne doit pas remplacer le manifeste engagé.'); },
      mountArrivalHunt() { throw Error('Une ancienne arrivée ne doit pas remplacer le manifeste engagé.'); },
    };
    const arrivalEffect = effectWith('arrivalStartupRef.current || !save.planetArrival', environment);
    const missionEffect = effectWith('!hydrated || startupResumeRef.current || entry.location !== "mission"', environment);

    arrivalEffect();
    assert.equal(environment.arrivalStartupRef.current, true);
    missionEffect();
    assert.equal(environment.startupResumeRef.current, true);
    assert.deepEqual(events, ['scheduled', 'scheduled']);
    assert.equal(JSON.stringify(current), before, 'l’historique d’arrivée reste intact');

    current.reserveHuntV1.active = null;
    arrivalEffect(); missionEffect();
    assert.deepEqual(events, ['scheduled', 'scheduled'], 'l’archivage ne relance pas ensuite la vieille arrivée');
  });
}

test('navigation réelle : une capture attend sa confirmation avant tout changement de lieu', () => {
  const screens = [], notices = [], current = {}, pending = captureWriteRef();
  assert.equal(pending.current, null, 'the real ref initializer starts without a navigation lock');
  pending.current = 'exact pending capture update';
  const environment = {
    screen: 'clan-chronicle', saveRef: { current }, reserveCapturePendingUpdateRefV1: pending,
    setScreen: value => screens.push(value), setToast: value => notices.push(value),
  };
  const go = callback('go', environment);
  for (const destination of ['deck', 'title', 'reserve-command']) go(destination);
  assert.deepEqual(screens, [], 'none of the requested destinations unmounts the pending command');
  assert.equal(notices.length, 3);
  for (const notice of notices) assert.match(notice, /Confirme l’enregistrement de la capture/);
  assert.equal(pending.current, 'exact pending capture update', 'navigation cannot consume the proposal');
  assert.deepEqual(current, {}, 'routing does not manufacture capture proof or modify the campaign');
});

test('navigation réelle : une écriture planétaire fournie garde la priorité sur la capture', () => {
  const screens = [], notices = [], pending = { key: 'planetary-routing-fixture' };
  const state = { current: { pending } };
  const environment = { saveRef: { current: {} }, planetaryWriteStateRefV1: state,
    reserveCapturePendingUpdateRefV1: { current: 'capture-routing-fixture' },
    setScreen: value => screens.push(value), setToast: value => notices.push(value) };
  const go = callback('go', environment);
  go('deck');
  assert.equal(environment.planetaryWriteStateRefV1, state);
  assert.equal(state.current.pending, pending, 'la fixture conserve exactement la proposition fournie');
  assert.deepEqual(screens, []);
  assert.match(notices.at(-1), /Confirme la sauvegarde planétaire/);
  state.current.pending = null;
  go('deck');
  assert.deepEqual(screens, []);
  assert.match(notices.at(-1), /Confirme l’enregistrement de la capture/);
});

test('capture non confirmée et opération de vie conservent leurs deux protections de navigation', () => {
  const screens = [], notices = [], opened = [], current = { lifePathsV1: { active: { missionId: 'fixture-routing-only' } } };
  const before = JSON.stringify(current), pending = captureWriteRef();
  pending.current = 'exact pending capture update';
  const environment = { saveRef: { current }, reserveCapturePendingUpdateRefV1: pending,
    setScreen: value => screens.push(value), setLifePathsOpen: value => opened.push(value),
    setToast: value => notices.push(value) };
  const go = callback('go', environment);
  go('deck');
  assert.deepEqual(screens, [], 'the capture retry remains mounted before any career redirection');
  assert.deepEqual(opened, []);
  assert.match(notices.at(-1), /Confirme l’enregistrement de la capture/);
  pending.current = null;
  go('deck');
  assert.deepEqual(screens, ['clan-chronicle'], 'the active career owns navigation after the capture confirms');
  assert.deepEqual(opened, [true]);
  assert.match(notices.at(-1), /opération de vie/);
  assert.equal(JSON.stringify(current), before, 'neither routing guard changes either ledger');
});

test('le vrai bouton Vie ne démonte pas le dossier qui conserve une capture non confirmée', () => {
  const entry = nodeWhere(node => ts.isJsxOpeningElement(node) && node.tagName.getText(tree) === 'button' &&
    node.attributes.properties.some(attribute => ts.isJsxAttribute(attribute) && attribute.name.getText(tree) === 'data-life-path-entry-v1'));
  const expression = name => entry.attributes.properties.find(attribute =>
    ts.isJsxAttribute(attribute) && attribute.name.getText(tree) === name).initializer.expression;
  const pending = captureWriteRef(), notices = [];
  pending.current = 'exact pending capture update';
  let opened = false;
  const environment = { campaignSaveBusy: false, archiveTransferBusy: false, archiveRecoveryIssue: null,
    resumableHunt: null, save: {}, reserveCaptureWritePendingV1: true,
    reserveCapturePendingUpdateRefV1: pending, setToast: value => notices.push(value),
    setLifePathsOpen: update => { opened = update(opened); } };
  assert.equal(actualFunction(expression('disabled'), environment), true);
  const handler = actualFunction(expression('onClick'), environment);
  handler();
  assert.equal(opened, false, 'a stale rendered handler also keeps the exact capture command mounted');
  assert.equal(pending.current, 'exact pending capture update');
  assert.match(notices.at(-1), /Confirme l’enregistrement de la capture/);
  pending.current = null; environment.reserveCaptureWritePendingV1 = false;
  assert.equal(actualFunction(expression('disabled'), environment), false);
  handler();
  assert.equal(opened, true, 'the ordinary career navigation resumes after confirmation');
});

for (const kind of ['legacy', 'hybrid', 'planning']) {
  test(`rendu de campagne réel : ${kind} sélectionne son moteur et conserve les ports de sortie`, () => {
    const attribute = nodeWhere(node => ts.isJsxAttribute(node) && node.name.getText(tree) === 'fieldSlot'
      && node.initializer?.getText(tree).includes('save.reserveHuntV1'));
    const expression = attribute.initializer.expression.getText(tree);
    const active = kind === 'planning' ? null : { runId: 'reserve-routing', ...(kind === 'hybrid' ? { hybrid: { version: 2 } } : {}) };
    const save = { reserveHuntV1: { active } }, legacy = Symbol('legacy'), hybrid = Symbol('hybrid');
    const onCommand = () => {}, onExit = () => {}, createSceneAudio = () => null, exitRef = { current: null };
    const environment = { React: { createElement: (type, props) => ({ type, props }) }, save,
      ReserveHuntFieldV1: legacy, ReserveHuntFieldV2: hybrid, orderReserveHunt: onCommand, returnToMainMenu: onExit,
      createSceneAudio, reserveFieldExitRef: exitRef, reducedMotionV90: true, settingsOpen: true,
      archiveRecoveryIssue: null, archiveTransferBusy: false, campaignSaveBusy: false, gameFocusedV89: true,
      setSettingsOpen() {},
    };
    const compiled = ts.transpileModule(`const actual = () => (${expression});`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React },
    }).outputText;
    const rendered = runInNewContext(`(() => { ${compiled}; return actual(); })()`, environment);
    if (kind === 'planning') { assert.equal(rendered, undefined); return; }
    assert.equal(rendered.type, kind === 'hybrid' ? hybrid : legacy);
    assert.equal(rendered.props.save, save);
    assert.equal(rendered.props.onCommand, onCommand); assert.equal(rendered.props.onExit, onExit);
    assert.equal(rendered.props.exitRef, exitRef); assert.equal(rendered.props.externallyPaused, true);
    assert.equal(rendered.props.reducedMotion, true);
    assert.equal(rendered.props.createSceneAudio, kind === 'hybrid' ? createSceneAudio : undefined);
  });
}
