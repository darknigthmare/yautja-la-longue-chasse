import { spawn } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const options = process.argv.slice(2);
const out = options.find(option => option.startsWith('--out='))?.slice(6) || 'outputs/clan-war-v244';
const testsOnly = options.includes('--tests-only'), staticOnly = options.includes('--static-only');
if (testsOnly && staticOnly) throw new Error('Choose one verification scope.');
await mkdir(out, { recursive: true });
const results = {};
async function run(name, args) {
  const chunks = [], startedAt = Date.now();
  const exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.stderr.on('data', chunk => chunks.push(chunk));
    child.on('error', reject);
    child.on('close', code => resolve(code ?? 1));
  });
  const output = Buffer.concat(chunks).toString('utf8');
  const log = `validation-${name}.txt`;
  await writeFile(path.join(out, log), output);
  results[name] = { command: ['node', ...args], exitCode, durationMs: Date.now() - startedAt, log };
  if (name === 'v244-tests') {
    for (const key of ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo']) {
      const match = output.match(new RegExp(`^# ${key} (\\d+)$`, 'm'));
      if (match) results[name][key] = Number(match[1]);
    }
    results[name].files = args.filter(arg => arg.startsWith('tests/')).length;
  }
  console.log(JSON.stringify({ step: name, ...results[name] }));
}

// Keep the historical runner and its assertions intact. The V244 contracts
// extend that same gate instead of silently excluding earlier scenarios.
await run('inherited-v243', ['scripts/verify-clan-war-v243.mjs', `--out=${path.join(out, 'inherited-v243')}`,
  ...(testsOnly ? ['--tests-only'] : staticOnly ? ['--static-only'] : [])]);
if (!staticOnly) {
  const tests = (await readdir('tests')).filter(file => /^clan-war-.+-v244\.test\.mjs$/.test(file)).sort().map(file => `tests/${file}`);
  if (!tests.length) throw new Error('No V244 tests found.');
  await run('v244-tests', ['--experimental-strip-types', '--test', '--test-reporter=tap', '--test-concurrency=1', ...tests]);
  const inherited = JSON.parse(await readFile(path.join(out, 'inherited-v243/validation-tests.json'), 'utf8'));
  results.total = Object.fromEntries(['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo', 'files'].map(key => [key, inherited[key] + results['v244-tests'][key]]));
}
if (!testsOnly) {
  await run('v244-lint', ['node_modules/eslint/bin/eslint.js',
    'app/game/systems/clanWarDirectionalArtV236.ts', 'app/game/systems/clanWarCombatPresentationV237.ts',
    'scripts/verify-clan-war-v244.mjs',
    ...(await readdir('tests')).filter(file => /^clan-war-.+-v244\.test\.mjs$/.test(file)).map(file => `tests/${file}`),
    ...(await readdir('art-source/clan-war-v244')).filter(file => file.endsWith('.mjs')).map(file => `art-source/clan-war-v244/${file}`),
    ...(await readdir('art-source/clan-war-v244/qa')).filter(file => file.endsWith('.mjs')).map(file => `art-source/clan-war-v244/qa/${file}`),
  ]);
}
await writeFile(path.join(out, 'validation-v244.json'), JSON.stringify(results, null, 2) + '\n');
if (Object.values(results).some(result => 'exitCode' in result && result.exitCode !== 0)) process.exitCode = 1;
