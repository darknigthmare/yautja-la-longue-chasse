import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldQaModelV64} from '../scripts/homeworld-qa-model-v64.mjs';

const api=homeworldQaModelV64(process.cwd(),[
 'homeworldWorldV77.ts','homeworldConnectorArtV82.ts','homeworldLiftCabinV82.ts',
 'homeworldLiftPaintV82.ts','homeworldLiftStationV83.ts','homeworldGeometryV64.ts',
]);
const lift=api.HOMEWORLD_CONNECTORS_V77.find(row=>row.id==='clan-lift');
const art=api.homeworldConnectorArtV82(lift.id),layout=api.homeworldConnectorPlacementV82(lift);
const owner='2026-12-02T10:00:00.000Z';
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('upper terrace hides only machinery below its measured native front edge',()=>{
 const window=api.homeworldLiftPaintWindowV82(lift,'+1',null,art,layout);
 assert(window);
 const front=Math.max(...art.upperSupportPixels.map(point=>point.y));
 near(window.bottom,layout.top+front*layout.scale);
 assert(window.bottom>layout.upper.y,'the complete upper flat floor remains visible');
 const clipped=api.homeworldLiftPaintClipV82(window,layout);
 assert(clipped.visible);
 near(parseFloat(clipped.clipPath.split(' ')[2]),layout.top+layout.height-window.bottom);
 assert.equal(api.homeworldLiftPaintWindowV82(lift,'0',null,art,layout),null);
 for(const connector of api.HOMEWORLD_CONNECTORS_V77.filter(row=>row.kind!=='lift')){
  const native=api.homeworldConnectorArtV82(connector.id),box=api.homeworldConnectorPlacementV82(connector);
  assert.equal(api.homeworldLiftPaintWindowV82(connector,connector.to.levelId,null,native,box),null);
 }
});

test('one world-space edge aligns the upper cabin floor and the gantry without showing a cabin on the floor below',()=>{
 const window=api.homeworldLiftPaintWindowV82(lift,'+1',null,art,layout);
 const initial=api.createHomeworldLiftStationV83(owner);
 const lower=api.homeworldLiftCabinPlacementV82(lift,'+1',null,initial);
 assert.equal(api.homeworldLiftPaintClipV82(window,lower).visible,false);
 const upper=api.homeworldLiftCabinPlacementV82(lift,'+1',null,{...initial,position:1});
 const paint=api.homeworldLiftPaintClipV82(window,upper);
 assert(paint.visible);
 near(upper.foot.x,layout.upper.x);near(upper.foot.y,layout.upper.y);
 assert(upper.foot.y<window.bottom,'the passenger contact stays above the occluded machinery');
 const clipBottom=parseFloat(paint.clipPath.split(' ')[2]);
 near(upper.top+upper.height-clipBottom,window.bottom);
 const unchanged=api.homeworldLiftPaintClipV82(null,lower);
 assert.equal(unchanged.visible,true);assert.equal(unchanged.clipPath,undefined);
});

test('empty calls emerge continuously through the fixed upper edge and do not move its dock',()=>{
 const window=api.homeworldLiftPaintWindowV82(lift,'+1',null,art,layout);
 let state=api.callHomeworldLiftV83(api.createHomeworldLiftStationV83(owner),lift,true);
 let lastTop=Infinity,firstVisible=false,arrived=false;
 for(let n=0;n<100;n++){
  const result=api.stepHomeworldLiftCallV83(state,.1);state=result.state;
  const cabin=api.homeworldLiftCabinPlacementV82(lift,'+1',null,state);
  assert(cabin.top<=lastTop+1e-7);lastTop=cabin.top;
  const paint=api.homeworldLiftPaintClipV82(window,cabin);
  if(paint.visible)firstVisible=true;
  else assert(!firstVisible,'an approaching cabin never disappears again');
  if(result.arrived){arrived=true;break;}
 }
 assert(arrived);assert(firstVisible);assert.equal(state.position,1);assert.equal(state.journey,null);
 assert(api.homeworldLiftAtSocketV83(state,lift.id,true));
});

test('both passenger directions keep full shaft, matching foot/elevation and supported ordinary egress',()=>{
 for(const reverse of [false,true]){
  const source=reverse?lift.to:lift.from,target=reverse?lift.from:lift.to;
  let actor={...api.createHomeworldWorldActorV77(),...source.point};
  let transit=api.beginHomeworldTransitV77(source.levelId,actor,true);
  let state={...api.createHomeworldLiftStationV83(owner),position:reverse?1:0},done=false;
  assert(transit);
  for(let n=0;transit&&n<400;n++){
   const result=api.stepHomeworldTransitV77(transit,actor,1/60);
   actor=result.actor;state=api.homeworldLiftPassengerV83(state,result.transit??transit,lift,result.done);
   const cabin=api.homeworldLiftCabinPlacementV82(lift,result.levelId,result.transit,state);
   const projected=api.homeworldProjectGroundV64(actor,result.elevation);
   near(cabin.foot.x,projected.x);near(cabin.foot.y,projected.y);
   if(result.transit)assert.equal(api.homeworldLiftPaintWindowV82(lift,result.levelId,result.transit,art,layout),null);
   transit=result.transit;done=result.done;
  }
  assert(done);assert.equal(state.position,reverse?0:1);
  assert.deepEqual({x:actor.x,y:actor.y},target.point);
  assert(api.homeworldWalkableV77(target.levelId,actor));
  for(let n=0;n<30;n++)actor=api.stepHomeworldWorldActorV77(actor,{moveX:0,climb:-1,jumpPressed:false},1/60,target.levelId);
  assert(actor.y<target.point.y-20,'ordinary controls leave the arrived dock on real floor');
 }
});

test('reload keeps the owner and parked cabin; interrupted passenger machinery finishes empty without changing a campaign save',()=>{
 const previousWindow=globalThis.window,rows=new Map(),storage={
  getItem:key=>rows.get(key)??null,setItem:(key,value)=>rows.set(key,value),
 };
 globalThis.window={sessionStorage:storage};
 try{
  const owner1=owner+':parked',parked={...api.createHomeworldLiftStationV83(owner1),position:1};
  const key1='yautja.homeworld.lift.v83.'+encodeURIComponent(owner1);
  storage.setItem(key1,JSON.stringify(parked));
  const restored=api.restoreHomeworldLiftStationV83(owner1);
  assert.deepEqual(restored,parked);
  const window=api.homeworldLiftPaintWindowV82(lift,'+1',null,art,layout);
  api.homeworldLiftPaintClipV82(window,api.homeworldLiftCabinPlacementV82(lift,'+1',null,restored));
  assert.deepEqual(JSON.parse(storage.getItem(key1)),parked);
  const owner2=owner+':interrupted',key2='yautja.homeworld.lift.v83.'+encodeURIComponent(owner2);
  storage.setItem('campaign-save','untouched campaign bytes');
  storage.setItem(key2,JSON.stringify({...api.createHomeworldLiftStationV83(owner2),position:.5,
   journey:{kind:'passenger',from:0,to:1,elapsed:2.7,duration:5}}));
  let state=api.restoreHomeworldLiftStationV83(owner2);
  assert.equal(state.position,.5);assert.equal(state.journey.kind,'empty-call');
  for(let n=0;state.journey&&n<100;n++)state=api.stepHomeworldLiftCallV83(state,.1).state;
  assert.equal(state.position,1);assert.equal(state.journey,null);
  assert.equal(state.ownerCreatedAt,owner2);
  assert.equal(storage.getItem('campaign-save'),'untouched campaign bytes');
 }finally{
  if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
 }
});
