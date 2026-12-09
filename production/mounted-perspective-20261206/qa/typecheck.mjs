import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
const root = process.cwd();
const proofDirectory = path.dirname(fileURLToPath(import.meta.url));
const baseline = '6233a9b826bc65370723bf92f56c7c5144b37f87';
const files = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
const inputs = [...new Set([
  ...files(['diff', '--name-only', baseline, '--', '*.ts', '*.tsx']),
  ...files(['ls-files', '--others', '--exclude-standard', '--', '*.ts', '*.tsx']),
])].filter(file => fs.existsSync(path.join(root, file))).sort();
if (!inputs.length) throw new Error('No changed TypeScript roots were found.');
const configFile = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
if (configFile.error) throw new Error(ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
const options = { ...parsed.options, incremental: false, noEmit: true };
delete options.tsBuildInfoFile;
const digest = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
const before = Object.fromEntries(inputs.map(file => [file, digest(file)]));
const ambient = parsed.fileNames.filter(file => file.endsWith('.d.ts') && fs.existsSync(file));
const program = ts.createProgram({ rootNames: [...ambient, ...inputs.map(file => path.join(root, file))], options });
const diagnostics = [...parsed.errors, ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics(),
  ...program.getSyntacticDiagnostics(), ...inputs.flatMap(file => program.getSemanticDiagnostics(program.getSourceFile(path.join(root, file))))];
const after = Object.fromEntries(inputs.map(file => [file, digest(file)]));
const changedDuringCheck = inputs.filter(file => before[file] !== after[file]);
const format = diagnostic => ({ file: diagnostic.file ? path.relative(root, diagnostic.file.fileName) : null,
  line: diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : null,
  code: diagnostic.code, message: ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n') });
const report = { status: diagnostics.length || changedDuringCheck.length ? 'FAIL' : 'PASS', baseline,
  scope: 'Semantic diagnostics for every modified/new TypeScript root; syntax diagnostics for the complete imported graph. Not a full project build.',
  roots: inputs.length, ambientFiles: ambient.map(file => path.relative(root, file)), sourceFiles: program.getSourceFiles().length,
  diagnostics: diagnostics.map(format), changedDuringCheck, sourceHashes: after,
  options: { strict: options.strict, skipLibCheck: options.skipLibCheck, noEmit: true } };
fs.writeFileSync(path.join(proofDirectory, 'typescript.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, sourceHashes: undefined }, null, 2));
if (report.status !== 'PASS') process.exitCode = 1;
