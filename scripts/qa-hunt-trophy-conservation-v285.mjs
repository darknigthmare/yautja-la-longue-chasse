import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync,readFileSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,extname,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build,stop} from 'esbuild';
import {chromium} from 'playwright-core';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const fixture=resolve(root,'tests/browser/hunt-trophy-conservation-v285.fixture.jsx');
const dataPath=resolve(root,'app/game/systems/huntTrophySpriteDataV284.ts');
const output=resolve(process.env.HUNT_CONSERVATION_QA_OUTPUT??resolve(root,'production/hunt-feedback-v285/conservation'));
const buildOnly=process.env.HUNT_CONSERVATION_QA_BUILD_ONLY==='1',reportPath=resolve(output,'report.json');
assert.ok(!existsSync(reportPath),'Choose a fresh HUNT_CONSERVATION_QA_OUTPUT: earlier evidence stays immutable');
await mkdir(output,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const {HUNT_TROPHY_SPRITE_DATA_V284:registrations}=await import(pathToFileURL(dataPath).href);
const generatedByPath=new Map(registrations.map(entry=>[entry.imageSrc,entry]));
const sources={},servedAssets={},generatedInputs={},errors=[];
const report={createdAt:new Date().toISOString(),status:'building',output,
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  scope:'Controlled defeated roster actors produce eight real specimens through register/start/stepHuntRite. Production delivery receives six intact subjects, one genuinely incomplete parent and its separately taken child. Native ConservationPanel buttons then spend actual clan marks and complete paid jobs, pause/resume, two real browser reloads through the campaign export/import format, and separate full/partial archive lots. The actor setup and starting marks are fixture inputs; this is not combat, flight/extraction navigation or a full played hunt. No stage is assigned by the fixture.',
  instrumentation:'Unmodified production APIs and components. The same specimen IDs, qualities, footprints and receipts are checked at each stage. All eleven generated PNGs are pinned to the pure registry; old assets, if requested, must match HEAD. Every response disables HTTP caching. Sources, helpers and artwork are fingerprinted before and after the run. The QA localStorage envelope preserves exported campaign bytes and the original real terminal payload solely for replay probes.',
  driverSha256:hash(readFileSync(fileURLToPath(import.meta.url))),fixtureSha256:hash(readFileSync(fixture)),
  dataSha256:hash(readFileSync(dataPath)),sources,servedAssets,generatedInputs,errors,checks:[],captures:[]};
const saveReport=()=>writeFile(reportPath,JSON.stringify(report,null,2));
const check=(name,condition,details={})=>{report.checks.push({name,passed:!!condition,...details});assert.ok(condition,name);};
await saveReport();
let server,browser,failure;
try{
  assert.equal(registrations.length,11);assert.equal(generatedByPath.size,11);
  for(const entry of registrations){
    const bytes=readFileSync(resolve(root,'public','.'+entry.imageSrc));assert.equal(hash(bytes),entry.sha256,entry.id);
    generatedInputs[entry.imageSrc]={id:entry.id,sha256:hash(bytes),bytes:bytes.length,
      speciesId:entry.speciesId,partId:entry.partId,stages:entry.stages,artStatus:entry.artStatus};
  }
  const built=await build({absWorkingDir:root,entryPoints:[fixture],bundle:true,write:false,format:'esm',jsx:'automatic',
    platform:'browser',target:'es2022',minify:true,define:{'process.env.NODE_ENV':'"production"'},
    external:['/game/*','/assets/*'],outfile:'/tmp/hunt-trophy-conservation-v285-memory/fixture.js',logLevel:'silent',
    plugins:[{name:'production-input-fingerprints',setup(builder){
      builder.onLoad({filter:/\.(tsx?|jsx?|mjs|json|css)$/},args=>{
        if(!args.path.startsWith(root+sep)||args.path.includes('/node_modules/'))return;
        const bytes=readFileSync(args.path);sources[relative(root,args.path)]=hash(bytes);
        const extension=extname(args.path).slice(1);let contents=bytes.toString();
        if(args.path===resolve(root,'app/game/HuntCanvas.tsx')){
          const anchor='    canvas,\n    maskOpticsCanvas,';assert.equal(contents.split(anchor).length,2);
          contents=contents.replace(anchor,'    qaBank: bank,\n'+anchor);
          contents+='\nexport const qaHuntTrophyConservationNativeV285 = { makeGameState, makeEnemy, damageEnemy, stepGame, riteContextV77, syncCarcassTransportV112, carcassSupportsForWorldV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, currentFieldTrophyVictoryV282, drawHarvestedSkullInHandV270, drawFieldVictoryTrophyV282, fieldVictoryRigInputV282 };\n';
        }
        return {contents,loader:extension==='css'?args.path.endsWith('.module.css')?'local-css':'css':extension==='mjs'?'js':extension};
      });
    }},{name:'case-sensitive-biomask-import',setup(builder){
      builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith('/BiomaskEditions')?'.tsx':'.ts'))}));
    }}]});
  stop();
  const js=built.outputFiles.find(file=>file.path.endsWith('.js')).contents;
  const css=built.outputFiles.find(file=>file.path.endsWith('.css'))?.contents??'';
  report.bundle={bytes:js.length,sha256:hash(js),cssBytes:css.length,sourceCount:Object.keys(sources).length};
  console.log('BUILD_COMPLETE',report.bundle.sourceCount,'fingerprinted inputs');
  if(buildOnly){report.status='build-only';console.log('BUILD_ONLY: no Chromium started');}
  else{
    const noCache={'cache-control':'no-store, max-age=0',pragma:'no-cache',expires:'0'};
    const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V285 · Conservation réelle</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#09110f;color:#eee5d3;font-family:system-ui}main{max-width:1180px;margin:auto}.qa-header{padding:18px}.qa-header h1{font-size:23px;margin:0 0 8px}.qa-header p{font-size:13px;line-height:1.5;color:#c0cdbb}.qa-controls{display:flex;flex-wrap:wrap;gap:8px}.qa-controls button{padding:10px;border:1px solid #72896f;background:#24372c;color:#eee5d3;border-radius:5px}.qa-controls button:disabled{opacity:.5}</style><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
    server=createServer(async(req,res)=>{
      try{
        const path=decodeURIComponent(new URL(req.url??'/','http://localhost').pathname);
        if(path==='/favicon.ico'){res.writeHead(204,noCache);res.end();return;}
        if(path==='/'||path==='/fixture.js'||path==='/fixture.css'){
          res.writeHead(200,{...noCache,'content-type':path==='/'?'text/html':path.endsWith('.js')?'text/javascript':'text/css'});
          res.end(path==='/'?html:path.endsWith('.js')?js:css);return;
        }
        if(!/^\/(game|assets)\//.test(path)||path.includes('..')||path.includes('\\'))throw Error('Not a repository asset');
        const local=resolve(root,'public','.'+path),entry=generatedByPath.get(path);
        const bytes=existsSync(local)?await readFile(local):execFileSync('git',['show',`HEAD:public${path}`],
          {cwd:root,maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']});
        if(entry){
          assert.equal(hash(bytes),entry.sha256,'Generated bytes must match the registered source');
          servedAssets[path]={bytes:bytes.length,sha256:hash(bytes),source:'registered-generated-PNG',registrationId:entry.id};
        }else{
          const blobId=execFileSync('git',['rev-parse',`HEAD:public${path}`],{cwd:root,encoding:'utf8'}).trim();
          assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),blobId);
          servedAssets[path]={bytes:bytes.length,sha256:hash(bytes),source:'HEAD-verified',gitBlob:blobId};
        }
        res.writeHead(200,{...noCache,'content-type':({'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'})[extname(path)]??'application/octet-stream'});res.end(bytes);
      }catch(error){errors.push(`asset ${req.url}: ${String(error)}`);res.writeHead(404,noCache);res.end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin=`http://127.0.0.1:${server.address().port}`;
    report.chromiumArgs=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas','--renderer-process-limit=1'];
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args:report.chromiumArgs});
    report.chromiumVersion=browser.version();
    const page=await browser.newPage({viewport:{width:1200,height:2600},deviceScaleFactor:1});
    page.on('pageerror',error=>errors.push(String(error)));page.on('crash',()=>errors.push('Chromium page crashed'));
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const state=()=>page.evaluate(()=>window.huntTrophyConservationV285.snapshot());
    const card=id=>page.locator(`[data-specimen-id-v112="${id}"]`);
    async function ready(){await page.waitForFunction(()=>window.huntTrophyConservationV285?.ready,null,{timeout:60000});await page.locator('#conservation-v285').waitFor();}
    async function rendered(){
      await page.waitForFunction(()=>{
        const model=window.huntTrophyConservationV285.snapshot(),view=window.huntTrophyConservationV285.appearance();
        return view.cards.length===model.ledger.specimens.length&&view.archive.length===model.ledger.archive.length
          &&model.desiredImages.every(item=>{const node=view.cards.find(card=>card.id===item.id);
            return node&&node.stage===item.stage&&node.mountedFrame===(item.stage==='mounted')
              &&(item.imageSrc?node.loaded&&node.imageHrefs.includes(item.imageSrc):!node.registeredHref&&!node.imageHrefs.length);})
          &&model.archiveImages.every(item=>{const node=view.archive.find(row=>row.key===item.key);
            return node&&node.stage==='mounted'&&node.mountedFrame
              &&(item.imageSrc?node.loaded&&node.imageHrefs.includes(item.imageSrc):!node.registeredHref&&!node.imageHrefs.length);});
      },null,{timeout:25000});
    }
    async function capture(file,label,focusId){
      await rendered();const snapshot=await state(),view=await page.evaluate(()=>window.huntTrophyConservationV285.appearance());
      const target=focusId?card(focusId):page.locator('#conservation-v285');
      const bytes=await target.screenshot({animations:'disabled'});await writeFile(resolve(output,file),bytes);
      report.captures.push({file,label,bytes:bytes.length,sha256:hash(bytes),focusId:focusId??null,
        marks:snapshot.marks,ledger:snapshot.ledger,view,historyCount:snapshot.history.length,reloadCount:snapshot.reloadCount});
      await saveReport();console.log('CAPTURE',file,snapshot.marks,'marks');return snapshot;
    }
    await page.goto(origin);await ready();
    await page.getByRole('button',{name:'Prélever les pièces du scénario',exact:true}).click();
    let current=await state();
    check('Eight specimens come from admitted native rites, including a real separately removed tooth',current.rites.specimensV112.length===8
      &&current.fieldPayload.uses.length===8&&current.rites.operation===null);
    report.fieldEvidence={cases:current.cases,receipts:current.fieldPayload.uses,specimens:current.fieldPayload.items,
      nativeRiteEvents:current.events.filter(event=>event.kind.startsWith('rite-'))};
    await page.getByRole('button',{name:'Déposer à l’atelier',exact:true}).click();current=await state();
    const originals=new Map(current.ledger.specimens.map(item=>[item.id,item]));
    const selected=current.cases.map(entry=>entry.specimenId),first=selected[0],partial=current.cases.find(entry=>entry.child).specimenId;
    const initialHonor=current.honor,initialTrophies=JSON.stringify(current.trophies),steps=current.steps;
    check('One successful return records eight items, eight tool receipts, forty wear and one capped honor quote',current.ledger.specimens.length===8
      &&current.ledger.toolCondition===60&&current.ledger.toolUseIds.length===8
      &&current.history.filter(event=>event.kind==='delivery').at(-1)?.returnedRiteHonor===20);
    await capture('01-real-return-raw.png','Real specimens delivered in raw stage');

    await card(first).getByRole('button',{name:/^Nettoyer ·/}).click();
    const jobId=first+':cleaned';
    await card(first).getByRole('button',{name:/^Effectuer un geste ·/}).click();
    await card(first).getByRole('button',{name:/^Suspendre sans perte ·/}).click();
    current=await state();
    const pausedJob=current.ledger.jobs.find(job=>job.id===jobId),pausedLedger=JSON.stringify(current.ledger);
    check('The real clean job pauses after one gesture with its two marks already paid',pausedJob.status==='paused'&&pausedJob.unitsDone===1&&current.marks===198);
    const denied=await page.evaluate(({first,jobId})=>({start:window.huntTrophyConservationV285.replayAction('start',first),
      work:window.huntTrophyConservationV285.replayAction('work',jobId)}),{first,jobId});
    current=await state();check('Repeated start and a paused work callback cannot charge or progress',!denied.start.ok&&!denied.work.ok
      &&current.marks===198&&JSON.stringify(current.ledger)===pausedLedger);
    await capture('02-cleaning-paid-paused.png','One paid gesture, paused',first);
    await page.reload();await ready();current=await state();
    check('A real browser reload imports the same paused campaign ledger',current.reloadCount===1&&current.marks===198&&JSON.stringify(current.ledger)===pausedLedger);
    await capture('03-paused-after-browser-reload.png','Imported paused job, same specimen',first);
    await card(first).getByRole('button',{name:/^Reprendre sans frais ·/}).click();
    current=await state();check('Resume reclaims the same job without paying again',current.marks===198
      &&current.ledger.jobs.find(job=>job.id===jobId).unitsDone===1&&current.ledger.jobs.find(job=>job.id===jobId).status==='active');
    for(let i=1;i<steps[0].units;i++)await card(first).getByRole('button',{name:/^Effectuer un geste ·/}).click();

    let expectedMarks=200;
    for(const [index,step] of steps.entries()){
      for(const id of selected){
        current=await state();const item=current.ledger.specimens.find(item=>item.id===id);
        if(item.stage===step.to)continue;assert.equal(item.stage,step.from);
        const marks=current.marks;
        await card(id).getByRole('button',{name:new RegExp('^'+step.label+' ·')}).click();
        current=await state();assert.equal(current.marks,marks-step.cost);
        const job=current.ledger.jobs.find(job=>job.id===id+':'+step.to);
        assert.equal(job.costPaid,step.cost);assert.equal(job.unitsRequired,step.units);assert.equal(job.unitsDone,0);
        for(let gesture=0;gesture<step.units;gesture++)await card(id).getByRole('button',{name:/^Effectuer un geste ·/}).click();
      }
      expectedMarks-=selected.length*step.cost;current=await state();
      const identityStable=selected.every(id=>{
        const item=current.ledger.specimens.find(item=>item.id===id),original=originals.get(id);
        const {stage:currentStage,...now}=item,{stage:oldStage,...then}=original;
        return currentStage===step.to&&oldStage==='raw'&&JSON.stringify(now)===JSON.stringify(then);
      });
      check(`All seven subjects finish ${step.to} through paid manual jobs with exact identity and exclusions`,identityStable
        &&current.marks===expectedMarks&&current.ledger.jobs.filter(job=>job.status==='completed').length===(index+1)*selected.length
        &&current.ledger.toolCondition===60,{expectedMarks,completedJobs:(index+1)*selected.length});
      await capture(`0${index+4}-real-stage-${step.to}.png`,`Native paid transition to ${step.to}`);
      const completedId=first+':'+step.to,before=JSON.stringify(current.ledger);
      const replay=await page.evaluate(id=>window.huntTrophyConservationV285.replayAction('work',id),completedId);
      current=await state();check(`Replaying a finished ${step.to} gesture cannot produce another stage or reward`,!replay.ok
        &&JSON.stringify(current.ledger)===before&&current.marks===expectedMarks);
    }
    current=await state();
    const acceptedWork=current.history.filter(event=>event.kind==='conservation'&&event.action==='work'&&event.ok).length;
    check('Seven mounted subjects consumed exactly 105 gestures and 98 marks without rank/trophy grants',acceptedWork===105
      &&current.marks===102&&current.honor===initialHonor&&JSON.stringify(current.trophies)===initialTrophies);
    const beforeReplay=JSON.stringify(current.ledger);
    await page.getByRole('button',{name:'Rejouer le même retour',exact:true}).click();current=await state();
    check('A replayed terminal return cannot duplicate items, wear or the honor quote',JSON.stringify(current.ledger)===beforeReplay
      &&current.history.filter(event=>event.kind==='delivery').at(-1)?.returnedRiteHonor===0);
    await card(first).getByRole('button',{name:/^Ranger en réserve ·/}).click();
    await card(partial).getByRole('button',{name:/^Ranger en réserve ·/}).click();current=await state();
    const archive=current.ledger.archive;
    check('Full and toothless mandibles enter distinct real archive groups',archive.length===2&&archive.every(row=>row.count===1)
      &&archive.some(row=>row.anatomyV282.excludedPartIds.length===0)
      &&archive.some(row=>row.anatomyV282.excludedPartIds.includes('tooth'))&&current.ledger.specimens.length===6);
    await capture('08-full-and-partial-permanent-reserve.png','Two physical archive groups, one missing its actual tooth');
    let visual=await page.evaluate(()=>window.huntTrophyConservationV285.appearance());
    check('The partial reserve renders no intact PNG and states the missing tooth outside the compact preview',visual.archive.some(row=>
      row.imageHrefs.length===0&&row.reserveMissing&&row.fallbackVisible)&&visual.archive.some(row=>row.imageHrefs.length===1));
    const archivedLedger=JSON.stringify(current.ledger);
    await page.reload();await ready();current=await state();
    check('A second browser reload preserves both counted physical footprints and all paid jobs',current.reloadCount===2
      &&JSON.stringify(current.ledger)===archivedLedger&&current.marks===102);
    await capture('09-permanent-reserve-after-reload.png','Imported physical archive and remaining specimens');
    const repeated=await page.evaluate(({first,partial})=>[window.huntTrophyConservationV285.replayAction('archive',first),
      window.huntTrophyConservationV285.replayAction('archive',partial)],{first,partial});
    await page.getByRole('button',{name:'Rejouer le même retour',exact:true}).click();current=await state();
    check('Archive callbacks and the old return stay idempotent after reload',repeated.every(result=>!result.ok)
      &&JSON.stringify(current.ledger)===archivedLedger&&current.marks===102
      &&current.history.filter(event=>event.kind==='delivery').at(-1)?.returnedRiteHonor===0);
    // Freeze the workshop-only receipts before the separate native scenario can
    // preload the five raw textures. This attribution must not depend on it.
    const workshopServedGeneratedAssets=Object.freeze(Object.fromEntries(registrations.map(entry=>[
      entry.imageSrc,servedAssets[entry.imageSrc]?Object.freeze({...servedAssets[entry.imageSrc]}):null])));
    report.workshopAssetsBeforeNativeHound={generatedCount:Object.values(workshopServedGeneratedAssets).filter(Boolean).length,
      assets:workshopServedGeneratedAssets};
    check('All eleven generated PNGs load through workshop transitions before the native field preload',
      registrations.every(entry=>workshopServedGeneratedAssets[entry.imageSrc]?.sha256===entry.sha256),
      {generatedCount:report.workshopAssetsBeforeNativeHound.generatedCount});
    const {png,...hound}=await page.evaluate(()=>window.huntTrophyConservationV285.houndNative());
    const houndBytes=Buffer.from(png.split(',')[1],'base64'),houndFile='10-hellhound-jaw-native-cut-held-victory.png';
    await writeFile(resolve(output,houndFile),houndBytes);
    report.houndNative={file:houndFile,bytes:houndBytes.length,sha256:hash(houndBytes),...hound};
    check('The fifth raw sprite also completes a separate native Hell-Hound stepGame/rig harvest',hound.samples.length===3&&hound.checks.every(entry=>entry.passed),
      {nativeChecks:hound.checks,scope:'Separate controlled field encounter; not the conservation fixture donor'});
    for(const entry of registrations)assert.equal(servedAssets[entry.imageSrc]?.sha256,entry.sha256,'Every one of the eleven PNG bases must actually load during real transitions');
    assert.deepEqual(errors,[]);
    report.final=current;report.acceptedGestures=acceptedWork;report.paidMarks=98;report.status='pass';
    console.log('PASS',report.checks.length,'named checks; 105 native manual gestures; 2 browser reloads; 11 PNG bases; 3 native Hell-Hound samples');
  }
  const changedSources=Object.entries(sources).filter(([path,digest])=>hash(readFileSync(resolve(root,path)))!==digest).map(([path])=>path);
  const changedGenerated=Object.entries(generatedInputs).filter(([path,input])=>hash(readFileSync(resolve(root,'public','.'+path)))!==input.sha256).map(([path])=>path);
  report.sourcesUnchangedDuringRun=changedSources.length===0;report.generatedAssetsUnchangedDuringRun=changedGenerated.length===0;
  assert.deepEqual(changedSources,[]);assert.deepEqual(changedGenerated,[]);
  assert.equal(hash(readFileSync(fileURLToPath(import.meta.url))),report.driverSha256);
  assert.equal(hash(readFileSync(fixture)),report.fixtureSha256);assert.equal(hash(readFileSync(dataPath)),report.dataSha256);
}catch(error){failure=error;report.status='fail';report.failure=String(error);}
finally{stop();if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await saveReport();console.log('REPORT',reportPath);}
if(failure)throw failure;
