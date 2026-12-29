import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './exoClinic';
    export * from './visor';
    export * from './visorField';
    export * from './earthVisor';
    export * from './SurvivorSession';
    export {HUNTERS} from './yautjaRoster';
    export {createSpeeState,isSpeeState,neutral,step,act} from './simulation';
    export * from './sortieVisor';
    export {SITES,VERDANT} from './geo';
    export {createTerrain} from './terrainModel';
    export {ExoHuntSession} from './exoHuntSession';
    export {ExoGearSession} from './exoGearSession';
    export {HunterSession} from './exoHunter';
    export {newFlight,stepFlight,flightAction,saveFlight,restoreFlight,isPlanetFlight} from './planetFlight';
    export {advanceGeo,inverseGeo} from './planetGeodesy';
    export {surfaceHeight} from './planetSurface';
    export {rangeTo,travel,makeTerrain} from './exoTerrain';
    export {exoHuntBody} from './exoBestiary';
    export {discFloor,ExoGround,LOD} from './ExoGround';
    export {yautja,unmask,become,focus,masks} from './yautjaHunter';
    export * from './tailor';
    export * from './yautjaFittings';
    export {coarser} from './sculpt';
    export {VisorView} from './VisorView';
    export {Group,Vector3,Raycaster,BufferGeometry,Float32BufferAttribute} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-field-equipment.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {validSurvivor,survivor,pendingCare,recoverRate,sockets,socketList,intervene,trauma,
  validMaskKit,operate,advanceMask,maskGesture,maskImpact,maskReach,repairMask,exchangeMask,isOnline}=w;
const at='2026-02-14T00:00:00.000Z',jd=2461000.5;
const world={system:'sys-c0de2a7b104f',body:'sys-c0de2a7b104f-b00'};
const hands={alive:true,grounded:true,busy:false};
const point={lat:32,lon:104,system:'sol',body:'earth',heading:1,height:23,below:false};
const env={...hands,point,nearby:{distance:1.75,off:0,blocked:false}};
const blow={id:'a',world:'w',at,damage:47,health:14,tick:4,protected:false};
const treat=(p,type,target,where='ship-medbay',confirmed=true)=>intervene(p,{type,target,revision:p.revision,confirmed},where,at);
const strike=(p,target,opt={})=>trauma(p,{...blow,target,id:'a'+p.revision,...opt});
const roundtrip=o=>JSON.parse(JSON.stringify(o));

test('six sites anatomiques, confirmation, soin ultérieur, historique et côté préservés',()=>{
  const p=survivor(at);
  for(const target of socketList){
    assert.ok(strike(p,target));
    assert.deepEqual(pendingCare(p),[sockets[target]]);
    assert.equal(recoverRate(p),.94);
    assert.ok(validSurvivor(p));
    const before=structuredClone(p);
    for(const result of [treat(p,'install',target,'ship-medbay',false),treat(p,'install',target,'forge'),
      treat(p,'restore',target,'field')])assert.equal(result.ok,false);
    assert.deepEqual(p,before);
    assert.ok(treat(p,'stabilize',target).ok);
    assert.equal(recoverRate(p),.97);
    const order={type:'install',target,confirmed:true,revision:p.revision};
    assert.ok(intervene(p,order,'clan-lodge',at).ok);
    assert.ok(!intervene(p,order,'clan-lodge',at).ok);
    assert.ok(!treat(p,'install',target).ok);
    assert.equal(recoverRate(p),1);
    const made=p.care.limbs[sockets[target]].prosthesis;
    assert.ok(made&&!made.damaged);
    assert.ok(validSurvivor(roundtrip(p)));
    assert.ok(strike(p,target));
    assert.ok(p.care.limbs[sockets[target]].prosthesis.damaged);
    assert.ok(!strike(p,target));
    assert.ok(treat(p,'restore',target).ok);
    assert.deepEqual(p.care.limbs[sockets[target]].prosthesis,made);
    assert.ok(validSurvivor(roundtrip(p)));
  }
  assert.equal(p.care.traumas.length,12);
  assert.equal(p.care.receipts.length,18);
  assert.deepEqual(pendingCare(p),[]);
  assert.equal(p.care.traditionalistStanding,0);
  assert.ok(p.care.receipts.every(t=>!t.cost));
});

test('protection des épreuves, assistance, gravité et voie naturelle gratuite sans perte imposée',()=>{
  const p=survivor(at),mode=mode=>intervene(p,{type:'mode',revision:p.revision,mode},'clan-lodge',at);
  for(const shot of [{protected:true},{damage:26},{damage:0,health:0},{damage:37.99}])assert.ok(!strike(p,'torso',shot));
  assert.ok(strike(p,'leftArm',{damage:12,health:0}));
  assert.ok(mode('assisted').ok);
  assert.ok(!mode('assisted').ok);
  assert.ok(strike(p,'torso'));
  assert.equal(recoverRate(p),1);
  assert.ok(!treat(p,'install','torso').ok);
  assert.ok(mode('severe').ok);
  assert.ok(strike(p,'rightLeg',{damage:27}));
  assert.equal(recoverRate(p),.94);
  assert.equal(pendingCare(p).length,3);
  for(const target of ['leftArm','torso','rightLeg'])assert.ok(treat(p,'restore',target).ok);
  assert.ok(validSurvivor(p));
  assert.equal(recoverRate(p),1);
  assert.ok(Object.values(p.care.limbs).every(v=>v.condition==='sound'&&!v.prosthesis));
});

test('les finitions ne créent aucun implant ou avantage médical',()=>{
  const p=survivor(at),before=structuredClone(p);
  for(const target of socketList)for(const finish of [...w.skinsAt(target).slice(1),'none']){
    const order={type:'finish',target,finish,revision:p.revision};
    assert.ok(!intervene(p,order,'field',at).ok);
    assert.ok(intervene(p,order,'forge',at).ok);
    assert.ok(!intervene(p,order,'forge',at).ok);
    assert.equal(w.finishOf(p,target),finish);
    assert.deepEqual(p.care,before.care);
    assert.ok(validSurvivor(p));
  }
  assert.ok(!intervene(p,{type:'finish',target:'leftEye',finish:'relic',revision:p.revision},'forge',at).ok);
  assert.deepEqual(p.gear,before.gear);
  assert.deepEqual(p.body,before.body);
});

test('dossier altéré, geste impossible, faux reçu ou équipement sans ancrage sont refusés',()=>{
  const p=survivor(at);
  strike(p,'leftEye');treat(p,'install','leftEye');strike(p,'rightLeg');
  operate(p.mask,env,'drop');advanceMask(p.mask,env,.42);
  assert.ok(validSurvivor(p));
  for(const mutation of [
    p=>p.care.limbs['right-leg'].condition='sound',p=>p.care.limbs['right-leg'].stabilized=true,
    p=>p.care.limbs['left-eye'].prosthesis.damaged=true,p=>p.care.traumas.reverse(),
    p=>p.care.receipts[0].cost=1,p=>p.care.receipts[0].revision=1,p=>p.care.receipts[0].id='other',
    p=>p.care.traumas[0].id='other',p=>p.appearance.leftArm='clan-sensor',
    p=>p.mask.anchor=null,p=>p.mask.anchor.system='x',p=>p.mask.anchor.lat=91,p=>p.mask.anchor.below=true,
    p=>p.mask.unit.operation.elapsed=92,p=>p.mask.unit.operation.ground.x=2,
    p=>p.mask.unit.condition=0,p=>p.mask.locker.push({id:p.mask.unit.maskId,condition:1}),
  ]){
    const c=structuredClone(p);mutation(c);
    assert.equal(validSurvivor(c),false,String(mutation));
  }
});

function finish(k,env){
  let n=0;
  while(k.unit?.operation){
    assert.ok(n++<150);
    const a=advanceMask(k,env,1/60);
    assert.ok(a.accepted);
    const g=maskGesture(k);
    assert.ok(g.off>=0&&g.off<=1&&g.fall>=0&&g.fall<=1);
  }
  return n;
}
test('les masques de chaque tenue conservent leur usure et leur identité',()=>{
  const p=survivor(at),k=p.mask,wear=new Map();
  for(const [i,h] of w.HUNTERS.entries()){
    assert.ok(exchangeMask(k,h.id));p.hunter=h.id;
    assert.equal(isOnline(k),!!h.mask);
    assert.ok(validSurvivor(roundtrip(p)));
    if(!k.unit)continue;
    assert.ok(maskImpact(k,env,i+1).accepted);
    wear.set(k.unit.maskId,k.unit.condition);
  }
  assert.equal(34,w.HUNTERS.filter(h=>h.mask).length);
  for(const h of w.HUNTERS){
    assert.ok(exchangeMask(k,h.id));p.hunter=h.id;
    if(h.mask)assert.equal(k.unit.condition,wear.get(k.unit.maskId));
    assert.ok(validSurvivor(p));
  }
});
test('à 60 Hz, chaque image du retrait, de la chute, du ramassage et de la remise en place se recharge',()=>{
  const p=survivor(at),k=p.mask;
  for(const order of ['remove','equip','drop','recover','drop','recover','equip']){
    assert.ok(operate(k,env,order).accepted);
    let ticks=0;
    while(k.unit.operation){
      const step=advanceMask(k,env,1/60);
      assert.ok(step.accepted);
      const copy=roundtrip(p);
      assert.ok(validSurvivor(copy),order+' '+ticks);
      assert.deepEqual(maskGesture(copy.mask),maskGesture(k));
      assert.ok(++ticks<140);
    }
    assert.ok(ticks>11);
  }
  assert.ok(isOnline(k));
});
test('la main revérifie le contact au ramassage et ne déplace jamais l’objet à distance',()=>{
  const p=survivor(at),k=p.mask;
  assert.ok(operate(k,env,'drop').accepted);
  finish(k,env);
  assert.ok(!exchangeMask(k,w.HUNTERS[1].id));
  for(const nearby of [undefined,{...env.nearby,blocked:true},{...env.nearby,distance:maskReach+.001}]){
    assert.ok(!operate(k,{...env,nearby},'recover').accepted);
    assert.ok(operate(k,env,'recover').accepted);
    advanceMask(k,env,.4);
    const r=advanceMask(k,{...env,nearby},.1);
    assert.ok(!r.accepted);
    assert.equal(k.unit.operation,null);
    assert.equal(k.unit.location,'ground');
    assert.deepEqual(k.anchor,point);
    assert.ok(validMaskKit(k,p.hunter));
  }
  assert.ok(operate(k,{...env,nearby:{...env.nearby,distance:maskReach}},'toggle').accepted);
  advanceMask(k,env,.53);
  w.stopMask(k,env);
  assert.equal(k.unit.location,'stowed');
  assert.equal(k.anchor,null);
});
test('la forge attend la coque en main, les deux matières et la révision du devis',()=>{
  const p=survivor(at),k=p.mask;
  maskImpact(k,env,156);
  assert.ok(!isOnline(k));
  finish(k,env);
  p.gear.bag.metal=p.gear.bag.crystal=2;
  assert.ok(!repairMask(p,0,'forge').ok);
  operate(k,env,'recover');finish(k,env);
  assert.equal(operate(k,env,'equip').reason,'broken');
  for(const where of ['ship-medbay','field'])assert.ok(!repairMask(p,0,where).ok);
  p.gear.bag.crystal=0;
  assert.ok(!repairMask(p,0,'forge').ok);
  assert.equal(p.gear.bag.metal,2);
  p.gear.bag.crystal=1;
  assert.ok(repairMask(p,0,'forge').ok);
  assert.ok(!repairMask(p,0,'forge').ok);
  assert.equal(p.gear.bag.metal,1);assert.equal(p.gear.bag.crystal,0);
  assert.equal(k.repairs,1);
  assert.ok(!isOnline(k));
  operate(k,env,'equip');finish(k,env);
  assert.ok(isOnline(k)&&validSurvivor(p));
});

function outing(){
  const s=w.createSpeeState(),hunter=new w.ExoHuntSession(null),owner=new w.HunterSession(null),bag=new w.ExoGearSession(null);
  const p=w.bindSurvivor(s,hunter,bag,owner),k=p.mask;
  const b=w.exoHuntBody(world),t=w.makeTerrain(b,[],world.system);
  const e={lat:12,lon:179.999998,onFoot:true,heading:1.04,body:world.body};
  e.floor=t.footing(e);
  const log={exo:e,interstellar:{systemId:world.system}};
  const tick=(events=[],safe=false,grip=hands)=>{
    hunter.turn=events;return w.assess(p,hunter,log,grip,jd,safe);
  };
  return {s,p,k,b,e,hunter,owner,bag,log,tick};
}
test('à l’impact, la plaque et l’œil ne prennent pas simultanément la même blessure',()=>{
  const {s,p,hunter:h,k,e,b,log,owner,tick}=outing();
  const hit={type:'hurt',tick:1,damage:68,id:'contact',contact:'leftEye',health:13};
  h.toggleVeil();h.vision='heat';
  tick([hit],true);
  assert.equal(k.unit.condition,100);assert.ok(isOnline(k));
  tick([hit]);
  assert.ok(!isOnline(k));assert.equal(k.unit.condition,0);
  assert.ok(h.presence.faceless);assert.equal(h.vision,'bare');assert.ok(!h.hunt.cloaked);
  assert.equal(p.care.traumas.length,0);
  assert.ok(k.unit.operation.forced&&!owner.choose(w.HUNTERS[1].id));
  for(let i=0;i<120;i++)tick();
  assert.equal(k.unit.location,'ground');
  assert.ok(w.rangeTo(e,k.anchor,b.radius).distance<.86);
  assert.ok(w.isSpeeState(roundtrip(s)));
  tick([{...hit,tick:12}]);
  assert.equal(p.care.traumas[0].slot,'left-eye');
  assert.ok(w.gesture(p,h,log,hands,false).ok);
  for(let i=0;i<60;i++)tick();
  assert.equal(k.unit.location,'stowed');assert.ok(!isOnline(k));
  assert.equal(w.gesture(p,h,log,hands,false).ok,false);
  assert.ok(w.isSpeeState(s));
});

test('la coque, les blessures et la besace suivent leur sauvegarde sans contaminer la voisine',()=>{
  const {p,k,log,tick,hunter:h,bag,owner}=outing();
  assert.ok(w.gesture(p,h,log,hands,true).ok);
  for(let i=0;i<120;i++)tick();
  p.gear.bag.metal=4;p.gear.bag.crystal=1;
  h.body.hurt('hit',43,32,'rightLeg');
  const copy=structuredClone(p);
  assert.equal(copy.mask.unit.location,'ground');
  const s2=w.createSpeeState();
  const q=w.bindSurvivor(s2,h,bag,owner);
  assert.notEqual(q.mask,k);assert.ok(isOnline(q.mask));
  assert.notDeepEqual(q.gear.bag,p.gear.bag);
  assert.equal(h.body.register.wounds.length,0);
  const s3=w.createSpeeState();s3.survivor=copy;
  w.bindSurvivor(s3,h,bag,owner);
  assert.equal(bag.register.bag.metal,4);assert.ok(h.presence.faceless);
  assert.equal(h.body.register.wounds.at(-1).slot,'rightLeg');
  bag.register.bag.metal=3;
  assert.equal(p.gear.bag.metal,4);
  assert.ok(w.isSpeeState(s2)&&w.isSpeeState(s3));
});
test('le contact géodésique distingue explosion, cloison de galerie et planète différente',()=>{
  const {p,k,log,tick,hunter:h}=outing();
  assert.ok(w.gesture(p,h,log,hands,true).ok);
  for(let i=0;i<120;i++)tick();
  const place=structuredClone(k.anchor);assert.ok(place.lon<0);
  const shock={type:'burst',tick:1,kind:'shock',at:place};
  tick([{...shock,at:{lat:50,lon:0}}]);assert.equal(k.unit.condition,100);
  tick([shock]);assert.equal(k.unit.condition,81);
  log.exo.underground=true;
  tick([shock]);assert.equal(k.unit.condition,81);
  assert.ok(!w.gesture(p,h,log,hands,false).ok);
  delete log.exo.underground;
  const before=log.exo.body;
  log.exo.body=world.system+'-b01';
  assert.ok(!w.gesture(p,h,log,hands,false).ok);
  assert.deepEqual(k.anchor,place);
  log.exo.body=before;
  assert.ok(w.gesture(p,h,log,hands,false).ok);
  tick([],false,{...hands,busy:true});
  assert.equal(k.unit.operation,null);assert.equal(k.unit.location,'ground');
  assert.ok(validSurvivor(p));
});
test('sur le disque polaire, le contact d’un petit objet tombe sur la face qui est réellement dessinée',()=>{
  const {e,b}=outing(),g=new w.ExoGround(null),terrain=w.makeTerrain(b,[],world.system);
  g.update(e,b,terrain,0);
  const ray=new w.Raycaster(new w.Vector3(0,20000,0),new w.Vector3(0,-1,0));
  for(let i=0;i<48;i++){
    const angle=i*2.399963,span=i<18?.11*(i+.1):i*3.1;
    const x=span*Math.cos(angle),z=span*Math.sin(angle);
    ray.ray.origin.set(x,20000,z);
    const top=ray.intersectObject(g.mesh,false)[0];
    assert.ok(top);
    assert.ok(Math.abs(g.visibleFloor(x,z)-top.point.y)<.00001);
  }
  assert.equal(g.visibleFloor(201,0),undefined);
});

function land(){
  const f=w.newFlight({lat:48.86,lon:2.35},jd);
  w.flightAction(f,'interact');
  for(let i=0;i<2400&&!f.onFoot;i++)w.stepFlight(f,w.neutral(),1/60);
  assert.ok(f.onFoot&&w.isPlanetFlight(f));return f;
}
test('Terre en vol libre, prise WGS84, seuil de 1,95 m, interruption et stockage atomique de l’équipement',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null}});
  try{
    const f=land(),p=w.flightOwner(w.HUNTERS[0].id,true),k=p.mask;
    assert.ok(!w.terrestrialOrder({...f,deck:'train'},k,true).ok);
    assert.ok(!w.terrestrialOrder({...f,deck:'tunnel'},k,true).ok);
    assert.ok(w.terrestrialOrder(f,k,true).ok);
    w.terrestrialTick(f,k,.05);
    assert.ok(w.saveFlight(f,undefined,p));
    let backup;
    const record=w.restoreFlight(undefined,v=>{backup=w.localOwner(v);});
    assert.deepEqual(backup,p);assert.deepEqual(record,f);
    for(let i=0;i<115;i++)w.terrestrialTick(record,backup.mask,1/60);
    assert.equal(record.mask,false);assert.equal(backup.mask.unit.location,'ground');
    assert.ok(Math.abs(w.inverseGeo(f,backup.mask.anchor).metres-.82)<.002);
    assert.ok(w.terrestrialOrder(record,backup.mask).ok);
    const far=w.advanceGeo(backup.mask.anchor,1,3.8);
    const lost={...record,...far,altitude:w.surfaceHeight(far.lat,far.lon)};
    w.terrestrialTick(lost,backup.mask,.53);
    assert.equal(backup.mask.unit.location,'ground');assert.equal(backup.mask.unit.operation,null);
    assert.ok(w.terrestrialOrder(record,backup.mask).ok);
    w.terrestrialTick(record,backup.mask,.98);
    assert.equal(backup.mask.unit.location,'stowed');assert.equal(backup.mask.anchor,null);
    assert.ok(w.terrestrialOrder(record,backup.mask).ok);
    w.terrestrialTick(record,backup.mask,2);
    assert.ok(record.mask&&w.saveFlight(record,undefined,backup));
    assert.deepEqual(w.restoreFlight(undefined,v=>assert.deepEqual(w.localOwner(v),backup)),record);
    assert.ok(k.unit.operation);
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  }
});

test('arsenal D, toutes les associations compatibles restent portables sur leur morphologie',()=>{
  let fitted=0,masks=0,suits=0;
  assert.equal(w.collection.length,15);
  for(const h of w.HUNTERS){
    const p=survivor(at,h.id),base=roundtrip(p);
    const plates=w.shellsFor(h),armours=w.armoursFor(h);
    masks+=plates.length;suits+=armours.length;
    for(const v of w.HUNTERS){
      const native= v.id===h.id;
      const available=!!v.suit.regalia&&!native;
      assert.equal(w.validFit({...w.nativeFit(),plate:v.id},h),available&&!!v.mask&&h.crown===v.crown);
      assert.equal(w.validFit({...w.nativeFit(),armour:v.id},h),available&&!!h.suit.four===!!v.suit.four);
    }
    for(const plate of [undefined,...plates])for(const armour of [undefined,...armours]){
      const f={...w.nativeFit(),plate:plate?.id??'',armour:armour?.id??''};
      assert.ok(w.validFit(f,h));fitted++;
      assert.equal(w.validFit({...f,pack:'lens'},h),w.packable(armour??h));
      const d=w.dressView(p,f),look=w.tailored(h,d);
      assert.deepEqual(look,{...h,mask:(plate??h).mask,suit:(armour??h).suit});
      assert.equal(look.height,h.height);
      assert.deepEqual(p,base);
    }
  }
  assert.deepEqual([masks,suits,fitted],[162,540,3103]);
});

test('la forge protège le devis, l’usure indépendante et les données de la sauvegarde',()=>{
  const s=w.createSpeeState(),p=s.survivor=survivor(at),m=p.mask;
  m.unit.condition=26;
  const fit={...w.nativeFit(),armour:'half-machine',plate:'woodland-envoy',alloy:'spring'};
  const order={fit,revision:p.revision},before=roundtrip(p);
  for(const where of ['field','ship-medbay'])assert.equal(w.tailor(p,order,where).ok,false);
  for(const change of [{plate:'__proto__'},{alloy:'constructor'},{plate:[]},{armour:'',pack:'lens'},{armour:'unknown'},{boost:2}])
    assert.equal(w.tailor(p,{fit:{...fit,...change},revision:p.revision},'forge').ok,false);
  assert.deepEqual(p,before);
  assert.ok(w.tailor(p,order,'forge').ok);
  assert.ok(w.isSpeeState(s));assert.equal(m.unit.condition,100);m.unit.condition=17;
  assert.equal(w.tailor(p,{...order,fit:w.nativeFit()},'clan-lodge').ok,false);
  assert.equal(m.locker.length,1);assert.equal(m.locker[0].condition,26);
  const loaded=roundtrip(s);
  assert.ok(w.isSpeeState(loaded));
  const q=loaded.survivor;
  q.dress.plate='';assert.ok(!w.isSpeeState(loaded));q.dress.plate=fit.plate;
  q.mask.locker.push({...q.mask.locker[0]});assert.ok(!w.isSpeeState(loaded));q.mask.locker.pop();
  assert.ok(w.tailor(q,{fit:w.nativeFit(),revision:q.revision},'clan-lodge').ok);
  assert.equal(q.dress,undefined);assert.equal(q.mask.unit.condition,26);
  assert.ok(w.tailor(q,{fit,revision:q.revision},'forge').ok);
  assert.equal(q.mask.unit.condition,17);
  assert.ok(operate(q.mask,{...env,drop:point},'drop').accepted);
  const check=roundtrip(q);
  assert.equal(w.tailor(q,{fit:w.nativeFit(),revision:q.revision},'forge').ok,false);
  assert.deepEqual(q,check);
  const owner=new w.HunterSession(null);owner.bind(q);
  assert.ok(!owner.choose('plains'));
  assert.ok(w.isSpeeState(loaded));
});

test('maillage allégé, proximité du centre, doublons, joints, matières et coordonnées hors tableau',()=>{
  const g=new w.BufferGeometry(),put=(key,n,data)=>g.setAttribute(key,new w.Float32BufferAttribute(data,n));
  put('position',3,[0,0,0,.9,0,0,.4,0,0, 0,1,0,0,0,1,0,0,0,0,0,0,2048,0,0,-2048,0,0]);
  put('normal',3,Array.from({length:9},()=>[0,1,0]).flat());
  put('skinIndex',1,[0,0,0,0,0,1,0,0,0]);
  put('coat',2,Array.from({length:9},(_,i)=>[0,i===6?.21:0]).flat());
  g.setIndex([0,3,4,0,1,2,2,5,6,0,7,8]);
  const c=w.coarser(g,1);
  assert.deepEqual([...c.index.array],[2,3,4,2,5,6,2,7,8]);
  assert.equal(c,w.coarser(g,1));
  assert.equal(c.attributes.position,g.attributes.position);
  g.dispose();assert.notEqual(c,w.coarser(g,1));
});

test('37 corps équipés et six sites, au contact, à onze et à quarante-cinq mètres',()=>{
  const g=w.yautja();
  const finishes=['clan-forged','bionic-hunter','field-repair','relic','optic-replacement','clan-sensor'];
  for(const [i,h] of w.HUNTERS.entries()){
    const p=survivor(at,h.id),plates=w.shellsFor(h),suits=w.armoursFor(h);
    const plate=plates[(i*7+1)%plates.length],armour=suits[(i*11+3)%suits.length];
    const fit={plate:plate?.id||'',armour:armour.id,pack:w.packable(armour)?'mantle':'native',alloy:'spring'};
    assert.ok(w.tailor(p,{fit,revision:0},'forge').ok);
    for(const [j,target] of socketList.entries())
      assert.ok(intervene(p,{target,type:'finish',finish:finishes[j],revision:p.revision},'forge',at).ok);
    assert.ok(validSurvivor(roundtrip(p)));
    const d=w.dressView(p);
    assert.equal(w.dressView(p),d);
    assert.equal(d.limbs.length,6);
    assert.ok(w.become(g,p.hunter,d));assert.ok(!w.become(g,p.hunter,d));
    assert.equal(w.masks(g),!!(plate??h).mask);
    assert.equal(g.userData.plate,(plate??h).mask);
    assert.ok(Math.abs(g.scale.x*2.2-h.height)<1e-6);
    const joints=g.userData.implants;
    for(const pivot of ['neck','shoulder-1','shoulder1','elbow-1','elbow1','hip-1','hip1','knee-1','knee1'])
      assert.ok(joints.includes(pivot),h.id+' '+pivot);
    for(const [level,metres] of [1,11,45].entries()){
      w.focus(g.userData.live,metres);assert.equal(g.userData.live.level,level);
      for(const off of [0,1]){
        w.unmask(g,off);
        let draws=0,triangles=0;
        g.traverseVisible(o=>{
          if(!o.isMesh)return;
          draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
        });
        assert.ok(draws<=40&&triangles<[280000,120000,70000][level],h.id+' '+metres+' m '+draws+' appels '+triangles);
      }
    }
    w.focus(g.userData.live,1);assert.equal(g.userData.live.level,0);
  }
});

function sortie(site=w.VERDANT){
  const m=w.createTerrain(site),s=Object.assign(w.createSpeeState(),{siteId:site.id,phase:'foot',visited:true,
    player:{x:0,z:13,y:m.floor(0,13)},yaw:-Math.PI,pitch:-.74});
  const p=s.survivor=survivor(at);
  const wait=()=>{
    for(let i=0;i<130&&p.mask.unit.operation;i++){
      w.step(s,w.neutral(),m);
      assert.ok(validSurvivor(roundtrip(p)));
    }
    assert.equal(p.mask.unit.operation,null);
  };
  return {m,s,p,wait};
}

test('la mission locale et la marche mondiale partagent un masque posé à sa position WGS84',()=>{
  const {s,m,p,wait}=sortie(w.SITES.find(t=>t.id==='monaco'));
  s.cloak=s.thermal=true;
  assert.ok(w.sortieOrder(s,m,true).ok);
  w.act(s,'recall',m);assert.equal(s.phase,'foot');
  wait();assert.ok(w.isSpeeState(s));assert.ok(!s.mask&&!s.thermal&&!s.cloak&&!s.tracker);
  w.act(s,'cloak',m);w.act(s,'thermal',m);assert.ok(!s.cloak&&!s.thermal);
  const k=roundtrip(p.mask),a=k.anchor,q=w.droppedAt(m,a);
  assert.ok(Math.abs(Math.hypot(q.x-s.player.x,q.z-s.player.z)-.82)<.001);
  assert.ok(Math.abs(Math.abs(q.yaw)-Math.PI)<.001);
  assert.equal(q.y,m.floor(q.x,q.z));
  const f=w.newFlight(a,jd);
  Object.assign(f,{lat:a.lat,lon:a.lon,onFoot:true,altitude:w.surfaceHeight(a.lat,a.lon),speed:0,auto:false});
  assert.equal(w.terrestrial(f,k).nearby.distance,0);
  assert.ok(w.terrestrialOrder(f,k).ok);
  w.terrestrialTick(f,k,1.3);
  assert.equal(k.unit.location,'stowed');
  assert.equal(p.mask.unit.location,'ground');
  w.act(s,'mask',m);wait();
  assert.equal(p.mask.unit.location,'stowed');
  w.act(s,'mask',m);wait();
  assert.ok(s.mask&&w.isSpeeState(s));
});

test('la carte fictive et le globe restent distincts, mur et saut empêchent la récupération',()=>{
  const {s,m,p,wait}=sortie();
  assert.ok(w.sortieOrder(s,m,true).ok);wait();
  const a=p.mask.anchor;assert.equal(a.practice,true);
  assert.equal(w.terrestrial({lat:a.lat,lon:a.lon,onFoot:true},p.mask).nearby,undefined);
  assert.equal(w.droppedAt({...m,site:{...m.site,fictional:false}},a),undefined);
  assert.ok(!w.sortieOrder(s,{...m,blocked:()=>true}).ok);
  s.vertical=2;assert.ok(!w.sortieOrder(s,m).ok);s.vertical=0;
  assert.ok(w.sortieOrder(s,m).ok);
  s.player.x+=4;wait();assert.equal(p.mask.unit.location,'ground');
  assert.ok(w.isSpeeState(s));
  assert.equal(w.sortieInfo(s,m).near.blocked,false);
  const k=roundtrip(p.mask);k.anchor.lat=53;assert.ok(!validMaskKit(k,p.hunter));
});

test('un ancien slot local migre depuis le profil historique, jamais depuis la partie voisine',()=>{
  const h=new w.ExoHuntSession(null),owner=new w.HunterSession(null),bag=new w.ExoGearSession(null);
  bag.register.bag.crystal=2;owner.choose('plains');
  const first=w.createSpeeState(),a=w.bindSurvivor(first,h,bag,owner,true);
  assert.equal(a.hunter,'plains');assert.equal(a.gear.bag.crystal,2);
  bag.register.bag.crystal=5;owner.choose('jungle');
  h.body.hurt('hit',43,32,'rightLeg');
  const previous=w.createSpeeState();previous.mask=false;
  const b=w.bindSurvivor(previous,h,bag,owner,true);
  assert.equal(b.hunter,'plains');assert.equal(b.gear.bag.crystal,2);
  assert.equal(b.mask.unit.location,'stowed');
  assert.equal(b.body.wounds.length,0);
  const imported=w.createSpeeState(),c=w.bindSurvivor(imported,h,bag,owner);
  assert.equal(c.hunter,'jungle');assert.equal(c.gear.bag.crystal,0);
  assert.ok(w.isSpeeState(first));assert.ok(w.isSpeeState(previous));assert.ok(w.isSpeeState(imported));
});

test('un serment fait vraiment descendre le masque à la ceinture, la remise constitue un manquement',()=>{
  const {p,k,log,tick,hunter}=outing();
  const oath=(grip=hands)=>w.swearBare(p,hunter,log,grip);
  assert.ok(w.raisedUnderOath(p));
  assert.ok(!oath({...hands,busy:true}).ok);
  assert.equal(k.unit.operation,null);
  hunter.hunt.cloaked=true;hunter.vision='current';
  assert.ok(oath().ok);
  assert.equal(hunter.vision,'bare');assert.ok(!hunter.hunt.cloaked);
  assert.ok(!w.raisedUnderOath(p));assert.equal(k.unit.operation.kind,'remove');
  assert.ok(!oath().ok);
  for(let i=0;i<130;i++){tick();assert.ok(!w.raisedUnderOath(p));}
  assert.equal(k.unit.location,'stowed');assert.ok(hunter.presence.faceless);
  assert.ok(oath().ok);assert.equal(k.unit.operation,null);
  assert.ok(w.gesture(p,hunter,log,hands,false).ok);assert.ok(w.raisedUnderOath(p));
  for(let i=0;i<130;i++)tick();
  assert.ok(w.gesture(p,hunter,log,hands,true).ok);
  for(let i=0;i<130;i++)tick();
  const anchor=k.anchor;assert.ok(anchor);
  assert.ok(oath().ok);assert.equal(k.anchor,anchor);assert.equal(k.unit.operation,null);
  assert.ok(!w.raisedUnderOath(p));
});
