import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4, HUNT_PLANETARY_FAUNA_SHEETS_V4,
  huntPlanetaryFaunaSheetV4, huntPlanetaryFaunaSpriteV4 } from '../app/game/huntPlanetaryFaunaSpriteV4.ts';
import { HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3, huntPlanetaryFaunaSpriteV3 } from '../app/game/huntPlanetaryFaunaSpriteV3.ts';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { drawHuntAuthoredSpriteV1 } = qa.load('app/game/huntAuthoredSceneV1.ts');
const idle = { alive: true, velocityX: 0, telegraph: 0, hitFlash: 0, hitStunSeconds: 0, pendingAttackId: null };
const frame = (id, state = idle, elapsed = 0, reduced = false) =>
  huntPlanetaryFaunaSpriteV4(id, state, elapsed, reduced)?.bounds.x / 256;
const firearms = ['common--colonial-patrol', 'common--weyland-security-synth'];

test('V4 preserves the original animal sprites and animation decisions exactly', () => {
  const states = [idle, { ...idle, velocityX: 90 }, { ...idle, telegraph: .3 },
    { ...idle, pendingAttackId: 'attack' }, { ...idle, authoredAttackAtV1: 1 },
    { ...idle, hitFlash: .2 }, { ...idle, alive: false }];
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V3) for (const state of states)
    for (const time of [0, .13, 1, 1.17, 1.19]) for (const reduced of [false, true])
      assert.deepEqual(huntPlanetaryFaunaSpriteV4(id, state, time, reduced),
        huntPlanetaryFaunaSpriteV3(id, state, time, reduced));
  for (const id of [null, undefined, 'unknown', '__proto__', 'toString', 'oseris-iv--canopy-stalker']) {
    assert.equal(huntPlanetaryFaunaSheetV4(id), null);
    assert.equal(huntPlanetaryFaunaSpriteV4(id), null);
  }
});

test('the six source PNGs retain their original bytes, visible alpha, separate cells and shared feet anchors', async () => {
  assert.equal(new Set(HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4).size, 6);
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4) {
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V4[id];
    const data = fs.readFileSync(path.join('public', sheet.src));
    assert.equal(createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex'), sheet.sourceGitSha);
    assert.equal(createHash('sha256').update(data).digest('hex'), sheet.sourceSha256);
    const meta = await sharp(data).metadata();
    assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [1536, 192, true]);
    const pixels = await sharp(data).ensureAlpha().raw().toBuffer();
    for (let cell = 0; cell < 6; cell++) {
      let left = 256, top = 192, right = -1, bottom = -1, visible = 0;
      for (let y = 0; y < 192; y++) for (let x = 0; x < 256; x++) {
        if (pixels[(y * 1536 + cell * 256 + x) * 4 + 3] < 16) continue;
        visible++; left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
      assert.ok(visible > 250, id + ' visible pose ' + cell);
      assert.deepEqual([left, top, right - left + 1, bottom - top + 1], sheet.alphaBounds[cell]);
      assert.ok(left > 0 && top > 0 && right < 255 && bottom < 191, id + ' cell edge');
      assert.ok(sheet.pivot.y - (bottom + 1) >= 0 && sheet.pivot.y - (bottom + 1) <= 1,
        id + ' ground registration');
    }
  }
});

test('rifle muzzle flashes require an executed native attack, not a pending windup', () => {
  for (const id of firearms) {
    assert.equal(frame(id, { ...idle, telegraph: .4 }), 0);
    assert.equal(frame(id, { ...idle, pendingAttackId: 'rifle-burst' }), 0);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8 }, 7.99), 0);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8 }, 8), 3);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8 }, 8.17), 3);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8 }, 8.19), 0);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8, hitFlash: .2 }, 8.1), 4);
    assert.equal(frame(id, { ...idle, authoredAttackAtV1: 8, alive: false }, 8.1), 5);
  }
});

test('hurt and death interrupt every contact pose; reduced motion freezes only locomotion', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4) {
    const fps = HUNT_PLANETARY_FAUNA_SHEETS_V4[id].animationFps;
    const moving = { ...idle, velocityX: 40 };
    assert.equal(frame(id, moving), 1);
    assert.equal(frame(id, moving, 1.1 / fps), 2);
    assert.equal(frame(id, moving, 1.1 / fps, true), 1);
    assert.equal(frame(id, { ...moving, hitStunSeconds: .3 }, 3), 4);
    assert.equal(frame(id, { ...moving, hitFlash: .2, alive: false }, 3), 5);
    for (const time of [NaN, Infinity, -1]) assert.equal(frame(id, moving, time), 1);
  }
});

test('the native Canvas renderer preserves one scale and ground pivot across all added contact poses', () => {
  for (const id of HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4.slice(2)) for (const facing of [-1, 1]) {
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V4[id], height = 114;
    const poses = [[idle, 0], [{ ...idle, velocityX: 40 }, 0],
      [{ ...idle, velocityX: 40 }, 1.1 / sheet.animationFps],
      [{ ...idle, authoredAttackAtV1: 1 }, 1.05], [{ ...idle, hitFlash: .2 }, 1], [{ ...idle, alive: false }, 1]];
    for (const [index, [state, time]] of poses.entries()) {
      const calls = [], stack = [];
      const context = { globalAlpha: .8,
        save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); },
        translate(...args) { calls.push(['translate', ...args]); }, scale(...args) { calls.push(['scale', ...args]); },
        drawImage(...args) { calls.push(['image', ...args, this.globalAlpha]); } };
      const image = { naturalWidth: 1536, naturalHeight: 192 };
      assert.equal(drawHuntAuthoredSpriteV1(context, huntPlanetaryFaunaSpriteV4(id, state, time),
        image, 420, 624, height, facing, .5), true);
      assert.deepEqual(calls[0], ['translate', 420, 624]);
      assert.deepEqual(calls[1], ['scale', facing, 1]);
      const scale = height / 185;
      assert.deepEqual(calls[2], ['image', image, index * 256, 0, 256, 192,
        -128 * scale, -185 * scale, 256 * scale, 192 * scale, .4]);
      assert.equal(context.globalAlpha, .8);
    }
  }
});
