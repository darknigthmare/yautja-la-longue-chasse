import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {START_JD} from '../app/game/spee/physics.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {readVectorTile,vectorCell} from '../app/game/spee/planetVector.ts';
import {citySurveys,platformHeight} from '../app/game/spee/planetObstacles.ts';
import {noteTile,streamedRegions} from '../app/game/spee/streamedRegions.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {railway,passenger,trainBlocks} from '../app/game/spee/planetRide.ts';
import {Railway} from '../app/game/spee/planetRail.ts';
import {schedule,running,trainAt,onLine} from '../app/game/spee/railSchedule.ts';
import {StreetTrains} from '../app/game/spee/StreetTrains.ts';
import {newFlight,stepFlight,flightAction,flightFrame,isPlanetFlight,flightInfo,stableState,saveFlight,restoreFlight} from '../app/game/spee/planetFlight.ts';

const centre={lat:48.2,lon:1.7},chart=tangent(centre.lat,centre.lon);
const coord=(x,z)=>{const {lat,lon}=chart.foot(x,z);return [lon,lat];};
const {x,y}=vectorCell(centre.lat,centre.lon);
const empty=readVectorTile({x:Math.floor(x),y:Math.floor(y)},new Uint8Array());
const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
function fixture(t){
  const surveys=[];
  for(const direction of [-1,1]){
    const id=direction<0?'a-west':'b-east',p=direction*195;
    // The survey posts disagree by 32 cm on the seam. The opposing track
    // remains 4 m away. Each tile has a different WGS84 origin.
    const roads=[0,-4].map(z=>({id:id+z,kind:'tram',width:2.7,line:[
      coord(direction*425,z),coord(direction*145,z),coord(direction*.16,z),
    ]}));
    const bounds=[Math.min(centre.lon,coord(direction*460,0)[0]),centre.lat-.002,
      Math.max(centre.lon,coord(direction*460,0)[0]),centre.lat+.002];
    const squares=[{kind:'platform',ring:[coord(p-41,2.1),coord(p+41,2.1),coord(p+41,5.5),coord(p-41,5.5)]}];
    const data={...empty,id,bounds,roads,squares};
    streamedRegions.set(id,data);noteTile(data,1);surveys.push(data);
  }
  t.after(()=>{for(const data of surveys){noteTile(data,-1);streamedRegions.delete(data.id);}});
  const parts=citySurveys(centre.lat,centre.lon,25).filter(d=>surveys.some(s=>s.id===d.id));
  assert.equal(parts.length,2);
  return parts;
}
const point=(network,line,s)=>{
  const {x,z}=onLine(line,s);
  const {lat,lon}=network.chart.foot(x,z);return {lat,lon};
};
function station(t){
  const districts=fixture(t),s=newFlight(centre,START_JD);
  const network=railway(s);network.connect(districts,0);
  const line=network.lines.find(q=>q.stops.length===2);
  assert.ok(line);
  const run=schedule(line),dwell=run.legs[0];
  const time=(dwell.end+1-line.seed%run.period+run.period)%run.period;
  const [car]=trainAt(line,time);
  const stop=advanceGeo(point(network,line,car.s),Math.PI,3.55);
  const ship=advanceGeo(stop,Math.PI,64);
  Object.assign(s,{lat:stop.lat,lon:stop.lon,time,ship:{lat:ship.lat,lon:ship.lon,heading:0},onFoot:true,
    deck:'quay',agl:0,altitude:surfaceHeight(stop.lat,stop.lon)+platformHeight});
  return {s,line,network,districts,car};
}

test('two tangent surveys share a continuous track in both directions without welding parallel lines',t=>{
  const districts=fixture(t),network=new Railway();
  network.connect(districts.toReversed(),0);
  assert.equal(network.lines.length,2);
  for(const line of network.lines){
    assert.ok(Math.abs(line.length-850)<.01,line.length);
    assert.equal(line.pieces.length,4);
    for(let d=421;d<429;d+=.25){
      const step=inverseGeo(point(network,line,d),point(network,line,d+.25));
      assert.ok(Math.abs(step.metres-.25)<.001);
    }
  }
  const lines=network.lines;
  network.connect(districts,25);
  assert.equal(network.lines,lines);
  const route=lines.find(q=>q.stops.length);
  assert.equal(route.stops.length,2);
  const {legs}=schedule(route);
  assert.equal(legs.length,3);
  assert.equal(legs[0].depart-legs[0].end,12);
  for(let t=legs[0].end-9;t<legs[0].depart+9;t+=.05){
    const t0=t-route.seed;
    const before=running(route,t0),after=running(route,t0+.05);
    assert.ok(Math.abs(before.speed-after.speed)<=.056001);
    assert.ok(after.head>=before.head-1e-8);
  }
  const at=legs[0].end+3-route.seed;
  assert.deepEqual(trainAt(route,at),trainAt(route,at+1));
  assert.ok(Math.abs(running(route,at).wait-9)<1e-6);
});

test('appending and dropping neighbouring tiles preserve the couplers and the service clock',t=>{
  const districts=fixture(t),network=new Railway();
  network.connect([districts[1]],0);
  const before=network.lines.find(q=>q.stops.length===1),run=schedule(before);
  const time=run.legs[0].end+2-before.seed;
  const here=point(network,before,trainAt(before,time)[0].s);
  network.connect(districts,time);
  const through=network.lines.find(q=>q.id===before.id);
  assert.ok(inverseGeo(point(network,through,trainAt(through,time)[0].s),here).metres<.01);
  assert.ok(Math.abs(running(through,time).wait-10)<.01);
  network.connect([districts[1]],time+3);
  const after=network.lines.find(q=>q.id===before.id);
  assert.ok(inverseGeo(point(network,after,trainAt(after,time+3)[0].s),here).metres<.01);
  assert.ok(Math.abs(running(after,time+3).wait-7)<.01);
});

test('a player waits for a train at grade and boards only at rest beside the surveyed platform',t=>{
  const {s,network,line,car}=station(t),centre=point(network,line,car.s);
  const near=advanceGeo(centre,Math.PI,1.55);
  assert.ok(!trainBlocks(s,advanceGeo(centre,Math.PI,1.8),s.altitude));
  assert.ok(trainBlocks(s,near,s.altitude));
  assert.ok(!trainBlocks(s,near,s.altitude-8));
  assert.ok(!trainBlocks(s,near,s.altitude+8));
  const later={...s,time:s.time+22};
  flightAction(later,'interact');
  assert.equal(later.deck,'quay');
  assert.match(flightInfo(s).prompt,/Monter · Tramway/);
  const old=structuredClone(s.ship);
  flightAction(s,'interact');
  assert.equal(s.deck,'train');
  assert.ok(passenger(s)?.doors);
  flightAction(s,'recall');
  assert.equal(s.recall,undefined);
  flightAction(s,'interact');
  assert.equal(s.deck,'quay');
  assert.deepEqual(s.ship,old);
});

test('real-time ride, view, save on the last safe platform, next-stop request and disembarkation',t=>{
  const {s,districts}=station(t),here={...s},old=structuredClone(s.ship);
  assert.ok(isPlanetFlight(s));
  flightAction(s,'interact');
  flightAction(s,'view');
  assert.equal(s.deck,'train');assert.equal(s.third,false);
  const view=new StreetTrains(),parent=new Group(),district=districts[0];
  t.after(()=>view.dispose());
  view.update(flightFrame(s,1/60),district,tangent(district.lat,district.lon),parent);
  const cabin=parent.getObjectByName('Rame · intérieur');
  assert.ok(cabin?.visible);
  for(const m of cabin.children)assert.ok(m.count>0&&m.count<=m.instanceMatrix.count);
  flightAction(s,'view');
  view.update(flightFrame(s,1/60),district,tangent(district.lat,district.lon),parent);
  assert.ok(!cabin.visible);
  for(let i=0;i<40;i++)stepFlight(s,idle,1);
  assert.ok(s.speed>7&&inverseGeo(s,here).metres>140);
  assert.equal(passenger(s)?.doors,0);
  assert.ok(isPlanetFlight(s));
  const save=stableState(s);
  assert.equal(save.deck,'quay');
  assert.ok(inverseGeo(save,here).metres<.05);
  const storage=new Map(),storageBefore=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}});
  t.after(()=>{if(storageBefore)Object.defineProperty(globalThis,'localStorage',storageBefore);else delete globalThis.localStorage;});
  assert.equal(saveFlight(s),true);
  assert.equal(restoreFlight()?.deck,'quay');
  flightAction(s,'interact');
  assert.match(flightInfo(s).prompt,/Annuler/);
  for(let i=0;i<80&&s.deck==='train';i++)stepFlight(s,idle,.5);
  assert.equal(s.deck,'quay');
  assert.ok(inverseGeo(s,here).metres>368);
  assert.equal(s.speed,0);assert.deepEqual(s.ship,old);
  assert.ok(isPlanetFlight(s));
  assert.equal(passenger(s),undefined);
});
