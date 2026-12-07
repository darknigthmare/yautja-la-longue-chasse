/** Real panel/reducer. Eligibility, reachable NPC positions and completed field
 * events are declared fixtures. This is not a regional campaign playthrough. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {homeworldInteriorPointFixture} from '../tests/helpers/homeworld-interior-point-fixture.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'outputs/qa-culture-continuation-20261205/voices');
await fs.mkdir(output,{recursive:true});
const qa=homeworldSceneSsrV78(root),c=qa.load('app/game/systems/homeworldContractsV68.ts'),
  i=qa.load('app/game/systems/homeworldInteriorsV64.ts'),r=qa.load('app/game/systems/homeworldRegionsV68.ts');
const contexts=Object.fromEntries(c.HOMEWORLD_CHAIN_CONTRACTS_V69.map(d=>[d.id,{eligible:true,interiorId:d.buildingId,
  pointId:d.pointId,npcId:d.giverNpcId,actor:homeworldInteriorPointFixture(i,i.homeworldInteriorForBuildingV64(d.buildingId),d.pointId)}]));
let completed;
for(const d of c.HOMEWORLD_CHAIN_CONTRACTS_V69){
  completed=c.applyHomeworldContractV68(completed,{kind:'accept',contractId:d.id},contexts[d.id]).state;
  for(const [index,o] of d.objectives.entries()){
    const regionId=o.regionId,runId=d.id+'-fixture-'+index;
    completed=c.bindContractsVillageRunV68(completed,regionId,runId).state;
    for(const [action,tick] of [[o.action,1500],['report',1800]]){
      const event={version:1,regionId,action,runId,tick,walked:2300,trailCount:3,evaded:2,armed:false,observedTicks:90,touches:3,interventions:2,
        actor:action==='survey'?r.HOMEWORLD_REGION_TRACES_V68[2]:action==='recover'?{x:7720,y:2220}:action==='report'
          ?{x:r.HOMEWORLD_REGIONS_V68[regionId].residents[0].x,y:r.HOMEWORLD_REGIONS_V68[regionId].residents[0].y+45}:{x:7450,y:2050},
        siteId:regionId+'-'+(action==='survey'?'trail-3':action==='recover'?'cache':action==='report'?'guide':action),
        targetId:regionId+'-'+(action==='survey'?'trail':action==='report'?'guide':['track','challenge'].includes(action)?'fauna':'relay')};
      completed=c.recordContractsFieldEventV68(completed,event,{regionId,runId}).state;
    }
  }
  completed=c.applyHomeworldContractV68(completed,{kind:'deliver',contractId:d.id},contexts[d.id]).state;
}
assert.equal(c.contractMarksV68(completed),474);
const report={scope:'Real contract panel/reducers and registry reload; declared field-event/position fixtures, no physical region traversal.',
  passed:false,checks:[],errors:[],missingAssets:[],screenshots:[],sourceSha256:{}};
for(const file of ['app/game/HomeworldContractsV68.tsx','app/game/systems/homeworldContractNarrativeV70.ts','scripts/qa-culture-voices-20261205.mjs'])
  report.sourceSha256[file]=createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex');
const entry=`import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
import Panel from './app/game/HomeworldContractsV68';
import {applyHomeworldContractV68,isHomeworldContractsV68} from './app/game/systems/homeworldContractsV68';
const contexts=${JSON.stringify(contexts)},completed=${JSON.stringify(completed)},key='qa-culture-voices';
function Fixture(){const raw=JSON.parse(localStorage.getItem(key)||'null');
const [value,setValue]=useState(isHomeworldContractsV68(raw)?raw:undefined),[npc,setNpc]=useState('market-artisan');
window.showCultureSpeaker=id=>{setNpc(id);setValue(completed);};
return <main><Panel value={value} npcId={npc} eligible disabled={false} reducedMotion onAction={action=>{
const out=applyHomeworldContractV68(value,action,contexts[action.contractId]);
if(out.changed){localStorage.setItem(key,JSON.stringify(out.state));setValue(out.state);}}}/></main>;}
createRoot(document.getElementById('root')).render(<Fixture/>);`;
const bundle=await build({external:['/game/*'],absWorkingDir:root,stdin:{contents:entry,resolveDir:root,loader:'tsx'},outfile:'voices.js',
  bundle:true,write:false,format:'esm',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"development"'},logLevel:'silent'});
const files=new Map(bundle.outputFiles.map(f=>[path.basename(f.path),f.contents]));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/voices.css"><style>body{margin:0;background:#050b0e;color:#e8dcc5;font:16px sans-serif}main{max-width:1000px;margin:auto}button{font:inherit}</style><div id="root"></div><script type="module" src="/voices.js"></script></html>';
const server=http.createServer(async(req,res)=>{try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/'){res.setHeader('content-type','text/html');return res.end(html);}
  if(pathname==='/favicon.ico'){res.statusCode=204;return res.end();}
  const name=pathname.slice(1);
  if(files.has(name)){res.setHeader('content-type',name.endsWith('.css')?'text/css':'text/javascript');return res.end(files.get(name));}
  const file=path.resolve(root,'public','.'+pathname);
  if(!file.startsWith(path.resolve(root,'public')+path.sep)){res.statusCode=404;return res.end();}
  const bytes=await fs.readFile(file);res.setHeader('content-type','image/png');return res.end(bytes);
}catch{res.statusCode=404;res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browserVersion=browser.version();
  for(const width of [1100,390]){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',hasTouch:width===390}),page=await context.newPage();
    page.on('pageerror',error=>report.errors.push(error.message));page.on('response',response=>{if(response.status()>=400)report.missingAssets.push(response.url());});
    const activate=locator=>width===390?locator.tap():locator.click();
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.getByLabel('Type de demande').selectOption('chain');
    const card=page.locator('[data-contract-id="v69-return-1"]');
    await card.locator('[data-contract-narrative-v70="briefing"]').waitFor();await activate(card.locator('summary').first());
    assert.match(await card.innerText(),/les signes encore lisibles dans la cendre et la vapeur/);
    await card.evaluate(el=>{el.parentElement.scrollTop=0;});
    const first=width+'-artisane.png';await page.locator('[data-contracts-v68]').screenshot({path:path.join(output,first)});report.screenshots.push(first);
    await activate(card.getByRole('button',{name:'Suivre cette demande',exact:true}));await card.locator('[data-contract-narrative-v70="departure"]').waitFor();
    await page.reload();await card.locator('[data-contract-narrative-v70="departure"]').waitFor();
    await activate(card.getByRole('button',{name:'Mettre de côté',exact:true}));await card.locator('[data-contract-narrative-v70="paused"]').waitFor();
    report.checks.push({width,label:'Accept, registry reload and pause keep the actual narrative phase.'});
    for(const npc of ['market-artisan','clan-healer','dock-officer','forge-artisan','memory-keeper']){
      await page.evaluate(id=>window.showCultureSpeaker(id),npc);await page.locator('[data-contract-narrative-v70="thanks"]').first().waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      report.checks.push({width,label:npc+': completed voice displayed without horizontal overflow.'});
      if(npc==='clan-healer'){
        await page.locator('[data-contract-id="v69-return-2"]').evaluate(el=>{el.parentElement.scrollTop=0;});
        const shot=width+'-soigneuse.png';await page.locator('[data-contracts-v68]').screenshot({path:path.join(output,shot)});report.screenshots.push(shot);
      }
    }
    await context.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.missingAssets,[]);report.passed=true;
}finally{
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots,errors:report.errors,missingAssets:report.missingAssets},null,2));
