/**
 * Reproducible, browser-free evidence of the actual V281 hunt renderer.
 * Uses an already installed skia-canvas; never installs dependencies.
 * Run: node scripts/qa-hunt-trophy-gestures-node-v281.mjs
 * Optional: HUNT_NODE_VISUAL_VIDEO=0 to omit the short ffmpeg demonstration.
 * The small DOM adapter handles canvases and image IO only. Production state,
 * admission, clocks, rig solving, image registration and painting stay intact.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { once } from 'node:events';
import { build, stop } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.env.HUNT_NODE_VISUAL_OUTPUT ?? resolve(root, 'production/hunt-feedback-v281/native-node-visual'));
const require = createRequire(import.meta.url);
const canvasModule = process.env.HUNT_NODE_CANVAS_MODULE ? require.resolve(process.env.HUNT_NODE_CANVAS_MODULE)
  : (() => { try { return require.resolve('skia-canvas'); }
    catch { return createRequire(require.resolve('@oai/artifact-tool')).resolve('skia-canvas'); } })();
let createCanvas;
const hash = data => createHash('sha256').update(data).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const origin = matrix => ({ x: matrix.e, y: matrix.f });
const sources = {}, assets = {}, imageErrors = [], runtimeWarnings = [];
let engineRoot = dirname(canvasModule);
while (!existsSync(resolve(engineRoot, 'package.json'))) engineRoot = dirname(engineRoot);
const enginePackage = JSON.parse(readFileSync(resolve(engineRoot, 'package.json'), 'utf8'));
const previous = existsSync(resolve(output, 'report.json')) ? JSON.parse(readFileSync(resolve(output, 'report.json'), 'utf8')) : null;
const report = {
  schemaVersion: 1, createdAt: new Date().toISOString(), status: 'building',
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  engine: { name: enginePackage.name, version: enginePackage.version, module: canvasModule, node: process.version,
    platform: process.platform, arch: process.arch, browser: false, gpu: false },
  scope: 'Eight controlled poses and an optional short timed demonstration of the native hunt renderer: quick/careful head cuts, lift and inspection, separate spine, forearm, and first flaying of the same raw body after real carrying and hanging.',
  instrumentation: 'QA-only exports of unchanged HuntCanvas functions and exposure of its renderer bank. The VM document/Image adapter supplies native Canvas 2D and verified repository image bytes. No production function, choreography, actor dimension or texture is replaced.',
  limits: ['Controlled scene with a classic native hunter and one colonial marine; not a complete played hunt.',
    'Node/Skia rasterization, filters and fonts may differ from Chromium. This is not a browser/UI acceptance result.',
    'The frames retain the production raw suspended-body fallback until the first flay finishes.',
    'Poses and measurements support inspection; they do not establish human artistic approval of every anatomy or variant.'],
  driverSha256: hash(readFileSync(fileURLToPath(import.meta.url))),
  referenceFixture: { path: 'tests/browser/hunt-trophy-gestures-v281.fixture.jsx',
    sha256: hash(readFileSync(resolve(root, 'tests/browser/hunt-trophy-gestures-v281.fixture.jsx'))) },
  sources, assets, imageErrors, runtimeWarnings, sheets: [], video: { status: 'not-attempted' },
  previousFailedAttempts: [...previous?.previousFailedAttempts ?? [], ...previous?.failure
    ? [{ createdAt: previous.createdAt, status: previous.status, message: previous.failure.message, bundleProduced: !!previous.bundle }]
    : []],
};
await mkdir(output, { recursive: true });
const saveReport = () => writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2));
await saveReport();

// Keep the public URL observable: native accessory registration and colour
// caches inspect image.src, while the decoder receives the exact asset bytes.
function nativeCanvasEnvironment() {
const canvasEngine = require(canvasModule);
const { Image: NativeImage, Path2D, ImageData, DOMMatrix } = canvasEngine;
createCanvas = (width, height) => { const canvas = new canvasEngine.Canvas(width, height); canvas.gpu = false; return canvas; };
const nativeSrc = Object.getOwnPropertyDescriptor(NativeImage.prototype, 'src');
const sourceNames = new WeakMap();
class RepositoryImage extends NativeImage {
  get naturalWidth() { return this.width; }
  get naturalHeight() { return this.height; }
  get src() { return sourceNames.get(this) ?? ''; }
  set src(value) {
    sourceNames.set(this, value);
    try {
      let bytes;
      if (typeof value !== 'string') bytes = value;
      else if (value.startsWith('data:')) {
        const [header, data] = value.split(',', 2);
        bytes = header.endsWith(';base64') ? Buffer.from(data, 'base64') : Buffer.from(decodeURIComponent(data));
        const key = 'data:' + hash(bytes);
        assets[key] = { bytes: bytes.length, sha256: hash(bytes), source: 'production-generated-data-url' };
      } else {
        assert.match(value, /^\/(?:game|assets)\//, 'Only repository asset URLs are allowed');
        assert.ok(!value.includes('..') && !value.includes('\\'));
        const local = resolve(root, 'public', '.' + value), gitName = 'HEAD:public' + value;
        bytes = existsSync(local) ? readFileSync(local) : execFileSync('git', ['show', gitName],
          { cwd: root, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
        const blob = execFileSync('git', ['rev-parse', gitName], { cwd: root, encoding: 'utf8' }).trim();
        assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), blob);
        assets[value] = { bytes: bytes.length, sha256: hash(bytes), gitBlob: blob,
          source: existsSync(local) ? 'workspace-verified-against-HEAD' : 'HEAD-blob-memory' };
      }
      nativeSrc.set.call(this, bytes);
    } catch (error) {
      imageErrors.push({ source: String(value), error: String(error) });
      queueMicrotask(() => this.onerror?.(error));
    }
  }
}
const document = {
  hidden: false, hasFocus: () => true,
  createElement(name) {
    assert.equal(name, 'canvas', 'The native visual path may create only canvases');
    const canvas = createCanvas(1, 1); canvas.style = {}; return canvas;
  },
};
const sandbox = { module: { exports: {} }, require, document, Image: RepositoryImage, HTMLImageElement: RepositoryImage,
  HTMLCanvasElement: canvasEngine.Canvas, Path2D, ImageData, DOMMatrix,
  navigator: { getGamepads: () => [] }, structuredClone, setTimeout, clearTimeout, queueMicrotask,
  performance, TextEncoder, TextDecoder, URL, console, Uint8ClampedArray };
sandbox.exports = sandbox.module.exports; sandbox.window = sandbox;
return { sandbox, RepositoryImage };
}
let native, renderer, bank, failure;

const entry = `
export { qaHuntGesturesV281 } from './app/game/HuntCanvas';
export { defaultSave } from './app/game/save';
export { MISSION_BY_ID } from './app/game/data';
export { startHuntRiteV77, riteOperationSecondsV77 } from './app/game/systems/ritesOfHuntV77';
export { transformPoint } from './app/game/hunterRig';
export { CANOPY_BACK_HAND_GRIP_V112 } from './app/game/systems/canopyGripPresentationV112';
export { huntSuspensionCableV271 } from './app/game/systems/huntSuspensionPresentationV271';
`;
try {
  // A single parser worker and earlier Go collection keep construction separate
  // from native image/Skia memory. These are QA process limits, not game changes.
  process.env.GOMAXPROCS ??= '1'; process.env.GOGC ??= '30'; process.env.GOMEMLIMIT ??= '192MiB';
  report.buildEnvironment = { GOMAXPROCS: process.env.GOMAXPROCS, GOGC: process.env.GOGC, GOMEMLIMIT: process.env.GOMEMLIMIT };
  let built = await build({ absWorkingDir: root, stdin: { contents: entry, resolveDir: root, sourcefile: 'qa-native-node-v281.ts', loader: 'ts' },
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'es2022', jsx: 'automatic', minify: true,
    external: ['react', 'react/jsx-runtime', 'react-dom'], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    plugins: [{ name: 'exact-native-exports-and-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        const extension = extname(args.path).slice(1); let contents = bytes.toString();
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const anchor = '    canvas,\n    maskOpticsCanvas,';
          assert.equal(contents.split(anchor).length, 2, 'The exact native renderer return must be unique');
          contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
          contents += '\nexport const qaHuntGesturesV281 = { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, currentHuntSuspensionV271, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77 };\n';
        }
        return { contents, loader: extension === 'css' ? 'empty' : extension };
      });
    } }, { name: 'case-sensitive-biomask-import', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }] });
  stop();
  const compiled = built.outputFiles[0].text;
  report.bundle = { bytes: Buffer.byteLength(compiled), sha256: hash(compiled), entrySha256: hash(entry) };
  const { sandbox, RepositoryImage } = nativeCanvasEnvironment();
  runInNewContext(compiled, sandbox, { filename: 'qa-native-node-v281.cjs' });
  built = null;
  const api = sandbox.module.exports; native = api.qaHuntGesturesV281;
  const save = api.defaultSave('2026-12-09T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const appearance = { ...save.appearance, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
  const mission = api.MISSION_BY_ID['jungle-vey'];
  const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
  report.appearance = plain(appearance); report.loadout = plain(loadout);
  report.status = 'loading-native-bank'; await saveReport();
  renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout }); bank = renderer.qaBank;
  for (const [name, path] of [
    ['flayedHumanV270', '/game/rituals/v270/flayed-human.png'],
    ['humanSkullV270', '/game/rituals/v270/human-skull.png'],
    ['spine', '/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp'],
    ['marine', '/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png'],
  ]) {
    const image = new RepositoryImage(); image.src = path; await image.decode();
    if (name === 'spine') bank.hunterTrophies['trophy-spine'] = image;
    else if (name === 'marine') bank.enemyV7['colonial-marine'] = image;
    else bank[name] = image;
  }
  report.nativeBank = { missing: plain(renderer.missingAssets), bodyParts: Object.values(bank.hunterBodyParts).filter(Boolean).length };
  assert.deepEqual(report.nativeBank.missing, []); assert.equal(report.nativeBank.bodyParts, 15);
  assert.deepEqual(imageErrors, []);
  const dt = 1 / 60;
  function prepare(scenario) {
    const game = native.makeGameState(mission, loadout, save.inventory, 'hunter', appearance, false, false, 7, save.exploration);
    const player = game.player;
    game.world = { ...game.world, floorY: 624, platforms: [], covers: [], hazards: [], climbables: scenario.suspended ? [
      { id: 'qa-native-node-tree', x: 1000, y: 248, width: 132, height: 376, kind: 'tree', routeId: 'canopy',
        climbSpeedMultiplier: 1, staminaPerSecond: 3, dismounts: [] },
    ] : [] };
    Object.assign(player, { x: 1100, y: 624 - player.height, previousY: 624 - player.height,
      grounded: true, climbing: false, velocityX: 0, velocityY: 0, facing: scenario.facing ?? 1,
      health: player.maxHealth, maskOn: false });
    const enemy = native.makeEnemy('qa-gesture-body', 'colonial-marine', mission.id, 1120, game.world.width, 80, 10, 0, 1, 1);
    Object.assign(enemy, { x: player.x + player.width / 2 + player.facing * 30 - enemy.width / 2,
      y: 624 - enemy.height, health: 80, maxHealth: 80, scanned: true });
    game.enemies = [enemy]; game.elapsed = 1; game.phase = 'tracking';
    game.insertion.patrolIds = []; game.insertion.alertedIds = []; game.insertion.companions = [];
    native.damageEnemy(game, mission, enemy, 80, 'melee');
    const history = [];
    function tick(delta = dt) { game.elapsed += delta; native.updateHuntRitesV77(game, delta); }
    function start(action, method) {
      const support = native.riteRuntimeOptionsV112(game).supports[0];
      const result = api.startHuntRiteV77(game.huntRites, enemy.id, action, native.riteContextV77(game),
        { ...(method ? { methodV281: method } : {}), ...(action === 'hang' ? { supportId: support?.id } : {}) });
      history.push({ action, method, accepted: result.accepted, message: result.message, elapsed: game.elapsed });
      assert.equal(result.accepted, true, `${scenario.title}: ${action}: ${result.message}`);
      game.huntRites = result.state; game.riteOperationDamageStart = game.damageTaken;
      native.syncCarcassTransportV112(game);
    }
    function complete(action, method) {
      start(action, method);
      for (let count = 0; count < 1200 && game.huntRites.operation; count++) tick();
      assert.equal(game.huntRites.operation, null, 'Native prerequisite finished');
      assert.ok(game.huntRites.completedEventIds.includes(action + ':' + enemy.id) || action === 'carry');
    }
    if (scenario.suspended) {
      complete('carry'); complete('hang');
      assert.equal(game.huntRites.corpses[0].flayed, false, 'The first flay starts on the same raw suspended body');
    } else if (scenario.action !== 'flay') complete('flay', 'careful');
    const standing = native.solvePlayerRigFrame({ ...game, elapsed: 0 }, player, undefined, undefined, appearance);
    start(scenario.action, scenario.method);
    const startedAt = game.elapsed;
    const baseDuration = api.riteOperationSecondsV77(scenario.action, enemy.archetype);
    const sample = native.currentHuntFieldWorkV112(game);
    assert.ok(sample, 'Native field work is active');
    game.goreParticles = []; game.particles = [];
    return { scenario, game, player, enemy, standing, history, tick, baseDuration, startedAt,
      duration: sample.duration, method: sample.methodV281, technique: sample.techniqueV281 };
  }
  function advanceTo(f, fraction) {
    for (let count = 0; count < 1200 && f.game.huntRites.operation; count++) {
      if (f.game.huntRites.operation.elapsed / f.baseDuration >= fraction - 1e-8) return;
      f.tick();
    }
    assert.fail(`${f.scenario.title}: native work ended before the requested pose`);
  }
  function observedContext(context, draws) {
    return new Proxy(context, {
      get(target, key) {
        const value = Reflect.get(target, key, target);
        if (key === 'drawImage') return (...args) => { draws.push(args[0]); return Reflect.apply(value, target, args); };
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, key, value) { return Reflect.set(target, key, value, target); },
    });
  }
  function drawScene(context, f, box) {
    const { game, player, scenario } = f;
    const before = JSON.stringify(game.huntRites), draws = [], observed = observedContext(context, draws);
    const nativeFrame = native.solvePlayerRigFrame(game, player, undefined, undefined, appearance, false, true);
    const work = native.currentHuntFieldWorkV112(game);
    context.save(); context.beginPath(); context.rect(box.x, box.y, box.width, box.height); context.clip();
    const scale = scenario.suspended ? 1.38 : 1.95;
    context.translate(box.x + box.width * (player.facing > 0 ? .43 : .65), box.y + box.height - 4);
    context.scale(scale, scale); context.translate(-player.x - player.width / 2, -player.y - player.height);
    context.strokeStyle = '#4d6651'; context.lineWidth = .55; context.beginPath();
    context.moveTo(player.x - 55, player.y + player.height); context.lineTo(player.x + player.width + 75, player.y + player.height); context.stroke();
    native.drawHuntRiteCorpsesV77(observed, game, bank, 'rear');
    native.drawHunterLayered(observed, game, loadout, appearance, bank, 1, false);
    native.drawHuntRiteCorpsesV77(observed, game, bank, 'front');
    context.restore();
    assert.equal(JSON.stringify(game.huntRites), before, 'Rendering does not change the actual rite ledger');
    const rearPalm = api.transformPoint(nativeFrame.bones.handBack, api.CANOPY_BACK_HAND_GRIP_V112);
    return { frame: nativeFrame, work, draws, rearPalm };
  }
  function evidence(f, painted, pixels) {
    const { game, player, enemy, standing, history } = f;
    const { frame, work, draws, rearPalm } = painted;
    const result = {
      ...f.scenario, elapsed: game.elapsed, operationSeconds: game.elapsed - f.startedAt,
      phase: work?.phaseV281, progress: work?.progress, duration: work?.duration, technique: work?.techniqueV281,
      bodyPose: work?.bodyPoseV281, playerSize: { width: player.width, height: player.height },
      enemySize: { width: enemy.width, height: enemy.height },
      playerPosition: { x: player.x, y: player.y, facing: player.facing },
      hand: plain(frame.anchors.handGrip), rearPalm, incisionPoint: work?.incisionPoint,
      gripError: work ? gap(frame.anchors.handGrip, work.frontGripTargetV281) : null,
      braceError: work ? gap(rearPalm, work.bracePoint) : null, braceWeight: work?.braceWeight,
      contact: work?.contact, heldPart: work?.heldPartV281, releaseProgress: work?.releaseProgress,
      footDrift: Math.max(...['footFront', 'footBack'].map(foot => gap(origin(frame.bones[foot]), origin(standing.bones[foot])))),
      bodyCount: game.huntRites.corpses.length, enemyCount: game.enemies.length,
      corpse: plain(game.huntRites.corpses[0]), operation: plain(game.huntRites.operation),
      receipts: plain(game.huntRites.completedEventIds), specimens: plain(game.huntRites.specimensV112), history,
      nativeBodyPaints: draws.filter(image => Object.values(bank.hunterBodyParts).includes(image)).length,
      skullPaints: draws.filter(image => image === bank.humanSkullV270).length,
      spinePaints: draws.filter(image => image === bank.hunterTrophies['trophy-spine']).length,
      bodyArtPaints: draws.filter(image => image === bank.flayedHumanV270).length,
      pixelSha256: hash(pixels),
    };
    assert.equal(result.enemySize.width, 66); assert.equal(result.enemySize.height, 96);
    assert.equal(result.bodyCount, 1); assert.equal(result.enemyCount, 1); assert.ok(result.nativeBodyPaints >= 15);
    assert.ok(result.footDrift < 1e-6, 'The native soles stay planted');
    assert.equal(result.operation.action, f.scenario.action); assert.equal(result.operation.methodV281, f.scenario.method);
    assert.equal(result.phase, f.scenario.expectedPhase);
    if (result.gripError > 1e-5) runtimeWarnings.push({ scene: f.scenario.id, kind: 'front-grip-error', units: result.gripError });
    if (result.braceWeight > .5 && result.braceError > 1e-5)
      runtimeWarnings.push({ scene: f.scenario.id, kind: 'support-hand-fallback', units: result.braceError });
    if (f.scenario.suspended) {
      assert.ok(result.corpse.supportId); assert.equal(result.corpse.flayed, false);
      assert.ok(result.receipts.includes('hang:' + enemy.id));
    }
    return result;
  }
  const sheets = [
    { file: '01-head-methods-native.png', title: 'V281 · TÊTE — COUPE, LEVÉE ET TENUE', scenes: [
      { id: 'head-quick-cut', action: 'harvest-head', method: 'quick', progress: .23, expectedPhase: 'cut', title: 'TÊTE · RAPIDE · COUPE' },
      { id: 'head-careful-cut', action: 'harvest-head', method: 'careful', progress: .23, expectedPhase: 'cut', title: 'TÊTE · SOIGNÉ · COUPE' },
      { id: 'head-quick-lift', action: 'harvest-head', method: 'quick', progress: .64, expectedPhase: 'lift', title: 'TÊTE · RAPIDE · LEVÉE' },
      { id: 'head-careful-inspect', action: 'harvest-head', method: 'careful', progress: .915, expectedPhase: 'inspect', title: 'TÊTE · SOIGNÉ · TENUE' },
    ] },
    { file: '02-parts-and-suspended-flay-native.png', title: 'V281 · PIÈCES DISTINCTES ET TRAVAIL SUSPENDU', scenes: [
      { id: 'spine-quick-lift', action: 'harvest-spine', method: 'quick', progress: .64, expectedPhase: 'lift', title: 'COLONNE · RAPIDE · LEVÉE' },
      { id: 'spine-careful-inspect', action: 'harvest-spine', method: 'careful', progress: .915, expectedPhase: 'inspect', title: 'COLONNE · SOIGNÉ · TENUE' },
      { id: 'limb-careful-inspect', action: 'harvest-limb', method: 'careful', progress: .915, expectedPhase: 'inspect', title: 'AVANT-BRAS · SOIGNÉ · TENUE' },
      { id: 'suspended-careful-flay', action: 'flay', method: 'careful', progress: .23, expectedPhase: 'cut', suspended: true, title: 'DÉPEÇAGE · SUSPENDU · SOIGNÉ' },
    ] },
  ];
  report.status = 'rendering-native-sheets'; await saveReport();
  for (const sheet of sheets) {
    const canvas = createCanvas(940, 716), context = canvas.getContext('2d');
    context.fillStyle = '#09110f'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#efe7d4'; context.font = 'bold 19px sans-serif'; context.fillText(sheet.title, 16, 29);
    context.fillStyle = '#b7c1af'; context.font = '12px sans-serif';
    context.fillText('Rendu natif Node · admission et horloge du jeu · textures HEAD · aucune scène jouée ni validation navigateur', 16, 50);
    const samples = [];
    for (const [index, scenario] of sheet.scenes.entries()) {
      const f = prepare(scenario); advanceTo(f, scenario.progress);
      const x = 12 + index % 2 * 464, y = 65 + Math.floor(index / 2) * 322, width = 452, height = 310;
      context.fillStyle = '#15231d'; context.fillRect(x, y, width, height);
      context.fillStyle = '#eee3c5'; context.font = 'bold 14px sans-serif'; context.fillText(scenario.title, x + 12, y + 22);
      const box = { x: x + 6, y: y + 30, width: width - 12, height: height - 72 };
      const painted = drawScene(context, f, box), work = painted.work;
      context.fillStyle = '#b7c1af'; context.font = '11px sans-serif';
      context.fillText(`${Math.round(work.progress * 100)} % · ${work.phaseV281} · ${work.duration.toFixed(2)} s · ${work.techniqueV281}`, x + 12, y + height - 23);
      context.fillText(scenario.suspended ? 'Même corps brut porté puis suspendu ; premier dépeçage en cours.'
        : 'Marine 66 × 96 · proportions du rig et état de prélèvement conservés.', x + 12, y + height - 8);
      samples.push(evidence(f, painted, context.getImageData(box.x, box.y, box.width, box.height).data));
    }
    const png = await canvas.toBuffer('png'); await writeFile(resolve(output, sheet.file), png);
    report.sheets.push({ file: sheet.file, width: canvas.width, height: canvas.height, bytes: png.length, sha256: hash(png), samples });
    await saveReport(); console.log('SHEET', sheet.file, samples.length, 'native samples', png.length, 'bytes');
  }
  report.memoryAfterSheets = process.memoryUsage();
  if (process.env.HUNT_NODE_VISUAL_VIDEO === '0') report.video = { status: 'omitted-by-option' };
  else {
    let encoders = '';
    try { encoders = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
    catch { report.video = { status: 'skipped-no-existing-ffmpeg' }; }
    if (encoders.includes('libx264')) {
      report.status = 'rendering-timed-demonstration'; await saveReport();
      const fps = 12, width = 752, height = 370, seconds = 7;
      const file = '03-head-quick-careful-native.mp4';
      const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`,
        '-r', String(fps), '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '1', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', resolve(output, file)];
      const encoder = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
      let stderr = ''; encoder.stderr.on('data', chunk => { stderr += chunk.toString(); });
      const canvas = createCanvas(width, height), context = canvas.getContext('2d');
      const pair = ['quick', 'careful'].map(method => prepare({ action: 'harvest-head', method, title: method, facing: 1 }));
      const completions = [], frameStates = [];
      for (let frameIndex = 0; frameIndex < seconds * fps; frameIndex++) {
        const elapsed = frameIndex / fps;
        for (const f of pair) {
          while (f.game.elapsed - f.startedAt < elapsed - 1e-8) f.tick(Math.min(dt, elapsed - (f.game.elapsed - f.startedAt)));
          if (!f.game.huntRites.operation && !completions.some(entry => entry.method === f.method))
            completions.push({ method: f.method, elapsed, specimens: plain(f.game.huntRites.specimensV112), receipts: plain(f.game.huntRites.completedEventIds) });
        }
        context.fillStyle = '#09110f'; context.fillRect(0, 0, width, height);
        context.fillStyle = '#efe7d4'; context.font = 'bold 18px sans-serif'; context.fillText('V281 · TÊTE · MÊME TEMPS ÉCOULÉ', 14, 26);
        context.fillStyle = '#b7c1af'; context.font = '11px sans-serif'; context.fillText(`Horloge réelle : ${elapsed.toFixed(2)} s · rendu natif Node · 12 images/s`, 14, 46);
        const states = [];
        for (const [index, f] of pair.entries()) {
          const x = 10 + index * 376;
          context.fillStyle = '#15231d'; context.fillRect(x, 58, 366, 302);
          context.fillStyle = '#eee3c5'; context.font = 'bold 14px sans-serif'; context.fillText(f.method === 'quick' ? 'RAPIDE' : 'SOIGNÉ', x + 10, 80);
          const painted = drawScene(context, f, { x: x + 3, y: 86, width: 360, height: 238 });
          const work = painted.work;
          context.fillStyle = '#b7c1af'; context.font = '11px sans-serif';
          context.fillText(work ? `${Math.round(work.progress * 100)} % · ${work.phaseV281} · durée ${f.duration.toFixed(2)} s`
            : 'Terminé · même pièce brute enregistrée dans le sac', x + 10, 347);
          states.push({ method: f.method, phase: work?.phaseV281 ?? 'completed', progress: work?.progress ?? 1,
            corpseId: f.game.huntRites.corpses[0].id, specimenCount: f.game.huntRites.specimensV112.length });
        }
        frameStates.push({ elapsed, states });
        if (!encoder.stdin.write(Buffer.from(context.getImageData(0, 0, width, height).data))) await once(encoder.stdin, 'drain');
      }
      encoder.stdin.end();
      const [code] = await once(encoder, 'close'); assert.equal(code, 0, stderr);
      const bytes = readFileSync(resolve(output, file));
      report.video = { status: 'pass', file, bytes: bytes.length, sha256: hash(bytes), width, height, fps, seconds,
        encoder: 'existing ffmpeg/libx264, one thread', args: args.slice(0, -1),
        clock: 'Both scenes step the actual updateHuntRitesV77 with dt <= 1/60 at the same elapsed time; no progress values are assigned.',
        durations: pair.map(f => ({ method: f.method, seconds: f.duration, technique: f.technique })), completions, frames: frameStates };
      assert.equal(completions.length, 2); console.log('VIDEO', file, bytes.length, 'bytes');
    } else if (encoders) report.video = { status: 'skipped-no-existing-libx264' };
  }
  assert.deepEqual(imageErrors, []);
  report.memoryAtCompletion = process.memoryUsage(); report.status = 'pass';
  report.observation = 'Automated native rendering and measurements completed; inspect the saved images before making an artistic claim.';
} catch (error) {
  failure = error; report.status = report.sheets.length ? 'partial' : 'fail';
  report.failure = { message: String(error), stack: error?.stack };
} finally {
  stop(); renderer?.dispose?.(); await saveReport(); console.log('REPORT', resolve(output, 'report.json'));
}
if (failure) throw failure;
