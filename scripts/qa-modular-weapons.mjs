import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve,dirname,extname,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,process.env.YAUTJA_WEAPON_QA_OUT??'production/modular-weapons-20261207/qa/browser');mkdirSync(out,{recursive:true});
const screenshotSelection=process.env.YAUTJA_WEAPON_QA_SCREENSHOTS?.split(',');
const baseSource=process.env.YAUTJA_WEAPON_BASE_CHECKOUT;
const baseTree=new Map(execFileSync('git',['ls-tree','-r','HEAD','--','public'],{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).split('\n').filter(Boolean).map(l=>{const [meta,p]=l.split('\t');return[p,meta.split(' ')[2]];}));
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/modular-weapons.fixture.tsx'],bundle:true,write:false,
  platform:'browser',format:'iife',jsx:'automatic',target:'es2022',define:{'process.env.NODE_ENV':'"production"'},
  external:['/game/*','/assets/*'],outfile:'/tmp/modular-weapons-qa/fixture.js',logLevel:'silent'});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')),css=bundle.outputFiles.find(f=>f.path.endsWith('.css'));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja modular weapons QA</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}header{border-bottom:1px solid #576749;margin-bottom:20px}header>p:first-child{color:#d1bd7c;letter-spacing:.18em;font-size:12px}h1{font-size:30px}a{color:#d2ddb4}button,select{font:inherit;margin:5px;padding:8px;color:#e4eedb;background:#24372c;border:1px solid #748367;border-radius:4px}button{cursor:pointer}.workbench{display:grid;grid-template-columns:1.6fr 1fr;gap:24px}.workbench>section{min-width:0;padding:16px;border:1px solid #50624b;border-radius:12px;background:#142019}.rig{height:440px}select{max-width:100%}@media(max-width:700px){body{padding:10px}.workbench{display:block}.workbench>section{margin-bottom:14px}.rig{height:320px}h1{font-size:23px}}</style><div id="root"></div><script src="/fixture.js"></script></html>';
const missing=new Set(),materialized=new Set(),served=new Set(),errors=[],results=[],rendererDiagnostics=[];
const types={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}
    if(pathname==='/fixture.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(js.contents);return;}
    if(pathname==='/fixture.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(css?.contents??'');return;}
    if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
    const relative='public'+decodeURIComponent(pathname),file=resolve(root,relative);
    if(!file.startsWith(resolve(root,'public')+sep))throw Error('Invalid public path');
    if(!existsSync(file)&&baseSource&&baseTree.has(relative)){
      const source=resolve(baseSource,relative);
      if(existsSync(source)){
        const bytes=readFileSync(source),hash=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
        if(hash!==baseTree.get(relative))throw Error('Legacy asset differs from base commit: '+relative);
        mkdirSync(dirname(file),{recursive:true});copyFileSync(source,file);materialized.add(relative);
      }
    }
    if(!existsSync(file)&&process.env.YAUTJA_WEAPON_FETCH_BASE==='1'&&baseTree.has(relative)){
      const bytes=execFileSync('git',['show','HEAD:'+relative],{cwd:root,maxBuffer:32*1024*1024});
      const hash=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
      if(hash!==baseTree.get(relative))throw Error('Fetched asset differs from base commit');
      mkdirSync(dirname(file),{recursive:true});writeFileSync(file,bytes);materialized.add(relative);
    }
    if(!existsSync(file)){missing.add(relative);res.writeHead(404);res.end();return;}
    served.add(relative);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'});res.end(readFileSync(file));
  }catch(e){errors.push(String(e));res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let browser;let failure;
try{
  browser=await chromium.launch({executablePath:process.env.YAUTJA_WEAPON_CHROMIUM??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:1100}});page.on('pageerror',e=>errors.push(String(e)));
  const cdp=await page.context().newCDPSession(page);
  // A sparse base checkout may fetch original rig sprites from Git during the first load.
  // Keep the normal navigation budget unless this explicit restoration mode is enabled.
  await page.goto(base,{timeout:process.env.YAUTJA_WEAPON_FETCH_BASE==='1'?180000:30000});await page.locator('[data-qa-model]').waitFor();
  assert.equal(await page.locator('[data-produced-parts] [data-weapon-part]').count(),0,'closed catalogue inspectors do not mount native parts');
  const kits=JSON.parse(readFileSync(resolve(root,'app/game/data/modularWeaponKits.json'),'utf8')).kits;
  for(const kit of kits){
    await page.locator('[data-qa-model]').selectOption(kit.id);await page.locator('[data-qa-equip]').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-qa-rig] img')].every(i=>i.complete&&i.naturalWidth>0));
    const state=JSON.parse(await page.locator('[data-qa-state]').textContent());
    assert.ok(Object.values(state.appearance.producedArsenalSelections).includes(kit.modelId),kit.id);
    assert.equal(await page.locator(`.workbench [data-modular-weapon="${kit.id}"] [data-weapon-part]`).count(),kit.parts.length);
    const catalogueView=page.locator(`[data-produced-arsenal="${kit.modelId}"] [data-produced-view="${kit.visualId}"]`);
    if(await catalogueView.count())await catalogueView.click();
    const catalogueParts=page.locator(`[data-produced-parts="${kit.modelId}"]`);
    await catalogueParts.locator(':scope > summary').click();
    await page.waitForFunction(id=>{
      const image=document.querySelector(`[data-produced-arsenal="${id}"] img`);
      return image?.complete&&image.naturalWidth>0;
    },kit.modelId);
    const catalogueImage=page.locator(`[data-produced-arsenal="${kit.modelId}"] img`).first();
    assert.ok((await catalogueImage.getAttribute('src')).endsWith('.webp'),kit.id+' uses a reduced card preview');
    assert.ok(await catalogueImage.evaluate(image=>Math.max(image.naturalWidth,image.naturalHeight)<=512),kit.id+' card preview size');
    await page.waitForFunction(({id,count})=>document.querySelector(`[data-produced-parts="${id}"]`)?.querySelectorAll('[data-weapon-part]').length===count,{id:kit.modelId,count:kit.parts.length});
    assert.equal(await catalogueParts.getByRole('link',{name:'Télécharger la vue complète',exact:true}).getAttribute('href'),kit.masterSrc);
    await catalogueParts.locator(':scope > summary').click();
    await page.waitForFunction(id=>document.querySelector(`[data-produced-parts="${id}"]`)?.querySelectorAll('[data-weapon-part]').length===0,kit.modelId);
    const inspect=page.locator('.workbench>section').first();
    const gameplay=inspect.locator('[data-weapon-gameplay="'+kit.modelId+'"]');
    assert.equal(await gameplay.count(),1,kit.id+' gameplay profile');
    await gameplay.locator('summary').click();
    assert.ok((await gameplay.locator('[data-weapon-stat="damage"]').textContent()).trim().length>0,kit.id+' damage');
    assert.equal(/NaN|undefined|Infinity/.test(await gameplay.textContent()),false,kit.id+' finite gameplay values');
    await gameplay.locator('summary').click();
    await inspect.getByRole('button',{name:'Afficher les pivots',exact:true}).click();
    assert.equal(await inspect.locator('[data-weapon-part] circle').count(),kit.parts.length,kit.id+' pivots');
    await inspect.getByLabel('Examiner une pièce').selectOption(kit.parts[0].id);
    assert.equal(await inspect.getByRole('link',{name:'Télécharger cette pièce',exact:true}).getAttribute('href'),kit.parts[0].src);
    await inspect.getByLabel('Examiner une pièce').selectOption('');
    await inspect.getByRole('button',{name:'Afficher les pivots',exact:true}).click();
    await inspect.getByRole('button',{name:'Pièces écartées',exact:true}).click();
    const deployment=inspect.getByLabel('Déploiement',{exact:true});
    assert.equal(await deployment.count(),kit.parts.some(p=>p.joint.type==='hinge'||p.joint.type==='slide')?1:0,kit.id+' applicable deployment control');
    if(await deployment.count()){
      await deployment.focus();await page.keyboard.press('Home');await page.keyboard.press('End');
    }
    await inspect.getByRole('button',{name:'Assemblage',exact:true}).click();
    await page.locator('[data-qa-facing]').click();await page.locator('[data-qa-blades]').click();
    if(kit.id==='feral-wrist-shield')await page.locator('[data-qa-aim]').click();
    assert.equal(await page.locator('[data-qa-rig] [data-modular-model="'+kit.modelId+'"]').count(),1,kit.id+' rig');
    if(kit.id==='feral-wrist-shield')await page.locator('[data-qa-aim]').click();
    await page.locator('[data-qa-facing]').click();await page.locator('[data-qa-blades]').click();
    if((screenshotSelection??['city-wrist-blades','lasershot-cyber-claw','jungle-articulated-arm','jotun-shock-gauntlet-phg','wolf-chain-whip-avpr','father-yautja-sword-phg',
      'wolf-articulated-arm','wolf-plasma-caster-avpr','city-plasma-caster','lasershot-assault-cannon-neca','witch-scout-drone-phg','dek-bow-badlands','kwei-shield-badlands',
      'viper-wrist-gauntlet-left-neca','viper-wrist-gauntlet-right-neca','ahab-wrist-blades-three-neca','falconer-drone','wolf-combistick-avpr','wolf-shuriken-avpr',
      'scar-plasma-caster-avp','celtic-wrist-blades-avp','chopper-articulated-arm-avp',
      'armored-lost-sword-neca','scout-long-range-blaster-neca','blade-fighter-wing-gun-a-neca',
      'renegade-battle-blade-neca','renegade-rifle-neca','golden-angel-smart-disc-neca']).includes(kit.id)){
      await page.locator('.workbench').screenshot({path:resolve(out,kit.id+'.png')});
    }
    results.push({id:kit.id,status:'PASS',parts:kit.parts.length,gameplayProfile:true,pivots:true,nativePartDownload:true,catalogueLazyInspector:true});
    rendererDiagnostics.push({id:kit.id,heap:await cdp.send('Runtime.getHeapUsage'),dom:await cdp.send('Memory.getDOMCounters')});
    writeFileSync(resolve(out,'renderer-diagnostics.json'),JSON.stringify(rendererDiagnostics,null,2)+'\n');
    console.log(JSON.stringify({model:kit.id,result:'PASS'}));
  }
  await page.reload();await page.locator('[data-qa-state]').waitFor({state:'attached'});
  const saved=JSON.parse(await page.locator('[data-qa-state]').textContent());assert.ok(Object.keys(saved.appearance.producedArsenalSelections).length>0);
  await page.setViewportSize({width:390,height:844});await page.locator('[data-qa-model]').selectOption('city-wrist-blades');
  await page.locator('[data-qa-equip]').click();
  assert.equal(await page.locator('[data-qa-rig] [data-modular-model="city-wrist-blades"]').count(),1);
  await page.locator('.workbench').screenshot({path:resolve(out,'mobile.png')});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile overflow');
  assert.deepEqual(errors,[]);assert.deepEqual([...missing],[]);
}catch(e){failure=String(e);console.error(failure);}
finally{
  const report={status:failure?'FAIL':'PASS',browser:browser?.version(),reactEnvironment:'production',failure,results,errors,missing:[...missing],served:served.size,
    materializedBaseAssets:[...materialized],notes:'Production components and durable reducer/serializer in an isolated unlocked fixture; not a complete campaign playthrough.'};
  writeFileSync(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(r=>server.close(r));
}
if(failure)process.exitCode=1;
