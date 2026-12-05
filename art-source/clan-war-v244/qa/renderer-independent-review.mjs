#!/usr/bin/env node
/**
 * Independent read-only renderer review.
 * Run from the repository root:
 *   node art-source/clan-war-v244/qa/renderer-independent-review.mjs --write
 *
 * Without --write, prints the complete JSON report to stdout.
 * This captures drawImage calls using a fake Canvas. It produces no pixels,
 * opens no browser, and does not replace the separate native Canvas review.
 */
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, relative } from 'node:path';

const scriptPath = fileURLToPath(import.meta.url);
const repository = resolve(dirname(scriptPath), '../../..');
const reportPath = resolve(dirname(scriptPath), 'renderer-independent-review.json');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const inspectedPaths = [
  'app/game/clanWarRts25dRendererV234.ts',
  'app/game/systems/clanWarDirectionalArtV236.ts',
  'app/game/systems/clanWarCombatArtV235.ts',
  'app/game/systems/clanWarCombatPresentationV237.ts',
  'app/game/ClanWarArtGalleryV235.tsx',
  'app/game/systems/clanWarArtGalleryPresentationV239.ts',
  'app/game/ClanWarRts25dV234.tsx',
  'app/game/ClanWarArtGalleryV235.module.css',
  'app/game/systems/clanWarRtsTraversalPresentationV239.ts',
  'app/game/systems/clanWarRtsIceMissionsV243.ts',
  'app/game/systems/clanWarRtsPassageMissionsV242.ts',
  'app/game/systems/clanWarRtsTraversalMissionsV239.ts',
  'app/game/data/clanWarDirectionalMotionV244.json',
  'app/game/data/clanWarUnitArtV244.json',
  'tests/clan-war-directional-motion-v244.test.mjs',
  'tests/clan-war-art-weapons-v244.test.mjs',
];
const startedAt = new Date().toISOString();
const inspectedFiles = await Promise.all(inspectedPaths.map(async path => {
  const bytes = await readFile(resolve(repository, path));
  return { path, sha256: sha256(bytes), bytes: bytes.length };
}));

const bundled = await build({
  stdin: {
    contents: [
      "export {createWarRts25dV243} from './app/game/systems/clanWarRtsIceMissionsV243';",
      "export {DEFAULT_WAR_RULES_V6} from './app/game/systems/clanWarBibleV6';",
      "export {updateDirectionalTravelV244} from './app/game/systems/clanWarDirectionalArtV236';",
      "export {resetRtsPresentationV237,__auditDrawActor,__auditTravel} from './app/game/clanWarRts25dRendererV234';",
    ].join('\n'),
    resolveDir: repository,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  logLevel: 'silent',
  plugins: [{
    name: 'read-only-renderer-review',
    setup(builder) {
      builder.onLoad({ filter: /clanWarRts25dRendererV234\.ts$/ }, async args => ({
        contents: (await readFile(args.path, 'utf8')) +
          '\nexport const __auditDrawActor=drawActor; export const __auditTravel=directionalTravel;\n',
        loader: 'ts',
      }));
    },
  }],
});
const api = await import('data:text/javascript;base64,' +
  Buffer.from(bundled.outputFiles[0].text).toString('base64'));

// The source is intentionally treated as synchronously available. This fake
// Image neither fetches nor decodes a PNG, and cannot prove image correctness.
globalThis.Image = class FakeImage {
  complete = true;
  naturalWidth = 500;
  naturalHeight = 500;
  src = '';
};
let drawCalls = [];
const canvas = {};
const context = new Proxy({
  canvas,
  drawImage(image, ...args) {
    drawCalls.push({ src: image.src, args });
  },
}, {
  get(target, key) { return key in target ? target[key] : (() => {}); },
  set(target, key, value) { target[key] = value; return true; },
});

const state = api.createWarRts25dV243('W3-RTS02', api.DEFAULT_WAR_RULES_V6);
const unit = state.units.find(item => item.unitId === 'W3-U07' && item.side === 'ally');
if (!unit) throw new Error('Expected initial ally U07 in W3-RTS02.');
unit.facing = -Math.PI / 4; // Projects to screen-space E.
unit.path = [];
let travel;
const cases = [];

function captureCase(id, options, expectedSource) {
  const {
    dt = 0, distance = 0, path = false, paused = false,
    reduced = false, attack = false, level = 0,
  } = options;
  state.time += dt;
  state.paused = paused;
  unit.x += distance / Math.SQRT2;
  unit.y -= distance / Math.SQRT2;
  unit.path = path ? [{ x: unit.x + 50, y: unit.y - 50 }] : [];
  const input = { time: state.time, x: unit.x, y: unit.y, level };
  const inputBefore = JSON.stringify(input);
  const previousTravel = travel;
  travel = api.updateDirectionalTravelV244(travel, input);
  api.__auditTravel.set(canvas, {
    mission: state.mission.id,
    units: new Map([[unit.id, travel]]),
  });
  const stateBeforeDraw = JSON.stringify(state);
  drawCalls = [];
  api.__auditDrawActor(context, unit, state, { x: 300, y: 300 }, 1,
    false, reduced, attack ? { at: state.time, facing: unit.facing } : undefined);
  const unitCalls = drawCalls.filter(call => /\/u07\//.test(call.src));
  const sources = unitCalls.map(call => call.src);
  const validDrawDimensions = unitCalls.length > 0 && unitCalls.every(call =>
    call.args.slice(-4).every(Number.isFinite) &&
    call.args.at(-1) > 0 && call.args.at(-2) > 0);
  const actual = {
    time: state.time,
    distance: travel.distance,
    moving: travel.moving,
    level: travel.level,
    preservedTravelObject: travel === previousTravel,
    sources,
    unitDrawCalls: unitCalls,
    validDrawDimensions,
    cacheInputUnchanged: JSON.stringify(input) === inputBefore,
    simulationUnchangedByDraw: JSON.stringify(state) === stateBeforeDraw,
  };
  const passed = sources.length === 1 && sources[0] === expectedSource &&
    validDrawDimensions && actual.cacheInputUnchanged &&
    actual.simulationUnchangedByDraw;
  cases.push({ id, input: { ...options, position: input }, expectedSource, actual, passed });
}

captureCase('initial-stationary', {}, '/game/clan-war/v236/directions/u07/e.png');
captureCase('real-position-change', { dt: .2, distance: 10, path: true },
  '/game/clan-war/v244/directions/u07/e/walk-01.png');
captureCase('paused-redraw', { path: true, paused: true },
  '/game/clan-war/v244/directions/u07/e/walk-01.png');
captureCase('blocked-path', { dt: .2, path: true },
  '/game/clan-war/v236/directions/u07/e.png');
captureCase('resumed-position-change', { dt: .2, distance: 10, path: true },
  '/game/clan-war/v244/directions/u07/e/walk-02.png');
captureCase('attack-priority', { dt: .02, distance: 1, path: true, attack: true },
  '/game/clan-war/v237/units/u07/right/attack-00.png');
captureCase('reduced-motion', { dt: .2, distance: 10, path: true, reduced: true },
  '/game/clan-war/v244/directions/u07/e/walk-00.png');
captureCase('synthetic-level-transition', { dt: .1, distance: 5, path: true, level: 1 },
  '/game/clan-war/v236/directions/u07/e.png');

const cachePresentBeforeReset = api.__auditTravel.has(canvas);
api.resetRtsPresentationV237(canvas);
const cachePresentAfterReset = api.__auditTravel.has(canvas);
cases.push({
  id: 'presentation-reset',
  expected: { cachePresentBeforeReset: true, cachePresentAfterReset: false },
  actual: { cachePresentBeforeReset, cachePresentAfterReset },
  passed: cachePresentBeforeReset && !cachePresentAfterReset,
});

const filesChangedDuringRun = (await Promise.all(inspectedFiles.map(async file => {
  const current = sha256(await readFile(resolve(repository, file.path)));
  return current === file.sha256 ? null : { path: file.path, before: file.sha256, after: current };
}))).filter(Boolean);
const passed = cases.every(item => item.passed) && filesChangedDuringRun.length === 0;
const report = {
  schemaVersion: 1,
  reviewId: 'v244-renderer-independent-review',
  reviewer: '/root/clanwars_visual_refs',
  startedAt,
  completedAt: new Date().toISOString(),
  status: passed ? 'passed_no_blocking_regression_identified_in_reviewed_scope' : 'failed',
  repository,
  inspectedFiles,
  filesChangedDuringRun,
  reproduction: {
    commandFromRepositoryRoot: 'node art-source/clan-war-v244/qa/renderer-independent-review.mjs --write',
    script: relative(repository, scriptPath),
    scriptSha256: sha256(await readFile(scriptPath)),
    report: relative(repository, reportPath),
    withoutWriteFlag: 'Prints the same complete JSON report to stdout.',
  },
  method: {
    execution: 'Node.js; esbuild bundles the actual TypeScript modules without writing a bundle.',
    instrumentation: 'An esbuild onLoad hook appends audit-only exports for the real drawActor function and directionalTravel WeakMap in memory. Repository source files are not changed.',
    fixture: 'Real createWarRts25dV243(W3-RTS02, DEFAULT_WAR_RULES_V6) initial state; first allied U07; facing projects to E; zoom 1.',
    stimulus: 'Controlled x/y, time, path, pause, reduced-motion and attack inputs. Position samples are test inputs, not a stepped gameplay simulation. The level-transition case supplies level 1 directly to updateDirectionalTravelV244.',
    observation: 'A fake Canvas Proxy captures drawImage source strings and numeric arguments. Other drawing calls are no-ops. Fake Image reports synchronous completion without PNG fetching or decoding.',
    stateCheck: 'Compares full serialized fixture state before and after each drawActor call; checks the distance-cache input is not mutated.',
    staticReview: 'Read renderer priority branches, session-reset call sites, warRtsUnitLevelV243 use, gallery pivot/reference-height handling, identity-family resolution, new manifests and existing targeted tests.',
    browserUsed: false,
    nativeCanvasUsed: false,
    rasterPixelsProduced: false,
    visualRenderValidated: false,
  },
  cases,
  summary: {
    cases: cases.length,
    passedCases: cases.filter(item => item.passed).length,
    failedCases: cases.filter(item => !item.passed).map(item => item.id),
    blockingFindings: passed ? [] : ['One or more captured cases failed, or reviewed files changed while the script ran.'],
  },
  staticFindings: [
    'Attack, stabilization, work, cargo and patient poses retain priority over directional walks.',
    'The renderer passes warRtsUnitLevelV243 into the distance cache; session reset deletes that cache.',
    'The gallery helper computes each frame placement from its pivot and local reference height before fitting the full sequence.',
    'V244 lateral entries specify the existing identity family, so their V236 walking entries remain eligible.',
  ],
  limits: [
    'This is not a browser test and not a native Canvas render. It proves recorded draw-call selection and arguments for the listed inputs only.',
    'Fake Image does not verify network requests, PNG existence, decoding, alpha compositing, texture memory, GPU upload, or asynchronous loading failures.',
    'No pixels are rendered; anatomy, visual alignment, occlusion, clipping, color, animation quality and perceptual fidelity are not certified by this report.',
    'Behavioral capture uses U07 facing E at zoom 1. Other roles, headings, zoom levels, complete scene rendering and native Canvas performance are outside this capture.',
    'The synthetic level case tests the cache reset contract. A real level traversal through the mission engine is not simulated.',
    'The whole drawRts25dV234 scene, requestAnimationFrame loop and React gallery are inspected statically where listed; they are not executed by this harness.',
    'Care/work/cargo priorities and gallery placement are static review findings, not dedicated dynamic cases in this script.',
    'Separate native Canvas render evidence belongs to the independently produced runtime-render-review.json and is not claimed here.',
  ],
};

if (process.argv.includes('--write')) {
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({
    report: relative(repository, reportPath),
    status: report.status,
    passedCases: report.summary.passedCases,
    cases: report.summary.cases,
    inspectedFiles: inspectedFiles.length,
    browserUsed: false,
    nativeCanvasUsed: false,
  }));
} else {
  console.log(JSON.stringify(report, null, 2));
}
if (!passed) process.exitCode = 1;

