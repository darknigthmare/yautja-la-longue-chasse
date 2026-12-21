import test from 'node:test';
import assert from 'node:assert/strict';
import lakeData from '../app/game/spee/data/planetLakes.json' with {type:'json'};
import { createWaterIndex, inlandWater, waterPolygons, WATER_RANGE } from '../app/game/spee/planetWater.ts';
import { WGS84 } from '../app/game/spee/geo.ts';

const close=(a,b,tolerance=.001)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=tolerance,a+' vs '+b);
const distance=(lat,lon)=>inlandWater(lat,lon)?.distance??Infinity;
function ring(w,s,e,n) {
  // Encodes a closed rectangle in the exact delta format of the source.
  return [w,s,e-w,0,0,n-s,w-e,0,0,s-n].map(d=>Math.round(d*1e6));
}
const lake=(id,level,...polygons)=>({id,name:id,level,reservoir:false,alkaline:false,polygons});

test('One level and one metadata record apply to every part of each lake',()=>{
  const polygons=waterPolygons();
  assert.strictEqual(waterPolygons(),polygons);
  assert.equal(polygons.length,lakeData.lakes.reduce((n,l)=>n+l.polygons.length,0));
  const sources=new Map(lakeData.lakes.map(l=>[l.id,l]));
  const levels=new Map();
  for(const p of polygons) {
    const source=sources.get(p.id);
    assert.ok(source&&p.name&&p.rings.length>0&&Number.isFinite(p.referenceLevel));
    assert.equal(p.estimated,source.level===null);
    if(!p.estimated) assert.equal(p.referenceLevel,source.level);
    assert.equal(p.level,Math.max(.1,p.referenceLevel));
    assert.equal(p.reservoir,source.reservoir);
    assert.equal(p.alkaline,source.alkaline);
    if(levels.has(p.id)) assert.equal(levels.get(p.id),p.level);
    levels.set(p.id,p.level);
  }
  assert.equal(levels.size,sources.size);
  assert.ok(polygons.some(p=>p.estimated));
  assert.ok(polygons.some(p=>!p.estimated));
});

test('Known basins include mountain lakes, salt water and a reservoir with a constant model level',()=>{
  for(const [lat,lon,name,level] of [
    [46.45,6.6,'Léman',372],[47.6,-87,'Supérieur',184],[53,107.8,'Baïkal',455],
    [-16,-69.35,'Titicaca',3812],[23.25,32.85,'Nasser',183],[31.5,35.5,'mer Morte',.1],
  ]) {
    const sample=inlandWater(lat,lon);
    assert.ok(sample&&sample.distance<0,name);
    assert.equal(sample.name,name);
    assert.equal(sample.level,level);
    assert.equal(sample.estimated,false);
  }
  assert.ok(inlandWater(23.25,32.85).reservoir);
  assert.ok(inlandWater(40.9,-112.6).alkaline);
  assert.ok(inlandWater(31.5,35.5).referenceLevel<0);
  assert.ok(inlandWater(42,51).referenceLevel<0);
  assert.equal(inlandWater(42,51).level,.1);
});

test('Shores give a signed metric distance with an exact zero, stable saturation and no false sea hits',()=>{
  const {find}=createWaterIndex([lake('square',23,[ring(0,-.2,.25,.2)])]);
  const m=WGS84.a*Math.PI/180;
  for(const x of [-2001,-1999,-1200,-40,-.2,0,.2,40,1200,1999,2001,3000,3500,2090,2001,1999]) {
    const q=find(0,x/m);
    if(x< -WATER_RANGE) assert.equal(q,null);
    else close(q.distance,-Math.min(x,WATER_RANGE),1e-6);
  }
  assert.equal(find(0,0).distance,0);
  assert.equal(find(.2,.25).distance,0);
  assert.strictEqual(find(0,.1),find(0,.12));
  assert.equal(inlandWater(0,-160),null);
  assert.equal(inlandWater(90,180),null);
  assert.equal(inlandWater(-90,-180),null);
  assert.throws(()=>inlandWater(91,0),RangeError);
  assert.throws(()=>inlandWater(0,NaN),RangeError);
});

test('Dateline-crossing ring and opposite-side hole are continuous across wrapped longitudes',()=>{
  const basin=lake('seam',-12,[ring(179.8,-1,-179.8,1),ring(-179.92,-.2,179.92,.2)]);
  const {find}=createWaterIndex([basin]);
  for(const lon of [-540,-180,180,540]) {
    assert.equal(find(0,lon),null);
    assert.equal(find(.5,lon).level,.1);
    assert.equal(find(.5,lon).referenceLevel,-12);
    assert.equal(find(.5,lon).distance,-WATER_RANGE);
  }
  for(const direction of [-1,1]) {
    assert.ok(find(0,direction*179.91).distance<0);
    assert.ok(find(0,direction*179.93).distance>0);
    assert.equal(find(0,direction*179.92).distance,0);
    assert.ok(find(.5,direction*179.79).distance>0);
    assert.equal(find(.5,direction*179.7),null);
  }
});

test('Multipart lakes, islands and overlapping basins use the containing polygon before the nearest dry bank',()=>{
  const a=lake('a',100,[ring(0,0,.5,.5),ring(.1,.1,.4,.4)],[ring(1,1,1.2,1.2)]);
  const b=lake('b',200,[ring(.45,.1,.6,.4)]);
  for(const records of [[a,b],[b,a]]) {
    const {find}=createWaterIndex(records);
    assert.equal(find(.25,.25),null);
    assert.ok(find(.25,.11).distance>0);
    assert.ok(find(.25,.09).distance<0);
    assert.equal(find(1.1,1.1).id,'a');
    assert.equal(find(.25,.449).id,'a');
    assert.equal(find(.25,.475).id,'a');
    assert.equal(find(.25,.499).id,'b');
    assert.equal(find(.25,.5).id,'b');
  }
  // Isle Royale and Olkhon have interior points more than two kilometres
  // from the shoreline. A nearby bank remains queryable from the dry side.
  assert.equal(inlandWater(48.06,-88.72),null);
  assert.ok(distance(48.08,-88.6)>0&&distance(48.08,-88.6)<WATER_RANGE);
  assert.equal(inlandWater(53.15,107.39),null);
  assert.ok(distance(53.15,107.5)>0&&distance(53.15,107.5)<WATER_RANGE);
  assert.ok(distance(53.15,107.6)<0);
  assert.equal(inlandWater(45.021511,50.2961448),null);
  assert.ok(distance(46.4123195,52.9954463)>0&&distance(46.4123195,52.9954463)<WATER_RANGE);
  assert.ok(distance(45.03,50.25)<0);
});

// Independent reference. Cast the ray north, inspect all ring segments
// without the spatial index, and find the perpendicular distance by area.
function exhaustive(p,lat,lon) {
  const phi=lat*Math.PI/180,scale=1-WGS84.e2*Math.sin(phi)**2;
  const n=WGS84.a/Math.sqrt(scale)*Math.PI/180;
  const ex=n*Math.cos(phi),ey=n*(1-WGS84.e2)/scale;
  let wet=false,minimum=Infinity;
  for(const r of p.rings) {
    let x=r[0],y=r[1];
    for(let i=2;i<r.length;i+=2) {
      const px=ex*(x/1e6-lon),py=ey*(y/1e6-lat);
      x+=r[i];y+=r[i+1];
      const qx=ex*(x/1e6-lon),qy=ey*(y/1e6-lat);
      if((px>0)!==(qx>0)&&py-px*(qy-py)/(qx-px)>0) wet=!wet;
      const ux=qx-px,uy=qy-py;
      const d=px*ux+py*uy>=0?Math.hypot(px,py):qx*ux+qy*uy<=0?Math.hypot(qx,qy):
        Math.abs(px*qy-py*qx)/Math.hypot(ux,uy);
      minimum=Math.min(minimum,d);
    }
  }
  return wet?-Math.min(minimum,WATER_RANGE):minimum>WATER_RANGE?Infinity:minimum;
}
test('Indexed queries agree with a full edge scan in multiple basins and after reversing traversal',()=>{
  const shapes=waterPolygons();
  const probes=[];
  let seed=873215;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const name of ['Smallwood','Léman','Victoria','Baïkal','Nasser','Supérieur']) {
    const p=shapes.find(s=>s.name===name);
    const [w,s,e,n]=p.bbox;
    for(let i=0;i<60;i++) {
      const lat=s+(n-s)*random(),lon=w+(e-w)*random();
      let expected=Infinity;
      for(const basin of shapes) {
        const [left,bottom,right,top]=basin.bbox;
        if(lon<left-.2||lon>right+.2||lat<bottom-.03||lat>top+.03) continue;
        expected=Math.min(expected,exhaustive(basin,lat,lon));
      }
      probes.push([lat,lon,expected]);
    }
  }
  for(const batch of [probes,probes.slice().reverse()]) for(const [lat,lon,expected] of batch) {
    const d=distance(lat,lon);
    if(expected===Infinity) assert.equal(d,Infinity);else close(d,expected,1e-5);
  }
});

test('One million coherent water probes reuse the index without an expanding cache',t=>{
  const index=waterPolygons(),start=performance.now();
  let hits=0;
  for(let i=0;i<1_000_000;i++) {
    const water=inlandWater(46.4+(i%997)/6000,6.45+(i%1019)/4000);
    if(water) hits++;
  }
  assert.ok(hits>0&&hits<1_000_000);
  assert.strictEqual(waterPolygons(),index);
  t.diagnostic('One million Léman probes · '+(performance.now()-start).toFixed(1)+' ms · '+hits+' hits');
});
