#!/usr/bin/env node
/** The Isles V1 · the systems of the Bible in Chromium (story ISLES-BIBLE-B): the menu and its modes, a scene I-SC played in
 * the world, the cable car of Mount Hollow on the move, the judgement of the clan at the altar, Grayhaven and its gauge,
 * the island of Nihon, the reverse hunt v2, and the trophy room aboard the hunter's ship.
 * WebGL runs on SwiftShader (software): frame rates here are not a player's. `--stages a,b` runs some stages only. */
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

const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-bible-20261213'));
const [viewWidth, viewHeight] = option('--viewport', '1280x720').split('x').map(Number);
const suffix = viewWidth === 1280 && viewHeight === 720 ? '' : '-' + viewWidth + 'x' + viewHeight;
const stages = new Set((option('--stages', 'menu,scene,cable,tribunal,grayhaven,nihon,reverse,trophies')).split(','));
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
const report = {schema: 1, date: '2026-12-13', story: 'ISLES-BIBLE-B', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + '\n'); };
const page = await (await browser.newContext({viewport: {width: viewWidth, height: viewHeight}, deviceScaleFactor: 1})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error) + (process.env.QA_STACK ? ' ' + error.stack : '')));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { name += suffix; const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
/** Overlaps between the left status panel and the rest of the HUD (top bar chips, bottom buttons, Bible panel): must be none. */
const hudOverlaps = () => page.evaluate(() => {
  const status = document.querySelector('aside[aria-label="État du chasseur"]')?.getBoundingClientRect();
  if (!status) return ['panneau absent'];
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const others = [...document.querySelectorAll('header > *'), ...document.querySelectorAll('[data-isles-fps-footer] button, [data-isles-fps-footer] summary, [data-isles-fps-footer] p')]
    .filter(el => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden');
  return others.filter(el => hit(status, el.getBoundingClientRect())).map(el => (el.textContent ?? '').trim().slice(0, 40));
});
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
const go = async (id, name, offset = [0, 0]) => {
  const site = size.sites.find(item => item.id === id);
  await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x + offset[0], z: site.z + offset[1]});
  if (name) await page.waitForFunction(expected => (document.querySelector('[data-isles-place]')?.textContent ?? '').includes(expected), name, {timeout: 30000});
  await page.waitForTimeout(3000);
  return site;
};
const bible = () => hook(isles => { const b = isles.bible(); return b && {view: b.view, flags: [...b.runtime.scenes.flags], tribunal: b.runtime.tribunal, cable: b.cable, cablePose: b.cablePose,
  travel: b.runtime.travel, season: b.runtime.season}; });

try {
  await page.goto(base + '/');
  await openHub();
  if (stages.has('menu')) {
    await page.locator('[data-isles-bible-modes]').scrollIntoViewIfNeeded().catch(() => {});
    await shot('01-menu-des-iles');
    step('menu des Îles', {cards: await page.locator('[data-isles-hub-v1] article h3').allInnerTexts()});
  }
  if (stages.has('reverse')) {
    // Reverse hunt v2: Frost Isle, its cold gauge; then back to the hub.
    await page.locator('[data-isles-reverse-choice=frostisle]').click();
    await page.locator('[data-isles-start=reverse]').click();
    await page.waitForFunction(() => window.__islesV1?.kind === 'reverse', null, {timeout: 60000});
    await page.waitForTimeout(8000);
    const gauges = await page.locator('[data-isles-reverse-hazard]').allInnerTexts();
    assert.ok(gauges.some(text => /Chaleur/.test(text)), 'jauge de froid');
    await shot('07-chasse-inversee-frost-isle');
    step('chasse inversée v2 sur Frost Isle', {gauges, maps: await hook(isles => isles.match?.()?.log?.slice(-3) ?? null)});
    // A fresh page for the archipelago, so each scene of the recipe starts from the same state.
    await page.goto(base + '/');
    await openHub();
  }
  await enterWorld();
  await page.waitForTimeout(2500);
  size = await hook(isles => isles.archipelago());
  if (stages.has('scene')) {
    await page.locator('[data-isles-scene]').waitFor({timeout: 30000});
    const first = await bible();
    assert.equal(first.view.scene?.id, 'I-SC-01');
    await shot('02-scene-i-sc-01-arrivee');
    step('scène I-SC-01 jouée dans le monde à la première partie', {scene: first.view.scene, season: first.view.season});
  }
  if (stages.has('cable')) {
    // Mount Hollow: the hunter waits for the cabin of K1 at a station, clings to it (G), and rides it over the void:
    // the camera follows him, so the cabin is in the middle of the frame, between the two stations, its cable in sight.
    const pose0 = (await bible()).cablePose;
    assert.ok(pose0, 'ligne du téléphérique');
    // The cabin waits 30 s at the lower station when the hunt begins; otherwise the recipe waits for its next stop at either end.
    await hook((isles, at) => isles.travel(at.x, at.z), {x: pose0.x + 30, z: pose0.z + 30});
    await page.waitForTimeout(2500);
    await page.waitForFunction(() => window.__islesV1.bible().cablePose.docked, null, {timeout: 600000, polling: 250});
    const docked = (await bible()).cablePose;
    // Onto the roof (the hold that lasts longest); the closed island keeps the army on alert, so the recipe calms it while riding.
    await hook((isles, at) => { isles.calm?.(); isles.place(at.x, at.z, at.y); }, {x: docked.x + 1, z: docked.z + 1, y: docked.y + 3.2});
    await page.keyboard.press('KeyG');
    await page.locator('[data-isles-riding]').waitFor({timeout: 10000});
    // Out of the station by some 70 m, over the slope: the grip of a Yautja on a roof lasts about a minute (islesHunterClingV1).
    await page.waitForFunction(at => { const b = window.__islesV1.bible(); window.__islesV1.calm?.(); return !b.cablePose.docked && Math.hypot(b.cablePose.x - at.x, b.cablePose.z - at.z) > 70; }, docked, {timeout: 300000, polling: 250});
    const a = await bible();
    await page.waitForTimeout(1500);
    const b = await bible();
    const moved = Math.hypot(b.cablePose.x - a.cablePose.x, b.cablePose.z - a.cablePose.z);
    assert.ok(moved > 0 && !b.cablePose.docked, 'la cabine roule entre les deux gares');
    const riding = await page.locator('[data-isles-riding]').innerText();
    const overlapsCable = await hudOverlaps();
    assert.deepEqual(overlapsCable, [], 'rien ne passe sous le panneau gauche');
    await shot('03-telepherique-mont-hollow');
    step('téléphérique du mont Hollow : à bord de la cabine, entre les deux gares', {a: a.cable, b: b.cable, pose: b.cablePose, moved, riding});
    // Down from the cabin before the next stage (a fall over the void is not the point here).
    await hook(isles => isles.calm?.());
  }
  if (stages.has('tribunal')) {
    await hook(isles => isles.bibleEvent({type: 'flag', flag: 'tribunal'}));
    await page.waitForTimeout(800);
    const summoned = await bible();
    assert.equal(summoned.tribunal.status, 'summoned');
    await go('9.1', 'Verdant');
    await page.waitForFunction(() => window.__islesV1.bible()?.runtime.tribunal.status !== 'summoned', null, {timeout: 30000});
    await page.waitForTimeout(1500);
    await shot('04-tribunal-jugement-du-clan');
    await page.waitForFunction(() => ['blamed', 'reparation', 'exiled'].includes(window.__islesV1.bible()?.runtime.tribunal.status), null, {timeout: 40000});
    const judged = await bible();
    step('jugement du clan à l’autel de Verdant', {tribunal: judged.tribunal, text: judged.view.tribunal});
  }
  if (stages.has('grayhaven')) {
    // Grayhaven, the quarantine: the base of 1985 and its point zero; the gauge rises by zone, the cordon counts its six.
    await hook(isles => isles.calm?.());
    await go('1N.3', 'Grayhaven', [20, 20]);
    await page.locator('[data-isles-grayhaven]').waitFor({timeout: 30000});
    await page.waitForTimeout(6000);
    const gray = await hook(isles => { const b = isles.bible(); return {contam: b.contam, hud: b.grayHud, gray: {phase: b.gray.phase, mission: b.gray.mission.id, traces: b.gray.traces}}; });
    assert.ok(gray.contam.gauge > 0, 'la jauge monte au point zéro');
    // The arrival does not follow the hunter here: the journey by the map ended I-SC-01 (islesStoryScenesV2 `release`).
    const sceneHere = (await bible()).view.scene?.id ?? null;
    assert.notEqual(sceneHere, 'I-SC-01', 'la scène d’arrivée ne reste pas active à Grayhaven');
    assert.ok((await bible()).flags.includes('islesWelcomed'));
    const overlapsGray = await hudOverlaps();
    assert.deepEqual(overlapsGray, [], 'rien ne passe sous le panneau gauche');
    const cordon = await page.locator('[data-isles-cordon]').evaluate(el => ({open: el.open, height: el.querySelector('summary').getBoundingClientRect().height}));
    assert.equal(cordon.open, false, 'cordon replié par défaut');
    await shot('05-grayhaven-point-zero');
    step('Grayhaven : contamination par zone au point zéro', {...gray, cordon, sceneHere});
  }
  if (stages.has('nihon')) {
    // Nihon, the new island east of Calder: its port, then its mountain shrine.
    await go('15.1', 'Nihon');
    const port = await hook(isles => ({place: document.querySelector('[data-isles-place]')?.textContent, bible: document.querySelector('[data-isles-bible-place]')?.textContent ?? null, actor: isles.actor?.()}));
    await shot('06-nihon-minato');
    step('Nihon : le port de Minato', port);
  }
  if (stages.has('trophies')) {
    // The trophy room aboard: a few trophies brought home, the lair of the falls discovered, the ship called and boarded.
    await go('9.1', 'Verdant', [40, 40]);
    await hook(isles => {
      isles.profilePatch({honor: 8200, lairs: ['verdant-chutes', 'frost-baleiniere'], trophies: [
        {id: 'qa1', kind: 'jaguar', label: 'jaguar', honor: 30, takenAtSeconds: 3600, place: 'Verdant'},
        {id: 'qa2', kind: 'lion', label: 'lion', honor: 40, takenAtSeconds: 90000, place: 'Tallgrass', named: "Hale's Pride"},
        {id: 'qa3', kind: 'braconnier', label: 'braconnier', honor: 25, takenAtSeconds: 180000, place: 'Verdant'},
        {id: 'qa4', kind: 'ours-brun', label: 'ours brun', honor: 28, takenAtSeconds: 250000, place: 'Hollowpine'},
        {id: 'qa5', kind: 'requin', label: 'requin', honor: 22, takenAtSeconds: 320000, place: 'The Shallows'},
        {id: 'qa6', kind: 'kost', label: 'l’arme de Kost', honor: 0, takenAtSeconds: 400000, place: 'Verdant'}]});
      isles.biblePatch({tribunal: {status: 'closed', day: 0, seconds: 0, line: 0, severity: 0, verdict: 'blame'}});
      isles.calm?.();
    });
    await page.locator('[data-isles-ship-call]').click();
    await page.waitForTimeout(500);
    const called = await bible();
    step('vaisseau appelé', {travel: called.travel, log: await hook(isles => isles.living().log)});
    await hook((isles, until) => isles.clock(until), called.travel.untilSeconds + 1);
    await page.locator('[data-isles-ship-open]').waitFor({timeout: 30000});
    await page.waitForTimeout(800);
    await shot('08-salle-des-trophees-vaisseau');
    step('salle des trophées dans le vaisseau', {room: await page.locator('[data-isles-trophy-room]').getAttribute('data-isles-trophy-room')});
  }
  assert.deepEqual(errors, []);
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report' + suffix + '.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
