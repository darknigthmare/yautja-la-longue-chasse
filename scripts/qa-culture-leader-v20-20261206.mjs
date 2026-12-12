/** V20: real ClanLeaderPanel, extracted GameClient callbacks and campaign writer.
 * Elder eligibility, initial honor and subsequent honor changes are fixtures.
 * The three written hives use production reducers before browser interaction.
 * This is not a campaign playthrough or a full GameClient navigation test. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import ts from "typescript";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = process.env.CULTURE_LEADER_QA_OUTPUT
  ? path.resolve(process.env.CULTURE_LEADER_QA_OUTPUT)
  : path.join(root, "outputs/qa-culture-v20-20261206/leader/browser");
const hash = value => createHash("sha256").update(value).digest("hex");
const gameClient = await fs.readFile(path.join(root, "app/game/GameClient.tsx"), "utf8");
const ast = ts.createSourceFile("GameClient.tsx", gameClient, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function initializer(name, callback = false) {
  const matches = [];
  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.getText(ast) === name) matches.push(node);
    else if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) matches.push(node.initializer);
    else ts.forEachChild(node, visit);
  };
  visit(ast);
  assert.equal(matches.length, 1, "unambiguous production initializer: " + name);
  return (ts.isFunctionDeclaration(matches[0]) ? matches[0] : callback ? matches[0].arguments[0] : matches[0]).getText(ast);
}
const extracted = Object.fromEntries([
  ["reconcileMimicryAttemptV276", true], ["writeCampaignAfterMimicryV276", true],
  ["reserveIntakeStateChangedV1", false], ["trackReserveCaptureWriteV1", true],
  ["persistSocialProgress", true], ["elderRiteAvailable", true],
  ["clanLeaderContextV212", false], ["onClanLeaderCommandV212", true],
].map(([name, callback]) => [name, initializer(name, callback)]));

const qa = homeworldSceneSsrV78(root);
const cl = qa.load("app/game/systems/clanLeaderV212.ts");
const qd = qa.load("app/game/systems/queenDescent.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-06T10:00:00.000Z";
let leader = cl.emptyClanLeaderV212(owner), hiveCommands = 0;
for (const hive of cl.WRITTEN_HIVES_V212) {
  for (let guard = 0; guard < 600 && !leader.hives[hive.id]?.crest; guard++) {
    const current = leader.hives[hive.id], run = current?.descent.run;
    const action = !run ? "enter" : run.enemyHealth === 0 ? run.floor >= 5 ? "extract" : "advance"
      : run.lane === qd.queenDescentDanger(run.floor, run.turn).opening ? "strike" : "guard";
    const result = cl.actClanLeaderV212(leader, { type: "hive", hiveId: hive.id, action, revision: current?.descent.revision ?? 0 },
      { owner, rank: "elder", honor: 12_000 });
    assert.equal(result.ok, true, result.message); leader = result.state; hiveCommands++;
  }
  assert.ok(leader.hives[hive.id]?.crest);
}
let seed = saves.defaultSave(owner);
seed.profile.honor = 12_000; seed.profile.acquiredRankIdV166 = "elder";
seed = saves.normalizeSave({ ...seed, clanLeaderV212: leader });
assert.equal(seed.profile.rankId, "elder");

const entrySource = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ClanLeaderPanel from './app/game/ClanLeaderPanelV212';
import { actClanLeaderV212 } from './app/game/systems/clanLeaderV212';
import { getHunterSocialStandingV1 } from './app/game/systems/hunterSocialStandingV1';
import { getChronicleRank } from './app/game/systems/clanChronicle';
import { isExplorationMission } from './app/game/systems/explorationProgress';
import { tribunalBlocksChroniclePromotionV147 } from './app/game/systems/honorTribunalV147';
import {confirmedMainlineYearV1} from './app/game/systems/galacticChronologyV1';
import {readPlanetaryClockV1} from './app/game/systems/planetaryClockV1';
import {activeLifeActivityV2} from './app/game/systems/lifeActivitiesV2';
import {historicalDepartureOnArrivalV1} from './app/game/systems/historicalDepartureV1';
import {inspectSpaceRoutesV159} from './app/game/systems/spaceRoutesV159';
import {temporalHistoricalSaveIntegrityV1, temporalDepartureWarningV1, temporalConsentMatchesV1,
  temporalWarningFingerprintV1, temporalDeparturePreflightBlockV1} from './app/game/systems/temporalDepartureWarningV1';

import { loadSaveWithStatus, writeSaveWithStatus as durableWrite, replaceSaveWithStatus,
  reconcileSaveWrite as durableReconcile } from './app/game/save';
import { retainUnchangedSaveReferencesV276 } from './app/game/systems/mimicrySaveReferencesV276';
const seed = ${JSON.stringify(seed)};
const key = 'qa-culture-leader-v20';
let rejectPrimary = false;
const storage = {
  getItem: item => localStorage.getItem(item), removeItem: item => localStorage.removeItem(item),
  setItem: (item, value) => {
    if (rejectPrimary && item === key) { rejectPrimary = false; throw Error('QA refused primary write'); }
    localStorage.setItem(item, value);
  },
};
const writeSaveWithStatus = save => durableWrite(save, storage, key);
const reconcileSaveWrite = (attempt, owner) => durableReconcile(attempt, owner, storage, key);
const unavailableHunt = () => { throw Error('This fixture has no active exploration hunt'); };
const explorationWriteFailure = unavailableHunt, reconcileHuntWrite = unavailableHunt;
function replace(save) {
  const result = replaceSaveWithStatus(save, storage, key);
  if (!result.persisted) throw Error('Fixture replacement failed: ' + result.failure);
  return result.save;
}
const loaded = loadSaveWithStatus(storage, key);
const initial = loaded.loaded ? loaded.save : replace(structuredClone(seed));
const snapshot = save => ({ owner: save.createdAt, honor: save.profile.honor, rank: save.profile.rankId,
  leader: save.clanLeaderV212 });
function Fixture() {
  const [save, setSave] = useState(initial), saveRef = useRef(initial);
  const [failure, setSaveFailure] = useState(null), [notice, setToast] = useState('');
  const sessionAliveRef = useRef(true), activeHuntSessionRef = useRef(null), pendingSocialWriteRef = useRef(null);
  const mimicryWriteAttemptRefV276 = useRef(null);
  const pendingTrophyCommitRef = useRef(null), pendingTerminalRunRef = useRef(null);
  const reserveCapturePendingUpdateRefV1 = useRef(null);
  const planetaryWriteStateRefV1=useRef({pending:null}),planetaryWriterOwnsRefV1=useRef(false);
  const planetaryClockRefV1=useRef(readPlanetaryClockV1(initial.planetaryClockV1,initial.createdAt));
  const pendingTemporalProgressionRefV1=useRef(null),pendingTemporalRouteRefV1=useRef(null);
  const [temporalProgression,setPendingTemporalProgressionV1]=useState(null);
  const [captureWritePending, setReserveCaptureWritePendingV1] = useState(false);
  const reserveIntakeStateChangedV1 = ${extracted.reserveIntakeStateChangedV1};
  const trackReserveCaptureWriteV1 = ${extracted.trackReserveCaptureWriteV1};
  // The chronicle is the admitted screen; no active hunt, overlay or archive transfer.
  const entry = { ownerCreatedAt: initial.createdAt }, screen = 'clan-chronicle', gameFocusedV89 = true;
  const settingsOpen = false, archiveTransferBusy = false, archiveRecoveryIssue = null, campaignSaveBusy = false, resumableHunt = null;
  const reconcileMimicryAttemptV276 = ${extracted.reconcileMimicryAttemptV276};
  const writeCampaignAfterMimicryV276 = ${extracted.writeCampaignAfterMimicryV276};
  const persistSocialProgress = ${extracted.persistSocialProgress};
  const elderRiteAvailable = ${extracted.elderRiteAvailable};
  const clanLeaderContextV212 = ${extracted.clanLeaderContextV212};
  const onClanLeaderCommandV212 = ${extracted.onClanLeaderCommandV212};
  window.readLeaderFixtureV20 = () => {
    const primary = localStorage.getItem(key);
    return { live: snapshot(saveRef.current), durable: snapshot(JSON.parse(primary)), primary, failure, captureWritePending, temporalProgression };
  };
  window.prepareLeaderFixtureV20 = () => {
    rejectPrimary = false; pendingSocialWriteRef.current = null; trackReserveCaptureWriteV1(null);
    const next = replace(structuredClone(seed));
    planetaryClockRefV1.current = readPlanetaryClockV1(next.planetaryClockV1, next.createdAt);
    saveRef.current = next; setSave(next); setSaveFailure(null);
  };
  // Honor changes isolate the threshold rule; the tribunal and hunts that change it are not played here.
  window.setLeaderHonorV20 = honor => {
    const current = saveRef.current;
    const next = replace({ ...current, profile: { ...current.profile, honor } });
    saveRef.current = next; setSave(next);
  };
  window.rejectLeaderWriteV20 = () => { rejectPrimary = true; };
  window.commandLeaderFixtureV20 = onClanLeaderCommandV212;
  return <main>
    <header><h1>Clan Leader · contrôle V20</h1><p>Prérequis Elder préparés ; trois ruches jouées. Honneur : {save.profile.honor}.</p></header>
    <ClanLeaderPanel key={save.clanLeaderV212?.path ?? 'hives'} state={save.clanLeaderV212} ctx={clanLeaderContextV212(save)}
      disabled={false} onCommand={onClanLeaderCommandV212}/>
    {notice && <p role="status">{notice}</p>}
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle = await build({external:['/game/*'], absWorkingDir: root, stdin: { contents: entrySource, resolveDir: root, loader: "tsx", sourcefile: "culture-leader-v20-fixture.tsx" },
  outfile: "culture-leader-v20.js", bundle: true, write: false, metafile: true, format: "esm", platform: "browser", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent" });
const sourceFiles = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith("node_modules/") && file !== "culture-leader-v20-fixture.tsx"),
  "app/game/GameClient.tsx", "tests/helpers/homeworld-scene-ssr-v78.mjs", "scripts/qa-culture-leader-v20-20261206.mjs"])].sort();
const hashes = () => Promise.all(sourceFiles.map(async file => [file, hash(await fs.readFile(path.resolve(root, file)))])).then(Object.fromEntries);
const report = { scope: "Real ClanLeaderPanel/EarthDuelScene; extracted GameClient context, availability, command and persistSocialProgress callbacks; actual writer/reconciliation/reader. GameClient navigation is not mounted.",
  fixtures: "Elder eligibility, initial honor, subsequent honor changes and admitted chronicle screen are prepared. Three written hives are played with real reducers. No tribunal judgment or earning of the regained honor is claimed.",
  limits: "Duels in this pre-existing panel offer keyboard controls only. The 390px touch scenario covers foundation, not a touch duel. No regional campaign traversal or artistic validation.",
  startedAt: new Date().toISOString(), passed: false, hiveCommands, checks: [], errors: [], missingAssets: [], layout: [], screenshots: [],
  sourceSha256: await hashes(), callbackSha256: Object.fromEntries(Object.entries(extracted).map(([name, code]) => [name, hash(code)])) };
report.sourceSha256["app/game/GameClient.tsx"] = hash(gameClient);
await fs.mkdir(output, { recursive: true });
const generated = new Map(bundle.outputFiles.map(file => [path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-leader-v20.css"><style>body{margin:0;background:#050b0e;color:#e8dcc5;font:16px sans-serif}main{max-width:1000px;margin:auto}header{padding:1rem}header h1{font-size:1.3rem}button{font:inherit}</style><div id="root"></div><script type="module" src="/culture-leader-v20.js"></script></html>';
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://127.0.0.1").pathname;
  if (pathname === "/") { res.setHeader("content-type", "text/html"); return res.end(html); }
  if (pathname === "/favicon.ico") { res.statusCode = 204; return res.end(); }
  const name = pathname.slice(1);
  if (generated.has(name)) { res.setHeader("content-type", name.endsWith(".css") ? "text/css" : "text/javascript"); return res.end(generated.get(name)); }
  res.statusCode = 404; res.end();
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/tmp/chromium", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  report.browserVersion = browser.version();
  const url = "http://127.0.0.1:" + server.address().port;
  for (const width of [1100, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width === 390, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", error => report.errors.push({ width, kind: "pageerror", message: error.message }));
    page.on("console", message => { if (message.type() === "error") report.errors.push({ width, kind: "console", message: message.text() }); });
    page.on("response", response => { if (response.status() >= 400) report.missingAssets.push({ width, status: response.status(), url: response.url() }); });
    page.on("requestfailed", request => report.errors.push({ width, kind: "request", message: request.failure()?.errorText }));
    const activate = async locator => { if (width === 390) await locator.tap(); else { await locator.focus(); await locator.press("Enter"); } };
    const read = () => page.evaluate(() => window.readLeaderFixtureV20());
    const check = label => report.checks.push({ width, label, passed: true });
    const panel = page.locator("[data-clan-leader-v212]");
    const honor = async value => {
      await page.evaluate(h => window.setLeaderHonorV20(h), value);
      await page.waitForFunction(h => window.readLeaderFixtureV20().live.honor === h, value);
      const state = (await read()).live.leader;
      await page.locator("[data-clan-path-locked]").waitFor({ state: state.path && !state.leads && value < 12_000 ? "visible" : "hidden" });
    };
    const reload = async () => { await page.reload(); await panel.waitFor(); };
    const layout = async scenario => {
      const measure = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      report.layout.push({ width, scenario, ...measure, overflow: measure.document > measure.viewport });
      assert.equal(measure.document > measure.viewport, false, scenario + " overflow");
    };
    const screenshot = async file => {
      const destination = path.join(output, file); await panel.screenshot({ path: destination });
      report.screenshots.push({ file, width, sha256: hash(await fs.readFile(destination)) });
    };
    await page.goto(url); await panel.waitFor();
    await activate(page.locator('[data-clan-path="fondation"]'));
    await activate(page.getByRole("button", { name: "Saar · pisteur de la triade", exact: true }));
    await honor(11_999);
    await page.locator("[data-clan-path-locked]").waitFor();
    assert.match(await panel.innerText(), /Voie suspendue.*Honneur : 11999 \/ 12000/s);
    assert.equal(await panel.locator("button:disabled, input:disabled").count(), 6);
    const paused = await read();
    assert.deepEqual(paused.live.leader.followers, ["saar"]);
    const disabledVek = await page.getByRole("button", { name: "Vek · garde de la triade", exact: true }).boundingBox();
    const point = { x: disabledVek.x + disabledVek.width / 2, y: disabledVek.y + disabledVek.height / 2 };
    if (width === 390) await page.touchscreen.tap(point.x, point.y); else await page.mouse.click(point.x, point.y);
    assert.equal((await read()).primary, paused.primary);
    const rejected = await page.evaluate(() => window.commandLeaderFixtureV20({ type: "recruit", followerId: "vek" }));
    assert.equal(rejected.ok, false); assert.equal((await read()).primary, paused.primary);
    check("Suspended foundation disables every control and the actual command callback also refuses recruitment");
    await reload(); assert.deepEqual((await read()).live, paused.live);
    await page.locator("[data-clan-path-locked]").waitFor();
    check("Reload preserves the suspended path, three crests and Saar's recorded allegiance");
    await layout("suspended foundation");
    if (width === 390) await screenshot("390-foundation-suspended.png");
    await honor(12_000);
    assert.equal(await page.locator("[data-clan-path-locked]").count(), 0);
    const beforeWrite = await read();
    await page.evaluate(() => window.rejectLeaderWriteV20());
    await activate(page.getByRole("button", { name: "Vek · garde de la triade", exact: true }));
    assert.match(await panel.innerText(), /Le geste attend la confirmation de sauvegarde/);
    assert.deepEqual((await read()).live, beforeWrite.live); assert.equal((await read()).primary, beforeWrite.primary);
    check("At the restored threshold, a refused primary write credits no second follower");
    await activate(page.getByRole("button", { name: "Vek · garde de la triade", exact: true }));
    await page.waitForFunction(() => window.readLeaderFixtureV20().live.leader.followers.length === 2);
    assert.deepEqual((await read()).live.leader.followers, ["saar", "vek"]);
    check("The production reconciliation callback retries the same follower once");
    await page.getByLabel("Nom du clan").fill("Les Veilleurs");
    await activate(page.getByRole("button", { name: "Déclarer le clan devant les Matriarches", exact: true }));
    await page.waitForFunction(() => window.readLeaderFixtureV20().live.leader.leads);
    await honor(0); const acquired = await read();
    await reload(); assert.deepEqual((await read()).live, acquired.live);
    assert.match(await page.locator("#clan-leader-title").innerText(), /^Clan Leader/i);
    assert.equal(await page.locator("[data-clan-path-locked]").count(), 0);
    check("Resumed foundation grants the title; a later honor loss and reload retain it");
    await layout("acquired title at zero honor");

    if (width === 1100) {
      await page.evaluate(() => window.prepareLeaderFixtureV20());
      await activate(page.locator('[data-clan-path="defi"]'));
      await page.locator("#clan-leader-title").click(); await page.keyboard.press("g");
      await page.waitForFunction(() => window.readLeaderFixtureV20().live.leader.duels[0].opening);
      await honor(11_999); const opening = await read();
      await page.locator("#clan-leader-title").click(); await page.keyboard.press("f");
      assert.equal((await read()).primary, opening.primary);
      const refused = await page.evaluate(() => window.commandLeaderFixtureV20({ type: "duel", action: "strike" }));
      assert.equal(refused.ok, false); assert.equal((await read()).primary, opening.primary);
      check("A paused duel ignores keyboard strike and its production callback rejects the same action");
      await reload(); assert.deepEqual((await read()).live, opening.live);
      await page.locator("[data-clan-path-locked]").waitFor();
      check("The actual opening and combat health survive reload below the threshold");
      await layout("suspended duel opening"); await screenshot("1100-duel-suspended.png");
      await honor(12_000); await page.locator("#clan-leader-title").click(); await page.keyboard.press("f");
      assert.equal((await read()).live.leader.duels[0].targetHealth, opening.live.leader.duels[0].targetHealth - 1);
      for (let guard = 0; guard < 40; guard++) {
        const view = (await read()).live.leader.duels[0];
        if (view.phase === "decision") break;
        const cue = await page.locator("[data-earth-duel-v208]").getAttribute("data-earth-duel-v208");
        await page.keyboard.press(view.opening ? "f" : { charge: "g", guard: "r", danger: "Space", escape: "t" }[cue]);
      }
      assert.equal((await read()).live.leader.duels[0].phase, "decision");
      await honor(11_999); const decision = await read();
      await page.keyboard.press("x"); assert.equal((await read()).primary, decision.primary);
      check("Reaching the final decision does not bypass a second loss of honor");
      await honor(12_000); await page.locator("#clan-leader-title").click(); await page.keyboard.press("x");
      await page.waitForFunction(() => window.readLeaderFixtureV20().live.leader.leads);
      const won = await read(); await reload(); assert.deepEqual((await read()).live, won.live);
      check("The same duel resumes and grants the title only after the threshold is recovered");
      await layout("completed challenge");
    }
    await context.close();
  }
  assert.deepEqual(report.errors, []); assert.deepEqual(report.missingAssets, []);
  report.endingSourceSha256 = await hashes();
  report.changedSourcesDuringRun = sourceFiles.filter(file => report.sourceSha256[file] !== report.endingSourceSha256[file]);
  assert.deepEqual(report.changedSourcesDuringRun, [], "Source files changed during the browser recipe");
  report.passed = true;
} catch (error) {
  report.failure = { name: error.name, message: error.message, stack: error.stack }; throw error;
} finally {
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, sourceFiles: sourceFiles.length,
  screenshots: report.screenshots, errors: report.errors, missingAssets: report.missingAssets, layout: report.layout }, null, 2));
