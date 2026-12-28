import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {growthOf,parcelAt,parcelTint,farmPlants} from '../app/game/spee/farmland.ts';
import {fieldAt,streamedRegions} from '../app/game/spee/streamedRegions.ts';
import {EarthCrops,beds} from '../app/game/spee/EarthCrops.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import data from '../app/game/spee/data/earthCrops.json' with {type:'json'};

// Beauce, open plain: one large outline worked in strips, a vineyard inside it, a hole, and an edge cut by the tile.
const lat=48.3,lon=1.62,ky=1/111320,kx=ky/Math.cos(lat*Math.PI/180),at=(x,z)=>[lon+x*kx,lat+z*ky];
const slanted=(cx,cz,w,h,turn)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,z])=>at(cx+x*Math.cos(turn)-z*Math.sin(turn),cz+x*Math.sin(turn)+z*Math.cos(turn)));
const survey={id:'mvt-crops',name:'OSM · 14/1/1',date:'',bounds:[...at(-900,-900),...at(900,900)],origin:[lon,lat],buildings:[],parks:[],water:[],roads:[],trees:[],lands:[
  {kind:'field',ring:slanted(0,0,700,500,.3),holes:[slanted(-300,0,40,40,0)]},{kind:'vineyard',ring:slanted(200,100,60,40,.6)},
  {kind:'field',ring:[at(850,-900),at(850,-100),at(900,-100),at(900,-900)]}]};
const within=run=>{streamedRegions.set('crops',survey);try{return run();}finally{streamedRegions.delete('crops');}};
const jd=day=>2461041.5+day;

test('fields are found to the exact line of their limits, the vineyard above the plain, nothing in the hole',()=>within(()=>{
  const [x,z]=at(200,100);assert.equal(fieldAt(z,x).area.kind,'vineyard');assert.equal(parcelAt(z,x).crop,'vine');
  const [hx,hz]=at(-300,0);assert.equal(fieldAt(hz,hx),undefined);
  assert.equal(fieldAt(lat,lon).area.kind,'field');assert.equal(parcelAt(lat+1,lon),undefined);
}));

test('a plain is worked in strips along its longest side; a parcel is the same whenever it is read',()=>within(()=>{
  const parcels=new Map();
  for(let x=-600;x<=600;x+=30)for(let z=-400;z<=400;z+=30){const [o,a]=at(x*.955-z*.296,x*.296+z*.955),p=parcelAt(a,o);if(p&&p.crop!=='vine'){parcels.set(p.key,p);assert.equal(parcelAt(a,o),p);}}
  assert.ok(parcels.size>=12&&parcels.size<=40,String(parcels.size));
  for(const p of parcels.values())assert.ok(Math.abs(p.turn-.3)<.03,'rows follow the long side');
  assert.ok(new Set([...parcels.values()].map(p=>p.crop)).size>=3);
  // The straight cut at the edge of a tile is not a side of the parcel.
  const [ex,ez]=at(875,-500);assert.ok(Math.abs(parcelAt(ez,ex).turn-Math.PI/2)<.03);
}));

test('the year goes round in the fields: green in spring, ripe in summer, bare in autumn, and turned round in the south',()=>{
  const wheat={key:'w',crop:'wheat',turn:0,origin:[0,0],petal:0,age:.5,...data.north.wheat};
  const spring=growthOf(wheat,48,jd(110)),summer=growthOf(wheat,48,jd(195)),autumn=growthOf(wheat,48,jd(270));
  assert.ok(spring.tall>.3&&spring.tall<.7&&summer.tall>.9&&autumn.tall===0);
  const red=c=>c>>16,green=c=>(c>>8)&255;assert.ok(green(spring.tint)>red(spring.tint)&&red(summer.tint)>green(summer.tint));
  assert.ok(Math.abs(growthOf(wheat,-33,jd(195-182.6)).tall-summer.tall)<.05);
  for(const table of [data.north,data.always])for(const [name,plan] of Object.entries(table)){
    for(let i=1;i<plan.days.length;i++)assert.ok(plan.days[i][0]>plan.days[i-1][0],name+' in order');
    const p={...wheat,...plan},first=growthOf(p,48,jd(.01-.0)),last=growthOf(p,48,jd(365.2));
    if(plan.days.at(-1)[0]>200)assert.ok(Math.abs(first.tall-last.tall)<.06,name+' has no jump at new year');
  }
});

test('under the plants the earth shows, from afar the crop does',()=>within(()=>{
  const p={...parcelAt(lat,lon),...data.north.maize,crop:'maize',age:.5};
  farmPlants(true);const close=parcelTint(p,48,1),far=parcelTint(p,48,32);farmPlants(false);
  assert.equal(parcelTint(p,48,1),far,'without plants around the eye the ground carries the colour');assert.equal(typeof close,'number');
}));

test('rows stay inside their parcel, along it, once each, and none are drawn far off or in low quality',()=>within(()=>{
  const crops=new EarthCrops(),chart=tangent(lat+100*ky,lon+200*kx);
  crops.update(chart,0,0,0,0,jd(170),false,true,null);assert.equal(crops.root.visible,false);
  crops.reach=60;
  for(let i=0;i<60;i++)crops.update(chart,0,0,0,i,jd(170),false,true,null);
  assert.equal(crops.stats.waiting,0);
  const found=[],m=new T.Matrix4(),p=new T.Vector3(),dir=new T.Vector3();
  for(const mesh of crops.root.children)for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);dir.setFromMatrixColumn(m,0);
    const o=chart.foot(p.x,p.z),q=parcelAt(o.lat,o.lon);assert.ok(q);
    assert.ok(Math.abs(Math.abs(dir.x*Math.cos(q.turn)-dir.z*Math.sin(q.turn))-1)<.01,'along its parcel');
    if(q.crop==='vine')found.push(p.x.toFixed(1)+':'+p.z.toFixed(1));}
  assert.equal(new Set(found).size,found.length);
  const share=found.length*beds.vine[0]*beds.vine[1]/(120*80);assert.ok(share>.85&&share<1.1,'the vineyard is planted whole: '+share);
  crops.update(chart,0,0,200,0,jd(170),false,false,null);assert.equal(crops.root.visible,false);
  crops.dispose();
}));
