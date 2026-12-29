/** Trees and grass of the Earth: true sizes, falling cost with distance, and no tree where none may stand. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from 'three';
registerHooks({resolve:(specifier,context,next)=>/^\.\.?\//.test(specifier)&&!/\.\w+$/.test(specifier)?next(specifier+'.ts',context):next(specifier,context)});
const {treeGeometry,treeKinds}=await import('../app/game/spee/treeShapes.ts');
const {EarthWoods,woods,treeBounds}=await import('../app/game/spee/EarthWoods.ts');
const {cellOf,standOf,treesIn,trunkAt,trunks,cleared}=await import('../app/game/spee/earthForest.ts');
const {advanceGeo,inverseGeo}=await import('../app/game/spee/planetGeodesy.ts');
const {EarthGrass}=await import('../app/game/spee/EarthGrass.ts');
const {flightAction,isPlanetFlight,newFlight,stepFlight}=await import('../app/game/spee/planetFlight.ts');
const {START_JD}=await import('../app/game/spee/physics.ts');
const {Spray}=await import('../app/game/spee/Spray.ts');
const {tangent}=await import('../app/game/spee/planetGrid.ts');

const trees=root=>root.children.reduce((n,m)=>n+m.count,0);
function settle(view,chart,ship=null){for(let i=0;i<200;i++)view.update(chart,0,0,1.8,i/60,1/60,false,ship);}

test('each tree keeps its height at every level of detail and costs less far away',()=>{
  const tall={oak:[8,12],pine:[12,18],jungle:[19,30],acacia:[4.5,8.5],palm:[6,11],eucalypt:[16,21],birch:[11,15],mangrove:[5,9],
    baobab:[11,17],saguaro:[7,11],redwood:[44,61],cypress:[11,18]};
  for(const kind of treeKinds){
    const cost=[0,1,2].map(level=>{
      const g=treeGeometry(kind,1,level);g.computeBoundingBox();
      assert.ok(g.getAttribute('position').array.every(Number.isFinite));
      const {max}=g.boundingBox;assert.ok(max.y>tall[kind][0]&&max.y<tall[kind][1],kind+' '+max.y);
      return g.index.count/3;
    });
    assert.ok(cost[0]>cost[1]&&cost[1]>cost[2]*2,kind+' '+cost);assert.ok(cost[0]<14000&&cost[2]<520,kind+' '+cost);
    assert.deepEqual(treeGeometry(kind,1,1).getAttribute('position').array,treeGeometry(kind,1,1).getAttribute('position').array);
  }
});
test('the land decides the tree',()=>{
  assert.equal(standOf('forest',-6,80,5000,.6)[0],'jungle');assert.equal(standOf('forest',56,150,5000,.6)[0],'pine');
  assert.equal(standOf('forest',36,250,5000,.6)[0],'oak');assert.equal(standOf('grass',-2,1500,5000,.7)[0],'acacia');
  assert.equal(standOf('ice',-70,100,5000,.9),null);assert.equal(standOf('ocean',0,0,-20,.9),null);assert.equal(standOf('desert',24,1200,9e4,.9),null);
});
test('a forest stands in the same place twice, never in the sea, and the light setting is cheaper',()=>{
  const chart=tangent(36,-84),one=new EarthWoods(),two=new EarthWoods();one.reach=two.reach=woods.auto;settle(one,chart);settle(two,chart);
  assert.ok(trees(one.root)>300,'trees '+trees(one.root));assert.equal(trees(one.root),trees(two.root));
  assert.deepEqual(one.root.children[0].instanceMatrix.array.slice(0,160),two.root.children[0].instanceMatrix.array.slice(0,160));
  const light=new EarthWoods();light.reach=woods.eco;settle(light,chart);assert.ok(trees(light.root)<trees(one.root)/3);
  assert.ok(!light.root.children.some(m=>m.name.endsWith('0')));
  const sea=new EarthWoods();sea.reach=woods.auto;settle(sea,tangent(27,-86));assert.equal(trees(sea.root),0);
  one.uproot();one.update(chart,0,0,1.8,4,1/60,false,null);assert.equal(trees(one.root),trees(two.root),'the wood stays drawn while it is set again');
  for(const v of [one,two,light,sea])v.dispose();
});
test('the same trees stand on the globe wherever the hunter comes from',()=>{
  const spots=(lat,lon,east,south)=>{
    const chart=tangent(lat,lon),w=new EarthWoods(),list=[];w.reach=woods.eco;for(let i=0;i<200;i++)w.update(chart,east,south,1.8,i/60,1/60,false,null);
    for(const m of w.root.children)for(let k=0;k<m.count;k++)list.push(new T.Vector3().fromArray(m.instanceMatrix.array,k*16+12).applyMatrix4(chart.matrix));
    w.dispose();return list;
  };
  const here=spots(36,-84,0,0),away=advanceGeo({lat:36,lon:-84},Math.PI/2,900),there=spots(away.lat,away.lon,-900,0);
  assert.ok(here.length>60);
  const met=here.filter(p=>there.some(q=>q.distanceTo(p)<.3)).length;assert.ok(met>here.length*.9,met+' of '+here.length);
});
test('a trunk is felt where it stands, not under the ship nor where the player built',()=>{
  const c=cellOf(36,-84);let trees=[];for(let i=0;i<9&&!trees.length;i++)trees=treesIn(c.row,c.col+i);
  const tree=trees[0],beside=m=>advanceGeo(tree,1,m),keep=trunks[tree.kind]*tree.size+.34;
  assert.equal(trunkAt(beside(keep*.8),null,[]).tree.twist,tree.twist);assert.equal(trunkAt(beside(keep*1.05),null,[]),null);
  assert.equal(trunkAt(beside(keep*.8),beside(9),[]),null);assert.equal(trunkAt(beside(keep*.8),null,[{...beside(8),base:{}}]),null);
  assert.ok(!cleared(tree,[{...beside(8)}]));assert.ok(inverseGeo(tree,beside(3)).metres>2.9);
  // Both sides of the meridian where longitudes turn over.
  assert.equal(cellOf(40,180).col,0);assert.ok(cellOf(40,179.99999).col===cellOf(40,0).across-1);
});
test('grass covers the prairie, not the sea nor the desert, and rests when light or thermal',()=>{
  const count=(lat,lon,reach=30,thermal=false)=>{const g=new EarthGrass();g.reach=reach;g.update(tangent(lat,lon),0,0,1.8,0,thermal,true);const n=g.root.visible?trees(g.root):0;g.dispose();return n;};
  assert.ok(count(48,66)>300);assert.equal(count(27,-86),0);assert.equal(count(24.3,9.5),0);assert.equal(count(48,66,0),0);assert.equal(count(48,66,30,true),0);
});
test('spray: a hull too high moves nothing, a low one does, and it settles',()=>{
  const s=new Spray(400),tint=new T.Color(1,1,1),key=new T.DirectionalLight(),tick=dt=>s.step(dt,720,new T.Color(1,1,1),1,key);
  tick(.02);s.wash(0,0,0,30,22,true,tint,.02);tick(.02);assert.equal(s.root.visible,false);
  s.wash(0,0,0,4,22,true,tint,.05);tick(.02);assert.equal(s.root.visible,true);
  for(let i=0;i<60;i++)tick(.1);assert.equal(s.root.visible,false);s.dispose();
});
test('a walk through the forest goes round every trunk and comes back to the ship alone',()=>{
  const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false},s=newFlight({lat:36,lon:-84},START_JD);
  flightAction(s,'interact');for(let i=0;i<2400&&!s.onFoot;i++)stepFlight(s,idle,1/60);
  assert.ok(s.onFoot);const from={lat:s.lat,lon:s.lon};let aside=0,near=Infinity;
  for(let i=0;i<2400;i++){
    const course=s.course;stepFlight(s,{...idle,forward:1,sprint:true},1/60);if(s.obstacle)break;
    assert.equal(trunkAt(s,s.ship,[],.3),null);const t=trunkAt(s,s.ship,[],.36);if(t){aside++;near=Math.min(near,inverseGeo(t.tree,s).metres);}
    assert.ok(Math.abs(Math.sin(s.course-course))<.01);
  }
  const gone=inverseGeo(from,s).metres;assert.ok(gone>200,'went '+gone+' '+s.obstacle);assert.ok(aside>0,'no trunk met');
  assert.ok(isPlanetFlight(s));
  flightAction(s,'guide');for(let i=0;i<60*90&&s.auto;i++)stepFlight(s,idle,1/60);
  assert.ok(inverseGeo(s,s.ship).metres<11.5,'still '+inverseGeo(s,s.ship).metres+' m from the ship');
});

test('Écorégions · chaque silhouette reste dans son enveloppe de visibilité, même à la cime et au bout des branches',()=>{
  const q=new T.Sphere(),v=new T.Vector3();
  assert.equal(treeKinds.length,12);
  for(const [kind,name] of treeKinds.entries())for(const seed of [1,2])for(const lod of [0,1,2]){
    const g=treeGeometry(name,seed,lod);
    const p=g.attributes.position;
    for(const [twist,size] of [[0,.26],[1,1.15]]){
      treeBounds({kind,twist,size},q);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).multiplyScalar(size);
        v.y*=.92+.16*twist;
        assert.ok(v.distanceTo(q.center)+.17*size<=q.radius,name+' · '+seed+' · '+lod);
      }
    }
    g.dispose();
  }
});

test('Écorégions · les bois sauvages du globe répondent au milieu et à la rive',()=>{
  function inventory(lat,lon){
    const c=cellOf(lat,lon),k=new Map();
    for(let d=-3;d<=3;d++)for(let i=-3;i<=3;i++){
      const row=cellOf(lat,lon,c.row+d);
      for(const tree of treesIn(row.row,row.col+i)){
        k.set(tree.kind,(k.get(tree.kind)??0)+1);
        assert.ok(trunks[tree.kind]>0);
      }
    }
    return k;
  }
  for(const [lat,lon,kind] of [[-16.52,126.28,'eucalypt'],[-20.25,44.4,'baobab'],[25.52,-80.84,'cypress'],
    [22.04,89.38,'mangrove'],[32.24,-111.15,'saguaro'],[41.371,-124.012,'redwood'],[-19.42,22.64,'acacia']]){
    const k=inventory(lat,lon);
    assert.ok(k.get(kind)>2,JSON.stringify([lat,lon,kind,...k]));
    if(kind==='acacia'||kind==='eucalypt'||kind==='mangrove')assert.ok(!k.has('oak')&&!k.has('pine'));
  }
  assert.equal(inventory(0,0).size,0);
});
