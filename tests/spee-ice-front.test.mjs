import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {FLAGSHIP_HULL_IDS,flagshipHull} from '../app/game/systems/flagshipHulls.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {GroundRing} from '../app/game/spee/planetGrid.ts';
import {fieldDeposits,newKit} from '../app/game/spee/fieldKit.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {newFlight,stepFlight,isPlanetFlight,flightInfo,landingPad} from '../app/game/spee/planetFlight.ts';
import {surfaceHeight,surfacePoint} from '../app/game/spee/planetSurface.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const ross={lat:-77.72255,lon:179.997};
const plateau={lat:-80.22,lon:179.997};
const sun=new T.Vector3(.2,.8,.55).normalize();

test('Le nez de chaque coque bute sur la paroi, la poussée verticale débloque la traversée',()=>{
  for(const id of FLAGSHIP_HULL_IDS){
    const spec=flagshipHull(id),s=newFlight(ross,2461119,18);
    s.heading=Math.PI;s.pitch=0;s.manual=true;
    const run=(n,input={})=>{
      const c={...idle,...input};
      for(let i=0;i<n;i++)stepFlight(s,c,1/60,false,undefined,spec);
      assert.ok(isPlanetFlight(s,spec));
    };
    run(260,{forward:1});
    const p=surfacePoint(s.lat,s.lon);
    assert.ok(p.shore<0&&p.shore> -12);
    assert.equal(s.altitude,18);
    assert.equal(p.wet,true);
    assert.equal(s.speed,0);
    assert.equal(landingPad(s,false,spec),null);
    assert.match(flightInfo(s,spec).prompt,/Front glaciaire/);
    const lat=s.lat;
    run(60,{forward:1});
    assert.equal(s.lat,lat);
    run(186,{lift:1});
    assert.ok(s.altitude>38);
    run(140,{forward:1});
    assert.equal(surfacePoint(s.lat,s.lon).polar,2);
    assert.equal(s.refusal,undefined);
    assert.ok(s.agl>=3);
  }
  assert.deepEqual(fieldDeposits({...plateau,heading:0,ship:null},newKit()),[]);
});

test('Le maillage de la paroi est fermé aux cinq niveaux de survol, même après déplacement',()=>{
  const ground=new PlanetGround();
  for(const [agl,distance] of [[19,0],[2,43],[6,13],[70,200],[1800,0]]){
    const point=advanceGeo(ross,3.12,distance);
    const time=3,speed=5,thermal=false;
    ground.update({...point,agl,altitude:surfaceHeight(point.lat,point.lon)+agl,time,speed,thermal},sun);
    const open=new Set(),edges=new Map();
    let walls=0,triangles=0,extra=0;
    for(const ring of ground.root.children){
      if(!ring.isMesh||!ring.visible)continue;
      for(const mesh of [ring,...ring.children.filter(o=>o.isMesh&&o.visible)]){
        const g=mesh.geometry,ix=g.index.array,v=g.attributes.position;
        if(mesh!==ring)extra+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,ix.byteLength);
        const key=i=>{
          const k=[v.getX(i),v.getY(i),v.getZ(i)].join(',');
          if(!edges.has(k))edges.set(k,edges.size);
          return edges.get(k);
        };
        const ids=Array.from({length:v.count},(_,i)=>key(i));
        function edge(a,b){
          const l=ids[a],r=ids[b];
          if(open.delete(r+'/'+l))return;
          assert.ok(!open.has(l+'/'+r));
          open.add(l+'/'+r);
        }
        for(let i=0;i<g.drawRange.count;i+=3){
          const a=ix[i],b=ix[i+1],c=ix[i+2];
          edge(a,b);edge(b,c);edge(c,a);triangles++;
          const area=(v.getX(b)-v.getX(a))*(v.getZ(c)-v.getZ(a))-(v.getX(c)-v.getX(a))*(v.getZ(b)-v.getZ(a));
          assert.ok(area<=0);
          if(area===0){
            assert.equal(mesh.name,'SCAR · front de glace');
            walls++;
          }
        }
      }
    }
    assert.equal(open.size,80); // Only the outside boundary of the last ring.
    assert.equal(ground.stats.submitted,triangles);
    assert.equal(ground.stats.triangles,triangles);
    assert.ok(walls>300);
    assert.ok(extra<170000);
  }
  ground.dispose();
});

test('Un secteur invisible masque aussi le front, les tampons sont libérés hors de la glace',()=>{
  const material=new T.MeshBasicMaterial(),ring=new GroundRing(2,material),baseline=ring.gpuBytes;
  const chart={project(x,z){
    const wet=x<.7,height=wet?0:38;
    return {x,z,y:height,height,lat:-80,lon:10,shore:x-.7,wet,biome:wet?'ocean':'ice',polar:wet?0:2};
  }};
  ring.update(chart,0,0,true);
  assert.ok(ring.iceMesh.visible);
  assert.ok(ring.gpuBytes>baseline);
  const position=ring.iceMesh.geometry.attributes.position;
  let found=0;
  for(let k=0;k<position.count;k++){
    if(Math.abs(position.getX(k)-.7)>.00001)continue;
    assert.ok(position.getY(k)===38||position.getY(k)===0);
    found++;
  }
  assert.ok(found>32);
  const world=new T.Matrix4();
  ring.update(chart,0,0,true,{staticBox:()=>false},world);
  assert.equal(ring.iceMesh.visible,false);
  assert.equal(ring.stats.submitted,0);
  ring.update(chart,0,0,true,{staticBox:()=>true},world);
  assert.equal(ring.iceMesh.visible,true);
  let released=false;
  ring.iceMesh.geometry.addEventListener('dispose',()=>{released=true;});
  ring.update(chart,180,0,true);
  assert.equal(released,true);
  assert.equal(ring.iceMesh,undefined);
  assert.equal(ring.gpuBytes,baseline);
  ring.dispose();material.dispose();
});
