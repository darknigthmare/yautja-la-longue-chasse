import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tuftGeometry,Tread,grassSeason} from '../app/game/spee/earthTufts.ts';
import {EarthGrass} from '../app/game/spee/EarthGrass.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';

test('Prairie · les trois niveaux gardent les mêmes pieds, brins, orientations et rangs',()=>{
  let original;
  for(const [lod,count] of [768,256,64].entries()){
    const g=tuftGeometry(lod);
    const {position:p,shape:s,detail:d}=g.attributes;
    assert.equal(p.count,s.count);
    assert.equal(p.count,d.count);
    assert.ok(g.index.count%3===0);
    for(const n of g.index.array)assert.ok(n<p.count);
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    const roots=[];
    for(let i=0;i<p.count;i++){
      assert.ok(p.getX(i)>=0&&p.getX(i)<1&&p.getY(i)>=0&&p.getY(i)<1);
      if(!s.getY(i)&&s.getX(i)===-1&&!d.getX(i))roots.push([p.getX(i),p.getY(i),p.getZ(i),s.getZ(i),s.getW(i)]);
    }
    assert.equal(roots.length,count);
    assert.equal(new Set(roots.map(r=>r[2])).size,count);
    assert.deepEqual(roots,original?original.slice(0,count):roots);
    original??=roots;
    if(!lod)for(const kind of [1,2,3,4,5])assert.ok(d.array.some((v,i)=>i%3===0&&v===kind));
    assert.ok(g.index.count/3<=[4400,768,64][lod]);
    g.dispose();
  }
});

test('Prairie · la saison s’inverse au sud, le couvert équatorial reste stable',()=>{
  const jan=2451545,jul=jan+182.625;
  assert.ok(grassSeason(-59,jan).growth>grassSeason(-59,jul).growth);
  assert.ok(grassSeason(59,jan).faded>grassSeason(59,jul).faded);
  assert.ok(grassSeason(59,jan).blossom<grassSeason(59,jul).blossom);
  assert.deepEqual(grassSeason(0,jan),grassSeason(0,jul));
});

test('Prairie · pas gauche et droit, reprise au bout de 3,2 s et aucun sillage après une téléportation',()=>{
  const t=new Tread();
  const live=()=>t.marks.filter(p=>p.w>0);
  t.step(0,0,0,true);t.step(.25,0,.1,true);
  assert.deepEqual(live(),[]);
  t.step(1.5,0,.3,true);
  const a=live();
  assert.equal(a.length,2);
  assert.ok(a[0].z*a[1].z<0);
  assert.ok(Math.abs(a[1].x-a[0].x-.66)<1e-5);
  t.step(1.5,0,1.9,true);
  assert.ok(Math.abs(a[0].w-.5)<1e-5);
  t.step(1.5,0,3.55,true);
  assert.deepEqual(live(),[]);
  t.step(3.2,0,4,true);t.step(14,0,4.2,true);
  assert.deepEqual(live(),[]);
  t.step(16,0,5,true);t.step(16,0,6,false);
  assert.deepEqual(live(),[]);
});

test('Prairie · préparation bornée, demi-tour sans relecture et déplacement sans recréer les cellules communes',()=>{
  const g=new EarthGrass(),base=tangent(48,66);
  const chart={...base,project(x,z){reads++;return base.project(x,z);}};
  let reads=0,now=0;
  const cam=new T.PerspectiveCamera(65,1.78,.05,110);
  cam.position.set(0,base.project(0,0).y+1.85,0);cam.updateMatrixWorld(true);
  g.reach=44;
  const step=(x=0,thermal=false,agl=1.85)=>g.update(chart,x,0,agl,now+=.016,thermal,true,cam);
  step(0,false,65);
  assert.equal(g.root.visible,false);
  assert.ok(g.stats.waiting>1000);
  assert.ok(g.stats.prepared>=16&&g.stats.prepared<=112);
  for(let i=0;i<180&&g.stats.waiting;i++)step();
  assert.equal(g.stats.waiting,0);
  const {drawn,triangles,cached}=g.stats,old=reads;
  assert.ok(drawn>40&&drawn<cached*.8&&cached<=1300);
  assert.ok(triangles>4000&&triangles<205000,String(triangles));
  const known=g.patches[0];
  cam.rotation.y=Math.PI;cam.updateMatrixWorld(true);
  step();
  assert.equal(reads,old);
  assert.ok(g.stats.drawn>40);
  step(0,true);
  assert.equal(g.root.visible,false);
  step(2.6);
  assert.ok(g.patches.includes(known));
  assert.ok(reads-old<120);
  g.uproot();
  step();
  assert.ok(g.stats.prepared>0);
  assert.ok(!g.patches.includes(known));
  g.dispose();
});
