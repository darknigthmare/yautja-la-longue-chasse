/** Real DOM/traversal/hunt compositors in a declared React fixture.
 * This complements the played hunt-return recipe; it is not campaign navigation
 * and does not certify canonical art or a new mounted gameplay mechanic. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, process.env.YAUTJA_PROSTHETICS_VISUAL_QA_OUTPUT ?? "production/player-prosthetics-visual-v1/browser");
const work = await mkdtemp(resolve(tmpdir(), "player-prosthetics-render-v1-"));
const run = promisify(execFile);
const digest = value => createHash("sha256").update(value).digest("hex");
const git = args => run("git", args, { cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
  encoding: "buffer", timeout: 10000, maxBuffer: 8 * 1024 * 1024 }).then(result => result.stdout);
const report = { generatedAt: new Date().toISOString(), source: (await git(["rev-parse", "HEAD"])).toString().trim(),
  scope: "Real HunterRigPreview, traversal Canvas and hunt modular compositor in a declared React fixture.",
  limitations: ["Medical wound and owner are fixture inputs; played injury/treatment is checked by the separate GameClient recipe.",
    "The mounted contact solver is inspected without a transport scene; this is not proof of a played ride.",
    "Source art is an original clan adaptation of user reference ref-12, generated-unvalidated; no Bionic/Jotun or 1:1 certification."],
  workingSources: [], tests: [], captures: [], assets: [], unavailableAssets: [], runtimeErrors: [], failedRequests: [], passed: false };
for (const path of ["app/game/playerProstheticsVisualV1.ts", "app/game/HunterRigPreview.tsx", "app/game/HomeworldModularHunter.tsx",
  "app/game/homeworldTraversalAvatarV246.ts", "app/game/HuntCanvas.tsx", "app/game/userHunterPartFitV251.ts", "app/game/data/userHunterVariants.json",
  "scripts/qa-player-prosthetics-render-v1.mjs"])
  report.workingSources.push({ path, sha256: digest(await readFile(resolve(root, path))) });

const entry = `
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {HunterRigPreview} from './app/game/HunterRigPreview';
import {drawTraversalAvatarV246,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {createModularHunterCanvasRenderer} from './app/game/HuntCanvas';
import {solveHunterRig} from './app/game/hunterRig';
import {solveMountedHunterPose} from './app/game/hunterMountedPose';
import {playerProstheticsVisualV1,playerProstheticArmLayersV1} from './app/game/playerProstheticsVisualV1';
import {transactPlayerProstheticsV1,recordPlayerSevereInjuryV1} from './app/game/systems/playerProstheticsV1';
import {defaultSave,normalizeSave} from './app/game/save';
const owner='2026-12-10T08:00:00.000Z',at='2026-12-10T09:00:00.000Z',key='qa-prosthetic-render-v1';
const loadout={armorId:'scout',weaponIds:['wristblades','combistick'],gearIds:[]};
function prepare(side){
  const c={ownerCreatedAt:owner,now:at,clanMarks:0,isBadBlood:false,
    presence:{kind:'homeworld-interior',buildingId:'clan-lodge',pointId:'medbay-service',inInteractionRange:true}};
  let state=transactPlayerProstheticsV1(null,c,{id:'fixture-mode',expectedRevision:0,action:'set-mode',mode:'severe'}).state;
  state=recordPlayerSevereInjuryV1(state,owner,{id:'fixture-injury',sessionId:'fixture-hunt',missionId:'ruins-ancient-guardian',
    slot:side,source:'boss-finisher',severity:'severed',at},{confirmedSevere:true,protectedEncounter:false}).state;
  const result=transactPlayerProstheticsV1(state,c,{id:'fixture-reconstruction',expectedRevision:state.revision,action:'restore',slot:side});
  if(!result.ok)throw Error(result.message);
  const base=defaultSave(owner);return {...base,prostheticsV1:result.state,profile:{...base.profile,clanMarks:result.clanMarks}};
}
function Traversal({appearance,visual,frame,mounted}){
  const ref=useRef(null);
  useEffect(()=>{let active=true;const paint=()=>{if(!active)return;const g=ref.current.getContext('2d');g.clearRect(0,0,384,512);
    const state=drawTraversalAvatarV246(g,{appearance,...loadout,prostheticsVisualV1:visual},frame,mounted);
    ref.current.dataset.ready=JSON.stringify(state);ref.current.dataset.prostheses=String(traversalAvatarLayersV246({appearance,...loadout,prostheticsVisualV1:visual},frame,mounted).filter(x=>x.prosthesisSide).length);
    ref.current.dataset.morph=appearance.bodyMorphId;ref.current.dataset.prosthesisSide=visual.arms[0].slot;};
    paint();const timer=setInterval(paint,100);return()=>{active=false;clearInterval(timer)};},[appearance,visual,frame,mounted]);
  return <canvas data-traversal ref={ref} width={384} height={512}/>;
}
function Hunt({appearance,visual,frame,pose,phase,facing}){
  const holder=useRef(null),[renderer,setRenderer]=useState(null),[error,setError]=useState('');
  useEffect(()=>{let live=true,owned;setRenderer(null);setError('');
    createModularHunterCanvasRenderer({appearance,loadout,prostheticsVisualV1:visual,reducedMotion:true}).then(value=>{
      owned=value;if(!live){value.dispose();return;}holder.current.replaceChildren(value.canvas);value.canvas.dataset.huntRenderer='';
      value.canvas.dataset.morph=appearance.bodyMorphId;value.canvas.dataset.prosthesisSide=visual.arms[0].slot;setRenderer(value);
    }).catch(e=>{if(live)setError(e.message)});return()=>{live=false;owned?.dispose()};},[appearance,visual]);
  useEffect(()=>{if(!renderer)return;renderer.render({seconds:phase+1,pose,phase,facing,speed:pose==='run'?170:0,
    bladeExtension:.6,weaponSlot:1,maskWorn:true,rigFrame:frame});renderer.canvas.dataset.ready='true';
    renderer.canvas.dataset.missing=JSON.stringify(renderer.missingAssets);},[renderer,frame,pose,phase,facing]);
  return <><div data-hunt-holder ref={holder}/>{error&&<p data-hunt-error>{error}</p>}</>;
}
function App(){
  const [save,setSave]=useState(()=>{try{const data=localStorage.getItem(key);if(data)return normalizeSave(JSON.parse(data));}catch{}return prepare('right-arm')});
  const [pose,setPose]=useState('idle'),[facing,setFacing]=useState(1),[phase,setPhase]=useState(.37),[live,setLive]=useState(false);
  const visual=useMemo(()=>playerProstheticsVisualV1(save.prostheticsV1,save.createdAt),[save]);
  const appearance=save.appearance;
  useEffect(()=>localStorage.setItem(key,JSON.stringify(save)),[save]);
  useEffect(()=>{if(!live)return;let raf;const tick=t=>{setPhase((t/1200)%1);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[live]);
  const frame=useMemo(()=>pose==='mounted'?solveMountedHunterPose({appearance,riderScale:1,canvasWidth:384,facing,phase,bodyProfile:false,
    anchors:{saddle:{x:192,y:255},ground:{x:192,y:436},handFront:{x:251,y:210},handBack:{x:230,y:215},footFront:{x:233,y:365},footBack:{x:203,y:370}}}).frame:
    solveHunterRig({pose,facing,phase,speed:pose==='run'?170:0,worldX:64,worldY:70}),[appearance,pose,facing,phase]);
  useEffect(()=>{window.__prostheticRenderQA={owner:save.createdAt,visual,pose,phase,facing,marks:save.profile.clanMarks,
    layers:playerProstheticArmLayersV1(visual,frame).map(x=>({side:x.side,src:x.src,bone:x.bone,matrix:x.matrix}))};},[save,visual,pose,phase,facing,frame]);
  return <main><h1>Reconstruction du bras · inspection des trois rendus</h1><p>Fixture déclarée, dessin original ref-12. Contrôle du raccord et du propriétaire ; validation artistique humaine en attente.</p>
    <nav><label>Gabarit <select data-qa-morph value={appearance.bodyMorphId} onChange={e=>setSave(s=>({...s,appearance:{...s.appearance,presetId:'custom',bodyMorphId:e.target.value}}))}>{['classic','elder','super','feral','huntress','young'].map(m=><option key={m}>{m}</option>)}</select></label>
    <label>Fixture <select data-qa-side value={visual.arms[0].slot} onChange={e=>setSave(s=>({...prepare(e.target.value),appearance:s.appearance}))}><option value='right-arm'>Bras droit</option><option value='left-arm'>Bras gauche</option></select></label>
    <label>Pose <select data-qa-pose value={pose} onChange={e=>setPose(e.target.value)}>{['idle','run','jump','climb','mounted'].map(p=><option key={p}>{p}</option>)}</select></label>
    <button data-qa-facing onClick={()=>setFacing(f=>-f)}>Retourner le même corps</button><button data-qa-live onClick={()=>setLive(v=>!v)}>{live?'Figer':'Animer'}</button></nav>
    <section className='views'><article><h2>Rig DOM</h2><div className='frame'><HunterRigPreview appearance={appearance} prostheticsVisualV1={visual}
      armorId={loadout.armorId} weaponIds={loadout.weaponIds} gearIds={[]} size={256} rigFrame={frame} pose={pose} phase={phase} facing={facing}
      mountedGripHands={pose==='mounted'} bladesExtended showGauntlet style={{position:'absolute',left:0,top:0,width:256,height:384}}/></div></article>
    <article><h2>Déplacement Canvas</h2><div className='frame'><Traversal appearance={appearance} visual={visual} frame={frame} mounted={pose==='mounted'}/></div></article>
    <article><h2>Chasse Canvas</h2><div className='frame'><Hunt appearance={appearance} visual={visual} frame={frame} pose={pose} phase={phase} facing={facing}/></div></article></section>
    <aside data-qa-other-actor><h2>Autre acteur · sans dossier</h2><HunterRigPreview appearance={appearance} armorId='scout' weaponIds={[]} showArmor={false} showGauntlet={false} size={110}/></aside>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);`;
await build({ stdin: { contents: entry, resolveDir: root, loader: "tsx" }, bundle: true, platform: "browser", format: "iife",
  target: "es2022", jsx: "automatic", outfile: resolve(work, "fixture.js"), logLevel: "silent", loader: { ".css": "empty", ".module.css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' } });
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Prothèse · inspection</title><style>
*{box-sizing:border-box}body{margin:0;background:#111b18;color:#eee9d9;font:15px system-ui}main{padding:24px}h1{font-size:25px}p{color:#bac6be}nav{display:flex;gap:18px;padding:12px;background:#1f3029;align-items:center}select,button{padding:8px;background:#101b16;color:#eee9d9;border:1px solid #6b796b}h2{font-size:16px}.views{display:flex;gap:12px}.frame{position:relative;width:384px;height:512px;background:linear-gradient(135deg,#24382c,#17221c);overflow:hidden}.frame canvas{width:384px;height:512px;display:block}article{width:384px}aside{display:flex;align-items:center;gap:20px;margin-top:12px}</style><div id="root"></div><script src="/fixture.js"></script></html>`;
const cache = new Map();
async function asset(path) {
  if (!cache.has(path)) cache.set(path, (async () => {
    const repoPath = "public" + path;
    let bytes = await readFile(resolve(root, repoPath)).catch(() => null);
    if (!bytes) bytes = await git(["show", "HEAD:" + repoPath]).catch(() => null);
    if (bytes) report.assets.push({ path: repoPath, bytes: bytes.length, sha256: digest(bytes) });
    else report.unavailableAssets.push(repoPath);
    return bytes;
  })());
  return cache.get(path);
}
const mime = { ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (path === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }).end(html); return; }
  if (path === "/favicon.ico") { res.writeHead(204).end(); return; }
  if (path === "/fixture.js") { res.writeHead(200, { "content-type": mime[".js"] }).end(await readFile(resolve(work, "fixture.js"))); return; }
  const safe = resolve(root, "public", "." + path).startsWith(resolve(root, "public") + sep) && mime[extname(path)];
  const bytes = safe ? await asset(path) : null;
  res.writeHead(bytes ? 200 : 404, { "content-type": mime[extname(path)] ?? "text/plain" }).end(bytes ?? path);
});
await mkdir(output, { recursive: true });
let browser;
try {
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => report.runtimeErrors.push(error.message));
  page.on("response", response => { if (response.status() >= 400) report.failedRequests.push(new URL(response.url()).pathname); });
  const ready = async () => {
    await page.waitForFunction(() => {
      const state = document.querySelector("[data-traversal]")?.getAttribute("data-ready");
      const value = state ? JSON.parse(state) : null;
      const morph = document.querySelector("[data-qa-morph]").value;
      const side = document.querySelector("[data-qa-side]").value;
      const views = [document.querySelector("[data-traversal]"), document.querySelector("[data-hunt-renderer][data-ready='true']")];
      return value && value.ready === value.selected && value.failed === 0
        && views.every(view => view && view.dataset.morph === morph && view.dataset.prosthesisSide === side)
        && [...document.querySelectorAll("[data-prosthesis-arm] img")].every(img => img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 30000 });
    assert.equal(await page.locator("[data-prosthesis-asset-error],[data-hunt-error]").count(), 0);
    assert.equal(await page.locator("[data-qa-other-actor] [data-prosthesis-arm]").count(), 0);
    assert.equal(await page.locator("[data-prosthesis-arm]").count(), 3);
  };
  const capture = async name => {
    const path = resolve(output, name + ".png");
    await page.screenshot({ path, fullPage: true });
    report.captures.push({ file: name + ".png", sha256: digest(await readFile(path)), state: await page.evaluate(() => window.__prostheticRenderQA) });
  };
  await page.goto("http://127.0.0.1:" + server.address().port, { waitUntil: "domcontentloaded" });
  await ready(); await capture("classic-right-idle");
  report.tests.push("Right arm: three decoded source pieces; all three real renderers ready; other actor unchanged.");
  await page.locator("[data-qa-pose]").selectOption("run"); await page.locator("[data-qa-live]").click();
  const before = await page.evaluate(() => window.__prostheticRenderQA.phase);
  await page.waitForFunction(previous => Math.abs(window.__prostheticRenderQA.phase - previous) > .12, before);
  await page.locator("[data-qa-live]").click(); await ready(); await capture("classic-right-run");
  await page.locator("[data-qa-facing]").click(); await ready(); await capture("classic-right-mirrored-run");
  assert.equal(await page.locator('[data-prosthesis-arm="right-arm"]').count(), 3);
  report.tests.push("Live pose advanced before capture; mirrored orientation retained the same anatomical right arm.");
  await page.locator("[data-qa-side]").selectOption("left-arm"); await page.locator("[data-qa-pose]").selectOption("mounted");
  await ready(); await capture("classic-left-mounted-contact-fixture");
  report.tests.push("Mounted contact frame: left reconstruction replaces the native grip through the production renderers.");
  await page.reload({ waitUntil: "domcontentloaded" }); await ready(); await capture("classic-left-reloaded");
  assert.equal((await page.evaluate(() => window.__prostheticRenderQA.visual.arms[0])).slot, "left-arm");
  report.tests.push("Reload re-derived the same left-arm visual from the real save normalizer, with zero treatment cost.");
  if (process.env.YAUTJA_PROSTHETICS_VISUAL_QA_SCOPE !== "primary") {
    for (const morph of ["elder", "super", "feral", "huntress", "young"]) {
      await page.locator("[data-qa-morph]").selectOption(morph); await ready(); await capture(morph + "-left-idle");
      report.tests.push(morph + ": all three native-body compositors loaded the same reconstruction.");
    }
  }
  assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.unavailableAssets, []);
  report.passed = true;
} catch (error) {
  report.error = error.stack ?? String(error); process.exitCode = 1;
} finally {
  await browser?.close(); await new Promise(done => server.close(done)); stop();
  await writeFile(resolve(output, "PLAYER_PROSTHETIC_VISUAL_RECEIPT.json"), JSON.stringify(report, null, 2) + "\n");
  await rm(work, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: report.passed, tests: report.tests.length, captures: report.captures.length,
    unavailableAssets: report.unavailableAssets, runtimeErrors: report.runtimeErrors, output, error: report.error }, null, 2));
}
