#!/usr/bin/env node
/** Select stable origins for the original game's local charts in the unmodified
 * SPEE heightfields. This runs at authoring time only. Existing terrain supplies
 * latitude, longitude and level. The mission definition owns all site IDs. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const dir=new URL('../app/game/spee/',import.meta.url),file=new URL('data/fieldSites.json',dir);
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(dir),contents:`
    export {STAR_SYSTEMS,seedOf,mul} from './starCatalog';
    export {makeTerrain,surfaceFrame,spatialHash,travel} from './exoTerrain';
    export {planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
    export {planetaryRegionsV2} from '../systems/planetaryRegionsV2';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-chart-sites.bundle.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const sha256=data=>createHash('sha256').update(data).digest('hex');
const sources={};
for(const name of ['../systems/planetaryDestinationsV1.ts','../systems/planetaryRegionsV2.ts',
  '../systems/planetaryExpeditionV2.ts','../systems/worldBlueprints.ts','../data.ts','exoRelief.ts','data/exoIdentity.json']){
  sources[name]=sha256(await readFile(new URL(name,dir)));
}
const fixed=(n,k)=>Number(n.toFixed(k));
function plot(b,land,id,index,campaign){
  const seed=w.seedOf('spee-v34-1/'+id),r=b.radius;
  const length=campaign?185:104,side=campaign?52:33;
  const range=b.biome==='ice'?[53,82]:b.biome==='jungle'?[0,23]:b.biome==='desert'?[14,39]:[0,62];
  let best;
  for(let i=0;i<256;i++){
    const random=j=>w.spatialHash(i,j,0,seed);
    const lat=fixed((range[0]+(range[1]-range[0])*random(1))*(random(2)<.5?-1:1),7);
    const lon=fixed(random(3)*360-180,7),heading=fixed((random(4)*2-1)*Math.PI,8);
    const here={lat,lon},p=w.mul(w.surfaceFrame(here).up,r);
    if(land.cities.near(p,1500).length)continue;
    const variant=land.province(p.x,p.y,p.z);
    const heights=[];
    let dry=true;
    for(let n=0;n<7;n++)for(const z of [-side,0,side]){
      const x=-20+(length+20)*n/6;
      const at=w.travel(here,heading+Math.atan2(z,x),Math.hypot(x,z),r);
      const q=w.mul(w.surfaceFrame(at).up,r);
      if(Math.abs(land.stream(q.x,q.y,q.z))<1.6)dry=false;
      heights.push(land.sample(at));
    }
    const level=fixed(heights.reduce((s,n)=>s+n,0)/heights.length,2);
    const rough=Math.max(...heights)-Math.min(...heights);
    const score=rough+Math.abs(variant-index)*9+Math.abs(level)*.008+(dry?0:100);
    if(!best||score<best.score)best={score,position:{lat,lon,heading,level}};
  }
  assert.ok(best&&best.score<100,'Aucune aire libre pour '+id);
  return best.position;
}
const plots={};
for(const s of w.STAR_SYSTEMS)for(const b of s.bodies){
  const d=w.planetaryDestinationV1(b.id);
  if(!d||d.access==='orbital-only')continue;
  const land=w.makeTerrain(b,[],s.id,[],'unoccupied');
  const sites=d.missionId?[{id:d.missionId}]:w.planetaryRegionsV2(b.id);
  for(const [index,{id}] of sites.entries()){
    assert.ok(!plots[id]);
    plots[id]=plot(b,land,id,d.missionId?1:index,!!d.missionId);
  }
}
assert.equal(Object.keys(plots).length,128);
const data=JSON.stringify({version:1,sources,plots},null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(sha256(await readFile(file)),sha256(data),'Recalcul des sites requis');
else await writeFile(file,data);
console.log(Object.keys(plots).length+' aires · '+sha256(data));
