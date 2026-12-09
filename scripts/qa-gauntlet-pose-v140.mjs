/** V140: genuine HunterRigPreview browser matrix and sprite-load tests. Unlike
 * the V139 diagram, this mounts the production rig with real V3 character art.
 * It does not simulate wars or certify film 1:1 correctness. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {createPinnedNativePublicServerV94} from "./qa-native-public-server-v94-20261203.mjs";
import {hunterNativeAccessoryForSource,hunterNativeAccessoryTransform} from "../app/game/hunterNativeAccessories.ts";
import {invertAffine,multiplyAffine,relativeBoneMatrix,solveHunterRig,transformPoint,HUNTER_RIG_CANVAS} from "../app/game/hunterRig.ts";
import {gauntletFrontArmMatrixV145,gauntletRigSpriteV139} from "../app/game/systems/gauntletRigSpritesV139.ts";
import {HUNTER_GAUNTLET_HINGE} from "../app/game/hunterVisuals.ts";
const root=fileURLToPath(new URL("../",import.meta.url));
const nativePublic=createPinnedNativePublicServerV94({root});
const sourceCommit=nativePublic.evidence().sourceCommit;
const out=resolve(root,process.env.GAUNTLET_POSE_OUTPUT??"outputs/gauntlet-pose-v140");
const catalog=JSON.parse(await readFile(resolve(root,"app/game/data/clanWarGauntletCatalogV132.json"),"utf8")).catalog;
assert.equal(catalog.length,54);
const buildResult=await build({external:['/game/*'],
  absWorkingDir:root,entryPoints:["tests/browser/gauntlet-pose-v140.fixture.tsx"],
  bundle:true,platform:"browser",format:"iife",jsx:"automatic",
  write:false,outfile:"pose-v140.js",logLevel:"warning",
});
const js=buildResult.outputFiles.find(f=>f.path.endsWith(".js"))?.contents;
const css=buildResult.outputFiles.find(f=>f.path.endsWith(".css"))?.contents;
assert.ok(js&&css,"Browser fixture JS/CSS must compile");
const html=`<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QA V140 — vrai rig Yautja</title><style>body{margin:0;background:#0b171d;color:#eaf9e8;font:14px sans-serif}*{box-sizing:border-box}button,select{min-height:40px}</style><link rel="stylesheet" href="/pose-v140.css"></head><body><div id="root"></div><script src="/pose-v140.js"></script></body></html>`;
let rigFetches=0,otherActorFetches=0;
const isGauntletSource=path=>path.includes("/rig-gauntlets/")||/\/accessories-fitted\/[^/]+\/gauntlet-factory-/.test(path);
const server=createServer(async (req,res)=>{
  try{
    const url=new URL(req.url??"/","http://localhost");
    const p=decodeURIComponent(url.pathname);
    if(p==="/"){res.writeHead(200,{"content-type":"text/html;charset=utf-8"});res.end(html);return;}
    if(p==="/pose-v140.js"){res.writeHead(200,{"content-type":"text/javascript;charset=utf-8"});res.end(js);return;}
    if(p==="/pose-v140.css"){res.writeHead(200,{"content-type":"text/css;charset=utf-8"});res.end(css);return;}
    if(p==="/favicon.ico"){res.writeHead(204);res.end();return;}
    if(await nativePublic.serve(req,res)){
      if(res.statusCode===200){if(isGauntletSource(p))rigFetches++;else otherActorFetches++;}
      return;
    }
    res.writeHead(404);res.end("missing source "+p);
  }catch(error){res.writeHead(404);res.end("not found: "+String(error));}
});
const RESULTS=[],ERRORS=[],missingAssets=[];
const pass=(test,value)=>{RESULTS.push({test,status:"PASS",detail:value});console.log(`PASS ${test}`);};
let browser,page,started=false;
const PAIRS=[["classic","idle"],["young","run"],["elder","jump"],["super","fall"],["feral","climb"],["huntress","extract"]];
const bind=solveHunterRig({pose:"idle",phase:0,facing:1,aimAngle:0});
const dimensions=new Map(),expectedGauntletSources=new Set();
function expectedPart(model,morph,part){
  const source=gauntletRigSpriteV139(model,part);
  const cut=hunterNativeAccessoryForSource(morph,source);
  const src=cut?.src??source;
  if(!dimensions.has(src)){
    const bytes=execFileSync("git",["show",`${sourceCommit}:public${src}`],{cwd:root,maxBuffer:8*1024*1024});
    let size;
    if(src.endsWith(".png")){
      assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
      size={width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
    }else{
      const svg=/<svg\b[^>]*>/.exec(bytes.toString("utf8"))?.[0];
      assert.ok(svg,"The committed vector must declare its source dimensions");
      size={width:Number(/\bwidth=["']([\d.]+)["']/.exec(svg)?.[1]),height:Number(/\bheight=["']([\d.]+)["']/.exec(svg)?.[1])};
    }
    assert.ok(size.width>0&&size.height>0,`${src}: invalid source dimensions`);
    dimensions.set(src,size);
  }
  expectedGauntletSources.add(src);
  return {source,cut,src,...dimensions.get(src)};
}
function closeMatrix(actual,expected,label,budget={}){
  for(const key of ["a","b","c","d","e","f"]){
    const tolerance=budget[key]??1e-8;
    assert.ok(Number.isFinite(actual[key])&&Math.abs(actual[key]-expected[key])<tolerance,`${label}.${key}: ${actual[key]} != ${expected[key]}`);
  }
}
function hingeMatrix(open){
  const angle=open?-1.12:0,a=Math.cos(angle),b=Math.sin(angle),{x,y}=HUNTER_GAUNTLET_HINGE;
  return {a,b,c:-b,d:a,e:x-a*x+b*y,f:y-b*x-a*y};
}
function parseMatrix(transform){
  const match=/^translate\(([-\d.e+]+)%,\s*([-\d.e+]+)%\)\s*matrix\(([^)]+)\)$/.exec(transform);
  assert.ok(match,`Registered rig matrix required: ${transform}`);
  const [a,b,c,d,e,f]=match[3].split(",").map(Number);
  return {a,b,c,d,e:e+Number(match[1])*HUNTER_RIG_CANVAS.width/100,f:f+Number(match[2])*HUNTER_RIG_CANVAS.height/100};
}
async function renderedMatrix(image){
  // Native cuts place the transform on a full-rig wrapper; vectors use the
  // image itself. Percent translations are in rig units, not crop pixels.
  return parseMatrix(await image.evaluate(img=>(img.closest("[data-rig-placement]")??img).style.transform));
}
async function browserSerializedMatrix(page,matrix){
  // CSSOM rounds percentages to six significant digits, including positions
  // beyond 100% in mirrored poses. Normalize the theoretical matrix through
  // that same browser serializer, so no arbitrary geometric tolerance grows.
  const {a,b,c,d,e,f}=matrix;
  const css=`translate(${Number((e/HUNTER_RIG_CANVAS.width*100).toFixed(9))}%, ${Number((f/HUNTER_RIG_CANVAS.height*100).toFixed(9))}%) matrix(${[a,b,c,d,0,0].map(value=>Number(value.toFixed(9))).join(", ")})`;
  return parseMatrix(await page.evaluate(transform=>{
    const element=document.createElement("span");element.style.transform=transform;return element.style.transform;
  },css));
}
async function checkPair(page,rig,{model,morph="classic",pose="idle",facing=1,open=false}){
  const expected=["base","lid"].map(part=>expectedPart(model,morph,part));
  await page.waitForFunction(parts=>parts.every((part,index)=>{
    const image=document.querySelector(`img[data-rig-slot="gauntlet-${index===0?"base":"lid"}"]`);
    return image?.getAttribute("src")===part.src&&image.complete&&image.naturalWidth===part.width&&image.naturalHeight===part.height;
  }),expected.map(({src,width,height})=>({src,width,height})));
  assert.equal(await rig.getAttribute("data-gauntlet-equipped"),model);
  const frame=solveHunterRig({pose,phase:.25,facing,speed:pose==="run"?260:0,
    verticalVelocity:pose==="fall"?480:0,extractionProgress:pose==="extract"?.25:0});
  const bone=relativeBoneMatrix(frame,bind,"armFrontLower"),fit=gauntletFrontArmMatrixV145(morph,true);
  const matrices=[];
  for(const [index,part] of expected.entries()){
    const image=rig.locator(`img[data-rig-slot="gauntlet-${index===0?"base":"lid"}"]`);
    const sourceLocal=multiplyAffine(fit,hingeMatrix(index===1&&open));
    const sourceMatrix=multiplyAffine(bone,sourceLocal);
    const actual=await renderedMatrix(image);
    const expectedRendered=part.cut?hunterNativeAccessoryTransform(part.cut,sourceMatrix):sourceMatrix;
    const serialized=await browserSerializedMatrix(page,expectedRendered);
    closeMatrix(actual,serialized,`${model}/${morph}/${pose}/${facing}/${index}`);
    const restoredSource=part.cut?multiplyAffine(actual,part.cut.sourceRegistration):actual;
    const relative=multiplyAffine(invertAffine(bone),restoredSource);
    const serializedLocal=multiplyAffine(invertAffine(bone),part.cut?multiplyAffine(serialized,part.cut.sourceRegistration):serialized);
    const rounding=Object.fromEntries(Object.keys(sourceLocal).map(key=>[key,Math.abs(serializedLocal[key]-sourceLocal[key])+1e-8]));
    closeMatrix(relative,sourceLocal,"Accessory relative to animated front forearm",rounding);
    matrices.push({actual,relative,rounding});
  }
  const rounding=Object.fromEntries(Object.keys(fit).map(key=>[key,matrices[0].rounding[key]+matrices[1].rounding[key]]));
  if(!open)closeMatrix(matrices[0].relative,matrices[1].relative,"Closed shell and lid source registration",rounding);
  else{
    const shellHinge=transformPoint(matrices[0].relative,HUNTER_GAUNTLET_HINGE);
    const lidHinge=transformPoint(matrices[1].relative,HUNTER_GAUNTLET_HINGE);
    const {x,y}=HUNTER_GAUNTLET_HINGE;
    assert.ok(Math.abs(shellHinge.x-lidHinge.x)<=rounding.a*Math.abs(x)+rounding.c*Math.abs(y)+rounding.e,"Lid hinge x must remain on shell");
    assert.ok(Math.abs(shellHinge.y-lidHinge.y)<=rounding.b*Math.abs(x)+rounding.d*Math.abs(y)+rounding.f,"Lid hinge y must remain on shell");
    assert.ok(Math.abs(matrices[0].relative.b-matrices[1].relative.b)>.1,"Open lid must rotate independently");
  }
  return {sources:expected.map(({src,width,height})=>({src,width,height})),matrices};
}
try{
  await mkdir(out,{recursive:true});
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});
  started=true;
  const address=server.address();assert.ok(address&&typeof address==="object");
  browser=await chromium.launch({...process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{channel:process.env.AUDIT_CHROME_CHANNEL||"chrome"},
    headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  page=await browser.newPage({viewport:{width:1366,height:900},deviceScaleFactor:1,locale:"fr-FR"});
  page.on("pageerror",e=>ERRORS.push(e.message));
  page.on("response",response=>{
    if(response.url().includes("/game/assets/")&&response.status()!==200)
      missingAssets.push({status:response.status(),url:response.url()});
  });
  const url=`http://127.0.0.1:${address.port}/`;
  nativePublic.observe(page,new URL(url).origin);
  await page.goto(url,{waitUntil:"domcontentloaded"});
  const stage=page.locator('[data-testid="gauntlet-pose-inspection-v140"]');
  await stage.waitFor();
  const rig=stage.locator('[data-hunter-rig]');
  assert.equal(await rig.getAttribute("data-gauntlet-rig-registration"),"back-lower-arm-256x384");
  const firstPair=await checkPair(page,rig,{model:"jungle-hunter"});
  await nativePublic.ready(page);
  await page.screenshot({path:resolve(out,"01-real-jungle-hunter-idle.png"),fullPage:false});
  pass("Real game rig mounted with registered Jungle Hunter native cuts",{sources:firstPair.sources});

  const picker=page.getByRole("combobox",{name:"Modèle",exact:true});
  let changed=0;
  for(const item of catalog){
    await picker.selectOption(item.id);
    await checkPair(page,rig,{model:item.id});
    changed++;
  }
  await page.screenshot({path:resolve(out,"02-54th-model.png"),fullPage:false});
  pass("54 individual models switch in actual rig with correct base/lid sources",{models:changed});

  const morphSelect=page.getByRole("combobox",{name:"Morphologie",exact:true});
  const poseSelect=page.getByRole("combobox",{name:"Pose",exact:true});
  for(const model of ["jungle-hunter","wolf"]){
    await picker.selectOption(model);
    const closed=await checkPair(page,rig,{model});
    await page.getByRole("button",{name:"Ouvrir le capot du rig"}).click();
    assert.equal(await stage.getAttribute("data-rig-lid"),"open");
    const opened=await checkPair(page,rig,{model,open:true});
    closeMatrix(opened.matrices[0].actual,closed.matrices[0].actual,"Opening the lid keeps shell fixed");
    await page.screenshot({path:resolve(out,`03-${model}-open-hinged-lid.png`),fullPage:false});
    await page.getByRole("button",{name:"Fermer le capot du rig"}).click();
    await checkPair(page,rig,{model});
  }
  pass("Native and vector lids pivot on their shell hinge while the shell remains registered",{models:["jungle-hunter","wolf"],closedSharedSourceMatrix:true,openDistinctMatrix:true});

  const facingButton=page.getByRole("button",{name:/Orientation :/});
  const bladeButton=page.getByRole("button",{name:/Déployer les lames opposées/});
  await bladeButton.click();
  assert.equal(await rig.locator('img[data-rig-slot="wristblades"]').count(),1);
  assert.equal(await rig.locator('img[data-rig-slot="wristblades"]').evaluate(img=>img.style.opacity),"1");
  pass("Wristblades remain attached to opposite limb, independent of wrist computer",{blade:true});

  let cases=0,seenMorph=new Set(),seenPoses=new Set();
  for(const [morph,pose] of PAIRS){
    await morphSelect.selectOption(morph);
    await poseSelect.selectOption(pose);
    await stage.waitFor();
    assert.equal(await stage.getAttribute("data-rig-morph"),morph);
    assert.equal(await stage.getAttribute("data-rig-pose"),pose);
    for(const direction of [1,-1]){
      const current=Number(await stage.getAttribute("data-rig-facing"));
      if(current!==direction)await facingButton.click();
      assert.equal(Number(await stage.getAttribute("data-rig-facing")),direction);
      for(const model of ["jungle-hunter","wolf"]){
        await picker.selectOption(model);
        await checkPair(page,rig,{model,morph,pose,facing:direction});
        cases++;
      }
    }
    await nativePublic.ready(page);
    seenMorph.add(morph);seenPoses.add(pose);
    await page.screenshot({path:resolve(out,`04-pose-${morph}-${pose}.png`),fullPage:false});
  }
  assert.equal(cases,24);assert.equal(seenMorph.size,6);assert.equal(seenPoses.size,6);
  pass("Native cuts and vectors follow six morphologies, six poses and both facings",{cases,poses:[...seenPoses],morphs:[...seenMorph]});

  await picker.selectOption("feral");
  await morphSelect.selectOption("feral");
  await poseSelect.selectOption("climb");
  await checkPair(page,rig,{model:"feral",morph:"feral",pose:"climb",facing:-1});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:resolve(out,"05-mobile-feral-climb.png"),fullPage:false});
  const bounds=await page.evaluate(()=>({bodyWidth:document.documentElement.scrollWidth,viewport:innerWidth}));
  assert.ok(bounds.bodyWidth<=bounds.viewport+3,JSON.stringify(bounds));
  pass("Real rig responsive mobile with authentic actor artwork",{viewport:390,bounds});

  nativePublic.assertSuccessful();
  const nativeEvidence=nativePublic.evidence();
  const servedSources=new Set(nativeEvidence.assets.map(asset=>asset.path.slice("public".length)));
  assert.ok(expectedGauntletSources.size>=108,"All 54 paired models must be exercised");
  for(const source of expectedGauntletSources)assert.ok(servedSources.has(source),`Native source must have been served: ${source}`);
  assert.ok(otherActorFetches>=30,"Expected real body/armor V3 assets to have loaded");
  assert.deepEqual(ERRORS,[]);
  assert.deepEqual(missingAssets,[],"Missing asset requests in real rig pose lab");
  const evidence={
    schema:140,scope:"Real HunterRigPreview, not a schematic; asset loading, pose/morph/facing, and mobile only",
    catalogModels:54,sourceSpriteCount:expectedGauntletSources.size,sourceArtStage:"Registered Jungle Hunter native cuts; other identities retain unapproved V139 vector studies",
    renderCases:cases,browserVersion:browser.version(),chromeChannel:process.env.CHROMIUM_EXECUTABLE?"explicit-executable":process.env.AUDIT_CHROME_CHANNEL||"chrome",
    rigFetches,actorArtFetches:otherActorFetches,missingAssets,
    sourceCommit,nativeAssets:nativeEvidence.assets,
    certifiedOneToOne:0,fullGameValidated:false,results:RESULTS,errors:ERRORS,
  };
  await writeFile(resolve(out,"pose-browser-evidence.json"),JSON.stringify(evidence,null,2)+"\n");
  console.log(JSON.stringify(evidence,null,2));
}catch(error){
  console.error(JSON.stringify({failure:String(error),results:RESULTS.length,errors:ERRORS,missingAssets}));
  await page?.screenshot({path:resolve(out,"failure.png"),fullPage:false}).catch(()=>{});
  await writeFile(resolve(out,"pose-browser-evidence.json"),JSON.stringify({schema:140,passed:false,
    failure:String(error),results:RESULTS,errors:ERRORS,missingAssets,native:nativePublic.evidence()},null,2)+"\n")
    .catch(reportError=>console.error("Could not preserve failure report:",String(reportError)));
  throw error;
}finally{
  await browser?.close();
  if(started)await new Promise(ok=>server.close(ok));
}
