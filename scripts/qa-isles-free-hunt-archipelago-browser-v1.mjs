#!/usr/bin/env node
/** The Isles V1 · the free hunt in the whole archipelago, in Chromium: the menu label, the contracts of the day read at the
 * altar of Verdant, a contract filled, the bounty of Verdant found and claimed, its trophy brought back to the lair, the
 * board kept in the profile, a profile written before the board, and the contracts of another island.
 * Same launch as scripts/qa-isles-archipelago-browser-v1.mjs; captures at deviceScaleFactor 2.
 * WebGL runs on SwiftShader (software): frame rates here are not a player's. */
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
const out = path.resolve(root, option('--output', 'production/qa/evidence/isles-free-hunt-archipelago-20261205'));
const publicRoots = [path.join(root, 'public'), ...(option('--public', '') ? [path.resolve(option('--public'))] : [])];
/** A seed whose contracts of Verdant on day 0 ask for armed poachers (tests/isles-archipelago-hunt-v1.test.mjs checks the draw is seeded). */
const SEED = Number(option('--seed', '20262'));
const PROFILE_KEY = 'yautja.isles.profile.v1';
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
const report = {schema: 1, date: '2026-12-05', renderer: 'Chromium headless, WebGL2 via SwiftShader (software)', viewport: '1280 × 720, deviceScaleFactor 2', seed: SEED,
  steps: [], captures: []};
const browser = await chromium.launch({executablePath: option('--chromium', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'),
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const step = (name, data = {}) => { report.steps.push({step: name, ...data}); process.stdout.write('✓ ' + name + '\n'); };
const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 2})).newPage();
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
const shot = async name => { const buffer = await page.screenshot(); await writeFile(path.join(out, name + '.png'), buffer);
  report.captures.push({file: name + '.png', sha256: createHash('sha256').update(buffer).digest('hex')}); };
const hook = (body, arg) => page.evaluate(([source, value]) => new Function('isles', 'arg', 'return (' + source + ')(isles, arg)')(window.__islesV1, value), [body.toString(), arg]);
/** Lets the game draw `count` frames (software rendering is slow: a fixed wait is not a frame). */
const frames = (count = 2) => page.evaluate(n => new Promise(resolve => { const tick = () => (n-- > 0 ? requestAnimationFrame(tick) : resolve()); requestAnimationFrame(tick); }), count);
/** A key pressed once and read by the next frame of the game. */
const press = async code => { await page.keyboard.down(code); await frames(2); await page.keyboard.up(code); await frames(1); };
const text = selector => page.locator(selector).innerText();
const stored = () => page.evaluate(key => JSON.parse(window.localStorage.getItem(key) ?? 'null'), PROFILE_KEY);

const openHub = async () => {
  await page.locator('[data-menu-section=modes]').click();
  await page.locator('[data-menu-action=the-isles]').waitFor();
};
const enterArchipelago = async () => {
  // The hub keeps one seed for every play: the field of the reverse hunt sets it.
  await page.locator('[data-isles-hub-v1] input[type=number]').fill(String(SEED));
  await page.locator('[data-isles-start=world]').click();
  await page.waitForFunction(() => window.__islesV1?.kind === 'world', null, {timeout: 60000});
  await page.locator('[data-isles-place]').waitFor({timeout: 60000});
  await openHudDrawer(page, 'contrats');
  await page.locator('[data-isles-hunt-board]').waitFor({timeout: 60000});
  await frames(6);
};
let sites = [];
const go = async (id, name) => {
  const site = sites.find(item => item.id === id);
  assert.ok(site, 'lieu connu : ' + id);
  await hook((isles, at) => isles.travel(at.x, at.z), {x: site.x, z: site.z});
  await page.waitForFunction(expected => (document.querySelector('[data-isles-place]')?.textContent ?? '').includes(expected), name, {timeout: 60000});
  await frames(8);
  return site;
};
/** The four sides the hunter is put on beside a target, facing it: on a slope, one side may stand too low for the blades. */
const SIDES = [[-1.4, 0, Math.PI / 2], [1.4, 0, -Math.PI / 2], [0, -1.4, 0], [0, 1.4, Math.PI]];
/** Wrist blades on one person until it falls: the hunter is put beside it, facing it, before each blow (a real key press,
 * read by the next frame of the game). */
const bladePerson = async (id, blows = 24) => {
  for (let n = 0; n < blows; n++) {
    const target = await hook((isles, wanted) => isles.people().find(p => p.id === wanted) ?? null, id);
    if (!target) return null;
    if (target.dead) return target;
    const [dx, dz, facing] = SIDES[n % SIDES.length];
    await hook((isles, [p, x, z, f]) => { isles.calm(); isles.place(p.x + x, p.z + z, p.y); isles.actor().facing = f; }, [target, dx, dz, facing]);
    await press('KeyE');
  }
  return hook((isles, wanted) => isles.people().find(p => p.id === wanted && p.dead) ?? null, id);
};

try {
  // --- The main menu says what the mode is now.
  await page.goto(base + '/');
  await openHub();
  const label = await text('[data-menu-action=the-isles]');
  assert.doesNotMatch(label, /Île de test et Chasse inversée sur Verdant/);
  assert.match(label, /Archipel ouvert de 48 × 49 km/);
  assert.match(label, /chasse libre/);
  await shot('01-menu-libelle-the-isles');
  step('menu principal : le libellé de The Isles décrit l’archipel et la chasse libre', {label: label.replace(/\s+/g, ' ')});
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  assert.match(await text('[data-isles-hub-v1]'), /Chasse libre sur toutes les îles/);

  // --- The archipelago opens on Verdant: the contracts are not read yet, the bounty of the island is announced.
  await enterArchipelago();
  sites = (await hook(isles => isles.archipelago())).sites;
  assert.match(await text('[data-isles-place]'), /Verdant/);
  assert.equal(await page.locator('[data-isles-hunt-board]').getAttribute('data-isles-hunt-board'), 'unread');
  const before = await hook(isles => ({board: isles.hunt().board, profile: {honor: isles.profile().honor, claimed: isles.profile().bountiesClaimed.slice()}}));
  assert.deepEqual(before.board.accepted, []);
  assert.equal(before.profile.honor, 0);
  await go('9.1', 'Verdant');
  await page.locator('[data-isles-hunt-read]').waitFor({timeout: 30000});
  assert.match(await text('[data-isles-bounty]'), /Le Prédicateur/);
  step('archipel entier, autel de Verdant : contrats à lire (G), prime du Prédicateur annoncée', {board: before.board, hud: (await text('[data-isles-hunt-board]')).replace(/\s+/g, ' ')});

  // --- G at the altar: the contracts of the day of Verdant.
  await press('KeyG');
  await page.waitForFunction(() => document.querySelector('[data-isles-hunt-board]')?.getAttribute('data-isles-hunt-board') === 'read', null, {timeout: 30000});
  const read = await hook(isles => isles.hunt());
  assert.equal(read.board.island, 'verdant');
  assert.equal(read.board.accepted.length, 3);
  assert.equal(await page.locator('[data-isles-contract]').count(), 3);
  assert.equal(await page.locator('[data-isles-hunt-read]').count(), 0, 'une fois lus, plus d’invite');
  await shot('02-contrats-lus-a-l-autel');
  step('G à l’autel : trois contrats du jour pour Verdant', {contracts: read.contracts.map(c => c.id + ' · ' + c.text + ' · ' + c.reward)});

  // --- A contract is filled: an armed poacher of the camp with the wrist blades.
  const wanted = read.contracts.find(c => c.target === 'braconnier' && c.condition === 'blade');
  assert.ok(wanted, 'la graine de la recette tire « Tuer un braconnier armé à la lame »');
  const bounties = await hook(isles => isles.huntBounties());
  const predicateur = bounties.find(b => b.id === 'predicateur');
  // The camp of the poachers; when the bounty holds the camp too, he is kept for the next step.
  await go('9.4', 'Verdant');
  await hook(isles => isles.advance(6));
  let poachers = [];
  for (let tries = 0; tries < 10 && !poachers.length; tries++) {
    poachers = await hook(isles => { const a = isles.actor(); return isles.people().filter(p => !p.dead && p.armed && p.type === 'braconnier' && !p.aboard && !p.id.startsWith('prime:'))
      .sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)); });
    if (!poachers.length) await hook(isles => isles.advance(4));
  }
  assert.ok(poachers.length, 'des braconniers armés au camp');
  const honor0 = await hook(isles => isles.profile().honor);
  let fallen = null;
  const tried = [];
  for (const poacher of poachers.slice(0, 5)) {
    fallen = await bladePerson(poacher.id, 12);
    tried.push({id: poacher.id, fallen: !!fallen, log: await hook(isles => isles.living().log.slice(-3))});
    if (fallen) break;
  }
  report.poachers = tried;
  assert.ok(fallen, 'un braconnier armé tombe sous les lames : ' + JSON.stringify(tried));
  await hook(isles => { isles.calm(); isles.advance(0.2); });
  await page.waitForFunction(() => document.querySelectorAll('[data-isles-contract=done]').length >= 1, null, {timeout: 30000});
  const filled = await hook(isles => ({board: isles.hunt().board, honor: isles.profile().honor, faults: isles.profile().faults, log: isles.living().log}));
  assert.ok(filled.board.done.includes(wanted.id), 'le contrat à la lame est rempli : ' + JSON.stringify(filled));
  assert.ok(filled.honor >= honor0 + wanted.reward, 'la récompense du contrat est versée : ' + honor0 + ' → ' + filled.honor);
  assert.equal(filled.faults, 0);
  await shot('03-contrat-rempli');
  step('contrat rempli : braconnier armé abattu à la lame, récompense versée', {contract: wanted.id, reward: wanted.reward, honorBefore: honor0, honorAfter: filled.honor,
    progress: filled.board.progress, log: filled.log});

  // --- The bounty of Verdant: where the HUD says, with his escort; he falls, the bounty is claimed once.
  const zone = sites.find(item => item.id === predicateur.zone);
  await go(predicateur.zone, 'Verdant');
  await hook(isles => { isles.calm(); isles.advance(1); });
  let leader = null;
  for (let tries = 0; tries < 10 && !leader; tries++) {
    leader = await hook(isles => isles.people().find(p => p.id === 'prime:predicateur') ?? null);
    if (!leader) await hook(isles => isles.advance(1));
  }
  assert.ok(leader, 'Le Prédicateur est posé dans sa zone (' + predicateur.zone + ' ' + zone.label + ')');
  assert.equal(leader.label, 'Le Prédicateur');
  assert.equal(leader.armed, true);
  const escort = await hook(isles => isles.people().filter(p => p.id.startsWith('prime:predicateur:e')).length);
  assert.equal(escort, 2, 'deux hommes d’escorte');
  // A few metres from him, in front, for the capture: his name stands above his head.
  await hook((isles, p) => { isles.calm(); isles.place(p.x - 7, p.z, p.y); isles.actor().facing = Math.PI / 2; }, leader);
  await frames(6);
  await page.locator('[class*=labels] span', {hasText: 'Le Prédicateur'}).first().waitFor({state: 'attached', timeout: 30000});
  await shot('04-prime-le-predicateur');
  const honor1 = await hook(isles => isles.profile().honor);
  const dead = await bladePerson('prime:predicateur', 30);
  assert.ok(dead, 'Le Prédicateur tombe sous les lames');
  await hook(isles => { isles.calm(); isles.advance(0.2); });
  await page.waitForFunction(() => document.querySelector('[data-isles-bounties]')?.getAttribute('data-isles-bounties') === '1', null, {timeout: 30000});
  const claimed = await hook(isles => ({claimed: isles.profile().bountiesClaimed.slice(), honor: isles.profile().honor, faults: isles.profile().faults, log: isles.living().log, board: isles.hunt().board}));
  assert.deepEqual(claimed.claimed, ['predicateur']);
  assert.ok(claimed.honor >= honor1 + 300, 'la prime de 300 est versée : ' + honor1 + ' → ' + claimed.honor);
  assert.equal(claimed.faults, 0);
  assert.match(await text('[data-isles-bounty]'), /Aucune prime/);
  await shot('05-prime-prise');
  step('prime : Le Prédicateur trouvé avec deux hommes d’escorte, abattu, prime versée une fois', {zone: predicateur.zone + ' ' + zone.label, honorBefore: honor1, honorAfter: claimed.honor,
    log: claimed.log, progress: claimed.board.progress});

  // --- His trophy, taken with T and brought back alive to the lair behind the falls.
  const body = await hook(isles => isles.people().find(p => p.id === 'prime:predicateur'));
  await hook((isles, p) => { isles.calm(); isles.place(p.x - 1, p.z, p.y); }, body);
  await frames(2);
  await page.keyboard.down('KeyT');
  await frames(2);
  for (let tries = 0; tries < 12; tries++) {
    await hook(isles => { isles.calm(); isles.advance(0.5); });
    if (await hook(isles => isles.trophies().carried.length) > 0) break;
  }
  await page.keyboard.up('KeyT');
  const carried = await hook(isles => isles.trophies().carried);
  assert.equal(carried.length, 1, 'le trophée de la prime est porté');
  assert.equal(carried[0].label, 'Le Prédicateur');
  const kept0 = await hook(isles => isles.profile().trophies.length);
  await hook(isles => isles.calm());
  await go('9.2', 'Verdant');
  await hook(isles => isles.advance(1));
  await frames(4);
  const delivered = await hook(isles => ({carried: isles.trophies().carried.length, kept: isles.profile().trophies.map(t => t.label), honor: isles.profile().honor, log: isles.living().log}));
  assert.equal(delivered.carried, 0);
  assert.equal(delivered.kept.length, kept0 + 1);
  step('trophée du Prédicateur rapporté au repaire des chutes', delivered);

  // --- An animal with the blade: the honour of the free hunt (× 1,25 with the blade, × 1,2 unseen).
  await go('9.8', 'Verdant');
  await hook(isles => { isles.calm(); isles.advance(8); });
  const living = JSON.parse(await readFile(path.join(root, 'app/game/data/islesLivingWorldV1.json'), 'utf8'));
  let prey = null;
  for (let tries = 0; tries < 12 && !prey; tries++) {
    prey = await hook((isles, species) => isles.fauna().find(a => !a.dead && !a.airborne && species.includes(a.species)) ?? null,
      Object.keys(living.species).filter(id => living.species[id].honor > 0));
    if (!prey) await hook(isles => isles.advance(5));
  }
  let animal = null;
  if (prey) {
    const honor2 = await hook(isles => isles.profile().honor);
    // The blades first; a prey that runs from them is finished with the plasma caster (then only « unseen » raises the honour).
    let weapon = 'blade';
    for (let blows = 0; blows < 20; blows++) {
      const now = await hook((isles, id) => isles.fauna().find(a => a.id === id) ?? null, prey.id);
      if (!now || now.dead) break;
      weapon = blows < 12 ? 'blade' : 'plasma';
      const [dx, dz, facing] = SIDES[blows % SIDES.length], reach = weapon === 'blade' ? 1 : 2.5;
      await hook((isles, [a, x, z, f]) => { isles.calm(); isles.place(a.x + x, a.z + z, a.y); isles.actor().facing = f; }, [now, dx * reach, dz * reach, facing]);
      await press(weapon === 'blade' ? 'KeyE' : 'KeyF');
    }
    const after = await hook((isles, id) => ({dead: !!isles.fauna().find(a => a.id === id)?.dead, honor: isles.profile().honor, log: isles.living().log}), prey.id);
    const base = living.species[prey.species].honor;
    // The honour of the kill itself, as the journal says it (a contract filled by the same kill pays apart).
    const said = after.log.map(line => /abattu · honneur \+ (\d+)/.exec(line)).filter(Boolean).pop();
    animal = {species: prey.species, base, weapon, gained: said ? Number(said[1]) : 0, profileGain: after.honor - honor2, dead: after.dead, log: after.log};
    // × 1,25 with the blade, × 1,2 when nobody sees the kill (the recipe does not know who watches: both are accepted for « unseen »).
    const expected = weapon === 'blade' ? [Math.round(base * 1.25 + 1e-9), Math.round(base * 1.25 * 1.2 + 1e-9)] : [base, Math.round(base * 1.2 + 1e-9)];
    animal.expected = expected;
    if (after.dead) assert.ok(expected.includes(animal.gained), 'honneur d’un animal selon la chasse libre : ' + JSON.stringify(animal));
  }
  step('honneur d’un animal à la lame', animal ?? {skipped: 'aucune proie digne trouvée dans la canopée'});

  // --- The board and the claim are kept in the `islesV1` profile, and come back with the same world on the same day.
  await hook(isles => isles.save());
  const saved = await stored();
  assert.deepEqual(saved.bountiesClaimed, ['predicateur']);
  assert.equal(saved.archipelagoHunt.seed, SEED);
  assert.equal(saved.archipelagoHunt.island, 'verdant');
  assert.ok(saved.archipelagoHunt.done.includes(wanted.id));
  await page.getByRole('button', {name: 'Quitter'}).click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  await enterArchipelago();
  await page.waitForFunction(() => document.querySelector('[data-isles-hunt-board]')?.getAttribute('data-isles-hunt-board') === 'read', null, {timeout: 30000});
  const resumed = await hook(isles => ({board: isles.hunt().board, claimed: isles.profile().bountiesClaimed.slice(), honor: isles.profile().honor}));
  assert.ok(resumed.board.done.includes(wanted.id), 'le contrat rempli est retrouvé');
  assert.deepEqual(resumed.claimed, ['predicateur']);
  assert.equal(await page.locator('[data-isles-bounties]').getAttribute('data-isles-bounties'), '1');
  // The bounty does not come back.
  await go(predicateur.zone, 'Verdant');
  await hook(isles => isles.advance(3));
  assert.equal(await hook(isles => isles.people().some(p => p.id === 'prime:predicateur')), false, 'une prime prise ne revient pas');
  step('sauvegarde islesV1 : contrats et prime retrouvés à la reprise, la prime ne revient pas', {saved: saved.archipelagoHunt, honor: resumed.honor});

  // --- The contracts of another island, read at its lair; the map shows the bounties still to claim.
  await go('14.2', 'Tallgrass');
  await page.locator('[data-isles-hunt-read]').waitFor({timeout: 30000});
  await press('KeyG');
  await page.waitForFunction(() => window.__islesV1.hunt().board.island === 'tallgrass', null, {timeout: 30000});
  const tallgrass = await hook(isles => isles.hunt());
  assert.ok(tallgrass.contracts.length >= 1);
  assert.ok(tallgrass.board.done.includes(wanted.id), 'ce qui est rempli le reste');
  assert.match(await text('[data-isles-hunt-board]'), /Tallgrass/i);
  assert.match(await text('[data-isles-bounty]'), /Torres/);
  await frames(4);
  await press('KeyM');
  await page.locator('[data-isles-map=open]').waitFor({timeout: 30000});
  await page.waitForTimeout(1200);
  const marks = await page.locator('[data-isles-map] [data-tone=bounty]').allInnerTexts();
  assert.equal(marks.length, 5, 'cinq primes restent sur la carte : ' + marks.join(', '));
  await shot('06-carte-des-primes');
  await press('KeyM');
  step('repaire du lodge de Tallgrass : contrats de l’île ; carte : cinq primes restantes', {contracts: tallgrass.contracts.map(c => c.id + ' · ' + c.text + ' · ' + c.reward), marks});

  // --- A profile written before the board (free hunt of Verdant, 28 November) opens the archipelago as it is.
  const old = {version: 1, honor: 742, reputationPenalty: 0, faults: 0, worldSeconds: 5400,
    trophies: [{id: '7-n12-311', kind: 'jaguar', label: 'jaguar', honor: 30, takenAtSeconds: 311, place: 'Verdant · Bassin du fleuve'}],
    lairs: ['verdant-chutes'], fragments: ['F01'], codex: [], bountiesClaimed: [], legendariesTaken: [], trialBestSeconds: null, trialMedals: [], missions: {},
    contracts: {day: 3, accepted: ['jaguar-lame', 'crocodile', 'braconnier-aube'], done: ['crocodile'], progress: {crocodile: 1}}};
  await page.getByRole('button', {name: 'Quitter'}).click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(old)]);
  await page.reload();
  await openHub();
  await page.locator('[data-menu-action=the-isles]').click();
  await page.locator('[data-isles-hub-v1]').waitFor();
  await enterArchipelago();
  const opened = await hook(isles => ({board: isles.hunt().board, honor: isles.profile().honor, contracts: isles.profile().contracts, trophies: isles.profile().trophies.length, claimed: isles.profile().bountiesClaimed}));
  assert.equal(opened.honor, 742);
  assert.deepEqual(opened.contracts, old.contracts, 'les contrats de la carte de Verdant ne sont pas touchés');
  assert.deepEqual(opened.board.accepted, []);
  assert.equal(await page.locator('[data-isles-hunt-board]').getAttribute('data-isles-hunt-board'), 'unread');
  assert.match(await text('[data-isles-hunt]'), /honneur 742/);
  step('ancien profil (sans tableau de l’archipel) : ouvert tel quel, honneur et contrats de Verdant gardés', opened);

  assert.deepEqual(errors, []);
  step('aucune erreur de page ni de console');
} finally {
  report.errors = errors;
  await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.close();
}
