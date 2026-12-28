// Real places of the Earth, seen from the game with the online tiles: streets, water, woods and measured relief.
// SPEE_QA_CHROMIUM_PATH=… SPEE_QA_CAPTURE=<dir> node scripts/qa-spee-terre-reelle.mjs "nom,lat,lon,agl,heading,pitch[,pied|libre[,heure[,jours]]]" …
// The tiles are read by this script and kept in <dir>/tuiles; the browser itself has no network.
import {execFile} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
const run=promisify(execFile),require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const out=process.env.SPEE_QA_CAPTURE,store=join(out,'tuiles');mkdirSync(store,{recursive:true});
const allowed=/^https:\/\/(tiles\.openfreemap\.org\/planet|s3\.amazonaws\.com\/elevation-tiles-prod\/terrarium\/|tiles\.maps\.eox\.at\/wmts\/)/;
const {outputFiles}=await build({stdin:{resolveDir:join(import.meta.dirname,'..'),contents:`
  import * as T from 'three';
  import {PlanetView} from './app/game/spee/PlanetView.ts';
  import {surfaceHeight,surfacePoint} from './app/game/spee/planetSurface.ts';
  import {planetStreets} from './app/game/spee/planetStreets.ts';
  import {startEarthSources} from './app/game/spee/earthSources.ts';
  import {updatePlanetDEM,planetDemStatus,planetDemRevision} from './app/game/spee/planetDEM.ts';
  import {Finish} from './app/game/spee/Finish.ts';
  import {START_JD} from './app/game/spee/physics.ts';
  const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true,stencil:true});
  r.setSize(1280,720);document.body.style.margin=0;document.body.appendChild(r.domElement);
  const p=new PlanetView(r);p.film={finish:new Finish(),tier:'high'};p.quality('high');startEarthSources(false);
  let time=0,shot;
  window.settle=async f=>{
    const end=performance.now()+90000;let still=0;
    const fly={...f,agl:Math.max(20,f.agl),onFoot:false,landing:false,speed:0,auto:false,target:null};
    while(performance.now()<end&&still<12){
      const was=planetDemRevision(),ground=updatePlanetDEM(fly),city=planetStreets.update(fly);
      if(ground||city)p.invalidateTerrain();
      const s=planetStreets.metrics,d=planetDemStatus();
      still=was===planetDemRevision()&&!city&&!s.active&&!s.queued&&!s.waiting&&!d.loading&&!d.pending&&d.levels.length>2?still+1:0;
      await new Promise(done=>setTimeout(done,60));
    }
    return {streets:planetStreets.metrics,relief:planetDemStatus(),here:surfacePoint(f.lat,f.lon)};
  };
  window.draw=async f=>{
    if(f.free)p.scene.remove(p.actors.root);else p.scene.add(p.actors.root);
    shot={jd:START_JD,speed:0,dt:1/30,cloak:false,thermal:false,ship:null,...f};
    // Midday where the picture is taken, whatever the longitude.
    shot.jd=Math.floor(START_JD)-f.lon/360+(f.hour??0)/24+(f.days??0);
    shot.altitude=surfaceHeight(f.lat,f.lon)+f.agl;
    // The city and its trees settle on a tiny picture; only the last ones are drawn in full.
    let ms=0,frames=0;const step=async()=>{const a=performance.now();time+=1/30;frames++;p.render({...shot,time});ms=Math.max(ms,performance.now()-a);await new Promise(requestAnimationFrame);};
    r.setSize(160,90,false);const end=performance.now()+100000;
    while(performance.now()<end&&(frames<60||p.city.stats.queued||p.ground.woodland.stats.prepared||p.street.stats.waiting||p.ground.crops.stats.waiting||planetStreets.metrics.active))await step();
    r.setSize(1280,720);for(let i=0;i<8;i++)await step();
    return {woods:p.ground.woodlandStats,crops:p.ground.crops.stats,frames,city:p.city.stats,street:p.street.stats,ms};
  };
  window.ready=1;
`},bundle:true,format:'iife',write:false,loader:{'.png':'dataurl','.webp':'dataurl','.jpg':'dataurl','.glb':'binary'},define:{'process.env.NODE_ENV':'"production"'},logLevel:'error'});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>console.log('ERREUR',e.message));page.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300));});
await page.route(/^https?:/,async route=>{
  const url=route.request().url();
  if(url==='https://spee.test/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
  if(url.startsWith('https://spee.test/')){const f=join(import.meta.dirname,'../public',new URL(url).pathname);return existsSync(f)?route.fulfill({path:f}):route.fulfill({status:404});}
  if(!allowed.test(url))return route.abort();
  const file=join(store,url.replace(/[^\w.-]+/g,'_').slice(-150));
  if(!existsSync(file)||!readFileSync(file).length)await run('curl',['-sS','-f','-m','25','-o',file,url]).catch(()=>{});
  if(!existsSync(file))return route.fulfill({status:404});
  const type=/\.png$/.test(url)?'image/png':/\.jpg$/.test(url)?'image/jpeg':/planet$/.test(url)?'application/json':'application/x-protobuf';
  return route.fulfill({body:readFileSync(file),contentType:type,headers:{'access-control-allow-origin':'*'}});
});
await page.goto('https://spee.test/');await page.addScriptTag({content:outputFiles[0].text});await page.waitForFunction(()=>window.ready,null,{timeout:120000});
const report={};
for(const place of process.argv.slice(2)){
  const [name,lat,lon,agl,heading,pitch,how,hour,days]=place.split(',');
  const f={lat:+lat,lon:+lon,agl:+agl,heading:heading*Math.PI/180,pitch:pitch*Math.PI/180,onFoot:how==='pied',third:how!=='libre',free:how==='libre',hour:+(hour??0),days:+(days??0)};
  const state=await page.evaluate(f=>settle(f),f),drawn=await page.evaluate(f=>draw(f),f);
  await page.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:88});
  report[name]={...state,...drawn};console.log(name,JSON.stringify(report[name]));
}
writeFileSync(join(out,'rapport.json'),JSON.stringify(report,null,1));await browser.close();
