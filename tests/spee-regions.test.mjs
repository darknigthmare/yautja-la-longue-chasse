import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './regionalLand';
    export * from './regionalFauna';
    export {RegionalField} from './RegionalField';
    export {REGION_FAUNA_ART_V68 as art,HOMEWORLD_REGION_HAZARD_V68 as hazard} from '../systems/homeworldRegionsV68';
    export * from './regionalTravels';
    export * from './regionalGuide';
    export * from './regionalHouse';
    export * from './regionalResidence';
    export * from './regionalVisitors';
    export * from './regionalStations';
    export * from './regionalStationArt';
    export * from './regionalScenery';
    export * from './regionalClimate';
    export {RegionalCover} from './RegionalCover';
    export {naturalModel} from './regionalPlants';
    export {escarpment} from './regionalEscarpment';
    export {exoWeather} from './exoWeather';
    export {inStream} from './exoNaturalist';
    export {terrainDetailsInCellV231 as flora,OPEN_WORLD_V231 as atlas} from '../systems/homeworldTerrainV231';
    export * from './regionalSurvey';
    export * from './regionalKeepsakes';
    export {RESIDENCE_HOUSES_V149 as homes,houseBuildingIdV149 as buildingFor,
      TRAVEL_CONTAINER_ID_V149 as container,CM07_LAMP_ID_V149 as lamp,
      RESIDENCE_SLOTS_V149 as supports} from '../systems/residenceV149';
    export {commissionList} from './civicContracts';
    export {byDoor,METRE} from './civicDoors';
    export {walkable,focusRoom} from './civicWalk';
    export {CivicSession} from './CivicSession';
    export {standing} from './civicInquiry';
    export {roomLayout} from './civicFixtures';
    export {chamberCamera} from './civicCamera';
    export {HOMEWORLD_REGION_TRACES_V68 as traces,REGION_WARD_POSTS_V68 as posts,REGION_TRACK_IDS_V68 as tracks,
      REGION_CHALLENGE_IDS_V68 as charges,REGION_WARD_IDS_V68 as wards,regionHazardPhaseV68 as phase} from '../systems/homeworldRegionsV68';
    export * from './regionalRelief';
    export {facade,exhibit,span} from './regionalMasonry';
    export {VillageView} from './VillageView';
    export {HOME,HOME_ID} from './exoHome';
    export {HOMEWORLD_REGION_IDS_V68 as ids,homeworldRegionRouteMetresV68,regionResidentPositionV68 as residentAt,
      regionBridgesV68,createHomeworldRegionV68 as run} from '../systems/homeworldRegionsV68';
    export {REGION_GATES_V231 as gates} from '../systems/homeworldTerrainV231';
    export {countryOf} from './exoReserve';
    export {homeLog,leaveHall,returnToHall} from './reserveDrop';
    export {makeTerrain,rangeTo} from './exoTerrain';
    export {localChart} from './ExoGround';
    export {starLanding} from './starflight';
    export {createSpeeStore} from './storage';
    export {createSpeeState,isSpeeState,step,act,neutral} from './simulation';
    export {Group,PerspectiveCamera,Box3,Vector3} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-regions.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {HOME,HOME_ID,byRegion,towns,U,spans,waysideBlocked,openPoint,oldPoint}=w;
const base=w.createSpeeState(),log=w.homeLog({lat:2,lon:2},2461398.5),k=w.countryOf(HOME.body);
w.leaveHall(base,log);
const land=w.makeTerrain(w.starLanding(log.interstellar),undefined,HOME_ID);
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>k.point(p.x,p.z);
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const height=p=>land.footing(point(p));
function at(s,p,target){
  const e=s.space.exo;Object.assign(e,point(p));e.floor=height(p);
  const a=point(target);e.heading=w.rangeTo(e,a,k.radius).bearing;
  e.pitch=-.06;
  return e;
}
test('Régions · les dix portes V231, 100 routes et les 60 secteurs gardent la géométrie du plateau',()=>{
  close(U,.023);assert.equal(towns.length,10);assert.equal(w.provinces.length,60);assert.equal(w.paths.length,100);
  close(w.villageSize.width,197.8);close(w.villageSize.depth,92);
  for(const a of Object.values(w.gates))for(const b of Object.values(w.gates)){
    const p=openPoint(a),q=openPoint(b);
    close(metres(p,q),U*Math.hypot(a.x-b.x,a.y-b.y));
    const native=oldPoint(p.x,p.z);close(a.x,native.x);close(a.y,native.y);
    close(w.rangeTo(point(p),point(q),k.radius).distance,metres(p,q),.003);
  }
  for(const id of w.ids){
    const t=byRegion.get(id);
    assert.deepEqual(t.gate,openPoint(w.gates[id]));assert.equal(t.r.residents.length,12);
    assert.equal(t.r.residents.filter(n=>n.id.startsWith('apprentice')).length,2);
    assert.equal(t.r.buildings.length,12);assert.equal(t.bridges.length,2);
    for(const n of t.r.route){
      const p=t.along(n),q=t.passage(p.x,p.z);close(n.x,q.x);close(n.y,q.y);
    }
    for(const n of t.r.buildings){
      const p=t.at(n),q=t.village(p.x,p.z);close(n.x,q.x);close(n.y,q.y);
      assert.equal(w.onEstate(p.x,p.z),t);
    }
    close(metres(t.mouth,t.route.at(-1).at),0);
    const total=t.route.slice(1).reduce((a,v,i)=>a+metres(t.route[i].at,v.at),0);
    close(total,w.homeworldRegionRouteMetresV68(id),.51);
    for(let x=0;x<=8600;x+=200)for(let y=0;y<=4000;y+=200){
      const p=t.at({x,y});assert.equal(w.onEstate(p.x,p.z),t);
      assert.ok(Math.hypot(p.x,p.z)<w.outerM);close(w.bridgeFloor(p.x,p.z),0);
    }
  }
});
test('Régions · 50 travées, 120 portes mesurées et sol continu sur les dix corniches',()=>{
  let posts=0,spansCount=0,doors=0;
  for(const t of towns){
    for(const b of t.bridges){
      spansCount+=b.modules;
      close(b.to-b.from,spans.beam*b.modules);
      for(let u=b.from;u<=b.to;u+=.33){
        const p=t.local(u,b.side),at=point(p);
        close(land.footing(at),HOME.level,1e-5);posts++;
        if(u-b.from>7&&b.to-u>7)close(land.sample(at),HOME.level-13);
        if(u>b.from+.2&&u<b.to-.2)for(const sign of [-1,1]){
          const a=t.local(u,b.side+sign*(spans.deck/2-.35));
          const v=t.local(u,b.side+sign*(spans.deck/2-.29));
          assert.ok(waysideBlocked(a,v)&&waysideBlocked(v,a));
        }
      }
    }
    for(const f of t.doorways){
      const p=f.at;
      close(height(p),HOME.level);doors++;
      const wall=t.at({x:f.building.x,y:f.building.y-48});
      close(height(wall)-HOME.level,f.rise);
      assert.ok(waysideBlocked(p,wall));
    }
    for(let i=1;i<t.route.length;i++){
      const a=t.route[i-1],b=t.route[i];let last=a.at;
      for(let j=1;j<=1000;j++){
        const x=a.at.x+(b.at.x-a.at.x)*j/1000,z=a.at.z+(b.at.z-a.at.z)*j/1000;
        close(height({x,z}),HOME.level,1e-5);posts++;
        assert.ok(!waysideBlocked(last,{x,z}));last={x,z};
      }
    }
  }
  assert.equal(doors,120);assert.equal(spansCount,50);assert.equal(posts,64190);
});
test('Régions · la marche en jeu ne quitte pas les dalles, ne traverse ni garde-corps ni maison',()=>{
  const s=structuredClone(base),t=towns[0],bridge=t.bridges[0],c=w.neutral();
  const end=t.local(bridge.to+6,bridge.side);
  const a=at(s,t.local(bridge.from-4,bridge.side),end);c.forward=1;c.sprint=true;
  const start={...a};
  for(let i=0;i<491;i++){w.step(s,c);close(a.floor,HOME.level,.001);}
  assert.ok(w.rangeTo(start,a,k.radius).distance>58);
  const lateral=t.local(bridge.from+15,bridge.side+12);
  at(s,t.local(bridge.from+15,bridge.side),lateral);
  for(let i=0;i<60;i++)w.step(s,c);
  assert.ok(w.rangeTo(a,point(lateral),k.radius).distance>10);
  close(a.floor,HOME.level);assert.equal(a.motion,0);
  const f=t.doorways[0];at(s,f.at,f.front);
  for(let i=0;i<56;i++)w.step(s,c);
  assert.equal(a.motion,0);close(a.floor,HOME.level);assert.ok(w.isSpeeState(s));
});

function visitor(s=structuredClone(base),level=0){
  const session=new w.CivicSession(),context=w.standing(level,level*5);
  const c=w.neutral();
  const order=(o='act',vitals)=>session.order(s,typeof o==='string'?{do:o}:o,context,vitals);
  const route=request=>order({do:'region',request});
  const run=t=>s.provinces.trips[t.id].run;
  const advance=(n=1,axis=c)=>{for(let i=0;i<n;i++)w.step(s,axis);};
  const move=(t,p,look=t.hub)=>{
    const e=at(s,p,look);e.motion=0;
    w.step(s,c);
    return w.approachOf(s)?.a;
  };
  const walk=(t,x,y)=>move(t,t.at({x,y}));
  const interact=(t,x,y,action)=>{
    const a=walk(t,x,y);
    assert.equal(a?.kind,action,[t.id,x,y,action,a?.kind].join('/'));
    assert.equal(order(),true);
    assert.equal(w.isSpeeState(s),true,t.id+'/'+a.id+'/'+action);
    if(session.stopped)assert.equal(order('close'),true);
  };
  const listen=t=>{const n=t.r.residents[0];interact(t,n.x,n.y+79,'resident');};
  function begin(t){
    listen(t);
    move(t,t.at({x:3500,y:1840}),t.at({x:4500,y:1840}));
    advance(160,{...c,forward:1});
    assert.ok(run(t).walked>=400);
    for(const a of w.traces)interact(t,a.x,a.y,'trace');
    assert.equal(run(t).traces.length,3);
  }
  function observe(t){
    walk(t,7100,2050);advance(91);
    assert.equal(w.approachOf(s).a.kind,'fauna');
    assert.equal(order(),true);
    assert.ok(run(t).eventReceipts.includes('track'));
  }
  return {s,session,run,advance,move,walk,interact,listen,begin,observe,order,route,c};
}
test('Villages · le guidage ne déplace personne et seule une marche ordonnée acquitte les jalons',()=>{
  const {s,route,move,order,session}=visitor(),t=towns[3];
  assert.ok(order('guide'));
  assert.ok(route({order:'open'}));
  const e=structuredClone(s.space.exo);
  assert.equal(route({order:'mark',target:{region:'forbidden-reserve',goal:'gate'}}),false);
  assert.equal(route({order:'mark',target:{region:t.id,goal:'inconnu'}}),false);
  assert.ok(route({order:'mark',target:{region:t.id,goal:'gate'}}));
  assert.deepEqual(e,s.space.exo);
  move(t,t.route[3].at);assert.equal(s.provinces.routes[t.id],undefined);
  for(const node of t.route){
    assert.deepEqual(w.targetFor(s.provinces.mark,s.provinces).at,node.at);
    move(t,node.at);
    assert.equal(s.provinces.routes[t.id],node.i+1);
    assert.equal(w.isSpeeState(s),true);
  }
  assert.deepEqual(w.targetFor(s.provinces.mark,s.provinces).at,t.hub);
  assert.ok(order('guide'));assert.equal(session.region.sheet,t.id);
  assert.ok(route({order:'forget'}));assert.equal(s.provinces.mark,undefined);
  assert.ok(order('guide'));assert.ok(route({order:'city'}));
  assert.ok(order({do:'way',id:'deep-forge'}));assert.equal(s.civic.way,'deep-forge');
});
test('Villages · les 120 seuils, supports en mètres, accès à pied, sortie et pièce retrouvée à la reprise',()=>{
  const {s,move,order,c,advance,begin,observe,listen,session,route}=visitor();
  const desert=byRegion.get('glass-desert');
  const reserve=byRegion.get('forbidden-reserve');
  assert.equal(move(reserve,reserve.doorways[0].at),undefined);
  assert.equal(order(),false);
  begin(desert);observe(desert);listen(desert);
  assert.equal(w.reports(s.provinces,desert.id),1);
  let entries=0;
  for(const t of towns)for(const d of t.doorways){
    const id=d.building.id;
    assert.equal(move(t,d.at,d.front).id,id);
    const e=s.space.exo,old=[e.lat,e.lon],walked=s.provinces.trips[t.id].run.walked;
    assert.equal(order(),true);
    const room=w.localHall(s),q=w.lodgePose(s);
    assert.equal(room.buildingId,t.id+'/'+id);
    assert.equal(w.roomLayout(room).objects.length,3);
    close(room.width*U,17.48);close(room.depth*U,16.1);close(q.x,380*U);close(q.z,620*U);
    assert.ok(w.isSpeeState(s));assert.equal(w.approachOf(s).a.kind,'exit-interior');
    if(t.id==='ash-marches'||t.id==='luminous-marshes'){
      advance(130,{...c,forward:1,sprint:true});const a=w.lodgePose(s);
      assert.ok(a.z>=244*U&&a.z<247*U);
      assert.equal(w.atRegionalService(s),id);
      assert.ok(w.chamberCamera(a,room,true,2.4,1.56).body);
      assert.equal(order(),true);
      assert.equal(session.region.speech.id,id);
      const expected={forge:'forge-service',clinic:'medbay-service',archive:'memory-service',hall:'enforcer-point'}[id];
      assert.equal(route({order:'service'}),expected??false);
      order('close');
      assert.equal(w.isSpeeState(JSON.parse(JSON.stringify(s))),true);
      const trap=structuredClone(s);
      trap.provinces.trips[t.id].run.actor.y=213;
      assert.equal(w.isSpeeState(trap),false);
      const fake=structuredClone(s);
      fake.space.exo.lon+=.1;
      assert.equal(w.isSpeeState(fake),false);
      advance(117,{...c,forward:-1,sprint:true});
      assert.equal(w.approachOf(s).a.kind,'exit-interior');
    }
    assert.equal(order(),true);assert.equal(s.provinces.inside,undefined);entries++;
    assert.deepEqual(old,[e.lat,e.lon]);
    assert.equal(s.provinces.trips[t.id].run.walked,walked);
    assert.ok(w.isSpeeState(s));
  }
  assert.equal(entries,120);
});
// The same thresholds, dialogue session and field reducers run here as on
// screen. Reposition between fixtures, never write a contract or field proof.
function issuer(v,d){
  const {s,session,order}=v,door=w.byDoor.get(d.buildingId);
  at(s,door,door.front);s.space.exo.motion=0;
  assert.ok(session.enter(s),door.id);
  const p=s.civic.inside,r=door.room;
  const point=r.points.find(n=>n.pointId===d.pointId);
  let found=false;
  for(let n=0;n<2000;n++){
    const a=2*Math.PI*(n%80)/80,u=6+Math.floor(n/80)*5;
    p.x=w.METRE*(point.x+Math.cos(a)*u);p.z=w.METRE*(point.y+Math.sin(a)*u);
    if(w.walkable(r,p.x,p.z)&&w.focusRoom(p)?.pointId===d.pointId){found=true;break;}
  }
  assert.ok(found,d.pointId);
  assert.ok(order());assert.equal(session.speech.point,d.pointId);
  const menu=q=>order({do:'contracts',request:q});
  assert.ok(menu({order:'open'}));
  const read=()=>session.read(s).commissions;
  const act=(kind,id=d.id,revision=read().revision)=>menu({order:'sign',action:{contractId:id,kind},revision});
  const leave=()=>{
    if(session.stopped)assert.ok(order('close'));
    p.x=r.exit.x*w.METRE;p.z=r.exit.y*w.METRE;assert.ok(order(),d.buildingId);
    assert.ok(!s.civic.inside);assert.ok(w.isSpeeState(s));
  };
  return {act,menu,read,leave};
}
function contractSortie(v,t){
  const {s,session,run,begin,order,route,listen,observe,walk,advance,interact}=v;
  if(s.provinces.trips[t.id]){
    assert.ok(run(t).reported);
    const n=t.r.residents[0];
    walk(t,n.x,n.y+79);assert.ok(order());assert.ok(session.region.speech.again);
    assert.ok(route({order:'again'}));
  }
  begin(t);
  if(w.tracks.includes(t.id))observe(t);
  if(w.charges.includes(t.id)){
    assert.ok(order());
    for(let i=0;i<3;i++){
      const n=run(t).fauna;
      walk(t,7020,n.targetY<2020?2170:1810);advance(164);
      interact(t,7021,run(t).fauna.y,'fauna');
      if(i<2)advance(160-run(t).fauna.ticks);
    }
    assert.ok(run(t).eventReceipts.includes('challenge'));
  }else{
    const when=n=>advance((n+360-run(t).tick%360)%360);
    if(w.wards.includes(t.id))for(const post of w.posts){when(16);interact(t,post.x,post.y+74,'ward');}
    when(18);walk(t,7490,2100);when(60);walk(t,7150,2050);when(86);
    if(w.wards.includes(t.id))assert.ok(run(t).eventReceipts.includes('ward'));
    else {when(181);interact(t,7720,2220,'cache');assert.ok(run(t).eventReceipts.includes('recover'));}
  }
  listen(t);assert.ok(run(t).reported);
}
test('Contrats · 32 demandes, cinq commanditaires et les deux récits passent par leurs patrouilles 3D',()=>{
  let v=visitor(),runs=0,earnings=0;
  const requests=[...w.offers.values()];
  assert.equal(requests.length,32);
  assert.equal(new Set(requests.map(a=>a.pointId)).size,5);
  for(let round=0;round<12;round++){
    const rows=w.commissionList(v.s,1).rows;
    if(rows.every(r=>r.status==='completed'))break;
    const available=rows.filter(r=>!r.status&&!r.missing.length);
    for(const {d} of available){
      const {read,act,leave}=issuer(v,d);
      assert.ok(read().rows.find(r=>r.d.id===d.id).present);
      assert.ok(act('accept'));assert.ok(read().rows.find(r=>r.d.id===d.id).active,d.id);
      leave();
    }
    const b=v.s.provinces,stages=new Set(b.contracts.entries.filter(e=>e.status==='active')
      .map(e=>e.stages.find(n=>n.reportTick===null)?.regionId).filter(Boolean));
    for(const t of towns)if(stages.has(t.id)){
      contractSortie(v,t);runs++;
      assert.ok(w.isSpeeState(JSON.parse(JSON.stringify(v.s))),t.id);
    }
    const paid=w.commissionList(v.s,2).rows.filter(r=>r.active?.ready);
    assert.ok(paid.length||stages.size);
    for(const {d} of paid){
      const {read,act,leave}=issuer(v,d);
      const old=read().total;
      assert.ok(act('deliver'));
      assert.equal(read().total,old+d.rewardMarks,d.id);earnings+=d.rewardMarks;
      assert.ok(act('deliver'));assert.equal(read().total,old+d.rewardMarks);
      leave();
    }
    v=visitor(JSON.parse(JSON.stringify(v.s)));
  }
  const done=w.commissionList(v.s,3);
  assert.equal(done.completed,32);assert.equal(done.active,0);assert.equal(earnings,1142);
  assert.ok(done.chains.length===2&&done.chains.every(c=>c.completed===c.total));
  assert.equal(done.earned,1142);assert.equal(done.total,1142+2*runs);
  assert.equal(v.s.provinces.contractPin,undefined);
  assert.ok(w.isSpeeState(v.s));
});
test('Contrats · une carte ne signe rien, le même geste ne passe jamais deux fois',()=>{
  const v=visitor(),{s,order}=v,d=w.offers.get('ash-marches-track');
  const menu=request=>order({do:'contracts',request});
  assert.equal(menu({order:'open'}),false);
  assert.ok(order('guide'));assert.ok(menu({order:'open'}));
  const map=v.session.read(s).commissions;
  assert.equal(map.rows.some(q=>q.present),false);
  assert.equal(menu({order:'sign',revision:map.revision,action:{contractId:d.id,kind:'accept'}}),false);
  assert.equal(order({do:'way',id:d.buildingId}),false);
  assert.equal(s.provinces,undefined);
  assert.ok(menu({order:'pin',id:d.id,revision:map.revision}));
  assert.equal(s.civic.way,d.buildingId);assert.equal(v.session.stopped,false);
  const a=issuer(v,d),rev=a.read().revision;
  const other=a.read().rows.find(x=>x.d.giverNpcId!==d.giverNpcId).d;
  assert.equal(a.act('accept',other.id),false);
  assert.ok(a.act('accept'));assert.equal(a.act('abandon',d.id,rev),false);
  assert.ok(a.act('deliver'));assert.equal(a.read().earned,0);
  assert.equal(s.provinces.contractPin,d.id);
  assert.ok(a.act('abandon'));assert.equal(s.provinces.contractPin,undefined);
  assert.ok(a.act('resume'));assert.equal(s.provinces.contracts.serial,2);
  assert.equal(a.act('abandon',d.id,rev),false);
  a.leave();
  assert.ok(order('guide'));assert.ok(v.route({order:'forget'}));
  assert.equal(s.provinces.contractPin,undefined);
  assert.equal(s.provinces.contracts.entries[0].status,'active');
  assert.ok(w.isSpeeState(s));
  const locked=w.commissionList(s,2).rows.find(q=>q.missing.length).d;
  const c=issuer(v,locked);
  assert.ok(c.act('accept'));assert.equal(s.provinces.contracts.entries.length,1);c.leave();
});
test('Contrats · la patrouille d’avant la signature reste antérieure, même après import',()=>{
  let v=visitor();
  const t=byRegion.get('ash-marches'),d=w.offers.get('ash-marches-track');
  v.begin(t);v.observe(t);
  const a=issuer(v,d);assert.ok(a.act('accept'));a.leave();
  v=visitor(JSON.parse(JSON.stringify(v.s)));
  const {s,run,listen,order,route}=v;
  const b=s.provinces,first=()=>b.contracts.entries[0].stages[0];
  assert.equal(first().runId,null);
  listen(t);
  assert.ok(run(t).reported);assert.equal(first().proof,null);
  assert.equal(w.clanMarks(b),2);
  assert.match(w.errand(t,b).hint,/nouvelle sortie/);
  assert.ok(order());assert.ok(route({order:'again'}));
  assert.equal(first().runId,'spee:ash-marches:2');assert.equal(b.contractPin,d.id);
  v.begin(t);v.observe(t);
  assert.equal(first().proof.action,'track');assert.equal(first().reportTick,null);
  assert.match(w.errand(t,b).hint,/confirmer/);
  assert.ok(w.isSpeeState(s));
  const forged=patch=>{
    const f=structuredClone(s),q=f.provinces.contracts.entries[0],x=q.stages[0];
    patch(q,x,f.provinces);assert.equal(w.isSpeeState(f),false);
  };
  forged(q=>q.status='completed');
  forged((q,x)=>x.reportTick=x.proof.tick+1);
  forged((q,x)=>x.runId=x.proof.runId='spee:ash-marches:3');
  forged((q,x)=>x.runId=x.proof.runId='spee:ash-marches:1');
  forged((q,x)=>x.proof.tick+=60);
  forged((q,x)=>x.proof.walked+=5);
  forged((q,x,b)=>b.contractPin='x');
  forged((q,x,b)=>b.contracts.extra=20);
  listen(t);
  assert.ok(first().reportTick>first().proof.tick);assert.equal(w.clanMarks(b),4);
  assert.equal(s.civic.way,d.buildingId);assert.equal(b.contractPin,undefined);
  const path=w.roadBrief(s,w.homeGround(s.space));
  assert.equal(path.target.name,w.byDoor.get(d.buildingId).name);
  const pay=issuer(v,d);
  assert.ok(pay.act('deliver'));assert.equal(w.clanMarks(b),4+d.rewardMarks);pay.leave();
  assert.ok(w.isSpeeState(s));
});
test('Contrats · le balisage de la Réserve garde le contrôle du Désert de Verre',()=>{
  const v=visitor(),d=[...w.offers.values()].find(d=>d.objectives[0].regionId==='forbidden-reserve');
  const a=issuer(v,d);assert.ok(a.act('accept'));a.leave();
  const {s}=v;
  assert.equal(s.provinces.mark.region,'glass-desert');
  const t=byRegion.get('glass-desert');
  v.begin(t);v.observe(t);assert.match(w.errand(t,s.provinces).hint,/Réserve/);
  v.listen(t);
  assert.equal(s.provinces.mark.region,'forbidden-reserve');
  assert.equal(s.provinces.contractPin,d.id);assert.ok(w.isSpeeState(s));
});
test('Patrouille · les traces exigent la parole du guide, 9,20 m à pied et la distance réelle d’observation',()=>{
  const {s,run,walk,interact,listen,order,advance,c}=visitor();
  const t=towns[0],n=w.traces[0];
  interact(t,n.x,n.y,'trace');
  assert.equal(run(t).traces.length,0);
  listen(t);
  for(const a of w.traces)interact(t,a.x,a.y,'trace');
  walk(t,7100,2050);advance(93);assert.equal(run(t).observedTicks,94);
  assert.equal(order(),true);
  assert.equal(run(t).eventReceipts.length,0);
  assert.equal(run(t).walked,0);
  walk(t,3500,1840);s.space.exo.heading=Math.PI/2+t.angle;
  advance(160,{...c,forward:1});
  walk(t,7100,2050);assert.equal(order(),true);
  assert.deepEqual(run(t).eventReceipts,['track']);
  assert.ok(w.isSpeeState(s));
});
test('Patrouille · trois charges sans tuer la bête, une seule touche par ouverture et départ vierge au poste',()=>{
  const {s,run,walk,interact,listen,begin,observe,order,advance,route,session}=visitor();
  const t=towns[0];
  begin(t);observe(t);
  assert.equal(w.errand(t,s.provinces).name,'Épreuve de maîtrise');
  assert.equal(order(),true);
  for(let i=0;i<3;i++){
    const f=run(t).fauna;assert.equal(f.phase,'warning');
    assert.ok(w.errand(t,s.provinces).critical);
    const y=f.targetY<2020?2170:1810;
    walk(t,7020,y);advance(164);
    assert.equal(run(t).fauna.phase,'recovery');
    assert.equal(run(t).fauna.evaded,i+1);
    interact(t,7021,run(t).fauna.y,'fauna');
    if(i<2){
      assert.equal(order(),true);
      assert.equal(run(t).fauna.touches,i+1);
      advance(160-run(t).fauna.ticks);
    }
  }
  assert.equal(run(t).fauna.phase,'retreated');
  assert.deepEqual(run(t).eventReceipts,['track','challenge']);
  assert.equal(w.newPatrol(s),false);
  listen(t);
  assert.equal(w.reports(s.provinces,t.id),1);
  assert.equal(order(),true);
  assert.ok(session.region.speech.again);assert.equal(route({order:'again'}),true);
  assert.equal(w.reports(s.provinces,t.id),1);
  assert.equal(run(t).traces.length,0);
  assert.equal(run(t).fauna.phase,'quiet');
  assert.ok(w.isSpeeState(s));
});
test('Patrouille · les deux balises ne se fixent que sur alerte, le coffret exige la sortie du cercle et l’accalmie',()=>{
  for(const id of ['luminous-marshes','thermal-caves','cold-crown']){
    const {s,run,walk,interact,listen,begin,observe,order,advance}=visitor(),t=byRegion.get(id);
    const when=n=>advance((n+360-run(t).tick%360)%360);
    begin(t);
    if(w.tracks.includes(id))observe(t);
    else assert.deepEqual(run(t).eventReceipts,['survey']);
    if(w.wards.includes(id)){
      for(const post of w.posts){
        when(188);interact(t,post.x,post.y+74,'ward');
        assert.equal(run(t).protectedPosts.includes(post.id),false);
        when(16);interact(t,post.x,post.y+74,'ward');
        assert.ok(run(t).protectedPosts.includes(post.id));
      }
    }
    when(18);walk(t,7490,2100);
    assert.ok(run(t).hazardArmed);
    when(60);walk(t,7150,2050);when(86);
    assert.ok(run(t).evaded>=1);
    if(w.wards.includes(id))assert.ok(run(t).eventReceipts.includes('ward'));
    interact(t,7720,2220,'cache');assert.equal(run(t).recovered,false);
    when(181);assert.equal(order(),true);
    assert.ok(run(t).eventReceipts.includes('recover'));
    listen(t);assert.ok(run(t).reported);
    assert.ok(w.isSpeeState(s));
  }
});
test('Carnet régional · les sauvegardes sans carnet restent valides, une présence impossible ne passe pas',()=>{
  const {s,listen}=visitor();assert.equal(s.provinces,undefined);assert.ok(w.isSpeeState(s));
  const t=towns[2];listen(t);
  for(const x of [null,{},[],true,0,'r',Number.NaN]){
    for(const key of ['trips','routes','house','life','scenes','mark','inside']){
      const copy=structuredClone(s);
      copy.provinces[key]=x;
      if(key!=='trips'&&key!=='routes'||!x||typeof x!=='object'||Array.isArray(x))assert.equal(w.isSpeeState(copy),false,key+'/'+x);
    }
    const copy=structuredClone(s);copy.provinces.trips[t.id]=x;
    assert.equal(w.isSpeeState(copy),false);
  }
  for(const patch of [{region:'forbidden-reserve',goal:'hall'},{region:'fake',goal:'gate'}, {region:t.id,goal:'stairs'}]){
    const copy=structuredClone(s);
    copy.provinces.mark=patch;
    assert.equal(w.isSpeeState(copy),false);
  }
});

test('Postes · les sept silhouettes mesurées gardent longueur, hauteur et appui, six membres pour le traqueur',()=>{
  let populated=0;
  for(const id of w.ids){
    const it=w.buildAnimal(id),form=w.silhouettes[id];
    let cell=it.next(),n=0;
    while(!cell.done&&n<40){cell=it.next();n++;}
    if(!w.art[id]){assert.equal(cell.value,undefined);continue;}
    ++populated;
    const animal=cell.value;
    assert.ok(n>=7&&n<32);
    const box=new w.Box3().setFromObject(animal.root,true),size=box.getSize(new w.Vector3());
    close(box.min.y,0);close(size.y,form[1]*U);close(id==='leviathan-coast'?size.z:size.x,form[0]*U);
    close(animal.air,w.art[id].altitude*U);
    const ids=[];let triangles=0;
    animal.root.traverse(o=>{
      if(o.isMesh){
        assert.ok(o.geometry.getAttribute('normal').array.every(Number.isFinite));
        triangles+=o.geometry.getAttribute('position').count/3;
      }
      ids.push(o.name);
    });
    assert.ok(triangles>=12000&&triangles<32000);
    if(id==='pillar-jungle')assert.equal(ids.filter(n=>n==='Griffes').length,6);
    for(const mode of ['quiet','warning','charge','recovery']){
      animal.act(154.3,mode,mode==='charge'?1:0);
      animal.root.updateMatrixWorld(true);
      animal.root.traverse(g=>assert.ok(g.matrixWorld.elements.every(Number.isFinite)));
    }
  }
  assert.equal(populated,7);
});
test('Postes · le danger suit le rythme réel du jeu, le marquage correspond à l’axe physique et à la portée de touche',()=>{
  for(const t of towns){
    const g=new w.RegionalField(t),r=w.run(t.id,'cycle',true);
    let slices=0;
    while(g.prepare()&&slices<64)slices++;
    assert.ok(slices<32);
    const ratio=1+k.world.level/k.radius;
    const apply=()=>{g.update(r,k.world.level,k.radius,ratio);g.root.updateMatrixWorld(true);};
    for(const tick of [78,81,154,156,359,360]){
      r.tick=tick;apply();
      const p=w.phase(tick);
      assert.equal(g.wave.visible,p!=='calm');assert.equal(g.gust.effect.visible,p!=='calm');
      close(g.warning.geometry.parameters.outerRadius,w.hazard.radius*U);
      for(const [i,trace] of w.traces.entries()){
        const v=g.prints[i].root.getWorldPosition(new w.Vector3()),a=t.at(trace);
        close(v.x/ratio,a.x);close(v.z/ratio,a.z);
      }
    }
    if(!w.charges.includes(t.id))continue;
    r.fauna.phase='warning';r.fauna.targetY=1740;r.tick++;apply();
    assert.equal(g.lane.root.visible,true);
    const p=g.lane.root.getWorldPosition(new w.Vector3()),q=t.village(p.x/ratio,p.z/ratio);
    close(q.y,1740);close(q.x,7230);
    r.fauna.phase='recovery';r.fauna.x=6890;r.fauna.y=1740;r.tick+=160;apply();
    assert.equal(g.lane.root.visible,false);assert.equal(g.shake.visible,true);
    close(g.shake.geometry.parameters.outerRadius*g.shake.scale.x,160*U);
    r.fauna.phase='retreated';apply();assert.equal(g.body.root.visible,false);
  }
});

const marsh=byRegion.get('luminous-marshes'),cave=byRegion.get('thermal-caves');
function tenant(level=0){
  const v=visitor(undefined,level),{s,run,move,advance,begin,observe,walk,listen,order,interact,route,session}=v;
  const show=()=>session.region.residence;
  const open=()=>assert.ok(route({order:'house'}));
  const inside=()=>assert.ok(order('close'));
  const load=(t,index=0)=>{
    const d=t.doorways.find(p=>p.building.id==='house-n-'+index);
    assert.equal(move(t,d.at,d.front).id,d.building.id);
    assert.ok(order());assert.equal(w.houseNow(s).id,t.id);
    open();
  };
  const stand=(x=380,y=620)=>{
    if(session.stopped)inside();
    const p=w.houseNow(s).r.actor;
    p.x=x;p.y=y;
    assert.ok(w.isSpeeState(s),[x,y].join(' '));
    open();
  };
  const back=()=>{
    stand();inside();
    assert.equal(w.approachOf(s).a.kind,'exit-interior');
    assert.ok(order());assert.equal(s.provinces.inside,undefined);
  };
  const send=(kind,more={},ok=true)=>{
    const {revision,house:{id}}=show(),request={kind,...more};
    const msg={order:'home',id,revision,request};
    assert.ok(route(msg));assert.equal(show().answer.ok,ok,kind+' '+show().answer.message);
    const prev=structuredClone(s.provinces);
    assert.equal(route(msg),false,'requête rejouée');
    assert.deepEqual(s.provinces,prev);
    assert.ok(w.isSpeeState(JSON.parse(JSON.stringify(s))),kind+' '+id);
    return show();
  };
  const patrol=(t,early=false)=>{
    begin(t);
    if(w.tracks.includes(t.id))observe(t);
    if(early){
      listen(t);assert.ok(run(t).reported);
      assert.equal(s.provinces.house.missions['HOME-CM07'].status,'active');
      assert.equal(w.clanMarks(s.provinces),2);
    }
    const when=n=>advance((n+360-run(t).tick%360)%360);
    if(w.wards.includes(t.id))for(const p of w.posts){
      when(21);interact(t,p.x,p.y+74,'ward');
    }
    when(18);walk(t,7490,2100);when(60);walk(t,7150,2050);when(182);
    interact(t,7720,2220,'cache');assert.ok(run(t).recovered);
    listen(t);assert.ok(run(t).reported);
    if(early){
      const book=s.provinces;
      assert.equal(w.reports(book,t.id),1);assert.equal(w.clanMarks(book),2);
      assert.equal(book.house.respect.CM07,30);assert.equal(book.house.respect.CM08,20);
    }
  };
  const again=t=>{
    const a=run(t).runId;
    assert.ok(order());assert.ok(route({order:'again'}));
    assert.notEqual(a,run(t).runId);
  };
  const receive=(t,active=false,count=2)=>{
    load(t);send('accept');back();
    for(let i=0;i<count;i++){
      if(i)again(t);
      patrol(t,!i&&t===marsh&&active);
    }
    load(t);assert.equal(show().mission.status,'completed');
    send('route',{choice:0});if(active)send('activate');
  };
  return {...v,open,inside,load,stand,back,send,patrol,again,receive,show};
}
test('Foyer · vingt seuils de la campagne, deux adresses par région, aucun droit à distance',()=>{
  const {s,load,back,stand,show,route,send,begin,observe,listen}=tenant(3);
  const t=byRegion.get('glass-desert');begin(t);observe(t);listen(t);
  for(const h of w.homes){
    assert.equal(route({order:'house'}),false);
    load(byRegion.get(h.regionId),+w.buildingFor(h).at(-1));
    assert.equal(show().house.id,h.id);assert.equal(show().rooms.length,3);
    assert.equal(show().access.active,false);assert.equal(show().atThreshold,true);
    stand(499,262);send('accept',{},false);
    assert.equal(show().position,'P2');stand();
    send('accept');send('route',{choice:0},false);
    back();
  }
  assert.equal(Object.keys(s.provinces.house.missions).length,20);
  assert.equal(s.provinces.house.rights.length,0);
});
test('Foyer · rapport intermédiaire, approvisionnement local, visite et choix à coût réel',()=>{
  const {s,receive,send,stand,show,inside,advance,open,run}=tenant();
  receive(marsh,true);
  const b=s.provinces,sceneId='V5-HOME-CM07-S1';
  assert.equal(show().marks,4);
  assert.equal(show().position,'P1');
  send('buy',{item:'entretoise'},false);send('bed',{position:1},false);
  send('invite',{id:'artisan'});send('invite',{id:'guide'},false);
  const walk=show().people.find(n=>n.id==='artisan').when.remainingSeconds;
  assert.ok(walk>0);
  assert.equal(w.visitRoster(b,run(marsh)).length,0);
  inside();advance(Math.ceil(walk*60)+2);
  assert.ok(w.isSpeeState(s));
  assert.deepEqual(w.visitRoster(b,run(marsh)).map(n=>n.residentId),['artisan']);
  open();stand(242,290);assert.equal(show().position,'P3');
  send('gesture',{sceneId,index:3},false);
  send('buy',{item:'entretoise'});
  assert.equal(show().marks,2);
  for(let i=0;i<4;i++)send('gesture',{sceneId,index:i});
  send('choose',{sceneId,choice:0});
  assert.equal(show().marks,2);
  assert.equal(b.stock.materials.entretoise,undefined);
  send('choose',{sceneId,choice:1},false);
  inside();advance(8100);
  assert.equal(b.life.visits.length,0);
  assert.equal(b.life.history.length,1);
  assert.ok(w.isSpeeState(s));
  assert.equal(w.clanMarks(b),2);
});

test('Déménagement · droits, assise et lumière des originaux avant départ, en route et à l’arrivée',()=>{
  const {s,receive,stand,load,send,back,show,inside,open,advance,run}=tenant();
  receive(marsh,true);
  const a=show().house.id;
  const lamp={objectId:w.lamp},box={objectId:w.container},b=s.provinces;
  const where=id=>Object.fromEntries(w.visibleOriginals(b,id).map(o=>[o.id,o.slot]));
  const check=(id,slot)=>{
    const a=w.keepsakes(b,id,0x33ffea);
    const group=a.board,mesh=new w.Box3().setFromObject(group);
    assert.ok(mesh.max.y<4&&mesh.min.y>=-.01);
    const draws=group.children.filter(child=>child.isMesh);
    assert.equal(draws.length,2);
    assert.ok(draws.every(t=>t.geometry.getAttribute('position').count<25000));
    if(slot){
      const o=w.visibleOriginals(b,id).find(o=>o.id===w.lamp);
      assert.equal(o.slot,slot);
      assert.equal(w.roomAt({x:o.x/U,y:o.z/U}),w.supports[slot].room);
      close(a.flame.position.x,o.x);close(a.flame.position.y,o.y+.347);close(a.flame.position.z,o.z);
    }else assert.equal(a.flame,undefined);
    let freed=0;
    for(const t of draws)t.geometry.addEventListener('dispose',()=>freed++);
    w.disposeBoard(group);assert.equal(freed,2);
  };
  check(a,'chest');send('place',{...lamp,slotId:'bench'},false);
  send('place',{...lamp,slotId:'arrival'},false);
  stand(640,241);send('place',{...lamp,slotId:'memory-2'});check(a,'memory-2');
  send('place',{...lamp,slotId:'memory-1'});check(a,'memory-1');
  stand(196,237);send('place',{...lamp,slotId:'display'},false);
  send('place',{...lamp,slotId:'bench'});check(a,'bench');
  send('start-transfer',{toHouseId:'HOME-CM13'},false);
  back();receive(cave);const to=show().house.id;back();
  load(marsh);
  const start=()=>send('start-transfer',{toHouseId:to});
  start();send('pack',lamp);check(a);send('cancel-transfer');check(a,'bench');
  start();send('pack',box);send('pack',lamp);
  stand(140,173);send('depart',{},false);
  stand();send('depart');send('cancel-transfer',{},false);send('arrive',{},false);
  assert.deepEqual(where(a),{});assert.deepEqual(where(to),{});
  assert.deepEqual(b.mark,{region:cave.id,goal:'house-n-0'});
  back();load(cave);send('arrive');
  assert.equal(show().access.active,true);
  assert.deepEqual(where(a),{});
  assert.deepEqual(where(to),{[w.lamp]:'arrival',[w.container]:'chest'});check(to,'arrival');
  send('receive',{from:'ash-marches'},false);send('receive',{from:cave.id},false);
  send('receive',{from:marsh.id});assert.equal(show().envoy.stage,'arriving');
  assert.equal(w.visitRoster(b,run(marsh)).find(v=>v.residentId==='keeper').inside,true);
  const sceneId='V5-HOME-CM13-S2';
  send('gesture',{sceneId,index:0},false);
  const left=show().envoy.remainingSeconds;
  inside();advance(Math.ceil(left*60)+2);open();
  assert.equal(show().envoy.stage,'present');
  assert.ok(w.visitRoster(b,run(cave)).some(v=>v.inside&&v.residentId==='foreign-keeper'));
  for(let i=0;i<5;i++)send('gesture',{sceneId,index:i});
  send('choose',{sceneId,choice:1});
  assert.equal(b.scenes.scenes[sceneId].choice,1);
  check(to,'arrival');
  inside();advance(5100);assert.equal(b.envoy,undefined);
  assert.ok(w.isSpeeState(s));assert.equal(w.visitRoster(b,run(marsh)).length,0);
});
test('Foyer · l’aménagement exige le respect et le support, un objet exposé doit être décroché',()=>{
  const {s,receive,stand,load,send,back,show}=tenant();
  receive(marsh,true,3);
  assert.ok(show().access.furnish);
  const a=show().house.id,lamp={objectId:w.lamp},b=s.provinces;
  stand(568,240);send('bed',{position:1});assert.equal(b.house.bed[a],1);
  stand(226,268);send('place',{...lamp,slotId:'display'});
  back();receive(cave);back();load(marsh);
  send('start-transfer',{toHouseId:'HOME-CM13'});
  send('depart',{},false);send('pack',lamp,false);send('unmount',lamp,false);
  stand(221,240);send('unmount',lamp);
  assert.deepEqual(w.visibleOriginals(b,a).map(o=>o.id),[w.container]);
  stand();send('depart',{},false);send('pack',lamp);send('stay');
  assert.deepEqual(w.visibleOriginals(b,a).map(o=>o.slot),['display','arrival']);
  const invalid=[
    h=>h.objects.pop(),h=>h.objects.push(h.objects[0]),
    h=>h.objects[0].id='autre',h=>h.objects[0].location.slotId='toString',
    h=>h.objects[0].location.slotId='arrival',h=>h.objects[0].location.houseId='HOME-CM19',
    h=>h.missions[a].done.splice(0,3),h=>h.missions[a].runId='spee:thermal-caves:64',
  ];
  for(const fake of invalid){
    const bad=structuredClone(s);
    fake(bad.provinces.house);
    assert.equal(w.isSpeeState(bad),false,String(fake));
  }
});

test('Traversée · 60 accès V232 mesurés dans les deux sens et assise des 40 modèles natifs',()=>{
  assert.equal(w.stations.length,60);
  assert.equal(new Set(w.stations.map(s=>s.site.spriteId)).size,40);
  assert.equal(HOME.works.filter(o=>o.kind==='block').length,598);
  let total=0,maxDelta=0;
  for(const s of w.stations){
    const {site,at,center,width,depth,back,approach:path}=s;
    assert.deepEqual(openPoint(site),at);
    close(metres(at,center),depth/2+.71);
    const y=land.footing(point(at));
    assert.ok(width>2&&width<4.2);
    const model=w.stationModel(s);
    const box=new w.Box3().setFromObject(model),dimensions=box.getSize(new w.Vector3());
    close(dimensions.x,width);close(dimensions.y,s.height);close(dimensions.z,depth);
    close(box.min.y,0);
    const triangles=g=>g.children.reduce((sum,c)=>sum+c.geometry.attributes.position.count/3,0);
    const distant=w.stationProxy(site.kind);
    assert.ok(triangles(distant)<triangles(model)&&triangles(model)<5000);
    assert.ok(model.children.length<=4);
    w.disposeBoard(model);w.disposeBoard(distant);
    assert.equal(w.nearStation(at.x,at.z),s);
    assert.equal(k.top(at.x,at.z),0);assert.equal(w.aboveStation(center.x,center.z),s.height);
    assert.ok(w.stationContact(at,center));assert.equal(w.stationContact(center,at),false);
    for(const i of [-.42,0,.42])for(const j of [-.41,0,.41]){
      const x=center.x+s.a*width*i-s.b*depth*j,z=center.z+s.b*width*i+s.a*depth*j;
      close(land.footing(point({x,z})),y+s.height,.0001);
    }
    const route=path.length>1?path:[{x:at.x-12*s.b,z:at.z+12*s.a},at];
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],n=Math.ceil(9*metres(a,b));
      let p=a;
      for(let j=1;j<=n;j++){
        const next={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};
        assert.ok(!w.waysideBlocked(p,next)&&!w.waysideBlocked(next,p));
        assert.ok(!w.across(p,next)&&!w.across(next,p),site.id);
        assert.equal(w.depositAt(next.x,next.z)?.damage??0,0,site.id);
        assert.ok(!w.stationContact(p,next)&&!w.stationContact(next,p),site.id);
        const f=point(p),h=point(next);
        assert.ok(land.step(f,h).allowed&&land.step(h,f).allowed);
        maxDelta=Math.max(maxDelta,Math.abs(land.footing(h)-land.footing(f)));
        total++;p=next;
      }
    }
    assert.ok(back>1);
  }
  assert.ok(total>6400);
  assert.ok(maxDelta<.06,maxDelta);
});
test('Traversée · haltes, vigies, archives et prélèvement des caches à pied, sans procuration du plan',()=>{
  const {s,session,order,move,begin,observe,listen,route}=visitor();
  const desert=byRegion.get('glass-desert');
  const hp={health:24,stamina:13};
  const guarded=w.stations.find(a=>a.site.region==='forbidden-reserve');
  move(desert,guarded.at,guarded.center);
  assert.equal(order('act',hp),false);
  assert.equal(s.provinces?.survey,undefined);
  begin(desert);observe(desert);listen(desert);
  const known=()=>w.knowledgeOf(s.provinces);
  const cache=()=>w.cacheMaterial(s.provinces.survey);
  const ground=w.stations[0];
  assert.ok(order('guide'));assert.ok(route({order:'open'}));
  const destination={region:ground.site.region,goal:ground.site.id};
  assert.ok(!route({order:'mark',target:{...destination,region:desert.id}}));
  assert.ok(route({order:'mark',target:destination}));
  assert.deepEqual(w.targetFor(destination).at,ground.at);
  assert.equal(known().counts.known,0);
  for(const p of w.stations){
    const {at:a,center,site}=p;
    move(desert,a,center);
    assert.equal(w.postAt(a,0,s.provinces).ready,true,site.id);
    assert.equal(w.postAt(center,0,s.provinces).ready,false,'mur');
    s.space.exo.motion=.185;
    assert.equal(order('act',hp),false);
    s.space.exo.motion=0;
    assert.ok(order('act',hp),site.id);
    assert.equal(session.region.speech.text,site.line);
    assert.equal(order('act',hp),false);
    assert.equal(order('close'),true);
    if(p===ground)assert.deepEqual(hp,{health:49,stamina:48});
    const before=[cache(),{...hp}];
    assert.ok(order('act',hp));assert.ok(order('close'));
    assert.deepEqual([cache(),hp],before);
    assert.ok(w.isSpeeState(s),site.id);
    if(p===w.stations[1]){
      assert.equal(known().counts.charted,6);
      assert.equal(known().counts.known,2);
    }
  }
  assert.equal(known().counts.known,60);
  assert.equal(known().counts.rested,10);
  assert.equal(known().counts.recorded,60);
  assert.equal(known().counts.charted,60);
  assert.equal(known().counts.reported,0);
  // Two caches per territory. V232 supplies twelve pieces of recovered
  // metal across the ten distinct regional recipes.
  assert.equal(cache()['métal récupéré'],24);
  const all=cache();
  w.archiveSurvey(s.provinces);
  assert.equal(known().counts.reported,60);
  assert.equal(known().counts.rested,0);
  assert.equal(known().counts.recorded,0);
  assert.equal(known().counts.charted,60);
  hp.health=43;hp.stamina=27;
  move(desert,ground.at,ground.center);assert.ok(order('act',hp));assert.ok(order('close'));
  assert.deepEqual(hp,{health:68,stamina:62});
  const q=w.stations[2];move(desert,q.at,q.center);assert.ok(order('act',hp));assert.ok(order('close'));
  assert.deepEqual(cache(),all);
  assert.ok(w.isSpeeState(s));
  const bad=structuredClone(s);
  bad.provinces.survey.current.push(q.site.id);assert.equal(w.isSpeeState(bad),false);
  bad.provinces.survey.current.pop();bad.provinces.survey.filed.push('camp');assert.equal(w.isSpeeState(bad),false);
  w.returnToHall(s);
  assert.equal(known().counts.rested,0);assert.equal(known().counts.known,60);
  assert.ok(w.isSpeeState(s));
});

test('Traversée · une vigie derrière la caméra est préparée, invisible puis présente au premier demi-tour',()=>{
  const v=new w.VillageView(),s=w.stations[1],chart=w.localChart(k.point(0,0),land);
  const camera=new w.PerspectiveCamera(59,16/9,.05,1100);
  const multiplier=1+height(s.at)/k.radius;
  const x=s.center.x*multiplier,z=s.center.z*multiplier,h=height(s.at)-(x*x+z*z)/(2*k.radius);
  camera.position.set(x,h+1.6,z+9);
  camera.lookAt(x,h+1.6,z+31);
  const tick=()=>v.update(k,chart,camera,0,.1);
  for(let i=0;i<5;i++)tick();
  const id=s.site.spriteId,pieces=v.models.get(id).meshes;
  assert.ok(pieces.length>0&&pieces.every(m=>!m.count&&!m.visible));
  camera.lookAt(x,h+1.8,z);tick();
  assert.ok(pieces.every(m=>m.visible&&m.count===1));
  assert.equal(v.models.get(id).meshes,pieces);
  // A turn is free. Travelling out of range eventually releases the rig.
  camera.lookAt(x,h+1.6,z+31);tick();
  assert.ok(pieces.every(m=>m.count===0&&!m.visible));
  let freed=0;
  for(const m of pieces)m.addEventListener('dispose',()=>freed++);
  camera.position.y+=5000;
  for(let i=0;i<270;i++)tick();
  assert.equal(freed,pieces.length);assert.equal(v.models.has(id),false);
  v.dispose();
});

test('Paysage · les 60 secteurs gardent leur air jusque dans les faubourgs et la couleur varie en continu',()=>{
  const sky=p=>w.exoWeather({id:HOME.body,biome:HOME.biome},point(p),37);
  const c={r:0,g:0,b:0};
  const hues=new Set();
  for(const p of w.stations){
    const weather=sky(p.at);
    hues.add(weather.slopeTint);
    close(weather.slopeBlend,1,.005);
    assert.ok(weather.cover>=0&&weather.cover<=1&&weather.fog>=0&&weather.fog<=1&&weather.grit>=0&&weather.grit<=1);
    assert.ok(weather.fall>=0&&weather.fall<=1&&weather.fury===0);
    if(p.site.region==='cold-crown'){
      const {x,z}=p.at;
      Object.assign(c,{r:.21,g:.15,b:.11});w.tintCountry(x,z,c,.5);
      assert.ok(c.b>c.g&&c.g>c.r&&c.b>.66);
      close(weather.snow,1,.002);assert.equal(weather.falling,'snow');
    }
    const a=sky(p.at),b=sky({x:p.at.x+.1,z:p.at.z});
    assert.ok(Math.abs(a.fog-b.fog)<.004);
  }
  assert.equal(hues.size,10);
  const centre=sky({x:0,z:0});
  assert.equal(centre.slopeBlend,undefined);assert.equal(centre.fall,0);
  for(const t of towns){
    let before;
    for(let i=0;i<3200;i++){
      const x=t.gate.x+t.a*i*.1,z=t.gate.z+t.b*i*.1;
      Object.assign(c,{r:.26,g:.19,b:.16});w.tintCountry(x,z,c,.5);
      if(before)assert.ok(Math.hypot(c.r-before.r,c.g-before.g,c.b-before.b)<.008);
      before={...c};
    }
  }
});

test('Paysage · échelle V231 et dégagement des accès, y compris les chemins hors carte V68',()=>{
  const index=new Set(),counts=new Map();
  for(let i=0;i*w.atlas.cell<w.atlas.width;i++)for(let j=0;j*w.atlas.cell<w.atlas.height;j++){
    const raw=w.flora(i,j);
    for(const s of w.sceneryCell(k,i,j)){
      const detail=raw.find(d=>d.id===s.id),at=openPoint(detail);
      close(s.x,at.x);close(s.z,at.z);
      close(s.width,U*Math.max(65,detail.radius*3.2)*detail.scale);
      assert.ok(!index.has(s.id));index.add(s.id);
      counts.set(s.art,(counts.get(s.art)??0)+1);
      assert.ok(!w.onEstate(s.x,s.z,1.6)&&!w.nearStation(s.x,s.z,6)&&w.pavedAt(s.x,s.z)<.026);
    }
  }
  assert.equal(counts.size,14);assert.ok(index.size>51000);
  const vistas=w.highlands(k);
  assert.equal(vistas.length,50);
  for(const t of towns)assert.equal(vistas.filter(l=>l.s.region===t.id).length,5);
  for(const v of vistas){
    const f=v.feet[0],near={x:f.x+.02,z:f.z},clear={x:f.x+f.r+.8,z:f.z};
    assert.ok(w.sceneryContact(k,clear,near),v.s.id);
  }
  for(const pts of [...towns.map(t=>t.route.map(v=>v.at)),...w.stations.map(s=>s.approach)]){
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],n=Math.ceil(metres(a,b)/.43);let p=a;
      for(let j=1;j<=n;j++){
        const q={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};
        assert.ok(!w.sceneryContact(k,p,q)&&!w.sceneryContact(k,q,p));
        p=q;
      }
    }
  }
});

test('Paysage · 24 sculptures, niveaux proches et lointains à la même emprise, un seul dessin chacune',()=>{
  let total=0;
  const check=(id,build)=>{
    const counts=[];
    for(const fine of [true,false]){
      const group=build(id,fine);
      assert.equal(group.children.length,1);
      const box=new w.Box3().setFromObject(group),size=box.getSize(new w.Vector3());
      close(size.x,1);close(size.z,1);close(box.max.y,1);
      const geometry=group.children[0].geometry;
      for(const field of ['position','normal','color','vein']){
        assert.ok(geometry.attributes[field].array.every(Number.isFinite),id);
      }
      counts.push(geometry.attributes.position.count/3);w.disposeBoard(group);
    }
    assert.ok(counts[0]>counts[1]&&counts[1]<=380&&counts[0]<8500,id);
    total++;
  };
  for(const name of Object.keys(w.naturalSize))check(name,w.naturalModel);
  for(const t of towns)check(w.vistaId(t.id),w.escarpment);
  assert.equal(total,24);
});
test('Paysage · 32 cellules au plus par image, rayonnement à 360°, ancrage commun au relief et sortie du volume',()=>{
  const cover=new w.RegionalCover(),p=w.stations[24].at;
  const view=w.localChart(k.point(p.x,p.z),land),near=new Map();
  function take(q,d){if(!q.s.grand&&d<68**2)near.set(q.s,q.h);}
  for(let i=0;i<20;i++){
    const n=cover.loaded.size;
    cover.update(k,view,p.x,1.8,p.z,take);
    assert.ok(cover.loaded.size-n<=32);
  }
  assert.equal(cover.loaded.size,377);
  const corners=[0,0,0,0];
  for(const [s,h] of near){
    close(land.sample(point(s)),h,.00002);
    corners[(s.x<p.x?1:0)+(s.z<p.z?2:0)]++;
  }
  assert.ok(corners.every(n=>n>1));
  cover.update(k,view,p.x,200,p.z,take);assert.equal(cover.loaded.size,0);
  cover.update(k,view,p.x,1.8,p.z,take);assert.equal(cover.loaded.size,32);
  cover.clear();assert.equal(cover.loaded.size,0);
});

test('Traversée · gué, vase et dangers thermiques V231, mêmes matériaux pour les bottes et la vue',()=>{
  const samples=[
    [-889.286,302.935,1,'water',.48,0],
    [-910.869,772.692,2,'mud',.38,0],
    [-572.529,1088.446,3,'lava',.6,34],
    [-595.34,1106.001,3,'lava',.6,6],
  ];
  for(const [x,z,id,surface,traction,damage] of samples){
    const data=w.depositAt(x,z),p={x,z};
    assert.equal(w.materialOf(data),id);
    assert.deepEqual([data.surface,data.traction,data.damage],[surface,traction,damage]);
    assert.ok(w.trouble(x,z)?.length>9);
    assert.equal(w.inStream(point(p),land,1),id===1);
    const s=structuredClone(base),e=at(s,p,{x:x+.6,z}),c=w.neutral();
    c.forward=1;
    w.step(s,c);
    assert.ok(e.motion>0&&e.motion<=3.85*traction+.0001,[x,z,e.motion].join(','));
  }
  assert.equal(w.depositAt(0,0),undefined);
  assert.equal(w.trouble(0,0),undefined);
  for(const t of towns)for(const p of t.route)assert.equal(w.depositAt(p.at.x,p.at.z),undefined);
});
