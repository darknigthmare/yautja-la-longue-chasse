import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const options = process.argv.slice(2);
const out = options.find(option => option.startsWith('--out='))?.slice(6) || 'outputs/clan-war-v243';
const testsOnly = options.includes('--tests-only'), staticOnly = options.includes('--static-only');
if (testsOnly && staticOnly) throw new Error('Choose one verification scope.');
await mkdir(out, { recursive: true });
const results = {};
async function run(name, args) {
  const logfile = path.join(out, `validation-${name}.txt`);
  const output = createWriteStream(logfile);
  const started = Date.now();
  let signal = null;
  const exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', chunk => output.write(chunk));
    child.stderr.on('data', chunk => output.write(chunk));
    child.on('error', error => { output.end(); reject(error); });
    child.on('close', (code, terminatedBy) => {
      signal = terminatedBy;
      if (terminatedBy) output.write(`Verification process terminated by ${terminatedBy}.\n`);
      output.end(() => resolve(code ?? 1));
    });
  });
  const result = { command: ['node', ...args], exitCode, signal, durationMs: Date.now() - started, log: path.basename(logfile) };
  if (name === 'tests') {
    const text = await readFile(logfile, 'utf8');
    for (const key of ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo']) {
      const match = text.match(new RegExp(`^# ${key} (\\d+)$`, 'm'));
      if (match) result[key] = Number(match[1]);
    }
    result.files = args.filter(arg => arg.startsWith('tests/')).length;
    await writeFile(path.join(out, 'validation-tests.json'), JSON.stringify(result, null, 2) + '\n');
  }
  results[name] = result;
  console.log(JSON.stringify({ step: name, ...result }));
  return exitCode === 0;
}

if (!staticOnly) {
  const suite = JSON.parse(await readFile('scripts/qa-clan-war-v243-suite.json', 'utf8'));
  const additions = (await readdir('tests')).filter(file => /^clan-war-.+-v243\.test\.mjs$/.test(file)).sort().map(file => `tests/${file}`);
  if (!additions.length) throw new Error('No V243 behavioral tests found.');
  const files = [...new Set([...suite.tests, ...additions])];
  await run('tests', ['--experimental-strip-types', '--test', '--test-reporter=tap', '--test-concurrency=1', ...files]);
}
if (!testsOnly) {
  await run('typescript', ['--max-old-space-size=2048', 'node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.clan-war-rts25d-v243.json']);
  const source = [
    'app/game/ClanWarArtGalleryV235.tsx', 'app/game/ClanWarAssaultCommandDockV235.tsx', 'app/game/ClanWarAssaultStageV234.tsx',
    'app/game/ClanWarOperationsV115.tsx', 'app/game/ClanWarRts25dV234.tsx', 'app/game/ClanWarRtsMissionPanelV243.tsx',
    'app/game/ClanWarRtsIcePanelV243.tsx', 'app/game/ClanWarBibleV6Panel.tsx', 'app/game/ClanWarRtsLogisticsPanelV235.tsx',
    'app/game/clanWarRts25dRendererV234.ts', 'app/game/systems/clanWarAssaultMapsV238.ts',
    'app/game/systems/clanWarAssaultMissionsV238.ts', 'app/game/systems/clanWarAssaultRegistryV238.ts', 'app/game/systems/clanWarAssaultNavigationV238.ts',
    'app/game/systems/clanWarCombatArtV235.ts', 'app/game/systems/clanWarOperationsV115.ts',
    'app/game/systems/clanWarRtsWorkPresentationV241.ts',
    'app/game/systems/clanWarRts25dV234.ts', 'app/game/systems/clanWarRtsLogisticsV235.ts', 'app/game/systems/clanWarRtsTacticsV236.ts',
    'scripts/replay-clan-war-assault-v115.mjs', 'scripts/verify-clan-war-v243.mjs',
    'tests/clan-war-art-expansion-v236.test.mjs',
    ...(await readdir('app/game/systems')).filter(file => /^clanWar.*V243\.ts$/.test(file)).map(file => `app/game/systems/${file}`),
    ...(await readdir('scripts')).filter(file => /clan-war.*v243(?:-[a-z-]+)?\.mjs$/.test(file)).map(file => `scripts/${file}`),
    ...(await readdir('art-source/clan-war-v243')).filter(file => file.endsWith('.mjs')).map(file => `art-source/clan-war-v243/${file}`),
    ...(await readdir('tests')).filter(file => /^clan-war-.+-v243\.test\.mjs$/.test(file)).map(file => `tests/${file}`),
  ];
  await run('lint', ['node_modules/eslint/bin/eslint.js', ...new Set(source)]);
  await run('ssr', ['scripts/qa-clan-war-v243-ssr.mjs', path.join(out, 'validation-ssr.json')]);
  await writeFile(path.join(out, 'validation-static.json'), JSON.stringify({ typescript: results.typescript, lint: results.lint, ssr: results.ssr }, null, 2) + '\n');
}
if (Object.values(results).some(result => result.exitCode !== 0)) process.exitCode = 1;
