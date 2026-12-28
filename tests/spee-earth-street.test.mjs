import test from 'node:test';
import assert from 'node:assert/strict';
import {readVectorTile,vectorCell} from '../app/game/spee/planetVector.ts';
import {noteTile,streamedRegions} from '../app/game/spee/streamedRegions.ts';
import {citySurveys,side} from '../app/game/spee/planetObstacles.ts';
import {fittings,fittingKind} from '../app/game/spee/osmStyles.ts';
import {fittingAt,streetPieces} from '../app/game/spee/streetLayout.ts';
import {StreetPeople,footways,footing,corner} from '../app/game/spee/StreetPeople.ts';
import {vehicleHalf,vehicleOf} from '../app/game/spee/StreetFleet.ts';
import {postColour,streetModel} from '../app/game/spee/streetModels.ts';

const {x,y}=vectorCell(48.2,1.7),blank=readVectorTile({x:Math.floor(x),y:Math.floor(y)},new Uint8Array());
const [lon,lat]=blank.origin,metre=1/110574,wide=metre/Math.cos(lat*Math.PI/180);
const at=(east,north)=>[lon+east*wide,lat+north*metre];
const buildings=[];for(let i=-6;i<=6;i++)for(const j of [-1,1])buildings.push({id:i+':'+j,height:15,ring:[[-14,-9],[14,-9],[14,9],[-14,9]].map(([a,b])=>at(i*30+a,j*20+b))});
const thing=(kind,east,north)=>[fittings.indexOf(kind),...at(east,north)];
const street={id:'r',kind:'secondary',width:8,line:[at(-190,0),at(190,0)]};
const town={...blank,id:'mvt-rue',buildings,roads:[street],fittings:[thing('stop',30,1),thing('bollard',60,0),thing('post',0,20),thing('toilets',-40,7)]};

const pieces=t=>{
  noteTile(town,1);streamedRegions.set(town.id,town);
  t.after(()=>{noteTile(town,-1);streamedRegions.clear();});
  const [data]=citySurveys(lat,lon,0),out=[];
  for(let i=-2;i<=1;i++)for(let j=-2;j<=1;j++)for(const p of streetPieces(data,i,j)){assert.equal(Math.floor(p.x/side),i);assert.equal(Math.floor(p.z/side),j);out.push(p);}
  return out;
};

test('surveyed pieces keep their place, leave the roadway and never stand in a house',t=>{
  const all=pieces(t),of=k=>all.filter(p=>p.kind===k);
  const [stop]=[...of('stop'),...of('shelter')];
  assert.ok(Math.abs(stop.x-30)<.6&&Math.abs(stop.z)>4.9,'a stop mapped on the roadway stands on the pavement');
  assert.ok(Math.cos(stop.yaw)*stop.z<0,'and faces the street');
  assert.ok(Math.hypot(of('bollard')[0].x-60,of('bollard')[0].z)<1,'a bollard bars the way it is mapped on');
  assert.equal(of('post').length,0,'the box inside a house is not in the street');
  assert.equal(of('toilets').length,1);
});

test('lamps line the streets of a town at regular steps, off the roadway, always the same',t=>{
  const all=pieces(t),lamps=all.filter(p=>p.kind==='lamp'||p.kind==='lantern').sort((a,b)=>a.x-b.x);
  assert.ok(lamps.length>=10,lamps.length+' lamps');
  for(const l of lamps){assert.ok(Math.abs(l.z)>4&&Math.abs(l.z)<5.3);assert.ok(Math.cos(l.yaw)*l.z<0,'the arm reaches over the street');}
  for(let i=1;i<lamps.length;i++)assert.ok(Math.abs(lamps[i].x-lamps[i-1].x-30)<.5);
});

test('a walker is turned aside by a kiosk, not by the open pavement',t=>{
  const cabin=pieces(t).find(p=>p.kind==='toilets');
  const hit=fittingAt({lat:lat-(cabin.z-1.2)*metre,lon:lon+cabin.x*wide});
  assert.ok(hit?.keep>1.9);assert.ok(Math.abs(hit.tree.lon-(lon+cabin.x*wide))/wide<1);
  assert.equal(fittingAt({lat:lat+6*metre,lon:lon+14*wide}),null);
});

test('tile tags read as street furniture, and every kind has a full and a far shape at true size',()=>{
  assert.equal(fittingKind('bus','bus_stop'),'stop');assert.equal(fittingKind('restaurant','restaurant'),undefined);
  assert.notEqual(postColour(51.5,-.1),postColour(48.85,2.35));assert.notEqual(postColour(40.7,-74),postColour(48.85,2.35));
  for(const kind of fittings){
    const near=streetModel(kind).body,far=streetModel(kind,true).body;near.computeBoundingBox();const {min,max}=near.boundingBox;
    assert.ok(near.index.count>far.index.count&&far.index.count>0,kind);
    assert.ok(min.y>-.1&&max.y>.3&&max.y<9&&max.x-min.x<8,kind+' '+[min.y,max.y]);
    assert.ok(near.getAttribute('position').array.every(Number.isFinite),kind);
  }
});

test('people keep to the pavement of their block, clear of houses and poles, and run from an unveiled hunter',t=>{
  pieces(t);
  const [data]=citySurveys(lat,lon,0),crowd=new StreetPeople();crowd.most=14;
  const eye={x:0,z:0},veiled={onFoot:true,cloak:true};
  crowd.walk(veiled,data,eye,null,0);
  assert.ok(crowd.walkers.length>=6,crowd.walkers.length+' walkers');
  const from=new Map(crowd.walkers.map(w=>[w.seed,[w.x,w.z]]));let moved=0;
  for(let k=0;k<900;k++){
    crowd.walk(veiled,data,eye,null,1/30);
    for(const w of crowd.walkers){assert.equal(data.roof(w.x,w.z,.1),null,'never in a house');assert.ok(w.pace<=1.6);if(from.has(w.seed))moved=Math.max(moved,Math.hypot(w.x-from.get(w.seed)[0],w.z-from.get(w.seed)[1]));}
  }
  assert.ok(moved>15,'they get somewhere: '+moved);
  const kept=crowd.walkers.filter(w=>Math.abs(w.z)>4).length;
  assert.ok(kept>=crowd.walkers.length*.8,kept+' of '+crowd.walkers.length+' on the pavement');
  const w=crowd.walkers[0],hunter={x:w.x+5,z:w.z};
  for(let k=0;k<90;k++)crowd.walk({onFoot:true,cloak:false},data,hunter,null,1/30);
  assert.ok(w.pace>2.5&&Math.hypot(w.x-hunter.x,w.z-hunter.z)>7);
});

test('a walker goes round the block without crossing, and comes back from a dead end',()=>{
  const road=(a,b)=>({a,b,left:{x:-(b.z-a.z)/50,z:(b.x-a.x)/50},right:{x:-(b.z-a.z)/50,z:(b.x-a.x)/50},kind:'residential',width:6,radius:3.4,offset:0,length:50});
  const p=(x,z)=>({x,z}),east=road(p(0,0),p(50,0)),up=road(p(50,0),p(50,50)),down=road(p(50,-50),p(50,0)),ways=footways([east,up,down]);
  for(const [hand,next,back] of [[1,up,false],[-1,down,true]]){const w={piece:east,back:false,hand,s:50,seed:4};corner(w,ways);assert.equal(w.piece,next);assert.equal(w.back,back);}
  const w={piece:up,back:false,hand:1,s:50,seed:4},before=footing(w,{roof:()=>null});corner(w,ways);
  assert.equal(w.piece,up);assert.equal(w.back,true);assert.ok(Math.sign(footing(w,{roof:()=>null}).x-50)!==Math.sign(before.x-50),'on the other pavement');
});

test('traffic is mixed: buses keep to wide streets, yellow cabs to their city',()=>{
  const at=(width,la,lo)=>new Set(Array.from({length:200},(_,i)=>vehicleOf(i/200,width,la,lo)));
  assert.ok(!at(5,48.8,2.3).has('bus')&&at(10,48.8,2.3).has('bus'));
  assert.ok(!at(10,48.8,2.3).has('taxi')&&at(10,40.75,-73.98).has('taxi'));
  for(const kind of at(10,40.75,-73.98))assert.ok(vehicleHalf[kind]>.9&&vehicleHalf[kind]<6);
});
