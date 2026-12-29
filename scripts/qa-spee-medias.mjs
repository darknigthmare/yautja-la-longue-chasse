/** Exercise the segmented offline build with the game’s controls only. */
import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {readdir,stat} from 'node:fs/promises';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee');
const names=await readdir(join(target,'Medias'));
const allowed=new Map([['/SPEE.html',(await stat(join(target,'SPEE.html'))).size]]);
for(const name of names){
  assert.match(name,/^[a-z0-9.-]+\.js$/);
  const bytes=(await stat(join(target,'Medias',name))).size;
  assert.ok(bytes<2_401_000);
  allowed.set('/Medias/'+name,bytes);
}
const reads=[],errors=[];
const server=createServer((req,res)=>{
  const path=req.url;
  if(path==='/favicon.ico'){res.writeHead(204);res.end();return;}
  if(req.method!=='GET'||!allowed.has(path)){errors.push(path);res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html;charset=utf-8':'application/javascript',
    'Cache-Control':'no-store','Content-Length':allowed.get(path)});
  if(path!=='/SPEE.html')reads.push(path);
  const stream=createReadStream(join(target,path));
  stream.on('error',()=>res.destroy()).pipe(res);
  res.on('close',()=>stream.destroy());
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
server.unref();
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:960,height:600}});
  await page.context().route(/^https?:/,r=>{
    if(new URL(r.request().url()).origin===origin)return r.continue();
    errors.push(r.request().url());return r.abort();
  });
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,200));});
  await page.addInitScript(()=>{
    localStorage.setItem('spee.maps.v2','0');
    Object.defineProperty(navigator,'onLine',{value:false});
  });
  page.setDefaultTimeout(155000);
  const bytes=()=>reads.reduce((sum,key)=>sum+allowed.get(key),allowed.get('/SPEE.html'));
  const settled=()=>page.waitForFunction(()=>!document.querySelector('script[src*="Medias/"]'));
  await page.goto(origin+'/SPEE.html');
  await page.locator('[data-spee="atlas"]').waitFor();
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('night-2012.png')));
  await settled();
  console.log('Atlas · HTML',allowed.get('/SPEE.html'),'octets · amorçage',bytes(),'octets · fichiers',reads);
  assert.equal(reads.length,1);
  assert.match(reads[0],/night-2012/);
  const key=k=>page.keyboard.press(k);
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.locator('[data-spee-action="register"]').click();
  await page.locator('[data-earth-site="1"]').click();
  await page.locator('[data-spee-action="earth-trip"]').click();
  await page.locator('[data-planet-phase="flight"]').waitFor();
  await key('j');await key('n');
  await page.locator('[data-planet-assist=off] [data-planet-altitude="12"]').waitFor();
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('may-')));
  await settled();
  await key('Escape');
  await page.locator('[data-marble-ready="true"]').waitFor({state:'attached'});
  const sheets=new Set(reads.filter(r=>/may-\d-\d/.test(r)));
  console.log('Sol ·',sheets.size,'feuilles ·',bytes(),'octets cumulés ·',names.length,'fichiers disponibles');
  assert.ok(sheets.size>0&&sheets.size<=4);
  const relief=reads.filter(path=>path.includes('relief-terre-'));
  console.log('Relief ETOPO 2022 · secteurs lus',relief);
  assert.ok(relief.length>=1&&relief.length<=4&&new Set(relief).size===relief.length);
  const population=reads.filter(path=>path.includes('relief-habitat-'));
  console.log('Population estimée · secteurs lus',population);
  assert.ok(population.length<=4&&new Set(population).size===population.length);
  const water=reads.filter(path=>path.includes('relief-eaux-'));
  console.log('Eaux · secteurs lus',water);
  assert.ok(water.length<=4&&new Set(water).size===water.length);
  const districts=reads.filter(path=>path.includes('relief-quartiers-'));
  console.log('Relevé de bâti · secteurs lus',districts);
  assert.ok(districts.length<=4&&new Set(districts).size===districts.length);
  const places=reads.filter(path=>path.includes('relief-localites-'));
  console.log('Localités · secteurs lus',places);
  assert.ok(places.length<=4&&new Set(places).size===places.length);
  const models=reads.filter(path=>path.includes('.glb-'));
  console.log('Modèles demandés au sol',models);
  assert.ok(reads.every(path=>/^\/Medias\/(may-|night-|relief-(?:(?:terre|habitat|localites)-\d{3}|(?:quartiers|eaux)-\d{4}|regions|aerien)\.bin-|(?:faune|humains|decor)-[a-z-]+\.glb-)/.test(path)),reads.join(', '));
  assert.ok(new Set(models).size===models.length&&models.length<names.filter(p=>p.includes('.glb-')).length);
  assert.deepEqual(errors,[]);
}finally{server.close();await browser.close();}
