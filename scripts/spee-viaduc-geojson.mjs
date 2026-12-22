/** Export the actual mission geometry. RFC 7946 coordinates stay 2D because
 * game heights are relative to the terrain at the origin of the Monaco frame. */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { MONACO, enuToGeo, geoToENU } from '../app/game/spee/geo.ts';
import { VIADUC_ID } from '../app/game/spee/osm.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';
import region from '../app/game/spee/data/osm-riviera-source.json' with {type:'json'};
import source from '../app/game/spee/data/osm-larvotto-source.json' with {type:'json'};

const terrain=createTerrain({...MONACO,id:VIADUC_ID}), bridge=terrain.bridge;
assert.ok(bridge);
assert.equal(terrain.elevation.source,'SRTM3');
assert.equal(region.sha256,source.regionSha256);
assert.deepEqual(source.origin,[MONACO.lon,MONACO.lat]);
assert.equal(bridge.roadId,source.deck.id);
assert.equal(bridge.points.length,source.deck.nodes.length);
assert.equal(bridge.piers.length,3);
const [west,south,east,north]=region.bounds;
const features=[];
const common={
  source:source.attribution,attribution:source.attributionUrl,licence:source.licenceUrl,
  date_osm:source.date,usage:'SPEE · simulation uniquement',
};
const round=value=>{
  assert.ok(Number.isFinite(value));
  return +value.toFixed(2);
};
let residual=0;
function coordinates({x,z}) {
  // Invert the horizontal projection at h=0, as used for the streets.
  let up=0,point;
  for(let i=0;i<3;i++){
    point=enuToGeo({east:x,north:-z,up},MONACO);
    up-=point.altitude;
  }
  const lon=+point.lon.toFixed(8),lat=+point.lat.toFixed(8);
  assert(lon>=west&&lon<=east&&lat>=south&&lat<=north);
  const local=geoToENU({lon,lat,altitude:0},MONACO);
  residual=Math.max(residual,Math.hypot(x-local.east,z+local.north));
  return [lon,lat];
}
function point(id,name,kind,niveau,p,extra={}) {
  const feature={type:'Feature',id,
    properties:{...common,name,kind,niveau,sol_relatif_m:round(p.y),...extra},
    geometry:{type:'Point',coordinates:coordinates(p)}};
  features.push(feature);
  return feature;
}
function line(id,name,kind,niveau,path,extra={}) {
  assert(path.length>=2);
  let length=0,length3D=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],gap=Math.hypot(b.x-a.x,b.z-a.z);
    assert(gap>0);
    length+=gap;
    length3D+=Math.hypot(gap,b.y-a.y);
  }
  const feature={type:'Feature',id,properties:{...common,name,kind,niveau,
    longueur_plan_m:round(length),longueur_3d_m:round(length3D),
    denivele_net_m:round(path.at(-1).y-path[0].y),profil_y_m:path.map(p=>round(p.y)),...extra},
    geometry:{type:'LineString',coordinates:path.map(coordinates)}};
  features.push(feature);
  console.error(name,'·',path.length,'sommets ·',round(length3D),'m en 3D');
  return feature;
}

const {pad,ramp,deck,beacon,exit}=bridge;
for(const p of [pad,exit]) assert.equal(terrain.landing(p.x,p.z),null);
assert.equal(ramp.x,pad.x);
assert.equal(ramp.z,pad.z+8);
const clearance=terrain.ceiling(beacon.x,beacon.z,beacon.y,0)-beacon.y;
const rise=deck.y-beacon.y;
assert(clearance>0&&Math.abs(clearance+bridge.thickness-rise)<1e-6);
assert(!terrain.visiblePoint({...deck,y:deck.y+1},{...beacon,y:beacon.y+1}));
const crossing={ecart_vertical_m:round(rise),hauteur_libre_m:round(clearance)};
point('aire','Aire de pose','aire','sol',pad);
point('rampe','Rampe du vaisseau','rampe','sol',ramp);
const upper=point('balise-haute','Relevé supérieur','balise','tablier',deck,crossing);
const lower=point('balise-basse','Relevé inférieur','balise','sous le tablier',beacon,crossing);
assert.deepEqual(upper.geometry,lower.geometry);
assert(upper.properties.sol_relatif_m>lower.properties.sol_relatif_m);
point('sortie','Zone de récupération','sortie','sol',exit);

for(const [i,p] of bridge.piers.entries()){
  const y=terrain.height(p.x,p.z);
  assert(p.bottom<y&&y<p.top&&p.top<bridge.deckY(p.x,p.z));
  const n=i+1;
  point('pile-'+n,'Pile '+n,'pile','sol au tablier',{...p,y},
    {rayon_m:p.radius,base_y_m:round(p.bottom),sommet_y_m:round(p.top)});
}
const axis=line('axe-osm',source.deck.tags.name,'axe','tablier',bridge.points,{
  voie_osm:bridge.roadId,version_osm:source.deck.version,largeur_estimee_m:bridge.width,
  epaisseur_simulee_m:bridge.thickness,
});
assert.equal(axis.properties.longueur_plan_m,round(source.deck.lengthM));
for(const [i,p] of bridge.points.entries()){
  const [x,z]=source.deck.lineXZ[i];
  assert(Math.hypot(x-p.x,z-p.z)<.001);
}

const legs=[
  ['ramp','deck','Rampe → relevé supérieur','sol puis tablier'],
  ['deck','beacon','Relevé supérieur → relevé inférieur','tablier puis sol'],
  ['beacon','exit','Relevé inférieur → récupération','sol'],
];
for(const [i,[from,to,name,niveau]] of legs.entries()){
  const path=bridge.route(from,to);
  assert.deepEqual(path[0],bridge[from]);
  assert.deepEqual(path.at(-1),bridge[to]);
  assert.deepEqual([...path].reverse(),bridge.route(to,from));
  for(const p of path){
    assert(Math.abs(terrain.floor(p.x,p.z,p.y)-p.y)<1e-6);
    assert(!terrain.blocked(p.x,p.z,p.y));
  }
  const n=i+1;
  line('marche-'+n,name,'marche',niveau,path,{ordre:n});
}
assert.equal(features.length,12);
assert.equal(new Set(features.map(f=>f.id)).size,features.length);
assert(residual<.001);
console.error('Écart maximal de conversion sur les sommets exportés',(residual*1000).toFixed(3),'mm');
const json=JSON.stringify({
  type:'FeatureCollection',name:'SPEE · Larvotto · Sous le viaduc',
  sources:{
    osm:source.url,osm_sha256:source.sourceSha256,region_sha256:source.regionSha256,
    relief:'SRTM3 v2.1 N43E007, EGM96, grille du jeu',
    archive_relief:'https://raw.githubusercontent.com/graphhopper/graphhopper/0259d12b51ec924f397cdcbf4d6f2f49cec6e562/core/files/N43E007.hgt.zip',
    origine_lon_lat:source.origin,
    hauteurs:'Mètres relatifs au sol du jeu au port Hercule. Profil du tablier, piles et accès simulés.',
    limites:'Instantané historique et géométrie de jeu. Impropre à la navigation réelle.',
  },features,
},null,2)+'\n';
if(process.argv[2]) await writeFile(process.argv[2],json);
else process.stdout.write(json);
