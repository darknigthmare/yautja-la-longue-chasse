import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {newFlight,stepFlight,flightInfo,flightAction,flightFrame,isPlanetFlight,saveFlight,restoreFlight,excavateEarth} from '../app/game/spee/planetFlight.ts';
import {buildScanContacts,publishContacts,scanTop} from '../app/game/spee/planetScanContacts.ts';
import {surfaceHeight,surfacePoint} from '../app/game/spee/planetSurface.ts';
import {footing,occupiedAt} from '../app/game/spee/planetWalk.ts';
import {citySurveys,flightRoof,streamedRegions,entranceHint} from '../app/game/spee/planetObstacles.ts';
import {roofSurface} from '../app/game/spee/planetRoofs.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,sprint:false};
const home={lat:24.3,lon:9.5,altitude:surfaceHeight(24.3,9.5)};
const chart=tangent(home.lat,home.lon);
const point=(x,z)=>{const p=chart.foot(x,z);return [p.lon,p.lat];};
const south=z=>advanceGeo(home,Math.PI,z);
const close=(a,b,tolerance=.003)=>assert.ok(Math.abs(a-b)<tolerance,a+' != '+b);
const distance=f=>inverseGeo(home,f).metres;

function walker(){
  const s=newFlight(home,START_JD,home.altitude+3);
  flightAction(s,'interact');
  for(let i=0;i<100&&!s.onFoot;i++)stepFlight(s,idle,.05);
  assert.ok(s.onFoot);
  s.fast=3;
  return s;
}
function walk(s,metres,direction=1){
  const cmd={...idle,forward:direction,sprint:true};
  const dt=metres/(7.2*16);
  stepFlight(s,cmd,dt);
}
async function scan(t,faces){
  const v=[],indices=[];
  for(const [z0,h0,z1,h1,w=9] of faces){
    const i=v.length/3;
    v.push(-w,h0,z0,w,h0,z0,w,h1,z1,-w,h1,z1);
    // Opposite windings are intentional.
    indices.push(i,i+1,i+2,i+3,i+2,i);
  }
  const index=await buildScanContacts(home,new Float32Array(v),new Uint16Array(indices),()=>false);
  publishContacts(t,[index]);t.after(()=>publishContacts(t,[]));
}
function install(t,buildings=[],roads=[]){
  const id='mvt-test-level';
  const survey={id,name:id,trees:[],roads,parks:[],buildings,water:[],
    bounds:[home.lon-.002,home.lat-.002,home.lon+.002,home.lat+.002]};
  streamedRegions.set(id,survey);
  t.after(()=>streamedRegions.delete(id));
  return citySurveys(home.lat,home.lon,250).find(d=>d.id===id);
}
function storage(t){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const map=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)}});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;});
}
const ramp=[13,-.1,30,5];
test('PLY feet follow a ramp and the lower of two decks, never climb a wall or fall off an edge',async t=>{
  await scan(t,[ramp,[30,5,72,5],[42,9,55,9],[63,5,63,12]]);
  const s=walker();
  walk(s,39);
  assert.equal(s.deck,'scan');
  close(s.altitude,home.altitude+5);
  close(distance(s),48);
  assert.equal(flightFrame(s,1/60).deck,'scan');
  assert.equal(isPlanetFlight(s),true);
  assert.equal(isPlanetFlight({...s,altitude:s.altitude+.25}),false);
  assert.equal(isPlanetFlight({...s,deck:'roof'}),false);
  assert.equal(isPlanetFlight({...s,deck:undefined}),false);
  assert.equal(occupiedAt(s,s.altitude+.31,s.altitude+2.4,.42),false);
  assert.equal(occupiedAt(s,s.altitude+.31,s.altitude+5,.42),true);
  const upper=footing(s,home.altitude+9,0,true);
  close(upper.altitude,home.altitude+9);
  flightAction(s,'recall');
  assert.equal(s.recall,undefined,'the overpass blocks extraction, no search through floors');
  assert.equal(s.recallIssue,'terrain');
  walk(s,36);
  assert.equal(s.obstacle,'building');
  assert.ok(distance(s)>62&&distance(s)<63);
  walk(s,37,-1);
  assert.ok(s.deck&&s.altitude<home.altitude+5);
  walk(s,14,-1);
  assert.equal(s.deck,undefined);
  assert.ok(isPlanetFlight(s));
  assert.match(excavateEarth(s),/protégée/);
});

test('returning to the ramp retraces elevated turns and clearing the PLY restores a safe hover',async t=>{
  storage(t);
  await scan(t,[ramp,[30,5,56,5]]);
  const s=walker();
  walk(s,70);
  assert.equal(s.deck,'scan');
  assert.ok(distance(s)>55&&distance(s)<=56);
  assert.equal(s.obstacle,'slope');
  stepFlight(s,{...idle,right:1},.04);
  assert.ok(s.route.some(p=>Number.isFinite(p.level)));
  assert.equal(isPlanetFlight(s),true);
  assert.equal(saveFlight(s),true);
  const back=restoreFlight();
  assert.equal(back.deck,'scan');close(back.altitude,s.altitude);
  flightAction(back,'guide');
  for(let i=0;i<200&&back.auto;i++)stepFlight(back,idle,.05);
  assert.equal(back.deck,undefined);
  assert.ok(distance(back)<13);
  publishContacts(t,[]);
  stepFlight(s,idle,.05);
  assert.equal(s.onFoot,false);
  assert.equal(s.recovery,'building');
  assert.ok(s.agl>=12&&isPlanetFlight(s));
  const recovered=restoreFlight();
  assert.equal(recovered.onFoot,false);
  assert.ok(isPlanetFlight(recovered));
});

test('a connected PLY ramp reaches an OSM roof, stops at a courtyard and anchors a complete roof hoist',async t=>{
  storage(t);
  const ring=[point(-12,30),point(12,30),point(12,75),point(-12,75)];
  const holes=[[point(-2,64),point(-2,69),point(2,69),point(2,64)]];
  const d=install(t,[{id:'hangar',ring,holes,height:6,roofShape:'flat'}]);
  const b=d.building([...d.cells.values()][0].buildings[0]);
  await scan(t,[[13,-.1,30.2,b.roof-home.altitude]]);
  const s=walker();
  walk(s,38);
  assert.equal(s.deck,'roof');
  close(s.altitude,b.roof);
  assert.ok(isPlanetFlight(s));
  const edge=structuredClone(s);
  walk(edge,26);
  assert.ok(distance(edge)>63&&distance(edge)<64.1);
  assert.equal(flightInfo(s).enabled,false);
  flightAction(s,'recall');
  assert.equal(s.recall?.phase,'launch',JSON.stringify(flightInfo(s).recall));
  close(s.recall.end,b.roof+16);
  let hoisted=false;
  for(let i=0;i<600&&s.onFoot;i++){
    stepFlight(s,idle,.05);
    if(s.recall?.phase==='hoist'&&!hoisted){
      hoisted=true;assert.ok(isPlanetFlight(s));
      assert.ok(saveFlight(s));
      const lowered=restoreFlight();
      assert.equal(lowered.recall.phase,'hoist');
      flightAction(lowered,'recall');
      for(let j=0;j<600&&lowered.recall;j++)stepFlight(lowered,idle,.05);
      assert.equal(lowered.recall,undefined);
      assert.equal(lowered.deck,'roof');
      assert.ok(lowered.onFoot&&isPlanetFlight(lowered));
      close(lowered.altitude,b.roof);
    }
  }
  assert.ok(hoisted);
  assert.ok(!s.onFoot&&s.altitude>=b.roof+16-.01);
  assert.equal(s.deck,undefined);
  assert.ok(isPlanetFlight(s));
});

test('bridge centreline rises continuously above an independent underpass, with a solid visible underside',t=>{
  install(t,[],[{id:'bridge',line:[point(0,13),point(0,43),point(0,73)],kind:'footway',width:4,bridge:true}]);
  const s=walker();
  walk(s,34);
  assert.equal(s.deck,'bridge');
  const floor=surfaceHeight(s.lat,s.lon);
  assert.ok(s.altitude>floor+4);
  const below=footing(s,floor,0);
  assert.equal(below.deck,undefined);close(below.altitude,floor);
  assert.ok(isPlanetFlight(s));
  assert.equal(flightRoof(s.lat,s.lon,.42,2.4),null);
  assert.ok(flightRoof(s.lat,s.lon,9)>=s.altitude);
  const city=new PlanetCity();
  t.after(()=>city.dispose());
  for(let i=0;i<900;i++){city.update(flightFrame(s,1/60));if(!city.stats.queued)break;}
  let mesh;
  city.root.traverse(m=>{if(m.name==='OSM · voirie')mesh=m;});
  assert.ok(mesh);
  const bounds=mesh.geometry.boundingBox;
  close(bounds.max.y,s.altitude+.92,.55);
  const pier=south(33);
  const ground=surfaceHeight(pier.lat,pier.lon);
  assert.equal(footing(pier,ground,0),undefined,'a support blocks the lower level');
  assert.ok(occupiedAt(pier,ground+.35,ground+2.35,.42));
  const guard=advanceGeo(s,Math.PI/2,1.75);
  assert.equal(footing(guard,s.altitude,.2,true),undefined,'parapet blocks the exit');
  assert.ok(occupiedAt(guard,s.altitude+.35,s.altitude+2,.42));
  assert.ok(bounds.max.y-bounds.min.y>5);
  walk(s,34);
  assert.equal(s.deck,undefined);
  close(s.altitude,surfaceHeight(s.lat,s.lon));
  assert.ok(isPlanetFlight(s));
});

test('roof grade is sampled on the two actual pitches, and steep PLY faces never provide a foothold',async t=>{
  const b={id:'a',height:12,base:0,roof:12,roofHeight:2,roofShape:'gabled',
    ring:[{x:-8,z:-4},{x:8,z:-4},{x:8,z:4},{x:-8,z:4}],holes:[]};
  for(let z=-4;z<=4;z++){
    const p=roofSurface(b,0,z);
    close(p.height,12-.5*Math.abs(z));close(p.grade,.5);
  }
  await scan(t,[[22,4,23,9]]);
  const p={...south(22.5),altitude:home.altitude};
  assert.ok(scanTop(p,.1)>home.altitude+6);
  assert.equal(scanTop(p,0,0,12,.7),null);
  assert.equal(footing(p,home.altitude+6.5,.4,true),undefined);
  assert.equal(surfacePoint(p.lat,p.lon).wet,false);
});

test('the shipped Singapore crossing remains continuous over the water at pedestrian sample spacing',async()=>{
  const {default:singapore}=await import('../app/game/spee/data/osm-singapore.json',{with:{type:'json'}});
  const route=singapore.roads.find(r=>r.id==='w21.0'&&r.bridge);
  assert.ok(route);
  const line=route.line.map(([lon,lat])=>({lon,lat}));
  let y=surfaceHeight(line[0].lat,line[0].lon),metres=0,wet=0,steps=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],path=inverseGeo(a,line[i]),count=Math.ceil(path.metres/.31);
    const step=path.metres/count;
    for(let j=1;j<=count;j++){
      const p=advanceGeo(a,path.heading,j*step);
      const ground=surfacePoint(p.lat,p.lon);
      const level=footing(p,y,step,true,ground);
      assert.equal(level?.deck,'bridge','gap after '+metres.toFixed(2)+' m');
      assert.ok(Math.abs(y-level.altitude)<.24);
      y=level.altitude;
      if(ground.wet)wet+=step;
      metres+=step;steps++;
    }
  }
  close(metres,405.662,.01);close(wet,256.38,.1);
  assert.equal(steps,1310);
});

const rectangle=(left=-8,right=8,front=18,back=38)=>[
  point(left,front),point(right,front),point(right,back),point(left,back)];
test('the open door, three storeys and two opposed flights form one retraceable walk',async t=>{
  storage(t);
  const {roomOf}=await import('../app/game/spee/planetRooms.ts');
  const d=install(t,[{id:'arcade',height:9.6,levels:3,ring:rectangle()}]);
  const b=d.building([...d.cells.values()][0].buildings[0]);
  const layout=roomOf(b);
  assert.ok(layout);
  const s=walker();
  const hint=s=>entranceHint(s.lat,s.lon,s.altitude,s.deck);
  assert.match(hint(s),/Entrée simulée.*180°/);
  walk(s,12);
  assert.match(hint(s),/niveau 1\/3/);
  assert.equal(s.deck,'inside');close(s.altitude,layout.base);
  flightAction(s,'recall');assert.equal(s.recall,undefined);
  walk(s,6);
  assert.equal(s.deck,'steps');assert.ok(s.altitude>layout.base+1);
  assert.equal(isPlanetFlight(s),true);
  assert.equal(saveFlight(s),true);
  const back=restoreFlight();
  assert.equal(back.deck,'steps');close(back.altitude,s.altitude);
  walk(back,9);assert.equal(back.deck,'inside');close(back.altitude,layout.base+3.2);
  const shift=(s,metres)=>stepFlight(s,{...idle,right:-1,sprint:true},metres/(7.2*16));
  const rail=structuredClone(s);
  shift(rail,3);
  assert.equal(rail.obstacle,'building');
  shift(back,2.45);walk(back,16,-1);
  assert.equal(back.deck,'inside');close(back.altitude,layout.base+6.4);
  assert.match(hint(back),/niveau 3\/3/);
  assert.ok(isPlanetFlight(back));
  walk(back,5,-1);
  assert.equal(back.obstacle,'building','upper storey does not exit through the entrance below');
  flightAction(back,'guide');
  for(let i=0;i<200&&back.auto;i++)stepFlight(back,idle,.05);
  assert.equal(back.deck,undefined);
  assert.ok(distance(back)<13);
  assert.equal(isPlanetFlight(back),true);
  streamedRegions.delete(d.id);
  const recovered=restoreFlight();
  assert.equal(recovered.onFoot,false);assert.equal(recovered.recovery,'building');
  assert.ok(isPlanetFlight(recovered));
});


test('a flat terrace has a real stairwell, three landings and a safe descent, including a save on the roof',async t=>{
  storage(t);
  const {roomOf,localPoint,hatch,furnishings}=await import('../app/game/spee/planetRooms.ts');
  const {districtGeometry}=await import('../app/game/spee/cityArchitecture.ts');
  const d=install(t,[{id:'arcade',height:9.6,levels:3,ring:rectangle(),roofShape:'flat'}]);
  const b=d.building([...d.cells.values()][0].buildings[0]);
  const room=roomOf(b);
  assert.equal(hatch(room).length,4);
  const s=walker(),shift=(s,d)=>stepFlight(s,{...idle,right:-Math.sign(d),sprint:true},Math.abs(d)/(7.2*16));
  walk(s,27);
  assert.match(entranceHint(s.lat,s.lon,s.altitude,s.deck),/escalier vers le toit/);
  shift(s,2.45);walk(s,16,-1);shift(s,-2.45);walk(s,16);
  assert.equal(s.deck,'roof');close(s.altitude,b.roof);
  assert.ok(isPlanetFlight(s));assert.ok(saveFlight(s));
  const back=restoreFlight();assert.equal(back.deck,'roof');
  walk(back,16,-1);
  assert.equal(back.deck,'inside');close(back.altitude,room.base+6.4);
  shift(back,2.45);walk(back,16);shift(back,-2.45);walk(back,27,-1);
  assert.equal(back.deck,undefined);assert.ok(distance(back)<13);
  for(const a of furnishings(room,1)){
    const pos=localPoint(room,a.u,a.v),[lon,lat]=point(pos.x,pos.z);
    assert.equal(footing({lat,lon},room.base+room.floor,.2,true),undefined);
    assert.ok(occupiedAt({lat,lon},room.base+room.floor+.4,room.base+room.floor+2.35,.2));
  }
  const geo=districtGeometry(d,[b],'all');
  const p=geo.getAttribute('position'),index=geo.getIndex();
  let area=0;
  for(let i=0;i<index.count;i+=3){
    const tri=[i,i+1,i+2].map(j=>index.getX(j));
    if(tri.some(j=>geo.getAttribute('district').getX(j)!==4||Math.abs(p.getY(j)-b.roof)>.002))continue;
    const [a,c,e]=tri.map(j=>({x:p.getX(j),z:p.getZ(j)}));
    area+=Math.abs((c.x-a.x)*(e.z-a.z)-(c.z-a.z)*(e.x-a.x))*.5;
  }
  // Measure only the slab, independent of the cornice and the flush upper tread.
  close(area,16*20-2.12*(room.end-room.start),.08);
  geo.dispose();
});

test('rooftop services follow inferred parcels, stay clear of doors and collide at their rendered height',async t=>{
  const {appliances,roofContact,serviceFaces}=await import('../app/game/spee/roofServices.ts');
  const {localAxes,roomOf}=await import('../app/game/spee/planetRooms.ts');
  const {districtGeometry}=await import('../app/game/spee/cityArchitecture.ts');
  const lot={id:'atelier-8',ring:rectangle(-8,8,18,57),height:9.85,estimated:true};
  const d=install(t,[lot]);
  const b=d.building([...d.cells.values()][0].buildings[0]),room=roomOf(b);
  assert.ok(room?.terrace);
  const styles=new Set();
  for(let i=0;i<150;i++){
    const house={...b,id:'toit-'+i};
    const items=appliances(house);
    assert.deepEqual(items,appliances({...house}));
    assert.ok(items.length<=2);
    for(const h of items){
      styles.add(h.kind);
      const vertices=[];
      for(const fine of [true,false]){
        serviceFaces(h,b.roof,fine,(a,b,c,d,lo,hi)=>vertices.push([a,lo],[b,lo],[c,hi],[d,hi]));
      }
      close(Math.max(...vertices.map(v=>v[1])),b.roof+h.height);
      assert.ok(vertices.every(([p])=>Math.abs(p.x)<8&&p.z>=18&&p.z<=57));
      close(roofContact(house,h.x,h.z,0),h.height);
    }
  }
  assert.deepEqual([...styles].sort(),['plant','solar','tank','vent']);
  for(const flag of [{minHeight:5},{roofShape:'gabled'},{closed:true},{estimated:false},{clipped:true},{holes:[b.ring]}])
    assert.equal(appliances({...b,...flag}).length,0);
  assert.ok(appliances(b).length);
  for(const h of appliances(b)){
    const {u,v}=localAxes(room,h.x,h.z);
    assert.ok(u< -2.2||u>4.74||v<room.start-2||v>room.end+2);
    const [lon,lat]=point(h.x,h.z);
    close(flightRoof(lat,lon,.2),b.roof+h.height);
    assert.equal(footing({lat,lon},b.roof,.1,true),undefined);
  }
  for(const lod of ['all','shell']){
    const geo=districtGeometry(d,[b],lod);
    assert.ok(geo.getAttribute('district').array.includes(17));
    geo.computeBoundingBox();assert.ok(geo.boundingBox.max.y>b.roof);
    geo.dispose();
  }
});

test('the upper deck honours supplied elevation and clearance tags independently of road regulations',async t=>{
  const {streetStyle}=await import('../app/game/spee/osmStyles.ts');
  const parse=tags=>streetStyle(k=>tags[k],true);
  assert.deepEqual(parse({maxheight:3.1,oneway:'-1'}),{oneway:-1});
  assert.deepEqual(parse({'bridge:clearance':'6.5 m'}),{clearance:6.5});
  assert.deepEqual(parse({'bridge:clearance':Infinity,ele:99999}),{});
  const height=surfaceHeight(south(66).lat,south(66).lon)+8;
  const survey=install(t,[],[
    {id:'h',width:8,kind:'primary',bridge:true,line:[point(0,16),point(0,116)],elevation:height,oneway:-1},
    {id:'clear',width:8,kind:'primary',bridge:true,line:[point(30,16),point(30,116)],clearance:6.5}]);
  const roads=[...survey.cells.values()].flatMap(c=>c.roads);
  assert.equal(roads[0].oneway,-1);
  const s=walker();walk(s,57);
  assert.equal(s.deck,'bridge');close(s.altitude,height);
  const [lon,lat]=point(30,66);
  assert.equal(roads[1].deck.source,'clearance');
  const y=surfaceHeight(lat,lon)+6.5+.36;
  close(footing({lat,lon},y,0,true).altitude,y);
});

test('OSM vehicles use resident one-way road segments, hold at the walker, move on and unload',t=>{
  install(t,[],[
    {id:'street',line:[point(-162,0),point(0,0),point(162,0)],kind:'primary',width:7,oneway:1},
    {id:'walking',line:[point(0,-100),point(0,100)],kind:'footway',width:6}
  ]);
  const city=new PlanetCity();
  t.after(()=>city.dispose());
  const frame={...home,agl:0,time:0,jd:START_JD,thermal:false,speed:0,onFoot:true};
  for(let i=0;i<900;i++){city.update(frame);if(!city.stats.queued)break;}
  const traffic=city.stats.traffic,mesh=city.root.getObjectByName('OSM · circulation simulée');
  assert.equal(traffic.lanes,2);
  assert.ok(mesh&&mesh.count>0);
  const x=()=>mesh.instanceMatrix.array[12];
  const before=x();
  city.update(frame);
  assert.equal(x(),before);
  frame.time+=.1;
  city.update(frame);
  assert.ok(x()>before);
  for(let i=0;i<138;i++){
    frame.time+=.1;city.update(frame);
    assert.ok(mesh.count<=36);
    for(let j=0;j<mesh.count;j++)close(mesh.instanceMatrix.array[16*j+14],0,.02);
  }
  assert.ok(traffic.stopped);
  assert.equal(traffic.turns,0);
  for(let i=0;i<120;i++){frame.time+=.1;city.update({...frame,agl:7,onFoot:false});}
  assert.ok(traffic.turns);
  city.update({...frame,agl:20000});assert.equal(traffic.cars,0);assert.equal(mesh.parent,null);
});

test('a public threshold in a concave L supports the whole staircase and keeps the missing wing empty',async t=>{
  const {roomOf,localPoint}=await import('../app/game/spee/planetRooms.ts');
  const {districtGeometry}=await import('../app/game/spee/cityArchitecture.ts');
  const ring=[[-8,18],[0,18],[8,18],[8,30],[22,30],[22,38],[-8,38]].map(q=>point(...q));
  const d=install(t,[{id:'arcade',height:9.6,levels:3,ring,publicDoor:1}]);
  const b=d.building([...d.cells.values()][0].buildings[0]);
  const p=roomOf(b);
  assert.equal(p?.publicDoor,1);
  close(p.front.x,0);close(p.front.z,18);
  const s=walker();
  assert.match(entranceHint(s.lat,s.lon,s.altitude,s.deck),/Entrée publique OSM/);
  walk(s,27);
  assert.equal(s.deck,'inside');close(s.altitude,p.base+3.2);
  const support=(x,z)=>{
    const [lon,lat]=point(x,z);
    return footing({lat,lon},p.base+3.2,.1,true)?.deck;
  };
  assert.equal(support(19,34),'inside');assert.equal(support(19,24),undefined);
  assert.equal(support(7.86,23),undefined,'outer wall blocks the body');
  const geometry=districtGeometry(d,[b],'all');
  const position=geometry.getAttribute('position'),index=geometry.getIndex();
  let area=0;
  for(let i=0;i<index.count;i+=3){
    const vertices=[i,i+1,i+2].map(j=>index.getX(j));
    if(vertices.some(j=>Math.abs(position.getY(j)-p.base-3.2)>.002))continue;
    const [a,c,e]=vertices.map(j=>({x:position.getX(j),z:position.getZ(j)}));
    area+=Math.abs((c.x-a.x)*(e.z-a.z)-(c.z-a.z)*(e.x-a.x))*.5;
  }
  assert.ok(Math.abs(area-(16*20+14*8-2.12*(p.end-p.start)))<2,area);
  geometry.dispose();
  const far=localPoint(p,0,p.end+1.5);
  close(far.x,0);
});

test('public doors are never relocated around a recess, a blocked threshold or a private shell',async()=>{
  const {planInterior}=await import('../app/game/spee/planetRooms.ts');
  const outline=[[-8,18],[0,18],[8,18],[8,24],[2.5,24],[2.5,38],[-8,38]];
  const ground=surfaceHeight(south(18).lat,south(18).lon);
  const house={height:9.6,base:ground,roof:ground+9.6,levels:3,holes:[],publicDoor:1,
    ring:outline.map(([x,z])=>({x,z}))};
  assert.equal(planInterior(house,outline.map(q=>point(...q))),undefined);
  house.ring[4].x=house.ring[5].x=6;
  assert.ok(planInterior(house,outline.map(q=>point(...q))));
  assert.equal(planInterior({...house,closed:true},outline.map(q=>point(...q))),undefined);
  assert.equal(planInterior({...house,publicDoor:2},outline.map(q=>point(...q))),undefined);
});

test('a signal releases a one-way lane after the simulated pedestrian clears the crossing',t=>{
  install(t,[],[{id:'street',line:[point(-162,0),point(0,0),point(162,0)],kind:'primary',
    width:7,oneway:1,crossings:[[1,'lights']],speedKmh:36}]);
  const city=new PlanetCity();
  t.after(()=>city.dispose());
  const frame={...home,agl:7,time:24,jd:START_JD,thermal:false,speed:0,onFoot:false};
  for(let i=0;i<900;i++){city.update(frame);if(!city.stats.queued)break;}
  const {traffic}=city.stats;
  assert.equal(traffic.street.pedestrians,1);
  let stopped=false,walking=false;
  for(let i=0;i<145;i++){
    frame.time+=.1;city.update(frame);
    if(traffic.stopped&&traffic.signals&&traffic.yielding)stopped=true;
    if(traffic.street.walking)walking=true;
  }
  assert.ok(walking&&stopped);
  assert.equal(traffic.turns,0);
  assert.equal(traffic.street.walking,0);
  for(let i=0;i<215;i++){frame.time+=.1;city.update(frame);}
  assert.ok(traffic.turns>0);
});

test('traffic attributes reference actual OSM road vertices in all five districts',async()=>{
  const {readFile}=await import('node:fs/promises');
  const data=async name=>JSON.parse(await readFile(new URL('../app/game/spee/data/osm-'+name+'.json',import.meta.url)));
  const {districts,closed}=await data('traffic');
  assert.equal(Object.keys(districts).length,5);
  let controlled=0,oneway=0,speed=0,marks=0,excluded=0;
  for(const [name,styles] of Object.entries(districts)){
    const {roads,buildings}=await data(name);
    assert.equal(new Set(closed[name]).size,closed[name].length);
    for(const i of closed[name]){assert.ok(buildings[i]);excluded++;}
    const lines=new Map(roads.map(r=>[r.id,r.line]));
    for(const [id,style] of Object.entries(styles)){
      const line=lines.get(id);
      assert.ok(line,name+' '+id);controlled++;
      if(style.oneway){assert.equal(Math.abs(style.oneway),1);oneway++;}
      if(style.speedKmh){assert.ok(style.speedKmh>0&&style.speedKmh<=160);speed++;}
      for(const [i,kind] of style.crossings??[]){
        assert.ok(line[i]);
        assert.ok(['marked','stop','signal','lights'].includes(kind));
        marks++;
      }
    }
  }
  assert.equal(excluded,444);
  assert.deepEqual({controlled,oneway,speed,marks},{controlled:1279,oneway:826,speed:212,marks:1091});
});
