import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
  export {makeTerrain,travel,rangeTo} from './exoTerrain';export {ExoGround,LOD} from './ExoGround';export {makeRelief} from './exoRelief';
  export {resettleExo,stepExo,exoCommand,validExo,wallAt} from './exoSurface';export {departSystem} from './navigation';
  export {newSpace,separate} from './space';export {starSystem,STAR_SYSTEMS} from './starCatalog';export {exoHuntBody} from './exoBestiary';
  export {stepStarflight} from './starflight';export {migrateSpeeState} from './storage';export {createSpeeState} from './simulation';
  export {default as tuning} from './data/exoRelief.json';`,resolveDir:new URL('../app/game/spee/',import.meta.url).pathname,loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {makeTerrain,travel,rangeTo,ExoGround,LOD,tuning,STAR_SYSTEMS,starSystem,exoHuntBody,wallAt}=api;
const worlds=new Map();
for(const {id} of STAR_SYSTEMS)for(const {id:n} of starSystem(id).bodies){const b=exoHuntBody({system:id,body:n});if(b&&!worlds.has(b.biome))worlds.set(b.biome,b);}
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false},hz=1/60;
/** A place whose slope passes the filter, found on the real world. */
function find(terrain,want,from={lat:8,lon:20}){
  for(let i=0;i<20000;i++){const p=travel(from,i*2.4,i*2.3,terrain.radius),at={lat:p.lat,lon:p.lon};if(want(at))return at;}
  throw Error('Introuvable');
}

test('chaque biome a ses reliefs : parois, dénivelé, et assez de terrain calme pour s’y poser',()=>{
  assert.deepEqual([...worlds.keys()].sort(),Object.keys(tuning.biomes).sort());
  for(const [biome,b] of worlds){
    const t=makeTerrain(b);let steep=0,calm=0,n=0,low=1e9,high=-1e9;
    for(let k=0;k<10;k++)for(let i=0;i<260;i++){
      const p=travel({lat:-40+k*8,lon:k*33},k,i*13,b.radius),h=t.sample(p),slope=Math.abs(t.sample(travel(p,k,1.5,b.radius))-h)/1.5;
      low=Math.min(low,h);high=Math.max(high,h);steep+=slope>tuning.climb.walkSlope;calm+=slope<.2;n++;
      assert.ok(Math.abs(h)<tuning.floorLimit*.6);
    }
    assert.ok(calm/n>.5,biome+' calme '+calm/n);assert.ok(steep/n>.001&&steep/n<.2,biome+' parois '+steep/n);assert.ok(high-low>350,biome+' '+(high-low));
  }
});

test('le relief est le même quel que soit l’ordre des mesures',()=>{
  const b=worlds.get('volcano'),a=makeTerrain(b),c=makeTerrain(b),p=Array.from({length:300},(_,i)=>travel({lat:3,lon:4},i,i*37,b.radius));
  const one=p.map(q=>a.sample(q)),two=[...p].reverse().map(q=>c.sample(q)).reverse();
  assert.deepEqual(one,two);
});

test('la maille proche suit le sol, l’horizon couvre le reste sans trou et se recharge par tranches',()=>{
  const b=worlds.get('jungle'),t=makeTerrain(b),ground=new ExoGround(null),site={lat:12,lon:-50};
  let chart=ground.update(site,b,t,0);
  const near=ground.mesh.geometry.getAttribute('position');
  for(let i=1;i<near.count-LOD.near.spokes;i+=97)assert.ok(Math.abs(near.getY(i)-chart.surface(near.getX(i),near.getZ(i)))<.02);
  const inner=()=>{const p=ground.far.geometry.getAttribute("position");let most=0;
    for(let j=0;j<LOD.far.spokes;j++){const e=ground.far.matrix.elements,x=p.getX(j),y=p.getY(j),z=p.getZ(j);most=Math.max(most,Math.hypot(e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]));}return most;};
  assert.ok(inner()<LOD.near.reach);
  // A sprint in a straight line: the ring of the horizon always starts inside the near disc.
  let at=site,swaps=0,last=ground.far.geometry.getAttribute('position').version;
  for(let i=0;i<900;i++){
    at=travel(at,0,7.4*hz*2,b.radius);ground.update(at,b,t,0);
    const {version}=ground.far.geometry.getAttribute('position');if(version!==last){swaps++;last=version;}
    if(i%30===0)assert.ok(inner()<LOD.near.reach,'trou à '+i);
  }
  assert.ok(swaps>=3&&swaps<14,'recharges '+swaps);
  // In flight the same two meshes cover more ground.
  ground.update(at,b,t,900);assert.ok(inner()<LOD.near.reach*16);
});

function landed(b,at){
  const system=STAR_SYSTEMS.find(({id})=>starSystem(id).bodies.some(n=>n.id===b.id)).id,log=api.newSpace({lat:43,lon:7});
  api.separate(log);assert.ok(api.departSystem(log,system,2451000.5));
  const f=log.interstellar;api.stepStarflight(f,idle,f.leg.duration);
  if(f.anchor!==b.id)return null;
  api.exoCommand(log,'land');Object.assign(log.exo,at);api.stepExo(log,idle,13);api.exoCommand(log,'interact');api.exoCommand(log,'interact');
  return log;
}
const visit=()=>{for(const b of worlds.values()){const t=makeTerrain(b),at=find(t,p=>!wallAt(p,t).steep),log=landed(b,at);if(log?.exo?.onFoot)return {log,b,t};}throw Error('Aucun monde');};

test('une paroi se grimpe lentement, le sprint n’y change pas la règle, et la position reste valide',()=>{
  const {log,b,t}=visit(),e=log.exo;
  const foot=find(t,p=>wallAt(p,t).slope>1.6,e),{bearing}=wallAt(foot,t);
  Object.assign(e,foot,{heading:bearing,floor:t.sample(foot)});e.ship={...travel(foot,bearing+Math.PI,40,b.radius),heading:0};delete e.ship.turn;
  const before={...foot},high=e.floor;
  for(let i=0;i<30;i++)api.stepExo(log,{...idle,forward:1,sprint:true},hz);
  assert.ok(e.floor>high+.5,'monte');
  assert.ok(Math.hypot(rangeTo(before,e,b.radius).distance,e.floor-high)<7.4*.5*tuning.climb.upFactor*1.25);
  assert.ok(api.validExo(log));
});

test('une sauvegarde d’avant le relief est reposée sur le sol, une position impossible reste refusée',()=>{
  const {log}=visit(),s=api.createSpeeState();
  s.realtime=true;s.phase='space';s.space=log;
  const old=structuredClone(s);old.space.exo.floor+=37;
  assert.ok(!api.validExo(old.space));
  const next=api.migrateSpeeState(old);
  assert.ok(api.validExo(next.space));assert.notEqual(old.space.exo.floor,next.space.exo.floor);
  const bad=structuredClone(s);bad.space.exo.lat=400;assert.throws(()=>api.migrateSpeeState(bad));
});
