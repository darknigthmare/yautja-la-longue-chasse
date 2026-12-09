// Actual production panel and reducers with an acknowledged localStorage
// callback fixture. Real campaign writes are exercised separately in tests.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";
const root = process.cwd(), out = resolve(process.env.PREDATION_QA_OUTPUT || "work/life-paths-v2/badblood");
await mkdir(out, { recursive: true });
const runtime = await build({ stdin: { contents: `export { defaultSave } from './app/game/save';
  export * from './app/game/systems/badBloodPredationV2';`, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", minify: true, logLevel: "silent" });
const api = await import(`data:text/javascript;base64,${Buffer.from(runtime.outputFiles[0].contents).toString("base64")}`);
const seed = api.defaultSave("2026-12-01T10:00:00.000Z");
seed.profile = { ...seed.profile, rankId: "blooded", acquiredRankIdV166: "blooded", honor: 5000 };
const compiled = await build({ stdin: { contents: `import React,{useState,useRef} from 'react'; import {createRoot} from 'react-dom/client'; import Panel from './app/game/BadBloodPredationPanelV2'; import {actBadBloodPredationV2} from './app/game/systems/badBloodPredationV2'; const seed=${JSON.stringify(seed)}; function App(){ const [save,setSave]=useState(()=>JSON.parse(localStorage.getItem('predation-v2')||'null')||seed); const [disabled,setDisabled]=useState(false); const current=useRef(save); window.__qaSave=save; window.__qaSetDisabled=setDisabled; const onCommand=command=>{window.__qaCommandCount=(window.__qaCommandCount??0)+1;const outcome=actBadBloodPredationV2(current.current,command);if(!outcome.ok)return outcome;if(window.__qaFailSave)return {ok:false,message:'Écriture refusée par la recette de stockage.'};localStorage.setItem('predation-v2',JSON.stringify(outcome.save));current.current=outcome.save;setSave(outcome.save);return {ok:true,message:outcome.message};};return <Panel save={save} onCommand={onCommand} disabled={disabled}/>;} createRoot(document.getElementById('root')).render(<App/>);`, resolveDir: root, loader: "tsx" }, bundle: true, jsx: "automatic", minify: true, define: { "process.env.NODE_ENV": '"production"' }, write: false, format: "esm", platform: "browser", loader: { ".css": "local-css" }, outdir: "/tmp/predation-ui-memory", logLevel: "silent" });
const js = compiled.outputFiles.find(file => file.path.endsWith(".js")).contents, css = compiled.outputFiles.find(file => file.path.endsWith(".css")).contents;
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  if (path === "/app.js") { response.writeHead(200, { "content-type": "application/javascript" }); response.end(js); }
  else if (path === "/app.css") { response.writeHead(200, { "content-type": "text/css" }); response.end(css); }
  else if (path === "/") { response.writeHead(200, { "content-type": "text/html" }); response.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:16px;background:#0d1416;font-family:Arial,sans-serif}#root{max-width:1180px;margin:auto}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>'); }
  else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ executablePath: process.env.PREDATION_QA_BROWSER || (existsSync("/tmp/chromium") ? "/tmp/chromium" : undefined), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [], actions = [], disabledChecks = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.getByRole("heading", { name: "Chasser les siens", exact: true }).waitFor();
  const field = page.locator("[data-predation-field]");
  const frozenSnapshot = () => page.evaluate(() => ({ calls: window.__qaCommandCount ?? 0,
    save: JSON.stringify(window.__qaSave), stored: localStorage.getItem("predation-v2") }));
  const verifyDisabled = async (phase, button) => {
    const hasField = await field.count() > 0;
    if (hasField) await field.focus();
    const before = await frozenSnapshot();
    await page.evaluate(() => window.__qaSetDisabled(true));
    await page.waitForFunction(() => document.querySelector("[data-predation-panel]")?.getAttribute("data-predation-disabled") === "true");
    assert.equal(await page.locator("[data-predation-panel] button").evaluateAll(buttons => buttons.length > 0 && buttons.every(button => button.disabled)), true);
    assert.match(await page.getByRole("status").innerText(), /Commandes temporairement suspendues/);
    if (hasField) {
      assert.equal(await field.getAttribute("aria-disabled"), "true");
      assert.equal(await field.getAttribute("tabindex"), "-1");
      await page.keyboard.press("ArrowUp"); await page.keyboard.press("g");
      await field.dispatchEvent("keydown", { key: "ArrowRight", bubbles: true });
    }
    await button.click({ force: true });
    await button.dispatchEvent("click");
    assert.deepEqual(await frozenSnapshot(), before, "disabled suppresses callbacks as well as writes during " + phase);
    if (phase === "field") await page.screenshot({ path: resolve(out, "disabled-controls-desktop.png"), fullPage: true });
    await page.evaluate(() => window.__qaSetDisabled(false));
    await page.waitForFunction(() => document.querySelector("[data-predation-panel]")?.getAttribute("data-predation-disabled") === "false");
    assert.equal(await button.isEnabled(), true, "the same pending action is available after resuming");
    disabledChecks.push({ phase, callbacksBlocked: true, pointerBlocked: true, keyboardBlocked: hasField, stateAndStorageUnchanged: true, resumeAvailable: true });
  };
  assert.equal(await page.getByRole("button", { name: "Examiner cette approche" }).count(), 4);
  await page.screenshot({ path: resolve(out, "dossier-desktop.png"), fullPage: true });
  await page.getByRole("button", { name: "Examiner cette approche" }).first().click();
  await verifyDisabled("approach-confirmation", page.getByRole("button", { name: "Entrer dans le secteur" }));
  await page.getByRole("button", { name: "Entrer dans le secteur" }).click();
  const state = () => page.evaluate(() => window.__qaSave);
  const view = async () => api.getBadBloodPredationViewV2(await state()).active;
  await verifyDisabled("field", page.getByRole("button", { name: "Avancer", exact: true }));
  await field.focus(); await page.keyboard.press("ArrowLeft");
  assert.equal((await view()).run.turn, 0, "invalid boundary movement is not saved");
  const moveKeys = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", observe: "e", strike: "f", guard: "g", extract: "x" };
  const send = async action => {
    const before = (await state()).badBloodPredationV2.revision;
    await field.focus(); await page.keyboard.press(moveKeys[action]);
    await page.waitForFunction(revision => window.__qaSave.badBloodPredationV2.revision > revision, before);
    actions.push(action);
  };
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const path = (active, predicate) => {
    const queue = [{ x: active.run.x, y: active.run.y, first: null }], seen = new Set([`${active.run.x},${active.run.y}`]);
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const here = queue[cursor]; if (predicate(here)) return here.first;
      for (const [action, dx, dy] of [["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]]) {
        const p = { x: here.x + dx, y: here.y + dy }, key = `${p.x},${p.y}`;
        if (p.x < 0 || p.y < 0 || p.x >= 8 || p.y >= 6 || seen.has(key) || active.target.walls.some(w => distance(w, p) === 0) || !active.run.killed && distance(active.run.target, p) === 0) continue;
        seen.add(key); queue.push({ ...p, first: here.first ?? action });
      }
    }
    throw Error("No physical route");
  };
  for (let n = 0; n < 60; n++) {
    const active = await view();
    if (active.run.observed && distance(active.run, active.run.target) === 1) break;
    await send(!active.run.observed && distance(active.run, active.run.target) <= 4 ? "observe" : path(active, p => distance(p, active.run.target) === 1));
  }
  const before = await state();
  assert.equal(before.justice.declaration, "recognized");
  await page.getByRole("button", { name: "Choisir d’attaquer ce Yautja" }).click();
  await verifyDisabled("attack-confirmation", page.getByRole("button", { name: "Attaquer délibérément", exact: true }));
  await page.evaluate(() => { window.__qaFailSave = true; });
  await page.getByRole("button", { name: "Attaquer délibérément", exact: true }).click();
  assert.equal((await state()).badBloodPredationV2.revision, before.badBloodPredationV2.revision);
  assert.equal((await state()).justice.incidents.length, 0);
  await page.evaluate(() => { window.__qaFailSave = false; });
  await page.getByRole("button", { name: "Attaquer délibérément", exact: true }).click();
  await page.waitForFunction(() => window.__qaSave.justice.declaration === "bad-blood");
  assert.equal((await state()).profile.honor, 4880);
  await page.reload(); await field.waitFor();
  assert.equal((await view()).run.attacked, true);
  for (let n = 0; n < 50 && !(await view()).run.killed; n++) {
    const active = await view();
    assert.equal(active.run.phase, "field", active.run.log);
    await send(distance(active.run, active.run.target) > 1 ? path(active, p => distance(p, active.run.target) === 1) : (active.run.turn + 1) % 3 === 0 ? "guard" : "strike");
  }
  assert.equal((await state()).justice.incidents[0].kind, "yautja-murder");
  await page.screenshot({ path: resolve(out, "encounter-desktop.png"), fullPage: true });
  for (let n = 0; n < 50; n++) { const active = await view(); if (active.run.x === 0 && active.run.y === 5) break; await send(path(active, p => p.x === 0 && p.y === 5)); }
  await send("extract");
  assert.equal(api.getBadBloodPredationViewV2(await state()).cells, 0, "extraction is separate from durable debrief");
  await verifyDisabled("debrief", page.getByRole("button", { name: "Enregistrer le retour · 2 circuits" }));
  await page.getByRole("button", { name: "Enregistrer le retour · 2 circuits" }).click();
  await page.waitForFunction(() => window.__qaSave.badBloodPredationV2.active === null);
  assert.equal(api.getBadBloodPredationViewV2(await state()).cells, 2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Examiner cette approche" }).nth(1).click();
  await page.getByRole("button", { name: "Entrer dans le secteur" }).click();
  await page.getByRole("button", { name: "Avancer", exact: true }).click();
  assert.equal((await view()).run.y, 4);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: resolve(out, "encounter-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Quitter l’approche sans butin" }).click();
  await verifyDisabled("withdrawal-confirmation", page.getByRole("button", { name: "Confirmer le repli" }));
  await page.getByRole("button", { name: "Confirmer le repli" }).click();
  await page.waitForFunction(() => window.__qaSave.badBloodPredationV2.active === null);
  assert.equal(api.getBadBloodPredationViewV2(await state()).kills, 1);
  assert.equal(api.getBadBloodPredationViewV2(await state()).attacks, 1, "the peaceful second approach creates no second offence");
  assert.deepEqual(errors, []);
  const report = { scope: "Actual BadBloodPredationPanelV2 + production reducer, localStorage acknowledgement fixture; no full GameClient or native HuntCanvas claim", desktop: "1280x900", mobile: "390x844", keyboardGestures: actions.length,
    originalTargetsShown: 4, explicitFirstAttack: true, deniedWriteKeepsCrimeAndPositionAbsent: true, reloadAfterAssault: true, defenceAndMurderPlayed: true, extractionSeparateFromDebrief: true, circuits: 2, peacefulTouchWithdrawal: true, noMobileOverflow: true, disabledChecks, pageErrors: errors };
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2)); console.log("QA SUCCESS", JSON.stringify(report));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
