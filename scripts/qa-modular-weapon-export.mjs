#!/usr/bin/env node
/** Check the actual portable files and standalone inspector, without a Next server. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
const directory=process.argv[2],receipt=process.argv[3];
if(!directory||!receipt||!path.isAbsolute(directory)||!path.isAbsolute(receipt))throw Error('Provide absolute export and receipt paths');
const geometry=JSON.parse(await readFile(path.join(directory,'native-geometry.json'),'utf8'));
const gameplay=JSON.parse(await readFile(path.join(directory,'gameplay.json'),'utf8'));
const sha256=b=>createHash('sha256').update(b).digest('hex');
const images=[];
for(const asset of [...geometry.masters,...geometry.kits.flatMap(k=>k.parts)]){
  assert.equal(path.isAbsolute(asset.src),false);
  const file=path.resolve(directory,asset.src);
  assert.ok(file.startsWith(path.resolve(directory)+path.sep));
  const bytes=await readFile(file);assert.equal(sha256(bytes),asset.sha256,asset.src);
  images.push({path:asset.src,sha256:asset.sha256,bytes:bytes.length});
}
assert.equal(new Set(images.map(i=>i.path)).size,images.length,'one path per native exported image');
assert.deepEqual(geometry.masters.map(asset=>asset.id).sort(),
  [...new Set(geometry.catalogueEntries.flatMap(entry=>entry.visuals.map(view=>view.assetId)))].sort(),
  'all model states, projectiles, supports and companions are actually exported');
assert.deepEqual(gameplay.models.map(m=>m.id).sort(),geometry.catalogueEntries.map(entry=>entry.id).sort());
for(const kit of geometry.kits)assert.ok(geometry.catalogueEntries.find(entry=>entry.id===kit.modelId)?.visuals.some(view=>view.assetId===kit.visualId),kit.id+' visual belongs to its model');
assert.deepEqual(gameplay.models.map(m=>m.id).sort(),[...new Set(geometry.kits.map(k=>k.modelId))].sort());
for(const kit of geometry.kits){assert.equal(kit.sourceScale,1);assert.ok(kit.masterSrc.startsWith('masters/'));}
const errors=[],missing=[],results=[];
let browser,failure;
try{
  browser=await chromium.launch({executablePath:process.env.YAUTJA_WEAPON_CHROMIUM??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:1000}});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('requestfailed',r=>missing.push({url:r.url(),error:r.failure()?.errorText}));
  await page.goto(pathToFileURL(path.join(directory,'index.html')).href);
  const selector=page.locator('main > label > select');
  for(const kit of geometry.kits){
    await selector.selectOption(kit.id);
    const view=page.locator(`[data-modular-weapon="${kit.id}"]`);
    await view.waitFor();assert.equal(await view.locator('[data-weapon-part]').count(),kit.parts.length);
    await view.locator('image').evaluateAll(async elements=>{
      await Promise.all(elements.map(e=>new Promise((resolve,reject)=>{
        const image=new Image();image.onload=()=>resolve(true);image.onerror=()=>reject(Error(e.href.baseVal));image.src=e.href.baseVal;
      })));
    });
    await page.getByRole('button',{name:'Afficher les pivots',exact:true}).click();
    assert.equal(await view.locator('circle').count(),kit.parts.length);
    await page.getByLabel('Examiner une pièce').selectOption(kit.parts[0].id);
    assert.equal(await page.getByRole('link',{name:'Télécharger cette pièce',exact:true}).getAttribute('href'),kit.parts[0].src);
    assert.equal(await page.getByRole('link',{name:'Télécharger la vue complète',exact:true}).getAttribute('href'),kit.masterSrc);
    await page.getByRole('button',{name:'Pièces écartées',exact:true}).click();
    await page.getByRole('button',{name:'Assemblage',exact:true}).click();
    results.push({id:kit.id,parts:kit.parts.length,status:'PASS'});
  }
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'portable mobile overflow');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}catch(error){failure=String(error);}
finally{
  const report={status:failure?'FAIL':'PASS',browser:browser?.version(),failure,
    models:gameplay.models.length,kits:geometry.kits.length,views:geometry.masters.length,parts:geometry.kits.reduce((n,k)=>n+k.parts.length,0),
    nativeImagesVerified:images.length,images,results,errors,missing,
    indexSha256:sha256(await readFile(path.join(directory,'index.html'))),
    scope:'file:// standalone inspector and native file hashes; no game campaign or artistic certification'};
  await mkdir(path.dirname(receipt),{recursive:true});await writeFile(receipt,JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();
  console.log(JSON.stringify({status:report.status,models:report.models,nativeImagesVerified:images.length,failure}));
}
if(failure)process.exitCode=1;
