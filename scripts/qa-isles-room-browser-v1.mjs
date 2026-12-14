#!/usr/bin/env node
/** The Isles V1 · two hunters in one room of the archipelago, in two Chromium pages, over the real Supabase Realtime of
 * the project (docs/campagne/ISLES_MULTIJOUEUR_20261129.md). The pages' sockets are bridged by Node (routeWebSocket):
 * the container's proxy is trusted by Node, not by the browser. WebGL runs on SwiftShader (software). */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

/** ISLES-HUD-BIOMASK-V2: on-demand panels live in drawers; open one through its rail button (no-op when already open or in the full HUD). */
const openHudDrawer = async (target, id) => { if (await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-drawer') !== id && await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-layout') === 'biomask') await target.locator(`[data-isles-hud-drawer-toggle=${id}]`).click(); };
const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-salle-v1-20261129'));
const publicRoots = [path.join(root, 'public'), ...(option('--public', '') ? [path.resolve(option('--public'))] : [])];
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import CampaignFrontEnd from "./app/game/CampaignFrontEnd";import "./app/globals.css";
createRoot(document.getElementById("root")).render(<CampaignFrontEnd SessionComponent={() => null}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}, plugins: [{name: 'globals', setup(builder) {
    builder.onLoad({filter: /\/app\/globals\.css$/}, async args => ({loader: 'css', resolveDir: path.dirname(args.path),
      contents: (await postcss([tailwind({base: root})]).process(await readFile(args.path, 'utf8'), {from: args.path})).css}));
  }}]});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  for (const base of publicRoots) {
    const file = path.join(base, path.normalize(decodeURIComponent(url.pathname)));
    if (!file.startsWith(base)) break;
    try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* next root */ }
  }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-11-29', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', transport: 'Supabase Realtime (bridged by Node)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + '\n'); };
const errors = [];
/** A page whose Realtime socket goes through a socket opened by Node. */
async function hunterPage() {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}})).newPage();
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  await page.routeWebSocket(/\/realtime\/v1\/websocket/, route => {
    const remote = new WebSocket(route.url()), queue = [];
    remote.onopen = () => { for (const data of queue.splice(0)) remote.send(data); };
    remote.onmessage = event => route.send(String(event.data));
    remote.onclose = () => route.close();
    route.onMessage(data => remote.readyState === 1 ? remote.send(String(data)) : queue.push(String(data)));
    route.onClose(() => remote.close());
  });
  return page;
}
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async (page, name) => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
async function openHub(page) {
  await page.goto(base + '/');
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-room-card]').waitFor();
}
const inRoom = async page => {
  await page.waitForFunction(() => window.__islesV1?.kind === 'world' && window.__islesV1.room()?.status === 'open', null, {timeout: 90000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
};

try {
  const alpha = await hunterPage(), bravo = await hunterPage();
  await openHub(alpha);
  await alpha.locator('[data-isles-room-name]').fill('Alpha');
  await alpha.locator('[data-isles-room-create]').click();
  await inRoom(alpha);
  const code = (await hook(alpha, isles => isles.room())).code;
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  step('Alpha crée une salle : code ' + code + ', monde de la graine du code', {code});

  await openHub(bravo);
  await bravo.locator('[data-isles-room-name]').fill('Bravo');
  await bravo.locator('[data-isles-room-code]').fill(' ' + code.slice(0, 3).toLowerCase() + ' ' + code.slice(3).toLowerCase());
  await bravo.locator('[data-isles-room-join]').click();
  await inRoom(bravo);
  await bravo.waitForFunction(() => window.__islesV1.room().hunters.length === 2, null, {timeout: 30000});
  const names = (await hook(bravo, isles => isles.room())).hunters.map(h => h.name);
  assert.deepEqual(names, ['Alpha', 'Bravo']);
  assert.deepEqual([(await hook(alpha, isles => isles.room())).eldest, (await hook(bravo, isles => isles.room())).eldest], [true, false]);
  const worlds = await Promise.all([alpha, bravo].map(page => hook(page, isles => ({w: isles.archipelago().width, sites: isles.archipelago().sites.length, actor: isles.actor()}))));
  assert.deepEqual([worlds[0].w, worlds[0].sites], [worlds[1].w, worlds[1].sites]);
  step('Bravo tape le code (minuscules et espaces) et entre : deux chasseurs, Alpha est le doyen', {names});

  // Bravo comes next to Alpha: each sees the other, interpolated.
  const at = worlds[0].actor;
  await hook(bravo, (isles, a) => isles.place(a.x + 6, a.z + 4, a.y), at);
  await alpha.waitForFunction(() => window.__islesV1.room().remotes.length === 1, null, {timeout: 30000});
  await alpha.waitForFunction(([x, z]) => { const r = window.__islesV1.room().remotes[0]; return r && Math.hypot(r.state.x - x, r.state.z - z) < 3; }, [at.x + 6, at.z + 4], {timeout: 30000});
  const seen = (await hook(alpha, isles => isles.room())).remotes[0];
  assert.equal(seen.name, 'Bravo');
  await alpha.waitForTimeout(1500);
  await shot(alpha, '01-alpha-voit-bravo');
  await shot(bravo, '02-bravo-voit-alpha');
  assert.match(await alpha.locator('[data-isles-room]').innerText(), new RegExp('Salle ' + code + ' · 2 chasseur'));
  step('chacun voit l’autre à côté de lui (positions reçues 10 fois par seconde)', {remote: {x: Math.round(seen.state.x), z: Math.round(seen.state.z)}});

  // The eldest's clock: Bravo's clock is put far away, Alpha's next clock brings it back.
  const alphaHour = (await hook(alpha, isles => isles.living().hour));
  await hook(bravo, isles => isles.clock(60 * 60));
  await bravo.waitForFunction(hour => Math.abs(window.__islesV1.living().hour - hour) < 1, alphaHour, {timeout: 30000});
  step('l’horloge du doyen aligne celle de Bravo', {alphaHour, bravoHour: await hook(bravo, isles => isles.living().hour)});

  // A forced event goes across.
  await hook(alpha, isles => isles.event('eruption-ember'));
  await bravo.waitForFunction(() => window.__islesV1.events().some(event => event.id === 'eruption-ember'), null, {timeout: 30000});
  step('un événement forcé par Alpha commence chez Bravo');

  // A phrase of the closed list: key 2 in Alpha's page, shown in Bravo's with its author.
  await alpha.keyboard.press('Digit2');
  await openHudDrawer(bravo, 'etat');
  await bravo.locator('[data-isles-chat]').waitFor({timeout: 15000});
  const chat = await bravo.locator('[data-isles-chat]').innerText();
  assert.match(chat, /Alpha : Proie en vue/);
  step('phrase rapide : touche 2 chez Alpha, « Proie en vue » chez Bravo', {chat});

  // The room's mission: the eldest starts I-MP-02, Bravo follows it at the same step.
  await hook(alpha, isles => { isles.missionStart('I-MP-02'); isles.advance(0.5); });
  await bravo.waitForFunction(() => window.__islesV1.mission()?.id === 'I-MP-02', null, {timeout: 30000});
  const followed = await hook(bravo, isles => ({mission: isles.mission(), room: isles.room().mission}));
  await bravo.locator('[data-isles-mission]').waitFor({timeout: 10000});
  await shot(bravo, '03b-bravo-suit-la-mission');
  step('mission de la salle : le doyen lance I-MP-02, Bravo la suit', followed);

  // On the map, Bravo sees Alpha among the marks.
  await bravo.keyboard.press('KeyM');
  await bravo.locator('[data-tone=companion]').waitFor({timeout: 10000});
  assert.equal(await bravo.locator('[data-tone=companion]').first().innerText(), 'Alpha');
  await shot(bravo, '03c-carte-compagnon');
  await bravo.keyboard.press('KeyM');
  step('carte : Alpha marqué chez Bravo');

  // Alpha leaves: Bravo becomes the eldest and Alpha disappears from its view.
  await alpha.getByRole('button', {name: 'Quitter'}).click();
  await alpha.locator('[data-isles-room-card]').waitFor();
  await bravo.waitForFunction(() => window.__islesV1.room().eldest && window.__islesV1.room().hunters.length === 1, null, {timeout: 30000});
  assert.equal((await hook(bravo, isles => isles.room())).remotes.length, 0);
  await shot(bravo, '03-bravo-seul-doyen');
  step('Alpha quitte la partie : Bravo devient le doyen, Alpha disparaît de sa vue');
  assert.deepEqual(errors, []);
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
