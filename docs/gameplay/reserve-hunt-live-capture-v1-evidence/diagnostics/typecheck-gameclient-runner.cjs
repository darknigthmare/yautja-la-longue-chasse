const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = process.cwd();
const ts = require(path.join(root, 'node_modules/typescript'));
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const entries = [...new Set([
  ...fs.readdirSync(path.join(root, 'app/game/systems')).filter(p => /^reserveHunt.*\.ts$/.test(p)).map(p => 'app/game/systems/' + p),
  ...fs.readdirSync(path.join(root, 'app/game')).filter(p => /^ReserveHunt.*\.tsx$/.test(p)).map(p => 'app/game/' + p),
  'app/game/systems/endgameV213.ts', 'app/game/systems/endgameCaptureIntakeV1.ts', 'app/game/systems/endgameCampaignV213.ts',
  'app/game/EndgamePanelV213.tsx', 'app/game/EarthDuelSceneV208.tsx', 'app/game/GameClient.tsx', 'app/game/ClanChroniclePanel.tsx',
  'tests/browser/reserve-hunt-v2.fixture.tsx', 'tests/browser/reserve-intake-v1.fixture.tsx',
])].sort();
const ambient = ['node_modules/next/types/global.d.ts', 'node_modules/next/image-types/global.d.ts'];
const configuration = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
if (configuration.error) throw Error(ts.flattenDiagnosticMessageText(configuration.error.messageText, '\n'));
const parsed = ts.parseJsonConfigFileContent(configuration.config, ts.sys, root);
const options = { ...parsed.options, noEmit: true, incremental: false };
delete options.tsBuildInfoFile;
const scope = 'All Reserve components and systems, Endgame capture components/systems, GameClient and ClanChroniclePanel, plus both browser fixtures and every transitive import; excludes unrelated repository roots.';
console.log(JSON.stringify({ scope, sourceCommit, entryPoints: entries, ambientDeclarations: ambient, compiler: ts.version,
  configuration: 'tsconfig.json; noEmit=true; incremental=false', heapLimitMiB: require('node:v8').getHeapStatistics().heap_size_limit / 1024 / 1024 }));
const program = ts.createProgram([...entries, ...ambient].map(p => path.join(root, p)), options);
const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
if (diagnostics.length) console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
  getCurrentDirectory: () => root, getNewLine: () => '\n', getCanonicalFileName: p => p,
}));
const sources = program.getSourceFiles();
const project = sources.filter(f => f.fileName.startsWith(root + '/') && !f.fileName.includes('/node_modules/'));
const unchanged = project.every(f => fs.readFileSync(f.fileName, 'utf8') === f.text);
const hashes = Object.fromEntries(project.map(f => [path.relative(root, f.fileName).split(path.sep).join('/'), createHash('sha256').update(f.text).digest('hex')]).sort(([a],[b]) => a.localeCompare(b)));
console.log(JSON.stringify({ scope, sourceCommit, endCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  entryPoints: entries.length, ambientDeclarations: ambient.length, sources: sources.length, diagnostics: diagnostics.length,
  projectSourcesUnchanged: unchanged, sourceHashes: hashes }));
process.exitCode = diagnostics.length || !unchanged ? 1 : 0;
