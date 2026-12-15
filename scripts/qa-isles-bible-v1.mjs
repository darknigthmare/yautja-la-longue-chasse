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

/** ISLES-HUD-BIOMASK-V2: on-demand panels live in drawers; open one through its rail button (no-op when already open or in the full HUD). */
const openHudDrawer = async (target, id) => { if (await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-drawer') !== id && await target.locator('[data-isles-play-v1]').getAttribute('data-isles-hud-layout') === 'biomask') await target.locator(`[data-isles-hud-drawer-toggle=${id}]`).click(); };
const root = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : fallback; };
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-bible-20261213'));
const [viewWidth, viewHeight] = option('--viewport', '1280x720').split('x').map(Number);
const suffix = viewWidth === 1280 && viewHeight === 720 ? '' : '-' + viewWidth + 'x' + viewHeight;
const stages = new Set((option('--stages', 'menu,scene,cable,tribunal,grayhaven,nihon,reverse,trophies,mara,judgement,beast,scramble,enforcer,dive,annex')).split(','));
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
// ISLES-HUD-BIOMASK-V2: this recipe checks the Bible systems and the detailed panels side by side (overlaps, cordon fold, ship,
// Grayhaven box), so it plays with the « HUD complet » preference, where those panels stay open as before.
await page.addInitScript(() => { try { localStorage.setItem('yautja.isles.hud.v1', JSON.stringify({layout: 'full'})); } catch { /* storage closed */ } });
const errors = [];
page.on('pageerror', error => errors.push(String(error) + (process.env.QA_STACK ? ' ' + error.stack : '')));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { name += suffix; const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
/** Overlaps between the left status panel and the rest of the HUD (top bar chips, bottom buttons, Bible panel): must be none. */
const hudOverlaps = async () => { await openHudDrawer(page, 'etat'); return page.evaluate(() => {
  const status = document.querySelector('aside[aria-label="État du chasseur"]')?.getBoundingClientRect();
  if (!status) return ['panneau absent'];
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const others = [...document.querySelectorAll('header > *'), ...document.querySelectorAll('[data-isles-fps-footer] button, [data-isles-fps-footer] summary, [data-isles-fps-footer] p')]
    .filter(el => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden');
  return others.filter(el => hit(status, el.getBoundingClientRect())).map(el => (el.textContent ?? '').trim().slice(0, 40));
}); };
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
    // The ferry quay runs from the west shore into the sea: no water between its sea end and the land (the ground as walked).
    await hook((isles, at) => { isles.calm?.(); isles.place(at.x - 470, at.z, 1); }, {x: port.actor.x, z: port.actor.z});
    await page.waitForTimeout(2500);
    const quay = await hook((isles, at) => { const kinds = [];
      for (let dx = -556; dx <= -420; dx += 4) kinds.push(isles.mapTileAt(at.x + dx, at.z).kind);
      return {kinds, seaAtEnd: isles.mapTileAt(at.x - 556, at.z + 10).kind}; }, {x: port.actor.x, z: port.actor.z});
    assert.ok(!quay.kinds.includes('water'), 'le quai touche la côte');
    assert.equal(quay.seaAtEnd, 'water', 'le bout du quai est en mer');
    await shot('20-nihon-quai-de-minato');
    step('Nihon : le port de Minato', {...port, quay});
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
  const gray = () => hook(isles => isles.grayhaven());
  const zoneCentre = id => size.sites.find(item => item.id === id);
  if (stages.has('mara')) {
    // I-GH-06 on the roof of the store of Ashgrove: Mara la Grise and the bracelet of Vash'Tar; down, she waits for the choice.
    await hook(isles => { isles.calm?.(); isles.forceWeather?.('clair'); isles.setHour?.(10); });
    await go('1N.4', null);
    await hook(isles => isles.grayPatch({mission: {id: 'I-GH-06', step: 2}, gauge: 0}));
    const store = zoneCentre('1N.4');
    await hook((isles, at) => isles.place(at.x, at.z, 0), {x: store.x + 76 + 9, z: store.z - 186 + 9});
    await page.waitForFunction(() => window.__islesV1.grayhaven().mara?.status === 'fighting', null, {timeout: 30000});
    // Up on the roof with her (the hunter climbs; the recipe sets him there).
    const roof = await hook(isles => isles.boss().origin);
    const inward = {x: roof.x - (store.x + 76), z: roof.z - (store.z - 186)}, norm = Math.hypot(inward.x, inward.z) || 1;
    await hook((isles, at) => isles.place(at.x, at.z, at.y), {x: roof.x + inward.x / norm * 7, z: roof.z + inward.z / norm * 7, y: roof.y});
    await page.waitForFunction(() => document.querySelector('[data-isles-gray-duel]'), null, {timeout: 10000});
    await page.waitForTimeout(2500);
    await shot('09-grayhaven-duel-mara');
    const fighting = await gray();
    step('Grayhaven : duel contre Mara la Grise sur le toit du magasin', {mara: fighting.mara, duel: await page.locator('[data-isles-gray-duel]').innerText()});
    // The body down to the count of the bracelet, then the blade tears it off: Mara is down, disarmed.
    for (let i = 0; i < 40 && (await gray()).mara.countdown === null; i++) { await hook(isles => { isles.calm?.(); isles.grayPatch({maraHit: {damage: 20, weapon: 'blade'}}); }); await page.waitForTimeout(150); }
    const counting = await gray();
    assert.ok(counting.mara.countdown !== null, 'le bracelet compte');
    for (let i = 0; i < 20 && (await gray()).mara.status === 'fighting'; i++) { await hook(isles => isles.grayPatch({maraHit: {damage: 30, weapon: 'blade', target: 'bracelet'}})); await page.waitForTimeout(150); }
    await page.locator('[data-isles-gray-choice=mara]').waitFor({timeout: 10000});
    const options = await page.locator('[data-isles-gray-option]').evaluateAll(list => list.map(el => el.getAttribute('data-isles-gray-option')));
    assert.ok(options.includes('spare') && options.includes('finish') && !options.includes('fallen'), 'les choix offerts : ' + options);
    await shot('10-grayhaven-mara-a-terre-choix');
    await page.locator('[data-isles-gray-option=spare]').click();
    await page.waitForFunction(() => window.__islesV1.grayhaven().flags.includes('maraSpared'), null, {timeout: 15000});
    const spared = await gray();
    step('Mara à terre : le choix l’épargner', {counting: counting.mara, options, flags: spared.flags, mission: spared.mission, log: await hook(isles => isles.living().log)});
  }
  if (stages.has('judgement')) {
    // I-SC-GH-08 at the altar of Verdant: Sœur-de-Pierre's four lines, then the word of the hunter on Vash'Tar.
    await hook(isles => { isles.calm?.(); isles.grayPatch({phase: 'judgement', gauge: 0}); });
    await go('9.1', 'Verdant');
    const altar = zoneCentre('9.1');
    await hook((isles, at) => isles.place(at.x, at.z, 0), {x: altar.x + 6, z: altar.z + 6});
    await page.locator('[data-isles-gray-choice=lines]').waitFor({timeout: 20000});
    await page.waitForTimeout(1200);
    for (let i = 0; i < 6 && !(await page.locator('[data-isles-gray-choice=judgement]').count()); i++) { await page.keyboard.press('Slash'); await page.waitForTimeout(700); }
    await page.locator('[data-isles-gray-choice=judgement]').waitFor({timeout: 30000});
    const lines = await page.locator('[data-isles-gray-choice=judgement] p').evaluateAll(list => list.map(el => el.textContent));
    assert.ok(lines.length >= 5, 'les quatre répliques et la question');
    await shot('11-autel-jugement-de-vashtar');
    await page.locator('[data-isles-gray-option=erase]').click();
    await page.waitForFunction(() => window.__islesV1.grayhaven().sentence === 'erase', null, {timeout: 15000});
    const judged = await gray();
    step('jugement de Vash’Tar à l’autel : effacer son nom', {lines, sentence: judged.sentence, phase: judged.phase, flags: judged.flags});
  }
  if (stages.has('beast')) {
    // Night on Grayhaven: a beast leaves its den, smells the hunter through his camouflage, and comes for him.
    await hook(isles => { isles.calm?.(); isles.grayPatch({gauge: 0.3}); });
    await go('1N.3', 'Grayhaven');
    // A night whose beast sleeps in the open (the burnt forest or the crater), not under the store of Ashgrove.
    let beasts = [];
    for (let night = 0; night < 8; night++) {
      await hook(isles => { isles.setHour?.(23); isles.forceWeather?.('clair'); });
      await page.waitForTimeout(900);
      beasts = (await gray()).beasts;
      if (beasts.some(beast => ['taniere-foret', 'taniere-cratere'].includes(beast.den.id))) break;
      await hook(isles => isles.setHour?.(12));
      await page.waitForTimeout(300);
    }
    const open = beasts.find(beast => ['taniere-foret', 'taniere-cratere'].includes(beast.den.id)) ?? beasts[0];
    assert.ok(open, 'une bête cette nuit');
    const den = open.den;
    const site = size.sites.filter(item => item.id.startsWith('1N.')).sort((a, b) => Math.hypot(a.x - den.x, a.z - den.z) - Math.hypot(b.x - den.x, b.z - den.z))[0];
    await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x, z: site.z});
    await page.waitForTimeout(2500);
    // On open ground some 18 m from the den: the first of eight directions whose tile is walkable street or soil.
    const stand = await hook((isles, d) => { const g = isles.grayhaven();
      for (let k = 0; k < 16; k++) { const angle = k * Math.PI / 8, x = d.x + Math.cos(angle) * 18, z = d.z + Math.sin(angle) * 18, t = g.tileAt(x, z);
        if (t && !['building', 'roof', 'wall', 'water', 'ruin', 'crate', 'pillar'].includes(t.kind) && !/tree|pine|palm/.test(t.kind)) { isles.setHour?.(23); isles.place(x, z, Math.max(0, t.height)); return {x, z, kind: t.kind}; } }
      return null; }, den);
    assert.ok(stand, 'un sol libre près de la tanière');
    // At night the hunter sees through the biomask (X): the beast stands out by its heat.
    await page.keyboard.press('KeyX');
    await page.waitForFunction(id => { const isles = window.__islesV1, a = isles.actor(), b = isles.grayhaven().beasts.find(item => item.den.id === id);
      return b && ['stalk', 'windup', 'charge', 'maul'].includes(b.mode) && Math.hypot(b.x - a.x, b.z - a.z) < 10; }, open.den.id, {timeout: 90000, polling: 100});
    await hook(isles => isles.calm?.());
    await shot('12-grayhaven-bete-de-la-quarantaine');
    const hunting = (await gray()).beasts;
    const prey = hunting.find(beast => beast.den.id === open.den.id);
    for (let i = 0; i < 20 && (await gray()).beasts.find(beast => beast.id === prey.id).mode !== 'dead'; i++) { await hook((isles, id) => { isles.calm?.(); isles.grayPatch({beastHit: {id, damage: 40, blade: true}}); }, prey.id); await page.waitForTimeout(200); }
    const after = (await gray()).beasts.find(beast => beast.id === prey.id);
    assert.equal(after.mode, 'dead', 'la bête tombe');
    step('Grayhaven : la bête de la quarantaine sort la nuit et chasse au flair', {hunting, after, log: await hook(isles => isles.living().log)});
  }
  if (stages.has('enforcer')) {
    // A Bad Blood of the Isles at the date of his Enforcer: one of the clan comes from behind, in heavy armour, and hunts him.
    await hook(isles => { isles.calm?.(); isles.setHour?.(10); isles.forceWeather?.('clair'); });
    await go('9.1', 'Verdant', [60, 60]);
    await hook(isles => { const b = isles.bible().runtime.badBlood; isles.biblePatch({badBlood: {...b, status: 'bad-blood', declaredAtSeconds: 0, enforcerAtSeconds: 0, redemption: null}}); });
    await page.waitForFunction(() => window.__islesV1.boss()?.boss === 'enforcer', null, {timeout: 20000});
    const came = await hook(isles => { const b = isles.boss(), a = isles.actor(); return {x: b.x, z: b.z, health: b.health, meters: Math.hypot(b.x - a.x, b.z - a.z)}; });
    assert.ok(came.meters > 30, 'il arrive de loin, derrière le chasseur');
    // La traque: he keeps his range and shoots with the shoulder cannon.
    await page.waitForFunction(() => window.__islesV1.living().health < 100, null, {timeout: 60000, polling: 200});
    const shot1 = await hook(isles => ({boss: isles.boss(), health: isles.living().health}));
    // Wounded by half, he cuts his cannon and comes to the blades.
    await hook(isles => { isles.calm?.(); isles.bossHit(240); });
    await page.waitForFunction(() => { const isles = window.__islesV1, b = isles.boss(), a = isles.actor(); return b && b.phase === 1 && Math.hypot(b.x - a.x, b.z - a.z) < 6; }, null, {timeout: 60000, polling: 100});
    await hook(isles => isles.calm?.());
    await shot('15-bad-blood-enforcer-du-clan');
    const fight = await hook(isles => ({boss: isles.boss(), health: isles.living().health, log: isles.living().log, next: isles.bible().runtime.badBlood.enforcerAtSeconds}));
    assert.ok(fight.next > 0, 'le prochain Enforcer est tiré');
    // Fallen: no trophy, no step of a mission; another will come.
    await hook(isles => { isles.calm?.(); isles.bossHit(400); });
    await page.waitForFunction(() => window.__islesV1.boss()?.status === 'defeated', null, {timeout: 10000});
    const fallen = await hook(isles => ({boss: isles.boss(), log: isles.living().log}));
    assert.ok(!fallen.boss.defeated.includes('enforcer') && fallen.log.some(line => line.includes('Le clan en enverra un autre')), 'il tombe sans compter comme un boss de mission');
    // A second one comes; the hunter redeemed, the Enforcer goes away.
    await go('15.1', 'Nihon');
    await page.waitForFunction(() => !window.__islesV1.boss(), null, {timeout: 10000});
    await hook(isles => { const b = isles.bible().runtime.badBlood; isles.biblePatch({badBlood: {...b, enforcerAtSeconds: 0}}); });
    await page.waitForFunction(() => window.__islesV1.boss()?.status === 'fighting', null, {timeout: 20000});
    await hook(isles => { const b = isles.bible().runtime.badBlood; isles.biblePatch({badBlood: {...b, status: 'clan', declaredAtSeconds: null, enforcerAtSeconds: null}}); });
    await page.waitForFunction(() => !window.__islesV1.boss(), null, {timeout: 10000});
    step('Bad Blood : un Enforcer du clan vient de derrière, tire de loin puis vient aux lames ; il tombe sans trophée et repart si le chasseur est racheté', {came, shot1, fight, fallen: fallen.log});
  }
  if (stages.has('dive')) {
    // The harbour of Minato: in the water off the quay, B held dives; the breath goes down; released, the hunter comes up.
    await hook(isles => { isles.calm?.(); isles.setHour?.(11); isles.forceWeather?.('clair'); });
    const port = await go('15.1', 'Nihon');
    const water = await hook((isles, at) => { const g = isles.grayhaven();
      for (let r = 20; r < 600; r += 10) for (let k = 0; k < 24; k++) { const angle = k * Math.PI / 12, x = at.x + Math.cos(angle) * r, z = at.z + Math.sin(angle) * r, t = g.tileAt(x, z);
        if (t?.kind === 'water' && [[6, 0], [-6, 0], [0, 6], [0, -6]].every(([dx, dz]) => g.tileAt(x + dx, z + dz)?.kind === 'water')) { isles.place(x, z, 0); return {x, z, r}; } }
      return null; }, {x: port.x, z: port.z});
    assert.ok(water, 'de l’eau près du port');
    await page.waitForFunction(() => window.__islesV1.actor().swimming, null, {timeout: 10000});
    await page.keyboard.down('KeyB');
    await page.waitForFunction(() => window.__islesV1.bible().swim.submerged, null, {timeout: 5000});
    await page.waitForTimeout(2500);
    const under = await hook(isles => ({swim: isles.bible().swim, actor: isles.actor(), hud: document.querySelector('[data-isles-swim]')?.textContent, log: isles.living().log}));
    assert.ok(under.swim.breath < 60, 'le souffle baisse');
    assert.equal(await page.locator('[data-isles-swim-under=yes]').count(), 1);
    await shot('16-nihon-plongee');
    await page.keyboard.up('KeyB');
    await page.waitForFunction(() => !window.__islesV1.bible().swim.submerged, null, {timeout: 5000});
    step('Plongée : B maintenu dans l’eau, le chasseur passe sous la surface et retient son souffle', {water, under});
  }
  if (stages.has('annex')) {
    // The bodies of the side missions: the cages of the poachers' camp (I-AN-01), the plane of the hidden runway (I-AN-03,
    // started by the radio of Verdant), the sharks of the passes at night (I-AN-05).
    const actors = () => hook(isles => isles.annexActors());
    const annexState = () => hook(isles => { const a = isles.bible().runtime.annexes; return {active: a.active, done: a.done}; });
    await hook(isles => { isles.calm?.(); isles.setHour?.(10); isles.forceWeather?.('clair'); });
    await go('9.4', 'Verdant');
    await page.waitForFunction(() => window.__islesV1.annexActors().filter(item => item.type === 'cage').length >= 5, null, {timeout: 30000});
    const cages = (await actors()).filter(item => item.type === 'cage');
    await hook((isles, at) => isles.place(at.x + 2.5, at.z, isles.actor().y), cages[0]);
    await page.waitForTimeout(800);
    await page.keyboard.press('KeyG');
    await page.waitForFunction(() => window.__islesV1.annexActors().some(item => item.type === 'cage' && item.used), null, {timeout: 5000});
    await hook(isles => isles.calm?.());
    await shot('17-annexe-les-cages');
    const camp = {cages: (await actors()).filter(item => item.type === 'cage').map(item => ({x: Math.round(item.x), z: Math.round(item.z), used: item.used})), annexes: await annexState()};
    // The radio of Verdant opens the hidden runway: its plane runs back and forth.
    await page.waitForFunction(() => window.__islesV1.annexActors().some(item => item.type === 'avion-brousse'), null, {timeout: 90000, polling: 500});
    const plane0 = (await actors()).find(item => item.type === 'avion-brousse');
    await hook((isles, at) => isles.place(at.home.x + 14, at.home.z + 60, isles.actor().y), plane0);
    await page.waitForTimeout(3000);
    // Beside the plane, where it will be in a second (14 m/s along its heading), a little to its right.
    await hook((isles, id) => { const at = isles.annexActors().find(item => item.id === id); isles.calm?.(); isles.place(at.x + 9, at.z + Math.cos(at.facing) * 14, isles.actor().y); }, plane0.id);
    await page.waitForTimeout(400);
    await shot('18-annexe-la-piste-avion');
    const moving = (await actors()).find(item => item.id === plane0.id);
    assert.ok(Math.hypot(moving.x - plane0.x, moving.z - plane0.z) > 5, 'l’avion roule');
    await page.waitForFunction(() => { const a = window.__islesV1.bible().runtime.annexes.active['I-AN-03']; return a && (a.step ?? a.index ?? 1) >= 1; }, null, {timeout: 20000}).catch(() => {});
    await hook((isles, id) => isles.annexHit(id, 400), plane0.id);
    await page.waitForFunction(() => window.__islesV1.annexActors().every(item => item.type !== 'avion-brousse' || item.destroyed), null, {timeout: 5000}).catch(() => {});
    await page.waitForFunction(() => !!window.__islesV1.bible().runtime.annexes.done['I-AN-03'], null, {timeout: 20000});
    // Night on the passes of the shallows: the sharks circle; one bites a swimmer.
    await hook(isles => { isles.calm?.(); isles.setHour?.(23); });
    await go('10.2', null);
    await page.waitForFunction(() => window.__islesV1.annexActors().filter(item => item.type === 'requin').length >= 3, null, {timeout: 30000});
    const shark = (await actors()).find(item => item.type === 'requin');
    // On its round, 1.5 s ahead of it (islesBibleAnnexActorsV1.json: requin, 3 m/s on 12 m).
    const water = await hook((isles, id) => { const at = isles.annexActors().find(item => item.id === id), g = isles.grayhaven();
      const angle = Math.atan2(at.z - at.home.z, at.x - at.home.x) + 3 * 1.5 / 12, x = at.home.x + Math.cos(angle) * 12, z = at.home.z + Math.sin(angle) * 12;
      isles.place(x, z, 0); return {kind: g.tileAt(x, z)?.kind, at}; }, shark.id);
    assert.ok(['water', 'ford'].includes(water.kind), 'les requins tournent dans l’eau des passes');
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => window.__islesV1.living().log.some(line => line.startsWith('Un requin mord')), null, {timeout: 30000, polling: 50});
    await shot('19-annexe-les-requins');
    const sharks = {swimming: (await hook(isles => isles.actor())).swimming, log: (await hook(isles => isles.living().log))};
    step('Annexes I-AN : cages ouvertes au camp, avion détruit sur la piste (mission accomplie), requins qui mordent un nageur', {camp, done: (await annexState()).done, sharks});
  }
  if (stages.has('scramble')) {
    // The point zero, gauge high: the visions of the biomask drop by moments and the HUD troubles; full, the mask is blind.
    await hook(isles => { isles.calm?.(); isles.setHour?.(11); isles.grayPatch({gauge: 0.8}); });
    await go('1N.3', 'Grayhaven', [20, 20]);
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => window.__islesV1.grayhaven().scrambled, null, {timeout: 20000});
    await page.waitForFunction(() => document.querySelector('[data-isles-scramble-overlay=scrambled]'), null, {timeout: 10000});
    const samples = [];
    for (let i = 0; i < 12; i++) { samples.push((await gray()).scramble.visionOn); await page.waitForTimeout(500); }
    assert.ok(samples.includes(true) && samples.includes(false), 'les visions décrochent par moments : ' + samples.join(','));
    await shot('13-grayhaven-biomask-brouille');
    await hook(isles => isles.grayPatch({gauge: 1}));
    await page.waitForFunction(() => document.querySelector('[data-isles-scramble-overlay=blind]'), null, {timeout: 20000});
    const blind = await gray();
    assert.equal(blind.vision, 'normal');
    await shot('14-grayhaven-biomask-aveugle');
    step('Grayhaven : biomask brouillé puis aveugle au point zéro', {samples, blind: {scramble: blind.scramble, tiers: blind.tiers, vision: blind.vision}});
  }
  assert.deepEqual(errors, []);
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report' + suffix + '.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
