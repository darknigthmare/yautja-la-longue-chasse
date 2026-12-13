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
const fixture=resolve(root,'tests/browser/hunt-trophy-art-v284.fixture.jsx');
const dataPath=resolve(root,'app/game/systems/huntTrophySpriteDataV284.ts');
const buildOnly=process.env.HUNT_TROPHY_ART_QA_BUILD_ONLY==='1';
const output=resolve(process.env.HUNT_TROPHY_ART_QA_OUTPUT??resolve(root,'production/hunt-feedback-v284/browser'));
const reportPath=resolve(output,'report.json');
assert.ok(!existsSync(reportPath),'Keep earlier evidence: choose a fresh HUNT_TROPHY_ART_QA_OUTPUT directory');
await mkdir(output,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
// Node 24 strips this data-only module's type import. No renderer is imported
// into the driver, and new PNGs need not pretend to exist in the base HEAD.
const {HUNT_TROPHY_SPRITE_DATA_V284:registrations}=await import(pathToFileURL(dataPath).href);
const generatedByPath=new Map(registrations.map(entry=>[entry.imageSrc,entry]));
const sources={},servedAssets={},generatedInputs={},errors=[],expectedImageFailures=[];
const report={createdAt:new Date().toISOString(),status:'building',output,
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  scope:'Controlled native scenes for four admitted new raw pieces: real stepGame progression, cut, held PNG, accepted victory and one receipt. Missing field-bank image, reduced gore and native pause are checked separately. Real ConservationSpecimenV271 previews cover eight PNG bases, every explicitly listed preparation stage, missing children, a failed HTTP image and identity replacement after that failure. Workshop stages are presentation inputs, not evidence that a player completed conservation jobs. This is not a full played hunt, audible review or artistic approval.',
  instrumentation:'QA only exposes native functions and the renderer asset bank in one in-memory bundle. No admission, clock, rig, completion or inventory algorithm is replaced. Canvas drawImage is observed to identify the real PNG and its transformed hand pivot. New generated assets are fingerprinted against the pure V284 registry; existing assets are verified against HEAD blobs. HTTP responses disable caching. Every loaded source and output capture is fingerprinted before and after the run.',
  driverSha256:hash(readFileSync(fileURLToPath(import.meta.url))),fixtureSha256:hash(readFileSync(fixture)),
  dataSha256:hash(readFileSync(dataPath)),sources,servedAssets,generatedInputs,errors,expectedImageFailures,sheets:[],workshop:[]};
const saveReport=()=>writeFile(reportPath,JSON.stringify(report,null,2));
await saveReport();
let server,browser,failure;
try{
  if(!buildOnly){assert.equal(registrations.length,8);assert.equal(generatedByPath.size,8);}
  for(const entry of registrations){
    const bytes=readFileSync(resolve(root,'public','.'+entry.imageSrc));
    assert.equal(hash(bytes),entry.sha256,`${entry.id}: generated PNG bytes must match its registry before bundling`);
    generatedInputs[entry.imageSrc]={id:entry.id,sha256:hash(bytes),bytes:bytes.length,
      speciesId:entry.speciesId,partId:entry.partId,stages:entry.stages,artStatus:entry.artStatus};
  }
  const built=await build({absWorkingDir:root,entryPoints:[fixture],bundle:true,write:false,
    format:'esm',jsx:'automatic',platform:'browser',target:'es2022',minify:true,
    define:{'process.env.NODE_ENV':'"production"'},external:['/game/*','/assets/*'],
    outfile:'/tmp/hunt-trophy-art-v284-memory/fixture.js',logLevel:'silent',
    plugins:[{name:'native-exports-and-source-fingerprints',setup(builder){
      builder.onLoad({filter:/\.(tsx?|jsx?|json|css)$/},args=>{
        if(!args.path.startsWith(root+sep)||args.path.includes('/node_modules/'))return;
        const bytes=readFileSync(args.path);sources[relative(root,args.path)]=hash(bytes);
        const extension=extname(args.path).slice(1);let contents=bytes.toString();
        if(args.path===resolve(root,'app/game/HuntCanvas.tsx')){
          const anchor='    canvas,\n    maskOpticsCanvas,';
          assert.equal(contents.split(anchor).length,2,'The renderer return anchor must be unique');
          contents=contents.replace(anchor,'    qaBank: bank,\n'+anchor);
          contents+='\nexport const qaHuntTrophyArtV284 = { makeGameState, makeEnemy, damageEnemy, stepGame, riteContextV77, syncCarcassTransportV112, carcassSupportsForWorldV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, currentFieldTrophyVictoryV282, drawHarvestedSkullInHandV270, drawFieldVictoryTrophyV282, fieldVictoryRigInputV282 };\n';
        }
        return {contents,loader:extension==='css'?args.path.endsWith('.module.css')?'local-css':'css':extension};
      });
    }},{name:'case-sensitive-biomask-import',setup(builder){
      builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,
        args.path+(args.path.endsWith('/BiomaskEditions')?'.tsx':'.ts'))}));
    }}]});
  stop();
  const js=built.outputFiles.find(file=>file.path.endsWith('.js')).contents;
  const css=built.outputFiles.find(file=>file.path.endsWith('.css'))?.contents??'';
  report.bundle={bytes:js.length,sha256:hash(js),cssBytes:css.length,sourceCount:Object.keys(sources).length};
  console.log('BUILD_COMPLETE',report.bundle.sourceCount,'fingerprinted inputs');
  if(buildOnly){report.status='build-only';console.log('BUILD_ONLY: no Chromium was started');}
  else{
    report.status='loading-native-bank';await saveReport();
    const types={'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.json':'application/json'};
    const noCache={'cache-control':'no-store, max-age=0',pragma:'no-cache',expires:'0'};
    const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V284 · Prises et conservation</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#09110f;color:#eee5d3;font-family:system-ui}canvas{display:block}.qa-workshop-heading{padding:18px 22px 4px}.qa-workshop-heading h1{font-size:22px;margin:0 0 8px}.qa-workshop-heading p{font-size:12px;color:#b9c9b8}.qa-workshop-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:12px 20px 20px}.qa-workshop-card{padding:12px;background:#15231d;border:1px solid #395344}.qa-workshop-card h2{font-size:12px;line-height:1.4;margin:0 0 5px}.qa-workshop-card>p{font-size:12px;margin:0 0 8px;color:#c4cbb8}.qa-workshop-card svg{max-height:300px}</style><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
    server=createServer(async(req,res)=>{
      try{
        const path=decodeURIComponent(new URL(req.url??'/','http://localhost').pathname);
        if(path==='/favicon.ico'){res.writeHead(204,noCache);res.end();return;}
        if(path==='/'||path==='/fixture.js'||path==='/fixture.css'){
          res.writeHead(200,{...noCache,'content-type':path==='/'?'text/html':path.endsWith('.js')?'text/javascript':'text/css'});
          res.end(path==='/'?html:path.endsWith('.js')?js:css);return;
        }
        if(!/^\/(game|assets)\//.test(path)||path.includes('..')||path.includes('\\'))throw new Error('Not a repository asset');
        const local=resolve(root,'public','.'+path),entry=generatedByPath.get(path);
        if(entry){
          const bytes=await readFile(local);assert.equal(hash(bytes),entry.sha256,'Generated bytes must remain pinned to their exact V284 entry');
          servedAssets[path]={bytes:bytes.length,sha256:hash(bytes),source:'workspace-verified-against-V284-registry',registrationId:entry.id};
          res.writeHead(200,{...noCache,'content-type':'image/png'});res.end(bytes);return;
        }
        const gitPath=`HEAD:public${path}`,localExists=existsSync(local);
        const bytes=localExists?await readFile(local):execFileSync('git',['show',gitPath],
          {cwd:root,maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']});
        const blobId=execFileSync('git',['rev-parse',gitPath],{cwd:root,encoding:'utf8'}).trim();
        assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),blobId,
          'An existing native texture must match its HEAD blob');
        servedAssets[path]={bytes:bytes.length,sha256:hash(bytes),gitBlob:blobId,
          source:localExists?'workspace-verified-against-HEAD':'HEAD-blob-memory'};
        res.writeHead(200,{...noCache,'content-type':types[extname(path)]??'application/octet-stream'});res.end(bytes);
      }catch(error){errors.push(`asset ${req.url}: ${String(error)}`);res.writeHead(404,noCache);res.end();}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin=`http://127.0.0.1:${server.address().port}`;
    report.chromiumArgs=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-accelerated-2d-canvas','--renderer-process-limit=1'];
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',headless:true,args:report.chromiumArgs});
    report.chromiumVersion=browser.version();
    const page=await browser.newPage({viewport:{width:1200,height:850},deviceScaleFactor:1});
    page.on('pageerror',error=>errors.push(String(error)));page.on('crash',()=>errors.push('Chromium page crashed'));
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.goto(origin);
    await page.waitForFunction(()=>window.huntTrophyArtV284?.ready,null,{timeout:60000});
    report.nativeBank=await page.evaluate(()=>window.huntTrophyArtV284.manifest());
    assert.deepEqual(report.nativeBank.missing,[]);assert.equal(report.nativeBank.bodyParts,15);
    assert.deepEqual(report.nativeBank.queueFailures,[]);assert.equal(report.nativeBank.reducedQueueRequests,0);
    const raw=registrations.filter(entry=>entry.stages.includes('raw'));
    assert.equal(raw.length,4);assert.deepEqual([...report.nativeBank.queueRequests].sort(),raw.map(entry=>entry.imageSrc).sort());
    for(const entry of report.nativeBank.registrations){
      if(entry.stages.includes('raw')){
        assert.equal(servedAssets[entry.imageSrc]?.sha256,entry.sha256);
        assert.deepEqual(entry.loadedSize,{width:entry.imageWidth,height:entry.imageHeight});
      }else assert.equal(entry.loadedSize,null,'No prepared PNG is loaded into the field bank');
    }
    report.status='rendering-native-scenes';await saveReport();
    const expectedSize={'bad-blood-duelist':[76,114],'xeno-drone':[82,108],'weyland-synth':[68,98]};
    for(const [index,plan] of report.nativeBank.sheets.entries()){
      const {png,...evidence}=await page.evaluate(index=>window.huntTrophyArtV284.sheet(index),index);
      const bytes=Buffer.from(png.split(',')[1],'base64');await writeFile(resolve(output,plan.file),bytes);
      report.sheets.push({file:plan.file,bytes:bytes.length,sha256:hash(bytes),...evidence});await saveReport();
      for(const sample of evidence.samples){
        assert.deepEqual([sample.enemySize.width,sample.enemySize.height],expectedSize[sample.species]);
        assert.ok(sample.nativeSteps>0,'Action progress must come through stepGame');
        assert.ok(sample.nativeBodyPaints>=14,'The native modular hunter rendered');
        assert.equal(sample.renderUnchanged,true);assert.equal(sample.worldUnchanged,true);
        if(sample.work?.contact&&sample.work.progress<sample.work.releaseProgress)
          assert.ok(sample.toolContactDistance<=report.nativeBank.toolLength-.1+1e-6,'The actual blade reaches its contact point');
        if(sample.work&&sample.work.progress>=sample.work.releaseProgress)assert.ok(sample.gripError<1e-4);
        if(sample.trophyProbe){
          const probe=sample.trophyProbe;assert.equal(probe.drawn,true);assert.ok(probe.nonTransparentPixels>0);
          assert.equal(probe.wrongGeneratedPaints,0);
          if(sample.artAvailability==='loaded'&&!sample.reducedGore){
            assert.ok(probe.generatedPaints>=1,`${sample.id}: drawImage must use the exact generated PNG`);
            // Chromium quantizes the composed Canvas matrix (observed drift
            // 0.0000305 px at world x~3878); retain a strict subpixel bound.
            assert.ok(probe.pivotErrors.every(error=>error<.001),'The measured source pivot remains in the actual solved hand');
          }else assert.equal(probe.generatedPaints,0,'Missing art and reduced gore retain the existing fallback');
        }
        if(sample.victory){
          assert.equal(sample.victory.specimenId,sample.specimen?.id);assert.equal(sample.receiptCount,1);
          assert.equal(sample.matchingSpecimens,1);assert.equal(sample.specimen.stage,'raw');
        }else if(sample.work){assert.equal(sample.receiptCount,0);assert.equal(sample.matchingSpecimens,0);}
      }
      for(const check of evidence.checks)assert.equal(check.passed,true,check.name);
      console.log('SHEET',plan.file,evidence.samples.length,'native samples');
    }
    assert.equal(report.sheets.reduce((sum,sheet)=>sum+sheet.samples.length,0),30);

    report.status='checking-workshop-previews';await saveReport();
    const failed=registrations.find(entry=>entry.speciesId==='weyland-synth'&&entry.partId==='head'&&entry.stages[0]==='cleaned');
    const recovered=raw.find(entry=>entry.partId==='eye');
    assert.ok(failed&&recovered);
    const failedURL=origin+failed.imageSrc;
    const failImage=async route=>{expectedImageFailures.push(route.request().url());await route.fulfill({status:404,headers:noCache,body:'Expected QA image failure'});};
    await page.route(failedURL,failImage);
    async function workshop(mode,file,entryId){
      const expected=await page.evaluate(({mode,entryId})=>window.huntTrophyArtV284.workshop(mode,entryId),{mode,entryId});
      const needsImage=mode==='all'||mode==='recovery';
      await page.waitForFunction(({count,needsImage})=>{
        const cards=window.huntTrophyArtV284.workshopSnapshot();
        return cards.length===count&&cards.every(card=>needsImage?card.loaded&&!card.fallbackVisible
          :!card.loaded&&card.fallbackVisible&&card.fallbackPrimitives>0&&card.imageHrefs.length===0);
      },{count:expected.cards.length,needsImage},{timeout:20000});
      const observed=await page.evaluate(()=>window.huntTrophyArtV284.workshopSnapshot());
      const bytes=await page.locator('#trophy-art-workshop-v284').screenshot({animations:'disabled'});
      await writeFile(resolve(output,file),bytes);
      report.workshop.push({mode,file,bytes:bytes.length,sha256:hash(bytes),expected:expected.cards,observed});await saveReport();
      for(const card of expected.cards){
        const actual=observed.find(entry=>entry.key===card.key);assert.ok(actual);
        assert.equal(actual.speciesId,card.speciesId);assert.equal(actual.partId,card.partId);assert.equal(actual.stage,card.stage);
        assert.equal(actual.mountedFrame,card.stage==='mounted');
        if(needsImage)assert.deepEqual(actual.imageHrefs,[card.expectedHref]);
        else assert.equal(actual.imageHrefs.length,0,'An incomplete or reduced-gore item never paints an intact PNG');
        if(mode==='missing-children')assert.ok(actual.missingLabel);
      }
      return {expected,observed};
    }
    await workshop('failure','05-workshop-missing-image.png',failed.id);
    assert.ok(expectedImageFailures.length>=1,'The prepared image genuinely failed over HTTP before any cache could load it');
    await workshop('recovery','06-workshop-identity-after-failure.png',recovered.id);
    await page.unroute(failedURL,failImage);
    const all=await workshop('all','07-workshop-eight-bases-all-stages.png');assert.equal(all.observed.length,20);
    const incomplete=await workshop('missing-children','08-workshop-missing-children.png');assert.equal(incomplete.observed.length,6);
    const reduced=await workshop('reduced-gore','09-workshop-reduced-gore.png');assert.equal(reduced.observed.length,8);
    for(const entry of registrations)assert.equal(servedAssets[entry.imageSrc]?.sha256,entry.sha256,'All eight generated bases were actually served');
    assert.deepEqual(errors,[],'No unexpected missing texture, browser error or crash');
    report.status='pass';console.log('PASS 30 native Canvas samples and 36 real workshop preview states');
  }
  const changedSources=Object.entries(sources).filter(([path,digest])=>hash(readFileSync(resolve(root,path)))!==digest).map(([path])=>path);
  const changedGenerated=Object.entries(generatedInputs).filter(([path,input])=>hash(readFileSync(resolve(root,'public','.'+path)))!==input.sha256).map(([path])=>path);
  report.sourcesUnchangedDuringRun=changedSources.length===0;report.generatedAssetsUnchangedDuringRun=changedGenerated.length===0;
  assert.deepEqual(changedSources,[],'Production inputs must stay unchanged throughout the evidence run');
  assert.deepEqual(changedGenerated,[],'Generated assets must stay unchanged throughout the evidence run');
  assert.equal(hash(readFileSync(fileURLToPath(import.meta.url))),report.driverSha256);
  assert.equal(hash(readFileSync(fixture)),report.fixtureSha256);assert.equal(hash(readFileSync(dataPath)),report.dataSha256);
}catch(error){failure=error;report.status='fail';report.failure=String(error);}
finally{
  stop();if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));
  await saveReport();console.log('REPORT',reportPath);
}
if(failure)throw failure;
