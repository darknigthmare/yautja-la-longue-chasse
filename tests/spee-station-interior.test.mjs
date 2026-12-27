import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  // Keep the large Earth datasets out of the data URL. Use the same native
  // TypeScript import as the field-kit tests.
  plugins:[{name:'native-kit',setup(ctx){
    ctx.onResolve({filter:/fieldKit$/},()=>({
      external:true,path:new URL('../app/game/spee/fieldKit.ts',import.meta.url).href,
    }));
  }}],
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './stationInterior';
    export * from './starflight';
    export {STAR_SYSTEMS,starSystem} from './starCatalog';
    export {fieldKit} from './fieldKit';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {STAR_SYSTEMS,starSystem,starCommand,newStarflight,stepStarflight,enterStation,stationAction,stepStation,
  validStationInterior,nearService,stationBlocked,cartPhase,cartZ,cartLimit,fieldKit,cargoSide,stationLook,
  terminals}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const ports=STAR_SYSTEMS.filter(s=>s.bodies.some(b=>b.kind==='station'));
const valid=log=>validStationInterior(structuredClone(log.interior),log.interstellar);
function enter(port=ports[0],skiff=false){
  const f=newStarflight({skiff,charge:100},port.id);
  const log={interstellar:f};
  assert.equal(enterStation(log),false);
  stepStarflight(f,idle,8);
  assert.equal(enterStation(log),false);
  assert.ok(starCommand(f,'dock'),port.name);
  assert.ok(enterStation(log));
  assert.equal(enterStation(log),false);
  assert.ok(valid(log));
  return log;
}
function visit(log,key){
  const s=log.interior;
  assert.ok(stationAction(log,key));
  for(let i=0;s.guide&&i<120;i++){
    stepStation(log,idle,.1);
    assert.ok(valid(log),JSON.stringify(s));
  }
  assert.equal(s.guide,false,JSON.stringify(s));
  assert.equal(nearService(s),key);
}
test('both hulls walk every registered quay, cross the lane, reach all four stops and return to the same berth',()=>{
  assert.equal(ports.length,13);
  const layouts=new Set();
  for(const port of ports)for(const skiff of [true,false]){
    const log=enter(port,skiff),f=log.interstellar;
    layouts.add(cargoSide(log.interior));
    for(const key of terminals){
      visit(log,key);
      assert.ok(stationAction(log,'interact'));
      if(key!=='home'){
        assert.equal(log.interior.panel,key);
        assert.ok(valid(log));
        assert.ok(stationAction(log,'back'));
      }
    }
    assert.equal(log.interior,undefined);
    assert.equal(f.mode,'docked');
    assert.equal(f.anchor,port.entry);
    assert.ok(starCommand(f,'dock'));
  }
  assert.equal(layouts.size,2);
});
test('loader yields to pedestrians and restarts, guidance recovers from mid-lane and can be overridden',()=>{
  const log=enter(),s=log.interior;
  Object.assign(s,{x:0,z:cartZ,cart:-4});
  for(let i=0;i<5;i++)stepStation(log,idle,1);
  assert.ok(s.cart< -1.5&&s.cart> -1.7);
  assert.ok(!stationBlocked(s,s.x,s.z));
  const old=s.cart;
  for(const key of terminals)visit(log,key);
  assert.notEqual(s.cart,old);
  stationAction(log,'guide');
  stepStation(log,{...idle,forward:-1,sprint:true},1);
  assert.equal(s.guide,false);
  assert.ok(s.gate>0&&s.z<8.5);
  stationLook(s,60,30);
  assert.ok(valid(log));
  const copy=structuredClone(s);
  stepStation(log,{...idle,right:Infinity},1);
  assert.deepEqual(s,copy);
});
test('physical trade uses the shared kit, waits for loading, survives a restore and pays only once',()=>{
  const log=enter(),kit=fieldKit();
  assert.equal(stationAction(log,'sell-iron'),false);
  visit(log,'market');
  assert.ok(stationAction(log,'interact'));
  assert.ok(stationAction(log,'sell-iron'));
  assert.equal(stationAction(log,'sell-iron'),false);
  assert.equal(kit.snapshot().ore,1);
  assert.equal(stationAction(log,'order-carbon'),false);
  stationAction(log,'back');
  visit(log,'cargo');
  stationAction(log,'interact');
  assert.ok(stationAction(log,'order-carbon'));
  assert.equal(stationAction(log,'order-quartz'),false);
  assert.equal(stationAction(log,'collect'),false);
  assert.ok(stationAction(log,'cancel'));
  assert.ok(stationAction(log,'order-carbon'));
  for(let i=0;i<100&&cartPhase(log.interior)!=='ready';i++){
    stepStation(log,idle,.1);
    log.interior=structuredClone(log.interior);
    assert.ok(valid(log));
  }
  assert.equal(cartPhase(log.interior),'ready');
  assert.equal(kit.snapshot().ore,1);
  assert.ok(stationAction(log,'collect'));
  assert.equal(stationAction(log,'collect'),false);
  assert.equal(kit.snapshot().ore,0);
  assert.equal(kit.snapshot().bag.carbon,1);
  assert.equal(kit.snapshot().market.carbon,7);
});
test('save rejects missing mooring, impossible deliveries, blocked positions and remote panels',()=>{
  const log=enter(),s=log.interior,f=log.interstellar;
  for(const change of [{x:99},{z:8.5},{station:''},{panel:'market'},{cart:cartLimit+1},
    {yaw:NaN},{target:'bridge'},{cash:1},{loading:1},{order:'carbon',loading:2}]){
    assert.equal(validStationInterior({...s,...change},f),false);
  }
  assert.equal(validStationInterior(s),false);
  starCommand(f,'dock');
  assert.equal(valid(log),false);
  assert.equal(stationAction(log,'market'),false);
});

test('generated ports use their own identity, recover mid-walk and reject a save from another address',()=>{
  const worlds=Array.from({length:64},(_,i)=>starSystem('sys-'+i.toString(16).padStart(12,'0')));
  const generated=worlds.filter(p=>p.bodies.some(b=>b.kind==='station'));
  assert.ok(generated.length>1);
  const a=enter(generated[0]),b=enter(generated[1]);
  assert.equal(validStationInterior(a.interior,b.interstellar),false);
  assert.ok(stationAction(a,'scope'));
  for(let i=0;i<80&&a.interior.guide;i++){
    stepStation(a,idle,.16);
    a.interior=structuredClone(a.interior);
    assert.ok(valid(a));
  }
  assert.equal(nearService(a.interior),'scope');
  assert.equal(a.interior.guide,false);
});
test('blocks keep their size and turn every face outwards; the hall keeps its walkways clear and the port its dimensions',async()=>{
  const out=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {block} from './Panels';export {portModel} from './stationPort';export {concourse,roof} from './stationHall';
    export {enterStation,stationBlocked,deckElevation} from './stationInterior';export * as T from 'three';`},
    bundle:true,format:'esm',platform:'node',write:false});
  const kit=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64')),{T}=kit;
  const g=kit.block(2,1,.5),p=g.attributes.position,n=g.attributes.normal,v=[0,1,2].map(()=>new T.Vector3()),face=new T.Vector3();
  g.computeBoundingBox();assert.deepEqual(g.boundingBox.getSize(new T.Vector3()).toArray(),[2,1,.5]);assert.equal(p.count,132);
  for(let i=0;i<p.count;i+=3){
    v.forEach((a,k)=>a.fromBufferAttribute(p,i+k));face.crossVectors(v[1].clone().sub(v[0]),v[2].clone().sub(v[0]));
    assert.ok(face.length()>0&&face.dot(v[0].clone().add(v[1]).add(v[2]))>0);
    for(let k=0;k<3;k++)assert.ok(face.dot(new T.Vector3().fromBufferAttribute(n,i+k))>0);
  }
  const port=kit.portModel(ports[0].bodies.find(b=>b.kind==='station').id),box=new T.Box3().setFromObject(port.root,true);
  assert.equal(port.wheel.name,'orbital-drum');assert.ok(box.max.x<330&&box.max.z<170&&box.min.z>-210,JSON.stringify(box));
  const drawing=new Proxy({},{get:()=>()=>{},set:()=>true});
  globalThis.document={createElement:()=>({getContext:()=>drawing})};
  try{
    for(const station of ports){
      const log=enter(station),s=log.interior,hall=kit.concourse(s,station.name);s.cart=99;s.gate=1;
      let triangles=0;const seen=new T.Vector3();
      hall.updateMatrixWorld(true);hall.traverse(o=>{
        if(!o.isMesh)return;const q=o.geometry.attributes.position;triangles+=(o.geometry.index?.count??q.count)/3;
        if(o.parent.name!=='quai'&&o.parent.name!=='voute')return;
        // Nothing solid at the height of a body where a body may stand.
        for(let i=0;i<q.count;i++){
          seen.fromBufferAttribute(q,i);const y=seen.y-kit.deckElevation(seen.z);
          if(y>.3&&y<2.1&&Math.abs(seen.z)<13)assert.ok(kit.stationBlocked(s,seen.x,seen.z),seen.toArray().map(a=>a.toFixed(2)).join());
        }
      });
      assert.ok(triangles>60000&&triangles<260000,String(triangles));
    }
    assert.ok(kit.roof(0)>6&&kit.roof(11.9)<4.6);
  }finally{delete globalThis.document;}
});
