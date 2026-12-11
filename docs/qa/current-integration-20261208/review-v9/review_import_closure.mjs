import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const output = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(output, '../..');
const sourceCommit = 'b1b95cb70b925251f4edcd374646c47f3459d24c';
const git = args => execFileSync('git', args, {cwd: root, maxBuffer: 32 * 1024 * 1024});
const tree = new Map(git(['ls-tree', '-r', '-z', sourceCommit]).toString().split('\0').filter(Boolean).map(row => {
  const [metadata, file] = row.split('\t');
  const [mode, type, gitBlob] = metadata.split(' ');
  return [file, {mode, type, gitBlob}];
}));
const regular = file => tree.has(file) && tree.get(file).type === 'blob' && ['100644', '100755'].includes(tree.get(file).mode);
const source = file => git(['cat-file', 'blob', tree.get(file).gitBlob]).toString('utf8');
const declaration = JSON.parse(source('scripts/runtime-v113-inputs.json'));
const endpoints = [...declaration.sourceInputs, 'scripts/qa-homeworld-public-spaces-v113.mjs', 'scripts/qa-pit-backward-throws-v113.mjs'];
const seen = new Set(), parsed = [], edges = [];
function visit(file) {
  assert.ok(regular(file), `Source closure input is not a regular Git blob: ${file}`);
  if (seen.has(file)) return;
  seen.add(file);
  if (file.startsWith('app/') || !/\.[cm]?[jt]sx?$/.test(file)) return;
  const parsedSource = ts.createSourceFile(file, source(file), ts.ScriptTarget.Latest, true);
  parsed.push({path: file, gitBlob: tree.get(file).gitBlob});
  const specifiers = [];
  const walk = node => {
    const specifier = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
      : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword ? node.arguments[0] : null;
    if (specifier && (ts.isStringLiteral(specifier) || ts.isNoSubstitutionTemplateLiteral(specifier)) && specifier.text.startsWith('.')) specifiers.push(specifier.text);
    ts.forEachChild(node, walk);
  };
  walk(parsedSource);
  for (const specifier of specifiers) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
    assert.ok(!target.startsWith('/') && !target.split('/').some(part => part === '..' || part === ''), target);
    const resolved = ['', '.mjs', '.js', '.ts', '.tsx', '.json'].map(suffix => target + suffix).find(regular);
    assert.ok(resolved, `Unresolved actual import: ${file} -> ${specifier}`);
    edges.push({from: file, specifier, to: resolved});
    visit(resolved);
  }
}
for (const file of endpoints) visit(file);
fs.writeFileSync(path.join(output, 'source-import-closure-paths.json'), JSON.stringify([...seen].sort(), null, 2) + '\n');
fs.writeFileSync(path.join(output, 'source-import-closure-edges.json'), JSON.stringify(edges, null, 2) + '\n');
fs.writeFileSync(path.join(output, 'source-import-review-inputs.json'), JSON.stringify(parsed.sort((a, b) => a.path.localeCompare(b.path)), null, 2) + '\n');
const report = {
  schemaVersion: 1,
  sourceCommit,
  status: 'EXACT_GIT_SOURCE_CLOSURE_RESOLVED',
  declarationInputs: declaration.sourceInputs.length,
  entrypoints: endpoints.length,
  resolvedPaths: seen.size,
  parsedSourceGitObjects: parsed.length,
  relativeImportEdges: edges.length,
  method: 'TypeScript syntax walk of exact published Git blobs. Literal relative imports, exports and dynamic imports resolved against the same source tree. App imports are covered by the separate complete-app-tree inclusion check, matching the unchanged official generator boundary. No inventory generated or admitted.',
};
fs.writeFileSync(path.join(output, 'source-closure-review.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
