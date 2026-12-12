import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const modules = homeworldSceneSsrV78();
const { reserveCaptureDefinitionV2 } = modules.load('app/game/systems/reserveCaptureCatalogueV2.ts');
const { preloadReserveHuntArtV5 } = modules.load('app/game/systems/reserveHuntArtCanvasV5.ts');
const { reserveHuntArtRequiredSourceV5 } = modules.load('app/game/systems/reserveHuntArtPresentationV5.ts');
const filename = 'app/game/HuntCanvas.tsx';
const ast = ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const blocks = [];
function visit(node) {
  if (ts.isIfStatement(node)) blocks.push(node);
  ts.forEachChild(node, visit);
}
visit(ast);
const loading = blocks.filter(node => node.expression.getText(ast) === 'game.reserveCaptureV2'
  && node.thenStatement.getText(ast).includes('loadTasks.push(preloadReserveHuntArtV5'));
const gates = blocks.filter(node => node.expression.getText(ast) === 'game.reserveCaptureV2 && !assets.reserveCaptureArtV2');
assert.equal(loading.length, 1, 'execute the unique production capture loader');
assert.equal(gates.length, 1, 'execute the unique production required-body gate');
const compile = node => ts.transpileModule(node.getText(ast), { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
} }).outputText;
// Execute the actual production callback and missing-body gate, including
// their chosen identity. Only external image completion is controlled here;
// the browser recipe separately verifies mounting, rendering and gameplay.
const executeLoading = new Function('game', 'assets', 'loadTasks', 'loadImage', 'alive',
  'reserveCaptureDefinitionV2', 'preloadReserveHuntArtV5', 'reserveHuntArtRequiredSourceV5', compile(loading[0]));
const executeGate = new Function('game', 'assets', 'missing', 'reserveCaptureDefinitionV2',
  'reserveHuntArtRequiredSourceV5', compile(gates[0]));
const image = () => ({ complete: true, naturalWidth: 177, naturalHeight: 85 });
function bootstrap(source, definitionId, loadImage) {
  const game = { reserveCaptureV2: { config: { profileSource: source, profileDefinitionId: definitionId } } };
  const assets = { enemyV7: {}, enemyV8: {} }, loadTasks = [];
  executeLoading(game, assets, loadTasks, loadImage, true, reserveCaptureDefinitionV2,
    preloadReserveHuntArtV5, reserveHuntArtRequiredSourceV5);
  return { assets, ready: Promise.all(loadTasks), missing() {
    const missing = [];
    executeGate(game, assets, missing, reserveCaptureDefinitionV2, reserveHuntArtRequiredSourceV5);
    return missing;
  } };
}

test('real HuntCanvas loader opens its required-body gate while both Isles PNGs are delayed', async () => {
  const pending = new Map(), profile = reserveCaptureDefinitionV2('isles-fauna-v1', 'jaguar');
  const required = reserveHuntArtRequiredSourceV5(profile), fallbackImage = image();
  const boot = bootstrap(profile.source, profile.definitionId, src => new Promise(resolve => pending.set(src, resolve)));
  await Promise.resolve();
  assert.equal(pending.size, 3);
  pending.get(required)(fallbackImage);
  await boot.ready;
  assert.strictEqual(boot.assets.reserveCaptureArtV2, fallbackImage);
  assert.deepEqual(boot.missing(), []);
  assert.equal(boot.assets.reserveCaptureFramesV5[profile.art.src], undefined);
  for (const [src, complete] of pending) if (src !== required) complete(image());
  await new Promise(resolve => setImmediate(resolve));
  assert.strictEqual(boot.assets.reserveCaptureArtV2, fallbackImage, 'optional completion does not replace the required source slot');
  assert(boot.assets.reserveCaptureFramesV5[profile.art.src]);
});

test('real HuntCanvas gate identifies an unavailable required fallback, never an optional PNG', async () => {
  const profile = reserveCaptureDefinitionV2('isles-fauna-v1', 'jaguar');
  const required = reserveHuntArtRequiredSourceV5(profile);
  const boot = bootstrap(profile.source, profile.definitionId, async src => src === required ? null : image());
  await boot.ready;
  assert.deepEqual(boot.missing(), [required]);
  assert.notEqual(required, profile.art.src);
});

test('legacy ecology and V7 source slots keep their original required image contract', async () => {
  for (const [source, id, bank] of [['hunt-legacy-v7', 'colonial-marine', 'enemyV7'],
    ['hunt-ecology-v8', 'nivalis-k--cryostalker-alpha-spawn', 'enemyV8']]) {
    const profile = reserveCaptureDefinitionV2(source, id), original = image();
    assert.equal(reserveHuntArtRequiredSourceV5(profile), profile.art.src);
    const boot = bootstrap(source, id, async src => src === profile.art.src ? original : image());
    await boot.ready;
    assert.strictEqual(boot.assets.reserveCaptureArtV2, original);
    assert.strictEqual(boot.assets[bank][id], original);
    assert.deepEqual(boot.missing(), []);
  }
});
