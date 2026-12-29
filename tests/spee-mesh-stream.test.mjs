import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  export {MeshStream} from './meshStream';
  export {screened} from './reserveSight';
  export {ARENA,countryOf,RESERVE_ID} from './exoReserve';
  export {starSystem} from './starCatalog';
  export {makeTerrain} from './exoTerrain';
  export {ReserveView} from './ExoReserveView';
  export {Visibility} from './Visibility';
  export {Box3,Vector3,PerspectiveCamera,Matrix4} from 'three';
`},write:false,bundle:true,platform:'node',format:'esm'});
const api=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {MeshStream,screened,ARENA,countryOf,RESERVE_ID,starSystem,makeTerrain,ReserveView,Visibility,Box3,Vector3,PerspectiveCamera,Matrix4}=api;

function channel(){
  const sent=[],built=[],workers=[];
  const stream=new MeshStream(()=>{
    const w={postMessage(q){sent.push(q.draft)},terminate(){this.closed=true}};
    workers.push(w);return w;
  });
  const ask=(id,rank)=>stream.request(id,id,.42,rank,mesh=>{built.push(id);mesh.dispose()});
  const reply=(worker=workers.at(-1),data={attributes:[],index:new Uint16Array(6)})=>worker.onmessage({data});
  return {stream,ask,reply,workers,sent,built};
}

test('Préparation autour du joueur, priorité à la caméra, trois réponses avant la prochaine image',()=>{
  const {stream:s,ask,reply,workers,sent,built}=channel();
  s.begin();
  for(let i=8;i>0;i--)ask(i,200+i);
  ask(7,0);ask(3,1);ask(4,2);ask(3,1);
  s.finish();assert.deepEqual(sent,[7]);
  reply();reply();reply();s.finish();assert.deepEqual(sent,[7,3,4]);
  s.begin();ask(10,6);s.finish();
  assert.deepEqual(sent,[7,3,4,10]);
  s.clear();assert.equal(workers[0].closed,true);
  s.begin();ask(11,7);s.finish();reply(workers[0]);reply();
  assert.deepEqual(built,[7,3,4,11]);s.clear();
});

test('Les gros transferts, erreurs locales et navigateurs sans Worker ne bloquent pas le rendu',()=>{
  const {stream:s,ask,reply,workers,sent}=channel();
  s.begin();ask(0,0);ask(1,1);s.finish();
  reply(workers[0],{attributes:[{name:'position',data:new Float32Array(600000),stride:3}],index:new Uint16Array(3)});
  assert.equal(s.stats.bytes,2400006);
  assert.deepEqual(sent,[0]);
  s.begin();ask(1,0);s.finish();reply(workers[0],null);
  assert.equal(ask(1,0),false);
  assert.equal(ask(2,0),true);s.finish();workers[0].onmessageerror();
  assert.equal(ask(2,0),false);
  assert.equal(s.stats.fallback,2);
  assert.equal(new MeshStream(()=>{throw Error()}).request('abc',{},1,1,()=>{}),false);
});

test('Une seule paroi opaque doit cacher tout le volume sans englober l’œil ni la cible',()=>{
  const eye=new Vector3(0,1.8,0);
  const panel=(x0,x1,z=-4)=>new Box3(new Vector3(x0,0,z),new Vector3(x1,6,z+.25));
  const box=new Box3(new Vector3(-1,0,-12),new Vector3(1,2,-9));
  assert.equal(screened(eye,box,[panel(-3,3)]),true);
  assert.equal(screened(eye,box,[panel(-3,-.05),panel(.05,3)]),false);
  assert.equal(screened(eye,box,[panel(-3,3,-.2)]),false);
  assert.equal(screened(eye,box,[panel(-3,3,-10)]),false);
  assert.equal(screened(eye,box,[panel(-3,3,-13)]),false);
  assert.equal(screened(eye,box,[panel(-3,3,3)]),false);
  assert.equal(screened(eye,box,[panel(-3,.25)]),false);
});

function arena(pools){
  const axes=countryOf(ARENA.body),body=starSystem(RESERVE_ID).bodies.find(n=>n.id===ARENA.body);
  const chart={terrain:makeTerrain(body,[],RESERVE_ID),axes,project:()=>new Vector3()};
  const view=new ReserveView(pools);
  view.settle(axes,body,chart);
  return {view,body,chart};
}
test('Fosse · les volumes englobent les vrais sommets à toute distance et orientation',()=>{
  const {view}=arena({});
  let seen=0;
  const cache=new Map();
  for(const p of view.pieces){
    if(!p.bounds)continue;
    for(const detail of [1,.42,.16]){
      const key=p.name+'/'+detail;
      if(!cache.has(key)){
        const mesh=p.sculpt(detail);mesh.computeBoundingBox();cache.set(key,mesh.boundingBox);mesh.dispose();
      }
      const matrix=new Matrix4().makeRotationY(p.turn).scale(new Vector3().setScalar(p.size)).setPosition(p.at);
      const volume=cache.get(key).clone().applyMatrix4(matrix);
      assert.ok(p.bounds.box.containsBox(volume),key);seen++;
    }
  }
  assert.ok(seen>700);
});

test('Sept vues de référence · budget de géométrie et préparation à 360 degrés',()=>{
  const cache=new Map(),warming=new Set(),shown=new Set();
  let total=0,count=0,hidden=0;
  const {view,body,chart}=arena({
    prime(name){warming.add(name)},
    thing(name,lod,room,make){
      const key=name+'/'+lod;
      if(!cache.has(key)){
        const mesh=make([1,.42,.16][lod]);cache.set(key,mesh.index.count/3);mesh.dispose();
      }
      count+=cache.get(key);shown.add(name);
    }
  });
  const camera=new PerspectiveCamera(64,1412/826,.05,2600),visibility=new Visibility();
  const h=chart.axes.floor(0,0);
  for(const [x,z,dx,dz] of [[-155,48,0,-1],[-201,52,-1,0],[-150,50,1,0],[-11,1,1,0],[0,0,0,-1],[-127,-3,1,0],[0,240,0,-1]]){
    camera.position.set(x,h+1.7,z);camera.lookAt(x+dx,h+1.62,z+dz);
    visibility.begin(camera);count=0;warming.clear();shown.clear();
    view.update(body,chart,visibility,false);
    if(x===-155)assert.ok([...warming].some(k=>!shown.has(k)));
    assert.ok(count>1000&&count<205000,String(count));
    total+=count;hidden+=view.occluded;
  }
  assert.ok(hidden>0);
  assert.ok(total<785000,String(total));
  console.log('Fosse · triangles de sept vues',total,'au lieu de 3090682');
  visibility.dispose();
});
