/** Focused real choice components and campaign serialization; no rig or Hunt renderer. */
import nodeAssert from "node:assert/strict";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readPublicAssetV252 } from "./lib/read-public-asset-v252.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), self = fileURLToPath(import.meta.url);
const output = resolve(root, "production/freeroam-recovery-v258/medical-cards-focused");
const bundleRoot = "/tmp/yautja-medical-cards-v258";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
await mkdir(output, { recursive: true });
if (process.argv.includes("--build-only")) {
  const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/feral-medical-cards-v258.fixture.tsx"],
    bundle: true, write: false, platform: "browser", format: "iife", jsx: "automatic", target: "es2022", logLevel: "silent",
    metafile: true, outfile: resolve(bundleRoot, "fixture.js"), define: { "process.env.NODE_ENV": JSON.stringify("production") },
  });
  const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
  const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
  const paths = Object.keys(bundle.metafile.inputs).filter(path => !path.startsWith("node_modules/"));
  const sourceHashes = Object.fromEntries(await Promise.all(paths.map(async path => [path, sha(await readFile(resolve(root, path)))])));
  await mkdir(bundleRoot, { recursive: true });
  await writeFile(resolve(bundleRoot, "fixture.js"), js.contents);
  await writeFile(resolve(bundleRoot, "fixture.css"), css?.contents ?? "");
  await writeFile(resolve(bundleRoot, "bundle-index.json"), JSON.stringify({ sourceHashes, js: sha(js.contents), css: sha(css?.contents ?? "") }));
  console.log(JSON.stringify({ bundleBytes: js.contents.length, sourceCount: paths.length }));
  process.exit(0);
}
if (!process.argv.includes("--reuse-bundle")) execFileSync(process.execPath, ["--max-old-space-size=384", self, "--build-only"], {
  cwd: root, stdio: "inherit", timeout: 60000, env: { ...process.env, GOMAXPROCS: "2", GOMEMLIMIT: "256MiB" },
});
const index = JSON.parse(await readFile(resolve(bundleRoot, "bundle-index.json"), "utf8"));
const sourceHashes = { ...index.sourceHashes, [relative(root, self).split(sep).join("/")]: sha(await readFile(self)) };
for (const [path, digest] of Object.entries(sourceHashes)) nodeAssert.equal(sha(await readFile(resolve(root, path))), digest, `Stale fixture: ${path}`);
const javascript = await readFile(resolve(bundleRoot, "fixture.js")), css = await readFile(resolve(bundleRoot, "fixture.css"));
nodeAssert.equal(sha(javascript), index.js); nodeAssert.equal(sha(css), index.css);
let assertionsPassed = 0;
const assert = new Proxy(nodeAssert, { get(target, property) {
  const member = Reflect.get(target, property);
  return typeof member === "function" ? (...args) => { const result = member(...args); assertionsPassed++; return result; } : member;
} });
const checks = [], captures = [], errors = [], missing = [], cache = new Map();
let server, browser, failure;
try {
  server = createServer((request, response) => {
    const path = new URL(request.url || "/", "http://localhost").pathname;
    const send = (status, type, content = "") => { response.writeHead(status, { "Content-Type": type }); response.end(content); };
    if (path === "/") return send(200, "text/html", '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/qa.css"><style>body{margin:16px;background:#14221c;color:#e8e9dc;font:15px Arial}main{max-width:820px}section{margin-block:16px;padding:12px;border:1px solid #53613d}button{margin:4px;padding:10px;font:inherit}output[hidden]{display:none}</style><div id="root"></div><script src="/qa.js"></script></html>');
    if (path === "/qa.js") return send(200, "text/javascript", javascript);
    if (path === "/qa.css") return send(200, "text/css", css);
    if (path === "/favicon.ico") return send(204, "text/plain");
    if (!cache.has(path)) {
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(path, readPublicAssetV252(root, path));
    }
    const bytes = cache.get(path);
    if (!bytes) { missing.push(path); return send(404, "text/plain"); }
    send(200, "image/png", bytes);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--single-process", "--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
  page.on("pageerror", error => errors.push(String(error))); page.setDefaultTimeout(15000);
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const stored = () => page.evaluate(() => localStorage.getItem("yautja-medical-cards-v258-fixture"));
  const medical = page.locator("[data-medical-card]");
  const save = async () => { await page.locator("[data-confirm]").click(); assert.equal(await page.locator("[data-save-message]").textContent(), "Choix enregistré"); };
  const capture = async (label, locator = medical) => {
    const path = resolve(output, label + ".png"); await locator.screenshot({ path });
    captures.push({ path: relative(root, path).split(sep).join("/"), sha256: sha(await readFile(path)) });
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1`, { waitUntil: "domcontentloaded" });
  await medical.locator("img").evaluate(image => image.decode());
  const initial = await state(), initialBytes = await stored();
  assert.equal(initial.medicalCompatible, false);
  assert.match(await medical.textContent(), /Le choix reste enregistré/);
  await capture("incompatible-before-choice");
  await medical.getByRole("button", { name: "Utiliser pour les soins", exact: true }).click();
  assert.equal((await state()).medicalSelected, true); assert.equal((await state()).medicalCompatible, false);
  assert.deepEqual((await state()).savedAppearance, initial.savedAppearance); assert.equal(await stored(), initialBytes);
  await save(); await page.reload(); await medical.waitFor();
  assert.equal((await state()).medicalSelected, true); assert.equal((await state()).medicalCompatible, false);
  checks.push("Actual Feral card warns before an unsupported choice and preserves that cosmetic selection through the real save writer and reload.");
  await page.locator("[data-body-native]").click();
  assert.equal((await state()).medicalCompatible, true); assert.equal((await state()).medicalSelected, true);
  await save(); await page.reload(); await medical.waitFor();
  assert.equal((await state()).medicalCompatible, true); assert.equal((await state()).medicalSelected, true);
  await capture("compatible-native-saved");
  await medical.getByRole("button", { name: "Retirer le choix Feral", exact: true }).click();
  assert.equal((await state()).medicalSelected, false);
  await page.locator("[data-cancel]").click(); assert.equal((await state()).medicalSelected, true);
  await medical.getByRole("button", { name: "Retirer le choix Feral", exact: true }).click();
  await save(); await page.reload(); await medical.waitFor(); assert.equal((await state()).medicalSelected, false);
  checks.push("The native body reports compatibility without losing the choice; cancelled and confirmed removal use the actual card and persistence APIs.");
  for (const alias of [
    { root: "[data-dek-card]", source: "v182-dek-arme-dek-fouet-razor-grass-deploye", model: "dek-whip-neca", binding: "whip", state: "extended" },
    { root: "[data-valkyrie-card]", source: "v182-illfonic-arme-valkyrie-norse-hammer", model: "valkyrie-norse-hammer-phg", binding: "heavy-melee", state: "default" },
  ]) {
    const card = page.locator(alias.root), before = await state(), bytes = await stored();
    const choice = card.locator(`[data-official-arsenal-model-v251="${alias.model}"]`);
    assert.equal(await choice.getAttribute("data-official-arsenal-source-reference-v257"), alias.source);
    assert.equal(await choice.locator("[data-official-arsenal-state-v257]").getAttribute("data-official-arsenal-state-v257"), alias.state);
    await choice.getByRole("button", { name: /^Choisir le modèle/ }).click();
    assert.deepEqual((await state()).savedAppearance, before.savedAppearance); assert.equal(await stored(), bytes);
    await save(); await page.reload(); await card.waitFor();
    assert.equal((await state()).savedAppearance.producedArsenalSelections[alias.binding], alias.model);
    await card.locator("img").evaluate(image => image.decode()); await capture(alias.binding + "-exact-alias", card);
  }
  checks.push("Actual Dek NECA and Valkyrie PHG cards keep their exact source and state and persist their model through confirmation and reload.");
  const final = await state();
  assert.deepEqual(final.inventory, initial.inventory); assert.deepEqual(final.loadout, initial.loadout);
  assert.deepEqual(final.gauntletV134, initial.gauntletV134);
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} catch (error) { failure = String(error?.stack ?? error); console.error(failure); }
finally { await browser?.close(); if (server) await new Promise(resolve => server.close(resolve)); }
const changed = [];
for (const [path, digest] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== digest) changed.push(path);
if (!failure && changed.length) failure = "Sources changed during QA: " + changed.join(", ");
const report = { status: failure ? "FAIL" : "PASS", generatedAt: new Date().toISOString(), assertionsPassed,
  scope: "Actual Feral/arsenal choice components plus real selection, normalization and campaign-save APIs. No full Forge, body rendering, treatment animation or continuous-session endurance claim.",
  sourceHashes, checks, captures, errors, missing, changed, ...(failure ? { failure } : {}) };
await writeFile(resolve(output, "browser-verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ status: report.status, assertionsPassed, checks: checks.length, captures: captures.length,
  report: relative(root, resolve(output, "browser-verification.json")) }));
if (failure) process.exitCode = 1;
