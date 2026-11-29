import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { chromium } from "playwright-core";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";

const root = process.cwd();
const output = path.join(root, "outputs/qa-ship-appearance");
await mkdir(output, { recursive: true });
const git = promisify(execFile);
const commit = (await git("git", ["rev-parse", "HEAD"], { encoding: "utf8" })).stdout.trim();
const sourceCommit = (await git("git", ["rev-parse", "HEAD^"], { encoding: "utf8" })).stdout.trim();
assert.equal(sourceCommit, "1e59f3753ae29a9821ac6aecc18dcc55b523fef7");
await git("git", ["diff", "--exit-code", sourceCommit, "--", "app", "tests"]);
const qa = homeworldSceneSsrV78();
const { defaultSave, SAVE_STORAGE_KEY } = qa.load("app/game/save.ts");
const { DEFAULT_SHIP_ID, shipTopAssetPath } = qa.load("app/game/shipCatalogue.ts");
const save = defaultSave("2026-11-29T09:52:00.000Z");
const route = "data-campaign-session";
const paint = { hull: "#d34a79", banner: "#268b79", trophyLight: "#70aaff" };
const results = { sourceCommit, proof: [], pageErrors: [], assetsNotFound: [] };
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/game.css"><body><div id="root"></div><script src="/game.js"></script></body></html>';
const bundle = await build({
  stdin: {
    contents: 'import {createRoot} from "react-dom/client";import GameClient from "./app/game/GameClient";import "./app/globals.css";createRoot(document.getElementById("root")).render(<GameClient/>);',
    resolveDir: root, loader: "tsx",
  },
  bundle: true, write: false, format: "iife", platform: "browser", jsx: "automatic",
  outfile: "game.js", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' }, external: ["/game/*"],
  plugins: [{
    name: "portable-existing-app-style",
    setup(builder) {
      builder.onLoad({ filter: /\/app\/globals\.css$/ }, async args => ({
        loader: "css", resolveDir: path.dirname(args.path),
        contents: (await postcss([tailwind({ base: root })]).process(await readFile(args.path, "utf8"), { from: args.path })).css,
      }));
    },
  }],
});
const files = new Map(bundle.outputFiles.map(file => ["/" + path.basename(file.path), file.contents]));
const mime = { ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".wav": "audio/wav", ".ogg": "audio/ogg" };
const assetCache = new Map();
function sourceAsset(resource) {
  if (!assetCache.has(resource)) assetCache.set(resource, (async () => {
    const local = path.join(root, "public", resource);
    try { return await readFile(local); }
    catch {
      return (await git("git", ["show", commit + ":public" + resource], { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 })).stdout;
    }
  })());
  return assetCache.get(resource);
}
const server = createServer(async (request, response) => {
  const resource = new URL(request.url, "http://localhost").pathname;
  if (resource === "/") { response.writeHead(200, { "Content-Type": "text/html" }); response.end(html); return; }
  if (resource === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  try {
    if (!files.has(resource) && !/^\/(game|audio|fonts)\//.test(resource)) throw new Error("Outside public assets");
    const content = files.get(resource) ?? await sourceAsset(resource);
    response.writeHead(200, { "Content-Type": mime[path.extname(resource)] ?? "application/octet-stream" });
    response.end(content);
  } catch {
    results.assetsNotFound.push(resource);
    response.writeHead(404);
    response.end();
  }
});
const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_STORAGE_KEY);
let browser, page;
try {
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce",
    storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: SAVE_STORAGE_KEY, value: JSON.stringify(save) }] }] },
  });
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => results.pageErrors.push(error.message));
  const enter = async () => {
    const menu = page.locator("[data-campaign-menu]");
    const session = page.locator("[" + route + "]");
    await menu.or(session).first().waitFor();
    if (await menu.isVisible()) {
      const campaign = page.locator('[data-menu-section="campaign"]');
      if (await campaign.isVisible()) await campaign.click();
      await page.locator('[data-menu-action="continue"]').click();
    }
    await session.waitFor();
    const play = page.getByRole("button", { name: "Jouer", exact: true });
    const consoleButton = page.getByRole("button", { name: "Console du vaisseau", exact: true });
    await play.or(consoleButton).first().waitFor();
    if (await play.isVisible()) await play.click();
    await consoleButton.waitFor();
  };
  const panel = page.locator("[data-ship-appearance-panel]");
  const consoleButton = page.getByRole("button", { name: "Console du vaisseau", exact: true });
  const menu = page.getByRole("navigation", { name: "Salles du vaisseau", exact: true });
  const hangar = async () => {
    await consoleButton.click();
    await menu.getByRole("button", { name: "Hangar", exact: true }).click();
    await panel.waitFor();
  };
  await page.goto(origin);
  await enter();
  await hangar();
  assert.equal(await panel.getAttribute("data-ship-appearance-panel"), DEFAULT_SHIP_ID);
  assert.equal((await readSave(page)).shipAppearance, undefined);
  const preview = panel.locator("img");
  await preview.evaluate(async image => image.decode());
  assert.equal(await preview.getAttribute("src"), shipTopAssetPath(DEFAULT_SHIP_ID));
  const originalPixels = await preview.screenshot();
  for (const [label, value] of [["Coque", paint.hull], ["Bannière", paint.banner], ["Éclairage de la galerie", paint.trophyLight]]) {
    await panel.getByLabel(label, { exact: true }).fill(value);
  }
  const paintedPixels = await preview.screenshot();
  assert.notDeepEqual(paintedPixels, originalPixels);
  assert.equal(await panel.locator("[data-ship-hull-color]").getAttribute("data-ship-hull-color"), paint.hull);
  assert.equal((await readSave(page)).shipAppearance, undefined);
  await panel.getByRole("button", { name: "Enregistrer la livrée", exact: true }).click();
  assert.deepEqual((await readSave(page)).shipAppearance.byShip[DEFAULT_SHIP_ID], paint);
  results.proof.push("preview-pixels-change-and-durable-3-zones");
  await panel.screenshot({ path: path.join(output, "01-hangar.png") });

  await page.reload({ waitUntil: "domcontentloaded" });
  await enter();
  const deck = page.locator("[data-ship-interior='2.5d']");
  assert.equal(await deck.locator("[data-ship-banner]").getAttribute("data-ship-banner"), paint.banner);
  await deck.screenshot({ path: path.join(output, "02-bridge.png") });
  await deck.locator("[data-ship-plan-toggle]").click();
  await deck.locator('[data-ship-guide="trophy-hall"]').click();
  await deck.locator('[data-ship-door-ready="true"] [data-ship-door-target="trophy-hall"]').waitFor();
  await deck.locator("[data-ship-interact]").click();
  await deck.locator('[data-ship-gallery-light="' + paint.trophyLight + '"]').waitFor();
  await deck.screenshot({ path: path.join(output, "03-gallery.png") });
  results.proof.push("post-reload-banner-and-light-on-walkable-decks");

  await consoleButton.click();
  await page.getByRole("button", { name: /Ouvrir la carte galactique/ }).first().click();
  const marker = page.locator(".galaxy-v10-ship img");
  await marker.waitFor();
  assert.equal(await marker.getAttribute("data-ship-hull-color"), paint.hull);
  assert.equal(await marker.getAttribute("src"), shipTopAssetPath(DEFAULT_SHIP_ID));
  await marker.evaluate(async image => image.decode());
  await page.screenshot({ path: path.join(output, "04-flight.png") });
  results.proof.push("post-reload-galactic-flight-sprite");
  await page.locator(".galaxy-v10-header").getByRole("button", { name: "Retour", exact: true }).click();
  await menu.getByRole("button", { name: "Hangar", exact: true }).click();
  await panel.getByRole("button", { name: "Origine · Coque", exact: true }).click();
  await panel.getByRole("button", { name: "Enregistrer la livrée", exact: true }).click();
  assert.deepEqual((await readSave(page)).shipAppearance.byShip[DEFAULT_SHIP_ID], { ...paint, hull: null });
  assert.equal(await panel.locator("[data-ship-hull-color]").count(), 0);
  assert.equal(await panel.locator("[data-ship-banner]").getAttribute("data-ship-banner"), paint.banner);
  results.proof.push("reset-one-zone-with-other-zones-preserved");
  assert.deepEqual(results.pageErrors, []);
  assert.ok(!results.assetsNotFound.includes(shipTopAssetPath(DEFAULT_SHIP_ID)), "Missing registered hull");
} catch (error) {
  results.failure = error.stack;
  await page?.screenshot({ path: path.join(output, "failure.png") }).catch(() => {});
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await writeFile(path.join(output, "report.json"), JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(results));
}
