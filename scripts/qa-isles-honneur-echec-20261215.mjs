#!/usr/bin/env node
/** The Isles V1 · lots I and J in Chromium (story ISLES-LOT-I-J, docs ISLES_DECISIONS_DESIGN_20261215.md GD2, GD10, GD4, IA9):
 * the blame of the clan after a second unarmed kill, the Bad Blood and his Enforcer after the third, the game over screen with
 * its two choices and the staging of the self-destruct, and the panel of the AI difficulty. The faults are injected by the QA
 * hook honorFault (the same push as a kill, with its loss of honour), not by an actual blow. Captures are JPEG.
 * WebGL runs on SwiftShader (software). `--stages a,b` runs some stages only. Adapted from qa-isles-bible-v1.mjs. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-honneur-echec-20261215'));
const [viewWidth, viewHeight] = option('--viewport', '1280x720').split('x').map(Number);
const suffix = viewWidth === 1280 && viewHeight === 720 ? '' : '-' + viewWidth + 'x' + viewHeight;
const stages = new Set((option('--stages', 'blame,badblood,gameover,difficulty')).split(','));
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
const publicRoot = path.join(root, 'public');
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  if (url.pathname === '/') { response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'}); response.end('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/isles.css"><div id="root"></div><script type="module" src="/isles.js"></script>'); return; }
  if (url.pathname === '/isles.js') { response.writeHead(200, {'Content-Type': 'text/javascript'}); response.end(js); return; }
  if (url.pathname === '/isles.css') { response.writeHead(200, {'Content-Type': 'text/css'}); response.end(css); return; }
  const file = path.join(publicRoot, path.normalize(decodeURIComponent(url.pathname)));
  if (file.startsWith(publicRoot)) try { const bytes = await readFile(file); response.writeHead(200); response.end(bytes); return; } catch { /* 404 */ }
  response.writeHead(404); response.end();
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const report = {schema: 1, date: '2026-12-15', story: 'ISLES-LOT-I-J', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + '\n'); };
const page = await (await browser.newContext({viewport: {width: viewWidth, height: viewHeight}, deviceScaleFactor: 1})).newPage();
// ISLES-HUD-BIOMASK-V2: this recipe checks the Bible systems and the detailed panels side by side (overlaps, cordon fold, ship,
// Grayhaven box), so it plays with the « HUD complet » preference, where those panels stay open as before.
await page.addInitScript(() => { try { localStorage.setItem('yautja.isles.hud.v1', JSON.stringify({layout: 'full'})); } catch { /* storage closed */ } });
const errors = [];
page.on('pageerror', error => errors.push(String(error) + (process.env.QA_STACK ? ' ' + error.stack : '')));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
// JPEG only (disk nearly full; no traces).
const shot = async name => { name += suffix; const buffer = await page.screenshot({type: 'jpeg', quality: 72}); await writeFile(path.join(out, name + '.jpg'), buffer);
  report.captures.push({file: name + '.jpg', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
const openHub = async () => {
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor({timeout: 60000});
};
const enterWorld = async () => {
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await page.locator('[data-isles-bible]').waitFor({timeout: 60000});
};
let size = null;
const go = async (id, offset = [0, 0]) => {
  const site = size.sites.find(item => item.id === id);
  await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x + offset[0], z: site.z + offset[1]});
  await page.waitForTimeout(3000);
  return site;
};
const standing = () => hook(isles => { const b = isles.bible(); return b && {view: b.view.standing, badBlood: b.runtime.badBlood}; });

try {
  await page.goto(base + '/');
  await openHub();
  await enterWorld();
  size = await hook(isles => isles.archipelago());
  step('archipel ouvert', {sites: size.sites?.length ?? 0});
  if (size.sites?.length) await go('9.1', [60, 60]);
  await hook(isles => { isles.calm?.(); isles.setHour?.(11); isles.forceWeather?.('clair'); });
  if (stages.has('blame')) {
    await hook(isles => isles.honorFault(1));
    await page.waitForTimeout(1500);
    await hook(isles => isles.honorFault(1));
    await page.waitForFunction(() => /Blâmé par le clan/.test(document.querySelector('[data-isles-blame]')?.textContent ?? ''), null, {timeout: 20000});
    await openHudDrawer(page, 'clan');
    await page.locator('[data-isles-blame]').scrollIntoViewIfNeeded().catch(() => {});
    const s = await standing();
    assert.equal(s.badBlood.status, 'clan');
    await shot('01-blame-du-clan');
    step('blâme du clan', {blame: s.view.blame, log: (await hook(isles => isles.living().log)).slice(-4)});
  }
  if (stages.has('badblood')) {
    await hook(isles => isles.honorFault(1));
    await page.waitForFunction(() => window.__islesV1.bible()?.runtime.badBlood.status === 'bad-blood', null, {timeout: 20000});
    const declared = await standing();
    assert.ok(declared.badBlood.enforcerAtSeconds !== null, 'Enforcer envoyé à une date fixée');
    // The date is 120 game seconds later; the recipe brings it to now so the capture does not wait (the date itself is tested in Node).
    await hook(isles => { const b = isles.bible().runtime.badBlood; isles.biblePatch({badBlood: {...b, enforcerAtSeconds: 0}}); });
    await page.waitForFunction(() => window.__islesV1.boss()?.boss === 'enforcer', null, {timeout: 30000});
    await page.waitForTimeout(2500);
    await hook(isles => isles.calm?.());
    await openHudDrawer(page, 'clan');
    await shot('02-bad-blood-et-enforcer');
    step('Bad Blood et Enforcer', {standing: declared.view, enforcerAt: declared.badBlood.enforcerAtSeconds, boss: await hook(isles => isles.boss()?.boss), log: (await hook(isles => isles.living().log)).slice(-5)});
  }
  if (stages.has('gameover')) {
    await hook(isles => { isles.calm?.(); isles.suite2Fall(); });
    await page.locator('[data-isles-game-over=choice]').waitFor({timeout: 20000});
    await page.waitForFunction(() => !document.querySelector('[data-isles-game-over-choice=rise]')?.disabled, null, {timeout: 10000});
    await shot('03-game-over-deux-choix');
    step('game over : deux choix', {options: await page.locator('[data-isles-game-over-choice]').allInnerTexts()});
    const before = await hook(isles => ({profile: JSON.stringify(isles.profile?.() ?? null), alert: isles.alert?.() ?? null, people: isles.people?.()?.length ?? null}));
    await page.locator('[data-isles-game-over-choice=selfDestruct]').click();
    await page.locator('[data-isles-game-over=selfDestruct]').waitFor({timeout: 10000});
    await page.waitForFunction(() => Number(document.querySelector('[data-isles-gauntlet]')?.getAttribute('data-isles-gauntlet') ?? 0) >= 3, null, {timeout: 20000});
    await shot('04-autodestruction-mise-en-scene');
    step('autodestruction : mise en scène', {line: await page.locator('[data-isles-self-destruct-line]').innerText()});
    await page.waitForFunction(() => !document.querySelector('[data-isles-game-over]') && window.__islesV1.living().health > 0, null, {timeout: 30000})
      .catch(async error => { process.stdout.write(JSON.stringify(await hook(isles => ({over: isles.gameOver(), health: isles.living().health}))) + '\n'); throw error; });
    await page.waitForTimeout(1500);
    const after = await hook(isles => ({alert: isles.alert?.() ?? null, log: isles.living().log.slice(-3), health: isles.living().health}));
    await shot('05-releve-apres-autodestruction');
    step('relève sans conséquence', {before: {alert: before.alert}, after});
  }
  if (stages.has('difficulty')) {
    await hook(isles => isles.calm?.());
    await page.locator('[data-isles-suite-toggle]').click();
    await page.locator('[data-isles-suite-tab=reglages]').click();
    await page.locator('[data-isles-ai-preset=aine]').check();
    await page.waitForFunction(() => document.querySelector('[data-isles-ai-difficulty]')?.getAttribute('data-isles-ai-difficulty') === 'aine', null, {timeout: 10000});
    await page.locator('[data-isles-ai-slider=reaction]').fill('1.2');
    await page.waitForFunction(() => document.querySelector('[data-isles-ai-difficulty]')?.getAttribute('data-isles-ai-difficulty') === 'personnalise', null, {timeout: 10000});
    await page.locator('[data-isles-ai-difficulty]').scrollIntoViewIfNeeded();
    const m = await hook(isles => isles.aiMultipliers());
    assert.equal(m.reaction, 1.2);
    await shot('06-panneau-difficulte-ia');
    step('panneau de difficulté', {multipliers: m});
  }
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  process.stdout.write('erreurs de page : ' + errors.length + '\n');
} catch (error) {
  report.failure = String(error?.stack ?? error); report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  await shot('zz-echec').catch(() => {});
  throw error;
} finally {
  await browser.close(); server.close();
}
