import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {skylinePlan,skylineWindow,limits,maximumLots,distantLots,residentStride} from '../app/game/spee/skyline.ts';
import {SkylineView,StreetCoverage} from '../app/game/spee/SkylineView.ts';
import {paving} from '../app/game/spee/earthPaving.ts';
import {WGS84} from '../app/game/spee/geo.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import grid from '../app/game/spee/data/fabric.json' with {type:'json'};

const f={lat:48.86,lon:2.35,agl:540,thermal:false,speed:0};
const density={sample:()=>({fraction:38,height:15,span:1,metres:87}),height:()=>14};
function sample(band,source=density){
  const lots=[];
  const job=distantLots(band,p=>lots.push(p),source);
  while(!job.next().done)assert.ok(lots.length<=maximumLots(band));
  return lots;
}

test('Plan de l’horizon · 3 372 fenêtres à pleine vitesse, bornées et sans doublons, même sur la coupure de date',()=>{
  let checked=0;
  for(let lat=-56;lat<=84;lat+=.5)for(const lon of [-180,-179.999,178.221,11]){
    for(const mode of ['eco','auto','high']){
      const b=skylinePlan({lat,lon},mode,3600);
      assert.ok(b.length>0&&b.length<=limits[mode].tiles);
      assert.equal(new Set(b.map(v=>v.id)).size,b.length);
      assert.ok(b.reduce((s,t)=>s+maximumLots(t),0)<=limits[mode].count);
      assert.ok(b.every(a=>a.y>=0&&a.y+a.ny<=grid.height&&a.x>=0&&a.x+a.nx<=grid.width));
      checked++;
    }
  }
  assert.equal(checked,3372);
  const a=skylineWindow({lat:82,lon:180},13000),b=skylineWindow({lat:82,lon:-180},13000);
  assert.deepEqual(a.map(s=>s.id).sort(),b.map(s=>s.id).sort());
  assert.ok(a.some(s=>s.lon>179)&&a.some(s=>s.lon<-179));
  assert.deepEqual(skylineWindow({lat:90,lon:-40},8000),[]);
  assert.deepEqual(skylineWindow(f,1e9),[]);
  assert.equal(residentStride(2,4999,1),2);
  assert.equal(residentStride(4,9950,2),4);
  assert.equal(residentStride(1,5800,2),1);
});

test('Les dimensions sont en mètres ellipsoïdaux et le dessin fixe respecte l’altitude, le vide et les terres négatives',()=>{
  const b={...skylineWindow(f,1000)[0],nx:4,ny:4,stride:1};
  const u=b.lat*Math.PI/180,r=1-WGS84.e2*Math.sin(u)**2;
  assert.ok(Math.abs(b.across-Math.PI/180*grid.step*WGS84.a*Math.cos(u)/Math.sqrt(r))<1e-8);
  assert.ok(Math.abs(b.down-Math.PI/180*grid.step*WGS84.a*(1-WGS84.e2)/(r**1.5))<1e-8);
  const lots=sample(b);
  assert.deepEqual(lots,sample(b));
  assert.equal(lots.length,32);
  assert.ok(lots.every(p=>p.width<=b.across&&p.depth<=b.down&&p.height>=1&&p.base===14));
  assert.equal(sample(b,{...density,height:()=>undefined}).length,0);
  assert.equal(sample(b,{...density,sample:()=>undefined}).length,0);
  assert.ok(sample(b,{...density,height:()=>-25}).every(p=>p.base===-25));
  const highest=sample({...b,stride:4},{...density,sample:()=>({height:107,fraction:10,span:1,metres:87})});
  assert.equal(highest.length,1);assert.equal(highest[0].height,107);
  assert.equal(paving(f.lat,f.lon,'built'),1);
  assert.equal(paving(f.lat,f.lon,'park'),0);
});

test('Les cellules détaillées masquent les volumes lointains y compris dans le dos du pilote',()=>{
  const mask=new StreetCoverage(),pixels=mask.texture.image.data;
  const local=new T.Matrix4().makeTranslation(-320,70,480);
  mask.begin();
  mask.mark(new T.Box3(new T.Vector3(-40,-20,-40),new T.Vector3(40,150,40)),local);
  assert.equal(pixels[(128+12)*256+128-8],255);
  assert.equal(pixels[(128-12)*256+128+8],0);
  assert.equal(pixels.filter(q=>q).length,16);
  mask.begin();assert.ok(pixels.every(q=>q===0));
  mask.mark(new T.Box3(new T.Vector3(8000,-1,8800),new T.Vector3(8080,40,8900)),local);
  assert.ok(pixels.every(q=>q===0));
  mask.dispose();
});

function fill(view,p,tier){
  for(let i=0;i<1300;i++){
    view.update(p,tier,.46);
    assert.ok(view.stats.instances<=limits[tier].count);
    assert.ok(view.stats.steps<=limits[tier].steps);
    if(view.stats.queued===0)return;
  }
  assert.fail('Budget de silhouettes instable '+JSON.stringify(view.stats));
}

test('Quartiers très denses · pas d’éviction en boucle, même en changeant les réglages à 500 m/s',t=>{
  const view=new SkylineView(density);t.after(()=>view.dispose());
  for(const [mode,offset] of [['eco',0],['auto',0],['high',0],['auto',.0001],['eco',.006],['eco',.02]]){
    const p={...f,speed:500,lat:f.lat+offset};
    fill(view,p,mode);
    const s=view.stats;
    assert.equal(s.tiles,s.resident);
    assert.ok(s.bytes<=5*1024**2);
    const before=[s.built,s.evicted,s.instances];
    for(let i=0;i<64;i++){
      view.update({...p,heading:Math.PI*i/32},mode,.16);
      assert.equal(s.steps,0);
    }
    assert.deepEqual([s.built,s.evicted,s.instances],before);
  }
  const first=view.root.children[0];
  const anchor=tangent(f.lat+.02,f.lon);
  const position=first.geometry.getAttribute('originAngle');
  const centre=new T.Vector3().fromBufferAttribute(position,0).applyMatrix4(first.matrix);
  const point=anchor.foot(centre.x,centre.z);
  assert.ok(Math.abs(point.lat-f.lat)<.28&&Math.abs(point.lon-f.lon)<.3);
  assert.ok(centre.y>point.y&&centre.y-point.y<=14.1);
  view.update({...f,agl:54000},'high',0);
  assert.equal(view.stats.instances+view.stats.bytes+view.stats.tiles+view.root.children.length,0);
});

test('Les quarts de tour modifient seulement les émissions visibles. Le test d’occlusion peut les suspendre.',t=>{
  const visibility=new Visibility(),camera=new T.PerspectiveCamera(54,1.33,.2,90000);
  const view=new SkylineView(density);
  t.after(()=>{visibility.dispose();view.dispose();});
  fill(view,f,'eco');
  camera.position.set(0,540,0);
  const codes=[];
  for(const sign of [-1,1]){
    camera.lookAt(0,0,sign*5000);visibility.begin(camera);
    view.update(f,'eco',.7,visibility);
    assert.ok(view.stats.drawn>0&&view.stats.drawn<view.stats.tiles);
    assert.equal(view.stats.steps,0);
    codes.push(view.root.children.filter(o=>o.visible).map(c=>c.name).sort());
  }
  assert.notDeepEqual(...codes);
  visibility.begin(camera,{visible:()=>false});
  view.update(f,'eco',-.35,visibility);
  assert.equal(view.stats.visible+view.stats.drawn,0);
  assert.ok(view.stats.instances>0);
  assert.ok(visibility.stats.staged<=2);
});
