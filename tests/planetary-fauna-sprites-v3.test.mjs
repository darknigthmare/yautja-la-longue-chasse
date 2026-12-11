import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import {
  HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3,
  HUNT_PLANETARY_FAUNA_SHEETS_V3,
  huntPlanetaryFaunaSheetV3,
  huntPlanetaryFaunaSpriteV3,
} from '../app/game/huntPlanetaryFaunaSpriteV3.ts';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { drawHuntAuthoredSpriteV1 } = qa.load('app/game/huntAuthoredSceneV1.ts');
const idle = { alive: true, velocityX: 0, telegraph: 0, hitFlash: 0, hitStunSeconds: 0, pendingAttackId: null };
const frame = (id, enemy = idle, elapsed = 0, reducedMotion = false) =>
  huntPlanetaryFaunaSpriteV3(id, enemy, elapsed, reducedMotion)?.bounds.x / 256;

function recordingContext() {
  const calls = [], stack = [];
  const context = {
    globalAlpha: .8,
    save() { stack.push(this.globalAlpha); calls.push(['save']); },
    restore() { this.globalAlpha = stack.pop(); calls.push(['restore']); },
    translate(x, y) { calls.push(['translate', x, y]); },
    scale(x, y) { calls.push(['scale', x, y]); },
    drawImage(...args) { calls.push(['drawImage', ...args, this.globalAlpha]); },
  };
  return { context, calls };
}

test('the two exact existing cargo identities select their original PNGs; unknown species have no borrowed sprite', () => {
  assert.deepEqual(HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3, [
    'common--interplanetary-scavenger', 'common--spore-tick',
  ]);
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    const sprite = huntPlanetaryFaunaSpriteV3(id);
    assert.equal(sprite.src, '/game/sprites/v8/ecology/common/' + id.slice(8) + '-sheet.png');
    assert.deepEqual([sprite.width, sprite.height, sprite.facing], [1536, 192, 1]);
    assert.deepEqual(sprite.bounds, { x: 0, y: 0, width: 256, height: 192 });
    assert.deepEqual(sprite.pivot, { x: 128, y: 185 });
  }
  for (const id of [undefined, null, '', 'unknown', 'common--colonial-patrol', 'toString', '__proto__']) {
    assert.equal(huntPlanetaryFaunaSheetV3(id), null);
    assert.equal(huntPlanetaryFaunaSpriteV3(id), null);
  }
});

test('the materialized sources preserve Git and SHA256 identities, RGBA dimensions and all twelve measured alpha bounds', async () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V3[id];
    const data = fs.readFileSync(path.join('public', sheet.src));
    assert.equal(createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex'), sheet.sourceGitSha, id);
    assert.equal(createHash('sha256').update(data).digest('hex'), sheet.sourceSha256, id);
    const metadata = await sharp(data).metadata();
    assert.deepEqual([metadata.width, metadata.height, metadata.hasAlpha], [1536, 192, true], id);
    const pixels = await sharp(data).ensureAlpha().raw().toBuffer();
    for (let index = 0; index < 6; index++) {
      let x0 = 256, y0 = 192, x1 = -1, y1 = -1, populated = 0;
      for (let y = 0; y < 192; y++) for (let x = 0; x < 256; x++) {
        const alpha = pixels[(y * 1536 + index * 256 + x) * 4 + 3];
        if (alpha < 16) continue;
        populated++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      assert.ok(populated > 250, id + ': populated state ' + index);
      assert.deepEqual([x0, y0, x1 - x0 + 1, y1 - y0 + 1], sheet.alphaBounds[index], id + ': state ' + index);
      assert.ok(x0 > 0 && y0 > 0 && x1 < 255 && y1 < 191, id + ': no cell-edge bleed');
    }
  }
});

test('native death, hurt and attack states take precedence over locomotion', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    assert.equal(frame(id), 0);
    assert.equal(frame(id, { ...idle, velocityX: 18 }), 0);
    assert.equal(frame(id, { ...idle, velocityX: -19 }), 1);
    assert.equal(frame(id, { ...idle, velocityX: 90, telegraph: .4 }), 3);
    assert.equal(frame(id, { ...idle, velocityX: 90, pendingAttackId: 'contact' }), 3);
    assert.equal(frame(id, { ...idle, telegraph: 1, hitFlash: .1 }), 4);
    assert.equal(frame(id, { ...idle, pendingAttackId: 'contact', hitStunSeconds: .1 }), 4);
    assert.equal(frame(id, { ...idle, alive: false, hitFlash: 1, telegraph: 1, velocityX: 90 }), 5);
  }
});

test('locomotion uses the two existing frames at each species cadence and freezes only the loop for reduced motion', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    const fps = HUNT_PLANETARY_FAUNA_SHEETS_V3[id].animationFps;
    const moving = { ...idle, velocityX: 44 };
    assert.equal(frame(id, moving, 0), 1);
    assert.equal(frame(id, moving, 1.1 / fps), 2);
    assert.equal(frame(id, moving, 2.1 / fps), 1);
    assert.equal(frame(id, moving, 1.1 / fps, true), 1);
    assert.equal(frame(id, { ...moving, hitFlash: 1 }, 1, true), 4);
    assert.equal(frame(id, { ...moving, alive: false }, 1, true), 5);
    for (const time of [-10, NaN, Infinity]) assert.equal(frame(id, moving, time), 1);
  }
});

test('a real authored contact retains its impact pose briefly after the telegraph ends', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    const contact = { ...idle, authoredAttackAtV1: 5 };
    assert.equal(frame(id, contact, 4.99), 0);
    assert.equal(frame(id, contact, 5), 3);
    assert.equal(frame(id, contact, 5.17), 3);
    assert.equal(frame(id, contact, 5.19), 0);
    assert.equal(frame(id, { ...contact, hitFlash: .1 }, 5.1), 4);
  }
});

test('the existing authored Canvas renderer keeps one scale and the same ground anchor for every pose in either direction', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) {
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V3[id];
    const height = id === 'common--spore-tick' ? 75 : 82;
    const states = [
      [idle, 0], [{ ...idle, velocityX: 40 }, 0], [{ ...idle, velocityX: 40 }, 1.1 / sheet.animationFps],
      [{ ...idle, telegraph: 1 }, 0], [{ ...idle, hitFlash: 1 }, 0], [{ ...idle, alive: false }, 0],
    ];
    for (const facing of [-1, 1]) for (const [index, [state, elapsed]] of states.entries()) {
      const sprite = huntPlanetaryFaunaSpriteV3(id, state, elapsed);
      const { context, calls } = recordingContext();
      const image = { naturalWidth: 1536, naturalHeight: 192 };
      assert.equal(drawHuntAuthoredSpriteV1(context, sprite, image, 420, 600, height, facing, .5), true);
      assert.deepEqual(calls.find(call => call[0] === 'translate'), ['translate', 420, 600]);
      assert.deepEqual(calls.find(call => call[0] === 'scale'), ['scale', facing, 1]);
      const draw = calls.find(call => call[0] === 'drawImage');
      const [, source, sx, sy, sw, sh, dx, dy, dw, dh, alpha] = draw;
      assert.equal(source, image);
      assert.deepEqual([sx, sy, sw, sh], [index * 256, 0, 256, 192]);
      const scale = height / 185;
      assert.deepEqual([dx, dy, dw, dh], [-128 * scale, -185 * scale, 256 * scale, 192 * scale]);
      assert.equal(alpha, .4);
      assert.equal(context.globalAlpha, .8, 'native context restored');
      const bounds = sheet.alphaBounds[index];
      const outlineFeetY = 600 + dy + (bounds[1] + bounds[3]) * dh / sh;
      assert.ok(outlineFeetY <= 600 + 1e-9 && 600 - outlineFeetY <= scale + 1e-9,
        id + ': visible feet/corpse remain on the native support in state ' + index);
    }
  }
});

test('a missing or wrong-size image is refused by the native renderer without drawing a substitute', () => {
  const sprite = huntPlanetaryFaunaSpriteV3('common--spore-tick');
  for (const image of [null, undefined, { naturalWidth: 256, naturalHeight: 192 }, { naturalWidth: 1536, naturalHeight: 384 }]) {
    const { context, calls } = recordingContext();
    assert.equal(drawHuntAuthoredSpriteV1(context, sprite, image, 0, 0, 75, 1), false);
    assert.deepEqual(calls, []);
  }
});
