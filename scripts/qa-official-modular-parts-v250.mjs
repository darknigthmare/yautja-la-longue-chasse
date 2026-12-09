/** Interaction proof for exact official-reference links, using the production archive and actions. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-modular-presence-20261208/official-modular-links-v250");
mkdirSync(out, { recursive: true });
const entry = `import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Archive from './app/game/HunterOfficialVariantArchiveV181';
import {defaultSave} from './app/game/save';
import {applyHunterOfficialVariantV181} from './app/game/hunterOfficialVariantsV181';
import {HUNTER_OFFICIAL_MODULAR_PART_LINKS_V250 as links,hunterOfficialModularPartV250} from './app/game/hunterOfficialModularPartsV250';
import {selectUserHunterPart,userHunterVariantParts} from './app/game/userHunterVariants';
const initial=()=>({...defaultSave().appearance,piecesV146:{chest:{primary:'#123456',secondary:'#654321',accent:null,light:null}}});
function Host(){
 const [appearance,setAppearance]=useState(initial),[ref,setRef]=useState(links[0].referenceId);
 const remove=()=>{let next=selectUserHunterPart(appearance,'chest',null);
   for(const p of hunterOfficialModularPartV250(ref).parts)next=selectUserHunterPart(next,p.slot,p.slot==='head'
    ?(p.variantId==='observations-hornhead'?'observations-spiked-tail-head':'observations-hornhead-head'):null);
   setAppearance(next);};
 return <main><div aria-label="Contrôles de fixture">
  <select data-qa-reference value={ref} onChange={e=>{setRef(e.target.value);setAppearance(initial());}}>
   {links.map(link=><option key={link.referenceId} value={link.referenceId}>{link.referenceId}</option>)}
  </select><button data-qa-reset onClick={()=>setAppearance(initial())}>Réinitialiser la fixture</button>
  <button data-qa-remove onClick={remove}>Retirer ou remplacer les pixels ciblés</button></div>
  <Archive appearance={appearance} onApply={id=>setAppearance(current=>applyHunterOfficialVariantV181(current,id))}/>
  <output data-qa-state hidden>{JSON.stringify({appearance,rendered:userHunterVariantParts(appearance).map(p=>p.id)})}</output>
 </main>;
}createRoot(document.getElementById('root')).render(<Host/>);`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root, loader: "tsx" }, bundle: true, write: false,
  jsx: "automatic", platform: "browser", target: "es2022", outfile: "/tmp/official-modular-v250.js", logLevel: "silent" });
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:20px;background:#101816;color:#edf0e8;font:16px Arial}button,select{font:inherit}output[hidden]{display:none}[aria-label="Contrôles de fixture"]{display:flex;gap:8px;flex-wrap:wrap}select{max-width:100%}</style><div id="root"></div><script src="/fixture.js"></script></html>';
const publicRoot = resolve(root, "public"), missing = new Set(), errors = [], results = [];
const server = createServer((request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  const staticResponse = pathname === "/" ? ["text/html", html] : pathname === "/fixture.js" ? ["text/javascript", js.contents]
    : pathname === "/fixture.css" ? ["text/css", css?.contents ?? ""] : null;
  if (staticResponse) { response.writeHead(200, { "Content-Type": staticResponse[0] + "; charset=utf-8" }); response.end(staticResponse[1]); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  if (path.startsWith(publicRoot + sep) && existsSync(path)) {
    response.writeHead(200, { "Content-Type": ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" })[extname(path)] ?? "application/octet-stream" });
    response.end(readFileSync(path));
  } else { missing.add(pathname); response.writeHead(404); response.end(); }
});
let browser, page, failure;
try {
  await new Promise((done, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", done); });
  browser = await chromium.launch({ executablePath: process.env.WORKSHOP_V249_CHROMIUM ?? "/usr/bin/chromium",
    headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.on("pageerror", error => errors.push(String(error)));
  page.setDefaultTimeout(15000);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.getByLabel("État graphique").selectOption("modular-part-v250");
  assert.equal(await page.locator("[data-modular-part-v250]").count(), 6);
  const ids = await page.locator("[data-qa-reference] option").evaluateAll(options => options.map(option => option.value));
  const state = async () => JSON.parse(await page.locator("[data-qa-state]").textContent());
  for (const id of ids) {
    await page.locator("[data-qa-reference]").selectOption(id);
    await page.locator("[data-qa-reset]").click();
    const article = page.locator(`[data-modular-part-v250="${id}"]`);
    const action = article.getByRole("button");
    assert.ok((await action.innerText()).startsWith("Charger le corps "));
    assert.ok((await article.innerText()).includes("Pièce modulaire disponible, adaptation à valider"));
    await action.click();
    let current = await state();
    const expectedVariant = id.includes("hornhead-life-and-death") ? "observations-hornhead" : "observations-spiked-tail";
    assert.equal(current.appearance.userVariant.variantId, expectedVariant);
    assert.ok(await action.isDisabled());
    const equipped = [...current.rendered];
    await page.locator("[data-qa-remove]").click();
    current = await state();
    assert.ok(!(await action.isDisabled()), "saved reference must not disable actual part restoration");
    assert.ok((await action.innerText()).startsWith("Restaurer "));
    assert.notDeepEqual(current.rendered, equipped);
    await action.click();
    current = await state();
    assert.equal(current.appearance.userVariant.partOverrides.chest, null);
    assert.deepEqual(current.appearance.piecesV146.chest, { primary: "#123456", secondary: "#654321", accent: null, light: null });
    assert.deepEqual(current.rendered, equipped.filter(partId => !partId.endsWith("-chest")));
    assert.ok(await action.isDisabled());
    results.push({ referenceId: id, explicitSourceBodyAction: true, realLayerRestoration: true, unrelatedEditsPreserved: true });
  }
  await page.locator("[data-qa-reset]").click();
  await page.locator("[data-hunter-official-parts-v181]").screenshot({ path: resolve(out, "six-modular-references.png") });
  await page.getByLabel("État graphique").selectOption("reference-a-illustrer");
  await page.getByLabel("Rechercher une pièce ou un personnage", { exact: true }).fill("Spiked Tail");
  assert.equal(await page.locator("[data-modular-part-v250]").count(), 0);
  assert.ok((await page.locator("[data-hunter-official-parts-v181]").innerText()).includes("dreadlocks en grosse tresse"));
  assert.ok((await page.locator("[data-hunter-official-parts-v181]").innerText()).includes("biomask orné de pointes"));
  assert.deepEqual(errors, []);
} catch (error) {
  failure = String(error);
  if (page) await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }).catch(() => {});
  throw error;
} finally {
  writeFileSync(resolve(out, "interaction-report.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", results,
    failure, errors, missingLocalAssets: [...missing].sort(),
    scope: "Production archive, explicit actions and actual rendered-part selections in a browser fixture; no full-game or 1:1 art certification.",
  }, null, 2) + "\n");
  await browser?.close(); await new Promise(done => server.close(done));
  console.log(JSON.stringify({ status: failure ? "FAIL" : "PASS", linkedReferences: results.length, missingLocalAssets: missing.size }));
}
