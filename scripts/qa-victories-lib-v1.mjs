// Shared helpers of the « Victoires jouées jusqu'au bout » browser recettes (2026-12-06):
// scripts/qa-victories-space-v1.mjs, qa-victories-conquest-v1.mjs, qa-victories-outer-v1.mjs.
// Desktop Vite dev server, Chromium headless at DPR 1 for interaction; captures by CDP Page.captureScreenshot under a
// DPR 2 device-metrics override. Hunt staging goes through `window.__HUNT_QA_EXPOSE__` → `canvas.hunt-canvas.__huntQaState`
// (the browser-QA hook of HuntCanvas); every staging step is named by the caller in its report.
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const R = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const require = createRequire(R + "/package.json");
const { chromium } = require("playwright-core");
export const OUT = resolve(R, "production/qa/evidence/victoires-v1-20261206");
export const say = (...parts) => console.log(new Date().toISOString().slice(11, 19), ...parts);
export const until = (ms) => { const end = Date.now() + ms; return () => Date.now() < end; };

/** Historical Blooded profile, clan ship aboard (same declared fixture as scripts/qa-bible-missions-outer-v1.mjs). */
export async function heroFixture() {
  const recipe = JSON.parse(await readFile(resolve(R, "production/CLAN_WAR_HERO_GAMECLIENT_20261202.fixture.json"), "utf8"));
  return { sourcePath: recipe.sourcePath, save: JSON.parse(await readFile(resolve(R, recipe.sourcePath), "utf8")) };
}

/**
 * One recette run: Vite dev server on `port`, one Chromium, one page. `seed` maps localStorage keys to raw values,
 * written once per context. `report` is flushed to `<OUT>/<reportName>` after every check and capture.
 */
export async function openRun({ port, reportName, report, seed = {}, expose = true, viewport = { width: 1280, height: 800 } }) {
  await mkdir(OUT, { recursive: true });
  report.checks ??= []; report.shots ??= []; report.errors ??= []; report.staging ??= [];
  const flush = () => writeFile(resolve(OUT, reportName), JSON.stringify(report, null, 2));
  const check = async (name, ok, detail) => {
    report.checks.push({ name, passed: !!ok, detail: detail ?? null });
    say((ok ? "PASS " : "FAIL ") + name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 300));
    await flush(); return !!ok;
  };
  const { createServer } = await import(require.resolve("vite"));
  const server = await createServer({ configFile: resolve(R, "desktop/vite.config.ts"), logLevel: "warn",
    server: { host: "127.0.0.1", port, strictPort: true, hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--mute-audio"] });
  const context = await browser.newContext({ locale: "fr-FR", viewport, deviceScaleFactor: 1 });
  await context.addInitScript(([entries, exposeHunt]) => {
    if (exposeHunt) window.__HUNT_QA_EXPOSE__ = true;
    if (localStorage.getItem("__victoriesQaSeeded")) return;
    for (const [key, raw] of entries) localStorage.setItem(key, raw);
    localStorage.setItem("__victoriesQaSeeded", "1");
  }, [Object.entries(seed), expose]);
  const page = await context.newPage(); page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => report.errors.push(e.message.slice(0, 400)));
  const cdp = await context.newCDPSession(page);
  /** Capture at DPR 2 (CDP device-metrics override active during Page.captureScreenshot), then back to DPR 1. */
  const shot = async (file, note, extra = {}) => {
    try {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: viewport.width, height: viewport.height, deviceScaleFactor: 2, mobile: false });
      await page.waitForTimeout(700);
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
      await writeFile(resolve(OUT, file), Buffer.from(data, "base64"));
    } finally { await cdp.send("Emulation.clearDeviceMetricsOverride").catch(() => {}); await page.waitForTimeout(200); }
    report.shots.push({ file, note, ...extra }); await flush();
  };
  const close = async () => { await flush(); await browser.close().catch(() => {}); await server.close().catch(() => {}); };
  return { page, cdp, server, browser, context, check, flush, shot, close, url: "http://127.0.0.1:" + port };
}

/** Main menu → Continue → clan ship interior. */
export async function continueCampaign(page) {
  await page.locator("[data-campaign-menu]").waitFor({ timeout: 150000 });
  const campaign = page.locator('[data-menu-section="campaign"]'); if (await campaign.isVisible()) await campaign.click();
  await page.locator('[data-menu-action="continue"]').click();
  await page.locator("[data-clan-interior]").waitFor({ timeout: 120000 });
}
/** Walk (real route button) to a clan-ship room and wait until the hunter stands still there. */
export async function walkTo(page, roomId) {
  const scene = page.locator("[data-clan-interior]");
  if (await scene.getAttribute("data-interior-room") === roomId && await scene.getAttribute("data-interior-moving") === "false") return;
  await page.locator(`[data-clan-ship-room-target="${roomId}"]`).click();
  await page.waitForFunction((room) => { const e = document.querySelector("[data-clan-interior]");
    return e?.getAttribute("data-interior-room") === room && e.getAttribute("data-interior-moving") === "false" && !e.getAttribute("data-interior-target-room"); },
  roomId, { timeout: 120000 });
}
/** Open the room's operations terminal (the council one is the war table). */
export async function openOperations(page) {
  const service = page.locator("[data-interior-operations]");
  if (await service.getAttribute("data-interior-operations-ready") !== "true") {
    await service.click();
    await page.waitForFunction(() => document.querySelector("[data-interior-operations]")?.getAttribute("data-interior-operations-ready") === "true", null, { timeout: 60000 });
  }
  await service.click(); await page.locator("[data-clan-operations]").waitFor();
}
/** Council → operations → « guerre générale » → ClanWarPanelV85 (free profile). */
export async function openWar(page) {
  await walkTo(page, "conseil"); await openOperations(page);
  await page.locator('[data-clan-operations-tab="post"]').click();
  await page.locator("[data-clan-general-war]").click();
  const war = page.locator('[data-clan-war-v85="free-profile"]'); await war.waitFor({ timeout: 120000 });
  return war;
}

// --- hunt (HuntCanvas) observation and staging ---------------------------------------------------
export const huntReady = (page, timeout = 90000) => page.waitForFunction(() => !!document.querySelector("canvas.hunt-canvas")?.__huntQaState, null, { timeout });
/** Read-only summary of the live hunt simulation. */
export const peek = (page) => page.evaluate(() => {
  const s = document.querySelector("canvas.hunt-canvas")?.__huntQaState; if (!s) return null;
  const b = s.boss, p = s.player;
  return { phase: s.phase, paused: s.paused, elapsed: Math.round(s.elapsed * 10) / 10,
    boss: b ? { x: Math.round(b.x), y: Math.round(b.y), w: b.width, h: b.height, active: b.active, alive: b.alive, health: Math.round(b.health), scanned: !!b.scanned } : null,
    player: { x: Math.round(p.x), y: Math.round(p.y), w: p.width, h: p.height, health: Math.round(p.health ?? 0), medicomps: p.medicomps },
    extraction: s.world.extraction, ritual: s.trophyRitual ? { phase: s.trophyRitual.phase, cue: s.trophyRitual.cueIndex, seq: s.trophyRitual.sequence, status: s.trophyRitual.status } : null,
    extracting: s.trophyExtracting, dropShip: s.dropShip?.phase ?? null, scans: (s.scanNodes ?? []).map((n) => !!n.scanned),
    completed: [...(s.completedObjectives ?? [])], kills: s.kills,
    honorEvents: (s.honorEvents ?? []).map((e) => ({ id: e.id, kind: e.kind, value: e.value })) };
});
const RITE_KEYS = { left: "ArrowLeft", right: "ArrowRight", melee: "KeyJ", interact: "KeyE" };
const place = (page, fn, arg) => page.evaluate(fn, arg);

/**
 * Staged victory of a HuntCanvas level, steps named in `log` (array of strings pushed as they happen):
 *  V1 hunter placed beside each wristcomp trace node, scan by a real V press;
 *  V2 target activated and set to 1 HP, hunter placed beside it; kill by real J presses;
 *  V3 E pressed beside the body until the trophy rite starts; rite by real key presses read from the shown sequence;
 *  V4 hunter placed on the extraction beacon (the drop ship boards on its own). Ends when `done()` is true.
 */
export async function stageHuntVictory(page, { done, log, onStep = async () => {}, maxMs = 150000 }) {
  const live = until(maxMs); const press = (key) => page.keyboard.press(key);
  const nodes = await place(page, () => (document.querySelector("canvas.hunt-canvas").__huntQaState.scanNodes ?? []).map((n) => ({ id: n.id, x: n.x, y: n.y })));
  log.push(`V1 hunter placed beside each of the ${nodes.length} trace nodes; scans by real V presses`);
  for (const [index, node] of nodes.entries()) {
    for (const go = until(15000); go() && live();) {
      const v = await peek(page); if (!v || v.scans[index]) break;
      await place(page, (n) => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, p = s.player; p.x = n.x - p.width / 2; p.vx = 0; if ("velocityX" in p) p.velocityX = 0; }, node);
      await press("KeyV"); await page.waitForTimeout(700);
    }
  }
  await onStep("scanned", await peek(page));
  log.push("V2 target activated, hunter placed beside it; target studied by real V presses, then set to 1 HP; kill by real J presses");
  for (const go = until(12000); go() && live();) {
    const v = await peek(page); if (!v?.boss || v.boss.scanned || !v.boss.alive) break;
    await place(page, () => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, b = s.boss, p = s.player;
      b.active = true; p.x = b.x - p.width - 60; p.y = b.y + b.height - p.height; p.vx = 0; if ("velocityX" in p) p.velocityX = 0; if ("facing" in p) p.facing = 1; });
    await press("KeyV"); await page.waitForTimeout(700);
  }
  for (; live();) {
    const v = await peek(page); if (!v || !v.boss?.alive || v.phase === "trophy" || v.phase === "extraction") break;
    await place(page, () => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, b = s.boss, p = s.player;
      b.active = true; if (b.health > 1) b.health = 1; p.x = b.x - p.width - 14; p.y = b.y + b.height - p.height; p.vx = 0; p.vy = 0;
      if ("velocityX" in p) p.velocityX = 0; if ("facing" in p) p.facing = 1; });
    await press("KeyJ"); await page.waitForTimeout(150);
  }
  await onStep("target-down", await peek(page));
  // Host-mission purge (volcanic hosts): three consoles to neutralise with E before the trophy.
  for (const go = until(40000); go() && live();) {
    const next = await place(page, () => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, m = s.bossMechanics;
      if (!m || m.purgeSeconds === null || m.purgeSeconds === undefined || m.purgeResolved) return null;
      const node = s.purgeConsoleNodes.find((item) => !item.recovered); if (!node) return null;
      const p = s.player; p.x = node.x - p.width / 2; p.y = node.y - p.height / 2; p.vx = 0; if ("velocityX" in p) p.velocityX = 0; return node.id; });
    if (!next) break;
    if (!log.some((line) => line.startsWith("V2b"))) log.push("V2b purge: hunter placed on each purge console; neutralised by real E presses");
    await press("KeyE"); await page.waitForTimeout(500);
  }
  log.push("V3 E pressed beside the body; trophy rite played by real key presses (sequence read from the live state)");
  for (; live();) {
    const v = await peek(page); if (!v || v.extracting || v.ritual || v.phase === "extraction" || v.phase === "finished") break;
    await place(page, () => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, b = s.boss, p = s.player;
      if (Math.abs(p.x + p.width / 2 - (b.x + b.width / 2)) > 60) { p.x = b.x + b.width / 2 - p.width / 2 - 30; p.y = b.y + b.height - p.height; } });
    await press("KeyE"); await page.waitForTimeout(150);
  }
  let lastCue = -1, riteShown = false;
  for (; live();) {
    const v = await peek(page); if (!v || v.phase === "extraction" || v.phase === "finished") break;
    if (v.ritual?.status === "failed") { log.push("V3 rite failed"); break; }
    if (v.ritual && v.ritual.phase === "cue" && v.ritual.status === "active" && v.ritual.cue !== lastCue) {
      if (!riteShown) { riteShown = true; await onStep("rite", v); }
      await press(RITE_KEYS[v.ritual.seq[v.ritual.cue]]); lastCue = v.ritual.cue;
    } else if (!v.ritual && !v.extracting) await press("KeyE");
    await page.waitForTimeout(80);
  }
  await onStep("extraction", await peek(page));
  log.push("V4 hunter placed on the extraction beacon; E pressed; the drop ship boards on its own");
  for (let i = 0; live(); i++) {
    if (await done()) return { ok: true, last: await peek(page).catch(() => null) };
    if (i % 8 === 0) await place(page, () => { const s = document.querySelector("canvas.hunt-canvas")?.__huntQaState; if (!s) return; const p = s.player, e = s.world.extraction;
      p.x = e.x - p.width / 2; p.y = (e.y ?? p.y) - p.height - 20; p.vx = 0; if ("velocityX" in p) p.velocityX = 0; }).catch(() => {});
    await press("KeyE").catch(() => {}); await page.waitForTimeout(400);
  }
  return { ok: await done(), last: await peek(page).catch(() => null) };
}

/**
 * Staged defeat: D1 medicomps emptied and second wind spent, hunter set to 1 HP and placed beside the activated target;
 * the target's own attack ends the hunt (phase « dead »). Then the real « Rapport d’échec » button of the death dialog.
 */
export async function stageHuntDefeat(page, { log, maxMs = 90000 }) {
  log.push("D1 medicomps emptied and second wind marked used, hunter set to 1 HP beside the activated target; the target's own blows end the hunt");
  for (const live = until(maxMs); live();) {
    const v = await peek(page); if (!v || v.phase === "dead") break;
    await place(page, () => { const s = document.querySelector("canvas.hunt-canvas").__huntQaState, b = s.boss, p = s.player;
      s.secondWindUsed = true; p.medicomps = 0; b.active = true; if (p.health > 1) p.health = 1; p.invulnerability = 0;
      if (Math.abs(p.x + p.width - b.x) > 30) { p.x = b.x - p.width + 4; p.y = b.y + b.height - p.height; p.vx = 0; } });
    await page.waitForTimeout(400);
  }
  const v = await peek(page); log.push(`D1 phase reached: ${v?.phase}`);
  const failure = page.getByRole("button", { name: "Rapport d’échec", exact: true });
  await failure.waitFor({ timeout: 30000 }); return { phase: v?.phase, failure };
}
