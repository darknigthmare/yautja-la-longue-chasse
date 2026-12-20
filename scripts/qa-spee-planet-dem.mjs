/** Offline browser check of actual HGT file selection, PNG decoding and fallback. */
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const {outputFiles}=await build({
  stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client';
    import {PlanetDemPanel} from './app/game/spee/PlanetDemPanel';
    import {closePlanetDEM,demDetail,planetDemStatus,updatePlanetDEM} from './app/game/spee/planetDEM';
    import {surfacePoint} from './app/game/spee/planetSurface';
    import css from './app/game/spee/SpeeMode.module.css';
    const root=createRoot(document.getElementById('qa'));
    let id=0;
    window.panel=(locked=false)=>root.render(<main className={css.root}><div className={css.overlay}>
      <section className={css.dialog}><PlanetDemPanel key={++id} locked={locked} position={p}/></section>
    </div></main>);
    const p={lat:24.3,lon:9.5,agl:12,onFoot:false,landing:false};
    window.tick=()=>{
      const changed=updatePlanetDEM(p);
      const detail=demDetail(p.lat,p.lon);
      const height=surfacePoint(p.lat,p.lon).height;
      return {changed,detail,height,status:planetDemStatus()};
    };
    window.closeDEM=closePlanetDEM;
    window.panel();
  `},
  bundle:true,write:false,jsx:'automatic',outfile:'dem.js',minify:true,target:'es2022',
  define:{'process.env.NODE_ENV':'"production"'},
});
const file=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH});
const dir=await mkdtemp(join(tmpdir(),'spee-dem-qa-'));
try {
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[],requests=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>requests.push(req.url()));
  await page.setContent('<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style></head><body><div id="qa"></div></body></html>');
  const dataURL=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='rgb(131,219,128)';
    ctx.fillRect(0,0,256,256);
    return canvas.toDataURL();
  });
  const image=Buffer.from(dataURL.split(',')[1],'base64');
  const prefix='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
  let unavailable=false;
  await page.route('**/*',route=>{
    if(!route.request().url().startsWith(prefix))return route.abort();
    const headers={'Access-Control-Allow-Origin':'*'};
    if(unavailable){
      const x=Number(route.request().url().split('/').at(-2));
      if(x%2)return route.fulfill({status:403,headers,body:'Accès indisponible'});
      return route.fulfill({contentType:'image/png',headers,body:image.subarray(0,20)});
    }
    return route.fulfill({contentType:'image/png',headers,body:image});
  });
  await page.addStyleTag({content:file('.css')});
  await page.addScriptTag({content:file('.js')});
  const get=id=>page.getByTestId('planet-dem-'+id);
  await get('toggle').tap();
  assert.match(await get('hgt-name').innerText(),/N24E009.hgt/);
  const base=await page.evaluate(()=>window.tick());
  assert.equal(base.detail,null);
  const hgt=Buffer.alloc(1201*1201*2);
  hgt.fill(Buffer.from([3,219])); // 987 m
  await writeFile(join(dir,'N24E009.hgt'),hgt);
  await get('files').setInputFiles(dir);
  await page.getByText(/1 dalle sélectionnée/).waitFor();
  await page.waitForFunction(()=>window.tick().detail?.source==='HGT local');
  assert.equal((await page.evaluate(()=>window.tick())).height,987);
  await get('single').setInputFiles({name:'invalid.hgt',mimeType:'application/octet-stream',buffer:Buffer.alloc(10)});
  await page.getByRole('alert').waitFor();
  assert.equal((await page.evaluate(()=>window.tick())).height,987);
  await get('single').setInputFiles(join(dir,'N24E009.hgt'));
  await page.getByRole('alert').waitFor({state:'detached'});
  assert.equal(requests.length,0);
  await get('online').tap();
  await page.waitForFunction(()=>window.tick().status.tiles===12);
  assert.equal(requests.length,12);
  assert.deepEqual((await page.evaluate(()=>window.tick())).status.levels,[9,12,14]);
  assert.ok(requests.every(url=>url.startsWith(prefix)));
  assert.equal((await page.evaluate(()=>window.tick())).height,987);
  await get('clear').tap();
  const online=await page.evaluate(()=>window.tick());
  assert.equal(online.height,987.5);
  assert.equal(online.detail.source,'Mapzen');
  await get('png-toggle').tap();
  assert.match(await get('xyz-names').innerText(),/14\/8624\/7051.png/);
  await mkdir(join(dir,'14','8624'),{recursive:true});
  await writeFile(join(dir,'14','8624','7051.png'),image);
  await get('png-files').setInputFiles(dir);
  await page.waitForFunction(()=>window.tick().detail?.source==='Terrarium local');
  assert.equal((await page.evaluate(()=>window.tick())).height,987.5);
  assert.equal(await get('online').getAttribute('aria-pressed'),'false');
  assert.ok(await get('online').isDisabled());
  await get('png-single').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:image});
  await page.getByRole('alert').waitFor();
  assert.equal((await page.evaluate(()=>window.tick())).height,987.5);
  await get('png-single').setInputFiles({name:'14-8624-7051.png',mimeType:'image/png',buffer:image});
  await page.getByRole('alert').waitFor({state:'detached'});
  await page.waitForFunction(()=>window.tick().detail?.source==='Terrarium local');
  await get('png-clear').tap();
  assert.equal((await page.evaluate(()=>window.tick())).height,base.height);
  assert.equal(requests.length,12);
  unavailable=true;
  await get('online').tap();
  await page.waitForFunction(()=>window.tick().status.networkErrors===4);
  assert.equal((await page.evaluate(()=>window.tick())).height,base.height);
  assert.equal(requests.length,16);
  await get('online').tap();
  await page.evaluate(()=>window.panel(true));
  await get('toggle').tap();
  assert.ok(await get('single').isDisabled());
  await get('png-toggle').tap();
  assert.ok(await get('png-files').isDisabled());
  assert.ok(await get('png-single').isDisabled());
  assert.ok(await get('online').isDisabled());
  await page.evaluate(()=>window.panel());
  await get('toggle').tap();
  await get('png-toggle').tap();
  const output=process.env.SPEE_QA_CAPTURE;
  if(output)await mkdir(output,{recursive:true});
  for(const [width,height] of [[390,844],[1280,720]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    if(output)await page.screenshot({path:join(output,'planet-dem-'+width+'.png')});
  }
  await page.evaluate(()=>window.closeDEM());
  assert.deepEqual(errors,[]);
  console.log('HGT 987 m, PNG locaux 987,5 m, z9/12/14 simulés, repli HTTP 403 et PNG tronqués. Aucun réseau externe.');
}finally{
  await browser.close();
  await rm(dir,{recursive:true,force:true});
}
