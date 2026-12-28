import test from 'node:test';
import assert from 'node:assert/strict';
import {readVectorTile,vectorCell} from '../app/game/spee/planetVector.ts';
import {greenAt,groundAt,noteTile,streamedRegions,townAt} from '../app/game/spee/streamedRegions.ts';
import {demDetail} from '../app/game/spee/planetDEM.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {habitOf} from '../app/game/spee/cityArchitecture.ts';
import {treesIn,cellOf,heartOf,wild,standOf} from '../app/game/spee/earthForest.ts';
import {buildingStyle,landKind} from '../app/game/spee/osmStyles.ts';

const {x,y}=vectorCell(48.2,1.7),blank=readVectorTile({x:Math.floor(x),y:Math.floor(y)},new Uint8Array());
const [lon,lat]=blank.origin,metre=1/110574,wide=metre/Math.cos(lat*Math.PI/180);
const block=(east,north,size=9)=>[[-size,-size],[size,-size],[size,size],[-size,size]].map(([a,b])=>[lon+(east+a)*wide,lat+(north+b)*metre]);
const buildings=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)buildings.push({id:i+':'+j,height:18,ring:block(i*32,j*32)});
const town={...blank,buildings,parks:[{id:'p',ring:block(40,40,30)}]};

test('a town is felt where it is built, fades beyond its last houses and leaves with its tile',()=>{
  assert.equal(townAt(lat,lon),undefined);
  noteTile(town,1);
  assert.equal(townAt(lat,lon).weight,1);
  assert.ok(townAt(lat,lon+230*wide).weight<1);
  assert.equal(townAt(lat,lon+420*wide),undefined);
  let last=1;
  for(let d=0;d<420;d+=4){const w=townAt(lat,lon+d*wide)?.weight??0;assert.ok(Math.abs(w-last)<.14,d+' m');last=w;}
  noteTile(town,-1);
  assert.equal(townAt(lat,lon),undefined);
});

test('lawns of the survey are found to a dozen metres',t=>{
  streamedRegions.set(town.id,town);t.after(()=>streamedRegions.clear());
  assert.equal(greenAt(lat+40*metre,lon+40*wide),true);
  assert.equal(greenAt(lat-40*metre,lon-40*wide),false);
});

test('each region has its roofs, and mapped colours come first',()=>{
  assert.equal(habitOf(48.85,2.35).name,'France du Nord');
  assert.equal(habitOf(45.76,4.83).name,'Méditerranée');
  assert.equal(habitOf(51.5,-.1).name,'Îles Britanniques');
  assert.equal(habitOf(40.7,-74).name,'Amérique du Nord');
  assert.equal(habitOf(35.68,139.7).name,'Japon');
  assert.equal(habitOf(-75,0),undefined);
  const of=colour=>buildingStyle(k=>k==='colour'?colour:undefined,12).wallColor;
  assert.equal(of('#bd8161'),'#bd8161');assert.equal(of('#FA0'),'#ffaa00');
  assert.match(of('teal'),/^#[a-f\d]{6}$/);assert.notEqual(of('teal'),'#008080');
  assert.equal(of('url(x)'),undefined);
});

test('streets of a hillside town lie smoother than the radar relief, on the same slope',()=>{
  const la=47.1465,lo=9.516,east=1/(111320*Math.cos(la*Math.PI/180));
  assert.ok(demDetail(la,lo),'a measured relief is bundled here');
  const walk=()=>Array.from({length:81},(_,i)=>surfaceHeight(la,lo+(i-40)*6*east));
  const bumps=h=>h.slice(8,-8).reduce((n,v,i)=>n+Math.abs(h[i]-2*v+h[i+16]),0);
  const before=walk(),here={...blank,id:'hill',buildings:Array.from({length:900},(_,k)=>{
    const e=lo+(k%30-15)*18*east,n=la+(Math.floor(k/30)-15)*18*metre;
    return {id:'h'+k,height:9,ring:[[e,n],[e+8*east,n],[e+8*east,n+8*metre],[e,n+8*metre]]};
  })};
  noteTile(here,1);
  const after=walk();
  noteTile(here,-1);
  assert.ok(bumps(after)<bumps(before)*.75,bumps(before)+' → '+bumps(after));
  after.forEach((h,i)=>assert.ok(Math.abs(h-before[i])<14,i+' · '+before[i]+' → '+h));
  assert.deepEqual(walk(),before);
});

test('surveyed woods stand where the tiles draw them, and nowhere on rock, ice, fields or roofs',t=>{
  const {row,col}=cellOf(lat,lon),heart=heartOf(row,col);
  const square=size=>[[-size,-size],[size,-size],[size,size],[-size,size]].map(([a,b])=>[heart.lon+a*wide,heart.lat+b*metre]);
  let n=0;const lay=data=>{for(const d of streamedRegions.values())noteTile(d,-1);streamedRegions.clear();const d={...blank,id:'land'+n++,...data};streamedRegions.set(d.id,d);noteTile(d,1);};
  t.after(()=>{for(const d of streamedRegions.values())noteTile(d,-1);streamedRegions.clear();});
  lay({parks:[{id:'w',cover:'forest',ring:square(60)}]});
  assert.deepEqual(groundAt(heart.lat,heart.lon),{kind:'forest',woods:true});
  assert.ok(wild(row,col));
  const wood=treesIn(row,col);
  assert.ok(wood.length>=10,wood.length+' trees');assert.deepEqual(treesIn(row,col),wood);
  lay({parks:[{id:'w',cover:'forest',ring:square(60)}],buildings:[{id:'hut',height:4,ring:square(9)}]});
  const around=treesIn(row,col);
  assert.ok(around.length<wood.length&&around.every(p=>Math.max(Math.abs(p.lat-heart.lat)/metre,Math.abs(p.lon-heart.lon)/wide)>9));
  for(const kind of ['rock','ice','sand']){lay({lands:[{kind,ring:square(60)}]});assert.equal(treesIn(row,col).length,0,kind);}
  lay(town);assert.equal(wild(row,col),false);assert.equal(treesIn(row,col).length,0);
  assert.equal(landKind('glacier'),'ice');assert.equal(landKind('vineyard'),'vineyard');assert.equal(landKind('wood'),undefined);
  assert.equal(standOf('forest',45.9,1100,9e4,.5)[0],'pine');assert.equal(standOf('forest',51.5,60,9e4,.5)[0],'oak');
});
