import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldQaModelV64} from '../scripts/homeworld-qa-model-v64.mjs';

const api=homeworldQaModelV64(process.cwd(),[
 'homeworldWorldV77.ts','homeworldLiftCabinV82.ts','homeworldLiftStationV83.ts',
 'homeworldVisualLayersV78.ts','homeworldGeometryV64.ts',
]);
const lift=api.HOMEWORLD_CONNECTORS_V77.find(row=>row.id==='clan-lift');
const owner='2026-12-02T10:00:00.000Z';
const parked=(position)=>({...api.createHomeworldLiftStationV83(owner),position});
const cabinAt=(level,state,transit=null)=>api.homeworldLiftCabinPlacementV82(lift,level,transit,state);
const depth=(level,actor,elevation,transit,state,cabin)=>api.homeworldLiftCabinDepthV82(lift,level,actor,elevation,transit,state,cabin.depth);

test('the captured supported upper return at y2346 remains in front of its actual docked cabin',()=>{
 const actor={...api.createHomeworldWorldActorV77(),x:3250,y:2346},state=parked(1),cabin=cabinAt('+1',state);
 assert(api.homeworldWalkableV77('+1',actor));
 assert.equal(api.nearestHomeworldConnectorV77('+1',actor).connector.id,lift.id);
 const hero=api.homeworldSceneDepthV78(actor.y,520);
 assert.equal(hero,1439);assert.equal(cabin.depth,1442,'reproduce the native cabinet hiding the northward return');
 const fixed=depth('+1',actor,520,null,state,cabin);
 assert.equal(fixed,1438);assert(fixed<hero);
 assert.equal(cabin.depth,1442,'the source placement and canonical station remain unchanged');
});

test('both real boarding sockets and their supported short approach keep the passenger above only the available cabin',()=>{
 for(const [level,position]of [['0',0],['+1',1]]){
  const state=parked(position),socket=position?lift.to:lift.from,z=api.homeworldLevelV77(level).elevation,cabin=cabinAt(level,state);
  for(const dy of [-4,0,4]){
   const actor={...socket.point,y:socket.point.y+dy};
   assert(api.homeworldWalkableV77(level,actor));
   assert(api.beginHomeworldTransitV77(level,{...api.createHomeworldWorldActorV77(),...actor},true));
   assert(depth(level,actor,z,null,state,cabin)<api.homeworldSceneDepthV78(actor.y,z));
  }
 }
});

test('machinery keeps ordinary sorting outside the actual boarding predicate, at another dock, or during an empty call',()=>{
 const state=parked(1),cabin=cabinAt('+1',state);
 const upper=lift.to.point;
 for(const actor of [{x:upper.x-60,y:upper.y},{x:upper.x,y:upper.y-80}]){
  assert.equal(api.nearestHomeworldConnectorV77('+1',actor),null);
  assert.equal(depth('+1',actor,520,null,state,cabin),cabin.depth);
 }
 assert.equal(depth('0',lift.from.point,0,null,state,cabin),cabin.depth,'hunter is on the other physical floor');
 assert.equal(depth('+1',{x:upper.x,y:upper.y-4},520,null,parked(0),cabin),cabin.depth,'cabin unavailable at this socket');
 const called=api.callHomeworldLiftV83(parked(0),lift,true);
 assert.equal(called.journey.kind,'empty-call');
 assert.equal(depth('+1',{x:upper.x,y:upper.y-4},520,null,called,cabin),cabin.depth);
 assert.equal(depth('+1',{x:upper.x,y:upper.y-4},520,null,null,cabin),cabin.depth,'station not restored');
});

test('the cabin also stays behind a boarding passenger and the interpolated passenger on both journeys',()=>{
 for(const reverse of [false,true]){
  const source=reverse?lift.to:lift.from;
  let actor={...api.createHomeworldWorldActorV77(),x:source.point.x,y:source.point.y-4};
  let transit=api.beginHomeworldTransitV77(source.levelId,actor,true);
  let state=parked(reverse?1:0),frames=0;
  assert(transit);
  while(transit&&frames++<400){
   const moving=api.stepHomeworldTransitV77(transit,actor,1/60);
   actor=moving.actor;
   state=api.homeworldLiftPassengerV83(state,moving.transit??transit,lift,moving.done);
   const cabin=cabinAt(moving.levelId,state,moving.transit);
   assert(depth(moving.levelId,actor,moving.elevation,moving.transit,state,cabin)<api.homeworldSceneDepthV78(actor.y,moving.elevation));
   transit=moving.transit;
  }
  assert.equal(transit,null);assert(frames<400);
 }
});
