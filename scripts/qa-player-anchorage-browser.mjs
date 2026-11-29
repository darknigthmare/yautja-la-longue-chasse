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
const output = path.join(root, "outputs/qa-player-anchorage");
await mkdir(output, { recursive: true });
const git = promisify(execFile);
const commit = (await git("git", ["rev-parse", "HEAD"], { encoding: "utf8" })).stdout.trim();
const sourceCommit = "d904041267a7d9f1d36801eea7380ee8d94e8640";
await git("git", ["merge-base", "--is-ancestor", sourceCommit, commit]);
await git("git", ["diff", "--exit-code", sourceCommit, "--", "app", "tests"]);
const qa = homeworldSceneSsrV78();
const { defaultSave, SAVE_STORAGE_KEY, RANK_THRESHOLDS } = qa.load("app/game/save.ts");
const save = defaultSave("2026-11-29T09:52:00.000Z");
const route = "data-campaign-session";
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
  await page.goto(origin);
  await enter();
  assert.equal(await page.locator("[data-player-anchorage-entry]").count(), 0);
  results.proof.push("elite-gate-refuses-default-young-blood-profile");
  await context.close();

  const elite = defaultSave("2026-11-29T09:53:00.000Z");
  elite.profile = { ...elite.profile, honor: RANK_THRESHOLDS.elite, rankId: "elite", acquiredRankIdV166: "elite" };
  const eliteContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce",
    storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: SAVE_STORAGE_KEY, value: JSON.stringify(elite) }] }] },
  });
  page = await eliteContext.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => results.pageErrors.push(error.message));
  const station = page.locator("[data-player-anchorage]");
  const visit = page.locator("[data-player-anchorage-entry]");
  const next = station.getByRole("button", { name: "Poste suivant →", exact: true });
  const previous = station.getByRole("button", { name: "← Poste précédent", exact: true });
  const go = async () => { await enter(); await visit.click(); await station.waitFor(); };

  await page.goto(origin);
  await go();
  assert.equal(await station.getAttribute("data-anchorage-position"), "dock");
  assert.equal(await station.getByRole("button", { name: "Consigner la mise en service", exact: true }).isDisabled(), true);
  await next.click();
  await station.getByRole("button", { name: "Tester la conduite de forge", exact: true }).click();
  await next.click();
  assert.deepEqual((await readSave(page)).playerAnchorage.tested, ["forge"]);
  assert.equal((await readSave(page)).playerAnchorage.position, "gallery");
  await page.reload({ waitUntil: "domcontentloaded" });
  await go();
  assert.equal(await station.getAttribute("data-anchorage-position"), "gallery");
  await station.getByRole("button", { name: "Vérifier les supports et l’éclairage", exact: true }).click();
  await next.click();
  await station.getByRole("button", { name: "Vérifier les alcôves et leur réserve d’air", exact: true }).click();
  for (const image of await station.locator("img").all()) {
    if (await image.isVisible()) await image.evaluate(image => image.decode());
  }
  await station.screenshot({ path: path.join(output, "01-releve-du-chenil.png") });
  assert.equal(await station.getByRole("button", { name: "Retour au pont", exact: true }).isDisabled(), true);
  while (!await previous.isDisabled()) await previous.click();
  await station.getByRole("button", { name: "Consigner la mise en service", exact: true }).click();
  assert.equal(await station.getAttribute("data-player-anchorage"), "commissioned");
  assert.deepEqual((await readSave(page)).playerAnchorage,
    { version: 1, position: "dock", tested: ["forge", "gallery", "kennel"], commissioned: true });
  await station.screenshot({ path: path.join(output, "02-ancrage-mis-en-service.png") });
  await station.getByRole("button", { name: "Retour au pont", exact: true }).click();
  await page.getByRole("button", { name: "Console du vaisseau", exact: true }).waitFor();
  results.proof.push("three-posts-cold-resume-physical-return-and-commission");
  assert.deepEqual(results.pageErrors, []);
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
