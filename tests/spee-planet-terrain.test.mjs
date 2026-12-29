import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PlanetGround } from '../app/game/spee/PlanetTerrain.ts';
import { GroundRing, tangent } from '../app/game/spee/planetGrid.ts';
import { ecefToGeo, geoToECEF } from '../app/game/spee/geo.ts';
import { undulation } from '../app/game/spee/earthDatum.ts';
import { advanceGeo } from '../app/game/spee/planetGeodesy.ts';
import { surfaceHeight, surfacePoint } from '../app/game/spee/planetSurface.ts';

const sun=new T.Vector3(.2,.8,.55).normalize();
const rings=p=>p.root.children.filter(o=>o.isMesh&&o.visible);
function move(p,lat,lon,agl,dist=0) {
  const geo=advanceGeo({lat,lon},.7,dist);
  const height=surfaceHeight(geo.lat,geo.lon);
  p.update({...geo,agl,altitude:height+agl,time:3,speed:5,thermal:false},sun);
  p.root.updateMatrixWorld();
  return height;
}

test('A tangent chart resolves elevations on WGS84 including polar and antimeridian samples',()=>{
  for(const [lat,lon] of [[43.75,7.42],[90,90],[-90,-35],[0,179.999]]) {
    const chart=tangent(lat,lon);
    for(const [x,z] of [[0,0],[.5,-1.7],[70,-900],[48000,-83000],[1240000,550000]]) {
      const p=chart.project(x,z);
      const ecef=geoToECEF({lat:p.lat,lon:p.lon,altitude:p.height+undulation(p.lat,p.lon)});
      const actual=new T.Vector3(p.x,p.y,p.z).applyMatrix4(chart.matrix);
      assert.ok(actual.distanceTo(ecef)<1e-6);
    }
  }
});

test('The detailed floor remains underfoot when moving across 180°, close to both poles and on high ground',()=>{
  const ground=new PlanetGround();
  for(const [lat,lon] of [[43.86,7.38],[23,18],[0,179.99999],[89.99999,0],[-90,0],[27.988,86.9]]) {
    for(const distance of [0,.5,2.4,11.38,240.2,16506.78,66536.7]){
      const h=move(ground,lat,lon,1.75,distance);
      const ray=new T.Raycaster(new T.Vector3(0,h+2,0),new T.Vector3(0,-1,0));
      const [hit]=ray.intersectObject(ground.root.getObjectByName('WGS84-0.5'),false);
      assert.ok(hit && Math.abs(hit.point.y-h)<.025);
    }
  }
  ground.dispose();
});

test('Every internal edge has an identical reverse edge as ring centres and levels of detail change',()=>{
  const ground=new PlanetGround();
  for(const agl of [1,130,4500,50500,96000]) {
    move(ground,39,2,agl,agl*1.35);
    const open=new Set();
    for(const {geometry} of rings(ground)) {
      const ix=geometry.index.array,v=geometry.attributes.gridPoint;
      const {position:pos,groundData,stream}=geometry.attributes;
      const keys=Array.from({length:pos.count},(_,i)=>[pos.getX(i),pos.getY(i),pos.getZ(i),
        groundData.getY(i),stream.getX(i),stream.getY(i),stream.getZ(i),stream.getW(i)].join(','));
      function edge(a,b) {
        if(open.delete(keys[b]+'/'+keys[a])) return;
        const key=keys[a]+'/'+keys[b];
        assert.ok(!open.has(key));
        open.add(key);
      }
      for(let i=0;i<geometry.drawRange.count;i+=3) {
        const a=ix[i],b=ix[i+1],c=ix[i+2];
        const area=(v.getX(b)-v.getX(a))*(v.getY(c)-v.getY(a))-(v.getX(c)-v.getX(a))*(v.getY(b)-v.getY(a));
        assert.ok(area<0);
        edge(a,b);edge(b,c);edge(c,a);
      }
    }
    // Twenty segments per exterior side remain for the fade to the globe.
    assert.equal(open.size,80);
  }
  ground.dispose();
});

test('A channel narrower than a coarse cell keeps its two banks, current and shoreline when the clipmap moves',()=>{
  const material=new T.MeshBasicMaterial();
  const ring=new GroundRing(8,material);
  // Both corners of an 8 m edge are dry. A 3 m river runs north at x=4.
  const chart={project(x,z){
    const lateral=x-4,shore=Math.abs(lateral)-1.5;
    return {x,z,y:350,height:350,lat:40,lon:8,shore,wet:shore<=0,biome:'grass',
      inland:'river',lateral,width:3,flow:0};
  }};
  for(const x of [0,32,-32,1024,0]) {
    ring.update(chart,x,0,true);
    if(x===1024) continue;
    const {position,stream,coarseStream,coarser,groundData}=ring.geometry.attributes;
    const id=x=>{
      for(let i=0;i<position.count;i++) if(position.getX(i)===x&&position.getZ(i)===0) return i;
      assert.fail('missing ground vertex');
    };
    const a=id(0),b=id(8);
    assert.ok(groundData.getY(a)>0&&groundData.getY(b)>0);
    assert.equal(stream.getZ(a),0);
    assert.equal(stream.getW(b),-1);
    for (const attr of [stream,coarseStream]) {
      const bank=t=>Math.abs(attr.getX(a)*(1-t)+attr.getX(b)*t-8*t*attr.getW(a))-attr.getY(a);
      assert.equal(bank(.5),-1.5);
      assert.equal(bank(2.5/8),0);
      assert.equal(bank(5.5/8),0);
    }
    assert.equal(coarser.getW(b),(groundData.getY(a)+groundData.getY(id(16)))*.5);
  }
  ring.geometry.dispose();
  material.dispose();
});

test('Wet samples use their own positive water level and never receive ground cover',()=>{
  const ground=new PlanetGround();
  for(const [lat,lon,kind] of [[46.45,6.53,'lake'],[-15.87,-69.32,'lake'],[48.8585,2.34893,'river']]) {
    const water=surfacePoint(lat,lon);
    assert.ok(water.wet&&water.height>0&&water.shore<0);
    assert.equal(water.inland,kind);
    move(ground,lat,lon,1.86);
    const close=ground.root.getObjectByName('WGS84-0.5');
    const ray=new T.Raycaster(new T.Vector3(0,water.height+2,0),new T.Vector3(0,-1,0));
    const [hit]=ray.intersectObject(close,false);
    assert.ok(hit&&Math.abs(hit.point.y-water.height)<.001);
    const {groundData,stream}=close.geometry.attributes;
    for(let i=0;i<groundData.count;i++) {
      assert.ok(groundData.getY(i)<0);
      assert.ok(stream.getY(i)>0);
      if(kind==='river') assert.equal(stream.getY(i)*2,water.width);
    }
    ground.root.traverse(o=>{if(o.isInstancedMesh) assert.equal(o.count,0);});
  }
  ground.dispose();
});

test('Lake and river banks have a continuous surface and keep each instance on the dry side',()=>{
  const ground=new PlanetGround();
  for(const [lat,lon] of [[46.518666,6.53],[48.859309,2.34893]]) {
    const local=tangent(lat,lon);
    move(ground,lat,lon,1.86);
    const floor=ground.root.getObjectByName('WGS84-0.5');
    const matrix=new T.Matrix4(),point=new T.Vector3();
    let vegetation=0;
    ground.root.traverse(o=>{
      if(!o.isInstancedMesh) return;
      for(let i=0;i<o.count;i++) {
        o.getMatrixAt(i,matrix);
        point.setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld).applyMatrix4(local.matrix);
        const geo=ecefToGeo(point);
        const sample=surfacePoint(geo.lat,geo.lon);
        assert.ok(!sample.wet&&sample.shore>.6);
        vegetation++;
      }
    });
    assert.ok(vegetation>0);
    let flips=0,previous;
    for(let i=-16;i<=32;i++) {
      const sample=local.project(0,i*.25);
      if(previous&&previous.wet!==sample.wet) flips++;
      const ray=new T.Raycaster(new T.Vector3(sample.x,sample.y+2,sample.z),new T.Vector3(0,-1,0));
      const [hit]=ray.intersectObject(floor,false);
      assert.ok(hit&&Math.abs(hit.point.y-sample.y)<.025);
      previous=sample;
    }
    assert.equal(flips,1);
  }
  ground.dispose();
});

test('Buffer allocation stays bounded, the horizon fades and borrowed textures survive disposal',()=>{
  const scene=new T.Scene(),map=new T.Texture();
  let borrowed=0;
  map.addEventListener('dispose',()=>borrowed++);
  const tile={map:new T.Texture(),center:new T.Vector2()};
  tile.map.addEventListener('dispose',()=>borrowed++);
  const ground=new PlanetGround(map,map,tile);
  scene.add(ground.root);
  move(ground,23,18,1);
  const first=rings(ground)[0].geometry.attributes.position;
  assert.equal(rings(ground)[0].material.uniforms.shoreTile.value,tile.map);
  assert.equal(rings(ground)[0].material.uniforms.shoreCenter.value,tile.center);
  const version=first.version;
  move(ground,23,18,1,.1);
  assert.equal(first.version,version);
  move(ground,23,18,1,6);
  assert.ok(first.version>version);
  move(ground,23,18,78000,53000);
  const {opacity}=rings(ground)[0].material.uniforms;
  assert.ok(opacity.value>0&&opacity.value<1);
  move(ground,23,18,110000);
  assert.equal(ground.root.visible,false);
  move(ground,23,18,1);
  assert.equal(rings(ground)[0].geometry.attributes.position,first);
  assert.ok(ground.root.children.length<=19);
  const resources=new Set();
  ground.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
  for(const resource of resources) resource.addEventListener('dispose',()=>resources.delete(resource));
  ground.dispose();
  assert.equal(resources.size,0);
  assert.equal(scene.children.length,0);
  assert.equal(borrowed,0);
  map.dispose();
  tile.map.dispose();
});
