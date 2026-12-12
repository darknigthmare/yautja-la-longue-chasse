import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const browserPath = [process.env.PLANETARY_QA_CHROMIUM_PATH, '/tmp/chromium', chromium.executablePath()]
  .find(path => path && fs.existsSync(path));

/** Real React effect lifecycle, with deterministic RAF timestamps. This
 * isolates the clock from the large game bundle and never imports save.ts. */
test('confirmed same-owner replacement resets the real React clock, ordinary save updates do not',
  { skip: !browserPath && 'Chromium absent; set PLANETARY_QA_CHROMIUM_PATH to run this browser proof.' }, async () => {
    const built = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { flushSync } from 'react-dom';
      import { usePlanetaryClockV1 } from './app/game/usePlanetaryClockV1';
      const frames = new Map<number, FrameRequestCallback>(); let sequence = 0;
      window.requestAnimationFrame = callback => { const id = ++sequence; frames.set(id, callback); return id; };
      window.cancelAnimationFrame = id => { frames.delete(id); };
      Object.defineProperty(document, 'hasFocus', { value: () => true });
      Object.defineProperty(document, 'visibilityState', { value: 'visible' });
      const clockRef = { current: null }; let writes = 0;
      const host = document.createElement('main'); document.body.append(host);
      const tree = createRoot(host);
      function Clock({ owner, savedTime, resetKey }) {
        const time = usePlanetaryClockV1({ ownerCreatedAt: owner, savedClock: { version: 1, ownerCreatedAt: owner, elapsedGameMs: savedTime },
          resetKey, clockRef, enabled: true, paused: false, onCheckpoint: () => { writes++; return true; } });
        return <output>{time}</output>;
      }
      window.clockProof = {
        render(owner, savedTime, resetKey) { flushSync(() => tree.render(<Clock {...{ owner, savedTime, resetKey }} />)); },
        tick(now) { const scheduled = [...frames.values()]; frames.clear(); flushSync(() => { for (const callback of scheduled) callback(now); }); },
        capture() { this.stale = [...frames.values()][0]; },
        callStale(now) { flushSync(() => this.stale(now)); },
        read() { return { clock: clockRef.current, presented: Number(host.textContent), queued: frames.size, writes }; },
        unmount() { flushSync(() => tree.unmount()); }
      };
    ` }, bundle: true, write: false, platform: 'browser', format: 'iife', logLevel: 'silent' });
    const browser = await chromium.launch({ executablePath: browserPath, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    try {
      const page = await browser.newPage();
      await page.goto('about:blank');
      await page.addScriptTag({ content: built.outputFiles[0].text });
      const owner = '2026-12-10T12:00:00.000Z';
      const snapshots = await page.evaluate(owner => {
        const api = window.clockProof, snapshots = [];
        api.render(owner, 60_000, 0); api.tick(100); api.tick(1_100); snapshots.push(api.read());
        api.render(owner, 10_000, 0); api.tick(2_100); snapshots.push(api.read());
        api.capture();
        api.render(owner, 12_000, 1); api.tick(3_100); snapshots.push(api.read());
        api.tick(4_100); snapshots.push(api.read());
        api.callStale(5_100); snapshots.push(api.read());
        api.render('2026-12-10T12:01:00.000Z', 8_000, 1); api.tick(6_100); snapshots.push(api.read());
        api.unmount(); snapshots.push(api.read());
        return snapshots;
      }, owner);
      assert.equal(snapshots[0].clock.elapsedGameMs, 61_000);
      assert.equal(snapshots[1].clock.elapsedGameMs, 62_000, 'an ordinary older saved prop cannot rewind active time');
      assert.equal(snapshots[2].clock.elapsedGameMs, 12_000, 'an explicit confirmed import starts at the replacement clock');
      assert.equal(snapshots[2].presented, 12_000);
      assert.equal(snapshots[3].clock.elapsedGameMs, 13_000);
      assert.deepEqual(snapshots[4], snapshots[3], 'a retained callback from the previous session cannot write or advance');
      assert.equal(snapshots[5].clock.ownerCreatedAt, '2026-12-10T12:01:00.000Z');
      assert.equal(snapshots[5].clock.elapsedGameMs, 8_000, 'changing owner also starts a fresh monotonic anchor');
      assert.equal(snapshots[6].clock, null);
      assert.equal(snapshots[6].queued, 0, 'unmount removes the pending animation frame');
    } finally { await browser.close(); }
  });
