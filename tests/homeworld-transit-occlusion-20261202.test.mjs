import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldQaModelV64} from '../scripts/homeworld-qa-model-v64.mjs';

const api=homeworldQaModelV64(process.cwd(),[
 'homeworldWorldV77.ts','homeworldCity.ts','homeworldGeometryV64.ts','homeworldVisualLayersV78.ts','homeworldTransitOcclusionV82.ts',
]);
const lift=api.HOMEWORLD_CONNECTORS_V77.find(row=>row.id==='clan-lift');
const actor={x:3250,y:2350};
const transit=api.beginHomeworldTransitV77('+1',{...api.createHomeworldWorldActorV77(),...actor},true);
const lodge=api.HOMEWORLD_BUILDINGS_V77.find(row=>row.id==='clan-lodge');

test('captured descending lift passenger fades the real covering ground-floor lodge at elevation304.765',()=>{
 const elevation=304.765;
 assert(transit?.reverse);
 assert.equal(lodge.levelId,'0');
 assert.equal(lodge.levelId==='+1'&&api.shouldFadeHomeworldBuilding(lodge,actor),false,'reproduce former floor-only guard');
 const projected=api.homeworldProjectGroundV64(actor,elevation);
 const onFacadePlane={x:actor.x,y:actor.y+(api.homeworldLevelV77(lodge.levelId).elevation-elevation)/api.HOMEWORLD_GEOMETRY_V64.depthScale};
 const projectedOnFacade=api.homeworldProjectGroundV64(onFacadePlane,api.homeworldLevelV77(lodge.levelId).elevation);
 assert(Math.abs(projected.y-projectedOnFacade.y)<1e-7,'the translated point is the same screen-space foot');
 assert(api.homeworldBuildingRenderDepthV76(lodge,onFacadePlane)>onFacadePlane.y,'lodge is in front of this physical height');
 assert(api.shouldFadeHomeworldBuilding(lodge,onFacadePlane),'actual native opacity covers the captured passenger');
 assert(api.homeworldBuildingOccludesActorV82(lodge,actor,'+1',elevation,transit));
});

test('native transparent holes and unrelated facades remain opaque during the same passenger trip',()=>{
 const clear={...lodge,art:{...lodge.art,opaqueRowsV76:[]}};
 assert.equal(api.homeworldBuildingOccludesActorV82(clear,actor,'+1',304.765,transit),false,'do not fade an empty native-alpha area');
 const dock=api.HOMEWORLD_BUILDINGS_V77.find(row=>row.id==='dock-control');
 assert(dock);
 assert.equal(api.homeworldBuildingOccludesActorV82(dock,actor,'+1',304.765,transit),false,'remote painted facade does not cover the passenger');
 assert.equal(api.homeworldBuildingOccludesActorV82(lodge,actor,'+1',NaN,transit),false);
});

test('the captured forge residence stays opaque because its native transparent edge does not cover the passenger',()=>{
 const residence=api.HOMEWORLD_BUILDINGS_V77.find(row=>row.id==='residence-forges-2');
 assert(residence);assert.equal(residence.levelId,'0');
 const elevation=304.765,virtual={x:actor.x,y:actor.y-elevation/api.HOMEWORLD_GEOMETRY_V64.depthScale};
 const projected=api.homeworldProjectGroundV64(virtual),image=api.homeworldBuildingSpritePlacementV64(residence);
 assert(projected.x+api.HOMEWORLD_ACTOR.halfWidth>image.left&&projected.x-api.HOMEWORLD_ACTOR.halfWidth<image.left+image.width);
 assert(projected.y>image.top&&projected.y-api.HOMEWORLD_ACTOR.height<image.top+image.height,'the captured source rectangle overlaps the hunter');
 assert.equal(api.homeworldBuildingCoversPaintV76(residence,virtual,api.HOMEWORLD_ACTOR),false,'the native alpha edge is transparent over the actual hunter');
 assert.equal(api.homeworldBuildingOccludesActorV82(residence,actor,'+1',elevation,transit),false);
 for(let height=0;height<=520;height++){
  assert.equal(api.homeworldBuildingOccludesActorV82(residence,actor,'+1',height,transit),false,'no false fade anywhere along the captured shaft at elevation '+height);
 }
});

test('all painted levels in both lift directions use their own physical native projection',()=>{
 for(const reverse of [false,true]){
  const source=reverse?lift.to:lift.from;
  const ride=api.beginHomeworldTransitV77(source.levelId,{...api.createHomeworldWorldActorV77(),...actor},true);
  assert(ride);
  const painted=api.homeworldPaintedLevelsV78(source.levelId,ride);
  let covering=0,clear=0;
  for(const elevation of [104,208,304.765,416]){
   for(const building of api.HOMEWORLD_BUILDINGS_V77.filter(row=>painted.includes(row.levelId))){
    const virtual={x:actor.x,y:actor.y+(api.homeworldLevelV77(building.levelId).elevation-elevation)/api.HOMEWORLD_GEOMETRY_V64.depthScale};
    const expected=api.shouldFadeHomeworldBuilding(building,virtual);
    assert.equal(api.homeworldBuildingOccludesActorV82(building,actor,source.levelId,elevation,ride),expected,building.id+':'+elevation+':'+reverse);
    if(expected)covering++;else clear++;
   }
  }
  assert(covering>0&&clear>0,'only actual covering native facades are faded');
 }
});

test('ordinary floor walking preserves the previous same-level fade decision exactly',()=>{
 for(const level of api.HOMEWORLD_LEVELS_V77){
  for(const building of api.HOMEWORLD_BUILDINGS_V77){
   for(const point of [actor,{x:building.x,y:building.y-80},{x:building.x,y:building.y+80}]){
    const expected=building.levelId===level.id&&api.shouldFadeHomeworldBuilding(building,point);
    assert.equal(api.homeworldBuildingOccludesActorV82(building,point,level.id,level.elevation,null),expected,building.id+':'+level.id);
   }
  }
 }
});
