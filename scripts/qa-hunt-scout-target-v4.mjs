/** Browser proof for the production scout editor/orders and the real native
 * target/command/flight functions. The encounter is deliberately quiet and
 * synthetic. It does not certify a complete campaign or artistic fidelity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = path.join(root, "docs/gameplay");
const sha256 = value => createHash("sha256").update(value).digest("hex");
const report = { schemaVersion: 4, verifiedOn: "2026-12-08", status: "RUNNING",
  scope: "Actual HuntScoutOrdersV1/HuntScoutTargetV4, native target/command/flight functions and extracted production pointer/blur/Escape handlers; synthetic quiet mission, manually stepped simulation.",
  limitations: ["The full HuntCanvas React lifecycle and campaign are not mounted.",
    "Persistence emissions from the production blur handler are a no-op in this isolated fixture.",
    "Native audio and preview controllers are bound without output ports; this scout fixture does not qualify audible playback.",
    "The browser dispatches a blur event; operating-system focus transitions are not exercised.",
    "A native Falconer sprite is rendered, but this test does not certify art or canon fidelity."],
  assertions: [], browserErrors: [], failedRequests: [], screenshots: [], sourceHashes: {} };

const client = String.raw`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {makeGameState,stepGame,issueHuntScoutCommandV1,updateReconDrone,huntScoutWorldV1,
  refreshHuntScoutTargetV4,drawHuntScoutTargetV4,createScoutTargetReviewHandlersV4,VIEW_WIDTH,VIEW_HEIGHT} from './app/game/HuntCanvas';
import HuntScoutOrdersV1 from './app/game/HuntScoutOrdersV1';
import HuntScoutTargetV4 from './app/game/HuntScoutTargetV4';
import {huntScoutTargetBoundsV4} from './app/game/systems/huntScoutTargetV4';
import {HUNT_SUPPORT_ART_V1} from './app/game/huntSupportArtV1';
import {drawHuntScoutV1} from './app/game/huntScoutRenderingV1';
import {defaultSave} from './app/game/save';
import {MISSION_BY_ID} from './app/game/data';

const kind='falconer-drone', mission=MISSION_BY_ID['jungle-vey'];
const view=createRoot(document.getElementById('review')), bank={};
let state,input,save,handlers,commandCount=0,sceneKeys=[],lastSpriteDrawn=false;
const plain=value=>JSON.parse(JSON.stringify(value));
function currentScout(){return state.player.weaponMechanics.scoutsV1[kind];}
function setup(){
  if(handlers){window.removeEventListener('blur',handlers.onBlur);window.removeEventListener('keydown',handlers.onKeyDown);handlers.dispose();}
  save=defaultSave('2026-12-08T12:00:00.000Z');
  save.loadout.weaponIds=['wristblades','recon-drone'];
  save.inventory.weaponUpgrades['recon-drone']=0;
  save.appearance.producedArsenalSelections={'recon-drone':kind};
  state=makeGameState(mission,save.loadout,save.inventory,'hunter',save.appearance,false,false,1,save.exploration);
  state.phase='tracking';state.paused=false;
  state.world={...state.world,width:3200,floorY:720,platforms:[],covers:[],hazards:[],climbables:[]};
  state.player.x=1050;state.player.y=state.world.floorY-state.player.height;state.player.facing=1;
  state.player.activeWeaponSlot=0;state.player.weaponAmmo=[-1,-1];state.player.energy=100;state.player.weaponCooldown=0;
  state.energyWeaponsLocked=false;state.cameraX=800;state.cameraY=120;
  state.enemies=[];state.boss.active=false;state.insertion.companions=[];
  state.insertion.patrolIds=[];state.insertion.alertedIds=[];
  input={pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),previousGamepadButtons:[],
    activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
  commandCount=0;sceneKeys=[];
  handlers=createScoutTargetReviewHandlersV4(state,input,mission,save.loadout,save.appearance,{
    render,pressAction:action=>input.pressed.add(action),beginTouchHold:action=>input.touchHeld.add(action),
    sceneKey:event=>{sceneKeys.push(event.code);if(event.code==='ArrowLeft')input.keyboardHeld.add('left');}
  });
  window.addEventListener('blur',handlers.onBlur);window.addEventListener('keydown',handlers.onKeyDown);
  issueHuntScoutCommandV1(state,mission,save.loadout,save.inventory,save.appearance,{kind,command:{type:'deploy'}});
  for(let frame=0;frame<120;frame++)updateReconDrone(state,save.loadout,save.appearance,1/60);
}
function send(command){
  commandCount++;
  issueHuntScoutCommandV1(state,mission,save.loadout,save.inventory,save.appearance,{kind,command});
  refreshHuntScoutTargetV4(state,true);render();
}
function advance(seconds){
  for(let frame=0;frame<Math.round(seconds*60);frame++){
    state.elapsed+=1/60;updateReconDrone(state,save.loadout,save.appearance,1/60);
  }
  render();
}
function togglePause(){
  if(state.paused){state.paused=false;input.pressed.clear();}
  else{input.pressed.add('pause');stepGame(state,mission,save.loadout,save.inventory,save.appearance,'hunter',input,1/60,()=>{});}
  render();
}
function App(){
  const target=state.scoutTargetV4, bounds=target?huntScoutTargetBoundsV4(kind,huntScoutWorldV1(state)):null;
  return <main><header><p className="kicker">RECONNAISSANCE · CONTRÔLE NATIF V4</p><h1>Choisir, vérifier, envoyer</h1>
    <p>Composants et commandes de production · terrain de contrôle isolé</p></header>
    <div className="toolbar"><button type="button" data-qa-pause onClick={togglePause}>{state.paused?'Reprendre':'Suspendre'}</button>
      <button type="button" data-qa-reset onClick={()=>{setup();render();}}>Réinitialiser la rencontre</button>
      <span data-qa-clock>Caméra ({state.cameraX}, {state.cameraY}) · temps simulé {currentScout().elapsedSeconds.toFixed(2)} s</span></div>
    <canvas width={VIEW_WIDTH} height={VIEW_HEIGHT} tabIndex={0} aria-label="Terrain de contrôle de reconnaissance"
      data-qa-canvas onPointerMove={handlers.onPointerMove} onPointerDown={handlers.onPointerDown}
      onContextMenu={event=>event.preventDefault()} style={{cursor:target?.selecting?'crosshair':'default'}} />
    <p className="legend">Le repère « Portage » indique l’ancrage du porteur. Le drone et le réticule utilisent leurs rendus natifs.</p>
    <div className="panels"><HuntScoutOrdersV1 kind={kind} scout={currentScout()} owner={huntScoutWorldV1(state).owner}
      disabled={state.paused} target={target?.selecting===false?target.point:null} orderPreviews={state.scoutTargetPreviewsV4}
      onRequestTarget={order=>handlers.request({type:'begin',order})} onCommand={send}/>
      {target&&bounds&&<HuntScoutTargetV4 state={target} bounds={bounds} disabled={state.paused}
        preview={state.scoutTargetPreviewsV4?.[target.order]}
        onPoint={point=>handlers.request({type:'point',point})}
        onCancel={()=>handlers.request({type:'cancel'})}
        onChooseCanvas={()=>handlers.request({type:'reselect'})}
        onViewCenter={()=>handlers.request({type:'center'})}/>}</div>
    <p role="status" data-qa-feedback>{state.message}</p>
  </main>;
}
function paint(){
  const canvas=document.querySelector('[data-qa-canvas]');if(!canvas)return;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,VIEW_WIDTH,VIEW_HEIGHT);
  ctx.fillStyle='#0a1c24';ctx.fillRect(0,0,VIEW_WIDTH,VIEW_HEIGHT);ctx.save();ctx.translate(-state.cameraX,-state.cameraY);
  ctx.lineWidth=1;ctx.strokeStyle='#1d3943';ctx.beginPath();
  for(let x=Math.floor(state.cameraX/80)*80;x<=state.cameraX+VIEW_WIDTH;x+=80){ctx.moveTo(x,state.cameraY);ctx.lineTo(x,state.cameraY+VIEW_HEIGHT);}
  for(let y=Math.floor(state.cameraY/80)*80;y<=state.cameraY+VIEW_HEIGHT;y+=80){ctx.moveTo(state.cameraX,y);ctx.lineTo(state.cameraX+VIEW_WIDTH,y);}
  ctx.stroke();ctx.fillStyle='#163a31';ctx.fillRect(state.cameraX,state.world.floorY,VIEW_WIDTH,VIEW_HEIGHT);
  for(const obstacle of huntScoutWorldV1(state).obstacles){ctx.fillStyle='#665447';ctx.fillRect(obstacle.x,obstacle.y,obstacle.width,obstacle.height);}
  const owner=huntScoutWorldV1(state).owner;
  ctx.strokeStyle='#b8cdbb';ctx.lineWidth=2;ctx.strokeRect(owner.x-7,owner.y-7,14,14);
  ctx.font='15px sans-serif';ctx.fillStyle='#c9dcd2';ctx.textAlign='center';ctx.fillText('Portage',owner.x,owner.y+28);
  lastSpriteDrawn=drawHuntScoutV1(ctx,bank,currentScout());drawHuntScoutTargetV4(ctx,state);ctx.restore();
}
function render(){flushSync(()=>view.render(<App/>));paint();}
window.ScoutTargetReviewV4={ready:false,snapshot:()=>plain({scout:currentScout(),target:state.scoutTargetV4??null,
  previews:state.scoutTargetPreviewsV4??null,energy:state.player.energy,ammo:state.player.weaponAmmo,
  melee:state.player.melee,pressed:[...input.pressed],held:[...input.keyboardHeld],pending:input.scoutCommandV1??null,
  pointer:input.pointerScreen,paused:state.paused,phase:state.phase,player:{x:state.player.x,y:state.player.y},
  camera:{x:state.cameraX,y:state.cameraY,width:VIEW_WIDTH,height:VIEW_HEIGHT},message:state.message,commandCount,sceneKeys,lastSpriteDrawn}),
  reset:()=>{setup();render();},advance,command:send,
  point:point=>handlers.request({type:'point',point}),
  resource:value=>{currentScout().resource=value;refreshHuntScoutTargetV4(state,true);render();},
  obstacle:point=>{state.world.platforms=point?[{id:'scout-review-wall',x:point.x-25,y:point.y-25,width:50,height:50,collision:'solid'}]:[];
    refreshHuntScoutTargetV4(state,true);render();},
  queue:()=>{input.scoutCommandV1={kind,command:{type:'scout',point:{x:1450,y:400}}};input.pressed.add('melee');},
};
async function start(){
  for(const id of ['falconer-flight-right','falconer-flight-left']){
    const asset=HUNT_SUPPORT_ART_V1.find(row=>row.id===id);if(!asset)throw Error('Missing native scout image '+id);
    const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Failed native image '+asset.src));image.src=asset.src;});bank[id]=image;
  }
  setup();render();window.ScoutTargetReviewV4.ready=true;
}
start().catch(error=>{document.body.dataset.qaError=error.message;throw error;});
`;

function matchSource(source, expression, name) {
  const match = source.match(expression);
  assert.ok(match, `Production ${name} handler changed; update the QA extraction deliberately`);
  return match[1];
}
function nativeAdapter(source) {
  const updatePointer = matchSource(source, /const updatePointerScreen = useCallback\(\s*([\s\S]*?),\s*\[\],\s*\);/, "pointer-coordinate");
  const pointer = matchSource(source, /onPointerMove=\{updatePointerScreen\}\s*onPointerDown=\{([\s\S]*?)\}\s*onPointerUp=/, "pointer-down");
  const blur = matchSource(source, /(const onBlur = \(\) => \{[\s\S]*?\n    \};)\s*pauseForHostRef\.current=onBlur;/, "blur");
  const stopVocals = matchSource(source, /^    (const stopVocals = .*;)$/m, "owned audio release");
  const previewLifecycle = matchSource(source, /(let publishedMimicryPreviewV277:[\s\S]*?)\n    const stopVocals =/, "preview release and publication");
  const keyboard = matchSource(source, /(const onGameplayKeyDown = \(event: KeyboardEvent\) => \{[\s\S]*?\n    \};)\s*scoutTargetActionRefV4\.current/, "Escape");
  const request = matchSource(source, /(scoutTargetActionRefV4\.current = request => \{[\s\S]*?\n    \};)\s*window\.addEventListener\("keydown"/, "target-action");
  report.productionEventHandlerHashes = Object.fromEntries(Object.entries({ updatePointer, pointer, blur, keyboard, request, stopVocals, previewLifecycle })
    .map(([name, value]) => [name, sha256(value)]));
  return `
export {makeGameState,stepGame,issueHuntScoutCommandV1,updateReconDrone,huntScoutWorldV1,
  refreshHuntScoutTargetV4,drawHuntScoutTargetV4,VIEW_WIDTH,VIEW_HEIGHT};
export function createScoutTargetReviewHandlersV4(game,input,mission,loadout,runtimeAppearance,callbacks){
  const inputRef={current:input},scoutTargetActionRefV4={current:()=>false};
  const setUi=callbacks.render,pressAction=callbacks.pressAction,beginTouchHold=callbacks.beginTouchHold,onKeyDown=callbacks.sceneKey;
  const externallyPausedRef={current:false},openingActive=false,persistHuntRef={current:undefined},emitPersistence=()=>{};
  let lastObservedPaused=false;
  const vocalAudio=null,mimicryAudioV275=createMimicryAudioV275({});
  const mimicryPreviewV277=createMimicryPreviewV277({availableClipIds:game.mimicryAvailableClipIdsV275});
  const setMimicryPreviewStateV277=()=>{};
  ${previewLifecycle}
  ${stopVocals}
  const updatePointerScreen=(${updatePointer});
  const onPointerDown=(${pointer});
  ${blur}
  ${keyboard}
  ${request}
  return {onPointerMove:updatePointerScreen,onPointerDown,onBlur,onKeyDown:onGameplayKeyDown,
    request:request=>scoutTargetActionRefV4.current(request),
    dispose:()=>{mimicryPreviewV277.dispose();mimicryAudioV275.dispose();}};
}
`;
}

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><link rel="stylesheet" href="/review.css"><title>Éclaireur · point choisi V4</title>
<style>*{box-sizing:border-box}body{margin:0;background:#07141a;color:#e5f1eb;font:14px/1.5 Arial,sans-serif}main{max-width:1120px;margin:20px auto;padding:16px;min-width:0}header p{margin:5px 0 12px;color:#a8c5bd}.kicker{letter-spacing:.13em;font-size:11px}h1{font-size:clamp(23px,4vw,32px);line-height:1.2;margin:5px 0 10px}.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.toolbar button{min-height:44px;padding:8px 12px;border:1px solid #6f9c8b;border-radius:5px;background:#16332d;color:inherit}.toolbar span{font-size:11px;color:#a9c2b8}canvas{display:block;width:100%;height:auto;border:1px solid #5f8e87;border-radius:8px;touch-action:none}canvas:focus-visible{outline:3px solid #f3d88d;outline-offset:3px}.legend{font-size:11px;color:#a8c4ba;margin:7px 0 14px}.panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}.panels>*{min-width:0}[data-qa-feedback]{min-height:1.5em;color:#d9d4a0}@media(max-width:760px){main{margin:8px auto;padding:12px}.panels{grid-template-columns:minmax(0,1fr)}.toolbar button{flex:1 1 130px}}</style>
</head><body><div id="review"></div><script src="/review.js"></script></body></html>`;

let server, browser, context, page;
function pass(name) { report.assertions.push(name); console.log(`PASS ${name}`); }
async function capture(name) {
  await fs.mkdir(directory, { recursive: true });
  await page.locator("main").screenshot({ path: path.join(directory, name) });
  report.screenshots.push(`docs/gameplay/${name}`);
}
try {
  const sourcePaths = ["app/game/HuntCanvas.tsx", "app/game/HuntScoutOrdersV1.tsx", "app/game/HuntScoutOrdersV1.module.css",
    "app/game/HuntScoutTargetV4.tsx", "app/game/HuntScoutTargetV4.module.css", "app/game/systems/huntScoutV1.ts",
    "app/game/systems/huntScoutTargetV4.ts", "app/game/huntScoutRenderingV1.ts", "app/game/data/huntSupportArtV1.json",
    "scripts/qa-hunt-scout-target-v4.mjs"];
  const files = await Promise.all(sourcePaths.map(async filename => [filename, await fs.readFile(path.join(root, filename))]));
  report.sourceHashes = Object.fromEntries(files.map(([filename, contents]) => [filename, sha256(contents)]));
  const source = files[0][1].toString("utf8"), adapter = nativeAdapter(source);
  const bundle = await build({ stdin: { contents: client, resolveDir: root, loader: "tsx" }, bundle: true, write: false,
    format: "iife", platform: "browser", target: "es2022", outfile: path.join(root, "work-local/hunt-scout-target-v4/review.js"),
    jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent", external: ["/game/*", "/assets/*"],
    plugins: [{ name: "expose-native-scout-qa", setup(build) {
      build.onLoad({ filter: /[\\/]HuntCanvas\.tsx$/ }, args => ({ loader: "tsx", resolveDir: path.dirname(args.path), contents: source + adapter }));
    } }],
  });
  const routes = new Map(bundle.outputFiles.map(file => [`/${path.basename(file.path)}`, file.contents]));
  const manifest = JSON.parse(files.find(([name]) => name.endsWith("huntSupportArtV1.json"))[1].toString("utf8"));
  report.nativeAssets = [];
  for (const id of ["falconer-flight-right", "falconer-flight-left"]) {
    const asset = manifest.assets.find(row => row.id === id); assert.ok(asset, id);
    const native = await fs.readFile(path.join(root, "public", asset.src));
    assert.equal(sha256(native), asset.sha256, `Unchanged native bytes for ${id}`);
    routes.set(asset.src, native); report.nativeAssets.push({ id, src: asset.src, sha256: asset.sha256, artStatus: asset.artStatus });
  }
  server = createServer((request, response) => {
    const pathname = new URL(request.url, "http://127.0.0.1").pathname;
    if (pathname === "/") { response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); response.end(html); }
    else if (routes.has(pathname)) { response.writeHead(200, { "Content-Type": pathname.endsWith(".css") ? "text/css" : pathname.endsWith(".png") ? "image/png" : "text/javascript" }); response.end(routes.get(pathname)); }
    else { response.writeHead(404); response.end("Missing fixture resource"); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--js-flags=--max-old-space-size=768", "--no-zygote", "--single-process"] });
  report.browser = browser.version();
  context = await browser.newContext({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 1, hasTouch: true });
  page = await context.newPage();
  page.on("pageerror", error => report.browserErrors.push(error.message));
  page.on("requestfailed", request => report.failedRequests.push(request.failure()?.errorText));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort("blockedbyclient"));
  await page.goto(origin, { waitUntil: "load" });
  await page.waitForFunction(() => window.ScoutTargetReviewV4?.ready || document.body.dataset.qaError);
  assert.equal(await page.evaluate(() => document.body.dataset.qaError ?? null), null);
  const snapshot = () => page.evaluate(() => window.ScoutTargetReviewV4.snapshot());
  const command = type => page.locator(`[data-scout-command="${type}"]`);
  const action = type => page.locator(`[data-scout-target-action="${type}"]`);
  const canvas = page.locator("[data-qa-canvas]");
  const starting = await snapshot();
  assert.equal(starting.scout.phase, "following"); assert.equal(starting.lastSpriteDrawn, true);
  assert.equal(starting.target, null); assert.equal(starting.commandCount, 0);
  await command("scout").click(); assert.equal((await snapshot()).target.selecting, true);
  const beforePick = await snapshot(), box = await canvas.boundingBox(); assert.ok(box);
  await page.mouse.click(box.x + box.width * 0.47, box.y + box.height * 0.42);
  const selected = await snapshot();
  assert.equal(selected.target.selecting, false);
  assert.ok(Math.abs(selected.target.point.x - (beforePick.camera.x + beforePick.camera.width * 0.47)) < 2);
  assert.ok(Math.abs(selected.target.point.y - (beforePick.camera.y + beforePick.camera.height * 0.42)) < 2);
  assert.deepEqual(selected.target.point, { x: selected.pointer.x + selected.camera.x, y: selected.pointer.y + selected.camera.y });
  for (const key of ["scout", "energy", "ammo", "melee", "commandCount"]) assert.deepEqual(selected[key], beforePick[key], key);
  assert.equal(selected.pressed.includes("melee"), false); assert.equal(selected.previews.scout.accepted, true);
  assert.equal(await command("scout").innerText(), "Reconnaître ici");
  pass("native canvas handlers convert scaled screen coordinates through the live camera without spending resources or queuing melee");
  await capture("hunt-scout-target-v4-desktop-selected.png");

  const chosen = selected.target.point;
  await command("scout").click();
  const ordered = await snapshot();
  assert.equal(ordered.scout.phase, "scouting"); assert.deepEqual(ordered.scout.goal, chosen);
  assert.equal(ordered.scout.x, selected.scout.x); assert.equal(ordered.scout.y, selected.scout.y);
  assert.equal(ordered.commandCount, 1); assert.equal(ordered.energy, selected.energy); assert.equal(ordered.scout.resource, selected.scout.resource);
  await page.evaluate(() => window.ScoutTargetReviewV4.advance(5));
  const arrived = await snapshot();
  assert.equal(arrived.scout.phase, "holding"); assert.ok(Math.hypot(arrived.scout.x - chosen.x, arrived.scout.y - chosen.y) < 6);
  assert.ok(arrived.scout.resource < selected.scout.resource);
  pass("only the explicit order calls the native command adapter, followed by physical battery-consuming flight to the selected point");

  await page.evaluate(() => window.ScoutTargetReviewV4.reset());
  await command("scout").click();
  const blockedPoint = { x: 1450, y: 400 };
  await page.evaluate(point => { window.ScoutTargetReviewV4.point(point); window.ScoutTargetReviewV4.obstacle(point); }, blockedPoint);
  const blocked = await snapshot();
  assert.equal(blocked.previews.scout.reason, "blocked"); assert.equal(await command("scout").isDisabled(), true);
  assert.match(await page.locator('[data-scout-target-preview="refused"]').innerText(), /Aucun passage aérien/);
  await page.evaluate(point => window.ScoutTargetReviewV4.command({ type: "scout", point }), blockedPoint);
  assert.deepEqual((await snapshot()).scout, blocked.scout); assert.match((await snapshot()).message, /Aucun passage aérien/);
  await capture("hunt-scout-target-v4-obstacle-refused.png");
  pass("an obstacle point remains visible, disables confirmation and is independently refused by the native command consumer");

  await page.evaluate(() => { window.ScoutTargetReviewV4.obstacle(null); window.ScoutTargetReviewV4.resource(0.25); });
  const tired = await snapshot();
  assert.equal(tired.previews.scout.reason, "return-reserve"); assert.equal(await command("scout").isDisabled(), true);
  await page.evaluate(point => window.ScoutTargetReviewV4.command({ type: "scout", point }), blockedPoint);
  assert.deepEqual((await snapshot()).scout, tired.scout); assert.match((await snapshot()).message, /Réserve insuffisante/);
  pass("insufficient return reserve is shown before confirmation and remains refused by the simulation");

  await page.evaluate(() => window.ScoutTargetReviewV4.reset());
  await command("patrol").click();
  await action("center").click();
  assert.equal((await snapshot()).target.order, "patrol"); assert.equal((await snapshot()).target.selecting, false);
  await action("canvas").click(); assert.equal((await snapshot()).target.selecting, true);
  const reselectBox = await canvas.boundingBox();
  await page.mouse.click(reselectBox.x + reselectBox.width * 0.45, reselectBox.y + reselectBox.height * 0.35);
  assert.equal((await snapshot()).target.selecting, false); assert.equal((await snapshot()).commandCount, 0);
  await action("cancel").click(); assert.equal((await snapshot()).target, null); assert.equal((await snapshot()).previews, null);
  await command("scout").click(); await canvas.focus(); await page.keyboard.press("Escape");
  assert.equal((await snapshot()).target, null); assert.equal((await snapshot()).pressed.includes("melee"), false);
  pass("patrol selection, reselection, close and native Escape clear only transient intent without issuing an order");

  await command("scout").click();
  const beforeBlur = await snapshot();
  await page.evaluate(() => { window.ScoutTargetReviewV4.queue(); window.dispatchEvent(new Event("blur")); });
  const blurred = await snapshot();
  assert.equal(blurred.target, null); assert.equal(blurred.previews, null); assert.equal(blurred.pending, null);
  assert.deepEqual(blurred.pressed, []); assert.equal(blurred.paused, true);
  assert.deepEqual(blurred.scout, beforeBlur.scout); assert.equal(blurred.energy, beforeBlur.energy);
  pass("the extracted production blur handler clears targeting and pending inputs and pauses without reserve loss");

  await page.evaluate(() => window.ScoutTargetReviewV4.reset()); await command("scout").click();
  await page.evaluate(() => window.ScoutTargetReviewV4.queue());
  const beforePause = await snapshot(); await page.locator("[data-qa-pause]").click();
  const paused = await snapshot();
  assert.equal(paused.paused, true); assert.equal(paused.target, null); assert.equal(paused.previews, null); assert.equal(paused.pending, null);
  assert.deepEqual(paused.scout, beforePause.scout); assert.equal(paused.energy, beforePause.energy);
  for (const button of await page.locator("[data-scout-command]").all()) assert.equal(await button.isDisabled(), true);
  pass("the real stepGame pause branch clears targeting and queued orders before any order or simulation advance");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.ScoutTargetReviewV4.reset());
  await command("scout").tap();
  const xInput = page.getByLabel("Position horizontale X"), yInput = page.getByLabel("Position verticale Y");
  const beforeEdit = await snapshot();
  await xInput.fill("1460"); await yInput.fill("300"); await yInput.press("Tab");
  assert.deepEqual((await snapshot()).target.point, { x: 1460, y: 300 });
  await xInput.fill(""); assert.equal(await xInput.getAttribute("aria-invalid"), "true");
  assert.equal((await snapshot()).target.point.x, 1460); await xInput.press("Tab"); assert.equal(await xInput.inputValue(), "1460");
  await xInput.fill("-9000"); assert.equal((await snapshot()).target.point.x, 9); await xInput.press("Enter"); assert.equal(await xInput.inputValue(), "9");
  await xInput.fill("1460"); await xInput.press("Tab");
  const keysBefore = (await snapshot()).sceneKeys;
  await xInput.focus(); await xInput.press("ArrowLeft");
  assert.deepEqual((await snapshot()).sceneKeys, keysBefore); assert.deepEqual((await snapshot()).held, []);
  await xInput.press("Tab");
  const nudgeFrom = (await snapshot()).target.point;
  await action("right").tap(); assert.equal((await snapshot()).target.point.x, nudgeFrom.x + 32);
  const afterEdit = await snapshot();
  assert.deepEqual(afterEdit.scout, beforeEdit.scout); assert.equal(afterEdit.energy, beforeEdit.energy); assert.equal(afterEdit.commandCount, 0);
  assert.deepEqual(afterEdit.player, beforeEdit.player);
  pass("390px numeric editing preserves partial input, restores invalid text, clamps bounds and isolates scene hotkeys without a hidden order");

  await action("canvas").tap(); await canvas.scrollIntoViewIfNeeded();
  const mobileBox = await canvas.boundingBox();
  await page.touchscreen.tap(mobileBox.x + mobileBox.width * 0.5, mobileBox.y + mobileBox.height * 0.38);
  const mobilePoint = await snapshot();
  assert.equal(mobilePoint.target.selecting, false); assert.equal(mobilePoint.pressed.includes("melee"), false);
  assert.ok(Math.abs(mobilePoint.target.point.x - (mobilePoint.camera.x + mobilePoint.camera.width * 0.5)) < 4);
  assert.ok(Math.abs(mobilePoint.target.point.y - (mobilePoint.camera.y + mobilePoint.camera.height * 0.38)) < 4);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  for (const button of await page.locator("[data-scout-command], [data-scout-target-action]").all()) {
    const size = await button.boundingBox(); assert.ok(size && size.height >= 44, await button.innerText());
  }
  await capture("hunt-scout-target-v4-mobile.png");
  pass("390px touch selection keeps the camera conversion, avoids melee, fits horizontally and provides 44px action targets");

  await xInput.focus(); await xInput.press("Escape");
  assert.equal((await snapshot()).target, null);
  assert.deepEqual(report.browserErrors, []); assert.deepEqual(report.failedRequests, []);
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL"; report.error = error instanceof Error ? error.stack : String(error); process.exitCode = 1;
} finally {
  await context?.close(); await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "hunt-scout-target-v4-browser-qa.json"), JSON.stringify(report, null, 2) + "\n");
}
console.log(JSON.stringify(report, null, 2));
