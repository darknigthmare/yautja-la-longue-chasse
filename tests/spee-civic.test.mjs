import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './civicDoors';
    export * from './civicCast';
    export * from './StreetCamera';
    export * from './civicHospitality';
    export {setting,raiseCup} from './civicCup';
    export {residentBody,civilHeight,setAttributePose} from './civicCostumes';
    export {HOMEWORLD_CIVILIAN_ROLES_V72 as roles} from '../systems/homeworldIdentityV72';
    export {HOMEWORLD_CNTLIP_HOSTS_V77 as hosts} from '../systems/homeworldCntlipPhysicalV77';
    export {animateHunter} from './models';
    export * from './civicWalk';
    export * from './civicInquiry';
    export {CivicSession} from './CivicSession';
    export {roomLayout} from './civicFixtures';
    export {chamberArt,displayed} from './civicStone';
    export {chamberCamera} from './civicCamera';
    export {gateWidth,gateHeight,CitySeals} from './CivicGates';
    export {HOMEWORLD_INTERIORS_V64} from '../systems/homeworldInteriorsV64';
    export {HOME,HOME_ID} from './exoHome';
    export {countryOf} from './exoReserve';
    export {homeLog,leaveHall,returnToHall} from './reserveDrop';
    export {makeTerrain} from './exoTerrain';
    export {starLanding} from './starflight';
    export {createSpeeStore} from './storage';
    export {createSpeeState,isSpeeState,step,act,neutral} from './simulation';
    export {Group,Vector3} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-civic.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {HOME,HOME_ID,cityDoors,doorHere,byDoor,byService,citySpot,METRE,step,act,neutral,walkable,
  enterRoom,leaveRoom,focusRoom,validCivic,contact,civicCase,standing,isSpeeState}=w;
const base=w.createSpeeState(),log=w.homeLog({lat:2,lon:2},2461398.5),k=w.countryOf(HOME.body);
w.leaveHall(base,log);
const land=w.makeTerrain(w.starLanding(log.interstellar),undefined,HOME_ID),context=standing(2,7);
const threshold=(s,d)=>{
  assert.ok(!s.civic?.inside);
  const e=s.space.exo;Object.assign(e,k.point(d.x,d.z));e.floor=land.footing(e);
  assert.equal(doorHere(s.space)?.id,d.id);assert.ok(isSpeeState(s));return e;
};
test('Cité · les silhouettes attendues au seuil sont préparées autour du marcheur, même de dos',()=>{
  const casts=(p,way)=>{
    const seen=new Set();
    w.approaching(p,way,(role,cost)=>{assert.ok(Number.isFinite(cost));seen.add(role);});
    return seen;
  };
  let total=0;
  for(const d of cityDoors){
    const visible=new Set(w.roomLayout(d.room).people.map(p=>w.roleOf(p.id,p.role)));
    total+=visible.size;
    assert.deepEqual(casts(d),visible);
    const far={x:d.x+57,z:d.z};
    const warm=casts(far,d.id);
    for(const role of visible)assert.ok(warm.has(role),d.id+' '+role);
    assert.equal(casts({x:d.x+2200,z:d.z},d.id).size,0);
  }
  assert.equal(total,17);
});
test('Cité · le recul au départ des 43 portes s’arrête devant le linteau, même en diagonale',()=>{
  let covered=0;
  assert.equal(cityDoors.length,43);
  for(const d of cityDoors){
    for(const turn of [-1.23,0,.03,.85,2.4]){
      const viewer=new w.StreetCamera(),yaw=d.angle+turn;
      const back=(a,b)=>new w.Vector3(-Math.sin(yaw)*a+Math.cos(yaw)*b,2.4,Math.cos(yaw)*a+Math.sin(yaw)*b);
      for(const side of [1,-1]){
        const v=back(4.7,1.55*side);
        const limit=w.streetLimit(d,v,turn,0);
        assert.ok(limit>0&&limit<.14,d.id+'/'+turn+'/'+limit);
        assert.equal(viewer.clip(d,v,turn,0,1/60),true);
        assert.deepEqual(v.toArray(),[0,1.88,0]);
        covered++;
      }
      assert.equal(w.streetLimit(d,back(-4.7,.3),turn,0),1,d.id);
      assert.equal(w.streetLimit(d,back(5,0),turn,7),1);
      const outside={x:d.x+Math.sin(d.angle)*12,z:d.z-Math.cos(d.angle)*12};
      let older=0;
      for(let j=0;j<90;j++){
        const c=back(4.7,0);
        viewer.clip(outside,c,turn,0,1/60);
        const reach=Math.hypot(c.x,c.z);
        assert.ok(reach>=older-1e-8,d.id);older=reach;
      }
      assert.ok(older>4.69,d.id);
    }
  }
  assert.equal(covered,430);
  const d=byDoor.get('market-armory'),c=Math.cos(d.angle),s=Math.sin(d.angle);
  const p={x:d.x-5*c,z:d.z-5*s},diag=new w.Vector3(10*c-.96*s,1.82,10*s+.96*c);
  const t=w.streetLimit(p,diag,0,0);
  assert.ok(t>.2&&t<.8);
});
const pathCache=new Map();
function paths(d){
  const before=pathCache.get(d.id);if(before)return before;
  // Search from the actual spawn on the unprojected 5-unit (11.5 cm) grid.
  const r=d.room,cell=5,n=1+Math.ceil(r.width/cell),off=r.spawn.x%cell,north=r.spawn.y%cell;
  const prev=new Map(),start=Math.floor(r.spawn.y/cell)*n+Math.floor(r.spawn.x/cell);
  const pose=i=>({room:d.id,x:(off+(i%n)*cell)*METRE,z:(north+Math.floor(i/n)*cell)*METRE,yaw:0,pitch:0});
  const queue=[start];prev.set(start,null);
  const meal=!!w.tableFor(r),wanted=new Set(['exit',...(meal?['table']:[]),...r.points.map(p=>p.pointId)]);
  const proof={};let i=0;
  while(i<queue.length&&wanted.size){
    const at=queue[i++],p=pose(at),t=focusRoom(p),id=t?.kind==='exit'?'exit':t?.pointId??(meal&&w.tableAt(p)?'table':undefined);
    if(id&&wanted.has(id)){
      const way=[];for(let j=at;j!==null;j=prev.get(j))way.push(pose(j));
      proof[id]=way.reverse();wanted.delete(id);
    }
    for(const next of [at-1,at+1,at-n,at+n]){
      if(prev.has(next))continue;
      const q=pose(next);
      // The grid must also pass the exact intervening substeps of the motor.
      if(!walkable(r,q.x,q.z)||[1/3,2/3].some(u=>!walkable(r,p.x+(q.x-p.x)*u,p.z+(q.z-p.z)*u)))continue;
      prev.set(next,at);queue.push(next);
    }
  }
  assert.equal(wanted.size,0,d.id+' — '+[...wanted]);pathCache.set(d.id,proof);return proof;
}
function speak(s,id){
  const d=byService.get(id);threshold(s,d);
  assert.ok(enterRoom(s,d.id));Object.assign(s.civic.inside,paths(d)[id].at(-1));
  assert.equal(w.pointHere(s.civic),id);
  return contact(s.civic,id,context);
}
function depart(s){
  const d=byDoor.get(s.civic.inside.room);
  Object.assign(s.civic.inside,paths(d).exit.at(-1));assert.ok(leaveRoom(s));
  assert.ok(isSpeeState(s));return s;
}
test('Cité · les 43 entrées se rejoignent depuis le quai à pied sur le relief à 1 m',()=>{
  assert.equal(cityDoors.length,43);assert.equal(cityDoors.filter(d=>d.domestic).length,24);
  assert.equal(byDoor.size,w.HOMEWORLD_INTERIORS_V64.length);assert.equal(byService.size,15);
  assert.ok(Math.abs(w.gateWidth-1.84)<1e-10);assert.ok(w.gateHeight>=3.3);
  const start=citySpot(log),stride=1240,base=620,ground=new Float32Array(stride*stride).fill(NaN);
  const cost=new Uint32Array(ground.length),queue=new Int32Array(ground.length);
  const xy=(x,z)=>Math.round(x+base)+stride*Math.round(z+base);
  const floor=i=>Number.isFinite(ground[i])?ground[i]:ground[i]=k.floor(i%stride-base,(i/stride|0)-base);
  let head=0,tail=0;queue[tail++]=xy(start.x,start.z);cost[queue[0]]=1;
  while(head<tail){
    const i=queue[head++];if(i<stride||i>=ground.length-stride||i%stride===0||i%stride===stride-1)continue;
    const old=floor(i);
    for(const j of [i-stride,i+stride,i+1,i-1]){
      if(cost[j]!==0||Math.abs(old-floor(j))>.65)continue;
      cost[j]=cost[i]+1;queue[tail++]=j;
    }
  }
  for(const d of cityDoors){
    assert.ok(cost[xy(d.x,d.z)],d.id);
    assert.ok(d.rise>w.gateHeight,d.id);
    const v={x:d.front.x-Math.sin(d.angle),z:d.front.z+Math.cos(d.angle)};
    assert.ok(!w.approach(d,v));
  }
});
test('Cité · on entre par le seuil courant et on revient exactement au même endroit',()=>{
  const s=structuredClone(base);
  for(const d of cityDoors){
    const e=threshold(s,d),before=structuredClone(e);
    assert.equal(enterRoom(s,d.id==='clan-lodge'?'pit-gate':'clan-lodge'),false);
    assert.ok(enterRoom(s,d.id));assert.equal(enterRoom(s,d.id),false);
    assert.ok(validCivic(s,s.civic));assert.equal(leaveRoom(s),false);
    assert.ok(isSpeeState(s));assert.equal(Object.keys(paths(d)).length,d.room.points.length+1+Number(!!w.tableFor(d.room)));
    depart(s);assert.deepEqual([e.lat,e.lon,e.floor],[before.lat,before.lon,before.floor]);
    assert.ok(Math.abs(Math.cos(e.heading-d.angle)-1)<1e-10);
  }
  assert.equal(s.civic.rooms.length,43);assert.equal(s.civic.proof,0);assert.deepEqual(s.civic.greetings,[]);
  assert.equal(s.civic.audience,undefined);
});
test('Cité · les 62 trajets intérieurs se parcourent en marchant, y compris au retour',()=>{
  let walked=0;
  for(const d of cityDoors){
    for(const path of Object.values(paths(d))){
      const p=structuredClone(path[0]),v=neutral();
      function advance(q){
        const delta=Math.hypot(q.x-p.x,q.z-p.z);
        v.forward=(p.z-q.z)/delta;v.right=(q.x-p.x)/delta;
        const got=w.chamberStep(p,v,{yaw:0,pitch:0},delta/2.55);
        assert.ok(Math.abs(got-delta)<1e-8,d.id+' · '+q.x+' / '+q.z+' · '+got);
      }
      for(const q of path.slice(1))advance(q);
      for(const q of path.slice(0,-1).reverse())advance(q);
      walked++;
    }
  }
  assert.equal(walked,62);
});
test('Cité · horloges, propriété du seuil, vitesse et blocage contre la cloison à la course',()=>{
  const s=structuredClone(base),d=byDoor.get('dock-control'),e=threshold(s,d);
  enterRoom(s,d.id);
  const a=structuredClone(s),inside=s.civic.inside,u={...neutral(),forward:1,sprint:true};
  const t=s.space.interstellar.time;
  for(let i=0;i<180;i++){
    const old=inside.z;step(s,u);
    assert.ok(old>=inside.z&&old-inside.z<.079);
    assert.ok(walkable(d.room,inside.x,inside.z));
  }
  assert.ok(Math.abs(s.time-a.time-3)<1e-8);assert.ok(Math.abs(s.physical-a.physical-3)<1e-8);
  assert.ok(Math.abs(s.space.interstellar.time-t-3)<1e-4);
  assert.ok(inside.z<a.civic.inside.z&&inside.z>.43);
  act(s,'back');act(s,'interact');
  assert.equal(s.civic.inside,inside);
  assert.equal(e.lat,a.space.exo.lat);assert.equal(e.lon,a.space.exo.lon);
  assert.equal(e.heading,a.space.exo.heading);
  assert.ok(isSpeeState(s));
});
test('Cité · les trois preuves sont ordonnées, la justice ne connaît pas les clics à distance',()=>{
  const s=structuredClone(base);
  assert.ok(!speak(s,'witness-point').decide);assert.equal(s.civic.proof,0);
  assert.equal(contact(s.civic,'witness-point',context,'protect'),undefined);
  assert.equal(contact(s.civic,'audience-point',context),undefined);
  assert.equal(s.civic.audience,undefined);depart(s);
  assert.ok(speak(s,'memory-register-point'));depart(s);
  assert.equal(s.civic.proof,0);
  assert.ok(speak(s,'audience-point'));assert.equal(s.civic.audience,undefined);depart(s);
  assert.equal(s.civic.greetings.length,3);
  assert.equal(w.lead(s.civic).door,'dock-control');
  assert.ok(speak(s,'suspect-trophy-point'));assert.equal(s.civic.proof,1);depart(s);
  assert.ok(!speak(s,'witness-point').decide);assert.equal(s.civic.proof,1);depart(s);
  assert.equal(s.civic.greetings.length,3);
});
test('Cité · trois issues exclusives et effets de faction uniques avant et après sauvegarde',async()=>{
  for(const [choice,delta] of [['protect',{'exile-network':3,'throne-court':-1}],
    ['restitution',{'first-blood-houses':3,'exile-network':-1}],['investigate',{'throne-court':2,'star-navigators':1}]]){
    const s=structuredClone(base),session=new w.CivicSession(),slot=w.createSpeeStore('clans-'+choice);
    assert.ok(speak(s,'suspect-trophy-point'));depart(s);assert.ok(speak(s,'memory-register-point'));depart(s);
    assert.equal(s.civic.proof,2);assert.ok(speak(s,'witness-point').decide);
    const before=civicCase(s.civic).relations;
    assert.equal(session.order(s,{do:'witness',choice},context),false);
    assert.ok(session.order(s,{do:'act'},context));
    assert.ok(session.order(s,{do:'witness',choice},context));
    const after=civicCase(s.civic).relations;
    for(const id of Object.keys(before))assert.equal(after[id]-before[id],delta[id]??0);
    assert.equal(session.order(s,{do:'witness',choice:'investigate'},context),false);
    assert.equal(s.civic.choice,choice);session.close();depart(s);
    assert.equal(w.lead(s.civic).door,'throne-audience');
    const words=speak(s,'audience-point');
    assert.equal(s.civic.audience,w.outcomes[choice]);assert.ok(words.lines.some(t=>t.includes('Elite')));
    const final=civicCase(s.civic).relations,copy=(await slot.previewImport(await slot.exportSave(s))).state;
    assert.deepEqual(copy.civic,s.civic);assert.equal(w.lead(s.civic),undefined);
    assert.ok(contact(copy.civic,'audience-point',context));depart(copy);
    assert.deepEqual(civicCase(copy.civic).relations,final);
    assert.ok(!speak(copy,'witness-point').decide);assert.equal(contact(copy.civic,'witness-point',context,'protect'),undefined);
    assert.deepEqual(civicCase(copy.civic).relations,final);
  }
});
test('Cité · les services demandent le bon intervenant et une conversation, le plan ne téléporte personne',()=>{
  const s=structuredClone(base),session=new w.CivicSession();
  const ship=structuredClone(s.space.exo);
  assert.ok(session.order(s,{do:'guide'},context));assert.equal(session.map.streets.length,43);
  assert.equal(session.order(s,{do:'way',id:'__proto__'},context),false);
  assert.ok(session.order(s,{do:'way',id:'deep-forge'},context));
  assert.deepEqual(s.space.exo,ship);assert.equal(s.civic.way,'deep-forge');assert.deepEqual(s.civic.rooms,[]);
  for(const [id,d]of byService){
    threshold(s,d);assert.ok(session.enter(s));if(id==='forge-service')assert.equal(s.civic.way,undefined);
    assert.equal(session.order(s,{do:'service',point:id},context),false);
    Object.assign(s.civic.inside,paths(d)[id].at(-1));
    assert.equal(session.order(s,{do:'act'},context),true);assert.equal(session.speech.point,id);
    if(id==='trophy-service')assert.ok(session.speech.lines.some(t=>t.includes('7 prise')));
    if(Object.hasOwn(w.civicServices,id)){
      assert.equal(session.order(s,{do:'service',point:id==='forge-service'?'medbay-service':'forge-service'},context),false);
      assert.equal(session.order(s,{do:'service',point:id},context),id);
      assert.equal(session.order(s,{do:'service',point:id},context),false);
    }
    session.close();depart(s);
  }
  assert.equal(s.civic.greetings.length,12);assert.ok(isSpeeState(s));
  assert.equal(Object.values(civicCase(s.civic).relations).reduce((a,b)=>a+b,0),12);
});
test('Cité · un import interdit toute salle sans seuil, portes inconnues, doublons et choix sans preuve',()=>{
  const s=structuredClone(base);speak(s,'dock-officer-point');
  assert.ok(isSpeeState(s));
  for(const change of [
    b=>b.rooms.push('dock-control'),b=>b.greetings.push(b.greetings[0]),b=>b.inside.x=-1,b=>b.inside.yaw=Infinity,
    b=>b.inside.room='market-armory',b=>b.way='unknown',b=>b.proof=3,b=>b.choice='protect',b=>b.audience='protected-witness',
    b=>b.relations={},b=>b.rooms=null,b=>b.greetings=['medbay-service'],b=>b.inside={room:'dock-control',x:10,z:3},
    b=>b.inside=null,b=>b.greetings.push('suspect-trophy-point'),b=>b.proof=-1,b=>b.rooms.push({}),
  ]){
    const copy=structuredClone(s);change(copy.civic);assert.equal(isSpeeState(copy),false,String(change));
  }
  const drift=structuredClone(s);Object.assign(drift.space.exo,k.point(0,0));assert.equal(isSpeeState(drift),false);
  w.returnToHall(s);assert.equal(s.civic.inside,undefined);assert.ok(isSpeeState(s));
});
test('Cité · six lots de salle, deux pour les seuils, volumes finis et caméra sans franchissement de mur',()=>{
  const city=new w.Group();new w.CitySeals(city,()=>0);
  const seals=city.children.filter(g=>g.isInstancedMesh);
  assert.equal(seals.length,2);assert.ok(seals.every(g=>g.count===43));
  let count=0,people=0;
  for(const d of cityDoors){
    const r=d.room,layout=w.roomLayout(r);count+=layout.objects.length;people+=layout.people.length;
    const art=w.chamberArt(r,[]);let calls=0,triangles=0;
    art.traverse(n=>{
      if(!n.isMesh)return;
      calls++;
      const g=n.geometry;
      g.computeBoundingSphere();assert.ok(Number.isFinite(g.boundingSphere.radius));
      triangles+=(g.index??g.attributes.position).count/3;
      g.dispose();n.material.dispose();
    });
    assert.ok(calls<=6&&triangles<65000,d.id+' '+triangles);
    for(let i=0;i<16;i++){
      const p=paths(d).exit[0],angle=i*Math.PI/8,yaw=w.turn(angle);
      for(const pitch of [-1,0,1]){
        const v=w.chamberCamera({...p,yaw,pitch},r,true,2.3,.51);
        assert.ok(v.x>0&&v.z>0&&v.x<r.width*METRE&&v.z<r.depth*METRE,d.id);
        assert.ok(v.y>.2);for(const q of layout.objects.filter(q=>q.kind==='wall')){
          assert.ok(v.x<=q.left*METRE||v.x>=q.right*METRE||v.z<=q.top*METRE||v.z>=q.bottom*METRE||v.y>3.37);
        }
      }
    }
  }
  assert.equal(count,455);assert.equal(people,27);
  const collection=Array.from({length:16},(_,tick)=>({tick,takenJd:tick===15?null:2461001,value:tick}));
  assert.equal(w.displayed([]).length,0);assert.deepEqual(w.displayed(collection).map(t=>t.tick),[14,13,12,11,10,9,8,7]);
});

function seat(s,host,rank=context){
  const session=new w.CivicSession(),d=byDoor.get(host.buildingId);
  threshold(s,d);assert.ok(session.enter(s));
  assert.equal(w.cup(s,rank,{site:host.siteId,order:'invite',revision:0}),undefined);
  Object.assign(s.civic.inside,paths(d).table.at(-1));
  assert.equal(w.tableAt(s.civic.inside).host.id,host.id);
  const a=host.approach;
  Object.assign(s.civic.inside,{x:a.x*METRE,z:a.y*METRE});
  assert.equal(session.read(s).hall.at.id,'table');assert.ok(isSpeeState(s));
  assert.ok(session.order(s,{do:'act'},rank));assert.ok(session.stopped);
  assert.equal(session.meal.who,host.name);
  return session;
}
const command=(session,s,order,rank=context)=>session.order(s,{do:'cup',request:{site:session.meal.site,revision:session.meal.revision,order}},rank);
function pour(session,s){
  for(let i=0;i<11;i++)assert.equal(session.serving(s,context,.25),false);
  assert.equal(session.serving(s,context,.249),false);
  assert.equal(session.meal.elapsed,2999);assert.equal(session.serving(s,context,.001),true);
  assert.equal(session.meal.elapsed,undefined);assert.ok(isSpeeState(s));
}
test('C’ntlip · 4 tables, récit selon le rang, 16 portions et révision du dialogue',()=>{
  const s=structuredClone(base),young=standing(0,0);
  const denied=seat(s,w.hosts[3]);
  assert.ok(!denied.meal.safe);command(denied,s,'invite');
  assert.equal(s.civic.meal,undefined);denied.close();depart(s);
  for(const id of w.evidencePoints){
    speak(s,id);if(id==='witness-point')contact(s.civic,id,context,'protect');
    depart(s);
  }
  speak(s,'audience-point');depart(s);
  const ship=structuredClone(s.space.interstellar),relations=civicCase(s.civic).relations,physical=s.physical,time=s.time;
  for(const host of w.hosts){
    const session=seat(s,host);
    assert.ok(session.meal.safe);assert.ok(!session.meal.invited);
    const stale={site:host.siteId,revision:session.meal.revision,order:'invite'};
    assert.ok(command(session,s,'listen'));assert.equal(session.meal.stock,0);
    assert.ok(command(session,s,'invite'));assert.equal(session.meal.stock,4);
    assert.equal(session.order(s,{do:'cup',request:stale},context),false);
    if(host.siteId==='council-gathering')assert.equal(command(session,s,'story',young),false);
    assert.ok(command(session,s,'story'));assert.equal(session.meal.stock,3);
    assert.equal(command(session,s,'taste'),false);assert.equal(session.order(s,{do:'guide'},context),false);
    pour(session,s);assert.ok(session.meal.friend);assert.equal(command(session,s,'story'),false);
    for(let i=2;i<=4;i++){
      assert.ok(command(session,s,'taste'));pour(session,s);
      assert.equal(session.meal.stock,4-i);assert.equal(session.meal.strength,i%4);
      if(i===3){
        assert.equal(w.warmth(s,true).movementMultiplier,.94);
        assert.equal(w.warmth(s,true).peripheralOpacity,0);
        assert.equal(w.warmth(s,false).peripheralOpacity,.12);
      }
    }
    assert.ok(isSpeeState(s));session.close();depart(s);
    const again=seat(s,host);
    command(again,s,'invite');assert.equal(again.meal.stock,0);
    command(again,s,'taste');assert.equal(again.meal.elapsed,undefined);
    assert.ok(again.meal.friend);again.close();depart(s);
  }
  assert.equal(s.civic.meal.state.totalServings,16);
  const list=w.hospitalityRecords(s.civic);assert.equal(new Set(list.memories.map(t=>t.id)).size,4);
  assert.equal(list.hours,8);assert.equal(s.physical-physical,28800);assert.equal(s.time,time);
  assert.equal(s.space.interstellar.time-ship.time,28800);
  assert.deepEqual(civicCase(s.civic).relations,relations);assert.ok(isSpeeState(s));
});
test('C’ntlip · reprise à 510 ms, mouvement hors table refusé, abandon, reprise et repos',async()=>{
  const s=structuredClone(base),host=w.hosts[1],session=seat(s,host);
  const slot=w.createSpeeStore('geste');
  command(session,s,'invite');command(session,s,'story');
  for(let i=0;i<3;i++)session.serving(s,context,.17);
  for(const change of [
    b=>b.meal.state.pending.elapsedMs=-1,b=>b.meal.state.pending.elapsedMs=3000,
    b=>b.meal.stock['market-halt']++,b=>b.meal.state.pending.siteId='clan-common',
    b=>delete b.inside,b=>Object.assign(b.inside,paths(byDoor.get(host.buildingId)).exit.at(-1)),
    b=>b.meal.state.worldElapsedMs=1,b=>b.meal.state.knownLore=false,
  ]){
    const invalid=structuredClone(s);change(invalid.civic);
    assert.ok(!isSpeeState(invalid),String(change));
  }
  const copy=(await slot.previewImport(await slot.exportSave(s))).state,next=new w.CivicSession();
  next.recover(copy,context);assert.equal(next.meal.elapsed,510);
  assert.equal(next.serving(copy,context,0),false);assert.equal(next.meal.elapsed,510);
  next.order(copy,{do:'close'},context);assert.ok(!next.stopped);assert.equal(copy.civic.meal.state.pending,null);
  assert.equal(copy.civic.meal.state.memories.length,0);assert.equal(copy.civic.meal.stock[host.siteId],3);
  assert.ok(next.order(copy,{do:'act'},context));assert.ok(command(next,copy,'story'));
  pour(next,copy);assert.equal(next.meal.strength,1);assert.equal(next.meal.stock,2);
  assert.ok(command(next,copy,'rest'));assert.equal(next.meal.strength,0);assert.ok(command(next,copy,'rest'));
  assert.equal(copy.physical,s.physical+7200);assert.equal(copy.civic.meal.state.memories.length,1);
  assert.ok(isSpeeState(copy));w.returnToHall(s);assert.ok(!s.civic.meal.state.pending);assert.ok(isSpeeState(s));
});

test('Cité · 14 silhouettes V72, accessoires animés et anse fixe tenue de la main droite',()=>{
  assert.equal(w.roles.length,14);
  assert.ok(Math.abs(w.civilHeight('apprentice')-1.886)<1e-10);
  assert.ok(Math.abs(w.civilHeight('chief')-2.576)<1e-10);
  for(const role of w.roles){
    const g=w.residentBody(role);
    assert.ok(Math.abs(g.scale.y*2.2-w.civilHeight(role))<1e-9);
    w.animateHunter(g,2.1,false,false);w.setAttributePose(g,role);g.updateMatrixWorld(true);
    let count=0;
    g.traverseVisible(o=>{if(o.isMesh){count++;assert.ok(o.matrixWorld.elements.every(Number.isFinite));}});
    assert.ok(count>=25&&count<=36,role+' · '+count);
    if(role!=='artisan')continue;
    const {cup,hand,pose}=w.raiseCup(g);
    for(const host of w.hosts){
      const r=byDoor.get(host.buildingId).room,p=paths(byDoor.get(host.buildingId)).table.at(-1),site=w.tableFor(r);
      const f=w.setting(r,p,site),item=w.roomLayout(r).objects.find(i=>i.id===host.tableId);
      assert.ok(f.x>=item.left*METRE+.12&&f.x<=item.right*METRE-.12);
      assert.ok(f.z>=item.top*METRE+.12&&f.z<=item.bottom*METRE-.12);
      pose(f,p,1.58);assert.ok(!hand.visible);
      const down=cup.position.clone();pose(f,p,1.58,1500);assert.ok(hand.visible);
      assert.ok(cup.position.y>down.y+.26&&cup.rotation.x>.5);
      pose(f,p,1.58,2999);assert.ok(cup.position.distanceTo(down)<1e-8);
    }
  }
});
