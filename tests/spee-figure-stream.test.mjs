import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const resolveDir=fileURLToPath(new URL('../app/game/spee/',import.meta.url));
const packed=await build({stdin:{resolveDir,contents:`
  export * from './shapeLibrary';
  export {FigureStream} from './FigureStream';
  export {residentBody} from './civicCostumes';
  export {focus,yautja} from './yautjaHunter';
  export {indicesOf} from './sculpt';
  export {carved} from './civicEffigy';
  export {distinctForm} from './TrailPatterns';
  export {fieldHunterLOD} from './FieldHunterLOD';
  export {animateHunter} from './animateHunter';
`},write:false,bundle:true,platform:'node',format:'esm',footer:{js:'//# sourceURL=spee-figure-stream.mjs'}});
const moduleUrl='data:text/javascript;base64,'+Buffer.from(packed.outputFiles[0].contents).toString('base64');
const pulled=await import(moduleUrl+'#downloaded'),local=await import(moduleUrl+'#reference');
const source=(await build({entryPoints:[resolveDir+'shapeWorker.ts'],bundle:true,format:'iife',platform:'browser',minify:true,write:false})).outputFiles[0].text;
const create=()=>new Worker(`
  const {parentPort}=require('node:worker_threads');
  globalThis.self={postMessage:(body,options)=>parentPort.postMessage(body,options?.transfer)};
  parentPort.on('message',data=>self.onmessage({data}));
  `+source,{eval:true});
async function exchange(worker,job){
  const done=once(worker,'message');
  worker.postMessage(job);
  const [reply]=await done;
  assert.ok(reply?.bytes>128,JSON.stringify(job.target));return reply;
}
function stamp(geometry,h){
  for(const name of Object.keys(geometry.attributes).sort()){
    const a=geometry.attributes[name];
    h.update([name,a.normalized,a.itemSize,a.array.constructor.name].join(',')).update(a.array);
  }
  if(geometry.index)h.update(geometry.index.array);
}
function posture(api,subject){
  const g=subject.role?api.residentBody(subject.role):api.yautja(subject.look);
  const live=g.userData.live,h=createHash('sha256');
  assert.ok(live);
  if(live.head.locks)h.update(live.head.locks.calm);
  for(const distance of [0,18,41]){
    api.focus(live,distance);
    g.traverse(o=>{if(o.isMesh){h.update(o.name);stamp(o.geometry,h);}});
  }
  return {digest:h.digest('hex'),g};
}
test('Sculptures · thread indépendant, deux gabarits et trois tenues. Poids, pigments, tresses et indices des trois niveaux identiques',async t=>{
  const worker=create();
  t.after(()=>worker.terminate());
  for(const role of ['rite-keeper','guard','artisan']){
    const subject={role},job=pulled.order(subject);
    assert.equal(pulled.prepared(subject),false);
    assert.equal(job.body,role!=='artisan');
    assert.equal(job.head,role!=='artisan');
    const {data}=await exchange(worker,job);
    assert.equal(!!data.head,job.head);assert.equal(!!data.body,job.body);
    pulled.receive(data);assert.equal(pulled.prepared(subject),true);
    const a=posture(local,subject),b=posture(pulled,subject),c=posture(pulled,subject);
    assert.equal(b.digest,a.digest,role);assert.equal(b.digest,c.digest);
    assert.notEqual(b.g.userData.bones[2],c.g.userData.bones[2]);
    assert.notEqual(b.g.userData.live.head.locks,c.g.userData.live.head.locks);
    const before=c.g.getObjectByName('hip1').rotation.x;
    pulled.animateHunter(b.g,1.9,true,false,2);
    assert.equal(c.g.getObjectByName('hip1').rotation.x,before);
    assert.notEqual(b.g.getObjectByName('hip1').rotation.x,before);
  }
});
test('Sculptures · les bustes et deux fragments de garde voyagent avec leurs propres indices et une seule peau',async t=>{
  const worker=create();t.after(()=>worker.terminate());
  for(const [cast,style] of [['city','guard'],['cleaner','bust'],['tarno','crowd']]){
    const {data,bytes}=await exchange(worker,pulled.order({cast,style}));
    const objects=pulled.receive(data);
    assert.equal(objects.length,style==='guard'?3:style==='crowd'?2:1);
    assert.ok(bytes<16000000,cast);
    for(const g of objects){
      assert.ok(g.attributes.position.count>0);
      assert.ok(g.index.array.every(v=>v<g.attributes.position.count));
      assert.ok(g.boundingBox&&g.boundingSphere.radius>0);
      if(style==='crowd')continue;
      const levels=pulled.indicesOf(g);
      assert.deepEqual([...levels.keys()],[.046,.115]);
      for(const lite of levels.values()){
        assert.equal(lite.attributes.position,g.attributes.position);
        assert.ok(lite.index.count<g.index.count);
      }
    }
  }
});

test('Sculptures · une seule commande active, nouvelle distance prioritaire, réponse périmée et secours sans Worker',()=>{
  let worker,stopped=0;
  const messages=[];
  const stream=new pulled.FigureStream(()=>worker={postMessage(q){messages.push(q);},terminate(){stopped++;}});
  const far={role:'herald'},near={role:'healer'},newer={role:'witness'};
  assert.equal(stream.request(far,100),false);stream.request(far,1000);
  stream.request(near,14);stream.request(newer,90);stream.request(newer,1);
  assert.equal(stream.waiting,3);assert.equal(messages.length,1);
  worker.onmessage({data:null});
  assert.deepEqual(messages[1].target,newer);
  assert.equal(stream.request(far,55),true);
  const old=worker;
  stream.dispose();assert.equal(stream.waiting,0);assert.equal(stopped,1);
  stream.request(near,0);
  old.onmessage({data:null});assert.equal(stream.waiting,1);
  worker.onmessageerror({});
  assert.equal(stopped,2);assert.equal(stream.waiting,0);assert.equal(stream.request(near,0),true);
  stream.dispose();
  for(const make of [()=>undefined,()=>{throw Error('bloqué');}]){
    const unsupported=new pulled.FigureStream(make);
    assert.ok(unsupported.request(newer,0));assert.equal(unsupported.stats.fallback,1);unsupported.dispose();
  }
});

test('Forges · les quatre couches du dépôt arrivent du worker à l’identique, porteur et caisse compris',async t=>{
  const worker=create();t.after(()=>worker.terminate());
  for(const cast of ['practice','forge-delivery','trophy-convoy','derelict-haul','wreck-recovery','dunes-crossing']){
    const subject={style:'depot',cast};
    const {data,bytes}=await exchange(worker,pulled.order(subject));
    const received=pulled.receive(data),fallback=local.castParts(subject);
    assert.equal(received.length,4);assert.ok(bytes<4*1024*1024);
    for(const [i,g] of received.entries()){
      const a=createHash('sha256'),b=createHash('sha256');
      stamp(g,a);stamp(fallback[i],b);
      assert.equal(a.digest('hex'),b.digest('hex'));
      assert.ok(g.boundingSphere.radius>0);
      assert.ok(g.attributes.position.count>0);
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      g.dispose();fallback[i].dispose();
    }
  }
});

test('Forges · une réservation précharge uniquement la dernière aire sans consommer la réponse',()=>{
  let worker,job;
  const stream=new pulled.FigureStream(()=>worker={postMessage(q){job=q;},terminate(){}});
  try{
    stream.prepareDepot('wreck-recovery');stream.prepareDepot('wreck-recovery');
    assert.equal(stream.waiting,1);
    worker.onmessage({data:local.bake(job)});
    stream.prepareDepot('wreck-recovery');
    assert.equal(stream.waiting,0);
    const old=[...stream.returned.values()][0];
    let disposed=0;
    for(const g of old)g.addEventListener('dispose',()=>disposed++);
    stream.prepareDepot('derelict-haul');
    worker.onmessage({data:local.bake(job)});
    assert.equal(disposed,4);
    assert.equal(stream.returned.size,1);
    const next=stream.statue({cast:'derelict-haul',style:'depot'},0);
    assert.equal(next.length,4);assert.equal(stream.waiting,0);
    assert.equal(stream.returned.size,0);
    for(const g of next)g.dispose();
  }finally{stream.dispose();}
});

test('Réserves · treize anatomies articulées traversent le worker sans reconstruire la géométrie',async t=>{
  const worker=create();t.after(()=>worker.terminate());
  for(const [i,cast] of ['swamp-hydra','desert-sandmaw','ocean-leviathan','fungal-hivemind','ruins-ancient-guardian',
    'deep-lantern','storm-eel','wavefin','hunter-manta','razor-shark',
    'jungle-smuggler-drone','excavation-drone','sentinel-drone'].entries()){
    const detail=i<5?1:.65,subject={cast,style:'beast',detail};
    const {data,bytes}=await exchange(worker,pulled.order(subject));
    const [prepared]=pulled.receive(data);
    assert.ok(bytes<4*1024*1024,cast);
    const rig=pulled.distinctForm(cast,{name:cast,w:2.6,h:2.4,detail,prepared});
    const {mesh}=rig;
    assert.equal(mesh.geometry,prepared);
    assert.ok(prepared.attributes.position.array.every(Number.isFinite));
    const joints=mesh.skeleton.bones.length;
    assert.ok(prepared.attributes.skinIndex.array.every(j=>j<joints));
    const bounds=prepared.boundingBox;
    assert.ok(Math.abs((bounds.max.y-bounds.min.y)*mesh.scale.y-2.4)<.00001);
    assert.ok(Math.abs(mesh.position.y+bounds.min.y*mesh.scale.y)<.00001);
    let first;
    for(const phase of [1,2,3]){
      rig.run({clock:phase,gait:phase*1.1,stride:.8,warn:phase===2?1:0,strike:phase===3?1:0,
        hurt:.6,down:phase===3?1:0,phase,lift:0});
      mesh.updateMatrixWorld(true);mesh.skeleton.update();
      const poses=mesh.skeleton.boneMatrices;
      assert.ok(poses.every(Number.isFinite),cast);
      if(!first)first=poses.slice();
      else assert.ok(poses.some((x,i)=>Math.abs(x-first[i])>.001),cast);
    }
    const light=pulled.distinctForm(cast,{name:cast,w:2.6,h:2.4,detail,outline:true});
    const low=light.mesh.geometry,hinges=light.mesh.skeleton;
    assert.ok(light.waiting&&!light.detailed);
    assert.ok(low.index.count<prepared.index.count,[cast,low.index.count,prepared.index.count].join('/'));
    assert.equal(hinges.bones.length,joints);
    for(const k of ['position','normal','skinIndex','skinWeight','color'])assert.ok(low.attributes[k].array.every(Number.isFinite));
    assert.ok(low.attributes.skinIndex.array.every(j=>j<joints));
    const high=prepared.clone();
    let freed=0;
    for(const g of [low,high])g.addEventListener('dispose',()=>freed++);
    for(let n=0;n<10;n++){
      light.run({clock:n,gait:.73*n,stride:.8,warn:0,strike:0,hurt:.1,down:0,phase:2,lift:0});
      const near=n%2===0;
      const before=hinges.bones.map(b=>b.quaternion.toArray());
      light.dress(near,n?undefined:high);
      assert.equal(light.mesh.skeleton,hinges);assert.deepEqual(hinges.bones.map(b=>b.quaternion.toArray()),before);
      assert.equal(light.mesh.geometry,near?high:low);
      assert.equal(light.detailed,near);assert.equal(light.waiting,false);
      const bb=light.mesh.geometry.boundingBox;
      assert.ok(Math.abs((bb.max.y-bb.min.y)*light.mesh.scale.y-2.4)<.00001);
      assert.ok(Math.abs(light.mesh.position.y+bb.min.y*light.mesh.scale.y)<.00001);
    }
    rig.dispose();light.dispose();assert.equal(freed,2);
  }
});
test('Réserves · trois formes préchargées au maximum et transfert à un seul acteur',()=>{
  let worker,job;
  const stream=new pulled.FigureStream(()=>worker={postMessage(q){job=q;},terminate(){}});
  try{
    let freed=0;
    for(const cast of ['swamp-hydra','desert-sandmaw','ocean-leviathan','fungal-hivemind']){
      stream.prepareBeast(cast,1,7);stream.prepareBeast(cast,1,7);
      assert.equal(stream.waiting,1);
      worker.onmessage({data:local.bake(job)});
      stream.returned.get('beast/'+cast+'/1')[0].addEventListener('dispose',()=>freed++);
    }
    assert.equal(freed,1);assert.equal(stream.returned.size,3);
    const q={cast:'fungal-hivemind',style:'beast',detail:1};
    const delivered=stream.statue(q,1);
    assert.equal(stream.statue(q,1),undefined);
    assert.equal(stream.waiting,1);stream.dispose();assert.equal(freed,3);
    delivered[0].dispose();assert.equal(freed,4);
  }finally{stream.dispose();}
});

test('Sculptures · une longue suspension ne détruit pas les colis déjà en route',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let worker,stopped=0;
  const stream=new pulled.FigureStream(()=>worker={postMessage(){},terminate(){stopped++;}});
  try{
    stream.prepareDepot('wreck-recovery');
    // Timers due during a blocked event loop are serviced in one turn.
    t.mock.timers.tick(46000);
    assert.equal(stopped,0);assert.equal(stream.waiting,1);
    worker.onmessage({data:null});
    stream.prepareDepot('derelict-haul');
    assert.equal(stream.waiting,1);
    for(let i=0;i<5;i++)t.mock.timers.tick(5000);
    assert.equal(stopped,0);assert.equal(stream.waiting,1);
    t.mock.timers.tick(5000);
    assert.equal(stopped,1);assert.equal(stream.waiting,0);
  }finally{stream.dispose();}
});

test('Réserves · silhouettes des neuf tenues des patrouilles dès la première image',()=>{
  for(const name of ['arena-duelist','steel-captain','bone-gatherer','red-blade','captive',
    'woodland-envoy','tomb-warden','carved-outcast','exile']){
    const {mesh,body}=pulled.fieldHunterLOD(name);
    assert.ok(mesh.isSkinnedMesh);
    const g=mesh.geometry;
    assert.ok(g.index.count>0&&g.index.count<=3800,name);
    assert.ok(g.attributes.skinIndex.array.every(j=>j<mesh.skeleton.bones.length),name);
    for(const k of ['position','normal','color'])assert.ok(g.attributes[k].array.every(Number.isFinite),name);
    for(let i=0;i<34;i++){
      pulled.animateHunter(body,i/24,i>2,false);
      body.updateMatrixWorld(true);mesh.skeleton.update();
      assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite),name);
    }
    mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
  }
});
