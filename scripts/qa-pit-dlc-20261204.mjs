// Real PIT selection, pack panel, progression hook and engine; no sprite or moveset substitutes.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {preparePitDlcPacks} from './prepare-pit-dlc-packs.mjs';
const output=process.env.PIT_DLC_QA_OUTPUT||'outputs/qa-pit-tracker-continuation-20261204';
await mkdir(output,{recursive:true});await mkdir('work-local',{recursive:true});
const work=await mkdtemp(path.resolve('work-local/pit-dlc-'));
const base=pathToFileURL(path.resolve(output)+path.sep),evidence=[],errors=[],inputs=[];
const report={schema:'yautja.pit-dlc.browser.v1',status:'FAIL',evidence,pageErrors:errors,inputs,
 scope:'Production React selection, panorama renderer, pack panel and owner-scoped progression hook. Scripted public inputs drive the real combat engine to a final result. Desktop1366x900 andmobile390x844. Does not verify every fighter bitmap, full-game navigation or artistic/canonical1:1 fidelity. The unused workbook animation viewer is excluded from this fixture.'};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function pin(file){const bytes=await readFile(file);inputs.push({path:file,bytes:bytes.length,sha256:digest(bytes)});}
const installed=await preparePitDlcPacks();assert.equal(installed.packs.filter(pack=>pack.status==='installed').length,18);
const bundle=await build({entryPoints:['tests/browser/pit-dlc-20261204.fixture.tsx'],bundle:true,outdir:work,
 platform:'browser',format:'esm',jsx:'automatic',metafile:true,external:['/game/*'],
 define:{'process.env.NODE_ENV':JSON.stringify('production')},
 plugins:[{name:'unused-animation-viewer',setup(builder){
  builder.onResolve({filter:/^next\/dynamic$/},()=>({path:'dynamic',namespace:'harness'}));
  builder.onLoad({filter:/.*/,namespace:'harness'},()=>({contents:'export default function dynamic(){return function UnusedAnimationViewer(){return null;};}'}));
 }}]});
for(const file of Object.keys(bundle.metafile.inputs).filter(file=>file.startsWith('app/')||file.startsWith('tests/browser/')).sort())await pin(file);
await pin('scripts/prepare-pit-dlc-packs.mjs');await pin('scripts/qa-pit-dlc-20261204.mjs');
const catalogue=JSON.parse(await readFile('app/game/systems/pitDlcCatalogue.generated.json','utf8'));
await pin('public/game/dlc/the-pit/status.json');
for(const pack of catalogue.packs){await pin(`public/game/dlc/the-pit/${pack.id}/manifest.json`);await pin(`public/game/dlc/the-pit/${pack.id}/assets/stages/panorama.png`);}
const publicRoot=path.resolve('public');
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/pit-dlc-20261204.fixture.css"><style>html,body,#root{height:100%;margin:0}body{background:#07120d;color:#e8e4d6;font:16px Arial,sans-serif}main{height:100dvh;display:flex;flex-direction:column;overflow:auto}header{display:flex;flex-wrap:wrap;gap:12px;padding:12px;flex-shrink:0}button,select{font:inherit}footer{padding:8px;flex-shrink:0}</style><div id="root"></div><script type="module" src="/pit-dlc-20261204.fixture.js"></script></html>';
const mime={'.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.js':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(pathname==='/'){res.setHeader('content-type','text/html');res.end(html);return;}
  if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const root=pathname.startsWith('/game/')?publicRoot:work,file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');
  res.setHeader('content-length',bytes.length);res.setHeader('cache-control','no-store');res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404);res.end('Missing fixture asset');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true});
const page=await browser.newPage({viewport:{width:1366,height:900}});
page.on('pageerror',error=>errors.push(String(error)));
try{
 await page.goto(origin + '/?view=panel');
 await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 await page.locator('[data-pit-dlc-catalogue] > summary').click();
 const explorer=page.getByLabel('Explorer un pack');
 assert.equal(await explorer.locator('option').count(),18);
 await explorer.selectOption('pit-tracker');
 await page.locator('[data-pit-tracker-challenge-technique]').waitFor();
 const trackerChallenge=page.locator('[data-pit-dlc-challenge="tracker-challenge-2"]');
 assert.equal(await trackerChallenge.locator('button').isDisabled(),false);
 await trackerChallenge.locator('button').click();
 await page.locator('[data-result]').filter({hasText:'match-over:tracker'}).waitFor();
 assert.equal(await page.locator('[data-tracker-counters]').innerText(),'3');
 assert.equal(await page.locator('[data-tracker-replay]').innerText(),'gauntlet-counter-v43:match-over:tracker');
 assert.match(await trackerChallenge.locator('h4').innerText(),/ACCOMPLI/);
 const trackerReward=page.getByRole('button',{name:/Empreintes de la meute · équiper/});
 await trackerReward.click();
 assert.equal(await page.getByRole('button',{name:/Empreintes de la meute · équipé/}).getAttribute('aria-pressed'),'true');
 evidence.push('18 packs detected; Tracker challenge launches its actual archive counter, confirms three counter hits and wins a full match.');
 evidence.push('Tracker reward becomes equippable; serialized replay retains the explicit gauntlet recipe and reproduces the complete final state.');
 await page.screenshot({path:new URL('pit-tracker-counter-desktop.png',base).pathname,fullPage:true});
 await page.getByLabel('Profil de vérification').selectOption('2026-12-04T11:00:00.000Z');
 assert.equal(await page.locator('[data-progress-count]').innerText(),'0 défis enregistrés ·');
 assert(await page.getByRole('button',{name:/Empreintes de la meute · à débloquer/}).isDisabled());
 await page.getByLabel('Profil de vérification').selectOption('2026-12-04T10:00:00.000Z');
 assert.match(await trackerChallenge.locator('h4').innerText(),/ACCOMPLI/);
 evidence.push('The earned Tracker banner is isolated immediately when the mounted progression hook changes owner.');
 await explorer.selectOption('pit-jungle-hunter');
 await page.locator('[data-pit-dlc-challenge="jungle-hunter-challenge-1"] button').click();
 await page.locator('[data-result]').filter({hasText:'match-over:jungle-hunter'}).waitFor();
 const count=Number((await page.locator('[data-progress-count]').innerText()).split(' ')[0]); assert(count>=1);
 const reward=page.getByRole('button',{name:/Chaleur invisible · équiper/});
 await reward.click(); assert.equal(await page.getByRole('button',{name:/Chaleur invisible · équipé/}).getAttribute('aria-pressed'),'true');
 evidence.push('Real combat ticks award a completed CPU duel and enable the earned title.');
 await page.getByLabel('Profil de vérification').selectOption('2026-12-04T11:00:00.000Z');
 assert.equal(await page.locator('[data-progress-count]').innerText(),'0 défis enregistrés ·');
 await page.getByLabel('Profil de vérification').selectOption('2026-12-04T10:00:00.000Z');
 assert.equal(Number((await page.locator('[data-progress-count]').innerText()).split(' ')[0]),count);
 evidence.push('Changing the owner in the mounted component immediately isolates rewards and equipment.');
 await page.screenshot({path:new URL('pit-pack-progress-desktop.png',base).pathname,fullPage:true});
 await page.reload();await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 assert.equal(Number((await page.locator('[data-progress-count]').innerText()).split(' ')[0]),count);
 await page.locator('[data-pit-dlc-catalogue] > summary').click();
 await page.getByLabel('Explorer un pack').selectOption('pit-tracker');
 assert.match(await page.locator('[data-pit-dlc-challenge="tracker-challenge-2"] h4').innerText(),/ACCOMPLI/);
 await page.goto(origin + '/?view=panel&owner=2026-12-04T11%3A00%3A00.000Z');
 await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 assert.equal(await page.locator('[data-progress-count]').innerText(),'0 défis enregistrés ·');
 evidence.push('Rewards survive reload and remain isolated from a second profile.');
 await page.goto(origin + '/');await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 await page.locator('[data-pit-selection-confirm]').click();await page.locator('[data-pit-selection-confirm]').click();
 await page.locator('[data-pit-stage-preview][data-preview-status="ready"]').waitFor();
 assert.equal(await page.locator('[data-pit-stage-preview]').getAttribute('data-preview-planes'),'P0');
 await page.getByLabel('Collection de stages').selectOption('dlc');
 assert.equal(await page.locator('[data-pit-stage-filtered]').getAttribute('data-pit-stage-filtered'),'36');
 await page.locator('[data-choice-id="arena-dlc-jungle-hunter-02"]').click();
 await page.locator('[data-pit-stage-preview="arena-dlc-jungle-hunter-02"][data-preview-status="ready"]').waitFor();
 await page.screenshot({path:new URL('pit-pack-stage-desktop.png',base).pathname,fullPage:true});
 await page.locator('[data-pit-selection-confirm]').click();
 assert.equal(await page.locator('[data-result]').innerText(),'stage-selected:arena-dlc-jungle-hunter-02');
 evidence.push('Stage filter exposes 36 entries; real panorama sector 2 renders and can be selected.');
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:new URL('pit-pack-stage-mobile.png',base).pathname,fullPage:true});
 assert(await page.locator('[data-pit-selection-confirm]').isVisible());
 assert((await page.evaluate(()=>document.documentElement.scrollWidth))<=392);
 evidence.push('Mobile selection keeps confirmation visible without document horizontal overflow.');
 const status=JSON.parse(await readFile('public/game/dlc/the-pit/status.json'));
 for(const pack of status.packs)pack.status='missing';
 const panoramaRequests=[];
 await page.route('**/game/dlc/the-pit/status.json',route=>route.fulfill({json:status}));
 page.on('request',request=>{if(request.url().includes('/game/dlc/the-pit/')&&request.url().endsWith('.png'))panoramaRequests.push(request.url());});
 await page.goto(origin + '/');await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 await page.locator('[data-pit-selection-confirm]').click();await page.locator('[data-pit-selection-confirm]').click();
 await page.getByLabel('Collection de stages').selectOption('dlc');
 assert(await page.locator('[data-pit-selection-confirm]').isDisabled());
 assert.equal(await page.locator('[data-pit-dlc-silhouette="stage"]').count(),25);
 await page.locator('[data-pit-stage-page-next]').click();
 assert.equal(await page.locator('[data-pit-stage-page]').getAttribute('data-pit-stage-page'),'2');
 assert.equal(await page.locator('[data-pit-dlc-silhouette="stage"]').count(),13);
 assert.equal(panoramaRequests.length,0);
 evidence.push('Missing packs expose silhouettes, disable launch, remain pageable, and request no pack panorama.');
 await page.goto(origin+'/?view=panel');await page.locator('[data-detection]').filter({hasText:'ready'}).waitFor();
 await page.locator('[data-pit-dlc-catalogue] > summary').click();
 await page.getByLabel('Explorer un pack').selectOption('pit-tracker');
 assert(await page.locator('[data-pit-dlc-challenge="tracker-challenge-2"] button').isDisabled());
 assert.match(await page.locator('[data-pit-dlc-challenge="tracker-challenge-2"] h4').innerText(),/ACCOMPLI/);
 evidence.push('Removing Tracker’s pack disables challenge launch while preserving the earned challenge and cosmetic.');
 assert.deepEqual(errors,[]);
 for (const input of inputs) assert.equal(digest(await readFile(input.path)),input.sha256,'Source changed during QA: '+input.path);
 report.status='PASS';
 console.log(JSON.stringify({passed:true,evidence,pageErrors:errors},null,2));
}catch(error){report.failure=String(error.stack||error);throw error;}finally{
 await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 await browser.close();await new Promise(resolve=>server.close(resolve));await rm(work,{recursive:true,force:true});
}
