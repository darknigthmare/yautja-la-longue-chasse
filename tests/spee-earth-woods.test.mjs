/** Trees and grass of the Earth: true sizes, falling cost with distance, and no tree where none may stand. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from 'three';
registerHooks({resolve:(specifier,context,next)=>/^\.\.?\//.test(specifier)&&!/\.\w+$/.test(specifier)?next(specifier+'.ts',context):next(specifier,context)});
const {treeGeometry,treeKinds}=await import('../app/game/spee/treeShapes.ts');
const {EarthWoods,standOf,woods}=await import('../app/game/spee/EarthWoods.ts');
const {EarthGrass}=await import('../app/game/spee/EarthGrass.ts');
const {Spray}=await import('../app/game/spee/Spray.ts');
const {tangent}=await import('../app/game/spee/planetGrid.ts');

const trees=root=>root.children.reduce((n,m)=>n+m.count,0);
function settle(view,chart,ship=null){for(let i=0;i<200;i++)view.update(chart,0,0,1.8,i/60,1/60,false,ship);}

test('each tree keeps its height at every level of detail and costs less far away',()=>{
  const tall={oak:[8,12],pine:[12,18],jungle:[19,30],acacia:[4.5,8.5],palm:[6,11]};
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
