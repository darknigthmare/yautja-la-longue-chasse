import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const { createCanvas, Image, DOMMatrix } = require('@napi-rs/canvas');
const root = process.cwd(), out = path.join(root, 'art-source/clan-war-v244/qa');
await fs.mkdir(out, { recursive: true });
const imageFailures = [];
const pendingImages = new Set();
const decoderCompatibility = new Set();
// The native review decoder mistakes embedded C2PA SVG thumbnails for SVG
// files. Omit only that ancillary chunk in memory; source files and their
// compressed image pixels remain untouched. Browser rendering is not changed.
function nativePngBytes(bytes, src) {
  if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return bytes;
  const chunks = [bytes.subarray(0, 8)];
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset), end = offset + length + 12;
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (type !== 'caBX') chunks.push(bytes.subarray(offset, end));
    else decoderCompatibility.add(src);
    offset = end;
  }
  return Buffer.concat(chunks);
}
class LocalImage extends Image {
  set src(value) {
    this.runtimePath = value;
    this.readyForReview = false;
    const originalError = this.onerror;
    const promise = new Promise(resolve => {
      const fail = error => {
        imageFailures.push({ src: value, error: String(error.message ?? error) });
        originalError?.(error); resolve();
      };
      this.onerror = fail;
      this.onload = () => { this.decode().then(() => { this.readyForReview = true; resolve(); }, fail); };
      try { super.src = nativePngBytes(readFileSync(path.join(root, 'public', value)), value); }
      catch (error) { fail(error); }
    });
    pendingImages.add(promise);
    promise.finally(() => pendingImages.delete(promise));
  }
  get src() { return this.runtimePath; }
  get complete() { return this.readyForReview === true; }
}
globalThis.Image = LocalImage;
globalThis.DOMMatrix = DOMMatrix;
globalThis.document = { createElement: tag => {
  if (tag !== 'canvas') throw new Error('Unsupported DOM element: ' + tag);
  return createCanvas(1, 1);
} };

const bundle = await build({ stdin: { contents: [
  "export * from './app/game/clanWarRts25dRendererV234';",
  "export * from './app/game/systems/clanWarRtsIceMissionsV243';",
  "export {DEFAULT_WAR_RULES_V6 as rules} from './app/game/systems/clanWarBibleV6';",
].join('\n'), resolveDir: root }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent' });
const bundleDir = await fs.mkdtemp(path.join(tmpdir(), 'clanwars-v244-review-'));
const bundlePath = path.join(bundleDir, 'runtime.mjs');
await fs.writeFile(bundlePath, bundle.outputFiles[0].text);
const api = await import(pathToFileURL(bundlePath).href);
let state = api.createWarRts25dV243('W3-RTS02', api.rules);
const leader = state.units.find(unit => unit.side === 'ally' && unit.unitId === 'W3-U07');
assert.ok(leader, 'The native mission starts with a spearman');
const canvas = createCanvas(1440, 900), ctx = canvas.getContext('2d');
const drawn = new Set(), originalDrawImage = ctx.drawImage.bind(ctx);
ctx.drawImage = (image, ...args) => { if (image.runtimePath) drawn.add(image.runtimePath); return originalDrawImage(image, ...args); };
const render = {
  camera: { x: leader.x + 120, y: leader.y - 80, zoom: 2, level: 0 },
  viewport: { width: 1440, height: 900 }, selected: new Set([leader.id]),
  drag: null, pointer: null, attackMove: false, reducedMotion: false,
};
async function drawReady() {
  for (let pass = 0; pass < 8; pass++) {
    drawn.clear(); api.drawRts25dV234(ctx, state, render);
    if (!pendingImages.size) return;
    await Promise.all([...pendingImages]);
  }
  throw new Error('Review images did not settle');
}
await drawReady();
await fs.writeFile(path.join(out, 'rts-native-idle.png'), canvas.toBuffer('image/png'));
const issued = api.commandWarRts25dV243(state, { kind: 'move', unitIds: [leader.id], point: { x: leader.x + 140, y: leader.y - 100 } });
assert.equal(issued.accepted, true, issued.message);
state = issued.state;
const start = { x: leader.x, y: leader.y };
const samples = [];
for (let frame = 0; frame < 20; frame++) {
  state = api.stepWarRts25dV243(state, .1);
  await drawReady();
  const actor = state.units.find(unit => unit.id === leader.id);
  const sprites = [...drawn].filter(src => src.includes('/v244/directions/u07/'));
  samples.push({ time: state.time, x: actor.x, y: actor.y, facing: actor.facing, sprites });
  if (frame === 5 || frame === 11) await fs.writeFile(path.join(out, `rts-native-walk-${frame}.png`), canvas.toBuffer('image/png'));
}
assert.ok(samples.some(sample => Math.hypot(sample.x - start.x, sample.y - start.y) > 10), 'The native command physically moved the actor');
const usedWalkFrames = [...new Set(samples.flatMap(sample => sample.sprites))];
assert.ok(usedWalkFrames.length >= 2, 'The real renderer selects different V244 gait frames while moving');
const stopped = api.commandWarRts25dV243(state, { kind: 'hold', unitIds: [leader.id] });
assert.equal(stopped.accepted, true, stopped.message);
state = api.stepWarRts25dV243(stopped.state, .1);
await drawReady();
const stoppedFrames = [...drawn].filter(src => src.includes('/v244/directions/u07/'));
assert.equal(stoppedFrames.length, 0, 'Stopping uses a stationary view instead of walking in place');
await fs.writeFile(path.join(out, 'rts-native-stopped.png'), canvas.toBuffer('image/png'));
const proof = {
  schema: 'clan-war-native-canvas-review.v244',
  renderer: 'app/game/clanWarRts25dRendererV234.ts',
  runtime: '@napi-rs/canvas', browserUsed: false, domEventsTested: false,
  nodeVersion: process.version,
  generatedAt: new Date().toISOString(),
  scope: 'Actual RTS mission, command handlers, simulation and Canvas renderer. No browser interaction or full production build is asserted.',
  mission: 'W3-RTS02', actorId: leader.id, role: leader.unitId,
  commandAccepted: issued.accepted, samples, usedWalkFrames, stoppedFrames,
  imageFailures: [...new Map(imageFailures.map(item => [item.src, item])).values()],
  decoderCompatibility: { inMemoryC2paChunkOmission: [...decoderCompatibility], sourceFilesModified: false, compressedPixelDataModified: false },
  reviewedFiles: Object.fromEntries(await Promise.all([
    'app/game/clanWarRts25dRendererV234.ts', 'app/game/systems/clanWarDirectionalArtV236.ts',
    'app/game/data/clanWarDirectionalMotionV244.json',
  ].map(async file => [file, createHash('sha256').update(await fs.readFile(file)).digest('hex')]))),
};
await fs.writeFile(path.join(out, 'runtime-render-review.json'), JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify({ mission: proof.mission, samples: samples.length, usedWalkFrames, stoppedFrames, imageFailures: proof.imageFailures.length }));
await fs.rm(bundleDir, { recursive: true });
