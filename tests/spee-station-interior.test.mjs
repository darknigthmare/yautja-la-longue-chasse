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
    export {portBoard,settle,period} from './portMarket';
    export {validCharts} from './galaxyRoutes';
    export {freightDesk,redeemFreight} from './freight';
    export * from './starflight';
    export {STAR_SYSTEMS,starSystem} from './starCatalog';
    export {fieldKit} from './fieldKit';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {STAR_SYSTEMS,starSystem,starCommand,newStarflight,stepStarflight,enterStation,stationAction,stepStation,
  validStationInterior,nearService,stationBlocked,cartPhase,cartZ,cartLimit,fieldKit,cargoSide,stationLook,
  terminals,validCharts,freightDesk,redeemFreight,portBoard,settle,period}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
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

test('one sealed shipment per origin, only the matching quay signs it off, one charge per receipt',()=>{
  function dock(port,charts){
    const l=enter(port);
    if(charts)l.charts=structuredClone(charts);
    assert.equal(stationAction(l,'seal'),false);
    visit(l,'cargo');
    assert.equal(stationAction(l,'seal'),false);
    assert.ok(stationAction(l,'interact'));
    return l;
  }
  for(const port of ports){
    const log=dock(port),offer=freightDesk(log).offer;
    assert.ok(offer,port.name);
    assert.notEqual(offer.target.system,port.id);
    assert.ok(stationAction(log,'seal'));
    assert.equal(stationAction(log,'seal'),false);
    assert.equal(stationAction(log,'unload'),false);
    assert.ok(stationAction(log,'return-load'));
    assert.equal(log.charts.freight.aboard,null);
    assert.ok(stationAction(log,'seal'));
    assert.ok(validCharts(structuredClone(log.charts)));
    const wrong=dock(ports.find(p=>p.id!==port.id&&p.id!==offer.target.system),log.charts);
    for(const action of ['seal','unload','return-load'])assert.equal(stationAction(wrong,action),false);
    const dest=dock(starSystem(offer.target.system),log.charts);
    assert.ok(freightDesk(dest).arrival);
    assert.ok(stationAction(dest,'unload'));
    assert.equal(stationAction(dest,'unload'),false);
    assert.equal(freightDesk(dest).received,offer.count);
    assert.equal(stationAction(dock(port,dest.charts),'seal'),false);
    const f=dest.interstellar;
    f.charge=50;
    assert.equal(redeemFreight(dest),false);
    visit(dest,'home');
    assert.ok(stationAction(dest,'interact'));
    assert.ok(starCommand(f,'dock'));
    f.charge=76;
    assert.equal(redeemFreight(dest),false);
    f.charge=50;
    assert.ok(redeemFreight(dest));
    assert.equal(f.charge,75);
    assert.equal(redeemFreight(dest),false);
    assert.ok(validCharts(structuredClone(dest.charts)));
    for(const bad of [{used:2},{used:-1},{aboard:offer.id},{delivered:[offer.id,offer.id]},
      {aboard:'unknown'},{delivered:[null]},{units:1000}]){
      assert.equal(validCharts({...dest.charts,freight:{...dest.charts.freight,...bad}}),false);
    }
  }
});

test('both hulls trade all three goods in thirteen ports with an actual spread and conserved cargo',()=>{
  for(const port of ports)for(const skiff of [true,false]){
    const log=enter(port,skiff);
    assert.equal(stationAction(log,'acquire-plate'),false);
    visit(log,'market');assert.ok(stationAction(log,'interact',period*2));
    const x=log.charts.exchange;
    assert.equal(x.tick,2);
    const stock=structuredClone(x.stock);
    for(const k of ['plate','aid','cell']){
      const credit=x.credit;
      assert.equal(stationAction(log,'deliver-'+k),false);
      assert.ok(stationAction(log,'acquire-'+k));assert.equal(x.hold[k],1);
      assert.ok(stationAction(log,'deliver-'+k));assert.equal(x.hold[k],0);
      assert.equal(x.credit,credit-2);
    }
    assert.ok(validCharts(log.charts));assert.deepEqual(x.stock,stock);
    const old=portBoard(log);
    settle(x,period*2.99);assert.deepEqual(portBoard(log),old);
    settle(x,period*3);const next=portBoard(log);
    next.lines.forEach((v,i)=>assert.equal(v.n,old.lines[i].n+v.rate));
    assert.deepEqual(next.lines.map(v=>v.rate).sort(),[-1,0,2]);
  }
});
test('stale requests, full holds and corrupt books cannot create stock or debt',()=>{
  const log=enter();visit(log,'market');assert.ok(stationAction(log,'interact'));
  const x=log.charts.exchange;
  x.credit=0;assert.equal(stationAction(log,'acquire-aid'),false);
  x.credit=250;
  for(let i=0;i<8;i++)assert.ok(stationAction(log,'acquire-plate'));
  const same=structuredClone(x);
  assert.equal(stationAction(log,'acquire-aid'),false);assert.deepEqual(x,same);
  assert.ok(stationAction(log,'back'));assert.equal(stationAction(log,'deliver-plate'),false);
  assert.ok(validCharts(log.charts));
  for(const bad of [{stock:{}},{credit:-1},{hold:{...x.hold,aid:1}},{tick:2.5},{extra:1}]){
    assert.equal(validCharts({...log.charts,exchange:{...x,...bad}}),false);
  }
  settle(x,100000000);
  assert.ok(validCharts(log.charts));
  assert.deepEqual(x.hold,same.hold);assert.equal(x.credit,same.credit);
});
