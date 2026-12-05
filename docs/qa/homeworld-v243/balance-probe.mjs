/** Native movement/AI/resource probe, with isolated starting positions.
 * This precise deterministic controller is not a human balance assessment.
 * Run from the repository root with: node docs/qa/homeworld-v243/balance-probe.mjs
 */
import { homeworldSceneSsrV78 } from '../../../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { writeFileSync } from 'node:fs';

const loader = homeworldSceneSsrV78();
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const regions = loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
const versions = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  instancesVersion: 241, huntsVersion: 242, huntContentVersion: 243 };
const setup = { rankId: 'elite', expeditions: [...regions],
  completedContracts: regions.flatMap(region => ['survey', 'guardian'].map(kind => `cave-${region}-${kind}`)) };
const contentSetup = { owner: 'v243-balance-probe', completedStages: [], completedContracts: [] };
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const scenarios = [
  ['cave', 'guard', 'first-city-ruins'], ['cave', 'boss', 'luminous-marshes'],
  ['elite', 'guard', 'ash-marches'], ['elite', 'boss', 'glass-desert'],
  ['elite', 'giant', 'leviathan-coast'], ['elite', 'world-boss', 'storm-chain'],
  ['elite', 'world-boss', 'first-city-ruins'], ['elite', 'giant', 'forbidden-reserve'],
];
const results = [];
for (const [kind, role, region] of scenarios) {
  const zone = I.instanceZoneV241(kind === 'cave' ? `cave-${region}-lower` : `elite-${region}`);
  let state = W.createOpenWorldV225('foot', { ...versions, huntsSetupV242: setup, huntContentSetupV243: contentSetup });
  const entry = I.instanceEntranceV241(zone.complexId);
  state = { ...state, x: zone.spawn.x, y: zone.spawn.y, instancesV241: { ...state.instancesV241, activeZoneId: zone.id,
    returnPoint: { x: entry.x, y: entry.y, heading: 0, elevation: 0, entranceId: entry.id } } };
  state = W.stepOpenWorldV225(state, idle).state;
  const target = state.huntsV242.zones[zone.id].enemies.find(enemy => enemy.role === role);
  if (!target.regionalCombatV243) throw new Error('Regional combat opt-in was not integrated');
  if (role === 'world-boss') for (const enemy of state.huntsV242.zones[zone.id].enemies) {
    if (enemy.role === 'boss' || enemy.role === 'giant') {
      enemy.hp = 0; enemy.phase = 'down'; state.huntsV242.kills.push(enemy.id);
    }
  }
  let start = null;
  for (let j = 0; j < 16 && !start; j++) {
    const angle = j * Math.PI / 8;
    const p = { x: target.x + Math.cos(angle) * (target.radius + 80), y: target.y + Math.sin(angle) * (target.radius + 80) };
    if (!I.instanceCollisionV241(zone, p, 10)) start = { ...p, heading: angle + Math.PI };
  }
  if (!start) throw new Error('No legitimate attack point: ' + target.id);
  Object.assign(state, start, { tick: 1000, health: 100, energy: 100, speed: 0 });
  state.huntsV242.tick = 999; state.huntsV242.zones[zone.id].enteredTick = 0;
  let ticks = 0, hits = 0, dodges = 0, minEnergy = 100, shots = 0, melees = 0, hazardHits = 0;
  for (; ticks < 18000 && state.health > 0; ticks++) {
    const current = state.huntsV242.zones[zone.id].enemies.find(enemy => enemy.id === target.id);
    if (current.hp <= 0) break;
    const foes = state.huntsV242.zones[zone.id].enemies.filter(enemy => enemy.hp > 0 && enemy.phase !== 'sealed'
      && distance(enemy, state) < 750).sort((a, b) => distance(a, state) - distance(b, state));
    const focus = foes[0] ?? current;
    const d = distance(state, focus), angle = Math.atan2(focus.y - state.y, focus.x - state.x);
    const error = Math.atan2(Math.sin(angle - state.heading), Math.cos(angle - state.heading));
    const closing = d > focus.radius + 75 && Math.abs(error) < .2, escaping = d < focus.radius + 25;
    const threat = foes.find(enemy => enemy.phase === 'windup' && enemy.phaseTicks <= 6
      && H.huntShapeContainsV242(H.huntAttackShapeV242(enemy), state));
    const input = { ...idle, throttle: escaping ? -1 : closing ? 1 : 0,
      steer: Math.abs(error) > .025 ? Math.sign(error) : 0, brake: !(closing || escaping),
      melee: Math.abs(error) < .35, ranged: Math.abs(error) < .2 && state.energy >= 76,
      dodge: !!threat && state.huntsV242.dodgeCooldown === 0 && state.energy >= 20 };
    const before = state, result = W.stepOpenWorldV225(state, input); state = result.state;
    hits += Number(state.health < before.health); minEnergy = Math.min(minEnergy, state.energy);
    dodges += result.events.filter(event => event.type === 'hunt' && event.action === 'dodge').length;
    hazardHits += result.events.filter(event => event.type === 'hunt' && event.action === 'damage' && event.text.includes('Quitte la zone annoncée')).length;
    shots += Number(state.huntsV242.rangedCooldown > before.huntsV242.rangedCooldown);
    melees += Number(state.huntsV242.meleeCooldown > before.huntsV242.meleeCooldown);
  }
  const ending = state.huntsV242.zones[zone.id].enemies.find(enemy => enemy.id === target.id);
  const result = { kind, role, region, enemyId: target.id, maxHp: target.maxHp,
    outcome: ending.hp === 0 ? 'victory' : state.health === 0 ? 'player-down' : 'timeout',
    ticks, seconds: ticks / 60, health: state.health, energy: state.energy, minEnergy, hits, hazardHits,
    dodges, shots, melees, enemyHp: ending.hp, enemyPhase: ending.phase };
  results.push(result); console.log(JSON.stringify(result));
}
const report = { scope: 'Eight isolated encounter starting positions; health=100, energy=100, native foot movement, AI, geometry, cooldowns and inputs. World-boss prerequisite kills preset; awakening itself is native. Precise controller faces the nearest foe, attacks while aligned, saves energy for dodge and times dodge in the final six windup steps. It does not deliberately evade secondary hazards. Not an uninterrupted expedition, human balance assessment or proof for every region/role combination.',
  scenarios: results.length, victories: results.filter(result => result.outcome === 'victory').length, results };
writeFileSync(new URL('./balance-probe.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
if (report.victories !== report.scenarios) process.exitCode = 1;
