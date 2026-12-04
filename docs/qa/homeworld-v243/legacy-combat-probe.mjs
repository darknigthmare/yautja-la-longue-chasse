/** Run from any directory: node docs/qa/homeworld-v243/legacy-combat-probe.mjs.
 * Compares the published V242 runtime source with the working runtime, both
 * loaded against the unchanged region catalogue. This is a deterministic state
 * compatibility probe, not a physical movement or human playthrough test.
 */
import { homeworldSceneSsrV78 } from '../../../tests/helpers/homeworld-scene-ssr-v78.mjs';
import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const referenceCommit = 'a0e77c02ed21a599507cff53513590557b055197';
const referencePath = 'app/game/systems/homeworldHuntsV242.ts';
const loader = homeworldSceneSsrV78();
const source = execFileSync('git', ['show', `${referenceCommit}:${referencePath}`], { cwd: root, encoding: 'utf8' });
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const referenceModule = { exports: {} };
new Function('require', 'module', 'exports', code)(
  name => loader.load('app/game/systems/' + name.replace(/^\.\//, '') + '.ts'), referenceModule, referenceModule.exports);
const current = loader.load(referencePath);
const regions = loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;

function finalStates(runtime) {
  const states = [];
  for (const region of regions) for (const role of ['guard', 'boss', 'giant', 'world-boss']) {
    const scene = { zoneId: 'elite-' + region, region, kind: 'elite', level: 0, width: 8000, height: 8000,
      spawn: { x: 650, y: 900 }, enemySpawns: [{ id: `elite-${region}-${role}`, role, x: 2000, y: 2000 }],
      collision: (p, radius) => p.x < radius || p.y < radius || p.x > 8000 - radius || p.y > 8000 - radius };
    let result = runtime.stepHuntsV242(runtime.createHuntsV242({ rankId: 'elite', expeditions: [], completedContracts: [] }),
      { x: 2180, y: 2000, heading: Math.PI, health: 100, energy: 100 }, scene, {}, 0);
    // The isolated world-boss fixture is already awake; awakening itself is
    // covered by the V242 suite. No V243 scene flag or optional state is passed.
    if (role === 'world-boss') result.hunts.zones[scene.zoneId].enemies[0].phase = 'idle';
    for (let tick = 1; tick <= 900; tick++) {
      const angle = tick / 180;
      const player = { ...result.player, x: 2000 + Math.cos(angle) * 180,
        y: 2000 + Math.sin(angle) * 180, heading: angle + Math.PI };
      result = runtime.stepHuntsV242(result.hunts, player, scene,
        { melee: tick % 70 < 50, ranged: tick % 97 < 40, dodge: tick % 180 === 40 }, tick);
      if (tick === 450) result = JSON.parse(JSON.stringify(result));
    }
    states.push(result);
  }
  return states;
}
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const referenceHash = hash(finalStates(referenceModule.exports));
const currentHash = hash(finalStates(current));
const result = { referenceCommit, referencePath, referenceSourceSha256: createHash('sha256').update(source).digest('hex'),
  scope: 'Ten regions × four isolated roles; 900 steps each, deterministic circular input positions, varied melee/plasma/dodge commands, JSON round-trip at step 450. No regionalCombatVersion flag. Hash includes complete final state, player and final-step events. Not a complete world-movement or campaign proof.',
  scenarios: 40, stepsPerScenario: 900, referenceHash, currentHash, identical: referenceHash === currentHash };
writeFileSync(new URL('./legacy-combat-probe.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
if (!result.identical) process.exitCode = 1;
