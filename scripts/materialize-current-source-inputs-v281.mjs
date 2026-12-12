#!/usr/bin/env node
/** Hydrate the current declaration before comparing an older admitted inventory. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {declaredRuntimeSourceInputs, materializeExactGitInputs} from './lib/exact-runtime-materialization-20261209.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(typeof output === 'string' && output.startsWith('outputs/') &&
  /^[A-Za-z0-9._/-]+\.json$/.test(output) &&
  output.split('/').every(part => part && part !== '.' && part !== '..') && !extra.length,
'Usage: materialize-current-source-inputs-v281.mjs outputs/<qualification>/declared-source-materialization.json');
const root = process.cwd();
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
const report = await materializeExactGitInputs({root, sourceCommit,
  files: declaredRuntimeSourceInputs({root, sourceCommit}),
  scope: 'Exact declared source inputs at checkout HEAD, including paths absent from the retained inventory. The official generator and admission comparison remain separate required checks.'});
const outputPath = path.join(root, output);
await mkdir(path.dirname(outputPath), {recursive: true});
await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({sourceCommit, files: report.files, bytes: report.bytes,
  report: output, inventoryWritten: false, admitted: false}));
