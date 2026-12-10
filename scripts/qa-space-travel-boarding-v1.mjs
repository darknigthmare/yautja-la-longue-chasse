/**
 * Browser QA for ship contacts met on a space route (space exploration):
 * galaxy map → engage a route → contact prompt → on-foot boarding (attack) or
 * defence of one's own ship → debrief → route resumed and clan marks settled
 * in the campaign save. Served from an esbuild bundle of
 * tests/browser/space-travel-boarding-v1.fixture.tsx (real map, route panel,
 * prompt, ShipBoardingV1 and HuntCanvas; GameClient itself is not mounted).
 * Screenshots (DPR 2): production/qa/evidence/space-travel-boarding-v1-20261205/.
 * Usage: node scripts/qa-space-travel-boarding-v1.mjs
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
const out = resolve(root, "production/qa/evidence/space-travel-boarding-v1-20261205");
const ROUTE_ID = "route-oseris-cinder";

// Campaign saves: a Blooded hunter holding the real ship receipt (V161), whose first trip meets the wanted contact.
const qa = homeworldSceneSsrV78();
const saves = qa.load("app/game/save.ts");
const routes = qa.load("app/game/systems/spaceRoutesV159.ts");
const travel = qa.load("app/game/systems/spaceTravelBoardingV1.ts");
const START_MARKS = 200;
function campaignMeeting(stance) {
  for (let index = 0; index < 400; index += 1) {
    const owner = `2026-12-05T10:00:00.${String(index).padStart(3, "0")}Z`;
    const contact = travel.drawSpaceTravelContactV1(owner, routes.spaceTripIdV159(1), ROUTE_ID);
    if (contact?.stance !== stance) continue;
    const plain = saves.defaultSave(owner);
    plain.profile.honor = 250; plain.profile.rankId = "blooded"; plain.profile.clanMarks = START_MARKS;
    const owned = playShipAcquisitionV161(qa, plain);
    assert.ok(routes.spacePersonalShipV159(owned).owned, "the QA save must own its ship");
    return { save: owned, contact, marks: owned.profile.clanMarks };
  }
  throw new Error(`no QA owner meets a ${stance} contact`);
}

const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/space-travel-boarding-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "space-travel-boarding-v1.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const moduleCss = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.text;
assert.ok(js && moduleCss);
const globals = fixtureGlobalCssV94(await readFile(resolve(root, "app/globals.css"), "utf8"));
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contacts de route V1</title><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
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

async function run(name, stance, play) {
  const campaign = campaignMeeting(stance);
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
  const prompt = page.locator("[data-space-travel-contact]");
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
    await panel.waitFor();
    await panel.locator(`[data-route-id="${ROUTE_ID}"]`).getByRole("button", { name: "Engager la route" }).click();
    for (let leg = 0; leg < campaign.contact.atLeg; leg += 1) {
      await panel.getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).click();
    }
    await prompt.waitFor();
    assert.equal(await prompt.getAttribute("data-space-travel-contact"), campaign.contact.contactId);
    assert.equal(await prompt.getAttribute("data-stance"), stance);
    assert.equal(await panel.getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).count(), 0,
      "the contact replaces the next-leg button");
    assert.equal(await prompt.locator("[data-space-travel-pass]").count(), stance === "hostile" ? 0 : 1);
    await prompt.scrollIntoViewIfNeeded();
    await shot("01-contact-prompt");
    await shot("01b-contact-prompt-detail", panel);
    const outcome = await play({ page, prompt, panel, shot, campaign });
    const after = await saved();
    const trip = after.spaceRoutesV159.trip;
    const legsDone = trip ? trip.legsDone : "arrived";
    assert.ok(trip === null || trip.legsDone === campaign.contact.atLeg + 1, "the route resumed by one leg");
    assert.equal(await prompt.count(), 0, "the contact is gone once answered");
    const toasts = (await page.evaluate(() => window.__spaceTravelBoardingQa)).toasts;
    await shot("09-route-resumed");
    report.runs.push({ name, contact: campaign.contact, outcome, marksBefore: campaign.marks, marksAfter: after.profile.clanMarks,
      legsDone, toasts, shots });
    return { after, campaign, toasts };
  } finally { await context.close(); }
}

/** Briefing → level (move, strike) → leave through the game's own pause menu → debrief → back to the route. */
async function fight({ page, prompt, shot, campaign }, direction) {
  await prompt.locator(`[data-space-travel-engage="${direction}"]`).click();
  const handoff = page.locator(`[data-space-travel-boarding="${direction}"]`);
  await handoff.locator('[data-ship-boarding-v1="briefing"]').waitFor();
  assert.equal(await page.locator("section[aria-labelledby='galaxy-map-title']").getAttribute("data-suspended"), "true", "the map is suspended under the boarding");
  await shot("02-boarding-briefing");
  await handoff.locator("[data-ship-boarding-start]").click();
  const canvas = handoff.locator('[data-ship-boarding-v1="hunt"] canvas').first();
  await canvas.waitFor();
  await page.waitForTimeout(6000);
  await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
  await shot("03-boarding-level");
  await hold(page, "KeyD", 2200);
  await page.keyboard.press("Space"); await page.waitForTimeout(500);
  await hold(page, "KeyD", 1600);
  await page.keyboard.press("KeyJ"); await page.waitForTimeout(350); await page.keyboard.press("KeyJ");
  await page.waitForTimeout(500);
  await shot("04-boarding-fight");
  await page.keyboard.press("Escape"); await page.waitForTimeout(800);
  const abandon = page.getByRole("button", { name: /abandon|quitter|repli|extraction/i }).first();
  if (!(await abandon.isVisible().catch(() => false))) throw new Error(`no abandon button; buttons=${JSON.stringify(await page.getByRole("button").allInnerTexts())}`);
  await abandon.click();
  const confirm = page.getByRole("button", { name: /confirm|abandonner|oui/i }).first();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await handoff.locator('[data-ship-boarding-v1="debrief"]').waitFor({ timeout: 20000 });
  const outcome = await handoff.locator("[data-ship-boarding-v1]").getAttribute("data-outcome");
  await shot("05-boarding-debrief");
  await handoff.locator("[data-ship-boarding-continue]").click();
  await handoff.waitFor({ state: "detached" });
  assert.equal(await page.locator("section[aria-labelledby='galaxy-map-title']").getAttribute("data-suspended"), "false");
  void campaign;
  return outcome;
}

try {
  // 1. A passing ship is boarded from the route (attack), then the hunter withdraws: no mark changes, the route resumes.
  const attack = await run("attack-from-travel", "passant", async (stage) => {
    const outcome = await fight(stage, "attack");
    assert.equal(outcome, "withdrawn");
    return outcome;
  });
  assert.equal(attack.after.profile.clanMarks, attack.campaign.marks);

  // 2. A hostile ship boards the hunter: the route is locked, the ship is defended on foot; leaving the fight loses the deck.
  const defence = await run("defence-from-travel", "hostile", async (stage) => {
    const outcome = await fight(stage, "defence");
    assert.equal(outcome, "lost");
    return outcome;
  });
  const stake = travel.SPACE_TRAVEL_BOARDING_DATA_V1.classStakes[defence.campaign.contact.shipClassId].defenceLost;
  assert.equal(defence.after.profile.clanMarks, defence.campaign.marks - stake);

  // 3. A passing ship is let go: no boarding, no mark, one leg sailed. Casting off from the briefing first changes nothing.
  const pass = await run("pass-from-travel", "passant", async ({ page, prompt, shot }) => {
    await prompt.locator('[data-space-travel-engage="attack"]').click();
    await page.locator("[data-ship-boarding-exit]").click();
    await page.locator("[data-space-travel-boarding]").waitFor({ state: "detached" });
    await prompt.waitFor();
    assert.equal((await page.evaluate(() => window.__spaceTravelBoardingQa)).exits, 1);
    await shot("02-back-to-prompt-after-cast-off");
    await prompt.locator("[data-space-travel-pass]").click();
    return "pass";
  });
  assert.equal(pass.after.profile.clanMarks, pass.campaign.marks);
} catch (error) {
  report.errors.push(`fatal: ${error?.stack ?? error}`);
} finally {
  await browser.close(); server.close();
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
if (report.errors.some((error) => error.startsWith("fatal"))) process.exitCode = 1;
