/**
 * Browser QA for combat route incidents fought at the helm (« Piloter soi-même »):
 * galaxy map → route under way → incident card with its two sourced choices and
 * the pilot option → real-time space battle → (when it ends in a boarding) the
 * on-foot boarding → the incident's sourced choice recorded in the campaign save.
 * Served from an esbuild bundle of tests/browser/space-route-incident-battle-v1.fixture.tsx
 * (real map, route panel, prompt, ClanShipSpaceBattleV1, ShipBoardingV1 and
 * HuntCanvas; GameClient itself is not mounted). The battle is flown with the
 * keyboard, with no scripted helm.
 * Screenshots (DPR 2, six at most): production/qa/evidence/space-route-incident-battle-v1-20261205/.
 * Usage: node scripts/qa-space-route-incident-battle-v1.mjs
 */
import assert from "node:assert/strict";
import {fixtureGlobalCssV94} from './lib/fixture-global-css-v94.mjs';
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
import { playShipAcquisitionV161 } from "../tests/helpers/ship-receipt-v161.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = resolve(root, "public");
const out = resolve(root, "production/qa/evidence/space-route-incident-battle-v1-20261205");

const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const travel = qa.load("app/game/systems/spaceTravelBoardingV1.ts");
const incidents = qa.load("app/game/systems/spaceRouteIncidentBattleV1.ts");

/**
 * Campaign save of a Blooded hunter holding the real ship receipt (V161), one leg
 * short of `incidentId` on a trip that meets no travel contact. The trip is written
 * as the route system would have left it and must pass the save's own inspection.
 */
function campaignBefore(incidentId) {
  for (let index = 0; index < 40; index += 1) {
    const owner = `2026-12-05T11:00:00.${String(index).padStart(3, "0")}Z`;
    for (let sequence = 1; sequence <= 400; sequence += 1) {
      const tripId = routes.spaceTripIdV159(sequence);
      for (const route of routes.SPACE_ROUTES_V159) {
        const drawn = routes.drawSpaceIncidentV159(tripId, route.id);
        if (drawn?.incidentId !== incidentId || travel.drawSpaceTravelContactV1(owner, tripId, route.id)) continue;
        const plain = saves.defaultSave(owner);
        plain.profile.honor = 250; plain.profile.rankId = "blooded";
        const owned = playShipAcquisitionV161(qa, plain);
        const ship = routes.spacePersonalShipV159(owned);
        assert.ok(ship.owned, "the QA save must own its ship");
        const [fromSystemId, toSystemId] = route.systems;
        owned.spaceRoutesV159 = {
          version: 1, ownerCreatedAt: owner, tripSequence: sequence,
          location: { kind: "route", routeId: route.id, fromSystemId, toSystemId }, currentSystemId: fromSystemId,
          trip: { tripId, routeId: route.id, fromSystemId, toSystemId, manifest: { shipId: ship.shipId },
            legsTotal: route.legs, legsDone: drawn.atLeg - 1, incident: { ...drawn, option: null } },
          incidentLog: [], arrivals: [],
        };
        assert.equal(routes.inspectSpaceRoutesV159(owned.spaceRoutesV159, owner).status, "valid");
        return { save: owned, route, atLeg: drawn.atLeg, baseLegs: route.legs };
      }
    }
  }
  throw new Error(`no QA trip meets ${incidentId}`);
}

const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/space-route-incident-battle-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "space-route-incident-battle-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const moduleCss = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.text;
assert.ok(js && moduleCss);
const globals = fixtureGlobalCssV94(await readFile(resolve(root, "app/globals.css"), "utf8"));
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Incidents de route pilotés V1</title><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/fixture.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/fixture.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(globals + moduleCss); return; }
  if (pathname === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const path = resolve(publicRoot, pathname.slice(1));
  if (!path.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const report = { startedAt: new Date().toISOString(), viewport: "1440x900 @2x", runs: [], errors: [] };
await mkdir(out, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const hold = async (page, code, ms) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };

/** One incident: reach its card through the panel, check the three answers, fight, then check the save. */
async function run(name, incidentId, play, { cardShot = false } = {}) {
  const campaign = campaignBefore(incidentId);
  const profile = incidents.SPACE_ROUTE_INCIDENT_BATTLE_DATA_V1.incidents[incidentId];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: "fr-FR" });
  await context.addInitScript(({ key, data }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, data); },
    { key: saves.SAVE_STORAGE_KEY, data: JSON.stringify(campaign.save) });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => report.errors.push(`${name}: ${error.message} @ ${(error.stack ?? "").split("\n").slice(1, 5).join(" < ").slice(0, 500)}`));
  page.on("response", (response) => { if (response.status() === 404) report.errors.push(`${name} 404: ${new URL(response.url()).pathname}`); });
  const shots = [];
  const shot = async (step, locator) => {
    const file = `${name}-${step}.png`;
    await (locator ?? page).screenshot({ path: resolve(out, file) }); shots.push(file);
  };
  const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), saves.SAVE_STORAGE_KEY);
  const panel = page.locator("[data-space-routes-v159]");
  const card = panel.locator(`[data-incident-id="${incidentId}"]`);
  const map = page.locator("section[aria-labelledby='galaxy-map-title']");
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await panel.waitFor();
    await panel.getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).click();
    await card.waitFor();
    const incident = routes.spaceIncidentV159(incidentId);
    const buttons = (await card.getByRole("button").allTextContents()).map((text) => text.trim()); // DOM text: the button style upper-cases it on screen
    assert.deepEqual(buttons, [...incident.choices, "Piloter soi-même"], "the two sourced choices stay first, the pilot option is third");
    const pilotButton = card.locator(`[data-space-route-incident-pilot="${incidentId}"]`);
    assert.equal(await pilotButton.getAttribute("data-enemy-class"), profile.enemyClassId);
    await card.scrollIntoViewIfNeeded();
    if (cardShot) await shot("01-incident-card-three-options", panel); // six screenshots at most: one card is kept

    // Leaving from the battle briefing records nothing and brings the card back unchanged.
    await pilotButton.click();
    const handoff = page.locator(`[data-space-route-incident-battle="${incidentId}"]`);
    const battle = handoff.locator('[data-testid="clan-ship-space-battle-v1"]');
    await battle.waitFor();
    assert.equal(await battle.getAttribute("data-enemy-class"), profile.enemyClassId, "the battle draws the hull named by the data");
    assert.equal(await map.getAttribute("data-suspended"), "true", "the map is suspended under the battle");
    await battle.locator("[data-space-battle-exit]").click();
    await handoff.waitFor({ state: "detached" });
    assert.equal((await saved()).spaceRoutesV159.trip.incident.option, null, "leaving the briefing records nothing");
    assert.equal(await card.getByRole("button").count(), 3);

    await pilotButton.click();
    await battle.waitFor();
    await battle.locator("[data-space-battle-start]").click();
    await page.waitForFunction(() => document.querySelector('[data-testid="clan-ship-space-battle-v1"]')?.getAttribute("data-stage") === "play");
    const expected = await play({ page, handoff, battle, shot });
    await handoff.waitFor({ state: "detached" });
    assert.equal(await map.getAttribute("data-suspended"), "false");

    const after = await saved();
    const trip = after.spaceRoutesV159.trip;
    const option = profile.outcomes[expected.outcome];
    const delay = routes.PROPOSED_INCIDENT_PROFILE_V159[incidentId].delayLegs[option];
    assert.equal(trip.incident.option, option, `${expected.outcome} records choice ${option}`);
    assert.equal(trip.legsTotal, campaign.baseLegs + delay);
    assert.deepEqual(after.spaceRoutesV159.incidentLog.at(-1), { tripId: trip.tripId, incidentId, option, delayLegs: delay });
    assert.equal(routes.inspectSpaceRoutesV159(after.spaceRoutesV159, after.createdAt).status, "valid");
    assert.equal(after.profile.clanMarks, campaign.save.profile.clanMarks, "the battle pays and costs nothing of its own");
    await card.waitFor({ state: "detached" });
    const resolvedLine = (await panel.locator(`[data-incident-resolved="${incidentId}"]`).textContent()).trim();
    assert.ok(resolvedLine.includes(`« ${incident.choices[option]} »`), resolvedLine);
    const qaLog = await page.evaluate(() => window.__spaceRouteIncidentBattleQa);
    assert.deepEqual(qaLog.reports.map((entry) => [entry.outcome, entry.via]), [[expected.outcome, expected.via]]);
    await panel.scrollIntoViewIfNeeded();
    await shot("09-outcome-recorded-on-route");
    report.runs.push({ name, incidentId, route: campaign.route.id, enemyClass: profile.enemyClassId, reports: qaLog.reports,
      recordedOption: option, recordedChoice: incident.choices[option], delayLegs: delay, legsTotal: trip.legsTotal,
      resolvedLine, toasts: qaLog.toasts, briefingExits: qaLog.exits, shots });
  } finally { await context.close(); }
}

try {
  // 1. Pursuit (SPACE-E05): fly and fire for a moment, then charge the retreat jump. Retreat records « rompre la ligne ».
  await run("pursuit-retreat", "SPACE-E05", async ({ page, battle, shot }) => {
    await page.keyboard.down("KeyW"); await page.keyboard.down("Space");
    await page.waitForTimeout(7000);
    await shot("02-dogfight-from-incident");
    await page.keyboard.up("Space"); await page.keyboard.up("KeyW");
    // The jump charges on battle time, which runs slower than the wall clock in headless software rendering: hold until it fires.
    await page.keyboard.down("KeyX");
    await page.waitForFunction(() => document.querySelector('[data-testid="clan-ship-space-battle-v1"]')?.getAttribute("data-outcome") !== "",
      null, { timeout: 120000 });
    await page.keyboard.up("KeyX");
    assert.equal(await battle.getAttribute("data-outcome"), "retreat");
    await battle.locator("[data-space-battle-finish]").click();
    return { outcome: "retreat", via: "battle" };
  }, { cardShot: true });

  // 2. Blockade (SPACE-E34): the helm is left idle, the frigate boards; the deck is then abandoned through the
  //    boarding's own pause menu. A lost defence is a defeat and records « suivre un détour » (+1 leg).
  await run("blockade-boarded", "SPACE-E34", async ({ page, handoff, battle, shot }) => {
    await page.waitForFunction(() => document.querySelector('[data-testid="clan-ship-space-battle-v1"]')?.getAttribute("data-outcome") !== "",
      null, { timeout: 420000 });
    assert.equal(await battle.getAttribute("data-outcome"), "boarding-defence");
    await shot("03-battle-ends-in-boarding");
    await battle.locator("[data-space-battle-finish]").click();
    await page.waitForFunction(() => document.querySelector("[data-space-route-incident-battle]")?.getAttribute("data-stage") === "boarding-defence");
    await handoff.locator('[data-ship-boarding-v1="briefing"]').waitFor();
    await handoff.locator("[data-ship-boarding-start]").click();
    const canvas = handoff.locator('[data-ship-boarding-v1="hunt"] canvas').first();
    await canvas.waitFor();
    await page.waitForTimeout(6000);
    await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
    await hold(page, "KeyD", 1500);
    await shot("04-on-foot-defence");
    await page.keyboard.press("Escape"); await page.waitForTimeout(800);
    const abandon = page.getByRole("button", { name: /abandon|quitter|repli|extraction/i }).first();
    // The hunt's mission opening can still hold the level: begin it, then ask for the pause menu again.
    const begin = page.getByRole("button", { name: "Commencer la chasse" });
    for (let attempt = 0; attempt < 3 && !(await abandon.isVisible().catch(() => false)); attempt += 1) {
      if (process.env.QA_DEBUG_DIR) await page.screenshot({ path: resolve(process.env.QA_DEBUG_DIR, `debug-pause-${attempt}.png`) });
      if (await begin.isVisible().catch(() => false)) { await begin.click(); await page.waitForTimeout(2500); }
      await page.keyboard.press("Escape"); await page.waitForTimeout(1200);
    }
    if (!(await abandon.isVisible().catch(() => false))) throw new Error(`no abandon button; buttons=${JSON.stringify(await page.getByRole("button").allInnerTexts())}`);
    await abandon.click();
    const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await handoff.locator('[data-ship-boarding-v1="debrief"]').waitFor({ timeout: 20000 });
    assert.equal(await handoff.locator("[data-ship-boarding-v1]").getAttribute("data-outcome"), "lost");
    await handoff.locator("[data-ship-boarding-continue]").click();
    return { outcome: "defeat", via: "boarding-defence" };
  });
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
