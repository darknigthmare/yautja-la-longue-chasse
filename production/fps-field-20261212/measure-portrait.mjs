/** Compare the same 101-sample horizontal pans in the baseline and the working tree. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';

const root = fileURLToPath(new URL('../../', import.meta.url));
const json = bytes => JSON.parse(bytes.toString());
const { sourceCommit } = json(readFileSync(new URL('generated-assets.json', import.meta.url)));
assert.match(sourceCommit, /^[a-f0-9]{40}$/);
const files = ['app/game/fps/fpsReferenceViewmodelsV1.ts', 'app/game/data/fpsReferenceViewmodelsV1.json'];
async function runtime(ref) {
  const [code, data] = files.map(file => ref
    ? execFileSync('git', ['show', ref + ':' + file], { cwd: root }).toString()
    : readFileSync(root + file, 'utf8'));
  const entry = stripTypeScriptTypes(code).replace('import data from "../data/fpsReferenceViewmodelsV1.json";', 'const data=' + data + ';');
  return import('data:text/javascript;base64,' + Buffer.from(entry).toString('base64'));
}
const formats = [[320, 520], [390, 608], [390, 844], [375, 896], [360, 900]];
const rows = [.39, .44, .5, .56];
const body = { x: .5, y: .44 };
function measure(renderer, poses) {
  let samples = 0, unresolved = 0, degrees = 0, pixels = 0, zoom = 0;
  for (const pose of poses) for (const [width, height] of formats) for (const y of rows) {
    const focal = width * .75 / (2 * Math.tan(55 * Math.PI / 360));
    const input = { family: pose.family, state: pose.states[0], visualIds: pose.visualIds, held: true };
    let previous;
    for (let step = 0; step <= 100; step++) {
      const aim = { x: .28 + .44 * (step / 100), y };
      const frame = renderer.layoutFpsReferenceViewmodelV1(pose, input, { width, height, focal }, aim, body, 0);
      samples++;
      if (frame.framingStatus !== 'ready') {
        unresolved++;
        previous = null;
        continue;
      }
      if (previous) {
        degrees = Math.max(degrees, Math.abs(frame.transform.rotationRadians - previous.transform.rotationRadians) * 180 / Math.PI);
        zoom = Math.max(zoom, Math.abs(frame.transform.scale / previous.transform.scale - 1) * 100);
        for (const side of ['left', 'right']) {
          const a = previous.hands[side].grip, b = frame.hands[side].grip;
          pixels = Math.max(pixels, focal * Math.hypot(a.x / a.z - b.x / b.z, a.y / a.z - b.y / b.z));
        }
      }
      previous = frame;
    }
  }
  const round = x => Math.round(x * 1000) / 1000;
  return { poses: poses.length, samples, unresolved, maxRollDegrees: round(degrees),
    maxHandStepPixels: round(pixels), maxScaleChangePercent: round(zoom) };
}
const before = await runtime(sourceCommit), after = await runtime();
const aligned = renderer => renderer.FPS_REFERENCE_VIEWMODEL_ART_V1.filter(pose => pose.sourceBore);
const original = aligned(before), current = aligned(after);
assert.deepEqual(current.slice(0, original.length), original);
const result = { sourceCommit, formats, rows, x: [.28, .72], intervals: 100,
  before: measure(before, original), after: measure(after, original), all: measure(after, current) };
console.log(JSON.stringify(result, null, 2));
