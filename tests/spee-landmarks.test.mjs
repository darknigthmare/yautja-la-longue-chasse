import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
  export * from './exoLandmarks';export {landmarkBody} from './ExoLandmarkView';export {makeTerrain,travel,rangeTo} from './exoTerrain';
  export {starSystem,STAR_SYSTEMS} from './starCatalog';export {exoHuntBody} from './exoBestiary';
  export {newTitanRegister,titansNear} from './exoTitanRules';export {ruinsNear} from './exoRuins';export {identityOf} from './exoIdentity';`,resolveDir:new URL('../app/game/spee/',import.meta.url).pathname,loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node'});
const {landmarkTuning:data,landmarksNear,holdLandmarks,landmarkUnder,landmarkBody,feet,makeTerrain,travel,rangeTo,STAR_SYSTEMS,starSystem,exoHuntBody,titansNear,newTitanRegister,ruinsNear,identityOf}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const worlds=new Map();
for(const {id} of STAR_SYSTEMS)for(const {id:n} of starSystem(id).bodies){const w={system:id,body:n},b=exoHuntBody(w);if(b&&!worlds.has(b.biome))worlds.set(b.biome,{w,b});}

test('chaque monde dresse les repères de sa signature, à distance des ruines et de la ronde des colosses',()=>{
  assert.equal(worlds.size,8);
  for(const [biome,{w,b}] of worlds){
    const t=makeTerrain(b),all=landmarksNear(w,{lat:14,lon:40},3200,t),kinds=new Set(all.map(n=>n.site.kind));
    assert.ok(all.length>8&&all.length<220,biome+' '+all.length);assert.ok(kinds.size>=2,biome);
    for(const {site} of all.slice(0,14)){
      const wide=data.kinds[site.kind].wide*site.size;
      assert.ok(site.kind in identityOf(b).landmarks);assert.equal(ruinsNear(w,site,wide,t).length,0);
      assert.ok(titansNear(newTitanRegister(),w,site,200,t,0).every(n=>n.distance>=n.site.roam+wide));
    }
    assert.deepEqual(landmarksNear(w,{lat:14.01,lon:40},300,t).map(n=>n.site.id).sort(),
      landmarksNear(w,{lat:14.01,lon:40},300).map(n=>n.site.id).sort());
  }
});

test('un pied de pierre arrête la marche, le dessous d’une arche reste ouvert, la navette ne s’y pose pas',()=>{
  const {w,b}=worlds.get('desert'),r=b.radius,{site}=landmarksNear(w,{lat:14,lon:40},6000).find(n=>n.site.kind==='arche'&&n.site.form<2);
  const at=(x,z)=>travel(site,site.heading+Math.atan2(x,-z),Math.hypot(x,z)*site.size,r),cross=x=>{
    let e={...at(x,-3)};const end=at(x,3);
    for(let i=0;i<4000&&rangeTo(e,end,r).distance>.3;i++){const before={...e};Object.assign(e,travel(e,rangeTo(e,end,r).bearing,.09,r));holdLandmarks(w,e,before);
      for(const [u,v,m] of feet(site.kind,site.form))assert.ok(rangeTo(e,at(u,v),r).distance>=m*site.size+data.bodyM-.02);}
    return rangeTo(e,end,r).distance;
  };
  assert.ok(cross(.05)<.3,'passage sous la voûte');
  assert.ok(cross(feet(site.kind,site.form)[0][0])>1,'pied traversé');
  assert.ok(landmarkUnder(w,site));assert.ok(!landmarkUnder(w,travel(site,1,data.kinds.arche.wide*site.size+60,r))||landmarksNear(w,site,300).length>1);
});

test('chaque repère se sculpte en trois finesses, sans valeur cassée, et reste sur ses pieds',()=>{
  for(const kind of Object.keys(data.kinds)){
    const look=data.biomes.jungle,counts=[1,.42,.16].map(detail=>{
      const g=landmarkBody(kind,1,look,detail),p=g.getAttribute('position');g.computeBoundingBox();
      assert.ok([...p.array].every(Number.isFinite),kind);assert.ok(g.boundingBox.max.y>1.5&&g.boundingBox.min.y<.05,kind);
      const wide=Math.max(g.boundingBox.max.x,-g.boundingBox.min.x);assert.ok(wide<4,kind+' '+wide);
      const n=g.index.count/3;g.dispose();return n;});
    assert.ok(counts[0]>counts[1]&&counts[1]>counts[2]&&counts[0]<24000,kind+' '+counts);
  }
});
