/** Component QA with declared actor/obstacle fixtures. Production menu, geometry,
 * reducers and ledger reader; this does not mount the full Canvas/campaign shell. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'outputs/qa-culture-v20-20261206/rites/browser');
await fs.mkdir(output,{recursive:true});
const sources=['app/game/HuntRitesMenuV77.tsx','app/game/HuntRitesMenuV77.module.css',
  'app/game/systems/ritesOfHuntV77.ts','app/game/systems/huntRitesRuntimeV77.ts',
  'app/game/systems/huntStructuralBarrierV94.ts','public/game/ui/v112/field-harvest-symbols.svg',
  'scripts/qa-culture-rites-v20-20261206.mjs'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const hashes=()=>Promise.all(sources.map(async file=>[file,hash(await fs.readFile(path.join(root,file)))])).then(Object.fromEntries);
const report={scope:'Real ritual menu, structural barrier, runtime adapters, reducer and ledger normalization. Fixed defeated-actor fixture and localStorage ledger; no full Canvas battle, campaign writer or artistic certification.',
  startedAt:new Date().toISOString(),passed:false,checks:[],screenshots:[],errors:[],missingAssets:[],sourceSha256:await hashes()};
const entry=`
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Menu from './app/game/HuntRitesMenuV77';
import {createRitesOfHuntV77,registerRitePreyV77,startHuntRiteV77,stepHuntRiteV77,normalizeRitesOfHuntV77} from './app/game/systems/ritesOfHuntV77';
import {riteRuntimeContextV77,huntRiteMenuSnapshotV77} from './app/game/systems/huntRitesRuntimeV77';
import {huntStructuralBarrierV94} from './app/game/systems/huntStructuralBarrierV94';
const key='culture-v20-rites-fixture',run='culture-v20:1',mission='jungle-vey';
const body={id:'body',archetype:'hell-hound-stalker',kind:'beast',x:1170,y:564,width:40,height:60,health:0,maxHealth:80,alive:false,active:true,boss:false,riteDefeatedAt:1};
const saved=JSON.parse(localStorage.getItem(key)||'null');
let environment=saved?.environment??{blocked:true,grounded:true};
const player=()=>({x:1100,y:512,width:64,height:112,health:100,grounded:environment.grounded,climbing:false});
const options=()=>({flayingToolOwned:true,grounded:environment.grounded,acceptSpecimen:()=>true,
  worksiteBlocked:corpse=>!!huntStructuralBarrierV94({x:1132,y:579.2},{x:corpse.x,y:corpse.y-12},
    environment.blocked?[{id:'wall',x:1158,y:0,width:8,height:624,collision:'solid'}]:[])});
const context=state=>riteRuntimeContextV77(state,player(),[body],()=>'Chien de chasse vaincu',false,options());
let initial=saved?normalizeRitesOfHuntV77(saved.state,run,mission):null;
if(saved&&!initial)throw Error('Fixture ledger rejected on reload');
if(!initial){initial=createRitesOfHuntV77(run,mission);const c=context(initial);initial=registerRitePreyV77(initial,c.prey[0],c).state;}
function Fixture(){
  const [state,setState]=useState(initial),live=useRef(state);live.current=state;
  const [open,setOpen]=useState(true),[message,setMessage]=useState('');
  const commit=next=>{localStorage.setItem(key,JSON.stringify({state:next,environment}));live.current=next;setState(next);};
  window.readRiteContact=()=>({state:live.current,environment});
  window.setRiteEnvironment=change=>{environment={...environment,...change};commit({...live.current});};
  window.tryRiteCommand=action=>{const before=live.current,r=startHuntRiteV77(before,'body',action,context(before));return {accepted:r.accepted,message:r.message,unchanged:r.state===before};};
  useEffect(()=>{const timer=setInterval(()=>{if(!live.current.operation)return;const r=stepHuntRiteV77(live.current,.1,context(live.current));commit(r.state);setMessage(r.message);},100);return()=>clearInterval(timer);},[]);
  const c=context(state),menu=huntRiteMenuSnapshotV77(state,c.actor,open?'body':null,true,options());
  return <main><Menu menu={menu} onOpen={()=>setOpen(true)} onClose={()=>{commit({...live.current,operation:null});setOpen(false);}}
    onAction={action=>{const r=startHuntRiteV77(live.current,'body',action,context(live.current));commit(r.state);setMessage(r.message);if(r.accepted&&action==='leave')setOpen(false);}}/>
    <output id="result">{message}</output></main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle=await build({external:['/game/*'],absWorkingDir:root,stdin:{contents:entry,resolveDir:root,loader:'tsx',sourcefile:'culture-v20-rites-fixture.tsx'},
  outfile:'rites.js',bundle:true,write:false,format:'esm',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"development"'},logLevel:'silent'});
const generated=new Map(bundle.outputFiles.map(file=>[path.basename(file.path),file.contents]));
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/rites.css"><style>html,body,#root,main{margin:0;width:100%;height:100%;background:#08110e;color:#ecdfc3;font:14px sans-serif}main{position:relative}#result{position:absolute;bottom:8px;left:12px;max-width:calc(100% - 24px)}</style><div id="root"></div><script type="module" src="/rites.js"></script></html>';
const server=http.createServer(async(req,res)=>{try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/'){res.setHeader('content-type','text/html');return res.end(html);}
  if(pathname==='/favicon.ico'){res.statusCode=204;return res.end();}
  const name=pathname.slice(1);
  if(generated.has(name)){res.setHeader('content-type',name.endsWith('.css')?'text/css':'text/javascript');return res.end(generated.get(name));}
  if(pathname==='/game/ui/v112/field-harvest-symbols.svg'){res.setHeader('content-type','image/svg+xml');return res.end(await fs.readFile(path.join(root,'public',pathname)));}
  res.statusCode=404;res.end();
}catch{res.statusCode=404;res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browserVersion=browser.version();
  for(const width of [1100,390]){
    const browserContext=await browser.newContext({viewport:{width,height:1000},hasTouch:width===390,reducedMotion:'reduce'}),page=await browserContext.newPage();
    page.on('pageerror',error=>report.errors.push({width,message:error.message}));
    page.on('console',message=>{if(message.type()==='error')report.errors.push({width,message:message.text()});});
    page.on('response',response=>{if(response.status()>=400)report.missingAssets.push({width,status:response.status(),url:response.url()});});
    const check=label=>report.checks.push({width,label,passed:true});
    const activate=async locator=>{await locator.scrollIntoViewIfNeeded();if(width===390)await locator.tap();else{await locator.focus();await page.keyboard.press('Enter');}};
    const button=action=>page.locator('[data-rite-action-v112="'+action+'"]');
    const read=()=>page.evaluate(()=>window.readRiteContact());
    const environment=change=>page.evaluate(change=>window.setRiteEnvironment(change),change);
    await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('[data-hunt-rites-v77]').waitFor();
    for(const action of ['analyze','mark','erase']){
      assert.equal(await button(action).isDisabled(),true,action);
      const attempt=await page.evaluate(action=>window.tryRiteCommand(action),action);
      assert.equal(attempt.accepted,false);assert.equal(attempt.unchanged,true);assert.match(attempt.message,/obstacle/i);
    }
    check('A real solid barrier disables analysis, marking and erasure; the reducer also rejects direct commands');
    if(width===1100){const file='1100-blocked-rites.png';await page.locator('[data-hunt-rites-v77]').screenshot({path:path.join(output,file)});report.screenshots.push({file,width,sha256:hash(await fs.readFile(path.join(output,file)))});}
    await activate(button('leave'));
    assert.equal(await page.locator('[data-hunt-rites-v77]').getAttribute('data-rite-open-v112'),'false');
    assert.deepEqual((await read()).state.completedEventIds,[]);
    check('Leaving remains possible behind the obstacle without recording a gesture');
    await environment({blocked:false,grounded:false});await activate(page.getByRole('button',{name:'Examiner la proie vaincue'}));
    assert.equal(await button('analyze').isEnabled(),true);assert.equal(await button('mark').isDisabled(),true);assert.equal(await button('erase').isDisabled(),true);
    check('Unobstructed observation stays available while physical gestures wait for an appui');
    await environment({grounded:true});await activate(button('analyze'));
    await page.waitForFunction(()=>window.readRiteContact().state.operation?.elapsed>0);
    await environment({blocked:true});await page.waitForFunction(()=>window.readRiteContact().state.operation===null);
    assert.equal((await read()).state.corpses[0].analyzed,false);assert.deepEqual((await read()).state.completedEventIds,[]);
    check('A newly closed passage interrupts the timed analysis before any completion');
    await environment({blocked:false});await activate(button('analyze'));
    await page.waitForFunction(()=>window.readRiteContact().state.corpses[0].analyzed===true);
    assert.deepEqual((await read()).state.completedEventIds,['analyze:body']);assert.equal((await read()).state.honorDelta,0);
    check('Restored sight allows a real timed analysis with no invented honor or specimen');
    await activate(button('mark'));await page.waitForFunction(()=>window.readRiteContact().state.operation?.elapsed>0);
    await environment({blocked:true});await page.reload();await page.locator('[data-hunt-rites-v77]').waitFor();
    await page.waitForFunction(()=>window.readRiteContact().state.operation===null);
    assert.equal((await read()).state.corpses[0].marked,false);assert.deepEqual((await read()).state.completedEventIds,['analyze:body']);
    check('Reload preserves completed analysis and refuses to finish a blocked partial mark');
    await environment({blocked:false});await activate(button('mark'));
    await page.waitForFunction(()=>window.readRiteContact().state.corpses[0].marked===true);
    await environment({blocked:true});await page.reload();await page.locator('[data-hunt-rites-v77]').waitFor();
    assert.equal((await read()).state.corpses[0].marked,true);assert.equal(await button('erase').isDisabled(),true);
    assert.deepEqual((await read()).state.completedEventIds,['analyze:body','mark:body']);
    check('A completed mark survives a later obstruction and reload; remote erasure remains unavailable');
    if(width===390){const file='390-mark-preserved.png';await page.locator('[data-hunt-rites-v77]').screenshot({path:path.join(output,file)});report.screenshots.push({file,width,sha256:hash(await fs.readFile(path.join(output,file)))});}
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);check('No horizontal overflow in the native ritual menu');
    await environment({blocked:false});await activate(button('erase'));
    await page.waitForFunction(()=>window.readRiteContact().state.corpses[0].erased===true);
    assert.equal(await page.locator('[data-hunt-rites-v77]').count(),0);
    const final=await read();assert.deepEqual(final.state.completedEventIds,['analyze:body','mark:body','erase:body']);
    assert.equal(final.state.honorDelta,0);assert.deepEqual(final.state.specimensV112,[]);
    check('Reaching the same side permits timed erasure once, without loot or a replacement body');
    await browserContext.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.missingAssets,[]);
  report.endingSourceSha256=await hashes();assert.deepEqual(report.endingSourceSha256,report.sourceSha256);
  report.passed=true;
}finally{
  report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots,errors:report.errors,missingAssets:report.missingAssets},null,2));
