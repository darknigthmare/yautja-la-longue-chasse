// Recette navigateur Outer Ops « Mener la sortie en personne » (run: `timeout 290 node scripts/qa-bible-missions-outer-v1.mjs` from the repo root).
// Desktop Vite dev server (port 3318), Chromium headless, interactions at DPR 1, captures at DPR 2 (YAUTJA_OUTER_SHOT_DPR to override).
// Fixture (declared): production/CLAN_WAR_HERO_GAMECLIENT_20261202.fixture.json → historical Blooded profile, clan ship aboard,
// seeded at `yautja-long-hunt.save`; no V115 war archive (fresh). Real UI afterwards: Continue → clan-ship council → Bible V6 front →
// one Outer Ops order (1 team) → Transmissions → dossier → « Mener la sortie en personne » → field action → retreat by the hunt
// pause menu (no staging inside the run) → « Consigner à la table de guerre ».
// Browser clock: Playwright page.clock (install, pauseAt, fastForward). It is paused around the lead click so that the order is still
// open (40 s) at ~2 fps headless, then resumed for the hunt; at the end it is fast-forwarded past dueAt to prove the timer stopped.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const R = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const require = createRequire(R + "/package.json");
const { chromium } = require("playwright-core");
const { createServer } = await import(require.resolve("vite"));
const kill = setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 285000);
const out = resolve(R, "production/qa/evidence/bible-missions-v1-20261206");
const KEY = "yautja.clan-war.v115.operations.fenced.v2";
const CAMPAIGN = "yautja-long-hunt.save";
const TARGET = process.env.YAUTJA_OUTER_TARGET ?? "W3-K02";
const port = Number(process.env.YAUTJA_OUTER_PORT ?? 3318);
const shotDpr = Number(process.env.YAUTJA_OUTER_SHOT_DPR ?? 2);
const recipe = JSON.parse(await readFile(resolve(R, "production/CLAN_WAR_HERO_GAMECLIENT_20261202.fixture.json"), "utf8"));
const fixtureRaw = await readFile(resolve(R, recipe.sourcePath), "utf8");
const report = {
  mission: "Outer Ops · sortie menée en personne (CLAN-WAR-OUTER-REALTIME-V115)",
  staging: [
    "Fixture: " + recipe.sourcePath + " (historical Blooded profile, clan ship aboard) seeded at " + CAMPAIGN + "; no V115 archive.",
    "Browser clock: page.clock installed; paused (pauseAt) between the order dispatch and the lead click, resumed for the hunt, fast-forwarded past dueAt at the end.",
    "Sortie closed by a real retreat: Escape → pause menu « Abandonner la chasse » inside the field action; no hunt state is edited.",
  ],
  finding: "Run 1 (2026-12-06): Escape inside the sortie reached GameClient's clan-war back handler (document listener) before the hunt pause (window listener): the player left clan war and the sortie was dropped, the order kept its timer. Fixed in app/game/GameClient.tsx (the back handler yields while [data-war-realtime-run] is mounted); this script is the re-run.",
  target: TARGET, shotDpr, checks: [], shots: [], errors: [], passed: false,
};
const flush = () => writeFile(resolve(out, "outer-report.json"), JSON.stringify(report, null, 2));
const check = (name, ok, detail) => { report.checks.push({ name, passed: !!ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name); return flush(); };
await mkdir(out, { recursive: true });
let server, browser, page;
try {
  server = await createServer({ configFile: resolve(R, "desktop/vite.config.ts"), server: { host: "127.0.0.1", port, strictPort: true, hmr: false, watch: null } });
  await server.listen();
  browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  const context = await browser.newContext({ locale: "fr-FR", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await context.addInitScript(([key, raw]) => { if (localStorage.getItem("__outerQaSeeded")) return; localStorage.setItem(key, raw); localStorage.setItem("__outerQaSeeded", "1"); }, [CAMPAIGN, fixtureRaw]);
  page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", e => report.errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const raw = () => page.evaluate(k => localStorage.getItem(k), KEY);
  const read = async () => JSON.parse(await raw() ?? "null");
  const shot = async (name, note, extra = {}) => {
    if (shotDpr !== 1) { await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: shotDpr, mobile: false }); await page.waitForTimeout(700); }
    // CDP capture keeps the emulated DPR (page.screenshot re-applies the context DPR 1 and returns CSS-pixel images).
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" }); await writeFile(resolve(out, name), Buffer.from(data, "base64"));
    if (shotDpr !== 1) { await cdp.send("Emulation.clearDeviceMetricsOverride"); await page.waitForTimeout(200); }
    report.shots.push({ file: name, note, ...extra }); await flush();
  };
  const freeze = async () => page.clock.pauseAt(await page.evaluate(() => Date.now() + 20));
  await page.clock.install();
  await page.goto("http://127.0.0.1:" + port, { waitUntil: "domcontentloaded" });
  // continueCampaign()
  await page.locator("[data-campaign-menu]").waitFor({ timeout: 150000 });
  const campaign = page.locator('[data-menu-section="campaign"]'); if (await campaign.isVisible()) await campaign.click();
  await page.locator('[data-menu-action="continue"]').click();
  // physicalCouncil()
  await page.locator("[data-clan-interior]").waitFor({ timeout: 120000 });
  await page.locator('[data-clan-ship-room-target="conseil"]').click();
  await page.waitForFunction(() => { const e = document.querySelector("[data-clan-interior]"); return e?.getAttribute("data-interior-room") === "conseil" && e.getAttribute("data-interior-moving") === "false" && !e.getAttribute("data-interior-target-room"); }, null, { timeout: 120000 });
  const service = page.locator('[data-interior-service="conseil"]');
  if (await service.getAttribute("data-interior-ready") !== "true") { await service.click(); await page.waitForFunction(() => document.querySelector('[data-interior-service="conseil"]')?.getAttribute("data-interior-ready") === "true", null, { timeout: 60000 }); }
  await service.click(); await page.locator("[data-clan-operations]").waitFor();
  await page.locator('[data-clan-operations-tab="post"]').click();
  await page.locator("[data-clan-general-war]").click();
  const war = page.locator('[data-clan-war-v85="free-profile"]'); await war.waitFor({ timeout: 120000 });
  await war.locator('[data-command-section="bible"]').click();
  await war.locator('[data-war-tool-group="front"]').click();
  const ops = war.locator('[data-testid="clan-operations-v115"]'); await ops.waitFor({ timeout: 60000 });
  await check("GameClient reaches V115 operations through Continue and the clan-ship council", true, { screen: await page.locator("main.game-shell[data-game-screen]").first().getAttribute("data-game-screen").catch(() => null) });
  // launch(page,"outer",1)
  await page.waitForFunction(k => { try { return Array.isArray(JSON.parse(localStorage.getItem(k) ?? "null")?.outer); } catch { return false; } }, KEY, { timeout: 30000 }).catch(() => {});
  await ops.locator('[data-war-mode-card="outer"]').click();
  const dialog = page.getByRole("dialog", { name: "Préparer un mandat", exact: true }); await dialog.waitFor();
  await dialog.locator('[data-war-briefing-step-button="target"]').click();
  await dialog.getByRole("combobox", { name: "Territoire de la Bible V6", exact: true }).selectOption(TARGET);
  await dialog.locator('[data-war-briefing-step-button="teams"]').click();
  const choices = dialog.locator('[data-war-briefing-panel="teams"] input[type="checkbox"]');
  for (const choice of await choices.all()) if (await choice.isChecked()) await choice.uncheck();
  for (const choice of await choices.all()) if (await choice.isEnabled()) { await choice.check(); break; }
  const recon = dialog.locator('[data-war-outer-focus="recon"]'); if (await recon.count()) await recon.click().catch(() => {});
  const go = dialog.getByRole("button", { name: /^Lancer :/ }); assert.equal(await go.isEnabled(), true, "launch enabled");
  await go.click(); await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(k => { try { return JSON.parse(localStorage.getItem(k)).outer.length === 1; } catch { return false; } }, KEY);
  await freeze();
  const started = await read(); const order = started.outer[0];
  report.order = { id: order.id, focus: order.focus, targetId: order.targetId, teamIds: order.teamIds, startedAt: order.startedAt, dueAt: order.dueAt, reportsBefore: started.reports.length };
  await check("One outer order dispatched, 40 s to its report", started.outer.length === 1 && order.dueAt - order.startedAt === 40000, report.order);
  // Transmissions → dossier with the lead button.
  await ops.locator('[data-war-command="outer"]').click();
  const outerDialog = page.getByRole("dialog", { name: "Transmissions des détachements", exact: true }); await outerDialog.waitFor();
  const dossier = page.locator('[data-war-outer-active-dossier="' + order.id + '"]'); await dossier.waitFor();
  const lead = page.locator('[data-war-outer-lead="' + order.id + '"]'); await lead.waitFor();
  await check("Dossier offers « Mener la sortie en personne »", await lead.isEnabled() && /Mener la sortie en personne/.test(await lead.innerText()), (await lead.innerText()).slice(0, 200));
  await dossier.scrollIntoViewIfNeeded().catch(() => {});
  await shot("outer-01-dossier-mener-en-personne.png", "Transmissions : dossier de l'ordre extérieur avec le bouton « Mener la sortie en personne ».", { now: await page.evaluate(() => Date.now()), dueAt: order.dueAt });
  const ledAt = await page.evaluate(() => Date.now());
  await lead.click();
  // React reveals the lazy stage through timers: let the clock run again (ledAt was read by the click handler while frozen).
  await page.clock.resume();
  const field = page.locator('[data-war-realtime-run="field"]'); await field.waitFor({ timeout: 60000 });
  report.ledAt = ledAt;
  await check("Sortie mounts in [data-war-realtime-run=field]", true, { ledAt, dueAt: order.dueAt });
  await field.locator("[data-field-action-launch]").waitFor({ timeout: 90000 });
  report.fieldKind = await field.locator("[data-field-action]").first().getAttribute("data-field-action");
  await shot("outer-02-briefing-sortie.png", "Briefing de l'action de terrain ouverte par la sortie (type " + report.fieldKind + ").");
  // Hunt: clock runs freely from here.
  await page.evaluate(p => import(p).catch(e => String(e)), "/@fs" + R + "/app/game/HuntCanvas.tsx").catch(() => {});
  await field.locator("[data-field-action-launch]").click();
  await field.locator('[data-field-action-stage="hunt"] canvas').first().waitFor({ timeout: 150000 });
  const begin = page.getByRole("button", { name: "Commencer la chasse", exact: true });
  await begin.waitFor({ timeout: 60000 }); await begin.click(); await page.waitForTimeout(800);
  await field.locator(".hunt-screen").first().focus().catch(() => {});
  await page.keyboard.down("KeyD"); await page.waitForTimeout(2500); await page.keyboard.up("KeyD");
  report.huntText = (await field.innerText()).slice(0, 600);
  await shot("outer-03-sortie-en-cours.png", "Sortie en cours dans le moteur de chasse (chasseur déplacé par D).");
  await check("Timer stopped during the sortie: order still open, no report", (await read()).outer.length === 1 && (await read()).reports.length === started.reports.length, null);
  // Retreat through the hunt pause menu. Diagnostics: who receives Escape (focus, screen) before and after.
  report.escapeProbe = { before: await page.evaluate(() => ({ screen: document.querySelector("main.game-shell[data-game-screen]")?.getAttribute("data-game-screen"),
    active: document.activeElement?.tagName + "." + String(document.activeElement?.className ?? "").slice(0, 60), opsRoot: !!document.querySelector("[data-clan-operations]") })) };
  await page.evaluate(() => { window.__escLog = []; for (const [t, name] of [[window, "window"], [document, "document"]]) for (const cap of [true, false])
    t.addEventListener("keydown", e => { if (e.key === "Escape") window.__escLog.push(name + (cap ? ":capture" : ":bubble") + " prevented=" + e.defaultPrevented); }, cap); });
  await field.locator(".hunt-screen").first().focus().catch(() => {});
  await page.keyboard.press("Escape");
  report.escapeProbe.log = await page.evaluate(() => window.__escLog);
  report.escapeProbe.after = await page.evaluate(() => ({ screen: document.querySelector("main.game-shell[data-game-screen]")?.getAttribute("data-game-screen"), field: !!document.querySelector('[data-war-realtime-run="field"]') }));
  await flush(); await page.waitForTimeout(800);
  const quit = page.getByRole("button", { name: /Abandonner|Quitter la chasse|Battre en retraite|Se retirer/ }).first();
  report.pauseText = (await field.innerText()).slice(0, 600);
  await quit.click({ timeout: 15000 }); await page.waitForTimeout(600);
  const confirm = page.getByRole("button", { name: /^Confirmer|^Abandonner/ }).first(); if (await confirm.count() && await confirm.isVisible()) { await confirm.click().catch(() => {}); await page.waitForTimeout(600); }
  const ack = field.locator("[data-field-action-acknowledge]"); await ack.waitFor({ timeout: 30000 });
  report.debriefOutcome = await field.locator("[data-field-action-outcome]").first().getAttribute("data-field-action-outcome");
  await shot("outer-04-debrief-repli.png", "Débrief de la sortie : « " + report.debriefOutcome + " », bouton « Consigner à la table de guerre ».");
  await ack.click();
  await field.waitFor({ state: "detached", timeout: 30000 });
  await page.waitForFunction(([k, id]) => { try { return JSON.parse(localStorage.getItem(k)).reports.some(r => r.id === id); } catch { return false; } }, [KEY, order.id], { timeout: 30000 });
  await freeze();
  const settled = await read(); const mine = settled.reports.filter(r => r.id === order.id);
  report.settledReport = mine[0] ?? null;
  await check("outer.length === 0", settled.outer.length === 0, settled.outer.length);
  await check("Exactly one report with the order id", mine.length === 1, mine.length);
  await check("Report source includes CLAN-WAR-OUTER-REALTIME-V115", mine[0]?.sourceIds?.includes("CLAN-WAR-OUTER-REALTIME-V115"), mine[0]?.sourceIds);
  await ops.locator('[data-war-command="reports"]').click();
  const reportsDialog = page.getByRole("dialog", { name: "Comptes rendus", exact: true }); await reportsDialog.waitFor();
  report.reportsText = (await reportsDialog.innerText()).slice(0, 1200);
  await shot("outer-05-compte-rendu.png", "Comptes rendus : rapport de la sortie menée en personne (repli).");
  // Clock past dueAt: the stored archive must not change.
  const before = await raw(); const nowBefore = await page.evaluate(() => Date.now());
  const jump = Math.max(0, order.dueAt - nowBefore) + 5000;
  await page.clock.fastForward(jump); await page.clock.runFor(3000); await page.waitForTimeout(500);
  const after = await raw(); const nowAfter = await page.evaluate(() => Date.now());
  report.clock = { nowBefore, nowAfter, dueAt: order.dueAt, fastForwardMs: jump };
  await check("Archive byte-identical after the clock passes dueAt", before === after && nowAfter > order.dueAt, report.clock);
  report.passed = report.errors.length === 0 && report.checks.every(c => c.passed);
} catch (e) { report.errors.push(String(e?.stack ?? e).slice(0, 1500)); try { await page?.screenshot({ path: resolve(out, "outer-failure.png") }); report.shots.push({ file: "outer-failure.png" }); } catch { /* ignore */ } }
finally { await flush(); await browser?.close(); await server?.close(); clearTimeout(kill); console.log("DONE", report.passed, report.errors.slice(0, 2)); }
