import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldQaModelV64} from '../scripts/homeworld-qa-model-v64.mjs';

const api=homeworldQaModelV64(process.cwd(),[
 'homeworldWorldV77.ts','homeworldCity.ts','homeworldGeometryV64.ts',
 'homeworldUrbanFacadesV78.ts','homeworldDressingMountV113.ts',
 'homeworldResidentVisibilityV100.ts','homeworldCivicWorldV80.ts',
]);
const previous=[...api.HOMEWORLD_BUILDINGS_V77,...api.HOMEWORLD_URBAN_FACADES_V78];
const dressing=api.HOMEWORLD_DRESSING_FACADES_BUILT_V113;
const all=[...previous,...dressing];
const body={halfWidth:32,halfDepth:22};
const covered=(building,level,point)=>building.levelId===level
 &&point.y<api.homeworldBuildingRenderDepthV76(building,point)
 &&api.homeworldBuildingCoversPaintV76(building,point);
const former=(level,point)=>previous.some(building=>covered(building,level,point));
const fromPixel=(building,x,y)=>{
 const image=api.homeworldBuildingSpritePlacementV64(building),scale=api.homeworldBuildingSpriteScaleV64(building);
 return{x:image.left+x*scale,y:(image.top+y*scale)/api.HOMEWORLD_GEOMETRY_V64.depthScale};
};

// Locate witnesses from actual native alpha runs, not a synthetic rectangle or
// a copied implementation of the new facade registry. Each positive foot also
// admits a complete resident body on the current civic collision geometry.
function witness({opaque,walkable=false}){
 for(const building of dressing){
  const art=building.art,bounds=art.alphaBounds,rows=art.opaqueRowsV76;
  assert(rows,'the real V113 source supplies native opacity runs');
  for(let row=bounds.y;row<bounds.y+bounds.height;row+=8){
   const runs=rows[row]??[],xs=[];
   if(opaque){
    for(let i=0;i<runs.length;i+=2)xs.push((runs[i]+runs[i+1])/2);
   }else{
    let start=bounds.x;
    for(let i=0;i<runs.length;i+=2){
     if(runs[i]>start+1)xs.push((start+runs[i])/2);
     start=Math.max(start,runs[i+1]);
    }
    if(start<bounds.x+bounds.width-1)xs.push((start+bounds.x+bounds.width)/2);
   }
   for(const x of xs){
    const point=fromPixel(building,x,row+.5),level=building.levelId;
    if(point.y>=api.homeworldBuildingRenderDepthV76(building,point))continue;
    if(api.homeworldBuildingCoversPaintV76(building,point)!==opaque||former(level,point))continue;
    if(walkable&&!api.homeworldCivicWalkableV80(level,point,body))continue;
    if(!opaque&&all.some(candidate=>covered(candidate,level,point)))continue;
    return{building,level,point,sourcePixel:{x,y:row+.5}};
   }
  }
 }
 return null;
}

test('a supported resident behind an actual V113 native facade is hidden from draw and conversation lookup',()=>{
 const found=witness({opaque:true,walkable:true});
 assert(found,'at least one full-body supported V113-only native paint witness must exist');
 assert.equal(former(found.level,found.point),false,'reproduce the former omission of closed V113 facades');
 assert(api.homeworldBuildingCoversPaintV76(found.building,found.point));
 assert(api.homeworldCivicWalkableV80(found.level,found.point,body));
 assert.equal(api.homeworldResidentOccludedV100(found.level,found.point),true,
  JSON.stringify({id:found.building.id,point:found.point,pixel:found.sourcePixel}));
});

test('native transparent source gaps are not promoted to rectangular resident masks',()=>{
 const found=witness({opaque:false});
 assert(found,'a clear gap inside an actual native V113 painting must remain available');
 assert.equal(api.homeworldBuildingCoversPaintV76(found.building,found.point),false);
 assert.equal(api.homeworldResidentOccludedV100(found.level,found.point),false);
});

test('a V113 painted volume hides residents only on its own physical floor',()=>{
 const found=witness({opaque:true,walkable:true});assert(found);
 const other=api.HOMEWORLD_LEVELS_V77.find(level=>level.id!==found.level
  &&!all.some(building=>covered(building,level.id,found.point)));
 assert(other,'the same coordinates have an unoccluded different floor');
 assert.equal(api.homeworldResidentOccludedV100(other.id,found.point),false);
 assert.equal(api.homeworldResidentOccludedV100(found.level,found.point),true);
});

test('adding the V113 painter families preserves prior native facade masks',()=>{
 let checked=0;
 for(const building of previous){
  const art=building.art,rows=art.opaqueRowsV76;if(!rows)continue;
  const row=rows.findIndex((runs,index)=>index>art.alphaBounds.y&&runs.length>=2);
  if(row<0)continue;
  const runs=rows[row],point=fromPixel(building,(runs[0]+runs[1])/2,row+.5);
  if(!covered(building,building.levelId,point))continue;
  assert.equal(api.homeworldResidentOccludedV100(building.levelId,point),true,building.id);
  checked++;
 }
 assert(checked>=10,'preserve a varied set of existing native volumes');
});
