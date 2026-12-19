#!/usr/bin/env node
/**
 * Story ISLES-LOT-V — browser recipe of lot V (docs/campagne/ISLES_LOT_V_INFESTATION_DUEL_20261216.md) in the production
 * IslesModeV1 (archipelago) bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx), driven in Chromium as
 * scripts/qa-isles-lot-t-20261215.mjs does. Only the QA hooks (window.__islesV1). What it can observe alone: the free hunt
 * runs with the lot V code (the hunter's body, the asymmetric step idle), a nest of Infestation forced at night (temporary event,
 * its HUD), and the additive save fields read back by the profile. The purge of a nest and a room match need a full fight or two
 * clients: they are covered by tests/isles-lot-v-*.test.mjs and said « non observable » in the README.
 * Usage: node scripts/qa-isles-lot-v-20261216.mjs [--output dir] [--port n]
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), arg = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; };
const out = resolve(root, arg("--output", "production/qa/evidence/isles-lot-v-20261216"));
const port = Number(arg("--port", String(41000 + Math.floor(Math.random() * 8000))));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-v", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(port, "127.0.0.1", done));
const origin = `http://127.0.0.1:${port}`;

const report = {story: "ISLES-LOT-V", startedAt: new Date().toISOString(), viewport: "960x540@1", steps: [], errors: [],
  note: "SwiftShader (rendu logiciel). Seuls les crochets QA (window.__islesV1) sont utilisés."};
let browser, page;
const q = (body, value) => page.evaluate(([source, v]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
async function shot(name) { const file = name + ".png"; await page.screenshot({path: resolve(out, file), type: "png"}); return file; }
async function step(name, run) {
  const entry = {name};
  try { Object.assign(entry, await run()); } catch (error) { entry.error = String(error?.message ?? error).slice(0, 300); }
  report.steps.push(entry); console.log(name, JSON.stringify(entry).slice(0, 500));
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text().slice(0, 300)); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(3000);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  await q(q => q.forceWeather?.("clair"));
  await step("chasse-libre", async () => {
    await q(q => q.setHour(11)); await wait(2500);
    const profile = await q(q => { const p = q.profile(); return p ? {trophies: p.trophies.length, asymReturnV1: p.asymReturnV1 ?? null, closed: (p.infestationRitesClosedV1 ?? []).length} : null; });
    return {profile, file: await shot("01-chasse-libre-corps-du-chasseur")};
  });
  await step("foyer-force-de-nuit", async () => {
    await q(q => q.setHour(23)); await wait(1500);
    await q(q => q.forceInfestationEvent()); await wait(6000);
    const event = await q(q => q.infestationEvent());
    const hud = await page.locator("[data-isles-hud-context], [data-infestation-hud], [class*=infestation]").count().catch(() => 0);
    return {event, hudNodes: hud, file: await shot("02-foyer-de-nuit-hud")};
  });
  await step("foyer-a-l-aube", async () => {
    await q(q => q.setHour(4.2)); await wait(4000);
    const event = await q(q => q.infestationEvent());
    const log = (await q(q => q.living()?.log ?? []))?.slice?.(-6);
    return {event, gone: event === null, log, file: await shot("03-foyer-eteint-a-l-aube")};
  });
  await step("champs-additifs-du-profil", async () => {
    await q(q => q.profilePatch({asymReturnV1: 2})); await wait(500);
    const read = await q(q => q.profile()?.asymReturnV1 ?? null);
    await q(q => q.profilePatch({asymReturnV1: undefined}));
    return {asymReturnV1: read};
  });
} catch (error) {
  report.errors.push("recette : " + String(error?.message ?? error).slice(0, 400));
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2));
  await browser?.close(); server.close();
}
