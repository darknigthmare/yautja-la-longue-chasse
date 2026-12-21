/** Chromium, disposable profiles and the real ?frontend menu. SessionFixture
 * replaces gameplay only. Serve split modules from memory, never a live site. */
import assert from 'node:assert/strict';
import {mkdtemp, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {build} from 'esbuild';

const {chromium} = createRequire(import.meta.url)('playwright');
const fixture = 'tests/browser/campaign-menu-navigation.fixture.tsx';
const core = 'app/game/spee/core/entryA02.ts';
const origin = 'http://127.0.0.1';
const spee = '[data-menu-action="spee"]', exit = '[data-spee-close]';
const output = await mkdtemp(path.join(tmpdir(), 'qa-spee-a02-'));

async function bundle(enabled) {
  const {metafile: {outputs}, outputFiles} = await build({
    entryPoints: [fixture], bundle: true, format: 'esm', splitting: true, metafile: true,
    outdir: 'qa', write: false, platform: 'browser', jsx: 'automatic', external: ['/game/*'],
    define: {'process.env': '{}', 'process.env.NODE_ENV': '"production"',
      ...(enabled ? {'process.env.NEXT_PUBLIC_YAUTJA_SPEE': '"1"'} : {})},
    // The partial checkout lacks PIT content. Do not fabricate it: leave other
    // lazy screens external and fail if the browser asks for one of them.
    plugins: [{name: 'other-screens', setup(builder) {
      builder.onResolve({filter: /^\.\/(MainMenuBonusModesV81|ClanWarPanelV85|IslesModeV1|RecentSpriteLibraryV85|Mausoleum|HuntCanvas)$/}, args => {
        if (args.kind === 'dynamic-import' && args.importer.endsWith('CampaignFrontEnd.tsx')) return {path: args.path, external: true};
      });
    }}], logLevel: 'silent',
  });
  const entry = Object.keys(outputs).find(file => outputs[file].entryPoint === fixture);
  const chunk = Object.keys(outputs).find(file => core in outputs[file].inputs);
  const graph = (file, seen = new Set()) => {
    if (file && !seen.has(file)) {
      seen.add(file);
      for (const edge of outputs[file].imports) if (!edge.external && edge.kind !== 'dynamic-import') graph(edge.path, seen);
    }
    return seen;
  };
  const cold = graph(entry);
  if (enabled) assert(chunk && [...cold].some(file => outputs[file].imports.some(edge => edge.kind === 'dynamic-import' && edge.path === chunk)));
  assert(!cold.has(chunk), 'the experimental entry must not be in the initial graph');
  const deferred = new Set([...graph(chunk)].filter(file => !cold.has(file)));
  const files = new Map(outputFiles.map(file => [path.relative(process.cwd(), file.path).split(path.sep).join('/'), file.contents]));
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/${outputs[entry].cssBundle}"><style>*{box-sizing:border-box}body{margin:0}button{font:inherit}</style>
    <div id="root"></div><script type="module" src="/${entry}"></script></html>`;
  return {html, files, deferred, chunk, coldBytes: [...cold].reduce((n, file) => n + outputs[file].bytes, 0)};
}

// Installed before navigation. Observe real APIs, including transient writes;
// store no values in the report. The GL check does not allocate a second context.
function observe() {
  for (const store of [localStorage, sessionStorage]) {
    for (const key of ['yautja.isles.profile.v1', 'yautja-long-hunt.the-pit.witness', 'yautja-main-menu-bonus.v81.witness', 'yautja.clan-war.witness']) store.setItem(key, 'witness');
    store.setItem('unknown', '');
  }
  const qa = window.__a02 = {events: [], writes: 0, keys: 0, db: 0, probes: 0, released: 0, evaluations: 0, producers: 0};
  const debug = console.debug;
  console.debug = (...args) => { if (args[0] === '[SPEE A02]') qa.events.push(args.slice(1)); debug(...args); };
  for (const method of ['getItem', 'setItem', 'removeItem', 'clear']) {
    const fn = Storage.prototype[method];
    Storage.prototype[method] = function (...args) {
      if (/spee/i.test(args[0])) qa.keys++;
      if (method !== 'getItem') qa.writes++;
      return fn.apply(this, args);
    };
  }
  for (const [prototype, method] of [[IDBFactory.prototype, 'open'], [IDBFactory.prototype, 'deleteDatabase'], [IDBDatabase.prototype, 'transaction']]) {
    const fn = prototype[method];
    prototype[method] = function (...args) { qa.db++; return fn.apply(this, args); };
  }
  for (const key of ['Worker', 'BroadcastChannel', 'AudioContext', 'Audio']) {
    if (window[key]) window[key] = new Proxy(window[key], {construct(target, args) { qa.producers++; return Reflect.construct(target, args); }});
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = get.call(this, type, ...args);
    if (type === 'webgl2') {
      qa.probes++;
      queueMicrotask(() => { if (context?.isContextLost()) qa.released++; });
    }
    return context;
  };
  const raf = requestAnimationFrame, cancel = cancelAnimationFrame, frames = new Set();
  window.requestAnimationFrame = fn => {
    const id = raf(time => { frames.delete(id); fn(time); });
    frames.add(id);
    return id;
  };
  window.cancelAnimationFrame = id => { frames.delete(id); cancel(id); };
  const deadlines = new Set(), schedule = window.setTimeout, clear = window.clearTimeout;
  window.setTimeout = (fn, delay, ...args) => {
    if (delay !== 15_000) return schedule(fn, delay, ...args);
    const id = schedule(() => { deadlines.delete(id); fn(...args); }, delay);
    deadlines.add(id);
    return id;
  };
  window.clearTimeout = id => { deadlines.delete(id); clear(id); };
  const listeners = new Map();
  for (const target of [window, document]) {
    const add = target.addEventListener, remove = target.removeEventListener;
    const key = (type, opts) => `${target === window ? 'window' : 'document'}:${type}:${!!(opts?.capture ?? opts === true)}`;
    target.addEventListener = function (type, fn, opts) {
      if (!opts?.once) {
        const id = key(type, opts);
        if (!listeners.has(id)) listeners.set(id, new Set());
        listeners.get(id).add(fn);
      }
      add.call(this, type, fn, opts);
    };
    target.removeEventListener = function (type, fn, opts) { listeners.get(key(type, opts))?.delete(fn); remove.call(this, type, fn, opts); };
  }
  qa.resources = () => ({raf: frames.size, deadlines: deadlines.size, listeners: [...listeners.values()].reduce((n, set) => n + set.size, 0),
    producers: qa.producers, db: qa.db, writes: qa.writes});
}

const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
const focused = async (page, selector) => {
  await page.locator(`${selector}:focus`).waitFor();
  assert(await page.locator(selector).evaluate(node => {
    const r = node.getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
  }), `focused and in viewport: ${selector}`);
};
async function snapshot(page) {
  await frames(page);
  return page.evaluate(async () => {
    const fingerprint = store => Promise.all(Object.keys(store).sort().map(async key => {
      const bytes = new TextEncoder().encode(store.getItem(key));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return [key, bytes.length, Array.from(new Uint8Array(digest)).map(n => n.toString(16).padStart(2, '0')).join('')];
    }));
    const qa = window.__a02;
    const local = await fingerprint(localStorage), session = await fingerprint(sessionStorage);
    if (qa.keys) throw Error('Unexpected SPEE storage access');
    return {local, session, ...qa.resources()};
  });
}
async function campaign(page, create) {
  await page.locator('[data-menu-section="campaign"]').click();
  if (create) {
    await page.locator('[data-menu-action="new"]').click();
    await page.getByLabel('Nom du chasseur').fill('Témoin A02');
    await page.locator('form').evaluate(form => form.requestSubmit());
  } else await page.locator('[data-menu-action="continue"]').click();
  await page.locator('[data-qa-campaign-session="1"]').waitFor();
  await page.getByRole('button', {name: 'Retour au menu principal', exact: true}).click();
  await focused(page, `[data-menu-action="${create ? 'new' : 'continue'}"]`);
  await page.keyboard.press('Escape');
  await focused(page, '[data-menu-section="campaign"]');
}
async function modes(page) {
  await page.keyboard.press('ArrowDown');
  await focused(page, '[data-menu-section="modes"]');
  await page.keyboard.press('Enter');
  await focused(page, '[data-menu-action="the-pit"]');
}
async function back(page, command) {
  await focused(page, exit);
  if (command === 'tap') await page.locator(exit).tap();
  else if (command === 'B') {
    // The fixture provides a standard gamepad. Allow the new root to sample neutral.
    for (const pressed of [false, true, false]) {
      await page.evaluate(value => { navigator.getGamepads()[0].buttons[1].pressed = value; }, pressed);
      await frames(page);
    }
  } else await page.keyboard.press(command);
  await focused(page, spee);
  assert.equal(await page.locator('[data-spee-gate]').count(), 0);
}

async function scenario(browser, build, kind) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}, hasTouch: true, reducedMotion: 'reduce'});
  page.setDefaultTimeout(8_000);
  const errors = [], requests = [], rows = [], hold = Promise.withResolvers();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(observe);
  await page.route('**/*', async route => {
    const url = new URL(route.request().url()), file = url.pathname.slice(1);
    if (url.origin === origin && !file) return route.fulfill({contentType: 'text/html', body: build.html});
    if (url.origin !== origin || !build.files.has(file)) {
      if (route.request().resourceType() !== 'image' || /spee/i.test(file)) errors.push(url.pathname);
      return route.fulfill({status: 404}); // public artwork is absent on this checkout
    }
    if (build.deferred.has(file)) {
      requests.push(file);
      if (kind === 'failed') return route.abort('failed');
      await hold.promise;
    }
    const bytes = build.files.get(file);
    const body = file === build.chunk ? Buffer.concat([Buffer.from('window.__a02.evaluations++;\n'), bytes]) : Buffer.from(bytes);
    return route.fulfill({contentType: file.endsWith('.js') ? 'text/javascript' : 'text/css', body});
  });
  const stats = () => page.evaluate(() => {
    const {probes, released, events, evaluations} = window.__a02;
    return {probes, released, events, evaluations};
  });
  try {
    await page.goto(`${origin}/?frontend`);
    await focused(page, '[data-menu-section="campaign"]');
    assert.equal(await page.locator('[data-menu-section]').count(), 4);
    if (kind !== 'failed') await campaign(page, true);
    await modes(page);
    const enabled = kind !== 'off';
    assert.equal(await page.locator(spee).count(), Number(enabled));
    if (enabled) {
      for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
      await focused(page, spee);
    }
    const cold = await snapshot(page);
    assert.equal(requests.length, 0);
    assert.deepEqual(await stats(), {probes: 0, released: 0, events: [], evaluations: 0});
    if (!enabled) {
      await page.keyboard.press('Escape');
      await campaign(page, false);
      assert.equal(requests.length, 0);
    } else if (kind === 'failed') {
      await page.keyboard.press('Enter');
      await page.getByText(/SPEE indisponible/).waitFor();
      await focused(page, spee);
      assert.deepEqual(await snapshot(page), cold);
      assert.equal(requests.length, 1);
      assert.equal((await stats()).probes, 0);
      await page.keyboard.press('Escape');
      await campaign(page, true);
    } else {
      for (const command of ['Escape', 'B', 'tap']) {
        if (command === 'tap') {
          await page.setViewportSize({width: 390, height: 844});
          await page.locator(spee).tap();
        } else await page.keyboard.press('Enter');
        await focused(page, exit);
        assert.equal(await page.evaluate(() => window.__a02.resources().deadlines), 1);
        assert.equal(await page.locator(exit).innerText(), 'Annuler et revenir');
        await page.keyboard.press('Tab');
        await back(page, command);
        assert.deepEqual(await snapshot(page), cold);
      }
      assert.equal(requests.length, 1);
      assert.equal((await stats()).evaluations, 0);
      hold.resolve();
      await page.waitForFunction(() => window.__a02.events.filter(e => e[3] === 'late-ignored').length === 3);
      await focused(page, spee);
      assert.equal((await stats()).probes, 0);
      assert.deepEqual(await snapshot(page), cold, 'no late effect after delivering the chunk');
      const commands = ['tap', 'Escape', 'B', 'Space', 'Enter'];
      for (let cycle = 1; cycle <= 20; cycle++) {
        if (cycle === 2) await page.setViewportSize({width: 1440, height: 900});
        const before = await snapshot(page);
        const command = commands[(cycle - 1) % commands.length];
        if (cycle === 1) await page.locator(spee).tap();
        else await page.locator(spee).click();
        await page.getByText('Session temporaire · aucun monde chargé', {exact: true}).waitFor();
        assert.equal(await page.locator('[data-campaign-menu], [data-qa-campaign-session]').count(), 0);
        if (cycle === 1 || cycle === 20) await page.screenshot({path: path.join(output, `${cycle}.png`)});
        await back(page, command);
        const after = await snapshot(page);
        assert.deepEqual(after, before, `storage or resource delta in cycle ${cycle}`);
        const {probes, released, events, evaluations} = await stats();
        assert.deepEqual([probes, released, evaluations, requests.length], [cycle, cycle, 1, 1]);
        assert.equal(events.filter(e => e[3] === 'open').length, cycle + 3);
        assert.deepEqual(events.slice(-7).map(e => e[3]), ['open', 'import-request', 'probe', 'ready', 'close', 'disposed', 'menu']);
        assert.deepEqual([after.raf, after.listeners, after.deadlines], [cold.raf, cold.listeners, 0]);
        rows.push({cycle, command, probes, released, before, after});
        await page.keyboard.press('Escape');
        await focused(page, '[data-menu-section="modes"]');
        await campaign(page, false);
        if (cycle < 20) await modes(page);
      }
    }
    assert.deepEqual(errors, []);
    const result = await stats();
    await writeFile(path.join(output, `${kind}.json`), JSON.stringify({kind, requests, cold, rows, result}, null, 2));
    const count = phase => result.events.filter(event => event[3] === phase).length;
    console.log(JSON.stringify({kind, coldBytes: build.coldBytes, requests, probes: result.probes, released: result.released,
      evaluations: result.evaluations, cancelled: count('cancel'), lateIgnored: count('late-ignored'), failed: count('error'),
      cycles: rows.length, cycleWrites: rows.reduce((n, row) => n + row.after.writes - row.before.writes, 0), errors}));
  } catch (error) {
    console.error(kind, errors.slice(0, 5), await stats().catch(() => null));
    throw error;
  } finally {
    hold.resolve();
    await page.close();
  }
}

const browser = await chromium.launch();
try {
  console.log(JSON.stringify({node: process.version, chromium: browser.version(), fixture, output}));
  await scenario(browser, await bundle(false), 'off');
  const enabled = await bundle(true);
  await scenario(browser, enabled, 'failed');
  await scenario(browser, enabled, 'interrupted-and-repeated');
} finally { await browser.close(); }
