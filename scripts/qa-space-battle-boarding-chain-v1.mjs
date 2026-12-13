/**
 * Browser QA — the chain written on 2026-12-05, played end to end in Chromium:
 *   chain   : ClanShipSpaceEncounter « Piloter soi-même » → piloted space battle (real keyboard)
 *             → boarding hand-off → on-foot boarding in the hunt runtime (real keyboard) → victory
 *             → the outcome returns to the encounter's order table.
 *   field   : ClanWarFieldActionV1 (assault) « Mener soi-même » → victory → onComplete.
 *   gamepad : the piloted battle driven through a MOCKED `navigator.getGamepads` (no real device).
 *
 * Fixture: tests/browser/space-battle-boarding-chain-v1.fixture.tsx (esbuild bundle, local server).
 * Evidence: production/qa/evidence/space-battle-boarding-chain-v1-20261205/ (PNG at DPR 2, report-<scenario>.json).
 *
 * How the script plays (stated plainly, nothing is patched in the game):
 *  - Every input is a real Playwright keyboard event (or a click on a real button). No `pilotAssist`.
 *  - The script "sees" through React state: the battle simulation state and the hunt HUD snapshot
 *    (position, health, objective text, wristcomp contacts, rite glyph) are read from the fiber tree.
 *    A read-only HuntCanvas QA observation also tracks physical return to the insertion airlock.
 *    No actor or outcome is injected. Level geometry comes from the same generators the game calls.
 *  - Difficulty is the player's own setting (`save.settings.difficultyId`), default here: young-blood.
 *    Override with QA_DIFFICULTY=hunter|elite|elder.
 *
 * Usage: node scripts/qa-space-battle-boarding-chain-v1.mjs            (all three scenarios, in sequence)
 *        QA_ONLY=chain|field|gamepad node scripts/qa-space-battle-boarding-chain-v1.mjs
 *        QA_SEED=1 QA_FIELD_SEED=7 QA_DIFFICULTY=young-blood QA_HUNT_MS=900000
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build } from "esbuild";
import { completeBoardingAttack } from "./helpers/clan-space-boarding.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = resolve(root, "public");
const out = resolve(root, "production/qa/evidence/space-battle-boarding-chain-v1-20261205");
const only = process.env.QA_ONLY ?? "";
const difficulty = process.env.QA_DIFFICULTY ?? "young-blood";
const battleSeed = Number(process.env.QA_SEED ?? 1);
const fieldSeed = Number(process.env.QA_FIELD_SEED ?? 7);
const huntMs = Number(process.env.QA_HUNT_MS ?? 900000);
const say = (...parts) => console.log(new Date().toISOString().slice(11, 19), ...parts);

// --- bundle + static server (same technique as scripts/qa-ship-boarding-v1.mjs) ---------------
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/space-battle-boarding-chain-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "chain-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents;
assert.ok(js && css, "fixture bundle");
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chaîne combat spatial → abordage V1</title><style>html,body,#root{min-height:100%}body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/chain-v1.css"></head><body><div id="root"></div><script src="/chain-v1.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/chain-v1.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/chain-v1.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });

// --- read-only observation of React state -----------------------------------------------------
/** In-page: first hook state / ref (anywhere in the tree) matching a predicate. Read-only. */
const installObserver = () => {
  /** `rank` given: the best-ranked match of the whole tree (several hooks may hold successive states). */
  window.__qaFind = (matches, rank) => {
    let best = null;
    const found = (value) => { if (!rank) return true; if (!best || rank(value) > rank(best)) best = value; return false; };
    const rootElement = document.getElementById("root");
    const key = Object.keys(rootElement).find((name) => name.startsWith("__reactContainer$"));
    const stack = [rootElement[key]]; const seen = new Set();
    while (stack.length) {
      const fiber = stack.pop();
      if (!fiber || seen.has(fiber)) continue;
      seen.add(fiber);
      let hook = fiber.memoizedState, guard = 0;
      while (hook && typeof hook === "object" && guard++ < 400) {
        const value = hook.memoizedState;
        try {
          if (value && typeof value === "object") {
            if (matches(value) && found(value)) return value;
            if (value.current && typeof value.current === "object" && matches(value.current) && found(value.current)) return value.current;
          }
        } catch { /* foreign object */ }
        hook = hook.next;
      }
      if (fiber.child) stack.push(fiber.child);
      if (fiber.sibling) stack.push(fiber.sibling);
    }
    return best;
  };
};
/** MOCKED gamepad (gamepad scenario only): a standard-mapping pad whose state the script sets. */
const installMockPad = () => {
  const pad = { axes: [0, 0, 0, 0], pressed: Array.from({ length: 17 }, () => false) };
  window.__qaPad = pad;
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [{
    id: "QA mocked pad (not a device)", index: 0, connected: true, mapping: "standard", timestamp: performance.now(),
    axes: [...pad.axes], buttons: pad.pressed.map((pressed) => ({ pressed, touched: pressed, value: pressed ? 1 : 0 })),
  }, null, null, null] });
};
const readBattle = (page) => page.evaluate(() => {
  const s = window.__qaFind((v) => v.player && v.enemy && v.scan && v.grapple && typeof v.tick === "number", (v) => v.tick);
  if (!s) return null;
  const p = s.player, e = s.enemy;
  return { time: s.time, outcome: s.outcome, px: p.x, py: p.y, pa: p.angle, pvx: p.vx, pvy: p.vy, hull: p.hull, shield: p.shield, energy: p.energy, cloaked: p.cloaked,
    ex: e.x, ey: e.y, evx: e.vx, evy: e.vy, eHull: e.hull, eShield: e.shield, eState: e.state, cls: e.classId, scan: s.scan.level, gp: s.grapple.player, ge: s.grapple.enemy, marks: s.marks.length };
});
const readHud = (page) => page.evaluate(() => {
  const u = window.__qaFind((v) => typeof v.playerX === "number" && typeof v.objective === "string");
  if (!u) return null;
  return { x: u.playerX, y: u.playerY, phase: u.phase, paused: u.paused, health: u.health, maxHealth: u.maxHealth, energy: u.energy,
    medicomps: u.medicomps, treating: !!u.medicompTreatment, interrupted: !!u.medicompTreatment?.interrupted,
    cue: u.trophyCue, cueIndex: u.trophyCueIndex, mistakes: u.trophyMistakes, ship: u.dropShipPhase,
    objective: u.objective, detail: u.objectiveDetail, kills: u.kills, scans: u.scans, honor: u.honor,
    bossHealth: u.bossHealth, bossMax: u.bossMaxHealth, bossName: u.bossName, message: u.message, elapsed: u.elapsed,
    contacts: (u.wristcomp?.journal ?? []).filter((entry) => entry.kind === "contact").map((entry) => ({ x: entry.x, y: entry.y, at: entry.observedAt, label: entry.label })) };
});

// --- helm: piloted battle with real keys ---------------------------------------------------------
/** Scan (R), close in (W / A / D), break the shields (F lances, Space plasma), then hold the grapple (G). */
async function flyToBoarding(page, { maxMs = 300000, onMoment } = {}) {
  const held = new Set();
  const hold = async (code, on) => {
    if (on && !held.has(code)) { held.add(code); await page.keyboard.down(code); }
    else if (!on && held.has(code)) { held.delete(code); await page.keyboard.up(code); }
  };
  const started = Date.now(); let lastSay = 0; const seen = new Set(); const keysUsed = new Set();
  for (;;) {
    const s = await readBattle(page);
    if (!s) { await page.waitForTimeout(50); continue; }
    if (s.outcome || Date.now() - started > maxMs) { for (const code of [...held]) await hold(code, false); return { ...s, keysUsed: [...keysUsed].sort() }; }
    const dx = s.ex - s.px, dy = s.ey - s.py, d = Math.hypot(dx, dy);
    const ax = dx + (s.evx - s.pvx) * 0.3, ay = dy + (s.evy - s.pvy) * 0.3;
    const bearing = Math.atan2(ay, ax) - s.pa, off = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    const ready = s.eShield <= 0 && s.scan >= 2, live = s.eState !== "disabled" && s.eState !== "destroyed";
    const want = {
      KeyD: off > 0.1, KeyA: off < -0.1, KeyW: Math.abs(off) < 1.1 && d > (ready ? 95 : 150), KeyS: d < 70,
      KeyR: s.scan < 2 && d <= 640, KeyF: live && s.eShield > 0 && d < 200 && Math.abs(off) < 0.4,
      Space: live && s.eShield > 0 && d >= 200 && d < 560 && Math.abs(off) < 0.09 && s.scan >= 2 && s.energy > 45,
      KeyG: ready && d <= 150,
    };
    for (const [code, on] of Object.entries(want)) { if (on) keysUsed.add(code); await hold(code, on); }
    for (const [key, when] of [["scan", s.scan < 2 && d <= 640 && s.time > 1.5], ["lance", live && s.eShield > 0 && d < 200 && s.scan >= 1], ["grapple", s.gp > 1.2]]) {
      if (when && !seen.has(key)) { seen.add(key); if (onMoment) await onMoment(key, s); }
    }
    if (Date.now() - lastSay > 6000) { lastSay = Date.now(); say(`  battle t=${s.time.toFixed(0)}s d=${d.toFixed(0)} hull=${s.hull.toFixed(0)} shield=${s.shield.toFixed(0)} | ${s.cls} ${s.eState} hull=${s.eHull.toFixed(0)} shield=${s.eShield.toFixed(0)} scan=${s.scan} grapple=${s.gp.toFixed(1)}/${s.ge.toFixed(1)}`); }
    await page.waitForTimeout(25);
  }
}

// --- hunter: on-foot level with real keys ---------------------------------------------------------
/**
 * Plays a HuntCanvas custom level to its end: scans (V), recoveries / consoles (E), melee (J) and
 * plasma (K) on wristcomp contacts, medicomp (H), trophy rite (Q / D / J / E on the shown glyph),
 * extraction (E at the beacon). Default bindings of systems/controlBindings.ts (AZERTY positions).
 */
async function playHunt(page, level, { done, maxMs, onPhase, onMoment }) {
  const w = level.world;
  const scanCount = Math.max(1, level.objectives.find((objective) => objective.kind === "scan")?.targetCount ?? 3);
  const scanFrom = w.width * 0.11, scanTo = w.width * 0.37;
  const scanXs = Array.from({ length: scanCount }, (_, i) => (scanCount === 1 ? (scanFrom + scanTo) / 2 : scanFrom + (scanTo - scanFrom) * i / (scanCount - 1)));
  const consoleXs = [0.2, 0.5, 0.8].map((k) => w.bossArena.x + w.bossArena.width * k);
  const arenaEnds = [w.bossArena.x + w.bossArena.width - 90, w.bossArena.x + 90];
  const garrisonEnds = [w.bossArena.x - 220, w.spawn.x + 200];
  const held = new Set(); const keysUsed = new Set();
  const hold = async (code, on) => {
    if (on && !held.has(code)) { held.add(code); keysUsed.add(code); await page.keyboard.down(code); }
    else if (!on && held.has(code)) { held.delete(code); await page.keyboard.up(code); }
  };
  const move = async (dir) => { await hold("KeyD", dir > 0); await hold("KeyQ", dir < 0); };
  const releaseAll = async () => { for (const code of [...held]) await hold(code, false); };
  const tap = async (code, ms = 40) => { keysUsed.add(code); await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };
  const started = Date.now(); const timeline = []; const moments = new Set();
  const moment = async (name, hud) => { if (!moments.has(name)) { moments.add(name); if (onMoment) await onMoment(name, hud); } };
  let lastScan = 0, lastJump = 0, lastSay = 0, lastX = null, stuckSince = Date.now(), retries = 0, facing = 1, lastHeal = 0, lastCueIndex = -1, cueAt = 0,
    bossSeen = null, bossHitX = null, lastBossHealth = null, lastE = 0, lastStrike = 0, lastPhase = "", patrol = 0, arenaPatrol = 0,
    consoleIndex = null, consolesDone = 0, consoleArrived = 0, corpseTry = 0, corpseArrived = 0, last = null, ritePresses = 0;
  const consolesVisited = new Set();
  for (;;) {
    const now = Date.now();
    if (await done()) { await releaseAll(); return { ok: true, timeline, retries, keysUsed: [...keysUsed].sort(), ritePresses, last }; }
    if (now - started > maxMs) { await releaseAll(); return { ok: false, reason: "timeout", timeline, retries, keysUsed: [...keysUsed].sort(), ritePresses, last }; }
    const u = await readHud(page);
    if (!u) { await page.waitForTimeout(100); continue; }
    last = { phase: u.phase, x: Math.round(u.x), health: Math.round(u.health), kills: u.kills, scans: u.scans, bossHealth: Math.round(u.bossHealth), objective: u.objective, detail: u.detail, message: u.message };
    if (u.phase !== lastPhase) {
      timeline.push({ atSeconds: Math.round((now - started) / 1000), ...last });
      say(`  hunt phase → ${u.phase} at x=${Math.round(u.x)} (${u.objective})`);
      lastPhase = u.phase;
      if (onPhase) await onPhase(u.phase, u);
    }
    if (now - lastSay > 10000) { lastSay = now; say(`  hunt t=${Math.round((now - started) / 1000)}s ${u.phase} x=${Math.round(u.x)} hp=${Math.round(u.health)}/${u.maxHealth} kills=${u.kills} boss=${Math.round(u.bossHealth)}/${u.bossMax} | ${u.objective} | ${u.detail}`); }
    if (u.phase === "dead") {
      await releaseAll();
      const retry = page.getByRole("button", { name: /réessayer|reprendre|relancer|relais/i }).first();
      if (retries < 3 && await retry.isVisible().catch(() => false)) { retries += 1; say(`  hunter down → « ${await retry.innerText()} » (retry ${retries})`); await retry.click(); await page.waitForTimeout(1500); continue; }
      return { ok: false, reason: "dead", buttons: await page.getByRole("button").allInnerTexts(), timeline, retries, keysUsed: [...keysUsed].sort(), ritePresses, last };
    }
    if (u.paused) { await releaseAll(); await page.waitForTimeout(200); continue; }
    // Trophy rite: press the glyph shown, inside its timing window (0.18 s – 0.84 s after it appears).
    if (u.cue) {
      await move(0);
      if (u.cueIndex !== lastCueIndex) { lastCueIndex = u.cueIndex; cueAt = now; }
      if (now - cueAt >= 330) { await tap({ left: "KeyQ", right: "KeyD", melee: "KeyJ", interact: "KeyE" }[u.cue]); ritePresses += 1; cueAt = now + 400; await moment("rite", u); }
      await page.waitForTimeout(30); continue;
    }
    lastCueIndex = -1;
    if (u.health < u.maxHealth * 0.5 && u.medicomps > 0 && (!u.treating || u.interrupted) && now - lastHeal > 3500) { lastHeal = now; await tap("KeyH"); }
    const boss = u.contacts.find((contact) => u.bossName && contact.label === u.bossName);
    if (boss && u.phase === "target") bossSeen = boss.x;
    if (lastBossHealth !== null && u.bossHealth < lastBossHealth && u.bossHealth > 0) { bossHitX = u.x + facing * 60; await moment("boss-fight", u); }
    lastBossHealth = u.bossHealth;
    let target = null, wantScan = false, pressE = false;
    const purge = /^(\d+) s — (\d+)\/3 consoles/.exec(u.detail);
    if (purge) {
      // Host-mission purge (45 s countdown): three consoles drawn on the arena floor, E within reach of each.
      if (consoleIndex === null) consoleIndex = consoleXs.reduce((best, x, i) => (Math.abs(x - u.x) < Math.abs(consoleXs[best] - u.x) ? i : best), 0);
      const next = () => { const left = [0, 1, 2].filter((i) => !consolesVisited.has(i)); if (!left.length) { consolesVisited.clear(); return (consoleIndex + 1) % 3; } return left.sort((a, b) => Math.abs(consoleXs[a] - u.x) - Math.abs(consoleXs[b] - u.x))[0]; };
      if (Number(purge[2]) !== consolesDone) { consolesDone = Number(purge[2]); consolesVisited.add(consoleIndex); consoleIndex = next(); consoleArrived = 0; }
      target = consoleXs[consoleIndex]; pressE = Math.abs(u.x - target) < 90;
      if (pressE) { consoleArrived ||= now; if (now - consoleArrived > 2500) { consolesVisited.add(consoleIndex); consoleIndex = next(); consoleArrived = 0; } }
      await moment("purge", u);
    } else if (u.phase === "tracking") {
      const read = Number(/^(\d+)\//.exec(u.detail)?.[1] ?? 0);
      target = scanXs[Math.min(read, scanXs.length - 1)];
      wantScan = Math.abs(u.x - target) < 120;
    } else if (u.phase === "target") {
      wantScan = true;
      if (/interaction \[E\]/.test(u.detail)) { const ends = [w.bossArena.x - 430, w.width * 0.44]; if (Math.abs(u.x - ends[patrol]) < 60) patrol = 1 - patrol; target = ends[patrol]; pressE = true; }
      else if (/adversaires éliminés/.test(u.detail)) { if (Math.abs(u.x - garrisonEnds[patrol]) < 60) patrol = 1 - patrol; target = garrisonEnds[patrol]; }
      else { if (Math.abs(u.x - arenaEnds[arenaPatrol]) < 60) arenaPatrol = 1 - arenaPatrol; target = arenaEnds[arenaPatrol]; }
    } else if (u.phase === "trophy") {
      // Walk to where the target fell (last wristcomp fix, last blow), then sweep the arena floor.
      const spots = [bossSeen, bossHitX, ...[0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95].map((k) => w.bossArena.x + w.bossArena.width * k)].filter((x) => typeof x === "number");
      target = spots[corpseTry % spots.length]; pressE = Math.abs(u.x - target) < 110;
      if (pressE) { corpseArrived ||= now; if (now - corpseArrived > 2600) { corpseTry += 1; corpseArrived = 0; } }
    } else if (u.phase === "extraction") { target = w.extraction.x; pressE = Math.abs(u.x - w.extraction.x) < 100; }
    let dir = target === null || Math.abs(target - u.x) < 28 ? 0 : Math.sign(target - u.x);
    // Combat: face the nearest contact the wristcomp fixed in the last 2.5 s, strike in reach, shoot at range.
    const near = u.contacts.filter((contact) => u.elapsed - contact.at < 2.5 && Math.abs(contact.x - u.x) < 520)
      .sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0];
    if (near && (u.phase === "target" || u.phase === "tracking") && !purge) {
      const gap = near.x - u.x, side = Math.sign(gap) || facing;
      dir = Math.abs(gap) > 70 ? side : 0;
      const inReach = Math.abs(gap) < 130, inSight = Math.abs(gap) < 480 && Math.abs(near.y - u.y) < 90 && u.energy > 30;
      if ((inReach && now - lastStrike > 230) || (!inReach && inSight && now - lastStrike > 600)) {
        lastStrike = now;
        if (side !== facing) { await move(side); await page.waitForTimeout(40); facing = side; }
        await tap(inReach ? "KeyJ" : "KeyK");
      }
    }
    if (dir !== 0) facing = dir;
    await move(dir);
    if (wantScan && now - lastScan > 900 && u.energy >= 10) { lastScan = now; await tap("KeyV"); }
    if (pressE && now - lastE > 220) { lastE = now; await tap("KeyE"); }
    // Not advancing while walking: hop (held jump — a tapped jump is cut short).
    if (dir !== 0) {
      if (lastX !== null && Math.abs(u.x - lastX) > 3) stuckSince = now;
      if (now - stuckSince > 500 && now - lastJump > 700) { lastJump = now; await hold("Space", true); await page.waitForTimeout(260); await hold("Space", false); }
    } else stuckSince = now;
    lastX = u.x;
    await page.waitForTimeout(45);
  }
}

// --- scenarios -----------------------------------------------------------------------------------------
async function session(name, { pad = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  const page = await context.newPage(); page.setDefaultTimeout(60000);
  await page.addInitScript(installObserver);
  if (pad) await page.addInitScript(installMockPad);
  const report = { scenario: name, startedAt: new Date().toISOString(), difficulty, checks: [], shots: [], pageErrors: [], notFound: [], observed: {} };
  page.on("pageerror", (error) => report.pageErrors.push(`${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 4).join(" < ").slice(0, 400)}`));
  page.on("response", (response) => { if (response.status() === 404) report.notFound.push(new URL(response.url()).pathname); });
  const check = (label, ok, detail = "") => { report.checks.push({ label, result: ok ? "passed" : "failed", detail: String(detail) }); say(`  [${ok ? "passed" : "FAILED"}] ${label}${detail ? ` — ${detail}` : ""}`); };
  const notAttempted = (label, why) => { report.checks.push({ label, result: "not attempted", detail: why }); say(`  [not attempted] ${label} — ${why}`); };
  const shot = async (step, what) => {
    // In the hunt the HUD stacks above the playfield: bring the canvas into view first.
    await page.evaluate(() => document.querySelector(".hunt-screen canvas")?.scrollIntoView({ block: "center" })).catch(() => {});
    const file = `${name}-${step}.png`;
    await page.screenshot({ path: resolve(out, file) });
    report.shots.push({ file, what });
  };
  const close = async () => {
    report.finishedAt = new Date().toISOString();
    report.notFound = [...new Set(report.notFound)];
    await writeFile(resolve(out, `report-${name}.json`), JSON.stringify(report, null, 2));
    await context.close();
    return report;
  };
  return { page, report, check, notAttempted, shot, close };
}
const huntShots = (shot, prefix) => ({
  onPhase: async (phase) => {
    if (phase === "target") await shot(`${prefix}-phase-target`, "Traces lues : phase « cible » (objectifs intermédiaires, contacts)");
    if (phase === "trophy") await shot(`${prefix}-phase-trophy`, "Cible vaincue : phase « trophée »");
    if (phase === "extraction") await shot(`${prefix}-phase-extraction`, "Trophée revendiqué : phase « extraction »");
  },
  onMoment: async (name) => {
    if (name === "boss-fight") await shot(`${prefix}-boss-fight`, "Premier coup porté à la cible");
    if (name === "purge") await shot(`${prefix}-purge-consoles`, "Purge de l’arène : consoles à neutraliser");
    if (name === "rite") await shot(`${prefix}-trophy-rite`, "Rite du trophée : glyphe affiché");
  },
});

async function chainScenario() {
  const { page, report, check, notAttempted, shot, close } = await session("chain");
  try {
    await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true; });
    await page.goto(`http://127.0.0.1:${port}/?view=chain&kind=interception&seed=${battleSeed}&difficulty=${difficulty}`, { waitUntil: "domcontentloaded" });
    const table = page.locator("main[data-qa-status]");
    const pilot = page.locator('[data-clan-space-mode-choice="pilot"]');
    await pilot.waitFor();
    check("order table offers « Piloter soi-même » and « Commander »", await pilot.isEnabled() && await page.locator('[data-clan-space-mode-choice="command"]').isEnabled() && await page.locator("[data-clan-space-order]").count() > 0);
    await shot("01-table-choice", "Table d’ordres : « Piloter soi-même » / « Commander »");
    await pilot.click();
    await page.locator("[data-space-battle-start]").waitFor();
    check("« Piloter soi-même » opens the battle briefing", await page.locator('[data-clan-space-mode="pilot"]').count() === 1 && await table.getAttribute("data-qa-piloting") === "true");
    await shot("02-battle-briefing", "Briefing du combat piloté");
    await page.locator("[data-space-battle-start]").click();
    await page.locator('[data-testid="clan-ship-space-battle-v1"][data-stage="play"]').waitFor();
    const battle = await flyToBoarding(page, { onMoment: async (name) => shot({ scan: "03-battle-scan", lance: "04-battle-lances", grapple: "05-battle-grapple" }[name],
      { scan: "Combat : analyse du contact (R)", lance: "Combat : lances à courte portée (F)", grapple: "Combat : grappin en prise (G)" }[name]) });
    report.observed.battle = { outcome: battle.outcome, enemyClass: battle.cls, seconds: Math.round(battle.time), hullLeft: Math.round(battle.hull), dishonour: battle.marks, keysUsed: battle.keysUsed };
    const boarding = battle.outcome === "boarding-attack" || battle.outcome === "boarding-defence";
    check("piloted battle (real keyboard) ends in a boarding result", boarding, `outcome=${battle.outcome}, ${battle.cls}, ${Math.round(battle.time)} s, hull ${Math.round(battle.hull)}, keys ${battle.keysUsed.join(" ")}`);
    await page.locator('[data-testid="clan-ship-space-battle-v1"][data-stage="debrief"]').waitFor();
    await page.waitForTimeout(300);
    await shot("06-battle-debrief", "Compte rendu du combat");
    if (!boarding) {
      for (const label of ["boarding hand-off mounts", "on-foot boarding is won with real keyboard input", "boarding outcome returns to the encounter"]) notAttempted(label, `the battle ended in ${battle.outcome}`);
      return await close();
    }
    await page.locator("[data-space-battle-finish]").click();
    const handoff = page.locator("[data-clan-space-boarding]");
    await handoff.waitFor();
    const direction = await handoff.getAttribute("data-clan-space-boarding");
    const briefing = page.locator('[data-ship-boarding-v1="briefing"]');
    await briefing.waitFor();
    const levelId = await briefing.getAttribute("data-level-id");
    const level = await page.evaluate(([dir, cls, seed]) => window.__chainQa.levelForBoarding(dir, cls, seed), [direction, battle.cls, battleSeed]);
    check("boarding hand-off mounts the briefing of the matching ship", direction === (battle.outcome === "boarding-attack" ? "attack" : "defence") && levelId === level.id, `direction=${direction}, level=${levelId}`);
    report.observed.boarding = { direction, levelId, objectives: level.objectives, width: level.world.width };
    await page.waitForTimeout(400);
    await shot("07-boarding-briefing", "Passage de relais : briefing de l’abordage à pied");
    await page.locator("[data-ship-boarding-start]").click();
    await page.locator('[data-ship-boarding-v1="hunt"] [data-hunt-native-x]').waitFor();
    await page.waitForTimeout(1500);
    const begin = page.getByRole("button", { name: "Commencer la chasse" });
    const canvas = await handoff.locator("canvas.hunt-canvas").elementHandle();
    await begin.waitFor({ timeout: 120000 });
    await shot("08-boarding-opening", "Ouverture de la mission d’abordage");
    await begin.click();
    await page.waitForFunction(node => node.__huntQaState?.elapsed > 0, canvas);
    await handoff.locator("[data-hunt-native-x]").focus();
    await shot("09-boarding-insertion", "Abordage : insertion dans la coque");
    // A successful attack pauses for a disposition before the physical return.
    // Defence settles immediately on the defended hunter's deck.
    const done = async () => (await handoff.locator('[data-ship-boarding-v1="decision"], [data-ship-boarding-v1="debrief"]').count()) > 0;
    const hunt = await playHunt(page, level, { maxMs: huntMs, done, ...huntShots(shot, "10-boarding") });
    report.observed.boardingHunt = hunt;
    if (hunt.ok && direction === "attack" && await handoff.locator('[data-ship-boarding-v1="decision"]').count()) {
      const unchanged = async () => {
        assert.equal(await table.getAttribute("data-qa-status"), "active");
        assert.equal(await table.getAttribute("data-qa-piloting"), "true");
        assert.equal(await page.evaluate(() => window.__chainQa.commands.length), 0,
          "No order can be submitted before the boarding report is confirmed");
      };
      await shot("10-boarding-decision", "Passerelle tenue, sort de la coque à décider");
      const { journey } = await completeBoardingAttack({ page, scene: handoff, canvas, unchanged });
      report.observed.boardingReturn = journey;
      check("the same canvas reaches the airlock before the report", journey.phases.some(item => item.phase === "return"));
    } else await canvas.dispose();
    if (!hunt.ok) await shot("11-boarding-stopped", `Abordage arrêté : ${hunt.reason}`);
    const debriefOutcome = hunt.ok ? await page.locator("[data-ship-boarding-v1]").getAttribute("data-outcome") : null;
    const won = debriefOutcome === "captured" || debriefOutcome === "repelled";
    check("on-foot boarding is won with real keyboard input", won, hunt.ok ? `debrief=${debriefOutcome}, retries=${hunt.retries}, keys ${hunt.keysUsed.join(" ")}` : `stopped: ${hunt.reason}; last ${JSON.stringify(hunt.last)}`);
    if (!hunt.ok) { notAttempted("boarding outcome returns to the encounter", "the boarding did not reach its debrief"); return await close(); }
    await page.waitForTimeout(400);
    await shot("12-boarding-debrief", "Rapport de bord de l’abordage");
    await page.locator("[data-ship-boarding-continue]").click();
    await handoff.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.querySelector("main[data-qa-status]")?.getAttribute("data-qa-status") !== "active", null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(500);
    const log = await page.evaluate(() => ({ commands: window.__chainQa.commands, piloting: window.__chainQa.piloting, status: window.__chainQa.status, history: window.__chainQa.history }));
    const status = await table.getAttribute("data-qa-status");
    const liveReport = await page.locator("[data-clan-space-report]").innerText().catch(() => "");
    report.observed.encounter = { status, history: log.history, commands: log.commands, piloting: log.piloting, liveReport };
    const expected = won ? "victory" : debriefOutcome === "withdrawn" ? "withdrawn" : "defeat";
    check("boarding outcome returns to the encounter (onBattleComplete → order journal)", status === expected && log.commands.length > 0 && log.commands.every((command) => command.accepted),
      `encounter status=${status} (expected ${expected}), orders=${log.commands.map((command) => command.type).join(">")}`);
    check("piloting flag is released after the chain", log.piloting.at(-1) === false && await page.locator('[data-testid="clan-ship-space-battle-v1"]').count() === 0, `onPilotingChange=${JSON.stringify(log.piloting)}`);
    await shot("13-table-resolved", "Retour à la table : opération close");
  } catch (error) {
    check("chain scenario ran to its end", false, error?.stack ?? error);
    await shot("99-error", "État de la page au moment de l’erreur").catch(() => {});
  }
  return await close();
}

async function fieldScenario() {
  const { page, report, check, notAttempted, shot, close } = await session("field");
  const mission = { kind: "assault", seed: fieldSeed, biome: "volcanic", region: "Crête des Cendres", clan: "Korthas" };
  try {
    const query = new URLSearchParams({ view: "field", difficulty, ...Object.fromEntries(Object.entries(mission).map(([key, value]) => [key, String(value)])) });
    await page.goto(`http://127.0.0.1:${port}/?${query}`, { waitUntil: "domcontentloaded" });
    const slate = page.locator('[data-field-action="assault"][data-field-action-stage="briefing"]');
    await slate.waitFor();
    const levelId = await slate.getAttribute("data-field-action-level");
    const level = await page.evaluate((m) => window.__chainQa.levelForField(m.kind, m.seed, m.clan, m.region, m.biome), mission);
    check("assault briefing shows the generated level", levelId === level.id, `level=${levelId}`);
    report.observed.mission = { ...mission, levelId, objectives: level.objectives, width: level.world.width };
    await page.waitForTimeout(400);
    await shot("01-briefing", "Mandat d’assaut : ardoise de briefing");
    await page.locator("[data-field-action-launch]").click();
    await page.locator("[data-hunt-native-x]").first().waitFor();
    await page.waitForTimeout(1500);
    const begin = page.getByRole("button", { name: "Commencer la chasse" });
    if (await begin.isVisible().catch(() => false)) { await shot("02-opening", "Ouverture de la mission"); await begin.click(); }
    await page.waitForTimeout(1200);
    await shot("03-insertion", "Assaut : insertion");
    const hunt = await playHunt(page, level, { maxMs: huntMs, done: async () => (await page.locator('[data-field-action-stage="debrief"]').count()) > 0, ...huntShots(shot, "04-assault") });
    report.observed.hunt = hunt;
    if (!hunt.ok) await shot("05-stopped", `Assaut arrêté : ${hunt.reason}`);
    const debriefOutcome = hunt.ok ? await page.locator("[data-field-action-outcome]").getAttribute("data-field-action-outcome") : null;
    check("assault is won with real keyboard input", debriefOutcome === "victory", hunt.ok ? `debrief=${debriefOutcome}, retries=${hunt.retries}, keys ${hunt.keysUsed.join(" ")}` : `stopped: ${hunt.reason}; last ${JSON.stringify(hunt.last)}`);
    if (!hunt.ok) { notAttempted("onComplete receives the victory", "the mission did not reach its debrief"); return await close(); }
    await page.waitForTimeout(400);
    await shot("06-debrief", "Compte rendu du mandat");
    await page.locator("[data-field-action-acknowledge]").click();
    await page.locator("[data-fixture-done]").waitFor();
    const payloads = await page.evaluate(() => window.__chainQa.field);
    report.observed.onComplete = payloads;
    check("onComplete fires once with outcome victory", payloads.length === 1 && payloads[0]?.outcome === "victory", JSON.stringify(payloads));
    check("onComplete payload carries a numeric `dishonour`", typeof payloads[0]?.dishonour === "number", JSON.stringify(payloads[0]));
    await shot("07-recorded", "Retour à la table de guerre (hôte de recette)");
  } catch (error) {
    check("field scenario ran to its end", false, error?.stack ?? error);
    await shot("99-error", "État de la page au moment de l’erreur").catch(() => {});
  }
  return await close();
}

async function gamepadScenario() {
  const { page, report, check, shot, close } = await session("gamepad", { pad: true });
  report.observed.note = "MOCKED pad: navigator.getGamepads is replaced in the page; no physical or virtual device is involved.";
  const pad = (change) => page.evaluate((next) => { for (const [index, value] of Object.entries(next.buttons ?? {})) window.__qaPad.pressed[index] = value; if (next.axes) window.__qaPad.axes = next.axes; }, change);
  try {
    await page.goto(`http://127.0.0.1:${port}/?view=chain&kind=interception&seed=${battleSeed}&difficulty=${difficulty}`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-clan-space-mode-choice="pilot"]').click();
    await page.locator("[data-space-battle-start]").click();
    const battle = page.locator('[data-testid="clan-ship-space-battle-v1"]');
    await battle.and(page.locator('[data-stage="play"]')).waitFor();
    const before = await readBattle(page);
    // RT (7) thrust + Y (3) scan, 5 s.
    await pad({ buttons: { 7: true, 3: true } });
    await page.waitForTimeout(5000);
    const mid = await readBattle(page);
    await shot("01-thrust-scan", "Manette simulée : RT (poussée) + Y (analyse)");
    await pad({ buttons: { 7: false, 3: false } });
    const moved = Math.hypot(mid.px - before.px, mid.py - before.py);
    check("mocked pad: RT thrusts the ship", moved > 150, `moved ${moved.toFixed(0)} u in 5 s`);
    check("mocked pad: Y runs the scan", mid.scan >= 1, `scan level ${before.scan} → ${mid.scan}`);
    // Left stick X turns.
    await pad({ axes: [1, 0, 0, 0] }); await page.waitForTimeout(700); await pad({ axes: [0, 0, 0, 0] });
    const turned = await readBattle(page);
    check("mocked pad: left stick turns the ship", Math.abs(turned.pa - mid.pa) > 1, `heading ${mid.pa.toFixed(2)} → ${turned.pa.toFixed(2)} rad`);
    // LB (4) toggles the cloak, once per press.
    await pad({ buttons: { 4: true } }); await page.waitForTimeout(250); await pad({ buttons: { 4: false } }); await page.waitForTimeout(250);
    const cloaked = await readBattle(page);
    check("mocked pad: LB engages the cloak", cloaked.cloaked === true, `cloaked=${cloaked.cloaked}`);
    // Start (9) pauses, once per press.
    await pad({ buttons: { 9: true } }); await page.waitForTimeout(300); await pad({ buttons: { 9: false } });
    const paused = await battle.getAttribute("data-paused");
    const frozenA = await readBattle(page); await page.waitForTimeout(600); const frozenB = await readBattle(page);
    await shot("02-pause", "Manette simulée : Start met en pause");
    check("mocked pad: Start pauses the battle", paused === "true" && frozenA.time === frozenB.time, `data-paused=${paused}, clock ${frozenA.time.toFixed(2)} → ${frozenB.time.toFixed(2)}`);
    await pad({ buttons: { 9: true } }); await page.waitForTimeout(300); await pad({ buttons: { 9: false } }); await page.waitForTimeout(300);
    check("mocked pad: Start resumes the battle", await battle.getAttribute("data-paused") === "false");
    // Back (8) held: retreat jump.
    await pad({ buttons: { 8: true } });
    await page.locator('[data-testid="clan-ship-space-battle-v1"][data-stage="debrief"]').waitFor({ timeout: 20000 });
    await pad({ buttons: { 8: false } });
    const outcome = await battle.getAttribute("data-outcome");
    await page.waitForTimeout(300);
    await shot("03-retreat-debrief", "Manette simulée : Back tenu, saut de repli");
    check("mocked pad: Back held jumps away (retreat)", outcome === "retreat", `outcome=${outcome}`);
    await page.locator("[data-space-battle-finish]").click();
    await page.waitForFunction(() => document.querySelector("main[data-qa-status]")?.getAttribute("data-qa-status") !== "active", null, { timeout: 15000 }).catch(() => {});
    const status = await page.locator("main[data-qa-status]").getAttribute("data-qa-status");
    check("retreat is recorded on the order table as a withdrawal", status === "withdrawn", `encounter status=${status}`);
    report.checks.push({ label: "mocked pad in the on-foot level (HuntCanvas)", result: "not attempted", detail: "only the piloted battle was driven through the mocked pad" });
  } catch (error) {
    check("gamepad scenario ran to its end", false, error?.stack ?? error);
    await shot("99-error", "État de la page au moment de l’erreur").catch(() => {});
  }
  return await close();
}

const reports = [];
try {
  for (const [name, run] of [["gamepad", gamepadScenario], ["chain", chainScenario], ["field", fieldScenario]]) {
    if (only && only !== name) continue;
    say(`scenario ${name} (difficulty ${difficulty})`);
    reports.push(await run());
  }
} finally {
  await browser.close(); server.close();
}
const summary = reports.map((report) => ({ scenario: report.scenario, checks: report.checks.map((item) => `${item.result}: ${item.label}`), pageErrors: report.pageErrors.length, notFound: report.notFound }));
console.log(JSON.stringify(summary, null, 2));
if (reports.some((report) => report.checks.some((item) => item.result === "failed") || report.pageErrors.length)) process.exitCode = 1;
