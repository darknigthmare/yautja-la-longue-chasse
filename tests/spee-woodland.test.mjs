import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {canopy,Woodland} from '../app/game/spee/planetWoodland.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {GroundCover} from '../app/game/spee/planetCover.ts';
import {citySurveys,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {noteTile} from '../app/game/spee/streamedRegions.ts';
import {surfaceHeight,surfacePoint} from '../app/game/spee/planetSurface.ts';
import {ecefToGeo} from '../app/game/spee/geo.ts';
import {Visibility} from '../app/game/spee/Visibility.ts';

const point=(lat,lon)=>({lat,lon,altitude:surfaceHeight(lat,lon)+2,agl:2,time:1,thermal:false,onFoot:true,jd:2451778});
function settle(f,layer,chart,visibility){
  for(let i=0;i<122;i++){
    layer.update(f,chart,visibility);
    assert.ok(layer.stats.prepared<=3);
    if(!layer.stats.prepared)return;
  }
  assert.fail('forest window did not settle');
}

// The open country belongs to EarthWoods: this layer plants what a town survey maps, here a wood all around.
function surveyed(t,{lat,lon},id='surveyed-wood',half=.006){
  const ring=[[lon-half,lat-half],[lon+half,lat-half],[lon+half,lat+half],[lon-half,lat+half]];
  streamedRegions.set(id,{id,name:id,trees:[],bounds:[lon-half,lat-half,lon+half,lat+half],roads:[],buildings:[],water:[],parks:[{id:'p',ring,cover:'forest'}]});
  citySurveys(lat,lon,370);
  t.after(()=>streamedRegions.delete(id));
}

test('Regional visual profiles observe treelines, water, elevation and latitude',()=>{
  assert.equal(canopy(46,8,2100,'mountain').form,'spruce');
  assert.equal(canopy(12,21,5,'wetland').form,'palm');
  assert.equal(canopy(-6,-61,226,'forest').form,'rainforest');
  assert.equal(canopy(-16,21,630,'grass').form,'acacia');
  assert.equal(canopy(43,7,310,'forest').form,'pine');
  assert.equal(canopy(49,4,125,'forest').form,'oak');
  assert.equal(canopy(66,22,125,'forest').form,'spruce');
  assert.equal(canopy(24,13,306,'desert').chance,0);
  assert.equal(canopy(-80,122,1,'grass'),undefined);
  assert.equal(canopy(28,85,7570,'mountain'),undefined);
  assert.equal(canopy(0,0,0,'ocean'),undefined);
});

test('Moving by six metres samples only the newly exposed crescent and preserves exact placement',t=>{
  const cover=new GroundCover(),fresh=new GroundCover();
  t.after(()=>{cover.dispose();fresh.dispose();});
  const chart=tangent(24.3,9.5);
  cover.update(chart,0,0,2,1,false);
  const initial=cover.sampling.fresh;
  cover.update(chart,6,0,2,2,false);
  assert.ok(cover.sampling.reused>.8*initial&&cover.sampling.fresh<.2*initial);
  fresh.update(chart,6,0,2,2,false);
  for(const [i,m] of cover.root.children.entries()){
    const n=fresh.root.children[i];
    assert.equal(m.count,n.count);
    assert.deepEqual(m.instanceMatrix.array.slice(0,16*m.count),n.instanceMatrix.array.slice(0,16*n.count));
  }
  assert.deepEqual(cover.contacts.image.data,fresh.contacts.image.data);
  cover.update(tangent(24.3,9.5),6,0,2,2,false);
  assert.equal(cover.sampling.reused,0);
});

test('Street trees use the integrated Riviera survey and parks exclude holes',t=>{
  const f=point(43.7308,7.4116),chart=tangent(f.lat,f.lon),layer=new Woodland();
  t.after(()=>layer.dispose());
  const surveys=citySurveys(f.lat,f.lon,370);
  assert.ok(surveys.some(s=>s.trees.length>0&&s.hasParks));
  settle(f,layer,chart);
  assert.ok(layer.stats.mapped>0&&layer.stats.drawn>0,JSON.stringify(layer.stats));
  const m=new T.Matrix4(),p=new T.Vector3();
  let matched=0;
  const samples=new Set(surveys.flatMap(s=>s.trees.map(([lon,lat])=>lat.toFixed(6)+'/'+lon.toFixed(6))));
  for(const mesh of layer.root.children)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const {lat,lon}=ecefToGeo(p.setFromMatrixPosition(m).applyMatrix4(chart.matrix));
    assert.equal(surfacePoint(lat,lon).wet,false);
    if(samples.has(lat.toFixed(6)+'/'+lon.toFixed(6)))matched++;
  }
  assert.ok(matched>0);
});

test('A complete 360° forest stays resident during yaw, scales detail and releases resources in orbit',t=>{
  const f=point(-3.27,-60.26),chart=tangent(f.lat,f.lon),layer=new Woodland();
  const camera=new T.PerspectiveCamera(60,1.2,.1,1000),view=new Visibility();
  surveyed(t,f);
  t.after(()=>{view.dispose();layer.dispose();});
  camera.position.set(0,f.altitude,0);
  const draw=angle=>{
    camera.rotation.set(0,angle,0,'YXZ');
    camera.updateMatrixWorld();view.begin(camera);
    settle(f,layer,chart,view);view.finish();
    return layer.root.children.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
  };
  const north=draw(0),{sectors,trees,drawn,detailed}=layer.stats;
  assert.ok(sectors<100&&sectors>70);
  assert.ok(trees>0&&drawn>0&&trees>drawn&&detailed>0,JSON.stringify(layer.stats));
  assert.notDeepEqual(draw(Math.PI),north);
  assert.equal(layer.stats.trees,trees);
  assert.equal(layer.stats.sectors,sectors);
  assert.deepEqual(draw(0),north);
  const resources=new Set(layer.root.children.map(m=>m.geometry));
  for(const geometry of resources)geometry.addEventListener('dispose',()=>resources.delete(geometry));
  layer.update({...f,agl:10000},chart,view);
  assert.equal(layer.stats.trees,0);
  assert.equal(layer.root.visible,false);
  layer.dispose();
  assert.equal(resources.size,0);
});

test('A streamed street survey updates only the intersecting sectors and keeps the existing canopy until ready',async t=>{
  const {cityIndexes}=await import('../app/game/spee/planetObstacles.ts');
  const f=point(-3.27,-60.26),chart=tangent(f.lat,f.lon),layer=new Woodland();
  surveyed(t,f);
  const id='test-woodland-stream';
  t.after(()=>{streamedRegions.delete(id);layer.dispose();});
  settle(f,layer,chart);
  const old=layer.stats.trees,sectors=layer.stats.sectors;
  assert.ok(old>100);
  const {lat,lon}=f;
  const trees=[[lon,lat+.00009]];
  streamedRegions.set(id,{id,name:id,trees,bounds:[lon-.0001,lat-.0001,lon+.0001,lat+.0001],
    roads:[],parks:[],buildings:[],water:[]});
  layer.update(f,chart);
  assert.equal(layer.stats.prepared,0);
  assert.equal(layer.stats.trees,old);
  assert.equal(layer.stats.sectors,sectors);
  const district=cityIndexes(lat,lon,370).find(d=>d.id===id);
  while(!district.ready)district.advance();
  let modified=0;
  do{
    layer.update(f,chart);
    assert.equal(layer.stats.sectors,sectors);
    modified+=layer.stats.prepared;
    assert.ok(modified<sectors/4);
  }while(layer.stats.prepared);
  assert.ok(modified>0);
  assert.equal(layer.stats.mapped,1);
  streamedRegions.delete(id);
  settle(f,layer,chart);
  assert.equal(layer.stats.trees,old);
  assert.equal(layer.stats.mapped,0);
});

test('Geographic masks separate low scrub, orchards and woodland from grass, streets and explicit surveyed stems',async t=>{
  const f=point(24.3,9.5),chart=tangent(f.lat,f.lon),layer=new Woodland();
  const id='wood-garden';
  const {lat,lon}=f;
  const ring=[[lon-.004,lat-.004],[lon+.004,lat-.004],[lon+.004,lat+.004],[lon-.004,lat+.004]];
  const trees=[[lon,lat+.00019],[lon,lat+.00019]];
  const data={id,name:id,trees,bounds:[lon-.004,lat-.004,lon+.004,lat+.004],roads:[],buildings:[],water:[]};
  // A town all around: ten walls to each forty metres.
  const town={...data,id:'town',parks:[],buildings:[{ring:Array.from({length:60*60},(_,i)=>[lon+(i%60-30)*.00013,lat+(Math.floor(i/60)-30)*.00012])}]};
  noteTile(town,1);
  const populate=cover=>{
    streamedRegions.set(id,{...data,parks:[{id:'p',ring,cover}]});
    citySurveys(lat,lon,370);
    settle(f,layer,chart);
    assert.equal(layer.stats.mapped,1);
    return layer.stats.trees;
  };
  t.after(()=>{noteTile(town,-1);streamedRegions.delete(id);layer.dispose();});
  assert.equal(canopy(-33,150,30,'forest').form,'eucalypt');
  assert.equal(populate('grass'),1);
  const sparse=populate('scrub');
  assert.ok(sparse>100,'scrub '+sparse);
  assert.ok(layer.root.children.some(m=>m.name.includes('scrub')&&m.count>0));
  const orchard=populate('orchard');
  assert.ok(orchard>sparse);
  const m=new T.Matrix4(),p=new T.Vector3();
  let measured=0;
  for(const mesh of layer.root.children.filter(m=>m.name.includes('orchard')))for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const {lat}=ecefToGeo(p.setFromMatrixPosition(m).applyMatrix4(chart.matrix));
    assert.ok(Math.abs((lat*10000)%1-.5)<.00001);
    measured++;
  }
  assert.ok(measured>10);
  assert.ok(populate('forest')>sparse);
  assert.equal(populate('orchard'),orchard,'same sector placement after eviction');
});

test('In a streamed tile where nothing is built, only the far crowns of a mapped wood are drawn here',t=>{
  const f=point(48.1,7.1),chart=tangent(f.lat,f.lon),layer=new Woodland();
  t.after(()=>layer.dispose());
  settle(f,layer,chart);
  assert.equal(layer.stats.trees,0,'open country without a survey');
  surveyed(t,f,'mvt-open-wood');
  settle(f,layer,chart);
  assert.ok(layer.stats.trees>100);
  assert.equal(layer.stats.mapped,0);
});
