import assert from 'node:assert/strict';
import test from 'node:test';
import {enuToGeo} from '../app/game/spee/geo.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {selectScans,SurveyMeshes} from '../app/game/spee/planetScans.ts';
import {buildScanContacts,publishContacts,scanTop,scansActive} from '../app/game/spee/planetScanContacts.ts';
import {cityRoof,flightRoof} from '../app/game/spee/planetObstacles.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {advanceGeo,inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {flightAction,flightInfo,newFlight,stepFlight,isPlanetFlight,excavateEarth} from '../app/game/spee/planetFlight.ts';
import {clearWinch} from '../app/game/spee/planetWinch.ts';
import {START_JD} from '../app/game/spee/physics.ts';
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,sprint:false};
const home={lat:24.3,lon:9.5,altitude:surfaceHeight(24.3,9.5)};
const near=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-4,x+' vs '+y);
function file(vertices,faces,level=1){
  const header=new TextEncoder().encode([
    'ply','format binary_little_endian 1.0','element vertex '+vertices.length,
    'property float x','property float y','property float z','property uchar red',
    'property uchar green','property uchar blue','element face '+faces.length,
    'property list uchar int vertex_indices','end_header','',
  ].join('\n'));
  const bytes=new Uint8Array(header.length+15*vertices.length+13*faces.length);
  bytes.set(header);
  const view=new DataView(bytes.buffer);
  for(const [i,vertex] of vertices.entries())for(let j=0;j<3;j++)
    view.setFloat32(header.length+15*i+4*j,vertex[j],true);
  for(const [i,face] of faces.entries()){
    const at=header.length+15*vertices.length+13*i;
    view.setUint8(at,3);
    for(let j=0;j<3;j++)view.setUint32(at+1+4*j,face[j],true);
  }
  return new File([bytes],home.lat+'_'+home.lon+'_'+home.altitude+'_'+level+'.ply');
}
const roof=(height,level)=>file([[-20,-20,height],[20,-20,height],[0,20,height]],[[0,1,2]],level);
async function survey(t,files){
  const owner=new SurveyMeshes(),chart=tangent(home.lat,home.lon);
  selectScans(files);
  t.after(()=>{owner.dispose();selectScans(null);});
  const update=async(agl=2)=>{
    const f={...home,altitude:home.altitude+agl,agl,thermal:false};
    for(let i=0;i<60;i++){
      owner.update(f,chart);
      if(!owner.stats.loading)return;
      await new Promise(resolve=>setImmediate(resolve));
    }
    assert.fail('loader failed to settle');
  };
  await update();
  return {owner,update};
}

test('probe finds the extrema inside the triangle, on a sloping edge and through a hole in the bounding box',async t=>{
  await survey(t,[file([[-10,-10,0],[10,-10,20],[0,10,10]],[[0,1,2]])]);
  near(scanTop(home,1.7),home.altitude+11.7);
  near(scanTop(home,0),home.altitude+10);
  assert.equal(scanTop(home,.42,.28,2.4),null);
  const east=enuToGeo({east:7,north:0,up:0},home);
  assert.equal(scanTop(east,1),null);
  assert.ok(scanTop(east,2)>home.altitude+15);
  assert.equal(cityRoof(home.lat,home.lon,9),null,'OSM alone stays independent of user surveys');
  near(flightRoof(home.lat,home.lon,9),home.altitude+10+(40+Math.sqrt(1220))/10);
});

test('walking clears a high span but a suspended load and the landing envelope cannot pass through it',async t=>{
  const f=newFlight(home,START_JD,home.altitude+5);
  const {owner,update}=await survey(t,[roof(32,2),roof(5,1),roof(2,0)]);
  assert.equal(owner.stats.collisionFaces,1);
  assert.equal(flightRoof(home.lat,home.lon,.42,2.4),null);
  near(flightRoof(home.lat,home.lon,9),home.altitude+32);
  stepFlight(f,idle,.05);
  near(flightInfo(f).roofClearance,12);
  assert.equal(f.recovery,'building');
  assert.equal(flightInfo(f).pad.block,'Bâtiment sous la coque');
  assert.ok(isPlanetFlight(f));
  await update(600);
  near(flightRoof(home.lat,home.lon,9),home.altitude+5);
  const line={swayX:0,swayZ:0,drop:16,lift:1};
  assert.equal(clearWinch(home,home.altitude,line,line),false);
  await update(1250);
  near(flightRoof(home.lat,home.lon,.42,2.4),home.altitude+2);
  assert.equal(owner.stats.collisionFaces,1);
  selectScans(null);
  assert.equal(flightRoof(home.lat,home.lon,9),null);
  assert.equal(scansActive(),false);
  await update();
  assert.equal(owner.stats.bytes,0);
  assert.equal(owner.stats.collisionFaces,0);
});

test('a late vertical wall arrests a sprint without tunnelling and a coplanar survey does not seal the ramp',async t=>{
  const f=newFlight(home,START_JD,home.altitude+3);
  flightAction(f,'interact');
  for(let i=0;i<100&&!f.onFoot;i++)stepFlight(f,idle,.05);
  assert.ok(f.onFoot);
  const {owner}=await survey(t,[file([
    [-12,-12,0],[12,-12,0],[0,12,0],
    [-3,-14,-2],[3,-14,-2],[3,-14,8],[-3,-14,8],
  ],[[0,1,2],[3,4,5],[5,6,3]])]);
  assert.equal(owner.stats.collisionFaces,3);
  assert.equal(flightRoof(home.lat,home.lon,9),null);
  f.fast=3;
  stepFlight(f,{...idle,forward:1,sprint:true},.2);
  assert.equal(f.obstacle,'building');
  const range=inverseGeo(home,f).metres;
  assert.ok(range>=13&&range<14,String(range));
  assert.ok(isPlanetFlight(f)&&f.onFoot);
  assert.match(excavateEarth(f),/protégée/);
  const ahead=advanceGeo(home,Math.PI,14);
  near(scanTop({...ahead,altitude:home.altitude},.42),home.altitude+8.000015);
});

test('a Morton bound spanning the date line is independent of render distance and supports cancellation',async t=>{
  const anchor={lat:15,lon:179.99999,altitude:50};
  const vertex=new Float32Array([0,5,-10,20,5,-10,10,5,10]);
  const faces=Uint16Array.from({length:3*301},(_,i)=>i%3);
  const c=await buildScanContacts(anchor,vertex,faces,()=>false);
  assert.ok(c.bytes<4000);
  publishContacts(t,[c]);t.after(()=>publishContacts(t,[]));
  const across=enuToGeo({east:10,up:0,north:0},anchor);
  assert.ok(across.lon<0);
  near(scanTop(across,.42),55);
  let checks=0;
  assert.equal(await buildScanContacts(anchor,vertex,new Uint16Array(3*131072),()=>++checks>1),undefined);
  assert.equal(checks,2);
});

test('a full 131072-face patch keeps its index under 1 MiB and retains both deck and wall hits',async t=>{
  const p=new Float32Array(255*255*3);
  const tri=new Uint16Array(3*131072);
  for(let z=0;z<255;z++)for(let x=0;x<255;x++){
    const i=z*255+x;
    p.set([(x-127)*2,2+(x-127)*.01,(z-127)*2],3*i);
    if(z<254&&x<254)tri.set([i,i+1,i+255,i+255,i+1,i+256],6*(z*254+x));
  }
  const v=p.length/3,vertices=new Float32Array(p.length+9);
  vertices.set(p);vertices.set([72,0,-12,72,17,0,72,0,12],p.length);
  tri.set([v,v+1,v+2],tri.length-3);
  const index=await buildScanContacts(home,vertices,tri,()=>false);
  assert.equal(index.bytes,917504);
  publishContacts(t,[index]);t.after(()=>publishContacts(t,[]));
  near(scanTop(home,9),home.altitude+2.045);
  const wall=enuToGeo({east:72,up:0,north:0},home);
  near(scanTop(wall,.42),wall.altitude+17);
  near(scanTop(wall,.42,.28,2.4),wall.altitude+2.4);
  assert.equal(scanTop(enuToGeo({east:260,up:0,north:0},home),.42),null);
});
