import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import {
  inspectPlayerProstheticsV1, playerProstheticsEffectsV1,
  recordPlayerSevereInjuryV1, transactPlayerProstheticsV1,
} from '../app/game/systems/playerProstheticsV1.ts';

// Evaluate the actual departure expressions and the actual HuntCanvas bindings.
// This is a source-bound CPU check, not a browser or a new injury simulation.
const source = readFileSync(new URL('../app/game/BadBloodNativeHuntV3.tsx', import.meta.url), 'utf8');
const file = ts.createSourceFile('BadBloodNativeHuntV3.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const nativeRun = file.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'NativeRun');
assert.ok(nativeRun, 'the real native encounter host exists');
function descendants(root, predicate) {
  const found = [];
  function visit(node) { if (predicate(node)) found.push(node); ts.forEachChild(node, visit); }
  visit(root); return found;
}
const initial = descendants(nativeRun, node => ts.isVariableDeclaration(node) &&
  ts.isArrayBindingPattern(node.name) && node.name.elements[0]?.name?.getText(file) === 'initial');
assert.equal(initial.length, 1, 'one initial departure snapshot');
const hook = initial[0].initializer;
assert.ok(ts.isCallExpression(hook) && hook.expression.getText(file) === 'useState');
assert.equal(hook.arguments.length, 1);
const initializer = hook.arguments[0];
assert.ok(ts.isArrowFunction(initializer) && initializer.parameters.length === 0,
  'medical configuration belongs to the lazy initial state, not a render-time recalculation');
const returns = descendants(initializer.body, ts.isReturnStatement);
assert.equal(returns.length, 1);
assert.ok(ts.isObjectLiteralExpression(returns[0].expression));
const names = ['playerRecoverySpeedV1', 'playerInjuryModeV1'];
const fields = names.map(name => {
  const property = returns[0].expression.properties.find(node =>
    ts.isPropertyAssignment(node) && node.name.getText(file) === name);
  assert.ok(property, name + ' must be frozen with the departure');
  return property.getText(file);
});
const evaluateDeparture = new Function('props', 'inspectPlayerProstheticsV1', 'playerProstheticsEffectsV1',
  'return ({' + fields.join(',') + '});');
const canvases = descendants(nativeRun, node => ts.isJsxSelfClosingElement(node) && node.tagName.getText(file) === 'HuntCanvas');
assert.equal(canvases.length, 1);
const bindings = names.map(name => {
  const attribute = canvases[0].attributes.properties.find(node =>
    ts.isJsxAttribute(node) && node.name.getText(file) === name);
  assert.ok(attribute && ts.isJsxExpression(attribute.initializer), name + ' must reach the actual Canvas');
  return JSON.stringify(name) + ':' + attribute.initializer.expression.getText(file);
});
const evaluateBindings = new Function('initial', 'return ({' + bindings.join(',') + '});');
const OWNER = '2026-12-09T20:00:00.000Z';
const NOW = '2026-12-09T21:00:00.000Z';
function departure(state, owner = OWNER) {
  const save = { createdAt: owner, prostheticsV1: state }, before = structuredClone(save);
  const snapshot = evaluateDeparture({ save }, inspectPlayerProstheticsV1, playerProstheticsEffectsV1);
  const props = evaluateBindings(snapshot);
  assert.deepEqual(save, before, 'reading the departure preserves the complete clinical dossier');
  return { snapshot, props };
}
function care(state, command) {
  const result = transactPlayerProstheticsV1(state, { ownerCreatedAt: OWNER, now: NOW,
    clanMarks: 0, isBadBlood: false, presence: { kind: 'ship', roomId: 'medbay', atTreatmentStation: true } },
  { id: 'native-medical-' + (state?.revision ?? 0), expectedRevision: state?.revision ?? 0, ...command });
  assert.equal(result.ok, true, result.reason); return result.state;
}
function wound(state, { id = 'inherited-arm', slot = 'right-arm', severity = 'serious' } = {}) {
  const result = recordPlayerSevereInjuryV1(state, OWNER, { id, sessionId: id, missionId: 'earlier-hunt',
    slot, severity, source: 'boss-finisher', at: OWNER }, { confirmedSevere: true, protectedEncounter: false });
  assert.equal(result.ok, true, result.reason); return result.state;
}

test('native predation receives the real bounded penalty for inherited wounds, without stacking', () => {
  let state = wound(undefined);
  assert.deepEqual(departure(state).props, { playerRecoverySpeedV1: .94, playerInjuryModeV1: 'standard' });
  state = wound(state, { id: 'inherited-leg', slot: 'left-leg' });
  assert.deepEqual(departure(state).props, { playerRecoverySpeedV1: .94, playerInjuryModeV1: 'standard' });
  assert.equal(state.traumas.length, 2);
});

test('a genuinely stabilized member carries the three percent penalty into the encounter', () => {
  const state = care(wound(undefined), { action: 'stabilize', slot: 'right-arm' });
  assert.deepEqual(departure(state).props, { playerRecoverySpeedV1: .97, playerInjuryModeV1: 'standard' });
  assert.equal(state.limbs['right-arm'].stabilized, true);
});

test('medical reconstruction restores ordinary movement while preserving loss, prosthesis and severe mode', () => {
  const severe = care(undefined, { action: 'set-mode', mode: 'severe' });
  const lost = wound(severe, { severity: 'severed' });
  assert.equal(lost.limbs['right-arm'].condition, 'missing');
  assert.deepEqual(departure(lost).props, { playerRecoverySpeedV1: .94, playerInjuryModeV1: 'severe' });
  const treated = care(lost, { action: 'restore', slot: 'right-arm' });
  assert.deepEqual(departure(treated).props, { playerRecoverySpeedV1: 1, playerInjuryModeV1: 'severe' });
  assert.equal(treated.limbs['right-arm'].condition, 'missing');
  assert.equal(treated.limbs['right-arm'].prosthesis.modelId, 'clan-arm');
  assert.equal(treated.traumas.length, 1);
});

test('assisted mode reaches the Canvas with no slowdown and without removing an inherited wound', () => {
  const assisted = care(wound(undefined), { action: 'set-mode', mode: 'assisted' });
  assert.deepEqual(departure(assisted).props, { playerRecoverySpeedV1: 1, playerInjuryModeV1: 'assisted' });
  assert.equal(assisted.traumas.length, 1);
  assert.equal(assisted.limbs['right-arm'].condition, 'disabled');
});

test('the captured departure stays fixed; a reconstructed later departure reads the current dossier', () => {
  const state = wound(undefined), frozen = departure(state).snapshot;
  const later = care(state, { action: 'set-mode', mode: 'assisted' });
  assert.deepEqual(evaluateBindings(frozen), { playerRecoverySpeedV1: .94, playerInjuryModeV1: 'standard' });
  assert.deepEqual(departure(JSON.parse(JSON.stringify(later))).props,
    { playerRecoverySpeedV1: 1, playerInjuryModeV1: 'assisted' });
  assert.deepEqual(departure(JSON.parse(JSON.stringify(state))).props, evaluateBindings(frozen),
    'reconstructing the same dossier preserves the same medical configuration');
});

test('legacy and unadmitted dossiers do not borrow another owner\'s injury mode or penalty', () => {
  const foreign = wound(care(undefined, { action: 'set-mode', mode: 'severe' }));
  const future = { version: 2, ownerCreatedAt: OWNER, payload: { retain: true } };
  for (const [state, owner] of [[undefined, OWNER], [foreign, NOW], [future, OWNER]]) {
    assert.deepEqual(departure(state, owner).props, { playerRecoverySpeedV1: 1, playerInjuryModeV1: 'standard' });
  }
});
