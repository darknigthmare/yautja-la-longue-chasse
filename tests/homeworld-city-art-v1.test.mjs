import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

/* City art V1: render-time art only. Verifies delivered files against their
 * records, the door alignment of swapped paintings, the clearance of edge
 * dressing and the SSR mount. Visual quality is reviewed in REVIEW.md, not here. */
const qa=homeworldSceneSsrV78(),load=id=>qa.load('app/game/systems/'+id+'.ts');
const city=load('homeworldCityArtV1'),world=load('homeworldWorldV77'),geometry=load('homeworldGeometryV64');
const civic=load('homeworldCivicWorldV80'),navigation=load('homeworldNavigationV77');
const facades=load('homeworldUrbanFacadesV78'),dressing=load('homeworldDressingMountV113');
const manifest=JSON.parse(fs.readFileSync('art-source/homeworld-city-v1/manifest.json','utf8'));
const provenance=JSON.parse(fs.readFileSync('art-source/homeworld-city-v1/provenance.json','utf8'));
const allBuildings=[...world.HOMEWORLD_BUILDINGS_V77,...facades.HOMEWORLD_URBAN_FACADES_V78,...dressing.HOMEWORLD_DRESSING_FACADES_BUILT_V113];
const MAX_DELIVERY_BYTES=6_000_000;

test('every manifest cutout is delivered, matches its measured record and provenance, and stays within the delivery budget',()=>{
 let total=0;
 for(const item of manifest.items){
  const record=city.HOMEWORLD_CITY_CUTOUTS_V1[item.id];assert(record,'record for '+item.id);
  assert.equal('public'+record.src,item.file);
  const bytes=fs.readFileSync(item.file);total+=bytes.length;
  const sha=createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha,provenance.items[item.id].outputSha256);assert(sha.startsWith(record.sha256));
  const m=provenance.items[item.id].measured;
  assert.deepEqual([m.width,m.height],[record.width,record.height]);
  assert.deepEqual(m.alphaBounds,record.alphaBounds);assert.deepEqual(m.base,record.base);
  assert(record.anchor.x>record.alphaBounds.x&&record.anchor.x<record.alphaBounds.x+record.alphaBounds.width);
  assert(record.anchor.y<=record.base.y);
  assert.equal(bytes.subarray(8,12).toString('ascii'),'WEBP');
 }
 assert(total<=MAX_DELIVERY_BYTES,`delivery ${total} bytes`);
});

test('the Council and every plain v64 house are repainted; the door foot lands on the unchanged threshold',()=>{
 const swaps=city.HOMEWORLD_CITY_BUILDING_SWAPS_V1;
 assert.equal(swaps.get('rite-sanctum').art,'council-hall');
 assert(!swaps.has('throne-audience'),'the palace silhouette is kept');
 const plain=allBuildings.filter(b=>/\/v64\/house-[abc]-/.test(b.art?.src??''));
 assert(plain.length>=20);
 for(const b of plain)assert(swaps.has(b.id),'unswapped '+b.id);
 assert(new Set(plain.map(b=>swaps.get(b.id).art)).size===4,'four façade variants in use');
 for(const b of allBuildings.filter(b=>swaps.has(b.id))){
  const box=city.homeworldCityBuildingSwapV1(b),art=city.HOMEWORLD_CITY_CUTOUTS_V1[box.artId],p=geometry.homeworldProjectGroundV64(b);
  assert(Math.abs(box.left+art.anchor.x*box.scale-p.x)<1e-6,'door x '+b.id);
  assert(box.width>0&&box.height>0&&Number.isFinite(box.top));
  // The painted base stays within the old sprite's ground band (no floating or sunken house).
  const old=geometry.homeworldBuildingSpritePlacementV64(b),oldBottom=old.top+(b.art.foundationFront.y)*geometry.homeworldBuildingSpriteScaleV64(b);
  assert(Math.abs(box.top+art.base.y*box.scale-oldBottom)<old.height*.2,'ground line '+b.id);
 }
});

test('edge dressing is deterministic, bounded, and keeps doors, connectors and gates clear',()=>{
 const a=city.homeworldCityEdgeDressingV1(),b=city.homeworldCityEdgeDressingV1();
 assert.deepEqual(a,b);assert.deepEqual(a,[...city.HOMEWORLD_CITY_PROPS_V1]);
 const t=city.HOMEWORLD_CITY_EDGE_TUNING_V1;
 assert(a.length>0&&a.length<=t.maxProps);assert.equal(new Set(a.map(p=>p.id)).size,a.length);
 assert(a.filter(p=>p.artId==='edge-bridge').every(p=>p.purpose==='span-bridge'),'a bridge only marks a measured span');
 for(const p of a){
  for(const building of allBuildings.filter(x=>x.levelId===p.levelId)){
   const door=geometry.homeworldBuildingDoorwayV64(building).threshold;
   assert(Math.hypot(door.x-p.x,door.y-p.y)>t.doorClearance-t.curbLength/2,`${p.id} near door ${building.id}`);
  }
  for(const c of world.HOMEWORLD_CONNECTORS_V77)for(const end of [c.from,c.to])if(end.levelId===p.levelId)
   assert(Math.hypot(end.point.x-p.x,end.point.y-p.y)>t.connectorClearance-t.curbLength/2,`${p.id} near ${c.id}`);
 }
});

test('SSR mounts the repainted Council, the dressing and the new skiff without changing building geometry attributes',()=>{
 const camera={x:-5000,y:-10000,viewWidth:25000,viewHeight:25000};
 const props={actor:world.createHomeworldWorldActorV77(),camera,seconds:0,activeDoorId:null,activePointId:null};
 const upper=qa.render('app/game/HomeworldWorldSceneV77.tsx',{...props,levelId:'+1'});
 assert.match(upper,/data-building-id="rite-sanctum"[^>]*data-building-native-source="\/game\/homeworld\/v81\/council-hall-left.png"[^>]*data-building-city-art-v1="council-hall"/);
 assert.match(upper,/src="\/game\/homeworld\/city-v1\/council-hall.webp"/);
 const ground=qa.render('app/game/HomeworldWorldSceneV77.tsx',{...props,levelId:'0'});
 assert.match(ground,/data-homeworld-art-id="city-v1:edge-curb"/);
 const lava=qa.render('app/game/HomeworldLavaSceneV77.tsx',{actor:{x:483,y:3575},floor:'0',camera:{x:-300,y:1800,viewWidth:1440,viewHeight:900}});
 assert.match(lava,/data-homeworld-prop-id="lava-skiff-v77" data-homeworld-art-id="city-v1:lava-skiff"/);
});

const sample=(span,n=8)=>Array.from({length:n+1},(_,i)=>({x:span.a.x+(span.b.x-span.a.x)*i/n,y:span.a.y+(span.b.y-span.a.y)*i/n}));
const segmentDistance=(p,span)=>{const dx=span.b.x-span.a.x,dy=span.b.y-span.a.y,l=dx*dx+dy*dy||1,f=Math.max(0,Math.min(1,((p.x-span.a.x)*dx+(p.y-span.a.y)*dy)/l));return Math.hypot(span.a.x+dx*f-p.x,span.a.y+dy*f-p.y);};

test('diagonal viewer-facing lips carry skewed curbs that follow the edge and drop onto a real void',()=>{
 const t=city.HOMEWORLD_CITY_EDGE_TUNING_V1,diagonal=city.HOMEWORLD_CITY_PROPS_V1.filter(p=>p.purpose==='edge-curb-diagonal');
 assert(diagonal.length>=5,`diagonal curbs ${diagonal.length}`);
 assert(diagonal.some(p=>p.levelId==='0'&&Math.abs(p.skewDegrees)>=15),'a real diagonal on the city floor');
 const backdrop=load('homeworldBackdropV81');
 for(const p of diagonal){
  assert.equal(p.artId,'edge-curb');assert(p.span,'span '+p.id);
  assert(Math.abs(p.skewDegrees)<=t.maxDiagonalDegrees&&Math.abs(p.skewDegrees-city.homeworldCityScreenSlopeV1(p.span.a,p.span.b))<1e-9,'skew follows the lip '+p.id);
  assert(p.widthScale>=t.minSegmentFill*.99&&p.widthScale<=1.6,'width '+p.id);
  // The segment lies on an exposed (viewer-facing) edge of its level.
  const onEdge=backdrop.HOMEWORLD_EXPOSED_EDGES_V81[p.levelId].some(e=>segmentDistance(p.span.a,e)<1e-6&&segmentDistance(p.span.b,e)<1e-6);
  assert(onEdge,'on an exposed lip '+p.id);
  const css=city.homeworldCityDressingTransformV1(p);assert.match(css.transform,/^skewY\(-?\d+\.\d+deg\) scaleX\(\d+\.\d+\)$/);
 }
});

test('no curb, diagonal curb or bridge is painted over street furniture, lava monuments, or another curb',()=>{
 const t=city.HOMEWORLD_CITY_EDGE_TUNING_V1,items=city.HOMEWORLD_CITY_PROPS_V1.filter(p=>p.span&&p.purpose!=='connector-stair');
 const lava=load('homeworldLavaPlacementV77');
 for(const p of items){
  const reserve=city.homeworldCityFurnitureReserveV1(p.levelId);assert(reserve.length>0);
  for(const r of reserve){
   assert(r.r>=t.furnitureClearance);
   for(const q of sample(p.span))assert(Math.hypot(q.x-r.x,q.y-r.y)>r.r||p.purpose==='span-bridge'&&segmentDistance(r,p.span)>0,`${p.id} over ${r.id}`);
   if(p.purpose!=='span-bridge')assert(segmentDistance(r,p.span)>t.furnitureClearance,`${p.id} touches ${r.id}`);
  }
  if(p.levelId==='0')for(const base of [...lava.HOMEWORLD_LAVA_BASES_V77,...lava.HOMEWORLD_LAVA_ROCKS_V77])assert(segmentDistance(base,p.span)>150,`${p.id} over ${base.id}`);
  for(const other of items)if(other!==p&&other.levelId===p.levelId&&p.purpose!=='span-bridge'&&other.purpose!=='span-bridge'){
   const gap=Math.min(...sample(p.span).map(q=>segmentDistance(q,other.span)));
   assert(gap>8||Math.hypot(p.x-other.x,p.y-other.y)>t.curbLength*.9,`${p.id} overlaps ${other.id}`);
  }
 }
});

test('every bridge and stair joins two walkable points that the walk graph connects',()=>{
 const linked=city.HOMEWORLD_CITY_PROPS_V1.filter(p=>p.artId==='edge-bridge'||p.artId==='stair-flight');
 assert(linked.some(p=>p.purpose==='span-bridge'),'the stored bridge art is placed');
 for(const p of linked){
  assert(p.links?.length===2,'links '+p.id);
  for(const end of p.links)assert(civic.homeworldCivicWalkableV80(end.levelId,end.point),`${p.id} end not walkable ${end.levelId} ${end.point.x},${end.point.y}`);
  const [a,b]=p.links;
  if(p.purpose==='span-bridge'){
   assert.equal(a.levelId,b.levelId);assert.equal(a.levelId,p.levelId);
   assert(navigation.homeworldRouteSegmentV77(a.levelId,a.point,b.point),`${p.id} deck is not a straight walk`);
   // A real span: both sides of the deck drop away at mid-run.
   assert(Math.hypot(b.point.x-a.point.x,b.point.y-a.point.y)>=city.HOMEWORLD_CITY_EDGE_TUNING_V1.bridgeMinRun);
  }else{
   assert.notEqual(a.levelId,b.levelId,'a stair is a real level change');
   assert(world.HOMEWORLD_CONNECTORS_V77.some(c=>c.kind==='stairs'&&[c.from,c.to].every(end=>p.links.some(l=>l.levelId===end.levelId&&l.point.x===end.point.x&&l.point.y===end.point.y))),`${p.id} has no connector`);
  }
 }
 // No stair on a scenery lip: stair art only rides a stair connector.
 assert(!city.HOMEWORLD_CITY_PROPS_V1.some(p=>p.purpose==='terrace-stair'));
});
