#!/usr/bin/env node
/** Usage: node scripts/qa-capture-jaw-viewer.mjs ABSOLUTE_KIT_DIR ABSOLUTE_RECEIPT_JSON [CHROMIUM_PATH]
 * Real file:// browser QA for the standalone viewer; never executes proposed vehicle gameplay.
 */
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const directory=process.argv[2],receipt=process.argv[3];
if(!directory||!receipt||!path.isAbsolute(directory)||!path.isAbsolute(receipt)) {
  throw Error('Provide absolute kit-directory and receipt-JSON paths; optional third argument is Chromium executable.');
}
const root=path.resolve(directory),out=path.dirname(receipt);
const executablePath=process.argv[4]??process.env.YAUTJA_WEAPON_CHROMIUM??'/tmp/chromium';
const stem=path.basename(receipt,path.extname(receipt));
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const errors=[],consoleErrors=[],missing=[],remoteRequests=[],responses=[],results=[],screenshots=[],nativeImages=[];
let browser,failure,manifest,indexSha256;
const localFile=relative=>{
  assert.equal(path.isAbsolute(relative),false,'relative resource path');
  const resolved=path.resolve(root,relative);
  assert.ok(resolved.startsWith(root+path.sep),'resource remains inside the portable directory');
  return resolved;
};
const assertNoOverflow=async page=>{
  const measured=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,
    bodyWidth:document.body.scrollWidth,stages:[...document.querySelectorAll('.stage')].map(stage=>{
      const box=stage.getBoundingClientRect(),child=stage.firstElementChild.getBoundingClientRect();
      return {container:{x:box.x,y:box.y,width:box.width,height:box.height},
        content:{x:child.x,y:child.y,width:child.width,height:child.height},
        fits:child.left>=box.left-1&&child.top>=box.top-1&&child.right<=box.right+1&&child.bottom<=box.bottom+1};
    })}));
  assert.ok(measured.documentWidth<=measured.width,'no document horizontal overflow');
  assert.ok(measured.bodyWidth<=measured.width,'no body horizontal overflow');
  assert.ok(measured.stages.every(stage=>stage.fits),'complete master and canvas remain inside their stages');
  return measured;
};
const snapshot=async(page,label)=>{
  const filename=stem+'.'+label+'.png';
  await page.screenshot({path:path.join(out,filename),fullPage:true,animations:'disabled'});
  screenshots.push({label,path:filename,sha256:sha256(await readFile(path.join(out,filename))),
    visualReview:'pending-independent-inspection'});
};
const inspectCanvas=async(page,expectedMode,expectedPivots)=>{
  const state=await page.locator('#assembly').evaluate(canvas=>({
    width:canvas.width,height:canvas.height,mode:canvas.dataset.mode,
    partCount:Number(canvas.dataset.partCount),sourceScale:Number(canvas.dataset.sourceScale),
    pivots:canvas.dataset.pivots,draws:window.__captureJawQaFrame??[]
  }));
  assert.equal(state.mode,expectedMode);assert.equal(state.pivots,String(expectedPivots));
  assert.equal(state.partCount,4);assert.equal(state.sourceScale,1);assert.equal(state.draws.length,4);
  assert.equal(new Set(state.draws.map(draw=>draw.src)).size,4,'each part is drawn once');
  for(const part of manifest.parts){
    const url=pathToFileURL(localFile(part.src)).href;
    const draw=state.draws.find(candidate=>candidate.src===url);
    assert.ok(draw,'actual canvas draw for '+part.id);
    assert.equal(draw.args.length,2,'native drawImage(image,x,y), with no per-part resampling');
    assert.equal(draw.imageWidth,part.width);assert.equal(draw.imageHeight,part.height);
    assert.ok(draw.args.every(Number.isInteger),'integer native placement');
    const [x,y]=draw.args;
    assert.ok(x>=0&&y>=0&&x+part.width<=state.width&&y+part.height<=state.height,'full part within canvas: '+part.id);
    if(expectedMode==='assembled'&&!expectedPivots){
      assert.deepEqual(draw.args,[part.sourceRect.x,part.sourceRect.y],part.id+' exact sourceRect placement');
    }
  }
  if(expectedMode==='assembled'&&!expectedPivots){
    assert.deepEqual([state.width,state.height],[manifest.width,manifest.height]);
  }
  return state;
};

try {
  await mkdir(out,{recursive:true});
  manifest=JSON.parse(await readFile(path.join(root,'manifest.json'),'utf8'));
  assert.equal(manifest.status,'vehicle-integration-pending');
  assert.equal(manifest.runtimeEnabled,false);assert.equal(manifest.playable,false);
  assert.equal(manifest.parts.length,4);assert.equal(manifest.sourceScale,1);
  const index=await readFile(path.join(root,'index.html'));indexSha256=sha256(index);
  for(const image of [{src:manifest.masterSrc,sha256:manifest.masterSha256,width:manifest.width,height:manifest.height},...manifest.parts]){
    const bytes=await readFile(localFile(image.src));
    assert.equal(sha256(bytes),image.sha256,image.src+' native image hash');
    nativeImages.push({src:image.src,width:image.width,height:image.height,sha256:image.sha256,bytes:bytes.length});
  }
  assert.equal(nativeImages.length,5);
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
  page.on('pageerror',error=>errors.push(String(error)));
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
  page.on('requestfailed',request=>missing.push({url:request.url(),error:request.failure()?.errorText}));
  page.on('request',request=>{if(/^https?:/.test(request.url()))remoteRequests.push(request.url());});
  page.on('response',response=>{if(response.status()>=400)responses.push({url:response.url(),status:response.status()});});
  // Observe real rendering without modifying the delivered HTML. A clear starts one canvas frame.
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,draw=proto.drawImage;
    proto.clearRect=function(...args){if(this.canvas.id==='assembly')window.__captureJawQaFrame=[];return clear.apply(this,args);};
    proto.drawImage=function(image,...args){
      if(this.canvas.id==='assembly'){
        window.__captureJawQaFrame??=[];
        window.__captureJawQaFrame.push({src:image.currentSrc||image.src,args,
          imageWidth:image.naturalWidth,imageHeight:image.naturalHeight});
      }
      return draw.call(this,image,...args);
    };
  });
  await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'load'});
  await page.waitForFunction(()=>document.querySelector('#assembly')?.dataset.partCount==='4');
  const master=await page.locator('.stage img').evaluate(image=>({loaded:image.complete&&image.naturalWidth>0,
    width:image.naturalWidth,height:image.naturalHeight,src:image.currentSrc}));
  assert.equal(master.loaded,true);assert.deepEqual([master.width,master.height],[manifest.width,manifest.height]);
  assert.equal(master.src,pathToFileURL(localFile(manifest.masterSrc)).href);
  await page.getByText('Module véhicule — intégration en attente',{exact:true}).waitFor();
  const linkResults=[];
  for(const expected of nativeImages){
    const locator=page.locator(`a[href="${expected.src}"][download]`);
    assert.equal(await locator.count(),1,expected.src+' native PNG link');
    const href=await locator.evaluate(link=>link.href);
    assert.equal(href,pathToFileURL(localFile(expected.src)).href);
    const decoded=await page.evaluate(src=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve({width:image.naturalWidth,height:image.naturalHeight});
      image.onerror=()=>reject(Error('Native link cannot load: '+src));image.src=src;
    }),href);
    assert.deepEqual(decoded,{width:expected.width,height:expected.height});
    linkResults.push({src:expected.src,href,downloadLinkPresent:true,browserDecoded:true,...decoded});
  }
  assert.equal(await page.locator('a[href="GAMEPLAY.md"]').count(),1);
  await readFile(localFile('GAMEPLAY.md'));
  for(const viewport of [{name:'desktop',width:1280,height:1000},{name:'mobile390',width:390,height:844}]){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    if(await page.locator('#pivots').getAttribute('aria-pressed')==='true')await page.locator('#pivots').click();
    await page.locator('#assembled').click();
    assert.equal(await page.locator('#assembled').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#separated').getAttribute('aria-pressed'),'false');
    const assembled=await inspectCanvas(page,'assembled',false);
    const assembledLayout=await assertNoOverflow(page);
    await snapshot(page,viewport.name+'-assembled');
    await page.locator('#separated').click();
    assert.equal(await page.locator('#separated').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#assembled').getAttribute('aria-pressed'),'false');
    const separated=await inspectCanvas(page,'separated',false);
    assert.notDeepEqual(separated.draws.map(draw=>draw.args),assembled.draws.map(draw=>draw.args),'inspection separation changes placement');
    await page.locator('#pivots').click();
    assert.equal(await page.locator('#pivots').getAttribute('aria-pressed'),'true');
    const separatedWithPivots=await inspectCanvas(page,'separated',true);
    const separatedLayout=await assertNoOverflow(page);
    await snapshot(page,viewport.name+'-separated-pivots');
    await page.locator('#assembled').click();
    const assembledWithPivots=await inspectCanvas(page,'assembled',true);
    await page.locator('#pivots').click();
    await inspectCanvas(page,'assembled',false);
    await page.locator('summary').click();
    const detailsLayout=await assertNoOverflow(page);
    assert.equal(await page.locator('#part-table tr').count(),4);
    await page.locator('summary').click();
    results.push({viewport,status:'PASS',master,assembled,separated,separatedWithPivots,assembledWithPivots,
      layouts:{assembled:assembledLayout,separatedWithPivots:separatedLayout,detailsOpen:detailsLayout},
      nativeLinks:linkResults,allThreeButtonsExercised:true,resetToNativePlacement:true});
  }
  assert.deepEqual(errors,[],'no JavaScript errors');assert.deepEqual(consoleErrors,[],'no console errors');
  assert.deepEqual(missing,[],'no missing file requests');assert.deepEqual(responses,[],'no failed responses');
  assert.deepEqual(remoteRequests,[],'no external network dependencies');
} catch(error) {
  failure=error?.stack??String(error);
} finally {
  const report={schemaVersion:1,date:'2026-12-08',status:failure?'FAIL':'PASS',browser:browser?.version(),
    executablePath,directory:root,indexSha256,failure:failure??null,partCount:manifest?.parts.length,
    nativeImagesVerified:nativeImages.length,nativeImages,results,screenshots,
    javascriptErrors:errors,consoleErrors,failedRequests:missing,failedResponses:responses,remoteRequests,
    scope:'Real Chromium file:// viewer; desktop and mobile390 interactions, geometry, native links and screenshots. No proposed vehicle gameplay executed.',
    gameplayAcceptanceCasesExecuted:0,canonicalFidelityCertified:false};
  await mkdir(out,{recursive:true});await writeFile(receipt,JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();
  console.log(JSON.stringify({status:report.status,viewports:results.length,nativeImagesVerified:nativeImages.length,
    screenshots:screenshots.length,receipt,failure:failure?failure.split('\n')[0]:null}));
}
if(failure)process.exitCode=1;
