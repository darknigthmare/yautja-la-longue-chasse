/** Browser proof for the production hound-order view and the real native input
 * consumer. Uses a quiet synthetic encounter; no campaign/art certification. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = path.join(root, "docs/gameplay");
const report = { schemaVersion: 3, scope: "Actual HoundOrdersV147, native input/stepGame and hound geometry; synthetic quiet encounter.",
  status: "RUNNING", assertions: [], browserErrors: [], failedRequests: [], screenshots: [] };
const client = `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {makeGameState,stepGame,attachHoundV147,updateHoundV147,nativeHoundLeashEnvironmentV1,houndUiV147,HoundOrdersV147} from './app/game/HuntCanvas';
import {defaultSave} from './app/game/save';
import {MISSION_BY_ID} from './app/game/data';
import {emptyHuntingHoundsV147,recruitHoundV147} from './app/game/systems/huntingHoundsV147';
import {reanchorHoundLeashV1} from './app/game/systems/houndLeashV1';
const save=defaultSave('2026-12-08T12:00:00.000Z'),mission=MISSION_BY_ID['jungle-vey'];
const state=makeGameState(mission,save.loadout,save.inventory,'hunter',save.appearance,false,false,1,save.exploration);
state.phase='tracking';state.paused=false;state.player.x=1300;state.player.y=state.world.floorY-state.player.height;
state.world={...state.world,platforms:[],covers:[],hazards:[],climbables:[]};
state.enemies=[];state.boss.active=false;state.insertion.companions=[];
state.insertion.patrolIds=[];state.insertion.alertedIds=[];
const input={pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),previousGamepadButtons:[],
 activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
const recruited=recruitHoundV147(emptyHuntingHoundsV147(),{id:'breche',name:'Brèche',catalogueId:'tracker-hound-2010'});
attachHoundV147(state,{...recruited.state.hounds[0],bond:100});state.houndFacingV147=1;
let geometry=nativeHoundLeashEnvironmentV1(state,save.appearance);
state.houndFieldV147.x=geometry.hand.x-geometry.collarOffset.x;
updateHoundV147(state,mission,input,0,null,true,save.appearance);
const view=createRoot(document.getElementById('review'));
function render(){view.render(<main><h1>Chaîne du molosse</h1><p>Commandes natives · rencontre de contrôle isolée</p>
 <button data-qa-pause onClick={()=>{state.paused=!state.paused;render();}}>{state.paused?'Reprendre':'Suspendre'}</button>
 <HoundOrdersV147 hound={houndUiV147(state)} disabled={state.paused} shortcut="C"
  onOrder={order=>{input.houndDirectOrderV147=order;tick();}}
  onLeash={attached=>{input.houndLeashCommandV1=attached;tick();}}
  onLeashLength={length=>{input.houndLeashLengthCommandV1=length;tick();}}/>
 <p role="status" data-qa-feedback>{state.message}</p></main>);}
function tick(){stepGame(state,mission,save.loadout,save.inventory,save.appearance,'hunter',input,1/60,()=>{});render();}
window.HoundLeashReviewV3={snapshot:()=>JSON.parse(JSON.stringify({field:state.houndFieldV147,paused:state.paused,message:state.message})),
 place:(span)=>{geometry=nativeHoundLeashEnvironmentV1(state,save.appearance);const field=state.houndFieldV147;
  field.x=geometry.hand.x-geometry.collarOffset.x+span;
  field.leashV1=reanchorHoundLeashV1(field.leashV1,geometry.hand,{x:field.x+geometry.collarOffset.x,y:field.y+geometry.collarOffset.y},geometry.obstacles);
  if(!field.leashV1)throw Error('Synthetic placement cannot fit current chain');render();}};
render();
`;
const bundle = await build({ stdin: { contents: client, resolveDir: root, loader: "tsx" }, bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outfile: path.join(root, "work-local/hound-leash-v3/review.js"),
  jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "expose-native-hound-qa", setup(build) {
    build.onLoad({ filter: /[\\/]HuntCanvas\.tsx$/ }, async args => ({ loader: "tsx", resolveDir: path.dirname(args.path),
      contents: await fs.readFile(args.path, "utf8") + `\nexport {makeGameState,stepGame,attachHoundV147,updateHoundV147,nativeHoundLeashEnvironmentV1,houndUiV147,HoundOrdersV147};` }));
  } }],
});
const routes = new Map(bundle.outputFiles.map(file => [`/${path.basename(file.path)}`, file.contents]));
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/review.css"><title>Chaîne · contrôle natif</title>
<style>*{box-sizing:border-box}body{margin:0;background:#081713;color:#e8f7f1;font:14px/1.5 Arial,sans-serif}main{max-width:980px;margin:40px auto;padding:16px}h1{font-size:24px}main>button{margin:0 0 16px;padding:12px;border:1px solid #728f7c;border-radius:4px;background:#152d24;color:inherit}</style>
</head><body><div id="review"></div><script src="/review.js"></script></body></html>`;
let server, browser, page;
function pass(name) { report.assertions.push(name); console.log(`PASS ${name}`); }
try {
  server = createServer((request, response) => {
    const pathname = new URL(request.url, "http://127.0.0.1").pathname;
    if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); response.end(html); }
    else if (routes.has(pathname)) { response.writeHead(200, { "Content-Type": pathname.endsWith(".css") ? "text/css" : "text/javascript" }); response.end(routes.get(pathname)); }
    else { response.writeHead(404); response.end("Missing fixture resource"); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  report.browser = browser.version();
  page = await browser.newPage({ viewport: { width: 1100, height: 600 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => report.browserErrors.push(error.message));
  page.on("requestfailed", request => report.failedRequests.push(request.failure()?.errorText));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
  await page.goto(origin, { waitUntil: "load" });
  const choices = page.locator("[data-hound-leash-length-choice]");
  await choices.first().waitFor(); assert.equal(await choices.count(), 3);
  const snapshot = () => page.evaluate(() => window.HoundLeashReviewV3.snapshot());
  const length = value => page.locator(`[data-hound-leash-length-choice="${value}"]`);
  await length(360).click(); assert.equal((await snapshot()).field.leashV1.length, 360);
  assert.equal(await length(360).getAttribute("aria-pressed"), "true");
  pass("native long-chain click updates the simulation and selected state");
  await page.evaluate(() => window.HoundLeashReviewV3.place(155));
  await length(100).click(); assert.equal((await snapshot()).field.leashV1.length, 360);
  assert.match((await snapshot()).message, /Rappelle le chien/);
  pass("shortening out of reach is refused with visible native feedback");
  await page.evaluate(() => window.HoundLeashReviewV3.place(0));
  await length(100).focus(); await page.keyboard.press("Enter");
  assert.equal((await snapshot()).field.leashV1.length, 100);
  pass("keyboard activation accepts a reachable short chain");
  await page.locator("[data-qa-pause]").click();
  for (const button of await choices.all()) assert.equal(await button.isDisabled(), true);
  const paused = await snapshot(); await page.waitForTimeout(100);
  assert.deepEqual(await snapshot(), paused);
  await page.locator("[data-qa-pause]").click();
  await page.locator("[data-hound-leash-toggle]").click();
  assert.equal((await snapshot()).field.leashV1.attached, false);
  assert.equal(await choices.count(), 0);
  await page.locator("[data-hound-leash-toggle]").click();
  assert.equal((await snapshot()).field.leashV1.length, 100);
  pass("pause disables changes and release/reclip retains the chosen length");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  for (const button of await choices.all()) assert.ok((await button.boundingBox()).height >= 44);
  await fs.mkdir(directory, { recursive: true });
  const image = "hound-leash-controls-v3-mobile.png";
  await page.locator("main").screenshot({ path: path.join(directory, image) }); report.screenshots.push(`docs/gameplay/${image}`);
  pass("390px view fits without horizontal overflow and keeps 44px touch targets");
  assert.deepEqual(report.browserErrors, []); assert.deepEqual(report.failedRequests, []);
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.error = error instanceof Error ? error.stack : String(error); process.exitCode = 1;
} finally {
  await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "hound-leash-controls-v3-browser-qa.json"), JSON.stringify(report, null, 2) + "\n");
}
console.log(JSON.stringify(report, null, 2));
