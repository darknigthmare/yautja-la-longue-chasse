import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Read-only gameplay audit against an exact frozen reference. Generated
// evidence goes only to the explicitly requested report location.
// Usage: node scripts/qa-reserve-canopy-legacy.mjs <report.json> [baseline-commit]
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
if (!process.argv[2]) throw Error('Usage: node scripts/qa-reserve-canopy-legacy.mjs <report.json> [baseline-commit]');
const reportFile = path.resolve(process.argv[2]);
const ref = process.argv[3] ?? 'fc15b58065195598bda4ba33f1a8494380b34bd2';
const includeContinuation = process.argv.includes('--include-continuation');
const includeCanopy = process.argv.includes('--include-canopy') || includeContinuation;
if (!/^[a-f0-9]{40}$/i.test(ref)) throw Error('Baseline must be an exact 40-character commit SHA.');
const requirePackage = createRequire(path.join(root, 'package.json'));
const ts = requirePackage('typescript');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const startedAt = new Date().toISOString();

function source(revision) {
  const cache = new Map(), texts = new Map();
  function read(file) {
    if (!texts.has(file)) texts.set(file, revision ? execFileSync('git', ['show', `${revision}:${path.relative(root, file).split(path.sep).join('/')}`],
      { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }) : fs.readFileSync(file, 'utf8'));
    return texts.get(file);
  }
  function load(file) {
    file = path.resolve(file);
    if (!file.startsWith(root + path.sep)) throw Error('Source outside project');
    if (cache.has(file)) return cache.get(file).exports;
    if (file.endsWith('.module.css')) return new Proxy({}, { get: (_value, key) => key === '__esModule' ? false : String(key) });
    const loadedModule = { exports: {} }; cache.set(file, loadedModule);
    if (file.endsWith('.json')) return loadedModule.exports = JSON.parse(read(file));
    const code = ts.transpileModule(read(file), { fileName: file, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } }).outputText.replace(/\bimport\.meta\.url\b/g, JSON.stringify(pathToFileURL(file).href));
    const localRequire = specifier => {
      if (specifier === 'react' || specifier === 'react/jsx-runtime') return requirePackage(specifier);
      if (!specifier.startsWith('.')) throw Error('Unsupported game import: ' + specifier);
      const base = path.resolve(path.dirname(file), specifier);
      const next = [base, base + '.ts', base + '.tsx', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (!next) throw Error('Missing source: ' + base);
      return load(next);
    };
    new Function('require', 'module', 'exports', code)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }
  const get = name => load(path.join(root, 'app/game/' + name));
  return {
    v1: get('systems/reserveHuntSimulationV1.ts'), v2: get('systems/reserveHuntSimulationV2.ts'),
    tactics: get('systems/reserveHuntTacticsV1.ts'), habitat: get('systems/reserveHuntHabitatV1.ts'),
    ...(includeCanopy ? { canopy: get('systems/reserveHuntCanopyV1.ts') } : {}),
    ...(includeContinuation ? { rescue: get('systems/reserveHuntRescueV1.ts') } : {}),
    data: get('systems/reserveHuntHabitatWorldsV1.ts'), worlds: get('systems/reserveHuntWorldsV2.ts'),
    domain: get('systems/reserveHuntV1.ts'), saves: get('save.ts'), catalogue: get('systems/reserveHuntCatalogueV1.ts'),
    count: () => cache.size,
    digest: () => sha256([...texts.entries()].map(([file, contents]) => path.relative(root, file).split(path.sep).join('/') + '\0' + sha256(contents)).sort().join('\n')),
  };
}
const baseline = source(ref), current = source(null);
const report = { baseline: ref, current: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  comparesWorkingTree: true, includeCanopy, includeContinuation, startedAt, harnessSha256: sha256(fs.readFileSync(fileURLToPath(import.meta.url))),
  scenarios: [], comparedSnapshots: 0, effectiveTicks: 0, pass: false };
function create(api, worldId, contract, supports = true) {
  const draft = { ...api.domain.createReserveHuntV1('audit-owner').draft, worldId, headStartSeconds: 0,
    equipment: 'standard', preyArmament: 'original' };
  const definitions = ['sere-voss', 'ilya-rhen', 'hound-obsidian', 'cryo-slate', 'khar-vek', 'vek-thaar'];
  let f = api.v1.createReserveHuntFieldV1({ runId: 'independent:legacy:canopy:1', shipId: 'classic-predator-spaceship', draft,
    loadout: api.saves.defaultSave('2026-12-08T22:00:00.000Z').loadout, paidCost: 64, launchRevision: 1,
    prey: definitions.map((definitionId, index) => ({ id: 'prey:' + index, definitionId, source: 'stasis' })),
    supports: supports ? [{ id: 'ally:acolyte', kind: 'acolyte', name: 'Acolyte', maxHealth: 100 },
      { id: 'ally:hound', kind: 'hound', name: 'Molosse', maxHealth: 100 },
      { id: 'ally:mount', kind: 'mount', name: 'Monture', maxHealth: 200 }] : [] });
  if (contract !== 'v1') f = api.v2.upgradeReserveHuntFieldV2(f);
  if (['tactics-v1', 'habitat-v1', 'habitat-v2', 'habitat-v3', 'support-rescue-v1'].includes(contract)) f = api.tactics.enableReserveHuntTacticsV1(f);
  if (['habitat-v1', 'habitat-v2', 'habitat-v3', 'support-rescue-v1'].includes(contract))
    f = api.habitat.enableReserveHuntHabitatV1(f, contract === 'habitat-v3' || contract === 'support-rescue-v1' ? 2 : 1);
  if (['habitat-v2', 'habitat-v3', 'support-rescue-v1'].includes(contract)) f = api.canopy.enableReserveHuntCanopyV1(f);
  if (contract === 'support-rescue-v1') f = api.rescue.enableReserveHuntRescueV1(f);
  return f;
}
function scenario(name, build, run) {
  let left = build(baseline), right = build(current);
  const stats = { name, snapshots: 0, effectiveTicks: 0, endPhase: null };
  function compare() {
    assert.equal(JSON.stringify(right), JSON.stringify(left), name + ' differs at tick ' + left.tick);
    assert(baseline.v1.reserveHuntFieldValidV1(left), name + ' baseline invalid at ' + left.tick);
    assert(current.v1.reserveHuntFieldValidV1(right), name + ' current invalid at ' + right.tick);
    if (!includeContinuation) assert(!right.hybrid?.rescue, 'Old sortie acquired new rescue rules');
    assert(right.hybrid?.habitat?.version !== 3, 'Old sortie acquired the extended terrain catalogue');
    if (!includeCanopy) assert(!right.hybrid?.canopy, 'Old sortie acquired new optional extension');
    stats.snapshots++; report.comparedSnapshots++;
  }
  compare();
  const api = {
    get: () => right,
    amend(fn) { left = fn(left, baseline); right = fn(right, current); compare(); },
    step(input = {}, count = 1) {
      for (let n = 0; n < count; n++) {
        const tick = left.tick;
        left = baseline.v1.stepReserveHuntField(left, input);
        right = current.v1.stepReserveHuntField(right, input);
        if (left.tick > tick) { stats.effectiveTicks++; report.effectiveTicks++; }
        compare();
        if (left.tick % 43 === 0) { left = JSON.parse(JSON.stringify(left)); right = JSON.parse(JSON.stringify(right)); }
      }
    },
  };
  run(api);
  stats.endPhase = right.phase; report.scenarios.push(stats);
  process.stdout.write(JSON.stringify(stats) + '\n');
}
function place(f, api, actorId, sceneId, point) {
  f = structuredClone(f);
  const actor = actorId === 'player' ? f.player : f.prey.find(prey => prey.id === actorId);
  const motion = actorId === 'player' ? f.hybrid.player : f.hybrid.actors[actorId];
  Object.assign(actor, { x: point.x, y: point.y });
  Object.assign(motion, { sceneId, z: 0, vz: 0, grounded: true, lastSafeX: point.x, lastSafeY: point.y,
    lastPortalTick: Math.max(0, f.tick - 30), route: [], routeGoal: '', routeTick: f.tick });
  Object.assign(f.hybrid.habitat.actors[actorId], { perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0, canopyUntil: 0, shelter: null });
  if (actorId === 'player') {
    f.hybrid.sceneId = sceneId; f.hybrid.transition = null; motion.previousInteract = false; motion.previousJump = false;
    if (!f.hybrid.visitedSceneIds.includes(sceneId)) f.hybrid.visitedSceneIds.push(sceneId);
  } else {
    actor.status = 'active'; actor.hp = api.catalogue.reservePreyV1(actor.definitionId).maxHealth;
    Object.assign(f.hybrid.tactics.prey[actorId], { intent: 'unaware', alert: 0, lastKnown: null, attack: null,
      phaseUntil: 0, revealedUntil: 0, lookX: -1, lookY: 0, home: { sceneId, x: point.x, y: point.y, z: 0 } });
  }
  return f;
}
try {
  for (const world of ['vharuun', 'avar-kesh', 'khar-duun', 'iskhel']) for (const contract of ['v1', 'v2', 'tactics-v1', 'habitat-v1', ...(includeCanopy ? ['habitat-v2'] : []), ...(includeContinuation ? ['habitat-v3', 'support-rescue-v1'] : [])]) {
    scenario(world + ':' + contract, api => create(api, world, contract), s => {
      for (let n = 0; n < 360; n++) {
        const input = n < 120 ? {} : { move: Math.floor(n / 45) % 3 - 1, moveY: Math.floor(n / 60) % 3 - 1,
          jump: n % 61 < 2, interact: n % 67 === 0, dodge: n % 53 === 0, scan: n % 79 === 0,
          cloak: n % 83 === 0, mount: n % 97 === 0, capture: n % 11 < 3 };
        if (n >= 120 && n % 19 === 0) input.attack = n % 38 === 0 ? 'stun' : 'lethal';
        if (n % 91 === 0) input.order = ['follow', 'hold', 'track'][Math.floor(n / 91) % 3];
        s.step(input);
      }
    });
  }
  for (const [world, sceneId] of [['vharuun', 'vharuun-floodplain'], ['avar-kesh', 'avar-underwood']]) {
    scenario(world + ':habitat-v1:branches', api => create(api, world, 'habitat-v1', false), s => {
      s.amend(f => { for (const p of f.prey) p.status = 'escaped'; return f; });
      s.step({}, 210);
      s.amend((f, api) => place(f, api, 'player', sceneId, api.data.reserveHuntHabitatSceneV1(sceneId).trees[0]));
      s.step({ interact: true }, 43);
      assert(s.get().hybrid.habitat.actors.player.perchId, 'Real old climb completed');
      s.step({ move: 1 }, 8); s.step({ move: 1, jump: true }); s.step({}, 42);
      assert(s.get().hybrid.habitat.actors.player.perchId.includes('back-middle'), 'Real old linked jump completed');
      s.step({ interact: true }); s.step({}, 32);
      assert.equal(s.get().hybrid.player.z, 0, 'Real old descent completed');
    });
  }
  scenario('vharuun:habitat-v1:corner-capture', api => create(api, 'vharuun', 'habitat-v1', false), s => {
    s.amend(f => { for (const p of f.prey) p.status = 'escaped'; return f; }); s.step({}, 210);
    s.amend((f, api) => {
      f = place(f, api, 'player', 'vharuun-floodplain', { x: 540, y: 245 });
      f = place(f, api, 'prey:0', 'vharuun-floodplain', { x: 590, y: 195 });
      Object.assign(f.prey[0], { status: 'stunned', stun: 100, stunnedUntil: f.tick + 200, captureTicks: 0 });
      return f;
    });
    s.step({ capture: true }, 45);
    assert.equal(s.get().prey[0].status, 'captured', 'Historical corner-capture behavior must remain recorded under habitat-v1');
  });
  scenario('vharuun:habitat-v1:hostile-canopy', api => create(api, 'vharuun', 'habitat-v1', false), s => {
    s.amend(f => { for (const p of f.prey) p.status = 'escaped'; return f; }); s.step({}, 210);
    s.amend((f, api) => {
      const sceneId = 'vharuun-floodplain', tree = api.data.reserveHuntHabitatSceneV1(sceneId).trees[0];
      f = place(f, api, 'prey:5', sceneId, tree);
      Object.assign(f.hybrid.tactics.prey['prey:5'], { alert: 65,
        lastKnown: { x: tree.x + 250, y: tree.y, z: 0, sceneId, targetId: 'player', tick: f.tick - 60, source: 'noise' } });
      return f;
    });
    s.step(); assert(s.get().hybrid.habitat.actors['prey:5'].traversal, 'Old hostile starts real climb');
    s.step({}, 42); assert(s.get().hybrid.habitat.actors['prey:5'].perchId, 'Old hostile is perched');
    s.step({}, 250); assert.equal(s.get().hybrid.habitat.actors['prey:5'].perchId, null, 'Old hostile eventually descends');
  });
  if (includeContinuation) scenario('vharuun:support-rescue-v1:interruption-and-retreat', api => create(api, 'vharuun', 'support-rescue-v1'), s => {
    // Explicit deterministic simulation fixture, distinct from the played
    // campaign/browser receipts. Both implementations receive identical actors.
    s.amend(f => { for (const prey of f.prey) prey.status = 'escaped'; return f; });
    s.step({}, 210);
    s.amend(f => {
      f = structuredClone(f);
      Object.assign(f.player, { x: 300, y: 520, hp: 100, cooldown: 0, cloak: false, mounted: false });
      Object.assign(f.hybrid.player, { z: 0, vz: 0, grounded: true, lastSafeX: 300, lastSafeY: 520, previousInteract: false });
      const patient = f.supports[0], at = f.hybrid.actors[patient.id];
      Object.assign(patient, { x: 330, y: 520, hp: 0, status: 'down', cooldown: 0 });
      Object.assign(at, { sceneId: f.hybrid.sceneId, z: 0, vz: 0, grounded: true, lastSafeX: 330, lastSafeY: 520, route: [], routeGoal: '', routeTick: f.tick });
      return f;
    });
    const held = { rescue: true, interact: true, capture: true, extract: true };
    s.step(held, 20); assert.equal(s.get().hybrid.rescue.attempt.progress, 20);
    s.step(); assert.equal(s.get().hybrid.rescue.attempt, null);
    s.step(held, 60); assert.equal(s.get().supports[0].hp, 20);
    s.step(held, 180);
    assert.equal(s.get().phase, 'hunt', 'The historic release latch still prevents a second interaction');
    assert.equal(s.get().supports[0].status, 'extracted', 'The same historic support reaches the shuttle');
    s.step(); assert.equal(s.get().hybrid.rescue.awaitRelease, false);
  });
  report.pass = true;
} catch (error) {
  report.error = String(error.stack ?? error);
  process.exitCode = 1;
} finally {
  report.completedAt = new Date().toISOString();
  report.loadedModules = { baseline: baseline.count(), current: current.count() };
  report.sourceDigests = { baseline: baseline.digest(), current: current.digest() };
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  process.stdout.write(JSON.stringify({ pass: report.pass, comparedSnapshots: report.comparedSnapshots,
    effectiveTicks: report.effectiveTicks, reportFile, error: report.error?.slice(0, 1000) }) + '\n');
}
