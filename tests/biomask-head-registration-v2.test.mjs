import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import sharp from 'sharp';
import registration from '../app/game/data/hunterHeadDistinctRegistrationV1.json' with { type: 'json' };
import sockets from '../app/game/data/biomaskSocket.json' with { type: 'json' };

const bundle = await build({
  stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export { MASK_OPTIONS } from './app/game/hunterLookOptions.ts';
export { hunterHeadArtV62 } from './app/game/hunterHeadArtV62.ts';
export { hunterMaskRigPlacement, hunterMaskFitV1 } from './app/game/hunterVisuals.ts';
export { hunterLaserEmitter } from './app/game/hunterLaserOptics.ts';
export { solveHunterRig, relativeBoneMatrix, multiplyAffine, transformPoint } from './app/game/hunterRig.ts';
export { DEFAULT_BIOMASK_FIT_V1 } from './app/game/biomaskFitProfilesV1.ts';
` },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const near = (a, b, label, tolerance = .00001) => assert.ok(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });

test('new socket width and height derive separately from visible iris spacing and cranial height', async () => {
  const classic = m.hunterHeadArtV62('classic').placement;
  const classicEyeDistance = Math.hypot((.785 - .596) * classic.width, (.522 - .506) * classic.height);
  const classicEyeToCrown = (((.506 + .522) / 2) * 1254 - 84) * classic.height / 1254;
  for (const morph of ['young', 'huntress']) {
    const row = registration[morph], art = m.hunterHeadArtV62(morph);
    const { data, info } = await sharp('public' + row.source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let crown = info.height;
    for (let y = 0; y < info.height && crown === info.height; y++)
      for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 16) { crown = y; break; }
    const [left, right] = [row.sourceLandmarks.leftEye, row.sourceLandmarks.rightEye];
    const [x, y, scaleX, scaleY] = sockets.reference[morph];
    near(x, art.placement.x + (left[0] + right[0]) / 2 * art.placement.width / info.width, morph + '/eye-x');
    near(y, art.placement.y + (left[1] + right[1]) / 2 * art.placement.height / info.height, morph + '/eye-y');
    near(scaleX, Math.hypot((right[0] - left[0]) * art.placement.width / info.width,
      (right[1] - left[1]) * art.placement.height / info.height) / classicEyeDistance, morph + '/width');
    near(scaleY, ((left[1] + right[1]) / 2 - crown) * art.placement.height / info.height / classicEyeToCrown, morph + '/height');
    assert.ok(scaleY > scaleX, 'The narrower face must not also shorten its taller cranium.');
  }
});

test('all native mask laser housings retain their local artwork coordinates under independent head scales', () => {
  const masks = m.MASK_OPTIONS.filter(row => row.id);
  assert.ok(masks.length >= 475);
  for (const { id } of masks) {
    const source = m.hunterMaskRigPlacement(id, 'classic', 'reference');
    const sourcePorts = m.hunterLaserEmitter(bind, id, 'classic', 'reference');
    for (const morph of ['young', 'huntress']) {
      const target = m.hunterMaskRigPlacement(id, morph, 'reference');
      const appearance = { biomaskId: id, bodyMorphId: morph, headStyleId: 'reference' };
      const key = m.hunterMaskFitV1(appearance).key;
      appearance.biomaskFitsV1 = { [key]: { ...m.DEFAULT_BIOMASK_FIT_V1, offsetX: 4, offsetY: -3,
        scaleX: 1.08, scaleY: .93, rotationDeg: 7, pivotU: .3, pivotV: .6 } };
      const local = m.hunterMaskFitV1(appearance).matrix;
      for (const facing of [-1, 1]) {
        const frame = m.solveHunterRig({ pose: 'jump', phase: .63, facing });
        const world = m.multiplyAffine(m.relativeBoneMatrix(frame, bind, 'head'), local);
        const ports = m.hunterLaserEmitter(frame, id, morph, 'reference', appearance.biomaskFitsV1);
        for (let i = 0; i < ports.length; i++) {
          const point = m.transformPoint(world, {
            x: target.x + (sourcePorts[i].x - source.x) / source.width * target.width,
            y: target.y + (sourcePorts[i].y - source.y) / source.height * target.height,
          });
          near(ports[i].x, point.x, id + '/' + morph + '/laser-x');
          near(ports[i].y, point.y, id + '/' + morph + '/laser-y');
        }
      }
    }
  }
});

test('older head registrations keep the three-value uniform scaling contract', () => {
  for (const morph of ['classic', 'elder', 'super', 'feral']) assert.equal(sockets.reference[morph].length, 3);
  for (const socket of Object.values(sockets.clan)) assert.equal(socket.length, 3);
});
