import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {EarthHerd, herdFile, herdFiles, reach} from '../app/game/spee/EarthHerd.ts';
import {quarryFiles,quarry,packQuarry,skinUrl,wildlifeModels} from '../app/game/spee/earthModels.ts';
import {earthAsset} from '../app/game/spee/localMedia.ts';
import {models} from '../scripts/spee-offline-models.mjs';
import {bedrock, ores, pebble} from '../app/game/spee/fieldStone.ts';

/** The real file without its pictures, which Node cannot decode. */
async function load(name) {
  const bytes = readFileSync(new URL('../public' + skinUrl(name), import.meta.url)), size = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + size).toString());
  delete json.images; delete json.textures; delete json.samplers;
  json.extensionsUsed = json.extensionsUsed?.filter(e => !e.includes('webp')); json.extensionsRequired = json.extensionsRequired?.filter(e => !e.includes('webp'));
  json.materials = json.materials.map(m => ({name: m.name}));
  const text = Buffer.from(JSON.stringify(json)), head = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]), out = Buffer.concat([bytes.subarray(0, 20), head, bytes.subarray(20 + size)]);
  out.writeUInt32LE(out.length, 8); out.writeUInt32LE(head.length, 12);
  return (await new GLTFLoader().parseAsync(out.buffer.slice(out.byteOffset, out.byteOffset + out.length), '')).scene;
}
const still = more => ({matrix: new T.Matrix4(), level: 0, rise: 0, tilt: 0, neck: 0, head: 0, yaw: 0, graze: 0, run: 0, wave: 0, youth: 0,
  steps: Array.from({length: 4}, () => ({ahead: 0, height: 0})), tone: 1, frost: 0, heat: null, ...more});
/** Drawn corners of one bone, in the frame of the herd (heads towards -z). */
function corners(body, bone) {
  const mesh = body.levels[0], {position, skinIndex, skinWeight} = mesh.geometry.attributes, k = mesh.skeleton.bones.findIndex(b => b.name === bone), found = [];
  body.group.updateMatrixWorld(true); mesh.skeleton.update();
  for (let i = 0; i < position.count; i++) for (let j = 0; j < 4; j++) if (skinIndex.getComponent(i, j) === k && skinWeight.getComponent(i, j) > .9)
    found.push(mesh.applyBoneTransform(i, new T.Vector3().fromBufferAttribute(position, i)).applyMatrix4(mesh.matrixWorld));
  return found;
}
const mean = list => list.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(list.length);

test('two bones reach the foot, and stretch towards one that is too far', () => {
  for (const bend of [1, -1]) {
    const [thigh, shank] = reach(-.8, .1, .5, .45, bend);
    assert.ok(Math.abs(-.5 * Math.cos(thigh) - .45 * Math.cos(shank) + .8) < 1e-9);
    assert.ok(Math.abs(.5 * Math.sin(thigh) + .45 * Math.sin(shank) - .1) < 1e-9);
  }
  assert.ok(reach(-3, 0, .5, .45, 1).every(Number.isFinite));
});

test('every animal of the Earth stands, steps on uneven ground, grazes and lets its body go', async () => {
  const herd = new EarthHerd();
  for (const name of herdFiles) herd.adopt(name, await load(name));
  for (const species of ['deer', 'reindeer', 'gazelle', 'boar', 'ibex', 'wolf']) for (const young of [false, true]) {
    herd.begin();
    const body = herd.take('a', species, young); assert.equal(body.name, herdFile(species, young));
    herd.pose(body, still());
    const feet = ['shin2', 'shin3', 'shin0', 'shin1'].map(b => corners(body, b)), low = list => Math.min(...list.map(p => p.y)), rest = feet.map(low), nose = corners(body, 'head');
    for (const y of rest) assert.ok(Math.abs(y) < .035, species + ' stands at ' + y);
    assert.ok(Math.min(...nose.map(p => p.z)) < -.4, species + ' looks towards -z');
    // steps[] follows the anatomy of the caller: right fore, right hind, left fore, left hind.
    const steps = [[.2, .1], [0, .05], [-.1, 0], [.1, 0]].map(([ahead, height]) => ({ahead, height}));
    herd.pose(body, still({steps, rise: .03}));
    const names = ['shin0', 'shin1', 'shin2', 'shin3'], sides = names.map(b => mean(corners(body, b)).x);
    assert.ok(sides[0] > 0 && sides[2] < 0, species + ' right legs first');
    names.forEach((b, i) => assert.ok(Math.abs(low(corners(body, b)) - steps[i].height) < .09, species + ' ' + b + ' ' + low(corners(body, b))));
    if (species !== 'wolf') { herd.pose(body, still({graze: 1})); const y = low(corners(body, 'head')); assert.ok(y > -.12 && y < .2, species + ' grazes at ' + y); }
    herd.pose(body, still({level: 2, heat: new T.Color(0xffffff)}));
    assert.deepEqual(body.levels.map(m => m.visible), [false, false, true]);
    assert.ok(body.levels[2].material.isShaderMaterial);
    herd.end(); assert.ok(body.group.visible);
  }
  herd.begin(); herd.end(); assert.ok(!herd.root.visible);
  herd.dispose(); assert.equal(herd.root.children.length, 0);
});

test('stones and ores are closed, finite and of unit size', () => {
  for (const [name, geo] of Object.entries({pebble: pebble(), bedrock: bedrock(), iron: ores.iron(), quartz: ores.quartz(), carbon: ores.carbon()})) {
    geo.computeBoundingSphere();
    assert.ok(geo.attributes.position.array.every(Number.isFinite) && geo.attributes.normal.array.every(Number.isFinite), name);
    assert.ok(geo.boundingSphere.radius > .8 && geo.boundingSphere.radius < 1.4, name + ' ' + geo.boundingSphere.radius);
    assert.equal(geo.attributes.color.count, geo.attributes.position.count);
  }
});

test('Terre · les peaux de la chasse existent au bon chemin en ligne et hors ligne',async()=>{
  const keys=[...quarryFiles,...Object.values(quarry),...Object.values(packQuarry).flat(),'elephant','hippopotame'];
  assert.equal(new Set(wildlifeModels).size,wildlifeModels.length);
  for(const name of new Set(keys)){
    const path=skinUrl(name);
    assert.ok(wildlifeModels.includes(path),path);
    assert.equal(earthAsset(path),path);
    assert.equal(models.filter(p=>p===path).length,1);
    const herd=new EarthHerd();
    herd.adopt(name,await load(name));
    herd.begin();
    const m=herd.takeNamed('cible',name);
    assert.ok(m.bones.get('head')&&m.bones.get('neck'));
    assert.equal(m.levels.length,3);
    const counts=m.levels.map(k=>k.geometry.index.count/3);
    assert.ok(counts[0]>counts[1]&&counts[1]>counts[2],name);
    const reptile=['vieux-fitzroy','caiman','alligator'].includes(name);
    const snake=['python','anaconda'].includes(name);
    assert.equal(m.legs.length,snake?0:4);
    if(reptile)assert.ok(m.bones.has('tail3')&&m.bones.has('jaw'));
    if(snake)assert.ok(m.bones.has('s0')&&m.bones.has('s6'));
    const mesh=m.levels[0],g=mesh.geometry;
    g.computeBoundingBox();
    const box=g.boundingBox,span=new T.Vector3();
    box.getSize(span);
    if(quarryFiles.includes(name)){
      // Check the actual geometry after the Blender script has mirrored both flanks.
      assert.ok(counts[0]<20000&&counts[1]<6000&&counts[2]<1700,name);
      assert.ok(counts[2]<counts[0]*.1,name+' · réduction à distance');
      assert.ok(Math.abs(box.min.y)<.015,name+' '+box.min.y);
      assert.ok(span.z>1.3&&span.z<6.12,name+' '+span.z);
    }
    if(name==='vieux-fitzroy')assert.ok(Math.abs(span.z-6.04)<.015);
    if(name==='buffle')assert.ok(span.y>1.64&&span.y<1.78);
    for(let i=0;i<3;i++){
      herd.pose(m,still({level:i,run:.45,neck:.09,yaw:.03}));
      assert.equal(m.levels.findIndex(o=>o.visible),i);
      assert.equal(m.levels.filter(o=>o.visible).length,1);
      m.group.updateMatrixWorld(true);
      for(const b of m.bones.values())assert.ok(b.matrixWorld.elements.every(Number.isFinite),name);
      const shell=m.levels[i];
      assert.ok(shell.frustumCulled&&shell.boundingSphere?.radius>0);
      shell.skeleton.update();
      const p=new T.Vector3(),position=shell.geometry.attributes.position;
      for(let j=0;j<position.count;j++){
        shell.applyBoneTransform(j,p.fromBufferAttribute(position,j));
        assert.ok(shell.boundingSphere.containsPoint(p),name+' LOD'+i+' · hors volume');
      }
    }
    if(reptile){
      const jaws=corners(m,'jaw');
      assert.ok(jaws.length>=9,name+' · mâchoire');
      m.bones.get('jaw').rotation.x=.45;
      assert.ok(mean(jaws).y-mean(corners(m,'jaw')).y>.018,name);
    }
    herd.end();herd.begin();herd.end();herd.dispose();
    assert.equal(herd.root.children.length,0);
  }
});

test('SPEE · une réserve de corps est bornée en changeant de secteur et protège le rayon complet',async()=>{
  const herd=new EarthHerd(2);
  const sources=['loup','gazelle','sanglier','bouquetin'];
  const arrived=await Promise.all(sources.map(load));
  const drops=[];
  function frame(names){
    herd.begin();
    for(const name of names)herd.preload(name);
    herd.end();
  }
  herd.adopt('loup',arrived[0]);
  herd.begin();
  for(let i=0;i<24;i++){
    const b=herd.takeNamed('loups'+i,'loup');
    b.coat.addEventListener('dispose',()=>drops.push(i));
  }
  herd.end();
  assert.equal(herd.root.children.length,24);
  herd.adopt('gazelle',arrived[1]);
  herd.begin();
  for(let i=0;i<24;i++)herd.takeNamed('gazelles'+i,'gazelle');
  herd.end();
  assert.equal(herd.root.children.length,24);
  assert.equal(drops.length,24);
  assert.equal(new Set(drops).size,24);
  // Three simultaneous neighbours are retained even above the idle budget.
  herd.adopt('sanglier',arrived[2]);
  frame(sources.slice(0,3));
  assert.equal(herd.size,3);
  frame(['loup','sanglier']);
  assert.equal(herd.size,2);
  assert.equal(herd.root.children.length,0);
  herd.adopt('bouquetin',arrived[3]);
  frame(['sanglier','bouquetin']);
  assert.equal(herd.size,2);
  herd.begin();
  assert.equal(herd.takeNamed('missing','loup'),null);
  assert.ok(herd.takeNamed('current','sanglier'));
  herd.end();
  herd.dispose();
  assert.equal(herd.size,0);
  assert.equal(herd.root.children.length,0);
  assert.equal(drops.length,24);
});

test('SPEE · l’abandon d’un secteur annule son GLB et préserve le suivant sur la même URL',async t=>{
  const {ModelStream}=await import('../app/game/spee/modelStream.ts');
  const files=new ModelStream(),seen=[],requests=[];
  const front=Promise.withResolvers(),ready=Promise.withResolvers();
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document');
  t.after(()=>{
    files.dispose();
    if(prior)Object.defineProperty(globalThis,'document',prior);
    else delete globalThis.document;
  });
  // Smallest local GLB containing one scene. No image, URL or GPU needed.
  const text=Buffer.from(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}]}));
  const n=(text.length+3)&~3,glb=Buffer.alloc(20+n,32);
  [0x46546c67,2,20+n,n,0x4e4f534a].forEach((value,i)=>glb.writeUInt32LE(value,4*i));
  text.copy(glb,20);
  Object.defineProperty(globalThis,'document',{configurable:true,value:{}});
  t.mock.method(globalThis,'fetch',(url,{signal})=>{
    requests.push(url);
    if(requests.length>1)return Promise.resolve(new Response(glb));
    return new Promise((_,reject)=>{
      signal.addEventListener('abort',()=>{seen.push('annulé');reject(signal.reason);},{once:true});
      front.resolve();
    });
  });
  files.request(skinUrl('sanglier'),()=>seen.push('ancien'));
  files.request(skinUrl('sanglier'),()=>seen.push('doublon'));
  files.request(skinUrl('gazelle'),()=>seen.push('inutile'));
  await front.promise;
  files.release(skinUrl('sanglier'));
  files.release(skinUrl('gazelle'));
  files.request(skinUrl('sanglier'),scene=>{seen.push(scene.type);ready.resolve();});
  await ready.promise;
  assert.deepEqual(seen,['annulé','Group']);
  assert.deepEqual(requests,[skinUrl('sanglier'),skinUrl('sanglier')]);
  files.dispose();
  files.request('après',()=>assert.fail('reload after disposal'));
});

test('SPEE · les modèles régionaux gardent leur silhouette, quatre appuis et les trois distances',async()=>{
  const {regionalFiles,regionalSculptures}=await import('../app/game/spee/earthModels.ts');
  const {measured}=await import('../app/game/spee/regionalMeasures.ts');
  const {regionalPose}=await import('../app/game/spee/regionalPose.ts');
  const {releaseModel}=await import('../app/game/spee/modelStream.ts');
  assert.equal(regionalSculptures.length,41);
  const logs=[];
  for(const name of regionalFiles){
    const path=skinUrl(name);
    assert.equal(models.filter(v=>v===path).length,1,path);
    assert.equal(earthAsset(path),path);
    const herd=new EarthHerd(),source=await load(name);
    herd.adopt(name,source);
    herd.begin();
    const b=herd.takeNamed('guide',name);
    assert.ok(b&&b.legs.length===4&&b.levels.length===3,name);
    const bones=b.bones;
    assert.ok(bones.has('neck')&&bones.has('head'),name);
    if(name.startsWith('elephant'))assert.ok(bones.has('trunk6'));
    const triangles=b.levels.map(k=>k.geometry.index.count/3);
    assert.ok(triangles[0]>triangles[1]&&triangles[1]>triangles[2]&&triangles[0]<24500,name+' '+triangles);
    const {radius}=measured[name];
    const g=b.levels[0].geometry;
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>-.025&&g.boundingBox.min.y<.024,name+' · '+g.boundingBox.min.y);
    const steps=still().steps;
    for(let i=0;i<3;i++){
      const pose={cycle:.136,alert:.1,run:i===2?1:0,stalk:0,display:.2,graze:i===1?1:0};
      const forecast=regionalPose(name,b,pose,steps,(x,z)=>i===1?.14*x-.18*z:0,.1,i===2?9:0,1,.47,.04,false,false);
      herd.pose(b,still({...forecast,level:i,heat:i===2?new T.Color(0xffc124):null}));
      b.group.updateMatrixWorld(true);
      assert.equal(b.levels.filter(m=>m.visible).length,1,name);
      assert.equal(b.levels.findIndex(m=>m.visible),i,name);
      for(const bone of bones.values())assert.ok(bone.matrixWorld.elements.every(Number.isFinite),name);
      const mesh=b.levels[i],p=mesh.geometry.attributes.position,skin=new T.Vector3();
      const bounds=new T.Box3();
      for(let j=0;j<p.count;j++){
        mesh.applyBoneTransform(j,skin.fromBufferAttribute(p,j)).applyMatrix4(mesh.matrixWorld);
        bounds.expandByPoint(skin);
      }
      const reach=Math.max(bounds.min.length(),bounds.max.length());
      if(!Number.isFinite(reach)||reach>radius||(!i&&Math.abs(bounds.min.y)>.039))
        logs.push([name,i,bounds.min.y,reach,radius]);
      if(forecast.bound!==undefined)assert.equal(steps[1].ahead,steps[3].ahead);
    }
    herd.end();
    herd.dispose();
    releaseModel(source);
  }
  assert.deepEqual(logs,[]);
});
