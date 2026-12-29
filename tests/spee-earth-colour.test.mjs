import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setImmediate as tick} from 'node:timers/promises';
import sharp from 'sharp';
import {Matrix3} from 'three';
import atlas from '../app/game/spee/data/couleurs.json' with {type:'json'};
import relief from '../app/game/spee/data/massifs.json' with {type:'json'};
import {createColourStream,localColour,colourPoint} from '../app/game/spee/earthColour.ts';
import {geoToECEF,localFrame,wrapLongitude} from '../app/game/spee/geo.ts';

const near=(x,y,e=.0000001)=>assert.ok(Math.abs(x-y)<e,x+' ≠ '+y);
const at=key=>relief.files.find(p=>p.id===String(key));

test('Sentinel · échelle, coordonnées des cibles, masques et provenance de chaque fenêtre',async()=>{
  let bytes=0,valid=0,pixels=0,scenes=0;
  assert.equal(atlas.scale,12000);assert.equal(atlas.files.length,74);
  assert.deepEqual(atlas.absent,[]);
  assert.equal(new Set(atlas.files.map(f=>f.file)).size,atlas.files.length);
  assert.deepEqual(atlas.files.flatMap(f=>f.targets).sort(),relief.files.map(f=>f.id).sort());
  assert.match(atlas.credit,/ESA WorldCover project 2021/);
  assert.match(atlas.scenes,/modified Copernicus Sentinel data \(2025\)/);
  assert.match(atlas.license,/by\/4\.0/);
  for(const file of atlas.files){
    const data=await readFile(new URL('../public/game/spee/'+file.file,import.meta.url));
    assert.equal(file.size,data.length);bytes+=data.length;
    assert.equal(createHash('sha256').update(data).digest('hex'),file.sha256);
    const [l,t,r,b]=file.bounds;
    const {info,data:alpha}=await sharp(data).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,r-l);assert.equal(info.height,b-t);
    let count=0;
    for(const v of alpha){
      if(v===255)count++;else if(v!==0)assert.fail('Masque invalide '+v);
    }
    assert.equal(count,file.valid);
    pixels+=alpha.length;valid+=count;
    if(file.observation){
      scenes++;
      assert.match(file.observation.date,/^2025-\d\d-\d\d$/);
      assert.equal(file.observation.id.split('_')[2],file.observation.date.replaceAll('-',''));
      assert.ok(file.observation.href.endsWith('/'+file.observation.id+'/'));
      assert.deepEqual(file.observation.bands,file.targets[0]==='exp-15'?['TCI']:['B04','B03','B02']);
    }
    assert.ok(file.blocks.every(([k])=>atlas.ranges.some(w=>w.name===k&&w.start===0)));
    for(const id of file.targets){
      const p=at(id);
      const region=localColour(p.lat,p.lon);
      assert.ok(region?.file.targets.includes(id),'Couverture '+id);
      const u=colourPoint(region,p.lat,p.lon);
      assert.ok(u.x>0&&u.x<1&&u.y>0&&u.y<1);
      const col=(180+p.lon)*12000-l,row=(90-p.lat)*12000-t;
      near(u.x*info.width,col);near(u.y*info.height,row);
      assert.equal(alpha[Math.floor(row)*info.width+Math.floor(col)],255,'Observation au point '+id);
      near(colourPoint(region,p.lat,p.lon+360).x,u.x);
      const centre=colourPoint(region,90-(t+.5)/12000,(l+.5)/12000-180);
      near(centre.x*info.width,.5);near(centre.y*info.height,.5);
    }
  }
  assert.deepEqual([pixels,valid,scenes,bytes],[68740866,68729475,25,12133318]);
});

function rig(read){
  let time=0;
  const stream=createColourStream(read,()=>time);
  const axes=new Matrix3();
  function frame(p,dt=100,width=3200,behind=false){
    time+=dt;
    stream.update(p.lat,p.lon,width,2048,behind,axes);
  }
  return {...stream,axes,frame};
}
const bitmap=(p,closed)=>({width:p.w,height:p.h,close:()=>closed.push(p.summary.id)});

test('Le préchargement lointain est invisible. Une image reste active au zoom et sa mémoire est rendue au départ',async t=>{
  const closed=[];
  const book=rig(async p=>bitmap(p,closed));
  t.after(book.reset);
  const pin=at(1283416);
  book.prewarm(pin.lat,pin.lon);
  book.frame(pin,10,15000000);
  book.frame(pin,100,15000000);
  await tick();
  assert.ok(book.status().ready);
  book.frame(pin,5,15000000);
  assert.equal(book.status().selected,undefined);assert.equal(book.uniforms.colourCurve.value.w,0);
  assert.ok(book.status().active);
  for(let i=0;i<60;i++)book.frame(pin,16,8000-i*120);
  assert.equal(book.status().reads,1);assert.equal(book.status().selected.scene,'S2B_45RVL_20251117_0_L2A');
  assert.equal(book.uniforms.colourCurve.value.w,1);
  assert.equal(book.uniforms.colourBehind.value,false);
  book.frame(pin,10,400,true);
  assert.equal(book.uniforms.colourBehind.value,true);
  const texture=book.uniforms.colourMap.value;
  let disposed=0;
  texture.addEventListener('dispose',()=>disposed++);
  book.frame({lat:0,lon:0},12001);
  assert.equal(disposed,1);assert.equal(book.status().bytes,0);
  assert.deepEqual(closed,['1283127']);assert.equal(book.uniforms.colourMap.value,null);
});

test('Un chargement retardé ou annulé ne peut remplacer la nouvelle sélection',async t=>{
  const pending=[],closed=[];
  const book=rig((p,signal)=>new Promise(resolve=>pending.push({p,signal,resolve})));
  t.after(book.reset);
  const a=at(1864094),b=at('eiffel');
  for(let i=0;i<40;i++)book.frame(i%2?a:b,16);
  assert.equal(pending.length,0);
  for(const p of [a,b]){book.frame(p);book.frame(p);}
  assert.equal(pending.length,2);
  assert.ok(pending[0].signal.aborted);assert.ok(!pending[1].signal.aborted);
  for(const item of pending.reverse()){
    item.resolve(bitmap(item.p,closed));await tick();book.frame(b);
  }
  assert.equal(book.status().selected.id,'eiffel');
  assert.deepEqual(closed,['1864094']);
  book.reset();assert.deepEqual(closed,['1864094','eiffel']);
  assert.ok(!book.status().active);
});

test('Les coordonnées de texture au sol et en orbite se rejoignent sur les quatre hémisphères',async t=>{
  const book=rig(async p=>bitmap(p,[]));
  t.after(book.reset);
  for(const id of [1283416,'eiffel','exp-16',6630324,5868589,2192136]){
    const p={...at(id),altitude:0};
    book.frame(p);book.frame(p);await tick();book.frame(p);book.frame(p,500);
    const region=localColour(p.lat,p.lon);
    const a=book.uniforms.colourAnchor.value,c=book.uniforms.colourCurve.value;
    const f=book.uniforms.colourFrame.value,context=localFrame(p);
    for(const i of [-1,0,1])for(const j of [-1,1]){
      const other={lat:p.lat+i*.019,lon:wrapLongitude(p.lon+j*.026),altitude:1850};
      const {east:x,north,up}=context.toENU(geoToECEF(other));
      const y=-north;
      const actual=colourPoint(region,other.lat,other.lon);
      const u=a.x+(x*(1-up*c.y)-c.x*x*y)*a.z;
      const v=a.y+(y*(1-up*c.z)+.5*c.x*x*x)*a.w;
      near(u*region.w,actual.x*region.w,.02);near(v*region.h,actual.y*region.h,.02);
      near(.5+(.5+other.lon/360-f.x)*f.z,actual.x);
      near(.5-(.5+other.lat/180-f.y)*f.w,actual.y);
    }
  }
});

test('Une photo indisponible garde le fond sans relancer de requête à chaque image',async t=>{
  const book=rig(async()=>{throw Error('Fichier absent');});
  t.after(book.reset);
  const p=at('eiffel');
  book.frame(p);book.frame(p);await tick();
  for(let i=0;i<200;i++)book.frame(p,16);
  assert.equal(book.status().errors,1);
  assert.equal(book.status().reads,1);
  assert.equal(book.status().active,false);
  book.frame(p,60000);
  assert.equal(book.status().reads,2);
  assert.equal(localColour(0,0),undefined);
  assert.equal(localColour(1,Infinity),undefined);
});
