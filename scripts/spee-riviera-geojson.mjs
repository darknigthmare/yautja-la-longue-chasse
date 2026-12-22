/** Export the actual in-game paths and stops. All horizontal coordinates are
 * OGC:CRS84. Surface heights in the game are separate from ellipsoidal height. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { enuToGeo, geoToENU, MONACO } from '../app/game/spee/geo.ts';
import { RIVIERA_ID } from '../app/game/spee/osm.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';
import { walkingRoute } from '../app/game/spee/rivieraWalk.ts';
import source from '../app/game/spee/data/osm-riviera-source.json' with {type:'json'};

const terrain=createTerrain({...MONACO,id:RIVIERA_ID});
const stops=terrain.districts;
const features=[];
const [west,south,east,north]=source.bounds;
let maxResidual=0;
function coordinates({x,z}) {
  // The city importer projects footprints at h=0. Solve for that same
  // ellipsoid along the local up axis, independent of the DEM or the player.
  let up=0,point;
  for(let i=0;i<3;i++){
    point=enuToGeo({east:x,north:-z,up},MONACO);
    up-=point.altitude;
  }
  const lon=+point.lon.toFixed(8),lat=+point.lat.toFixed(8);
  assert(lon>=west&&lon<=east&&lat>=south&&lat<=north);
  const local=geoToENU({lon,lat,altitude:0},MONACO);
  maxResidual=Math.max(maxResidual,Math.hypot(x-local.east,z+local.north));
  return [lon,lat];
}
const properties={
  source:source.attribution, attribution:source.attributionUrl,
  licence:source.licenceUrl, date_osm:source.date, usage:'SPEE · simulation uniquement',
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
assert.equal(stops.length,3);
for(const {name,id,pad,beacon} of stops){
  assert(pad&&beacon);
  assert.equal(terrain.landing(pad.x,pad.z),null);
  for(const [kind,p] of [['aire',pad],['balise',beacon]]){
    features.push({type:'Feature',id:id+'-'+kind,
      properties:{...properties,name,kind,sol_relatif_m:+terrain.height(p.x,p.z).toFixed(2)},
      geometry:{type:'Point',coordinates:coordinates(p)}});
  }
}
for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++){
  const route=walkingRoute(i,j);
  assert.deepEqual([...route].reverse(),walkingRoute(j,i));
  for(const [p,stop] of [[route[0],stops[i]],[route.at(-1),stops[j]]]){
    assert(distance(p,{x:stop.pad.x,z:stop.pad.z+8})<.01);
  }
  const length=route.slice(1).reduce((sum,p,k)=>sum+distance(p,route[k]),0);
  const name=stops[i].name+' ↔ '+stops[j].name;
  features.push({type:'Feature',id:stops[i].id+'-'+stops[j].id,
    properties:{...properties,name,kind:'marche',longueur_plan_m:+length.toFixed(2)},
    geometry:{type:'LineString',coordinates:route.map(coordinates)}});
  console.error(name,route.length,'sommets',length.toFixed(2),'m');
}
assert(maxResidual<.001);
console.error('Écart maximal de conversion sur les sommets exportés',(maxResidual*1000).toFixed(3),'mm');
const json=JSON.stringify({type:'FeatureCollection',features},null,2)+'\n';
if(process.argv[2]) await writeFile(process.argv[2],json);
else process.stdout.write(json);
