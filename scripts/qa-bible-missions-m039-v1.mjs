// Recette navigateur R2-M039 (run: `timeout 300 node scripts/qa-bible-missions-m039-v1.mjs` from the repo root).
// QA staging (labelled): R2-M039 real-time run launched from the dock officer.
// Fixture: default save, rank Blooded, one completed hunt, repair receipt in phase "assigned", hunter placed in dock-control.
// YAUTJA_M039_PHASE=success plays the run to its success receipt with labelled hunt stagings (see `successRun.staging` in m039-report.json);
// the default (quit) leaves the run from the pause menu.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const R = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const require = createRequire(R + "/package.json");
const { chromium } = require("playwright-core");
const { createServer } = await import(require.resolve("vite"));
const { build } = await import(require.resolve("esbuild"));
const phase = process.env.YAUTJA_M039_PHASE === "success" ? "success" : "quit";
const kill = setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 290000);
const out = resolve(R, "production/qa/evidence/bible-missions-v1-20261206");
const report = { mission: "R2-M039", staging: "QA staging: default save normalised with rank Blooded (honour 400), mission jungle-vey completed once, homeworld.returnM039 phase 'assigned', checkpoint inside dock-control at the officer (173,164).", checks: [], shots: [], errors: [], passed: false };
if (phase === "success") Object.assign(report, { mission: "R2-M039 · success run", staging: [
  report.staging,
  "S0 settings.huntAccessibility.ritualTiming = 'unlimited' (player accessibility option) so the trophy cues wait for the key press at ~2 fps headless.",
  "S1 hunt: hunter placed on each scan node (quai, atelier, relais) through canvas.hunt-canvas.__huntQaState; each scan is a real V press.",
  "S2 hunt: boss « dos-coquille » activated and set to 1 HP, hunter placed beside it; kill by real J presses, then E to start the trophy rite.",
  "S3 hunt: ritual cues answered by real key presses read from the live cue sequence.",
  "S4 hunt: hunter placed on the extraction point (the dock officer witness); E pressed until the run ends.",
], hunt: {} });
const priorReport = await readFile(resolve(out, "m039-report.json"), "utf8").then(JSON.parse).catch(() => ({})); 
const flush = () => writeFile(resolve(out, "m039-report.json"), JSON.stringify(phase === "success" ? { ...priorReport, successRun: report } : { ...report, successRun: priorReport.successRun }, null, 2));
const bundle = await build({ stdin: { contents: "export * from './app/game/save'; export * from './app/game/systems/campaignSlots'; export * from './app/game/systems/homeworldLocationV77'; export * from './app/game/systems/homeworldGeometryV64'; export {HOMEWORLD_BUILDINGS_V77} from './app/game/systems/homeworldWorldV77'; export {createHomeworldActor} from './app/game/systems/homeworldCity';", resolveDir: R, loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const q = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const created = "2026-11-30T08:00:00.000Z";
let save = q.normalizeSave(q.defaultSave(created));
save.prologue = null; save.profile.rankId = "blooded"; save.profile.acquiredRankIdV166 = "blooded"; save.profile.honor = 400; save.profile.hunterName = "QA M039 · temps réel"; save.settings.masterVolume = 0;
if (phase === "success") save.settings.huntAccessibility = { ...(save.settings.huntAccessibility ?? {}), ritualTiming: "unlimited" };
save.missionProgress = { ...save.missionProgress, "jungle-vey": { ...(save.missionProgress["jungle-vey"] ?? {}), status: "completed", completions: 1 } };
save.homeworld.returnM039 = { version: 1, ownerCreatedAt: save.createdAt, huntIds: ["jungle-vey"], phase: "assigned" };
const building = q.HOMEWORLD_BUILDINGS_V77.find(b => b.id === "dock-control");
const exterior = q.homeworldBuildingDoorwayV64(building).approach;
const point = { ...q.createHomeworldActor(), x: 173, y: 164 };
save.homeworld.locationV77 = q.createHomeworldCheckpointV77(save.createdAt, building.levelId ?? "0", point, "dock-control", { ...q.createHomeworldActor(), ...exterior });
save = q.normalizeSave(JSON.parse(JSON.stringify(save)));
assert.equal(save.homeworld.returnM039?.phase, "assigned", "fixture keeps the receipt");
assert(q.parseSaveImport(JSON.stringify(save)).save, "fixture accepted");
const fixture = new Map([[q.SAVE_STORAGE_KEY, JSON.stringify(save)]]);
const storage = { getItem: k => fixture.get(k) ?? null, setItem: (k, v) => fixture.set(k, v), removeItem: k => fixture.delete(k) };
const desc = Object.getOwnPropertyDescriptor(globalThis, "navigator");
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { request: async (_n, _o, fn) => fn({}) } } });
try {
  assert((await q.migrateLegacyCampaignSlot(storage)).ok);
  const slot = JSON.parse(storage.getItem(q.campaignSlotStorageKey(1)));
  assert((await q.saveCampaignCheckpoint(1, { kind: "auto", expectedRevision: slot.revision, location: "homeworld" }, storage)).ok);
} finally { if (desc) Object.defineProperty(globalThis, "navigator", desc); else delete globalThis.navigator; }
await mkdir(out, { recursive: true });
let server, browser, page;
try {
  server = await createServer({ configFile: resolve(R, "desktop/vite.config.ts"), server: { host: "127.0.0.1", port: 3314, strictPort: true, hmr: false, watch: null } });
  await server.listen();
  browser = await chromium.launch({ args: ["--no-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await context.addInitScript(entries => { if (sessionStorage.getItem("m039Ready")) return; sessionStorage.setItem("m039Ready", "1"); for (const [n, v] of entries) localStorage.setItem(n, v); }, [...fixture]);
  if (phase === "success") await context.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
  page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", e => report.errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const wait = t => page.clock.runFor(t);
  const disk = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? "null")?.homeworld?.returnM039 ?? null, q.SAVE_STORAGE_KEY);
  const shot = async (name, note) => {
    if (phase === "success" && !/^m039-0[78]/.test(name)) return;
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
    await wait(60);
    // CDP capture keeps the emulated DPR 2 (page.screenshot re-applies the context DPR 1).
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" }); await writeFile(resolve(out, name), Buffer.from(data, "base64"));
    await cdp.send("Emulation.clearDeviceMetricsOverride"); await wait(30);
    report.shots.push({ file: name, note, returnM039: await disk() }); await flush();
  };
  await page.clock.install();
  await page.goto("http://127.0.0.1:3314");
  await page.locator("[data-campaign-menu]").waitFor({ timeout: 120000 });
  const campaign = page.locator('[data-menu-section="campaign"]'); if (await campaign.isVisible()) await campaign.click();
  await page.getByRole("button", { name: /^Continuer/ }).first().click();
  await page.locator("[data-homeworld-hub]").waitFor({ timeout: 120000 });
  await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({ timeout: 120000 });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.locator("[data-homeworld-viewport]").focus(); await wait(120);
  const choice = page.locator("[data-homeworld-return-realtime-launch-m039]");
  const moves = ["ArrowLeft", "ArrowLeft", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowLeft", "ArrowUp", "ArrowLeft", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowDown"];
  for (const move of moves) {
    await page.keyboard.press("KeyE"); await wait(250);
    if (await choice.count()) break;
    if (await page.getByRole("dialog").count()) { report.dialog = (await page.getByRole("dialog").first().innerText()).slice(0, 1500); await flush(); break; }
    await page.locator("[data-homeworld-viewport]").focus();
    await page.keyboard.down(move); await wait(160); await page.keyboard.up(move); await wait(80);
  }
  await choice.waitFor({ timeout: 5000 });
  report.checks.push("officer dialog offers the real-time choice beside the classic panel"); await shot("m039-01-officier-choix-temps-reel.png", "Officier des quais : version classique et choix temps réel.");
  await choice.click(); await wait(300);
  await page.locator('[data-homeworld-return-realtime-m039="plan"]').waitFor();
  await shot("m039-02-briefing-temps-reel.png", "Briefing du quai en temps réel.");
  // Warm the hunt runtime module in the dev server before starting (vite compiles it on demand).
  await page.clock.resume();
  await page.evaluate(p => import(p).catch(e => String(e)), "/@fs" + R + "/app/game/HuntCanvas.tsx").catch(() => {});
  await page.locator("[data-homeworld-return-realtime-start]").click();
  await page.locator('[data-homeworld-return-realtime-m039="hunt"] canvas').first().waitFor({ timeout: 150000 });
  await page.waitForTimeout(4000);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
  for (let i = 0; i < 20; i++) await wait(100);
  report.huntText = (await page.locator('[data-homeworld-return-realtime-m039="hunt"]').innerText()).slice(0, 800);
  await shot("m039-03-insertion-moteur-de-chasse.png", "Insertion du moteur de chasse : briefing du niveau homeworld-return-m039.");
  await page.getByRole("button", { name: "Commencer la chasse" }).click(); await wait(300);
  if (phase === "success") {
    // From here the clock runs freely: the hunt loop is driven by real frames (~2 fps headless), loops are capped by time.
    await page.clock.resume();
    await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState, null, { timeout: 60000 });
    const S = (fn, arg) => page.evaluate(fn, arg);
    const until = ms => { const end = Date.now() + ms; return () => Date.now() < end; };
    const peek = () => S(() => { const s = document.querySelector("canvas.hunt-canvas")?.__huntQaState; if (!s) return null; const b = s.boss, p = s.player;
      return { phase: s.phase, boss: { x: Math.round(b.x), y: Math.round(b.y), w: b.width, h: b.height, active: b.active, alive: b.alive, health: b.health },
        player: { x: Math.round(p.x), y: Math.round(p.y), w: p.width, h: p.height, health: Math.round(p.health ?? 0) }, extraction: s.world.extraction,
        ritual: s.trophyRitual ? { phase: s.trophyRitual.phase, cue: s.trophyRitual.cueIndex, seq: s.trophyRitual.sequence, status: s.trophyRitual.status } : null,
        extracting: s.trophyExtracting, scans: (s.scanNodes ?? []).map(n => n.scanned), completed: [...(s.completedObjectiveIds ?? s.completedObjectives ?? [])],
        honorEvents: (s.honorEvents ?? []).map(e => e.id) }; });
    const KEY = { left: "ArrowLeft", right: "ArrowRight", melee: "KeyJ", interact: "KeyE" };
    const receipt = page.locator('[data-homeworld-return-realtime-m039="receipt"]');
    report.hunt.start = await peek();
    // S1: hunter placed on each scan node; the scan is a real V press.
    const nodes = await S(() => document.querySelector("canvas.hunt-canvas").__huntQaState.scanNodes.map(n => ({ id: n.id, x: n.x, y: n.y })));
    report.hunt.scanNodes = nodes; await flush();
    for (const [index, node] of nodes.entries()) {
      for (const live = until(25000); live();) { const v = await peek(); if (v.scans[index]) break;
        await S(n => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, p = s.player; p.x = n.x - p.width / 2; p.vx = 0; if ("velocityX" in p) p.velocityX = 0; }, node);
        await page.keyboard.press("KeyV"); await page.waitForTimeout(900); }
    }
    for (const live = until(10000); live();) { const v = await peek(); if (v.phase !== "tracking") break; await page.waitForTimeout(300); }
    report.hunt.afterScans = await peek(); await flush();
    report.checks.push("scans by real V presses: " + JSON.stringify(report.hunt.afterScans.scans));
    // S2: boss active at 1 HP, hunter placed just west of it; real J presses, then E.
    for (const live = until(45000); live();) { const v = await peek(); if (!v.boss.alive || v.phase === "trophy") { await page.keyboard.press("KeyE"); break; }
      await S(() => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState; const b = s.boss, p = s.player; b.active = true; if (b.health > 1) b.health = 1;
        if (Math.abs(p.x + p.width - b.x) > 40) { p.x = b.x - p.width - 14; p.y = b.y + b.height - p.height; p.vx = 0; p.vy = 0; if ("facing" in p) p.facing = 1; } });
      await page.keyboard.press("KeyJ"); await page.waitForTimeout(120); }
    report.hunt.afterKill = await peek(); await flush();
    for (const live = until(10000); live();) { const v = await peek(); if (v.extracting || v.ritual) break;
      await S(() => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState; const b = s.boss, p = s.player; if (Math.abs(p.x + p.width / 2 - (b.x + b.width / 2)) > 60) { p.x = b.x + b.width / 2 - p.width / 2 - 30; p.y = b.y + b.height - p.height; } });
      await page.keyboard.press("KeyE"); await page.waitForTimeout(150); }
    report.hunt.riteStart = await peek(); await flush();
    // S3: ritual cues answered by real key presses.
    let lastCue = -1;
    for (const live = until(60000); live();) { const v = await peek(); if (!v || v.phase === "extraction" || v.phase === "finished") break;
      if (v.ritual && v.ritual.phase === "cue" && v.ritual.status === "active" && v.ritual.cue !== lastCue) { await page.keyboard.press(KEY[v.ritual.seq[v.ritual.cue]]); lastCue = v.ritual.cue; }
      else if (v.ritual && v.ritual.status === "failed") { report.hunt.riteFailed = v; break; }
      else if (!v.ritual && !v.extracting) break;
      await page.waitForTimeout(80); }
    report.hunt.afterRite = await peek(); await flush();
    // S4: hunter placed on the extraction point; E until the run ends.
    for (let i = 0, live = until(60000); live(); i++) { if (await receipt.count()) break;
      if (i % 10 === 0) await S(() => { const s = document.querySelector("canvas.hunt-canvas")?.__huntQaState; if (!s) return; const p = s.player, e = s.world.extraction; p.x = e.x - p.width / 2; p.y = (e.y ?? p.y) - p.height - 20; p.vx = 0; });
      const last = await peek().catch(() => null); if (last) report.hunt.last = last;
      await page.keyboard.press("KeyE"); await page.waitForTimeout(400); }
    await flush();
    await receipt.waitFor({ timeout: 30000 });
    const outcome = await receipt.getAttribute("data-homeworld-return-realtime-outcome");
    const button = page.locator("[data-homeworld-return-realtime-continue]");
    report.receiptText = (await receipt.innerText()).slice(0, 600);
    report.checks.push("receipt outcome: " + outcome + " · button « " + (await button.innerText()).trim() + " »");
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    await shot("m039-07-recu-reussi.png", "Reçu de réussite : remise en service, bouton « Inscrire au registre du quai ».");
    const before = await disk(); report.checks.push("registre avant inscription: " + before?.phase);
    await button.click(); await wait(600);
    const after = await disk(); report.checks.push("registre après inscription: " + after?.phase);
    report.officerText = (await page.locator('[data-homeworld-return-m039]').first().innerText().catch(() => "")).slice(0, 800);
    report.registerPhaseUi = await page.locator('[data-homeworld-return-m039]').first().getAttribute("data-homeworld-return-m039").catch(() => null);
    report.journalPhaseUi = await page.locator('[data-homeworld-return-journal-m039]').first().getAttribute("data-homeworld-return-journal-m039").catch(() => null);
    report.announcement = (await page.locator('[role="status"],[aria-live]').allInnerTexts().catch(() => [])).map(t => t.trim()).filter(Boolean).slice(0, 6);
    await shot("m039-08-registre-remis-en-service.png", "Retour à l'Officier : registre à l'étape « commissioned », choix du lien pour le rapport.");
    report.passed = report.errors.length === 0 && outcome === "commissioned" && before?.phase === "assigned" && after?.phase === "commissioned";
  } else {
    // Walk right along the quay for a few seconds.
    await page.locator('[data-homeworld-return-realtime-m039="hunt"] canvas').first().focus().catch(() => {});
    await page.keyboard.down("KeyD"); for (let i = 0; i < 25; i++) await wait(100); await page.keyboard.up("KeyD");
    await shot("m039-04-quai-en-temps-reel.png", "Run sur le quai (moteur de chasse, customLevel homeworld-return-m039).");
    report.checks.push("hunt level mounted: " + await page.locator('[data-homeworld-return-realtime-m039="hunt"]').getAttribute("data-level-id"));
    // Leave the run before the end: the receipt must say « interrompue » and nothing is written.
    await page.keyboard.press("Escape"); await wait(300);
    const quit = page.getByRole("button", { name: /Abandonner|Quitter la chasse|Battre en retraite|Se retirer/ }).first();
    report.pauseText = (await page.locator("body").innerText()).slice(0, 600);
    await quit.click({ timeout: 10000 }); await wait(300);
    const confirm = page.getByRole("button", { name: /Confirmer|Abandonner/ }).first(); if (await confirm.count()) { await confirm.click().catch(() => {}); await wait(300); }
    await page.locator('[data-homeworld-return-realtime-m039="receipt"]').waitFor({ timeout: 20000 });
    await shot("m039-05-recu-interrompu.png", "Reçu d'un parcours quitté : rien n'est inscrit.");
    await page.locator("[data-homeworld-return-realtime-continue]").click(); await wait(400);
    const after = await disk(); report.checks.push("registre après reçu interrompu: " + after?.phase);
    await shot("m039-06-retour-officier.png", "Retour à l'Officier : registre inchangé, les deux versions restent proposées.");
    report.checks.push("officer offers the real-time choice again: " + (await page.locator("[data-homeworld-return-realtime-launch-m039]").count() > 0));
    report.passed = report.errors.length === 0 && after?.phase === "assigned";
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); try { await page?.screenshot({ path: resolve(out, "m039-failure.png") }); } catch {} }
finally { await flush(); await browser?.close(); await server?.close(); clearTimeout(kill); console.log("DONE", report.passed, JSON.stringify(report.checks), report.errors.slice(0, 3)); }
