import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Extract the production closure once. Harnesses provide hook storage, while
// the detector, initializers and tracker always execute GameClient's source.
const filename = new URL('../../app/game/GameClient.tsx', import.meta.url);
const source = ts.createSourceFile('GameClient.tsx', readFileSync(filename, 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ['reserveCapturePendingUpdateRefV1', 'reserveCaptureWritePendingV1', 'trackReserveCaptureWriteV1'];
const declarations = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node)) {
    for (const name of names) {
      if (node.name.getText(source) === name || ts.isArrayBindingPattern(node.name)
          && node.name.elements.some(element => ts.isBindingElement(element) && element.name.getText(source) === name)) {
        assert.equal(declarations.has(name), false, `ambiguous GameClient capture binding: ${name}`);
        assert.ok(node.initializer, `GameClient capture initializer: ${name}`);
        declarations.set(name, node.getText(source));
      }
    }
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.equal(declarations.size, names.length, 'all production capture bindings are present');
const helpers = source.statements.filter(node => ts.isFunctionDeclaration(node)
  && node.name?.text === 'reserveIntakeStateChangedV1');
assert.equal(helpers.length, 1, 'one production capture-ledger change detector');

// Browser recipe builders can insert this TypeScript inside their component
// or callback factory, using the hooks appropriate to that existing harness.
export const gameClientCaptureWriteSourceV1 = [helpers[0].getText(source),
  ...names.map(name => `const ${declarations.get(name)};`)].join('\n');

const compiled = ts.transpileModule(`${gameClientCaptureWriteSourceV1}
return { reserveCapturePendingUpdateRefV1, trackReserveCaptureWriteV1,
  reserveIntakeStateChangedV1, setReserveCaptureWritePendingV1,
  get reserveCaptureWritePendingV1() { return readCapturePending(); },
  set reserveCaptureWritePendingV1(next) { setReserveCaptureWritePendingV1(next); } };`, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;
const mount = new Function('useRef', 'useState', 'useCallback', 'readCapturePending', compiled);

/** Attach once per simulated component session; repeated callback extraction
 * keeps the same refs and observed state. No production lock is stubbed out. */
export function attachGameClientCaptureWriteV1(environment = {}) {
  if (Object.hasOwn(environment, 'reserveCapturePendingUpdateRefV1')) {
    assert.equal(typeof environment.reserveIntakeStateChangedV1, 'function');
    assert.equal(typeof environment.trackReserveCaptureWriteV1, 'function');
    return environment;
  }
  let renderedCapturePending;
  const bindings = mount(current => ({ current }), initialValue => {
    renderedCapturePending = initialValue;
    return [initialValue, next => {
      renderedCapturePending = typeof next === 'function' ? next(renderedCapturePending) : next;
    }];
  }, callback => callback, () => renderedCapturePending);
  Object.defineProperties(environment, Object.getOwnPropertyDescriptors(bindings));
  return environment;
}
