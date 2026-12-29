/** SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-mesh.mjs
 * Compare the actual offline worker and synchronous meshes, float by float.
 * No external requests or render-timing assumptions. */
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const project=resolve('app/game/spee');
const worker=await build({entryPoints:[resolve(project,'meshWorker.ts')],bundle:true,write:false,minify:true,target:'es2022'});
const exercise=`
import * as T from 'three';
import {ARENA,countryOf,RESERVE_ID} from './exoReserve';
import {starSystem} from './starCatalog';
import {makeTerrain} from './exoTerrain';
import {ReserveView} from './ExoReserveView';
import {LivingPools} from './ExoLife';
import {Visibility} from './Visibility';
import {MeshStream} from './meshStream';
import {lineageBody} from './exoBodies';
import {lineages} from './exoLineages';
import {peopleHome} from './exoPeoples';
const axes=countryOf(ARENA.body),body=starSystem(RESERVE_ID).bodies.find(n=>n.id===ARENA.body);
const terrain=makeTerrain(body,[],RESERVE_ID),chart={terrain,axes,project:()=>new T.Vector3()};
const scan=new MeshStream(),list=[];
const view=new ReserveView(new LivingPools({}));
view.settle(axes,body,chart);
for(const kind of ['pods','spire','pyramid','tier','rampart','tilt','blade']){
  const piece=view.pieces.find(p=>p.draft?.work?.kind===kind);
  list.push([piece.draft,piece.sculpt,kind==='pods'||kind==='tier'?1:.42]);
}
const l=lineages();
for(const species of Object.values(l))list.push([{kind:'life',lineage:species[0]},d=>lineageBody(species[0],d),.42]);
list.push([{kind:'home',people:l.people[0]},d=>peopleHome(l.people[0],d),1]);
const pause=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const same=(a,b)=>a.length===b.length&&a.every((x,j)=>Number.isFinite(x)&&x===b[j]);
globalThis.testStream=async()=>{
  let vertices=0;
  for(const [draft,make,detail] of list){
    const sample=make(detail);
    const mesh=await new Promise((ok,no)=>{
      scan.begin();
      if(!scan.request('next',draft,detail,0,ok))no(Error('Worker indisponible'));
      scan.finish();
    });
    const check=(a,b)=>{if(!same(a,b))throw Error('Écart du maillage '+(draft.work?.kind??draft.kind))};
    check(mesh.index.array,sample.index.array);
    for(const [key,a] of Object.entries(sample.attributes)){
      const b=mesh.attributes[key];
      if(b.itemSize!==a.itemSize)throw Error(key);
      check(a.array,b.array);
    }
    vertices+=mesh.attributes.position.count;
    sample.dispose();mesh.dispose();
  }
  scan.clear();
  const camera=new T.PerspectiveCamera(64,1412/826,.05,2600),seen=new Visibility();
  const y=axes.floor(0,0)+1.7;
  camera.position.set(-155,y,48);
  const wp=view.pieces.find(p=>p.draft?.work?.kind==='pods'&&p.at.x===-154);
  const key='reserve/'+axes.world.id+'/'+wp.name;
  const pools=view.pools,frame=(back=false)=>{
    camera.lookAt(-155,y-.08,48+(back?1:-1));
    seen.begin(camera);pools.begin();view.update(body,chart,seen,false);pools.finish();seen.finish();
    return [...pools.pools].filter(([,p])=>p.draw.visible&&p.draw.count).map(([k])=>k);
  };
  const entry=frame();
  if(!entry.includes(key+'/2'))throw Error('Le secours lointain manque');
  for(let i=0;i<320&&!pools.pools.has(key+'/0');i++){
    if(!frame().some(k=>k.startsWith(key+'/')))throw Error('Trou de chargement');
    await pause();
  }
  if(!frame().includes(key+'/0'))throw Error('Sans détail au premier plan');
  frame(true);
  if(!frame().includes(key+'/0'))throw Error('Chargement perdu après demi-tour');
  const streamed=pools.stream.stats.built;
  pools.clear();
  await pause();await pause();
  if(pools.root.children.length||pools.pools.size)throw Error('Message obsolète après changement de planète');
  pools.dispose();
  return {vertices,expected:list.length,...scan.stats,streamed};
};
`;
const main=await build({stdin:{contents:exercise,resolveDir:project},bundle:true,write:false,minify:true,target:'es2022',
  define:{SPEE_MESH_WORKER:JSON.stringify(worker.outputFiles[0].text),'import.meta.url':'undefined'}});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage']});
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addScriptTag({content:main.outputFiles[0].text});
  const result=await page.evaluate(()=>Promise.race([globalThis.testStream(),
    new Promise((_,no)=>setTimeout(()=>no(Error('Rendu en attente')),30000))]));
  assert.deepEqual(errors,[]);
  assert.equal(result.fallback,0);
  assert.equal(result.expected,result.built);
  assert.ok(result.streamed>0&&result.vertices>50000);
  console.log(result);
}finally{await browser.close();}
