import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const executablePath = [process.env.SPEE_QA_CHROMIUM_PATH, chromium.executablePath()]
  .find(path => path && existsSync(path));

test('20 SPEE sessions release listeners, animation frames and WebGL without changing native saves',
  { skip: !executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the WebGL proof.' }, async t => {
    const bundle = await build({
      stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
        export { Expedition } from './app/game/spee/Expedition';
        export { createSpeeStore } from './app/game/spee/storage';
        export { createSpeeState } from './app/game/spee/simulation';
      ` },
      bundle: true, write: false, format: 'iife', globalName: 'spee', platform: 'browser',
    });
    const browser = await chromium.launch({
      executablePath, headless: true, args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (/too many active WebGL contexts|THREE\.WebGLProgram/i.test(message.text())) errors.push(message.text());
    });
    await page.route('https://spee.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith('/game/spee/earth/')) {
        const file = fileURLToPath(new URL('../public' + path, import.meta.url));
        return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
      }
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>SPEE</title>' });
    });
    await page.goto('https://spee.test/');
    const native = {
      'yautja-long-hunt.save': 'campaign', 'yautja.isles.profile.v1': 'isles',
      'yautja-long-hunt.the-pit': 'pit', 'yautja.clan-war.rts25d.v244': 'clan',
    };
    await page.evaluate(entries => {
      for (const [k,v] of Object.entries(entries)) localStorage.setItem(k,v);
      const request = window.requestAnimationFrame.bind(window);
      const cancel = window.cancelAnimationFrame.bind(window);
      const pending = window.pending = new Set();
      window.nextFrame = () => new Promise(request);
      window.requestAnimationFrame = callback => {
        const id = request(time => { pending.delete(id); callback(time); });
        pending.add(id);
        return id;
      };
      window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
    }, native);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });

    // Chromium reports live listeners, including removals through AbortSignal.
    // Inspect each canvas before detaching it, while its listeners are observable.
    const cdp = await page.context().newCDPSession(page);
    async function listeners() {
      const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
        includeCommandLineAPI: true, returnByValue: true,
        expression: `[window, document, document.querySelector('canvas')].map(target =>
          Object.entries(target ? getEventListeners(target) : {}).map(([type, list]) => [type, list.length]).sort()
        )`,
      });
      assert.equal(exceptionDetails, undefined);
      return result.value;
    }
    const baseline = await listeners();
    let z = 17;
    for (let i = 1; i <= 20; i++) {
      const walk = i % 2 === 1;
      const run = await page.evaluate(async walk => {
        const canvas = document.body.appendChild(document.createElement('canvas'));
        const store = spee.createSpeeStore('lifecycle');
        const state = await store.load() ?? spee.createSpeeState();
        const start = state.player.z;
        const failures = [];
        const game = new spee.Expedition(canvas, state, store, () => {}, e => failures.push(String(e)), '');
        const gl = canvas.getContext('webgl2');
        await nextFrame();
        const live = !gl.isContextLost() && pending.size === 1;
        if (walk) {
          const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
          key('keydown','KeyE');
          key('keyup','KeyE');
          key('keydown','KeyW');
          for (let n = 0; n < 8 && state.player.z === start; n++) await nextFrame();
          key('keyup','KeyW');
        }
        const exit = await game.exit();
        game.dispose();
        await nextFrame();
        return {
          start, end: state.player.z, failures, live, exit, lost: gl.isContextLost(),
          pending: pending.size, native: { ...localStorage },
        };
      }, walk);
      assert.deepEqual(run.failures, []);
      assert.equal(run.start, z, 'reopen the last saved hangar position');
      assert.ok(walk ? run.end < z : run.end === z, 'only a running hangar consumes movement');
      z = run.end;
      assert.ok(run.live && run.exit && run.lost, 'session ' + i + ': active WebGL context must be released');
      assert.equal(run.pending, 0, 'pending animation frames after session ' + i);
      assert.deepEqual(await listeners(), baseline, 'listeners after session ' + i);
      assert.deepEqual(run.native, native);
      assert.deepEqual(errors, []);
      await page.evaluate(() => document.querySelector('canvas').remove());
    }
  });
