/** Real house panel, V149/V150 visit routes, V154 actions and campaign writer.
 * Prerequisite rank/field receipts are fixtures; the village renderer is not
 * mounted. The clock advances to production-computed arrivals/departures. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'outputs/qa-culture-v20-20261206/residence/browser');
await fs.mkdir(output, { recursive: true });
const entry = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HouseScenesPanel from './app/game/HouseScenesPanelV154';
import * as R from './app/game/systems/residenceV149';
import * as L from './app/game/systems/residenceLifeV150';
import * as S from './app/game/systems/residenceScenesV154';
import { applySceneActionWithStockV158, emptyPathObjectsV158 } from './app/game/systems/pathObjectsV158';
import { defaultSave, loadSaveWithStatus, replaceSaveWithStatus, writeSaveWithStatus } from './app/game/save';
import { createResidenceCultureFixtureV20, residenceCultureContextV20 } from './tests/helpers/residence-culture-v20.mjs';

const unbound = new URLSearchParams(location.search).has('unbound');
const f = createResidenceCultureFixtureV20({R,L}, unbound ? 'HOME-CM07' : 'HOME-CM15', [unbound ? 'healer' : 'guide']);
const owner = '2026-12-06T10:20:00.000Z', key = 'qa-culture-residence-v20:' + f.house.id, clockKey = key + ':tick';
let rejectWrite = false;
const storage = {
  getItem: name => localStorage.getItem(name), removeItem: name => localStorage.removeItem(name),
  setItem: (name,value) => { if(rejectWrite && name===key) { rejectWrite=false; throw Error('QA primary write refused'); } localStorage.setItem(name,value); },
  clear: () => localStorage.clear(), key: index => localStorage.key(index), get length() { return localStorage.length; }
};
const loaded = loadSaveWithStatus(storage,key);
let initial = loaded.save;
if (!loaded.loaded) {
  const seeded = { ...defaultSave(owner), residenceV149:f.residence, residenceLifeV150:f.life, residenceScenesV154:S.emptyResidenceScenesV154() };
  const saved = replaceSaveWithStatus(seeded,storage,key);
  if (!saved.persisted) throw Error(saved.failure); initial=saved.save;
}
function Fixture() {
  const [save,setSave]=useState(initial), current=useRef(save); current.current=save;
  const [tick,setTick]=useState(Number(sessionStorage.getItem(clockKey) ?? f.ticks.arrived));
  const clock=useRef(tick); clock.current=tick;
  const persist = next => { const written=writeSaveWithStatus(next,storage,key); if(!written.persisted)return false;
    current.current=written.save; setSave(written.save); return true; };
  const context=()=>residenceCultureContextV20(S,f,clock.current,current.current.residenceLifeV150);
  const action = action => {
    const previous=current.current;
    const result=applySceneActionWithStockV158(previous.residenceScenesV154??S.emptyResidenceScenesV154(),
      previous.pathObjectsV158??emptyPathObjectsV158(),previous.residenceV149,action,context());
    if(!result.ok)return {ok:false,message:result.reason};
    const next={...previous,residenceScenesV154:result.scenes,...(result.objects!==previous.pathObjectsV158?{pathObjectsV158:result.objects}:{})};
    return persist(next)?{ok:true,message:result.message}:{ok:false,message:'Écriture refusée : les gestes précédents restent conservés.'};
  };
  const moveClock = nextTick => {clock.current=nextTick;sessionStorage.setItem(clockKey,String(nextTick));setTick(nextTick);};
  window.residenceQA={
    read:()=>({scenes:current.current.residenceScenesV154,life:current.current.residenceLifeV150,guests:context().guestsPresent,tick:clock.current}),
    rejectWrite:()=>{rejectWrite=true;}, action,
    depart:()=>{
      const lastStart=Math.max(0,...current.current.residenceLifeV150.visits.map(v=>v.startTick??0));
      moveClock(lastStart+f.ticks.departed);
    },
    returnGuide:()=>{
      const end=clock.current+f.ticks.gone+1;
      let life=L.settleResidenceLifeV150(current.current.residenceLifeV150,current.current.residenceV149,f.region(end)).state;
      const invited=L.inviteGuestV150(life,current.current.residenceV149,'guide',f.context);
      if(!invited.ok)throw Error(invited.reason);
      life=L.settleResidenceLifeV150(invited.state,current.current.residenceV149,f.region(end+1)).state;
      if(!persist({...current.current,residenceLifeV150:life}))throw Error('Visit write refused');
      moveClock(end+1+f.ticks.arrived);
    }
  };
  return <main><aside data-fixture>Vérification préparée : rang et retours préalables déclarés. Le panneau, les trajets des invités, les décisions et leur sauvegarde utilisent les règles du jeu. Le temps de visite est avancé aux étapes vérifiées.</aside>
    <HouseScenesPanel house={f.house} residence={save.residenceV149} life={save.residenceLifeV150}
      scenes={save.residenceScenesV154} region={{runId:f.context.runId,tick}} rankId="elite" disabled={false}
      regionAllowed={()=>true} onAction={action} stock={{materials:save.pathObjectsV158?.materials??{},receipts:save.pathObjectsV158?.receipts??[]}} />
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const built = await build({external:['/game/*'], absWorkingDir: root,
  stdin: { contents: entry, loader: 'tsx', resolveDir: root, sourcefile: 'culture-residence-v20-fixture.tsx' },
  outfile: 'culture-residence-v20.js', bundle: true, write: false, metafile: true, platform: 'browser', format: 'esm',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'silent' });
const sources = [...new Set([...Object.keys(built.metafile.inputs).filter(file => !file.includes('node_modules') && !file.endsWith('-fixture.tsx')),
  'scripts/qa-culture-residence-v20-20261206.mjs'])].sort();
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async file =>
  [file, createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex')])));
const report = { startedAt: new Date().toISOString(), passed: false,
  scope: 'Real HouseScenesPanelV154, V149 housing, V150 visit routes, V154 scene actions and production campaign persistence at 1100/390px. Prepared rank/field receipts; no village renderer, physical phone or whole-campaign/art validation.',
  sourceSha256: await hashes(), checks: [], errors: [], httpErrors: [], screenshots: [] };
const generated = new Map(built.outputFiles.map(file => [path.basename(file.path),file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-residence-v20.css"><style>body{margin:0;background:#0a1211;color:#e6eee8;font:16px/1.45 sans-serif}main{box-sizing:border-box;max-width:1040px;width:100%;margin:auto;padding:12px}aside{font-size:12px;color:#acc1b3;padding:8px}button{font:inherit}summary{cursor:pointer}</style><div id="root"></div><script type="module" src="/culture-residence-v20.js"></script></html>';
const server = http.createServer((req,res) => {
  const name = new URL(req.url,'http://127.0.0.1').pathname.slice(1);
  if(!name){res.setHeader('content-type','text/html');return res.end(html);}
  if(name==='favicon.ico'){res.statusCode=204;return res.end();}
  const content=generated.get(name);
  if(content){res.setHeader('content-type',name.endsWith('.css')?'text/css':'text/javascript');return res.end(content);}
  res.statusCode=404;res.end();
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browserVersion=browser.version();
  const url='http://127.0.0.1:'+server.address().port;
  for(const width of [1100,390]) {
    const context=await browser.newContext({viewport:{width,height:1100},hasTouch:width===390,reducedMotion:'reduce'});
    const page=await context.newPage();
    page.on('pageerror',error=>report.errors.push({width,message:error.message}));
    page.on('response',response=>{if(response.status()>=400)report.httpErrors.push({width,status:response.status(),url:response.url()});});
    const check=label=>report.checks.push({width,label,passed:true});
    const activate=locator=>width===390?locator.tap():locator.click();
    const read=()=>page.evaluate(()=>window.residenceQA.read());
    const scene=()=>page.locator('[data-house-scene="V5-HOME-CM15-S3"]');
    const open=async()=>{await activate(scene().locator('[data-house-scene-open]'));await scene().locator('ol').waitFor();};
    const record=state=>state.scenes.scenes['V5-HOME-CM15-S3'];
    await page.goto(url);await page.locator('[data-house-scenes-v154]').waitFor();await open();
    await page.waitForFunction(()=>document.querySelector('[data-house-scene-live-line]'));
    assert.match(await scene().locator('[data-house-scene-live-line]').innerText(),/^Ish’ta/);
    check('The real visiting guide, Ish’ta, speaks under the established identity');
    await page.evaluate(()=>window.residenceQA.rejectWrite());
    await activate(scene().locator('[data-house-scene-gesture="0"]'));
    assert.equal(record(await read()),undefined);
    assert.match(await page.locator('[role="status"]').last().innerText(),/Écriture refusée/);
    check('A refused campaign write preserves the prior gestures');
    const first=scene().locator('[data-house-scene-gesture="0"]');
    if(width===1100){await first.focus();await page.keyboard.press('Enter');}else await first.tap();
    assert.equal(record(await read()).gestures,1);
    await page.evaluate(()=>window.residenceQA.depart());
    await scene().locator('[data-house-scene-company-wait]').waitFor();
    assert.deepEqual((await read()).guests,[]);
    assert.equal(await scene().locator('[data-house-scene-gesture="1"]').isDisabled(),true);
    assert.equal(await scene().locator('[data-house-scene-live-line]').count(),0);
    const bypass=await page.evaluate(()=>window.residenceQA.action({kind:'gesture',sceneId:'V5-HOME-CM15-S3',index:1}));
    assert.equal(bypass.ok,false);assert.equal(record(await read()).gestures,1);
    check('Departure pauses the next gesture and removes the cached live reply; the reducer also refuses direct invocation');
    if(width===1100){const file='residence-1100-paused.png';await scene().screenshot({path:path.join(output,file)});report.screenshots.push({width,file});}
    await page.reload();await page.locator('[data-house-scenes-v154]').waitFor();
    assert.equal(record(await read()).gestures,1);await open();
    assert.equal(await scene().locator('[data-house-scene-gesture="1"]').isDisabled(),true);
    check('Reload retains the first gesture and the missing visitor');
    await page.evaluate(()=>window.residenceQA.returnGuide());
    await page.waitForFunction(()=>window.residenceQA.read().guests.includes('guide'));
    for(const index of [1,2,3])await activate(scene().locator('[data-house-scene-gesture="'+index+'"]'));
    assert.equal(record(await read()).gestures,4);
    await activate(scene().locator('[data-house-scene-preview="1"]'));
    assert.equal(record(await read()).choice,null);
    await page.evaluate(()=>window.residenceQA.depart());
    await scene().locator('[data-house-scene-company-wait]').waitFor();
    assert.equal(await scene().locator('[data-house-scene-confirm="1"]').isDisabled(),true);
    check('A fresh actual visit resumes the sequence; a later departure also pauses the final decision');
    await page.evaluate(()=>window.residenceQA.returnGuide());
    await activate(scene().locator('[data-house-scene-confirm="1"]'));
    assert.equal(record(await read()).choice,1);
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-house-scene-live-line]'))
      .some(line=>line.textContent.includes('Ish’ta')&&line.textContent.includes('Nous commencerons')));
    check('The present guide gives the immediate response to the accepted choice');
    assert.match(await scene().innerText(),/demande de leçon.*conservée/);
    assert.doesNotMatch(await scene().innerText(),/ouvre un exercice/);
    await page.evaluate(()=>window.residenceQA.depart());await page.reload();
    await scene().locator('[data-house-scene-review]').waitFor();
    assert.deepEqual((await read()).guests,[]);assert.equal(record(await read()).choice,1);
    await activate(scene().locator('[data-house-scene-review]'));
    await scene().getByRole('heading',{name:'Souvenir de la scène'}).waitFor();
    assert.equal(await scene().locator('[data-house-scene-live-line]').count(),0);
    check('The saved lesson choice reloads and remains readable without inventing an exercise or a present witness');
    if(width===390){const file='residence-390-memory.png';await scene().screenshot({path:path.join(output,file)});report.screenshots.push({width,file});}
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    check('No horizontal overflow in the visit and memory panel');
    await page.goto(url+'/?unbound=1');await page.locator('[data-house-scenes-v154]').waitFor();
    const unbound=page.locator('[data-house-scene="V5-HOME-CM07-S1"]');
    await activate(unbound.locator('[data-house-scene-open]'));
    await unbound.locator('[data-house-scene-story]').waitFor();
    assert.equal(await unbound.locator('[data-house-scene-live-line]').count(),0);
    assert.match(await unbound.locator('[data-house-scene-guests]').innerText(),/Tho’kar/);
    assert.equal(await unbound.locator('[data-house-scene-story]').getAttribute('open'),null);
    await activate(unbound.locator('[data-house-scene-story] summary'));
    assert.match(await unbound.locator('[data-house-scene-story]').innerText(),/Charpentière des Pilotis Calmes/);
    assert.doesNotMatch(await unbound.innerText(),/Répliques du corpus|D6-H-/);
    check('An unrelated visitor remains herself; unbound authored voices are only in a separate optional story');
    await context.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.httpErrors,[]);
  report.finalSourceSha256=await hashes();assert.deepEqual(report.finalSourceSha256,report.sourceSha256);
  report.passed=true;
} catch(error) {report.failure=error.stack??String(error);process.exitCode=1;}
finally {
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
  report.finishedAt=new Date().toISOString();
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots.length,
    errors:report.errors,httpErrors:report.httpErrors,failure:report.failure,report:path.join(output,'report.json')}));
}
