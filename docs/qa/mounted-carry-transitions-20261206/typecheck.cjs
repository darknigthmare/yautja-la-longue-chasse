const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const ts = require(path.join(root, 'node_modules/typescript'));
const inputs = [
  'app/game/HunterRigPreview.tsx',
  'app/game/MountRidingYardV156.tsx',
  'app/game/MountedHunterPreview.tsx',
  'app/game/UserMountedAnimationWorkbench.tsx',
  'app/game/hunterMountedCarry.ts',
  'app/game/userHunterMountAnimations.ts',
  'app/game/systems/mobility/mountRideTransitionV156.ts',
  'tests/browser/mounted-hunter-animations.fixture.tsx',
];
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
const report = { status: diagnostics.length || changedDuringCheck.length ? 'FAIL' : 'PASS',
  scope: 'Semantic diagnostics for all eight changed TypeScript roots; syntax diagnostics for the imported graph. Not a full project build.',
  roots: inputs.length, sourceFiles: program.getSourceFiles().length, diagnostics: diagnostics.map(format), changedDuringCheck,
  sourceHashes: after, options: { strict: options.strict, skipLibCheck: options.skipLibCheck, noEmit: true } };
fs.writeFileSync(path.join(__dirname, 'typescript.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, sourceHashes: undefined }, null, 2));
if (report.status !== 'PASS') process.exitCode = 1;
