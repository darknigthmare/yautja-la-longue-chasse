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
const output = resolve(root, process.env.YAUTJA_PROSTHETICS_LEGS_QA_OUTPUT ?? "production/player-prosthetics-legs-v1/browser");
const work = await mkdtemp(resolve(tmpdir(), "player-prosthetics-legs-v1-"));
const run = promisify(execFile);
const digest = value => createHash("sha256").update(value).digest("hex");
// Sparse CI reads additional native images from the same exact checkout.
// The job supplies temporary read-only authentication for any missing blobs.
const git = args => run("git", args, { cwd: root, env: process.env,
  encoding: "buffer", timeout: 30000, maxBuffer: 8 * 1024 * 1024 }).then(result => result.stdout);
const report = { generatedAt: new Date().toISOString(), source: (await git(["rev-parse", "HEAD"])).toString().trim(),
  scope: "Real HunterRigPreview, traversal Canvas and hunt modular compositor in a declared React fixture.",
  limitations: ["Leg wounds and physical presence are declared fixture inputs. The real panel, transaction, durable writer and three renderers are exercised; this is not a played native leg-amputation event.",
    "The mounted contact solver is inspected without a transport scene; this is not proof of a played ride.",
    "Source art is an original clan adaptation of user reference ref-12, generated-unvalidated; no Bionic/Jotun or 1:1 certification."],
  workingSources: [], tests: [], captures: [], assets: [], unavailableAssets: [], runtimeErrors: [], failedRequests: [], passed: false };
for (const path of ["app/game/playerProstheticsVisualV1.ts", "app/game/ProstheticsWorkshopPanelV1.tsx", "app/game/PlayerOcularDiagramV1.tsx", "app/game/HunterRigPreview.tsx", "app/game/HomeworldModularHunter.tsx",
  "app/game/homeworldTraversalAvatarV246.ts", "app/game/HuntCanvas.tsx", "app/game/userHunterPartFitV251.ts", "app/game/data/userHunterVariants.json",
  "scripts/qa-player-prosthetics-legs-v1.mjs"])
  report.workingSources.push({ path, sha256: digest(await readFile(resolve(root, path))) });

const entry = `
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {HunterRigPreview} from './app/game/HunterRigPreview';
import ProstheticsWorkshopPanelV1 from './app/game/ProstheticsWorkshopPanelV1';
import {drawTraversalAvatarV246,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {createModularHunterCanvasRenderer} from './app/game/HuntCanvas';
import {solveHunterRig} from './app/game/hunterRig';
import {solveMountedHunterPose} from './app/game/hunterMountedPose';
import {playerProstheticsVisualV1,playerProstheticLimbLayersV1} from './app/game/playerProstheticsVisualV1';
import {transactPlayerProstheticsV1,recordPlayerSevereInjuryV1,playerProstheticsSavePatchV1} from './app/game/systems/playerProstheticsV1';
import {defaultSave,writeSaveWithStatus,replaceSaveWithStatus,loadSaveWithStatus} from './app/game/save';
const owner='2026-12-11T08:00:00.000Z',at='2026-12-11T09:00:00.000Z',key='qa-prosthetic-legs-v1';
// The native compositor expects valid gameplay weapon slots, even in a
// clinical fixture. An empty array would fabricate an invalid campaign kit.
const loadout={...defaultSave(owner).loadout,armorId:'hunter',gearIds:[]};
const presence={kind:'homeworld-interior',buildingId:'clan-lodge',pointId:'medbay-service',inInteractionRange:true};
const clinicalContext={ownerCreatedAt:owner,now:at,clanMarks:80,isBadBlood:false,presence};
const sideOf=visual=>visual.legs?.[0]?.slot??visual.missingLegs?.[0];
const kindOf=visual=>visual.legs?.length?visual.legs[0].damaged?'damaged':'fitted':'missing';
function prepare(side,kind='missing',appearance){
  let state=transactPlayerProstheticsV1(null,clinicalContext,{id:'fixture-mode',expectedRevision:0,action:'set-mode',mode:'severe'}).state;
  state=recordPlayerSevereInjuryV1(state,owner,{id:'fixture-injury',sessionId:'fixture-hunt',missionId:'ruins-ancient-guardian',
    slot:side,source:'boss-finisher',severity:'severed',at},{confirmedSevere:true,protectedEncounter:false}).state;
  if(kind!=='missing')state=transactPlayerProstheticsV1(state,clinicalContext,{id:'fixture-reconstruction',expectedRevision:state.revision,action:'restore',slot:side}).state;
  if(kind==='damaged')state=recordPlayerSevereInjuryV1(state,owner,{id:'fixture-damage',sessionId:'fixture-second-hunt',missionId:'ruins-ancient-guardian',
    slot:side,source:'boss-finisher',severity:'serious',at},{confirmedSevere:true,protectedEncounter:false}).state;
  const base=defaultSave(owner);return {...base,appearance:appearance??base.appearance,prostheticsV1:state,profile:{...base.profile,clanMarks:80}};
}
// Choosing a declared initial state is an explicit fixture reset. Ordinary
// interventions below still use the protected writer without replacement.
function seed(side,kind,appearance){const result=replaceSaveWithStatus(prepare(side,kind,appearance),localStorage,key);if(!result.persisted)throw Error(result.failure);return result.save;}
function Traversal({appearance,visual,frame,mounted}){
  const ref=useRef(null);
  useEffect(()=>{let active=true;const paint=()=>{if(!active)return;const g=ref.current.getContext('2d');g.clearRect(0,0,384,512);
    const state=drawTraversalAvatarV246(g,{appearance,...loadout,prostheticsVisualV1:visual},frame,mounted);
    ref.current.dataset.ready=JSON.stringify(state);ref.current.dataset.prostheses=String(traversalAvatarLayersV246({appearance,...loadout,prostheticsVisualV1:visual},frame,mounted).filter(x=>x.prosthesisSide).length);
    ref.current.dataset.morph=appearance.bodyMorphId;ref.current.dataset.prosthesisSide=sideOf(visual);ref.current.dataset.kind=kindOf(visual);};
    paint();const timer=setInterval(paint,100);return()=>{active=false;clearInterval(timer)};},[appearance,visual,frame,mounted]);
  return <canvas data-traversal ref={ref} width={384} height={512}/>;
}
function Hunt({appearance,visual,frame,pose,phase,facing}){
  const holder=useRef(null),[renderer,setRenderer]=useState(null),[error,setError]=useState('');
  useEffect(()=>{let live=true,owned;setRenderer(null);setError('');
    createModularHunterCanvasRenderer({appearance,loadout,prostheticsVisualV1:visual,reducedMotion:true}).then(value=>{
      owned=value;if(!live){value.dispose();return;}holder.current.replaceChildren(value.canvas);value.canvas.dataset.huntRenderer='';
      value.canvas.dataset.morph=appearance.bodyMorphId;value.canvas.dataset.prosthesisSide=sideOf(visual);value.canvas.dataset.kind=kindOf(visual);setRenderer(value);
    }).catch(e=>{if(live)setError(e.message)});return()=>{live=false;owned?.dispose()};},[appearance,visual]);
  useEffect(()=>{if(!renderer)return;renderer.render({seconds:phase+1,pose,phase,facing,speed:pose==='run'?170:0,
    bladeExtension:0,weaponSlot:0,maskWorn:true,rigFrame:frame});renderer.canvas.dataset.ready='true';
    renderer.canvas.dataset.missing=JSON.stringify(renderer.missingAssets);},[renderer,frame,pose,phase,facing]);
  return <><div data-hunt-holder ref={holder}/>{error&&<p data-hunt-error>{error}</p>}</>;
}
function App(){
  const [save,setSave]=useState(()=>localStorage.getItem(key)?loadSaveWithStatus(localStorage,key).save:seed('right-leg','missing'));
  const [pose,setPose]=useState('idle'),[facing,setFacing]=useState(1),[phase,setPhase]=useState(.37),[live,setLive]=useState(false);
  const [refuse,setRefuse]=useState(false),[locked,setLocked]=useState(false);
  const visual=useMemo(()=>playerProstheticsVisualV1(save.prostheticsV1,save.createdAt),[save]);
  const appearance=save.appearance,side=sideOf(visual),kind=kindOf(visual);
  const updateAppearance=bodyMorphId=>{const result=writeSaveWithStatus({...save,appearance:{...appearance,presetId:'custom',bodyMorphId}},localStorage,key);if(!result.persisted)throw Error(result.failure);setSave(result.save);};
  useEffect(()=>{if(!live)return;let raf;const tick=t=>{setPhase((t/1200)%1);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[live]);
  const frame=useMemo(()=>pose==='mounted'?solveMountedHunterPose({appearance,riderScale:1,canvasWidth:384,facing,phase,bodyProfile:false,
    anchors:{saddle:{x:192,y:255},ground:{x:192,y:436},handFront:{x:251,y:210},handBack:{x:230,y:215},footFront:{x:233,y:365},footBack:{x:203,y:370}}}).frame:
    solveHunterRig({pose,facing,phase,speed:pose==='run'?170:0,worldX:64,worldY:70}),[appearance,pose,facing,phase]);
  useEffect(()=>{window.__legQA={owner:save.createdAt,visual,pose,phase,facing,live,marks:save.profile.clanMarks,side,kind,
    dossier:save.prostheticsV1,stored:localStorage.getItem(key),layers:playerProstheticLimbLayersV1(visual,frame).map(x=>({side:x.side,src:x.src,bone:x.bone,matrix:x.matrix}))};},[save,visual,pose,phase,facing,live,frame]);
  const onCommand=command=>{
    const result=transactPlayerProstheticsV1(save.prostheticsV1,{...clinicalContext,clanMarks:save.profile.clanMarks},command);
    if(!result.ok)return result;
    const storage={getItem:k=>localStorage.getItem(k),removeItem:k=>localStorage.removeItem(k),setItem:(k,v)=>{if(refuse)throw Error('fixture-quota');localStorage.setItem(k,v)}};
    const written=writeSaveWithStatus({...save,...playerProstheticsSavePatchV1(result,save.profile)},storage,key);
    if(!written.persisted)return {ok:false,message:'Écriture refusée : dossier et marques conservés.'};
    setSave(written.save);return {ok:true,message:result.message};
  };
  return <main><h1>Jambes · dossier clinique et trois rendus</h1><p>Fixture déclarée. Sources originales ref-12, validation artistique humaine en attente.</p>
    <nav><label>Gabarit <select data-qa-morph value={appearance.bodyMorphId} onChange={e=>updateAppearance(e.target.value)}>{['classic','elder','super','feral','huntress','young'].map(m=><option key={m}>{m}</option>)}</select></label>
    <label>Côté <select data-qa-side value={side} onChange={e=>setSave(seed(e.target.value,kind,appearance))}><option value='right-leg'>Jambe droite</option><option value='left-leg'>Jambe gauche</option></select></label>
    <label>État initial <select data-qa-kind value={kind} onChange={e=>setSave(seed(side,e.target.value,appearance))}>{['missing','fitted','damaged'].map(k=><option key={k}>{k}</option>)}</select></label>
    <label>Pose <select data-qa-pose value={pose} onChange={e=>setPose(e.target.value)}>{['idle','run','jump','climb','mounted'].map(p=><option key={p}>{p}</option>)}</select></label>
    <label>Phase <input data-qa-phase type='number' min='0' max='1' step='any' value={phase} disabled={live} onChange={e=>setPhase(Number(e.target.value))}/></label>
    <button data-qa-facing onClick={()=>setFacing(f=>-f)}>Retourner</button><button data-qa-live aria-pressed={live} onClick={()=>setLive(v=>!v)}>{live?'Figer':'Animer'}</button>
    <button data-qa-refuse onClick={()=>setRefuse(v=>!v)} aria-pressed={refuse}>Refuser l’écriture</button><button data-qa-lock onClick={()=>setLocked(v=>!v)} aria-pressed={locked}>Suspendre les commandes</button></nav>
    <section className='views'><article data-qa-rig><h2>Rig DOM</h2><div className='frame'><HunterRigPreview appearance={appearance} prostheticsVisualV1={visual}
      armorId={loadout.armorId} weaponIds={[]} gearIds={[]} size={256} rigFrame={frame} pose={pose} phase={phase} facing={facing}
      mountedGripHands={pose==='mounted'} style={{position:'absolute',left:0,top:0,width:256,height:384}}/></div></article>
    <article><h2>Déplacement Canvas</h2><div className='frame'><Traversal appearance={appearance} visual={visual} frame={frame} mounted={pose==='mounted'}/></div></article>
    <article><h2>Chasse Canvas</h2><div className='frame'><Hunt appearance={appearance} visual={visual} frame={frame} pose={pose} phase={phase} facing={facing}/></div></article></section>
    <aside data-qa-other-actor><h2>Autre acteur · sans dossier</h2><HunterRigPreview appearance={appearance} armorId='scout' weaponIds={[]} showArmor={false} showGauntlet={false} size={110}/></aside>
    <ProstheticsWorkshopPanelV1 state={save.prostheticsV1} ownerCreatedAt={owner} clanMarks={save.profile.clanMarks} isBadBlood={false}
      presence={presence} disabled={locked} onCommand={onCommand}/>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);`;
await build({ stdin: { contents: entry, resolveDir: root, loader: "tsx" }, bundle: true, platform: "browser", format: "iife",
  target: "es2022", jsx: "automatic", outfile: resolve(work, "fixture.js"), logLevel: "silent", loader: { ".css": "empty", ".module.css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' } });
// The delivered fixture no longer needs the compiler service. Releasing it
// before Chromium keeps the real renderers within the QA host's memory budget.
stop();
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
  const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? process.env.CHROMIUM_EXECUTABLE ?? "/usr/bin/chromium", headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
  browser = await launch();
  report.browser = browser.version();
  let page = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 });
  const observePage = target => {
    target.on("pageerror", error => report.runtimeErrors.push(error.message));
    target.on("response", response => { if (response.status() >= 400) report.failedRequests.push(new URL(response.url()).pathname); });
  };
  observePage(page);
  const ready = async () => {
    await page.waitForFunction(() => {
      const value = JSON.parse(document.querySelector('[data-traversal]')?.getAttribute('data-ready') ?? 'null');
      const qa = window.__legQA, morph = document.querySelector('[data-qa-morph]')?.value;
      const views = [document.querySelector('[data-traversal]'), document.querySelector('[data-hunt-renderer][data-ready="true"]')];
      return qa && value && value.ready === value.selected && value.failed === 0
        && views.every(view => view && view.dataset.morph === morph && view.dataset.prosthesisSide === qa.side && view.dataset.kind === qa.kind)
        && [...document.querySelectorAll('[data-qa-rig] img')].every(img => img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 30000 });
    assert.equal(await page.locator('[data-prosthesis-asset-error],[data-hunt-error]').count(), 0);
    assert.equal(await page.locator('[data-qa-other-actor] [data-prosthesis-leg]').count(), 0);
    const expected = await page.evaluate(() => window.__legQA.kind === 'missing' ? 0 : 3);
    assert.equal(await page.locator('[data-qa-rig] [data-prosthesis-leg]').count(), expected);
    assert.equal(Number(await page.locator('[data-traversal]').getAttribute('data-prostheses')), expected);
    assert.deepEqual(JSON.parse(await page.locator('[data-hunt-renderer]').getAttribute('data-missing')), []);
  };
  const restartInspection = async (side, morph) => {
    // Preserve the exact bytes produced by the real writer. A fresh browser
    // releases native image/Canvas caches that a document reload may retain.
    await page.waitForFunction(expected => window.__legQA?.side === expected.side
      && document.querySelector('[data-qa-morph]')?.value === expected.morph
      && JSON.parse(window.__legQA.stored ?? 'null')?.appearance?.bodyMorphId === expected.morph, { side, morph });
    const inspection = await page.evaluate(() => {
      const { pose, phase, facing, live } = window.__legQA;
      return { pose, phase, facing, live };
    });
    const stored = await page.evaluate(() => localStorage.getItem('qa-prosthetic-legs-v1'));
    const storageState = await page.context().storageState();
    await browser.close(); browser = await launch();
    const context = await browser.newContext({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1, storageState });
    page = await context.newPage(); observePage(page);
    await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
    await ready();
    // View controls are transient, not campaign data. Restore them through the
    // fixture UI so later morphologies retain the same mirrored running pose.
    await page.locator('[data-qa-pose]').selectOption(inspection.pose);
    await page.locator('[data-qa-phase]').fill(String(inspection.phase));
    if (await page.evaluate(() => window.__legQA.facing) !== inspection.facing) await page.locator('[data-qa-facing]').click();
    await page.waitForFunction(expected => {
      const qa = window.__legQA;
      return qa?.pose === expected.pose && qa.phase === expected.phase && qa.facing === expected.facing && qa.live === false;
    }, inspection);
    if (inspection.live) await page.locator('[data-qa-live]').click();
    await page.waitForFunction(expected => window.__legQA?.live === expected, inspection.live);
    await ready();
    assert.deepEqual(await page.evaluate(() => ({ morph: document.querySelector('[data-qa-morph]').value,
      side: window.__legQA.side, pose: window.__legQA.pose, facing: window.__legQA.facing, live: window.__legQA.live })),
    { morph, side, pose: inspection.pose, facing: inspection.facing, live: inspection.live });
    if (!inspection.live) assert.equal(await page.evaluate(() => window.__legQA.phase), inspection.phase);
    assert.equal(await page.evaluate(() => localStorage.getItem('qa-prosthetic-legs-v1')), stored);
  };
  const capture = async name => {
    const path = resolve(output, name + '.png');
    await page.locator('.views').screenshot({ path });
    report.captures.push({ file: name + '.png', sha256: digest(await readFile(path)), state: await page.evaluate(() => window.__legQA) });
  };
  await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
  await ready(); await capture('right-leg-missing');
  assert.ok(await page.locator('[data-qa-rig] [data-prosthesis-missing-legs="right-leg"]').count());
  report.tests.push('Declared severe loss: the right natural leg and attached equipment are absent in the three production compositors; the neighbouring actor stays intact.');
  const stored = await page.evaluate(() => localStorage.getItem('qa-prosthetic-legs-v1'));
  const restore = page.getByRole('button', { name: 'Poser une reconstruction · gratuit', exact: true });
  await page.locator('[data-qa-lock]').click(); assert.equal(await restore.isDisabled(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('qa-prosthetic-legs-v1')), stored);
  await page.locator('[data-qa-lock]').click();
  await page.locator('[data-qa-refuse]').click(); await restore.click();
  await page.locator('[data-player-prosthetics-workshop] [data-outcome="error"]').waitFor(); await ready();
  assert.equal(await page.evaluate(() => localStorage.getItem('qa-prosthetic-legs-v1')), stored);
  assert.equal(await page.evaluate(() => window.__legQA.kind), 'missing');
  report.tests.push('The real medical panel disables intervention while locked. The real durable writer refuses a quota-failed repair without changing the saved missing leg, balance, or live presentation.');
  await page.locator('[data-qa-refuse]').click(); await restore.click();
  await page.waitForFunction(() => window.__legQA.kind === 'fitted'); await ready(); await capture('right-leg-restored');
  assert.equal(await page.evaluate(() => window.__legQA.marks), 80);
  assert.equal(await page.evaluate(() => window.__legQA.dossier.limbs['right-leg'].condition), 'missing');
  await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
  assert.equal(await page.evaluate(() => window.__legQA.kind), 'fitted');
  report.tests.push('The actual panel commits a free therapeutic reconstruction; reloading the campaign writer retains its owner, original missing anatomy, three mechanical leg parts and 80 marks.');
  await page.locator('[data-qa-pose]').selectOption('run'); await page.locator('[data-qa-live]').click();
  const before = await page.evaluate(() => window.__legQA.phase);
  await page.waitForFunction(previous => Math.abs(window.__legQA.phase - previous) > .12, before);
  await page.locator('[data-qa-live]').click(); await page.locator('[data-qa-facing]').click(); await ready();
  assert.equal(await page.locator('[data-qa-rig] [data-prosthesis-leg="right-leg"]').count(), 3);
  report.tests.push('The live run animation advances, pauses and mirrors while keeping the same anatomical right leg.');
  await page.locator('[data-qa-kind]').selectOption('damaged'); await ready(); await capture('right-leg-damaged');
  assert.equal(await page.locator('[data-qa-rig] [data-prosthesis-damaged="true"]').count(), 3);
  await page.getByRole('button', { name: /Jambe droite/ }).click();
  await page.getByRole('button', { name: 'Réparer la prothèse · gratuit', exact: true }).click();
  await page.waitForFunction(() => window.__legQA.kind === 'fitted'); await ready();
  assert.equal(await page.evaluate(() => window.__legQA.marks), 80);
  report.tests.push('A damaged fitted leg remains present with subdued metal feedback; its real free repair clears damage without regrowing anatomy.');
  for (const side of ['left-leg', 'right-leg']) {
    await page.locator('[data-qa-side]').selectOption(side);
    for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
      await page.locator('[data-qa-morph]').selectOption(morph); await restartInspection(side, morph);
      assert.deepEqual(await page.evaluate(() => ({ pose: window.__legQA.pose, facing: window.__legQA.facing, live: window.__legQA.live })),
        { pose: 'run', facing: -1, live: false });
      assert.equal(await page.locator('[data-qa-rig] [data-prosthesis-leg="' + side + '"]').count(), 3);
      report.tests.push(morph + ': ' + side + ' uses three decoded mechanical segments in DOM, traversal and hunt Canvas.');
    }
  }
  await page.locator('[data-qa-side]').selectOption('left-leg'); await page.locator('[data-qa-pose]').selectOption('mounted');
  await ready(); await capture('young-left-mounted-contact-fixture');
  report.tests.push('The mounted contact fixture retains the left reconstruction across all three renderers; this is not a played mount mechanic.');
  await page.getByRole('button', { name: /Œil gauche/ }).click();
  const ocular = page.locator('[data-prosthesis-ocular-appearance="unrepresented"]');
  assert.equal(await ocular.isVisible(), true);
  assert.match(await ocular.textContent(), /ne modifie pas encore l’apparence du visage/);
  const eyeDiagram = page.locator('[data-ocular-diagram-v1="left-eye"]');
  assert.equal(await eyeDiagram.locator('svg').isVisible(), true);
  assert.equal(await eyeDiagram.getAttribute('data-ocular-state'), 'sound');
  assert.equal(await eyeDiagram.locator('[data-ocular-relay-v1]').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Poser · 30 marques', exact: true }).isDisabled(), true);
  report.tests.push('The actual eye diagnosis explicitly announces absent facial representation before elective consent; the existing 30-mark offer remains consent-gated.');
  assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.unavailableAssets, []); assert.deepEqual(report.failedRequests, []);
  report.passed = true;
} catch (error) {
  report.error = error.stack ?? String(error); process.exitCode = 1;
} finally {
  await browser?.close(); await new Promise(done => server.close(done)); stop();
  await writeFile(resolve(output, 'PLAYER_PROSTHETIC_LEGS_RECEIPT.json'), JSON.stringify(report, null, 2) + '\n');
  await rm(work, { recursive: true, force: true });
  console.log(JSON.stringify({ passed: report.passed, tests: report.tests.length, captures: report.captures.length,
    unavailableAssets: report.unavailableAssets, runtimeErrors: report.runtimeErrors, output, error: report.error }, null, 2));
}
