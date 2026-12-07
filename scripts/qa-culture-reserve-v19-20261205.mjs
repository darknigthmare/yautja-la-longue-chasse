/** V19 component recipe: real reserve panel, common campaign context and durable writer/parser.
 * Elder eligibility and reserve population are explicit fixtures. The helper plays the written
 * hives, foundation, claim and nine defenses. This is not a regional campaign playthrough,
 * a GameClient navigation test or an artistic validation. No asset build is performed. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
import { reserveCampaignFixtureV19 } from "../tests/helpers/reserve-campaign-fixture-v19.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "outputs/qa-culture-v19-20261205/reserve/browser");
const sources = [
  "app/game/EndgamePanelV213.tsx", "app/game/EarthDuelSceneV208.tsx", "app/game/EarthDuelSceneV208.module.css",
  "app/game/ClanLeaderPanelV212.module.css", "app/game/systems/endgameCampaignV213.ts", "app/game/systems/endgameV213.ts",
  "app/game/systems/clanLeaderV212.ts", "app/game/systems/queenDescent.ts", "app/game/systems/honorTribunalV147.ts",
  "app/game/save.ts", "app/game/GameClient.tsx", "tests/helpers/reserve-campaign-fixture-v19.mjs",
  "scripts/qa-culture-reserve-v19-20261205.mjs",
];
const hashes = () => Promise.all(sources.map(async file => [file,
  createHash("sha256").update(await fs.readFile(path.join(root, file))).digest("hex")])).then(Object.fromEntries);
const report = {
  scope: "Real EndgamePanel/EarthDuelScene, shared endgameContextFromSaveV213, encounter reducer and campaign writer/parser. Component harness; GameClient navigation and the regional campaign are not played.",
  fixtures: "Admitted Elder prerequisites and reserve population; production reducers execute written hives, foundation, reserve claim and nine defenses. The native-only scenario admits one previously captured verre-fouisseur-1.",
  startedAt: new Date().toISOString(), passed: false, checks: [], errors: [], missingAssets: [], layout: [], screenshots: [],
  sourceSha256: await hashes(),
};
await fs.mkdir(output, { recursive: true });
const qa = homeworldSceneSsrV78();
const api = Object.assign({}, ...["save", "systems/clanLeaderV212", "systems/queenDescent", "systems/endgameV213", "systems/endgameCampaignV213"]
  .map(file => qa.load("app/game/" + file + ".ts")));
const masked = reserveCampaignFixtureV19(api);
const unmasked = reserveCampaignFixtureV19(api, { masked: false });
const native = structuredClone(masked);
native.endgameV213.reserve = [];
native.endgameV213.wildReserve = ["verre-fouisseur-1"];
const seeds = { masked, unmasked, mercy: masked, native };
const entry = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import EndgamePanel from './app/game/EndgamePanelV213';
import { actEndgameV213 } from './app/game/systems/endgameV213';
import { endgameContextFromSaveV213 } from './app/game/systems/endgameCampaignV213';
import { loadSaveWithStatus, writeSaveWithStatus, replaceSaveWithStatus } from './app/game/save';
const seeds = ${JSON.stringify(seeds)};
const key = 'qa-culture-reserve-v19';
let rejectPrimary = false;
const storage = {
  getItem: item => localStorage.getItem(item), removeItem: item => localStorage.removeItem(item),
  setItem: (item, value) => {
    if (rejectPrimary && item === key) { rejectPrimary = false; throw Error('QA refused primary write'); }
    localStorage.setItem(item, value);
  },
};
function prepare(name) {
  const result = replaceSaveWithStatus(structuredClone(seeds[name]), storage, key);
  if (!result.persisted) throw Error('Fixture replacement failed: ' + result.failure);
  return result.save;
}
const loaded = loadSaveWithStatus(storage, key);
const initial = loaded.loaded ? loaded.save : prepare('masked');
const snapshot = save => ({ owner: save.createdAt, mask: save.appearance.biomaskId, honor: save.profile.honor,
  rank: save.profile.rankId, endgame: save.endgameV213, tribunal: save.tribunalV147 ?? null });
function Fixture() {
  const [save, setSave] = useState(initial), live = useRef(save);
  live.current = save;
  window.readReserveFixtureV19 = () => {
    const durable = loadSaveWithStatus(storage, key);
    return { live: snapshot(live.current), durable: snapshot(durable.save), loaded: durable.loaded,
      primary: localStorage.getItem(key) };
  };
  window.rejectReserveWriteV19 = () => { rejectPrimary = true; };
  window.prepareReserveFixtureV19 = name => {
    rejectPrimary = false; const next = prepare(name); live.current = next; setSave(next);
  };
  const onCommand = command => {
    const current = live.current;
    const result = actEndgameV213(current.endgameV213, command, endgameContextFromSaveV213(current));
    if (!result.ok) return result;
    const committed = writeSaveWithStatus({ ...current, endgameV213: result.state }, storage, key);
    if (!committed.persisted) return { ok: false, message: 'Le geste attend la confirmation de sauvegarde.' };
    live.current = committed.save; setSave(committed.save);
    return { ok: true, message: result.message };
  };
  return <main>
    <header><h1>Réserve · contrôle V19</h1><p>Prérequis de campagne et population préparés ; rencontres et écritures jouées.</p></header>
    <EndgamePanel state={save.endgameV213} ctx={endgameContextFromSaveV213(save)} disabled={false} onCommand={onCommand}/>
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle = await build({external:['/game/*'], absWorkingDir: root,
  stdin: { contents: entry, resolveDir: root, loader: "tsx", sourcefile: "culture-reserve-v19-fixture.tsx" },
  outfile: "culture-reserve-v19.js", bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent",
});
const generated = new Map(bundle.outputFiles.map(file => [path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-reserve-v19.css"><style>body{margin:0;background:#050b0e;color:#e8dcc5;font:16px sans-serif}main{max-width:1000px;margin:auto}header{padding:1rem}header h1{font-size:1.3rem}button{font:inherit}</style><div id="root"></div><script type="module" src="/culture-reserve-v19.js"></script></html>';
const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    if (pathname === "/") { res.setHeader("content-type", "text/html"); return res.end(html); }
    if (pathname === "/favicon.ico") { res.statusCode = 204; return res.end(); }
    const name = pathname.slice(1);
    if (generated.has(name)) {
      res.setHeader("content-type", name.endsWith(".css") ? "text/css" : "text/javascript");
      return res.end(generated.get(name));
    }
    const file = path.resolve(root, "public", "." + pathname);
    if (!file.startsWith(path.resolve(root, "public") + path.sep)) { res.statusCode = 404; return res.end(); }
    const bytes = await fs.readFile(file);
    res.setHeader("content-type", file.endsWith(".webp") ? "image/webp" : file.endsWith(".png") ? "image/png" : "application/octet-stream");
    return res.end(bytes);
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? "/tmp/chromium",
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  report.browserVersion = browser.version();
  const url = "http://127.0.0.1:" + server.address().port;
  for (const width of [1100, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width === 390, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", error => report.errors.push({ width, kind: "pageerror", message: error.message }));
    page.on("console", message => { if (message.type() === "error") report.errors.push({ width, kind: "console", message: message.text() }); });
    page.on("response", response => { if (response.status() >= 400) report.missingAssets.push({ width, status: response.status(), url: response.url() }); });
    page.on("requestfailed", request => report.errors.push({ width, kind: "request", message: request.failure()?.errorText, url: request.url() }));
    const activate = locator => width === 390 ? locator.tap() : locator.click();
    const read = () => page.evaluate(() => window.readReserveFixtureV19());
    const check = label => report.checks.push({ width, label, passed: true });
    const layout = async scenario => {
      const measure = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      report.layout.push({ width, scenario, ...measure, overflow: measure.document > measure.viewport });
      assert.equal(measure.document > measure.viewport, false, scenario + " horizontal overflow");
      check("No horizontal overflow: " + scenario);
    };
    const reload = async () => { await page.reload(); await page.locator("[data-endgame-v213]").waitFor(); };
    const prepare = async name => {
      await page.evaluate(value => window.prepareReserveFixtureV19(value), name);
      await page.waitForFunction(() => window.readReserveFixtureV19().live.endgame.arena === null);
    };
    const enter = async () => {
      await activate(page.getByRole("button", { name: "Lâcher Civil désarmé dans l’arène", exact: true }));
      await page.locator('[data-endgame-encounter="arena"]').waitFor();
      assert.equal((await read()).live.endgame.arena.view.phase, "decision");
    };
    const finish = async (keyboard = width === 1100) => {
      if (keyboard) { await page.locator("[data-reserve-conduct-v19]").click(); await page.keyboard.press("e"); }
      else await activate(page.getByRole("button", { name: "Tuer une personne sans défense", exact: true }));
    };
    const screenshot = async name => {
      const file = path.join(output, name);
      await page.locator('[data-endgame-encounter="arena"]').screenshot({ path: file });
      report.screenshots.push({ file: name, width, sha256: createHash("sha256").update(await fs.readFile(file)).digest("hex") });
    };

    await page.goto(url); await page.locator("[data-endgame-v213]").waitFor();
    await enter();
    const before = await read();
    assert.ok(before.live.mask);
    assert.equal(await page.locator("[data-earth-duel-biomask]").count(), 1);
    assert.match(await page.locator("[data-reserve-conduct-v19]").innerText(), /relevé rejoindra les actes à présenter au tribunal/);
    assert.equal(await page.getByRole("button", { name: "Frapper à la lame", exact: true }).count(), 0);
    check("Equipped mask is shown; the unarmed decision announces the actual possible record");
    await layout("masked decision");
    if (width === 1100) await screenshot("1100-masked-unarmed-decision.png");

    await page.evaluate(() => window.rejectReserveWriteV19());
    await finish();
    assert.match(await page.locator("[data-endgame-v213]").innerText(), /Le geste attend la confirmation de sauvegarde/);
    const refused = await read();
    assert.equal(refused.primary, before.primary);
    assert.deepEqual(refused.live, before.live);
    assert.deepEqual(refused.durable, before.durable);
    check("A refused primary write confirms neither the act nor a tribunal case");
    await reload();
    assert.deepEqual((await read()).live, before.live);
    assert.equal((await read()).live.tribunal, null);
    check("Reload after refusal preserves the living captive and no case");
    await finish();
    await page.waitForFunction(() => window.readReserveFixtureV19().live.tribunal?.infractions.length === 1);
    const committed = await read(), tribunal = committed.live.tribunal;
    assert.equal(committed.live.endgame.arena, null);
    assert.deepEqual(committed.live.endgame.reserve, []);
    assert.equal(committed.live.endgame.dishonor, before.live.endgame.dishonor + 1);
    assert.equal(committed.live.endgame.arenaHunts, before.live.endgame.arenaHunts);
    assert.equal(committed.live.honor, before.live.honor);
    assert.equal(tribunal.infractions.length, 1);
    assert.equal(tribunal.infractions[0].kind, "kill-defenseless-or-unworthy");
    assert.deepEqual(tribunal.infractions[0].witnesses, []);
    assert.equal(tribunal.infractions[0].traces.length, 1);
    assert.equal(tribunal.infractions[0].traces[0].kind, "mask-recording");
    assert.deepEqual(tribunal.verdicts, []);
    assert.equal(tribunal.freeze, null);
    check("Retry records exactly one mask source, without witnesses, prestige, judgment or immediate honor loss");
    await reload();
    assert.deepEqual((await read()).live, committed.live);
    check("Confirmed act and unique tribunal record survive reload together");
    await layout("confirmed masked act");

    await prepare("mercy"); await enter();
    if (width === 1100) { await page.locator("[data-reserve-conduct-v19]").click(); await page.keyboard.press("x"); }
    else await activate(page.getByRole("button", { name: "Ouvrir la sortie et le laisser repartir", exact: true }));
    await page.waitForFunction(() => window.readReserveFixtureV19().live.endgame.arena === null);
    const mercy = (await read()).live;
    assert.equal(mercy.tribunal, null); assert.equal(mercy.endgame.dishonor, 0);
    assert.equal(mercy.endgame.arenaHunts, 0); assert.deepEqual(mercy.endgame.reserve, []);
    assert.equal(mercy.honor, before.live.honor);
    await reload(); assert.deepEqual((await read()).live, mercy);
    check("Keyboard/touch mercy frees the captive without an accusation or invented hunting merit");

    await prepare("unmasked"); await enter();
    assert.equal((await read()).live.mask, null);
    assert.equal(await page.locator("[data-earth-duel-biomask]").count(), 0);
    assert.match(await page.locator("[data-reserve-conduct-v19]").innerText(), /aucun enregistrement du masque ne sera ajouté/);
    check("No equipped mask means no mask drawing and no promised recording");
    await layout("unmasked decision");
    if (width === 390) await screenshot("390-unmasked-unarmed-decision.png");
    await finish(false);
    await page.waitForFunction(() => window.readReserveFixtureV19().live.endgame.arena === null);
    const unrecorded = (await read()).live;
    assert.equal(unrecorded.tribunal, null); assert.equal(unrecorded.endgame.dishonor, 1);
    assert.equal(unrecorded.endgame.arenaHunts, 0); assert.deepEqual(unrecorded.endgame.reserve, []);
    assert.equal(unrecorded.honor, before.live.honor);
    await reload(); assert.deepEqual((await read()).live, unrecorded);
    check("An unmasked act persists without fabricated mask evidence or retrospective accusation");

    await prepare("native");
    assert.match(await page.locator("[data-endgame-v213]").innerText(), /0 captif\(s\) lâché\(s\) · 1 bête\(s\) du monde natal/);
    const defend = page.getByRole("button", { name: /Défendre Roche-Voilée/ });
    assert.equal(await defend.count(), 1); assert.equal(await defend.isEnabled(), true);
    await activate(defend); await page.locator('[data-endgame-encounter="defend"]').waitFor();
    check("A native-only reserve visibly offers and starts its real defense");
    for (let hit = 0; hit < 3; hit++) {
      if (width === 1100) { await page.locator("#endgame-title").click(); await page.keyboard.press("f"); }
      else await activate(page.getByRole("button", { name: "Frapper à la lame", exact: true }));
    }
    await page.waitForFunction(() => window.readReserveFixtureV19().live.endgame.intrusion === null);
    const nativeLost = (await read()).live;
    assert.deepEqual(nativeLost.endgame.wildReserve, []);
    assert.equal(nativeLost.tribunal, null);
    assert.equal(nativeLost.honor, before.live.honor);
    assert.match(await page.locator("[data-endgame-v213]").innerText(), /Un captif s’échappe de la réserve/);
    assert.equal(await page.getByRole("button", { name: /Défendre Roche-Voilée/ }).count(), 0);
    await reload(); assert.deepEqual((await read()).live, nativeLost);
    check("Lost defense removes the actual native captive once and the result survives reload");
    await layout("native reserve after escape");
    await context.close();
  }
  assert.deepEqual(report.errors, []); assert.deepEqual(report.missingAssets, []);
  report.endingSourceSha256 = await hashes();
  report.changedSourcesDuringRun = sources.filter(file => report.sourceSha256[file] !== report.endingSourceSha256[file]);
  assert.deepEqual(report.changedSourcesDuringRun, [], "Source files changed during the browser recipe");
  report.passed = true;
} catch (error) {
  report.failure = { name: error.name, message: error.message, stack: error.stack };
  throw error;
} finally {
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, screenshots: report.screenshots,
  errors: report.errors, missingAssets: report.missingAssets, layout: report.layout }, null, 2));
