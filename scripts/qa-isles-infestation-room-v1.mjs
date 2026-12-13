#!/usr/bin/env node
/** The Isles V1 · Infestation in a room, two real IslesMode pages (story ISLES-INFESTATION-B, tranche 4).
 * Both pages open the menu, type the same room code and start « Rejoindre la salle » from the Infestation card. Their
 * realtime client is the game's own (islesRealtimeV1); only its socket goes to a local Phoenix relay
 * (scripts/qa-isles-realtime-relay-v269.mjs): no external room, no key, no service.
 * Checked: the first page holds the game (host), the second draws its snapshot; a blow of the second kills a creature of
 * the host's game and the board credits it (rivalry), the host's own kill too, the room total adds both (cooperation);
 * the second asks for a creature, leads it (the host's creature follows), bites the host, gives it back.
 * WebGL runs on SwiftShader (software): frame rates here are not a player's.
 * Usage: node scripts/qa-isles-infestation-room-v1.mjs [--output dir] [--chromium path] */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {attachIslesRealtimeRelayV269} from './qa-isles-realtime-relay-v269.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-infestation-20261213/salle'));
const CODE = 'K7M2QX';
await mkdir(out, {recursive: true});
const entry = `import {createRoot} from "react-dom/client";import IslesModeV1 from "./app/game/IslesModeV1";
const roomSocket = () => new WebSocket(location.origin.replace(/^http/, "ws") + "/realtime/v1/websocket");
createRoot(document.getElementById("root")).render(<IslesModeV1 onExit={() => {}} initialSeed={1213} roomSocket={roomSocket}/>);`;
const bundle = await build({stdin: {contents: entry, resolveDir: root, loader: 'tsx'}, bundle: true, write: false, format: 'esm',
  platform: 'browser', jsx: 'automatic', outfile: 'isles.js', logLevel: 'silent', external: ['/game/*'], loader: {'.module.css': 'local-css'},
  define: {'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ISLES_V1_QA': '"1"'}});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const publicRoot = path.join(root, 'public');
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja</title><link rel="stylesheet" href="/isles.css"><style>body{margin:0;font-family:system-ui,sans-serif;background:#0b100d}</style><body><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) { try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* missing */ } }
  response.writeHead(404); response.end();
});
attachIslesRealtimeRelayV269(server);
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-13', story: 'ISLES-INFESTATION-B', room: CODE, clients: 'deux pages Chromium, relais Phoenix local (aucun service externe)',
  renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: [], errors: []};
const launch = {args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling']};
if (option('--chromium')) launch.executablePath = option('--chromium');
const browser = await chromium.launch(launch);
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + ' ' + JSON.stringify(data).slice(0, 260) + '\n'); };
const pages = {};
const hook = (page, body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const shot = async (page, name) => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const until = async (what, test, ms = 60000) => { const end = Date.now() + ms; for (;;) { const value = await test(); if (value) return value; if (Date.now() > end) throw new Error('délai dépassé : ' + what); await new Promise(ok => setTimeout(ok, 250)); } };
const room = page => hook(page, isles => isles.infestation?.room?.() ?? null);

try {
  for (const id of ['hote', 'invite']) {
    const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1})).newPage();
    page.on('pageerror', error => report.errors.push({page: id, error: String(error)}));
    page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) report.errors.push({page: id, error: message.text()}); });
    await page.goto(base + '/');
    await page.locator('[data-isles-infestation-card]').waitFor({timeout: 60000});
    await page.locator('[data-isles-room-name]').fill(id === 'hote' ? 'Alpha' : 'Bravo');
    await page.locator('[data-isles-room-code]').fill(CODE);
    await page.locator('[data-isles-infestation-difficulty]').selectOption('apprenti');
    await page.locator('[data-isles-infestation-pace]').selectOption('rapide');
    await page.locator('[data-isles-infestation-hour]').fill('13');
    if (id === 'hote') { await page.locator('[data-isles-infestation-card]').scrollIntoViewIfNeeded(); await shot(page, '01-carte-salle'); }
    await page.locator('[data-isles-infestation-room]').click();
    await page.waitForFunction(() => !!window.__islesV1?.infestation?.room?.(), null, {timeout: 120000});
    pages[id] = page;
    // The first page enters the room first: it is the eldest, the host.
    if (id === 'hote') await until('hôte', async () => (await room(page))?.host);
  }
  const {hote, invite} = pages;
  step('deux pages dans la même salle', {code: CODE});
  const both = await until('rôles', async () => { const [a, b] = [await room(hote), await room(invite)]; return a?.host && b && !b.host && b.world ? {a, b} : null; }, 90000);
  assert.equal(both.a.hostId, both.b.hostId, 'les deux pages ont le même hôte');
  step('l’hôte tient la partie, l’invité reçoit son instantané', {host: both.a.hostId, snapshot: both.b.world.seq, bodies: both.b.world.bodies});

  // The seeder lands and lays on the host's game only; the guest's HUD follows it.
  await hook(hote, isles => isles.infestation.fast(150, 0.5, true));
  const counts = await until('compte suivi', async () => {
    const a = await hote.locator('[data-isles-infestation-count]').getAttribute('data-isles-infestation-count');
    const b = await invite.locator('[data-isles-infestation-count]').getAttribute('data-isles-infestation-count');
    return Number(a) > 0 && a === b ? {a, b} : null; }, 30000);
  step('le compte de l’invité est celui de l’hôte', counts);

  // The guest joins the host and each faces an adult of the host's game.
  const at = await hook(hote, isles => isles.actor());
  const guestAt = await hook(invite, (isles, p) => isles.infestation.moveTo(p.x + 6, p.z), {x: at.x, z: at.z});
  await hook(hote, isles => isles.infestation.clearNear(30));
  const theirs = await hook(hote, (isles, p) => isles.infestation.spawnAdult(p.x + 2, p.z), guestAt);
  const mine = await hook(hote, (isles, p) => isles.infestation.spawnAdult(p.x - 2, p.z), at);
  const seen = await until('créature vue chez l’invité', async () => (await room(invite)).world?.targets.find(t => t.id === 'inf:creature:' + theirs), 20000);
  await invite.waitForTimeout(1500);
  await shot(invite, '02-invite-voit-la-partie-de-l-hote');
  step('l’invité voit et vise les créatures de l’hôte', {target: seen.id, hp: seen.hp});

  // Rivalry: the guest's blow goes to the host, which kills and credits it; the host credits its own kill.
  for (let i = 0; i < 8; i++) {
    const left = (await room(invite)).world?.targets.find(t => t.id === 'inf:creature:' + theirs);
    if (!left) break;
    await hook(invite, (isles, p) => isles.infestation.roomStrike(p, 200), 'inf:creature:' + theirs);
    await invite.waitForTimeout(400);
  }
  await hook(hote, (isles, p) => isles.infestation.roomStrike(p, 1e4), 'inf:creature:' + mine);
  const board = await until('classement', async () => {
    const rows = await invite.locator('[data-isles-infestation-rank]').allTextContents();
    const total = await invite.locator('[data-isles-infestation-room-total]').getAttribute('data-isles-infestation-room-total');
    return total === '2' && rows.length === 2 ? {rows, total} : null; }, 20000);
  const hostRows = await hote.locator('[data-isles-infestation-rank]').allTextContents();
  assert.ok(board.rows.some(row => /Alpha .*1 créatures/.test(row)) && board.rows.some(row => /Bravo .*1 créatures/.test(row)), 'un fait chacun : ' + board.rows.join(' | '));
  assert.equal(hostRows.length, 2);
  await shot(invite, '03-classement-rivalite-et-total');
  step('rivalité et coopération : chacun son fait, la salle son total', {guest: board.rows, host: hostRows, total: board.total});

  // The side of the creatures: the guest asks for one, leads it, bites the host, gives it back.
  const lead = await hook(hote, (isles, p) => isles.infestation.spawnAdult(p.x + 8, p.z + 3), at);
  await invite.waitForTimeout(800);
  await invite.locator('[data-isles-infestation-room-command=creature]').click();
  const granted = await until('créature accordée', async () => { const r = await room(invite); return r.leading ? r : null; }, 20000);
  step('créature accordée par l’hôte', {leading: granted.leading, epoch: Object.values(granted.view.controllers)[0]?.epoch, asked: lead});
  const driver = await hook(hote, (isles, p) => isles.infestation.state().creatures.find(c => c.id === p) ?? null, granted.leading.creature);
  // The guest walks its creature towards the host with the game's own keys.
  const before = await room(invite);
  if (await invite.evaluate(() => window.__islesV1?.paused?.())) await invite.getByRole('button', {name: 'Reprendre la chasse', exact: true}).click();
  await invite.locator('[data-isles-play-v1] > canvas[tabindex="0"]').focus();
  await invite.keyboard.down('KeyW'); await invite.waitForTimeout(1600); await invite.keyboard.up('KeyW');
  await invite.waitForTimeout(800);
  const after = await room(invite);
  const hostSide = await hook(hote, (isles, p) => isles.infestation.state().creatures.find(c => c.id === p) ?? null, granted.leading.creature);
  const moved = Math.hypot(after.actor.x - before.actor.x, after.actor.z - before.actor.z);
  assert.ok(hostSide && Math.hypot(hostSide.x - after.actor.x, hostSide.z - after.actor.z) < 3, 'la créature de l’hôte suit l’invité');
  step('l’invité mène la créature, l’hôte la place', {moved: Number(moved.toFixed(2)), speedLimit: '5.2 m/s', host: hostSide && {x: hostSide.x, z: hostSide.z}, guest: after.actor, driverBefore: driver?.id});
  // A bite on the host, next to it.
  await hook(hote, (isles, p) => isles.infestation.moveTo(p.x + 1, p.z), after.actor);
  await hote.waitForTimeout(600);
  const hostHealth = (await room(hote)).health;
  await invite.waitForTimeout(400);
  await invite.locator('[data-isles-infestation-room-command=bite]').click();
  const bitten = await until('morsure', async () => { const h = (await room(hote)).health; return h < hostHealth ? h : null; }, 10000);
  await invite.waitForTimeout(600);
  await shot(invite, '04-invite-mene-une-creature');
  await shot(hote, '05-hote-mordu-par-la-creature-menee');
  step('la créature menée mord l’hôte', {before: hostHealth, after: bitten});
  await invite.locator('[data-isles-infestation-room-command=release]').click();
  await until('créature rendue', async () => !(await room(invite)).leading, 10000);
  step('la créature est rendue à la partie');
  report.errorsCount = report.errors.length;
  assert.deepEqual(report.errors, [], 'aucune erreur de page');
  report.result = 'PASS';
} catch (error) {
  report.result = 'FAIL'; report.failure = String(error?.stack ?? error);
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
