import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import atlas from '../app/game/spee/data/fabric.json' with {type:'json'};
import {createFabric,readFabric,decodeFabric,fabricSector,fabricWindow,fabricPoint} from '../app/game/spee/earthFabric.ts';
import {buildDistrict} from '../app/game/spee/estimatedDistrict.ts';
import {DistrictPreview,clearOf} from '../app/game/spee/estimatedStream.ts';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';
import {streetWindow,StreetStream} from '../app/game/spee/planetStreets.ts';
import {cityIndexes,cityRoof} from '../app/game/spee/planetObstacles.ts';
import {estimatedRegions,estimateAt,publishEstimate,streamedRegions,waterRevision} from '../app/game/spee/streamedRegions.ts';
import {estimateHeights} from '../app/game/spee/storeys.ts';

const raw=id=>readFileSync(new URL('../public/game/spee/'+atlas.files[id].file,import.meta.url));
const pending=()=>new Promise(resolve=>setImmediate(resolve));
const source=()=>createFabric(async id=>readFabric(inflateSync(raw(id))));
const eye=(lat=48.85935,lon=2.3512)=>({lat,lon,agl:540,speed:0,onFoot:false,landing:false,auto:false,target:null});
const complete=job=>{
  let step=job.next(),steps=0;
  while(!step.done){assert.ok(++steps<2000);step=job.next();}
  return step.value;
};
const actual=async(archive,p)=>{
  for(let i=0;i<5;i++){archive.update(p);await pending();}
  return archive.at(p.lat,p.lon);
};

test('WSF · l’intégralité des pages de la distribution correspond aux deux GeoTIFF transcodés',()=>{
  let bytes=0;
  const digest=createHash('sha256');
  const pages=Object.entries(atlas.files);
  assert.equal(pages.length,1893);
  assert.deepEqual(atlas.stats.slice(0,3),[352146703,4739643455,252704855795]);
  assert.match(atlas.credit,/DLR · CC BY 4.0/);
  const counts=[0,0,0];
  const header=atlas.side**2/8,tag=Buffer.alloc(4);
  for(const [id,file] of pages){
    const data=raw(id);
    assert.equal(file.file,'relief/quartiers-'+id.padStart(4,'0')+'.bin');
    assert.equal(data.length,file.size);
    assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);
    bytes+=data.length;
    const values=inflateSync(data,{maxOutputLength:file.raw});
    assert.equal(values.length,file.raw);
    tag.writeUInt32LE(+id);digest.update(tag).update(values);
    let count=0;
    for(let i=0;i<header;i++)for(let b=values[i];b;b&=b-1)count++;
    for(let i=header;i<header+count;i++)counts[values[i]>=16?0:values[i]]++;
  }
  assert.equal(bytes,126475230);
  assert.deepEqual(counts,atlas.stats.slice(3));
  assert.equal(digest.digest('hex'),atlas.rawSha256);
});

test('WSF · points contrôlés sur le globe, métropole, alpage, désert, océan et pôles',async()=>{
  const archive=source();
  const observations=[
    [48.85935,2.3512,16.7,60,87],[30.04,31.24,10.6,60,87],
    [40.748,-73.985,35,36,87],[-23.548,-46.638,13.2,21,87],
    [31.222,121.458,13.2,46,87],[19.076,72.8777,8.5,21,173],
    [-31.951,115.86,6.7,60,87],[-33.926,18.424,13.2,36,87],
    [61.221,-149.892,8.5,7,173],[43.734,7.416,48,36,87],
  ];
  for(const [lat,lon,h,f,m] of observations){
    const a=await actual(archive,eye(lat,lon));
    assert.deepEqual([a.height,a.fraction,a.metres],[h,f,m]);
    assert.deepEqual(archive.at(lat,lon+360),a);
    const s=archive.status();
    assert.ok(s.tiles<=4&&s.bytes<=s.limit&&s.limit<24*1024**2);
  }
  for(const [lat,lon] of [[35.681,139.76],[-6.416,-77.924],[24,15],[-26,-15],[90,5],[-90,5]]){
    assert.equal(await actual(archive,eye(lat,lon)),undefined);
  }
  assert.ok(archive.status().evicted>=6);
  assert.ok(archive.status().reads<30);
  assert.equal(fabricSector(65,-180),fabricSector(65,180));
  assert.equal(fabricSector(-90,0),-1);
  assert.deepEqual(fabricWindow(eye(65,-180)),fabricWindow(eye(65,180)));
  archive.update(eye(1,2));archive.close();await pending();
  assert.equal(archive.status().bytes,0);
});

test('WSF · mailles à 3 précisions, index borné, troncature et fin de lecture obsolète',async()=>{
  const h=atlas.side**2/8,a=new Uint8Array(h+3+4+16);
  a[0]=7;a.set([0x12,1,2,0x21,0x34,0x45,0x56],h);
  a.set([0x43,0x54],h+7);
  const page=readFabric(a);
  assert.deepEqual(fabricPoint(page,1,2),{fraction:.125,height:4,span:4,metres:346});
  assert.equal(fabricPoint(page,7,3).height,10.6);
  assert.equal(fabricPoint(page,9,0).height,6.7);
  assert.equal(fabricPoint(page,10,0),undefined);
  for(const size of [0,h-1,h,h+2,a.length-1])assert.throws(()=>readFabric(a.slice(0,size)),/incomplet/);
  for(const offset of [h,h+3,h+7]){const b=a.slice();b[offset]=3;assert.throws(()=>readFabric(b),/incomplet/);}
  const c=new AbortController();
  const blob=new Blob([raw(1311)]);
  assert.ok((await decodeFabric(blob,1311,c.signal)).byteLength>4194304);
  await assert.rejects(decodeFabric(blob.slice(1),1311,c.signal),/incomplet/);
  c.abort();await assert.rejects(decodeFabric(blob,1311,c.signal),{name:'AbortError'});
  const reads=[];
  const archive=createFabric((id,signal)=>new Promise(resolve=>reads.push({id,signal,resolve})));
  archive.update({...eye(),agl:140000});assert.equal(reads.length,0);
  archive.update(eye());archive.update(eye(30.04,31.24));
  assert.equal(reads[0].signal.aborted,true);
  reads[0].resolve(page);await pending();archive.update(eye(30.04,31.24));
  assert.equal(archive.status().tiles,0);
  reads[1].resolve(page);await pending();archive.update(eye(30.04,31.24));
  assert.equal(archive.status().tiles,1);
  assert.equal(archive.loaded(48.85935,2.3512),false);
  archive.close();
});

const everywhere={at:()=>({height:16.7,fraction:36,span:1,metres:87}),loaded:()=>true,status:()=>({})};
const flat=()=>4,open=()=>false;
const make=(t,source=everywhere,land=flat)=>complete(buildDistrict(t,source,land,open,open));
const box=[[2.351,48.859],[2.35125,48.859],[2.35125,48.85884],[2.351,48.85884]];

test('WSF · une hauteur explicite de 5 m et un relevé de niveaux priment sur la moyenne du quartier',()=>{
  const buildings=[{height:5},{height:5,levels:1},{height:5},{height:5},{height:5},{height:5},{height:5},{height:5}]
    .map((a,i)=>({...a,id:i,ring:box}));
  complete(estimateHeights({bounds:[2.34,48.85,2.36,48.87],buildings},new WeakSet([buildings[0]]),everywhere.at));
  assert.equal(buildings[0].height,5);
  assert.equal(buildings[1].height,5);
  assert.ok(buildings.slice(2).every(v=>v.height>11&&v.estimated));
});

test('WSF · les tuiles sont répétables, sèches, vides sans données et distinctes du cadastre',async()=>{
  const map=source(),p=eye(),tiles=streetWindow(p.lat,p.lon);
  await actual(map,p);
  const a=complete(buildDistrict(tiles[0],map));
  assert.deepEqual(complete(buildDistrict(tiles[0],map)),a);
  assert.ok(a.buildings.length>640&&a.roads.length>200);
  assert.ok(a.buildings.every(b=>b.estimated&&!b.publicDoor));
  assert.ok(a.buildings.some(b=>b.holes));
  for(const field of ['hydro','places','streets','fittings','lands'])assert.equal(a[field],undefined);
  assert.equal(make(tiles[0],{at:()=>undefined}),undefined);
  assert.equal(make(tiles[0],everywhere,()=>NaN),undefined);
  assert.equal(complete(buildDistrict(tiles[0],everywhere,flat,()=>true)),undefined);
  assert.equal(complete(buildDistrict(tiles[0],everywhere,flat,open,()=>true)),undefined);
  const monaco=eye(43.734,7.416);
  await actual(map,monaco);
  assert.equal(complete(buildDistrict(streetWindow(monaco.lat,monaco.lon)[0],map)),undefined);
  map.close();
});

test('WSF · un retrait métrique sépare chaque maison de la chaussée, à l’équateur et dans les deux hémisphères',()=>{
  for(const p of [eye(0,0),eye(39.4,1.7),eye(53,-176),eye(78,179.999),eye(-52,117.4)]){
    const t=streetWindow(p.lat,p.lon)[0],d=make(t);
    const [w,s,e,n]=d.bounds;
    const dx=Math.cos((s+n)/2*Math.PI/180)*111320,dy=110570;
    const point=([x,y])=>[(x-w)*dx,(y-s)*dy];
    const bins=new Map(),cell=110;
    const addr=(x,y)=>Math.floor(x/cell)*1e3+Math.floor(y/cell);
    const segments=new Set();
    for(const road of d.roads){
      const [[x,y],[a,b]]=road.line.map(point),id=JSON.stringify(road.line);
      assert.ok(!segments.has(id));segments.add(id);
      const u=a-x,v=b-y;
      for(let i=Math.floor((Math.min(x,a)-11)/cell);i<=Math.floor((Math.max(x,a)+11)/cell);i++){
        for(let j=Math.floor((Math.min(y,b)-11)/cell);j<=Math.floor((Math.max(y,b)+11)/cell);j++){
          const k=i*1e3+j;if(!bins.has(k))bins.set(k,[]);
          bins.get(k).push({x,y,u,v,r:road.width/2});
        }
      }
    }
    const ids=new Set();
    let area=0;
    for(const b of d.buildings){
      assert.ok(!ids.has(b.id));ids.add(b.id);
      for(const path of [b.ring,...b.holes??[]]){
        for(let j=0;j<path.length;j++){
          const [lon,lat]=path[j];
          assert.ok(lon>w&&lon<e&&lat>s&&lat<n);
          const [x,y]=point(path[j]),[a,c]=point(path[(j+1)%path.length]);
          area+=(a*y-c*x)/2;
          for(const r of bins.get(addr(x,y))??[]){
            const h=x-r.x,k=y-r.y,q=Math.max(0,Math.min(1,(r.u*h+r.v*k)/(r.u*r.u+r.v*r.v)));
            assert.ok(Math.hypot(h-q*r.u,k-q*r.v)>=r.r+1.6);
          }
        }
      }
    }
    const cover=area/((e-w)*dx*(n-s)*dy);
    assert.ok(cover>.33&&cover<.39,String(cover));
  }
});

test('WSF · entrée bornée, pas de mur au pilote ni au vaisseau, reprise prioritaire par une carte',()=>{
  const view={...eye(),onFoot:true,agl:1.75,ship:{lat:48.859,lon:2.3525}};
  const queue=streetWindow(view.lat,view.lon),head=queue[0];
  const budget=new EarthBudget();budget.quality(true);
  const source={...everywhere,close(){},update(){}};
  const preview=new DistrictPreview(budget,source,(t,f)=>buildDistrict(t,f,flat,open,open));
  const stream=new StreetStream(budget,undefined,preview);
  const rev=waterRevision();
  try{
    const waiting=new Map();
    assert.equal(preview.step(view,queue,waiting,true,false),false);
    assert.equal(preview.step(view,queue,waiting,true,true),false);
    assert.equal(preview.status().busy,true);
    assert.ok(preview.status().steps<=64);
    for(let i=0;i<1000&&estimatedRegions.size<5;i++)preview.step(view,queue,waiting,true,true);
    assert.equal(estimatedRegions.size,5);
    assert.ok(preview.status().houses>3000);
    const d=estimateAt(view.lat,view.lon);
    assert.equal(d,estimatedRegions.get(head.key));
    assert.equal(cityRoof(view.lat,view.lon,4),null);
    assert.equal(cityRoof(view.ship.lat,view.ship.lon,12),null);
    assert.equal(estimateAt(view.lat,view.lon+360),d);
    assert.ok(cityIndexes(view.lat,view.lon,0).some(q=>q.id===d.id));
    assert.equal(waterRevision(),rev);
    const survey={...d,id:'survey',buildings:[],roads:[]};
    stream.mode='world';
    stream.waiting.set(head.key,survey);
    stream.update({...view,landing:true});
    assert.equal(streamedRegions.size,0);
    budget.pause(true);
    stream.update(view);
    assert.equal(streamedRegions.size,0);
    stream.update({...eye(),agl:40});
    assert.equal(streamedRegions.size,0);
    stream.update(eye());
    assert.equal(streamedRegions.get(head.key),survey);
    assert.equal(estimatedRegions.has(head.key),false);
    assert.equal(cityIndexes(view.lat,view.lon,0).some(q=>q.id===d.id),false);
    assert.equal(cityIndexes(view.lat,view.lon,0).some(q=>q.id==='survey'),true);
    assert.equal(clearOf({bounds:[179.9,39.9,180,40.1]},eye(40,-179.9999)),false);
    assert.equal(clearOf(d,{...eye(1,2),ship:view.ship}),false);
  }finally{stream.close();}
  assert.equal(estimatedRegions.size,0);
  assert.equal(streamedRegions.size,0);
});

test('WSF · les murs simulés ont un toit physique, sans changement du relief ou des eaux',()=>{
  const p=eye(),cell=streetWindow(p.lat,p.lon)[0],d=make(cell);
  const before=waterRevision();
  const b=d.buildings.find(b=>!b.holes&&b.height>=13),lon=b.ring.reduce((x,v)=>x+v[0]/4,0),lat=b.ring.reduce((x,v)=>x+v[1]/4,0);
  try{
    assert.equal(cityRoof(lat,lon),null);
    publishEstimate(cell.key,d);
    assert.ok(Number.isFinite(cityRoof(lat,lon)));
    assert.equal(waterRevision(),before);
  }finally{publishEstimate(cell.key);}
  assert.equal(cityRoof(lat,lon),null);
});
