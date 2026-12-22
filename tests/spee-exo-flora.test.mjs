import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export * from './exoFlora';export {ExoGrass} from './ExoGrass';export {ExoGround,localChart} from './ExoGround';
  export {makeTerrain,travel} from './exoTerrain';export {starSystem} from './starCatalog';
  export {default as sky} from './data/exoSky.json';
  export {PerspectiveCamera,Vector3,Matrix4,InstancedMesh} from 'three';`},
  bundle:true,format:'esm',platform:'node',write:false});
const api=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {ExoGrass,ExoGround,localChart,makeTerrain,travel,starSystem,sky,PerspectiveCamera,Vector3,Matrix4}=api;
const body=starSystem('sys-c0de2a7b104f').bodies.find(b=>b.kind==='planet'),from={lat:12,lon:-50};
// The relief has cliffs: grass is measured on a level meadow near the same place.
const meadow=makeTerrain(body),site=Array.from({length:400},(_,i)=>travel(from,i*2.4,i*9,meadow.radius)).find(p=>[0,1,2,3,4,5].every(k=>[4,16,28].every(d=>Math.abs(meadow.sample(travel(p,k,d,meadow.radius))-meadow.sample(p))<d*.3)));

test('chaque forme de plante est finie, bornée et éclairée par des normales unitaires',()=>{
  for(const name of ['crownGeometry','frondGeometry','boulderGeometry','trunkGeometry','columnGeometry','capGeometry']){
    const g=api[name](),p=g.getAttribute('position'),n=g.getAttribute('normal');
    assert.equal(g.getAttribute('shade').count,p.count,name);
    for(let i=0;i<p.count;i++){
      const v=new Vector3().fromBufferAttribute(p,i),m=new Vector3().fromBufferAttribute(n,i).length();
      assert.ok(v.length()<3.2,name+' '+v.length());assert.ok(Math.abs(m-1)<.02,name+' normale '+m);
    }
  }
});

function lawn(at,terrain,previous,options={}){
  const ground=previous?.ground??new ExoGround(null),grass=previous?.grass??new ExoGrass(ground.flora),chart=localChart(at,terrain);
  const camera=new PerspectiveCamera(63,16/9,.08,48000);camera.position.copy(chart.position(at)).add(new Vector3(0,2,0));
  camera.lookAt(camera.position.clone().add(new Vector3(0,-.1,-1)));camera.updateMatrixWorld();
  grass.update({chart,at,biome:'jungle',bloom:0xffffff,camera,feet:chart.position(at),reach:34,height:0,clearings:[],...options});
  const world=[];
  for(const mesh of grass.root.children)for(let i=0;i<mesh.count;i++){
    const p=new Vector3().setFromMatrixPosition(mesh.getMatrixAt(i,new Matrix4())??mesh.matrix);
    if(!p.length()){const m=new Matrix4();mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);}
    const {east,up,north}=chart.axes,c=chart.centre;
    world.push([c.x+east.x*p.x+up.x*p.y-north.x*p.z,c.y+east.y*p.x+up.y*p.y-north.y*p.z,c.z+east.z*p.x+up.z*p.y-north.z*p.z].map(v=>v.toFixed(2)).join());
  }
  return {ground,grass,world};
}

test('l’herbe reste plantée dans le monde quand le repère se déplace',()=>{
  const terrain=makeTerrain(body),a=lawn(site,terrain),b=lawn(travel(site,0,6,terrain.radius),terrain,a);
  assert.ok(a.world.length>60,'touffes '+a.world.length);
  const next=new Set(b.world),shared=a.world.filter(k=>next.has(k)).length;
  assert.ok(shared>a.world.length*.6,`${shared} touffes communes sur ${a.world.length}`);
});

test('ni herbe en économie, ni en altitude, ni sur un site de ruines, ni dans un forage',()=>{
  const terrain=makeTerrain(body);
  const hidden=lawn(site,terrain,undefined,{reach:0});assert.equal(hidden.grass.root.visible,false);
  assert.equal(lawn(site,terrain,undefined,{height:90}).grass.root.visible,false);
  const open=lawn(site,terrain).world.length,cleared=lawn(site,terrain,undefined,{clearings:[site]}).world.length;
  assert.ok(cleared<open);
  const f=starSystem('sys-c0de2a7b104f').id,dug=makeTerrain(body,[{...travel(site,0,8,terrain.radius),system:f,body:body.id,depth:3}],f);
  assert.ok(lawn(site,dug).world.length<open);
});

test('chaque biome a une hauteur d’herbe et une part de couvert',()=>{
  assert.deepEqual(Object.keys(sky.grass).sort(),Object.keys(sky.turf).sort());
  assert.equal(sky.quality.eco.grass,0);
});
