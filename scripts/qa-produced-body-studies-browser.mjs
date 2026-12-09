import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const repo = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const audit = path.resolve(process.argv[2] ?? path.join(repo, "outputs/qa-produced-body-studies"));
const require = createRequire(repo + "/package.json");
const { build } = require("esbuild");
const { chromium } = require("playwright");
await mkdir(audit, { recursive: true });
const entry = `import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import HunterLookBasics from './app/game/HunterLookBasics';
import {defaultSave} from './app/game/save';
function Host(){
 const [appearance,setAppearance]=useState({...defaultSave().appearance,bodyMorphId:'classic',bodyBuildIdV180:'balanced',morphologyProfileIdV185:undefined});
 return <main style={{maxWidth:'1060px',margin:'30px auto',fontFamily:'sans-serif'}}>
 <h1>Établi de personnalisation</h1><HunterLookBasics appearance={appearance}
 skinOptions={[{id:appearance.skinId,label:'Pigmentation actuelle'}]}
 onChange={(next)=>setAppearance(next)} />
 </main>;
}createRoot(document.getElementById('root')).render(<Host/>);`;
await build({ stdin: { contents: entry, resolveDir: repo, loader: "tsx" }, bundle: true, platform: "browser", format: "esm", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "exact-biomask-module", setup(builder) {
    builder.onResolve({ filter: /^\.\/biomaskEditions$/ }, args => args.resolveDir === path.join(repo, "app/game")
      ? { path: path.join(repo, "app/game/biomaskEditions.ts") } : undefined);
  } }],
  jsx: "automatic", target: "es2022", outfile: audit + "/app.js", write: true, logLevel: "silent" });
await writeFile(audit + "/index.html", '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"><style>body{margin:0;padding:16px;background:#020b0e;color:#edf6ee}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/app.js"></script></html>');
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const pathname = decodeURIComponent(url.pathname);
  const publicFile = pathname.startsWith("/assets/") || pathname.startsWith("/game/");
  const base = publicFile ? path.join(repo, "public") : audit;
  const file = path.resolve(base, "." + (pathname === "/" ? "/index.html" : pathname));
  if (!file.startsWith(base + "/")) { res.writeHead(403).end(); return; }
  try {
    const bytes = await readFile(file);
    res.setHeader("Content-Type", file.endsWith(".png") ? "image/png" : file.endsWith(".css") ? "text/css" : file.endsWith(".js") ? "text/javascript" : file.endsWith(".json") ? "application/json" : "text/html");
    res.end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
let browser;
const report = { scope: "Actual HunterLookBasics + ProducedBodyStudy components in isolated browser harness; not the full game", assertions: [], captures: [] };
try {
  browser = await chromium.launch({ headless: true, ...(process.env.YAUTJA_QA_CHROMIUM_PATH ? { executablePath: process.env.YAUTJA_QA_CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1360, height: 1100 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
  const bodySelect = page.getByLabel("Gabarit anatomique", { exact: true });
  const buildSelect = page.getByLabel("Archétype de corpulence", { exact: true });
  const catalogue = JSON.parse(await readFile(repo + "/app/game/data/producedBodyStudies.json", "utf8"));
  const seen = new Set();
  for (const asset of catalogue.assets) {
    if (!asset.matchWithoutProfile) continue;
    const combo = `${asset.bodyMorphId}-${asset.buildId}`;
    await bodySelect.selectOption(asset.bodyMorphId);
    await buildSelect.selectOption(asset.buildId);
    const studies = page.getByLabel("Étude à inspecter", { exact: true });
    if (await studies.count()) await studies.selectOption(asset.studyId);
    await page.getByRole("group", { name: "Vues disponibles du gabarit" }).getByRole("button", {
      name: { front: "Face", "three-quarter": "Trois quarts", "profile-left": "Profil gauche", "profile-right": "Profil droit", rear: "Dos" }[asset.view], exact: true,
    }).click();
    const img = page.locator(`[data-produced-body-asset="${asset.id}"]`);
    await img.scrollIntoViewIfNeeded();
    await img.waitFor({ state: "visible" });
    await img.evaluate(async element => { await element.decode(); });
    const measured = await img.evaluate(element => ({ w: element.naturalWidth, h: element.naturalHeight, shown: !element.hidden }));
    assert.deepEqual(measured, { w: asset.width, h: asset.height, shown: true });
    report.assertions.push({ asset: asset.id, combo, loaded: true, dimensions: measured });
    if (!seen.has(combo)) {
      const capture = `${combo}-desktop.png`;
      await page.locator("[data-forge-diegetic]").screenshot({ path: path.join(audit, capture) });
      report.captures.push(capture); seen.add(combo);
    }
  }
  await bodySelect.selectOption("young");
  await buildSelect.selectOption("lean");
  if (!catalogue.assets.some(asset => asset.bodyMorphId === "young" && asset.buildId === "lean" && asset.matchWithoutProfile)) {
    assert.equal(await page.locator("[data-produced-body-empty]").count(), 1);
    assert.equal(await page.locator("[data-produced-body-asset]").count(), 0);
    report.assertions.push({ absentPair: "young-lean", emptyState: true, wrongBodyShown: false });
  }
  await bodySelect.selectOption("classic");
  await buildSelect.selectOption("balanced");
  await page.getByRole("tab", { name: "Lignée", exact: true }).click();
  await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("alpha-neca-founder");
  await page.getByRole("tab", { name: /^Corps/ }).click();
  assert.equal(await page.locator("[data-produced-body-empty]").count(), 1);
  report.assertions.push({ namedProfile: "alpha-neca-founder", wrongCityBodyShown: false });
  await page.getByRole("tab", { name: /^Lignée/ }).click();
  await page.getByLabel("Morphologie ou personnage de référence", { exact: true }).selectOption("");
  await page.getByRole("tab", { name: /^Corps/ }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-produced-body-asset]").scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.screenshot({ path: path.join(audit, "classic-balanced-mobile.png"), fullPage: true });
  report.captures.push("classic-balanced-mobile.png");
  report.assertions.push({ mobileWidth: 390, horizontalOverflow: false });
  assert.deepEqual(errors, []);
  report.pageErrors = errors;
  report.passed = true;
} catch (error) {
  report.passed = false;
  report.error = error.stack;
  process.exitCode = 1;
  console.error(error.message);
} finally {
  await writeFile(path.join(audit, "report.json"), JSON.stringify(report, null, 2));
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ passed: report.passed, assertions: report.assertions.length, captures: report.captures, report: path.join(audit, "report.json") }));
}
