import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
const root = '/workspace/scratch/fc986ffe88ca/yautja-suite';
const output = '/workspace/scratch/fc986ffe88ca/reprise4-evidence/biomask-render-ref-guard';
const require = createRequire(path.join(root, 'package.json'));
const { ESLint } = require('eslint');
const tsParser = require('@typescript-eslint/parser');
const reactHooks = require('eslint-plugin-react-hooks');
const nextPlugin = require('@next/eslint-plugin-next');
const digest = value => createHash('sha256').update(value).digest('hex');
const file = 'app/game/GameClient.tsx';
const before = digest(await readFile(path.join(root, file)));
const rules = { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error', 'react-hooks/refs': 'error' };
const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: [{
  files: [file],
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } } },
  plugins: { 'react-hooks': reactHooks, '@next/next': nextPlugin },
  // Preserve the unrelated historical image-rule directive while running only
  // these three real hook rules. No project rule or source directive is edited.
  linterOptions: { reportUnusedDisableDirectives: 'off' },
  rules,
}] });
const results = await eslint.lintFiles([file]);
const after = digest(await readFile(path.join(root, file)));
const report = { scope: 'Actual complete GameClient source, three real hook rules; not full repository lint.',
  source: file, before, after, sourceUnchanged: before === after, rules,
  errors: results.reduce((sum, item) => sum + item.errorCount, 0),
  warnings: results.reduce((sum, item) => sum + item.warningCount, 0),
  diagnostics: results.map(({ filePath, messages, suppressedMessages }) => ({ filePath, messages, suppressedMessages })) };
await writeFile(path.join(output, 'hooks-lint-diagnostics.json'), JSON.stringify(report, null, 2) + '\n');
process.stdout.write((await eslint.loadFormatter('stylish')).format(results));
process.stdout.write(JSON.stringify({ scope: report.scope, rules, errors: report.errors, warnings: report.warnings,
  sourceUnchanged: report.sourceUnchanged, sourceSha256: after }) + '\n');
assert(report.sourceUnchanged);
process.exitCode = report.errors || report.warnings ? 1 : 0;
