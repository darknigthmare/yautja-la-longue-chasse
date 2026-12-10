/** Native companion-claim menu. The defeated actor/player coordinates are explicit fixtures;
 * all registration, locks, analysis timing and resulting ownership use production reducers. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'outputs/qa-culture-continuation-20261205/rites');
await fs.mkdir(output,{recursive:true});
const sources=['app/game/HuntRitesMenuV77.tsx','app/game/HuntRitesMenuV77.module.css',
  'app/game/systems/ritesOfHuntV77.ts','app/game/systems/huntRitesRuntimeV77.ts',
  'public/game/ui/v112/field-harvest-symbols.svg','scripts/qa-culture-rites-20261205.mjs'];
const report={scope:'Real ritual menu, registration/runtime adapters, command reducer and timed analysis. Fixed dead-actor fixture; no full HuntCanvas battle or artistic validation.',
  startedAt:new Date().toISOString(),passed:false,checks:[],screenshots:[],errors:[],missingAssets:[],
  sourceSha256:Object.fromEntries(await Promise.all(sources.map(async file=>[file,createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex')])))};
const entry=`
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import HuntRitesMenu from './app/game/HuntRitesMenuV77';
import {createRitesOfHuntV77,registerRitePreyV77,startHuntRiteV77,stepHuntRiteV77} from './app/game/systems/ritesOfHuntV77';
import {riteRuntimeContextV77,huntRiteMenuSnapshotV77} from './app/game/systems/huntRitesRuntimeV77';
let actor={id:'body',archetype:'bad-blood-initiate',kind:'yautja',x:570,y:524,width:40,height:100,health:0,maxHealth:100,alive:false,active:true,boss:false,riteDefeatedAt:1,riteClaimantV18:'karhek'};
const player={x:550,y:512,width:64,height:112,health:100,grounded:true,climbing:false};
const options={flayingToolOwned:true,grounded:true,acceptSpecimen:()=>true};
const context=state=>riteRuntimeContextV77(state,player,[actor],()=> actor.kind==='yautja'?'Chasseur rival':'Proie du compagnon',false,options);
let initial=createRitesOfHuntV77('demo:1','demo');
const originalContext=context(initial),registration=registerRitePreyV77(initial,originalContext.prey[0],originalContext);
if(!registration.accepted)throw Error(registration.message);initial=registration.state;
function Fixture(){
  const [state,setState]=useState(initial),live=useRef(state);live.current=state;
  const [open,setOpen]=useState(true),[message,setMessage]=useState('');
  const commit=next=>{live.current=next;setState(next);};
  window.readRitesFixture=()=>({state:live.current});
  window.prepareCataloguedPrey=archetype=>{actor={...actor,archetype,kind:'beast'};let fresh=createRitesOfHuntV77('demo:1','demo');const ctx=context(fresh);const r=registerRitePreyV77(fresh,ctx.prey[0],ctx);if(!r.accepted)throw Error(r.message);commit(r.state);setOpen(true);};
  window.tryForbiddenRite=action=>{const before=live.current;const r=startHuntRiteV77(before,'body',action,context(before),{confirmDishonor:true});return {accepted:r.accepted,message:r.message,unchanged:r.state===before};};
  useEffect(()=>{const timer=setInterval(()=>{const current=live.current;if(!current.operation)return;const r=stepHuntRiteV77(current,.1,context(current));commit(r.state);setMessage(r.message);},100);return()=>clearInterval(timer);},[]);
  const ctx=context(state),menu=huntRiteMenuSnapshotV77(state,ctx.actor,open?'body':null,true,options);
  return <main><HuntRitesMenu menu={menu} onOpen={()=>setOpen(true)} onClose={()=>setOpen(false)}
    onAction={action=>{const current=live.current;const r=startHuntRiteV77(current,'body',action,context(current));commit(r.state);setMessage(r.message);if(action==='leave'&&r.accepted)setOpen(false);}}/>
    <output id="result">{message}</output></main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle=await build({external:['/game/*'],absWorkingDir:root,stdin:{contents:entry,resolveDir:root,loader:'tsx',sourcefile:'culture-rites-fixture.tsx'},
  outfile:'culture-rites.js',bundle:true,write:false,format:'esm',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"development"'},logLevel:'silent'});
const generated=new Map(bundle.outputFiles.map(file=>[path.basename(file.path),file.contents]));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-rites.css"><style>html,body,#root,main{margin:0;width:100%;height:100%;background:#08110e;color:#ecdfc3;font:14px sans-serif}main{position:relative}#result{position:absolute;bottom:15px;left:15px;max-width:calc(100% - 30px)}</style><div id="root"></div><script type="module" src="/culture-rites.js"></script></html>';
const server=http.createServer(async(req,res)=>{try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/'){res.setHeader('content-type','text/html');return res.end(html);}
  if(pathname==='/favicon.ico'){res.statusCode=204;return res.end();}
  const name=pathname.slice(1);
  if(generated.has(name)){res.setHeader('content-type',name.endsWith('.css')?'text/css':'text/javascript');return res.end(generated.get(name));}
  const file=path.resolve(root,'public','.'+pathname);
  if(!file.startsWith(path.resolve(root,'public')+path.sep)){res.statusCode=404;return res.end();}
  res.setHeader('content-type',file.endsWith('.svg')?'image/svg+xml':'application/octet-stream');return res.end(await fs.readFile(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});report.browserVersion=browser.version();
  for(const width of [1100,390]){
    const context=await browser.newContext({viewport:{width,height:1000},hasTouch:width===390,reducedMotion:'reduce'}),page=await context.newPage();
    page.on('pageerror',error=>report.errors.push({width,message:error.message}));
    page.on('response',response=>{if(response.status()>=400)report.missingAssets.push({width,status:response.status(),url:response.url()});});
    const check=label=>report.checks.push({width,label,passed:true});
    const activate=locator=>width===390?locator.tap():locator.click();
    const read=()=>page.evaluate(()=>window.readRitesFixture());
    await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('[data-hunt-rites-v77]').waitFor();
    const menu=page.locator('[data-hunt-rites-v77]');
    assert.match(await menu.locator('header').innerText(),/Chasseur rival.*prise de Ka.rhek/i);
    assert.match(await page.locator('[data-rite-claim-v18]').innerText(),/revient à un compagnon.*Aucun partage n’a été convenu/);
    assert.equal(await menu.locator('[data-rite-action-v112="analyze"]').isEnabled(),true);
    assert.equal(await menu.locator('[data-rite-action-v112="leave"]').isEnabled(),true);
    check('Claimant Ka’rhek and lack of an agreed sharing are visible; analysis and leave remain available');
    const locked=['mark','erase','flay','carry','hang'];
    for(const action of locked){
      const button=menu.locator('[data-rite-action-v112="'+action+'"]');assert.equal(await button.count(),1,action);assert.equal(await button.isDisabled(),true,action);
      const described=await button.evaluate(element=>(element.getAttribute('aria-describedby')??'').split(' ').map(id=>document.getElementById(id)?.textContent??'').join(' '));
      assert.match(described,/Cette prise revient à un compagnon/,action);
      const result=await page.evaluate(action=>window.tryForbiddenRite(action),action);assert.equal(result.accepted,false,action);assert.equal(result.unchanged,true,action);assert.match(result.message,/Aucun partage n’a été convenu/,action);
    }
    check('Five visible ownership-changing actions are disabled with a reason and rejected by the real reducer');
    for(const action of ['harvest-hide','harvest-tissue','harvest-bone']){const result=await page.evaluate(action=>window.tryForbiddenRite(action),action);assert.equal(result.accepted,false);assert.equal(result.unchanged,true);assert.match(result.message,/Aucun partage n’a été convenu/);}
    await menu.locator('[data-rite-action-v112="analyze"]').scrollIntoViewIfNeeded();
    await activate(menu.locator('[data-rite-action-v112="analyze"]'));
    await page.waitForFunction(()=>window.readRitesFixture().state.corpses[0].analyzed===true);
    const after=await read();
    assert.equal(after.state.operation,null);assert.equal(after.state.corpses[0].claimedBy,'karhek');assert.equal(after.state.corpses[0].marked,false);assert.equal(after.state.corpses[0].flayed,false);assert.equal(after.state.corpses[0].erased,false);
    assert.deepEqual(after.state.specimensV112,[]);assert.equal(after.state.carryingCorpseId,null);assert.equal(after.state.honorDelta,0);
    assert.deepEqual(after.state.completedEventIds,['analyze:body']);
    assert.equal(await menu.locator('[data-rite-action-v112="mark"]').isDisabled(),true);
    check('Timed analysis completes without transferring ownership, specimens, honor, marking or carrying');
    await activate(menu.locator('[data-rite-action-v112="leave"]'));
    assert.equal(await menu.getAttribute('data-rite-open-v112'),'false');
    const left=await read();assert.equal(left.state.corpses[0].claimedBy,'karhek');assert.deepEqual(left.state.specimensV112,[]);assert.equal(left.state.honorDelta,0);
    check('Leaving keeps the body and its owner without rewards');
    for(const [archetype,parts] of [['bonecrest-ravager',['harvest-hide','harvest-bone']],['hell-hound-stalker',['harvest-hide','harvest-tissue']]]){
      await page.evaluate(archetype=>window.prepareCataloguedPrey(archetype),archetype);
      await page.waitForFunction(()=>document.querySelector('[data-rite-action-v112="harvest-hide"]'));
      for(const action of parts){const button=menu.locator('[data-rite-action-v112="'+action+'"]');assert.equal(await button.isDisabled(),true,archetype+action);
        assert.match(await button.getAttribute('title'),/Cette prise revient à un compagnon.*Aucun partage n’a été convenu/);
        const result=await page.evaluate(action=>window.tryForbiddenRite(action),action);assert.equal(result.accepted,false);assert.equal(result.unchanged,true);}
      assert.deepEqual((await read()).state.specimensV112,[]);
      check(archetype+': native catalogued parts stay visible, locked and uncollected');
    }
    await menu.locator('[data-rite-action-v112="harvest-tissue"]').scrollIntoViewIfNeeded();
    const shot=width+'-companion-claim.png';await menu.screenshot({path:path.join(output,shot)});report.screenshots.push(shot);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);check('No horizontal overflow');
    await context.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.missingAssets,[]);report.passed=true;
}finally{
  report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots,errors:report.errors,missingAssets:report.missingAssets},null,2));
