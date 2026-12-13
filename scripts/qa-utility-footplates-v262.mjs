/** Actual transport/actor rendering and native-pixel checks for independent utility footplates. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import ts from 'typescript';
import { readPublicAssetV252 } from './lib/read-public-asset-v252.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registration = JSON.parse(await readFile(resolve(root, 'app/game/data/homeworldUtilityStationsV261.json'), 'utf8'));
const only = process.argv.find(arg => arg.startsWith('--model='))?.slice(8);
const models = registration.profiles.map(profile => profile.id).filter(id => !only || id === only);
const focus = process.argv.includes('--focus');
const quick = process.argv.includes('--quick') || focus;
assert.ok(models.length > 0);
const outputRoot = resolve(root, 'production/freeroam-continuation-v262/utilities/browser');
const out = resolve(outputRoot, 'attempts', new Date().toISOString().replaceAll(':', '-'));
await mkdir(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const rendererText = await readFile(resolve(root, 'app/game/homeworldTraversalRendererV231.ts'), 'utf8');
const rendererAst = ts.createSourceFile('renderer.ts', rendererText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const transportFunctions = ['sprite', 'drawGroundShadow', 'drawTransportPoseV238'].map(name => {
  const node = rendererAst.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(node, name); return node.getText(rendererAst);
}).join('\n');
const saveText = await readFile(resolve(root, 'app/game/save.ts'), 'utf8');
const saveAst = ts.createSourceFile('save.ts', saveText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const defaultAppearance = saveAst.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(declaration => declaration.name.getText(saveAst) === 'DEFAULT_HUNTER_APPEARANCE'));
assert.ok(defaultAppearance);
const extractedSourceHashes = { 'app/game/homeworldTraversalRendererV231.ts': hash(rendererText), 'app/game/save.ts': hash(saveText) };
const compiled = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {traversalUtilityStationV261,traversalUtilityImageReadyV261} from './app/game/homeworldUtilityStationsV261';
import {traversalUtilityFootplatesV262,utilityFootplatePoseV262,utilityFootplateSourcesReadyV262,drawUtilityFootplateBaseV262,drawUtilityFootplatePassV262,UTILITY_ACTUATOR_V262} from './app/game/homeworldUtilityFootplatesV262';
import {traversalMountedPoseV246,traversalTransportGeometryV246,traversalTransportArtV246} from './app/game/homeworldTraversalRiderV246';
import {traversalTransportPilotVisibilityV252} from './app/game/homeworldTraversalProfilesV252';
import {traversalOccupantLayersV253} from './app/game/homeworldTraversalOccupantV253';
import {drawTraversalAvatarV246,traversalInspectionAppearanceV260,traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
import {hunterWorldMorphologyV1} from './app/game/hunterWorldMorphologyV1';
import {selectUserHunterVariant,USER_HUNTER_VARIANTS} from './app/game/userHunterVariants';
import {DEFAULT_CHROMATICS_V113} from './app/game/hunterChromaticsV113';
import {CANOPY_GLIDER_ART_V260} from './app/game/homeworldCanopyGliderV260';
import {CANOPY_WING_RIG_V261,canopyWingSourceReadyV261} from './app/game/canopyWingRigV261';
import {canopyWingImageV262} from './app/game/canopyWingRasterV262';
import {INSTANCE_ART_ROOT_V241,instanceAssetImageV241} from './app/game/homeworldInstanceAssetsV241';
const images=new Map(),failed=new Set();
${defaultAppearance.declarationList.getText(saveAst)};
${transportFunctions}
const drawTraversalTransportV246=drawTransportPoseV238;
const base={...DEFAULT_HUNTER_APPEARANCE},canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
const bodySets=${JSON.stringify(focus ? { native: ['young'], modular: ['series03-bone-crown-lineart', 'observations-spiked-tail'], detail: ['young'] }
  : quick ? { native: ['classic'], modular: ['series03-bone-crown-lineart'], detail: ['classic'] }
  : { native: ['classic', 'elder', 'super', 'feral', 'huntress', 'young'], modular: ['series03-bone-crown-lineart', 'observations-spiked-tail'], detail: ['classic'] })};
const appearance=id=>{const a=USER_HUNTER_VARIANTS.some(v=>v.id===id)?selectUserHunterVariant(base,id):{...base,bodyMorphId:id};return ${focus}&&id==='young'?{...a,bodyBuildIdV180:'lean'}:a;};
window.qa={model:${JSON.stringify(models[0])},speed:0,distance:137,reduced:false,occupied:true,markers:false,closeup:false,bodySet:'native',results:[]};
window.qa.render=()=>{
 const q=window.qa,bodies=bodySets[q.bodySet],station=traversalUtilityStationV261(q.model,'vehicle'),art=station.art;
 canvas.width=1440;canvas.height=100+bodies.length*410;
 g.fillStyle='#18221f';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#e2e5d7';g.font='600 25px sans-serif';
 g.fillText(q.model+' — surfaces des appuis indépendantes',24,34);
 g.font='15px sans-serif';g.fillStyle='#b8c5bd';g.fillText('Plaques V261 rigides · mécanisme et fond locaux V262 originaux · anatomies sans équipement',24,62);
 const results=[];
 for(const[row,id]of bodies.entries())for(const[column,heading]of[Math.PI,0].entries()){
  const x=360+column*720,y=475+row*410,zoom=q.closeup?4:Math.min(2,640/art.width),a=appearance(id),bare=traversalInspectionAppearanceV260(a);
  const offset=traversalTransportGeometryV246(art,...station.sourceDimensions,heading,zoom,{x:0,y:0}).point(art.saddle);
  const position=q.closeup?{x:x-offset.x,y:270+row*410-offset.y}:{x,y};
  const visual={appearance:a,armorId:'berserker',weaponIds:['wristblades','plasma-caster'],inspectionHideEquipmentV260:true};
  g.fillStyle='#24342e';g.fillRect(column*720+8,80+row*410,704,399);
  g.save();g.beginPath();g.rect(column*720+8,80+row*410,704,399);g.clip();
  let counts={selected:0,ready:0,error:0,calibration:''};
  const kind=drawTraversalTransportV246(g,position,'vehicle',q.model,heading,zoom,q.occupied
   ?{visual,speed:q.speed,distance:q.distance,reducedMotion:q.reduced,report:(selected,ready,error,calibration)=>{counts={selected,ready,error,calibration};}}:undefined);
  const size=hunterWorldMorphologyV1(bare),geo=traversalTransportGeometryV246(art,...station.sourceDimensions,heading,zoom,position);
  const pose=traversalMountedPoseV246(bare,art,geo,q.speed,q.distance,q.reduced,size.heightScale,size.widthScale);
  const plates=utilityFootplatePoseV262(traversalUtilityFootplatesV262(q.model,'vehicle'),geo,pose.contacts);
  if(q.markers)for(const[color,points]of[['#efaa5c',[geo.point(art.saddle),...pose.gripFitV260.sourceHandgrips,...pose.supportFitV258.sourceFootrests]],['#79e5b3',[pose.contacts.saddle,...pose.gripFitV260.fittedHandgrips,...pose.supportFitV258.fittedFootrests]]]){
   g.strokeStyle=color;g.lineWidth=1.5;for(const p of points){g.beginPath();g.arc(p.x,p.y,3.8,0,Math.PI*2);g.stroke();}
  }
  results.push({id,bodyBuild:a.bodyBuildIdV180??null,model:q.model,heading,speed:q.speed,distance:q.distance,reducedMotion:q.reduced,kind,...counts,source:canvas.dataset.utilityStationV261,footplateMode:canvas.dataset.utilityFootplatesV262,occupied:q.occupied,
   footplates:plates.units.map(unit=>({contact:unit.plate.contact,deltaSource:unit.delta,sourceWorld:unit.sourceWorld,targetWorld:unit.targetWorld,displacement:unit.displacement,sourceContact:unit.sourceContact,targetContact:unit.targetContact})),
   contacts:pose.contactError,gripFit:pose.gripFitV260,supportFit:pose.supportFitV258,
   anatomyLayers:traversalAvatarLayersV246(visual,pose.frame,true).map(l=>({id:l.id,slot:l.userPartSlot??null})),bones:pose.frame.bones});
  g.restore();
  g.textAlign='center';g.fillStyle='#e0e5d7';g.font='14px sans-serif';g.fillText(id+' / '+(column?'droite':'gauche'),x,y+3);g.textAlign='left';
 }
 q.results=results;
};
window.qa.checkSourcePieces=async(model)=>{
 const station=traversalUtilityStationV261(model,'vehicle'),rig=traversalUtilityFootplatesV262(model,'vehicle');
 const image=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
 const [master,floor,actuator]=await Promise.all([image(rig.source),image(rig.floor),image(UTILITY_ACTUATOR_V262.src)]);
 const make=()=>{const c=document.createElement('canvas');c.width=1536;c.height=1024;return c;};
 const raw=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 const digest=async c=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',raw(c)))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const geo=traversalTransportGeometryV246({...station.art,width:1536},1536,1024,Math.PI,1,{x:768,y:1024*(1-station.art.footY)});
 const nativeContacts=Object.fromEntries(rig.plates.map(p=>[p.contact,{x:p.sourceContact[0],y:p.sourceContact[1]}]));
 const draw=(c,pose,source=master,f=floor,kit=actuator)=>{const gg=c.getContext('2d');drawUtilityFootplateBaseV262(gg,source,f,pose);for(const pass of ['far','far-rim','near','near-rim'])drawUtilityFootplatePassV262(gg,source,kit,pose,pass);};
 const original=make();original.getContext('2d').drawImage(master,0,0);
 const resting=make();draw(resting,utilityFootplatePoseV262(rig,geo,nativeContacts));
 const restIdentity=(await digest(original))===(await digest(resting));
 const pieceActor=${JSON.stringify(focus ? 'young' : 'series03-bone-crown-lineart')};
 const bare=traversalInspectionAppearanceV260(appearance(pieceActor)),size=hunterWorldMorphologyV1(bare);
 const actualGeo=traversalTransportGeometryV246(station.art,...station.sourceDimensions,Math.PI,1,{x:0,y:0});
 const mounted=traversalMountedPoseV246(bare,station.art,actualGeo,0,137,false,size.heightScale,size.widthScale);
 const actualPlan=utilityFootplatePoseV262(rig,actualGeo,mounted.contacts);
 const contacts=Object.fromEntries(actualPlan.units.map(u=>[u.plate.contact,u.targetContact]));
 const plan=utilityFootplatePoseV262(rig,geo,contacts),moved=make();draw(moved,plan);
 const before=raw(original),after=raw(moved);let opaquePixelsLost=0,changedPixels=0;
 for(let n=0;n<before.length;n+=4){if(before[n+3]>200&&after[n+3]<200)opaquePixelsLost++;if(before[n]!==after[n]||before[n+1]!==after[n+1]||before[n+2]!==after[n+2]||before[n+3]!==after[n+3])changedPixels++;}
 const fixture=make(),fg=fixture.getContext('2d'),clean=make(),blank=make();fg.fillStyle='#008000';fg.fillRect(0,0,1536,1024);clean.getContext('2d').fillStyle='#0000ff';clean.getContext('2d').fillRect(0,0,1536,1024);
 const polygon=(gg,points)=>{gg.beginPath();points.forEach(([x,y],i)=>i?gg.lineTo(x,y):gg.moveTo(x,y));gg.closePath();};
 for(const [index,p]of rig.plates.entries()){fg.fillStyle=index?'#ffff00':'#ff0000';polygon(fg,p.surface);fg.fill();}
 const forced=Object.fromEntries(rig.plates.map((p,i)=>[p.contact,{x:p.sourceContact[0]+(i?180:0),y:p.sourceContact[1]-150}]));
 const probe=make();draw(probe,utilityFootplatePoseV262(rig,geo,forced),fixture,clean,blank);
 const pixel=(c,p)=>[...c.getContext('2d').getImageData(Math.round(p.x),Math.round(p.y),1,1).data];
 return{model,actor:pieceActor,bodyBuild:bare.bodyBuildIdV180??null,restIdentity,restSha256:await digest(resting),masterSha256:await digest(original),opaquePixelsLost,changedPixels,
  actualDisplacements:actualPlan.units.map(u=>({contact:u.plate.contact,world:u.displacement,source:u.delta})),
  oldSurfacePixels:rig.plates.map(p=>pixel(probe,{x:p.sourceContact[0],y:p.sourceContact[1]})),newSurfacePixels:rig.plates.map(p=>pixel(probe,forced[p.contact])),
  nativeCapture:moved.toDataURL(),restCapture:resting.toDataURL(),ownerCapture:probe.toDataURL()};
};
window.qa.render();
` }, bundle: true, platform: 'browser', target: 'es2022', write: false, format: 'iife', minify: true, metafile: true, logLevel: 'silent' });
stop();
const sourcePaths = [...new Set([...Object.keys(compiled.metafile.inputs).filter(file => file !== '<stdin>'),...Object.keys(extractedSourceHashes)])];
console.log(JSON.stringify({stage:'fixture-compiled',bytes:compiled.outputFiles[0].contents.length,sources:sourcePaths.length,extractedFunctions:['sprite','drawGroundShadow','drawTransportPoseV238']}));
const sourceHashes = async () => Object.fromEntries(await Promise.all(sourcePaths.map(async file => [file, hash(await readFile(resolve(root, file)))])));
const dependencySnapshotSha256 = { ...await sourceHashes(), ...extractedSourceHashes };
const proofPaths = [
  'app/game/homeworldUtilityFootplatesV262.ts','app/game/data/homeworldUtilityFootplatesV262.json',
  'app/game/homeworldUtilityStationsV261.ts', 'app/game/data/homeworldUtilityStationsV261.json',
  'app/game/homeworldTraversalRendererV231.ts', 'app/game/homeworldTraversalRiderV246.ts',
  'app/game/homeworldTraversalAvatarV246.ts', 'app/game/homeworldTraversalGripFitV260.ts',
  'app/game/homeworldTraversalSupportFitV258.ts', 'app/game/hunterMountedPose.ts',
  'app/game/hunterRig.ts', 'app/game/hunterWorldMorphologyV1.ts', 'app/game/userHunterVariants.ts',
];
const assets = new Map(), assetErrors = [], pageErrors = [], cases = [], captures = [], fallbacks = [], sourcePieceChecks = [], auxiliaryFallbacks = [];
const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer((req, res) => {
  if (req.url === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18221f;color:#ddd}canvas{display:block}</style><canvas></canvas><script src="/qa.js"></script>'); }
  if (req.url === '/qa.js') { res.setHeader('content-type', 'text/javascript'); return res.end(compiled.outputFiles[0].text); }
  if (req.url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  const source = decodeURIComponent((req.url ?? '/').split('?')[0]), path = resolve(root, 'public', '.' + source);
  if (!path.startsWith(resolve(root, 'public') + sep)) { res.writeHead(400); return res.end(); }
  try { let bytes = assets.get(source);
    if (!bytes) { bytes = readPublicAssetV252(root, source); if (!bytes) throw new Error('Public asset unavailable'); assets.set(source, bytes); }
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream'); res.end(bytes);
  } catch { assetErrors.push(source); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser, stage = 'launch';
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu','--js-flags=--max-old-space-size=128'] });
  // One explicit context survives closing a fallback tab in single-process Chromium.
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', error => pageErrors.push(String(error)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const ready = async (target, expected = 'illustrated-station', auxiliaryMissing = false) => target.waitForFunction(({source,auxiliaryMissing}) => {
    window.qa.render(); return window.qa.results.length > 0 && window.qa.results.every(item => item.kind === 'catalogue' && item.source === source
      && (source === 'legacy-unresolved-station' || (auxiliaryMissing?item.footplateMode==='static-v261-missing-floor-or-actuator':['source-rest','articulated-source-pieces'].includes(item.footplateMode))
       && (!item.occupied || item.selected > 0 && item.selected === item.ready)));
  }, {source:expected,auxiliaryMissing}, { polling: 300, timeout: 60000 });
  const capture = async (target, name) => { const path = resolve(out, name); await target.locator('canvas').screenshot({ path }); captures.push(path); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  for (const model of models) {
    stage = model + '-bare-bodies';
    for (const bodySet of ['native', 'modular']) for (const speed of quick ? [0] : [0, 100, 200]) {
      await page.evaluate(values => { Object.assign(window.qa, values); window.qa.render(); }, { model, bodySet, speed, distance: 137, reduced: false, occupied: true });
      await ready(page);
      const results = await page.evaluate(() => window.qa.results);
      assert.ok(results.every(item => item.error < .00002 && item.calibration === 'profile-sockets'));
      cases.push(...results);
      if (speed === 0) await capture(page, model + '-' + bodySet + '-bare.png');
    }
    for(const bodySet of ['native','modular']){
      await page.evaluate(values=>{Object.assign(window.qa,values);window.qa.render();},{bodySet,speed:0,distance:137,reduced:false,closeup:true});
      await ready(page);await capture(page,model+'-'+bodySet+'-footplate-detail.png');
    }
    await page.evaluate(()=>{window.qa.closeup=false;window.qa.render();});
    stage=model+'-source-pieces';
    const pieceCheck=await page.evaluate(model=>window.qa.checkSourcePieces(model),model);
    for(const [key,name]of [['nativeCapture','source-moving'],['restCapture','source-rest'],['ownerCapture','source-owner-probe']]){
      const path=resolve(out,model+'-'+name+'.png');await writeFile(path,Buffer.from(pieceCheck[key].split(',')[1],'base64'));captures.push(path);delete pieceCheck[key];
    }
    assert.equal(pieceCheck.restIdentity,true,'Rest recomposition is pixel-identical to the V261 master');
    assert.equal(pieceCheck.opaquePixelsLost,0,'Moving native parts leaves no transparent holes in the source silhouette');
    assert.deepEqual(pieceCheck.oldSurfacePixels,[[0,0,255,255],[0,0,255,255]],'Both old platforms are gone from their vacated coordinates');
    assert.deepEqual(pieceCheck.newSurfacePixels,[[255,0,0,255],[255,255,0,255]],'Both physical surfaces reach their new contacts exactly once');
    sourcePieceChecks.push(pieceCheck);
    stage = model + '-reduced-motion';
    await page.evaluate(() => { Object.assign(window.qa, { reduced: true, speed: 0, distance: 0, bodySet: 'detail' }); window.qa.render(); });
    await ready(page); const paused = await page.evaluate(() => window.qa.results.map(item => item.bones));
    await page.evaluate(() => { Object.assign(window.qa, { speed: 240, distance: 1900 }); window.qa.render(); });
    assert.deepEqual(await page.evaluate(() => window.qa.results.map(item => item.bones)), paused);
    await capture(page, model + '-classic-detail.png');
    await page.evaluate(() => { window.qa.markers = true; window.qa.render(); });
    await capture(page, model + '-contact-markers.png');
    await page.evaluate(() => { Object.assign(window.qa, { markers: false, occupied: false }); window.qa.render(); });
    await ready(page); await capture(page, model + '-parked.png');
    const fallback = await context.newPage();
    fallback.on('pageerror', error => pageErrors.push(String(error)));
    await fallback.route('**/game/mobility/utility-v261/**', route => route.fulfill({ status: 404, body: '' }));
    await fallback.goto(url, { waitUntil: 'domcontentloaded' });
    await fallback.evaluate(model => { Object.assign(window.qa, { model, bodySet: 'detail' }); window.qa.render(); }, model);
    await ready(fallback, 'legacy-unresolved-station');
    const rejected = await fallback.evaluate(() => window.qa.results);
    assert.ok(rejected.every(item => item.selected === 0 && item.ready === 0 && item.calibration === 'catalogue-preview:unresolved-station'));
    const pixels = target => target.evaluate(async () => {
      const c = document.querySelector('canvas');
      const digest = await crypto.subtle.digest('SHA-256', c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
      return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
    });
    const requestedOccupant = await pixels(fallback);
    await fallback.evaluate(() => { window.qa.occupied = false; window.qa.render(); });
    const noOccupant = await pixels(fallback);
    assert.equal(requestedOccupant, noOccupant, 'Missing new art leaves the complete old sprite, without a fictitious driver');
    fallbacks.push({ model, requestedOccupant, noOccupant, reports: rejected });
    await capture(fallback, model + '-legacy-fallback.png'); await fallback.close();
    const auxiliary=await context.newPage();auxiliary.on('pageerror',error=>pageErrors.push(String(error)));
    await auxiliary.route('**/game/mobility/utility-v262/**',route=>route.fulfill({status:404,body:''}));
    await auxiliary.goto(url,{waitUntil:'domcontentloaded'});
    await auxiliary.evaluate(model=>{Object.assign(window.qa,{model,bodySet:'modular',closeup:true});window.qa.render();},model);
    await ready(auxiliary,'illustrated-station',true);
    auxiliaryFallbacks.push(...await auxiliary.evaluate(()=>window.qa.results));
    await capture(auxiliary,model+'-auxiliary-fallback.png');await auxiliary.close();
  }
  assert.deepEqual(assetErrors, []); assert.deepEqual(pageErrors, []);
  const after = await sourceHashes(), changedDependencies = Object.keys(dependencySnapshotSha256).filter(path => dependencySnapshotSha256[path] !== after[path]);
  assert.deepEqual(changedDependencies.filter(path => proofPaths.includes(path)), [], 'No code used for this utility composition changed during capture');
  const report = { status: 'passed', stage, models, quick, focus, cases, fallbacks, auxiliaryFallbacks, sourcePieceChecks, captures, assetErrors, pageErrors,
    assetCount: assets.size, assets: [...assets].map(([src, bytes]) => ({ src, bytes: bytes.length, sha256: hash(bytes) })),
    codeSha256: Object.fromEntries(proofPaths.map(path => [path, dependencySnapshotSha256[path]])),
    dependencySnapshotSha256, changedDependencies, limits: ['Isolated real renderer; not a full campaign traversal', 'Generated art awaits human review', 'Reverse heading reflects a single authored source'] };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await writeFile(resolve(outputRoot, 'latest-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, models, cases: cases.length, assets: assets.size, captures, changedDependencies }, null, 2));
} catch (error) {
  await writeFile(resolve(out, 'failure.json'), JSON.stringify({ status: 'failed', stage, error: String(error), assetErrors, pageErrors, captures }, null, 2));
  throw error;
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
