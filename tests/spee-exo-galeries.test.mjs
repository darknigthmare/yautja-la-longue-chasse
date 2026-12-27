import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './exoTerrain';
    export * from './exoSurface';
    export {excavateGallery} from './exoGalleries';
    export {ruinsNear} from './exoRuins';
    export * from './gallery';
    export * from './GalleryMesh';
    export {galleryCamera} from './ExoGalleryView';
    export {ExoGround} from './ExoGround';
    export {validBiosphere} from './biosphere';
    export * from './starflight';
    export {newVoyage} from './voyage';
    export {START_JD} from './physics';
    export {Raycaster,Vector3,MeshLambertMaterial,ShaderMaterial} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {travel,makeTerrain,rangeTo,excavateGallery,ruinsNear,stepExo,exoLook,exoCommand,validExo,validBiosphere,
  newVoyage,START_JD,newStarflight,starCommand,starTarget,stepStarflight,starLanding,
  joinArches,bridgePoint,RAMP,DEPTH,GALLERY_LIMIT,MAX_SECTIONS,galleryWorld,galleryMove,galleryFront,gallerySample,
  extendGallery,buildGallery,releaseGallery,galleryOpenings,ExoGround,galleryCamera,
  Raycaster,Vector3,MeshLambertMaterial,ShaderMaterial}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const clone=o=>JSON.parse(JSON.stringify(o));
const gallery=()=>({x:0,z:0,sections:1,blocked:false,heading:0});
function visit(system='system-nivalis',body='planet-nivalis-k'){
  const home=newVoyage({lat:43.72,lon:7.42,heading:1.55,altitude:408000,east:28,north:0,up:0,pitch:.1},START_JD,true);
  const f=newStarflight(home,system),log={interstellar:f};
  stepStarflight(f,idle,8);
  assert.ok(starTarget(f,body));
  assert.ok(starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(exoCommand(log,'land'));
  assert.equal(exoCommand(log,'bore'),false);
  stepExo(log,idle,13);
  assert.ok(exoCommand(log,'interact'));
  assert.ok(exoCommand(log,'interact'));
  assert.ok(validExo(clone(log)));
  return log;
}
const surface=log=>makeTerrain(starLanding(log.interstellar),log.exoDigs,log.interstellar.systemId,log.exoGalleries);
const passage=log=>surface(log).passage(log.exo,log.exo.underground);
const walk=(log,seconds)=>stepExo(log,{...idle,forward:Math.sign(seconds)},Math.abs(seconds));

test('the same XZ can hold a walkable surface and a separate cavity, with side and portal collisions',()=>{
  const g=gallery();
  const tilted={...g,heading:.82,x:40,z:-91};
  const pos=galleryWorld(tilted,RAMP+2,.65),sample=gallerySample(tilted,pos.x,pos.z,true);
  assert.ok(Math.abs(sample.t-.65)<1e-8&&Math.abs(sample.d-(RAMP+2))<1e-8);
  const surface=gallerySample(g,0,-15),below=gallerySample(g,0,-15,true);
  assert.equal(surface.floor,0);
  assert.equal(below.floor,-DEPTH);
  assert.equal(below.ceiling-below.floor,3.5);
  assert.ok(galleryMove(g,0,-11.93,0,-12.04,false).underground);
  assert.equal(galleryMove(g,0,-12.04,0,-11.93,true).underground,false);
  assert.equal(galleryMove(g,0,-12.04,0,-11.93,false).allowed,false);
  assert.equal(galleryMove(g,2,-15,2.1,-15,true).allowed,false);
  assert.equal(galleryMove(g,2,-15,2.1,-15,false).allowed,true);
  assert.equal(galleryMove(g,2.45,-8,2.32,-8,false).allowed,false);
  assert.equal(galleryMove(g,0,-18.54,0,-18.67,true).allowed,false);
  assert.ok(extendGallery(g)&&extendGallery(g)&&g.blocked);
  assert.equal(galleryFront(g),28.25);
  assert.equal(extendGallery(g),false);
});

test('one continuous walk descends the ramp, reaches six sections, clears both falls and returns to orbit',()=>{
  let log=visit('sys-c0de2a7b104f','sys-c0de2a7b104f-b00');
  const before=clone(log.exo);
  assert.ok(exoCommand(log,'bore'));
  assert.equal(exoCommand(log,'bore'),false);
  assert.equal(exoCommand(log,'dig'),false);
  walk(log,2.5);
  assert.ok(passage(log).open&&passage(log).floor<-.5);
  assert.ok(validExo(clone(log)));
  assert.equal(exoCommand(log,'interact'),false);
  assert.equal(exoCommand(log,'bore'),false);
  walk(log,4.7);
  assert.ok(log.exo.underground);
  assert.ok(Math.abs(surface(log).sample(log.exo)-log.exo.floor-DEPTH)<.00001);
  assert.equal(exoCommand(log,'interact'),false);
  for(let i=2;i<=MAX_SECTIONS;i++){
    assert.ok(exoCommand(log,'bore'));
    assert.equal(log.exoGalleries[0].sections,i);
    assert.equal(log.exoGalleries[0].blocked,i===3||i===5);
    walk(log,3.4);
    if(i===3||i===5){
      log=clone(log);
      assert.ok(validExo(log));
      assert.ok(validBiosphere(log.biosphere));
      assert.ok(passage(log).d<galleryFront(passage(log).local));
      assert.equal(exoCommand(log,'bore'),false);
      assert.ok(exoCommand(log,'dig'));
      assert.equal(log.exoGalleries[0].blocked,false);
      walk(log,2);
    }
    assert.ok(validExo(clone(log)));
  }
  assert.equal(exoCommand(log,'bore'),false);
  assert.equal(exoCommand(log,'dig'),false);
  assert.equal(log.exoDigs,undefined);
  walk(log,-20);
  assert.ok(!log.exo.underground);
  assert.ok(rangeTo(before,log.exo,starLanding(log.interstellar).radius).distance<4.1);
  assert.ok(exoCommand(log,'interact'));
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,16);
  assert.equal(log.exo,undefined);
  assert.equal(log.exoGalleries[0].sections,MAX_SECTIONS);
  assert.ok(validExo(clone(log)));
  assert.ok(exoCommand(log,'land'));
  assert.ok(validExo(clone(log)));
});

test('V14 crater saves continue to work and a skewed, duplicate or unsafe passage is rejected',()=>{
  const log=visit();
  assert.ok(exoCommand(log,'dig'));
  const v14=clone(log);
  delete v14.biosphere;
  assert.ok(validExo(v14));
  exoLook(log.exo,Math.PI,0);
  assert.equal(exoCommand(log,'bore'),false);
  exoLook(log.exo,-Math.PI,0);
  assert.ok(exoCommand(log,'bore'));
  const g=log.exoGalleries[0];
  assert.ok(validExo(clone(log)));
  for(const edit of [{sections:1.2},{sections:7},{blocked:true},{system:'invalid'},{body:'invalid'},
    {lat:Infinity},{heading:4},{foo:1}]){
    assert.equal(validExo({exoGalleries:[{...g,...edit}]}),false);
  }
  assert.equal(validExo({exoGalleries:Array(GALLERY_LIMIT+1).fill(g)}),false);
  assert.equal(validExo({exoGalleries:[g,g]}),false);
  assert.equal(validExo({...log,exo:{...log.exo,underground:true}}),false);
  walk(log,9);
  assert.ok(log.exo.underground);
  assert.ok(validExo(clone(log)));
  assert.equal(validExo({...log,exo:{...log.exo,underground:'yes'}}),false);
  const bad=clone(log);
  delete bad.exo.underground;
  assert.equal(validExo(bad),false);
  assert.equal(validExo({...log,exoGalleries:[]}),false);
});

test('entrance projection remains georeferenced through a pole and across the antimeridian',()=>{
  const log=visit(),b=starLanding(log.interstellar),system=log.interstellar.systemId;
  for(const [lat,lon,heading] of [[89.99999,0,0],[0,179.99999,Math.PI/2]]){
    const g={lat,lon,heading,body:b.id,system,sections:1,blocked:false};
    const field=makeTerrain(b,[],system,[g]);
    const ramp=travel(g,heading,9,b.radius),bore=travel(g,heading,14,b.radius);
    assert.ok(field.openAt(ramp));
    assert.equal(field.openAt(bore),false);
    assert.ok(Math.abs(field.passage(bore,true).d-14)<.00001);
    assert.equal(field.passage(bore,false),null);
    assert.equal(makeTerrain(b,[],'other',[g]).passage(bore,true),null);
  }
});

test('arched mesh has a real floor and roof, a clear portal, two draws, and properly released buffers',()=>{
  const g=gallery();
  const root=buildGallery(g,()=>30);
  assert.equal(root.children.length,2);
  root.updateMatrixWorld();
  const cast=(x,y,z,dy)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,dy,0)).intersectObjects(root.children)[0];
  const floor=cast(.01,26,-14.15,-1),roof=cast(.01,26,-14.15,1);
  assert.ok(Math.abs(floor.point.y-30+DEPTH)<1e-5);
  assert.ok(Math.abs(roof.point.y-floor.point.y-3.5)<.005);
  assert.equal(cast(.01,31,-7.12,1),undefined);
  const portal=new Raycaster(new Vector3(.1,26.5,-11),new Vector3(0,0,-1)).intersectObjects(root.children)[0];
  assert.ok(Math.abs(portal.point.z+galleryFront(g))<.001);
  let released=0;
  for(const obj of root.children)obj.geometry.addEventListener('dispose',()=>{released++;});
  releaseGallery(root);
  assert.equal(root.children.length,0);
  assert.equal(released,2);
});

test('shader aperture chains earlier extensions and the chase arm retracts against the end wall',()=>{
  for(const mat of [new MeshLambertMaterial(),new ShaderMaterial()]){
    const shader={vertexShader:'void main(){ }',fragmentShader:'void main() { }',uniforms:{}};
    mat.onBeforeCompile=s=>{s.uniforms.original={value:1};};
    const update=galleryOpenings(mat);
    update([gallery()]);
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.original.value,1);
    assert.equal(shader.uniforms.galleryCount.value,1);
    assert.match(shader.fragmentShader,/discard/);
    assert.match(shader.vertexShader,/galleryXZ=position.xz/);
    update([]);
    assert.equal(shader.uniforms.galleryCount.value,0);
  }
  const log=visit();
  assert.ok(exoCommand(log,'bore'));
  walk(log,7);
  const terrain=surface(log),view=new ExoGround(null),b=starLanding(log.interstellar);
  const chart=view.update(log.exo,b,terrain,0);
  assert.equal(view.mesh.children[0].children.length,1);
  const e=log.exo;
  exoLook(e,Math.PI,0);
  const yaw=chart.yaw(e,e.heading);
  const offset=new Vector3(-3*Math.sin(yaw),1.85,3*Math.cos(yaw));
  assert.equal(galleryCamera(offset,e,terrain,yaw),false);
  assert.equal(offset.x,0);
  assert.equal(offset.z,0);
});

test('chart rebasing preserves the two GPU buffers, changes the frame and frees the tunnel beyond residency',()=>{
  const log=visit(),b=starLanding(log.interstellar);
  assert.ok(exoCommand(log,'bore'));
  const terrain=surface(log),view=new ExoGround(null),site=log.exoGalleries[0];
  const chart=view.update(log.exo,b,terrain,0);
  const tunnels=view.mesh.children[0],root=tunnels.children[0],initial=root.matrix.clone();
  const origin=new Vector3(0,terrain.sample(site),0);
  assert.ok(origin.clone().applyMatrix4(initial).distanceTo(chart.position(site))<1e-6);
  let disposed=0;
  for(const obj of root.children)obj.geometry.addEventListener('dispose',()=>disposed++);
  for(const meters of [12,20,35,142,234]){
    const p=travel(site,0,meters,b.radius),moved=view.update(p,b,terrain,0);
    assert.equal(tunnels.children[0],root);
    assert.equal(disposed,0);
    assert.ok(!root.matrix.equals(initial));
    assert.ok(origin.clone().applyMatrix4(root.matrix).distanceTo(moved.position(site))<1e-6);
  }
  view.update(travel(site,0,259,b.radius),b,terrain,0);
  assert.equal(disposed,2);
  assert.equal(tunnels.children.length,0);
});

test('free drilling follows the look direction, saves a fork, dislodges rock and returns through the original ramp',()=>{
  let log=visit();
  assert.equal(exoCommand(log,'carve'),false);
  assert.ok(exoCommand(log,'bore'));
  walk(log,7);
  assert.ok(exoCommand(log,'carve'),log.interstellar.warning);
  assert.equal(exoCommand(log,'bore'),false);
  assert.ok(validExo(clone(log)));
  walk(log,1);
  assert.ok(passage(log).d>21);
  assert.ok(exoCommand(log,'carve'),log.interstellar.warning);
  const old=passage(log);
  assert.ok(validExo(clone(log)));
  assert.ok(exoCommand(log,'collapse'),log.interstellar.warning);
  assert.ok(validExo(clone(log)));
  walk(log,2);
  assert.ok(passage(log).d<old.d+3);
  assert.ok(exoCommand(log,'dig'),log.interstellar.warning);
  log=clone(log);
  assert.ok(validExo(log));
  walk(log,.5);
  const at=passage(log);
  exoLook(log.exo,Math.PI/2,0);
  assert.ok(exoCommand(log,'carve'),log.interstellar.warning);
  walk(log,1.1);
  const fork=passage(log);
  assert.ok(fork.t>at.t+3);
  assert.ok(validExo(clone(log)));
  assert.ok(Math.abs(fork.d-at.d)<.02);
  walk(log,-1.1);
  exoLook(log.exo,-Math.PI/2,0);
  walk(log,-13);
  assert.equal(log.exo.underground,undefined);
  assert.ok(exoCommand(log,'interact'),log.interstellar.warning);
  assert.ok(validExo(log));
  const corrupted=clone(log);
  corrupted.exoGalleries[0].volume.strokes.push(0x7fffffff);
  assert.equal(validExo(corrupted),false);
});

test('a gallery cannot start outside a ruin and undermine the stones or a city from the side',()=>{
  const system='sys-c0de2a7b104f',body=system+'-b00';
  const log=visit(system,body),e=log.exo,terrain=surface(log);
  const [{site}]=ruinsNear({system,body},{lat:12,lon:34},9000,terrain);
  const where=travel(site,0,35,terrain.radius);
  Object.assign(e,{lat:where.lat,lon:where.lon,heading:rangeTo(where,site,terrain.radius).bearing,
    floor:terrain.sample(where),ship:{...travel(site,0,60,terrain.radius),heading:0}});
  assert.equal(exoCommand(log,'bore'),false);
  assert.match(log.interstellar.warning,/Vestiges au-dessus/);
  assert.equal(log.exoGalleries,undefined);
  e.heading=0;
  e.ship={...travel(where,Math.PI/2,36,terrain.radius),heading:0};
  const city={...travel(where,0,310,terrain.radius),radius:300};
  assert.equal(excavateGallery(log,{...terrain,cityAt:()=>({city,distance:307})},false),false);
  assert.match(log.interstellar.warning,/cité/);
  assert.equal(log.exoGalleries,undefined);
  assert.ok(exoCommand(log,'bore'),log.interstellar.warning);
});

test('direct calls to the subterranean tool leave Earth untouched',()=>{
  const log=visit(),terrain=surface(log);
  log.exo.body='earth';
  const before=clone(log.exo);
  for(const action of [undefined,'carve','collapse']){
    assert.equal(excavateGallery(log,terrain,false,action),false);
    assert.deepEqual(log.exo,before);
    assert.equal(log.exoGalleries,undefined);
  }
});

test('both sloped forks support an underground reload and a walk back to the ship',()=>{
  for(const sign of [-1,1]){
    let log=visit();
    assert.ok(exoCommand(log,'bore'));walk(log,7);
    assert.ok(exoCommand(log,'carve'));walk(log,.7);
    const start=passage(log);
    exoLook(log.exo,Math.PI/2,sign*.8);
    assert.ok(exoCommand(log,'carve'));
    walk(log,1.2);
    log=clone(log);
    assert.ok(validExo(log));
    const at=passage(log);
    assert.ok(at.t>4&&sign*(at.floor-start.floor)>=.49);
    walk(log,-1.2);
    exoLook(log.exo,-Math.PI/2,0);
    walk(log,-10);
    assert.equal(log.exo.underground,undefined);
    assert.ok(exoCommand(log,'interact'));
    assert.ok(validExo(clone(log)));
  }
});

test('percement vers le haut, sauvegarde sous le raccord et traversée des deux rampes',()=>{
  let log=visit();
  assert.ok(exoCommand(log,'bore'));
  walk(log,8);
  log.exo.pitch=1;
  assert.ok(exoCommand(log,'bore'),log.interstellar.warning);
  assert.deepEqual(log.exoGalleries.map(g=>g.link),[1,0]);
  assert.ok(validExo(clone(log)));
  log.exo.pitch=0;
  walk(log,1.8);
  assert.ok(passage(log)?.local.junction);
  assert.ok(log.exo.underground);
  assert.equal(surface(log).passage(log.exo,false),null);
  log=clone(log);
  assert.ok(validExo(log));
  assert.equal(exoCommand(log,'carve'),false);
  for(const change of [g=>delete g.link,g=>g.link=1,g=>g.heading+=.75,g=>g.body='earth']){
    const bad=clone(log);
    change(bad.exoGalleries[1]);
    assert.equal(validExo(bad),false);
  }
  walk(log,7.2);
  const end=log.exoGalleries[1],r=surface(log).radius;
  assert.ok(!log.exo.underground);
  assert.ok(rangeTo(log.exo,end,r).distance<8);
  walk(log,-14);
  assert.ok(!log.exo.underground);
  assert.ok(rangeTo(log.exo,log.exoGalleries[0],r).distance<9);
  assert.ok(validExo(clone(log)));
});

test('deux fronts décalés partagent le même passage sans mur, trou ni double rendu',t=>{
  const a={...gallery(),link:1},b={...gallery(),x:3,z:-48,heading:Math.PI+.09,link:0};
  a.junction=joinArches(a,b,true);
  b.junction=joinArches(b,a,false);
  assert.ok(a.junction&&b.junction);
  const groups=[a,b].map(g=>buildGallery(g,()=>0));
  let bytes=0;
  for(const root of groups){
    assert.equal(root.children.length,2);
    for(const mesh of root.children)for(const attr of Object.values(mesh.geometry.attributes)){
      assert.ok(attr.array.every(Number.isFinite));
      bytes+=attr.array.byteLength;
    }
  }
  t.diagnostic('Deux galeries reliées, quatre maillages, '+bytes+' octets de sommets, normales et couleurs');
  const ray=new Raycaster(new Vector3(0,-DEPTH+1.6,-17),new Vector3(0,0,-1),0,8);
  assert.equal(ray.intersectObjects(groups,true).length,0);
  for(let i=1;i<32;i++)for(const t of [-1.7,0,1.7]){
    const p=bridgePoint(a,i/32,t),q=galleryWorld(a,p.d,p.t);
    const left=gallerySample(a,q.x,q.z,true),right=gallerySample(b,q.x,q.z,true);
    assert.ok(left.underground&&right.underground);
    assert.ok(Math.abs(left.t+right.t)<.001);
    assert.equal(gallerySample(a,q.x,q.z,false).underground,false);
  }
  for(const root of groups)releaseGallery(root);
  for(const change of [{heading:.2},{x:11},{z:-69},{blocked:true}]){
    assert.equal(joinArches(a,{...b,...change},true),undefined);
  }
});

test('Nivalis · embranchement praticable, signalisation et éboulement du raccord après reprise',()=>{
  let log=visit();
  assert.ok(exoCommand(log,'bore'));
  walk(log,8);
  log.exo.pitch=1;
  assert.ok(exoCommand(log,'bore'));
  log.exo.pitch=0;
  const initial=clone(log),site=log.exoGalleries[0];
  const r=surface(log).radius;
  const place=(d,yaw=0)=>{
    const p=travel(site,site.heading,d,r);
    const bearing=site.heading+p.turn+yaw;
    Object.assign(log.exo,{lat:p.lat,lon:p.lon,heading:Math.atan2(Math.sin(bearing),Math.cos(bearing)),
      floor:surface(log).sample(p)-DEPTH,underground:true});
  };
  place(15.5,Math.PI/2);
  assert.ok(exoCommand(log,'bore'),log.interstellar.warning);
  assert.deepEqual(log.exoGalleries[0].wings,[1]);
  assert.ok(validExo(clone(log)));
  const g=passage(log).local,root=buildGallery(g,()=>0);
  assert.equal(root.children.length,2);
  const side=new Raycaster(new Vector3(0,-DEPTH+1.6,-15.5),new Vector3(1,0,0),0,8);
  const axis=galleryWorld(g,15.5,0);
  side.ray.origin.set(axis.x,-DEPTH+1.6,axis.z);
  side.ray.direction.set(Math.cos(g.heading),0,Math.sin(g.heading));
  assert.equal(side.intersectObject(root,true).length,0);
  releaseGallery(root);
  walk(log,2);
  assert.ok(passage(log)?.underground&&passage(log).t>6);
  assert.ok(validExo(clone(log)));
  log=clone(log);
  walk(log,2);
  assert.ok(passage(log)?.open&&surface(log).openAt(log.exo));
  walk(log,3.8);
  assert.ok(!log.exo.underground&&!passage(log));
  walk(log,-7.8);
  assert.ok(log.exo.underground);
  assert.ok(validExo(clone(log)));
  place(17);
  assert.ok(exoCommand(log,'collapse'));
  assert.ok(validExo(clone(log)));
  assert.deepEqual(log.exoGalleries.map(q=>q.slide),[1,3]);
  const collapsed=clone(log);
  walk(log,3);
  assert.ok(passage(log).d<20.1&&passage(log).d>19);
  assert.ok(validExo(clone(log)));
  assert.equal(exoCommand(log,'collapse'),false);
  log=clone(collapsed);
  place(25,Math.PI);
  assert.ok(exoCommand(log,'dig'));
  assert.ok(!log.exoGalleries.some(q=>q.slide));
  assert.deepEqual(log.exoGalleries[0].wings,[1]);
  walk(log,2.4);
  assert.ok(passage(log).d<17);
  for(const change of [q=>q.slide=0,q=>delete q.slide,q=>q.wings=[1,1],q=>q.wings=[0],q=>q.wings=[2]]){
    const bad=clone(collapsed);
    change(bad.exoGalleries[0]);
    assert.equal(validExo(bad),false);
  }
  log=initial;
  place(23.5);
  assert.ok(exoCommand(log,'collapse'));
  assert.equal(log.exoGalleries[0].slide,3);
  assert.ok(validExo(log));
});

test('plafond de seize accès avec raccord polaire obstrué, quatre maillages et seize découpes',t=>{
  const log=visit(),b=starLanding(log.interstellar),r=b.radius;
  const wings=Array.from({length:6},(_,i)=>[i+1,-1-i]).flat();
  const a={system:log.interstellar.systemId,body:b.id,lat:89.9998,lon:179.99998,heading:0,sections:6,blocked:false,link:1,wings,slide:2};
  const end=travel(a,a.heading,117,r),heading=end.turn+Math.PI;
  const z={...a,lat:end.lat,lon:end.lon,heading:Math.atan2(Math.sin(heading),Math.cos(heading)),link:0,wings:[1,-1]};
  log.exoGalleries=[a,z];
  assert.ok(validExo(clone(log)));
  const gs=surface(log).passages.map(q=>q.local);
  const mat=new MeshLambertMaterial();
  const shader={vertexShader:'void main(){ }',fragmentShader:'void main() { }',uniforms:{}};
  const apertures=galleryOpenings(mat);
  apertures(gs);
  mat.onBeforeCompile(shader);
  assert.equal(shader.uniforms.galleryCount.value,16);
  assert.throws(()=>apertures([...gs,gallery()]),RangeError);
  const roots=gs.map(g=>buildGallery(g,()=>0));
  let bytes=0;
  for(const root of roots){
    assert.equal(root.children.length,2);
    for(const mesh of root.children)for(const attr of Object.values(mesh.geometry.attributes)){
      assert.ok(attr.array.every(Number.isFinite));
      bytes+=attr.array.byteLength;
    }
  }
  t.diagnostic('Seize accès sur deux galeries de six sections avec éboulement, quatre maillages, '+bytes+' octets d’attributs');
  assert.ok(bytes<8*1024*1024);
  for(const root of roots)releaseGallery(root);
  mat.dispose();
  z.wings.push(2);
  assert.equal(validExo(clone(log)),false);
});

test('Nivalis · double liaison, passage en tangentes obliques et détour après un éboulement',()=>{
  let log=visit();
  assert.ok(exoCommand(log,'bore'));walk(log,8);log.exo.pitch=1;
  assert.ok(exoCommand(log,'bore'));log.exo.pitch=0;
  const r=surface(log).radius,axis=log.exoGalleries[0];
  const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const neighbour=travel(axis,axis.heading+Math.PI/2,24,r);
  const mid={...axis,lat:neighbour.lat,lon:neighbour.lon,heading:turn(axis.heading+neighbour.turn+.055),link:3};
  const end=travel(mid,mid.heading,47,r);
  log.exoGalleries.push(mid,{...mid,lat:end.lat,lon:end.lon,heading:turn(mid.heading+end.turn+Math.PI),link:2});
  assert.ok(validExo(clone(log)));
  const place=(d,yaw)=>{
    const p=travel(axis,axis.heading,d,r);
    Object.assign(log.exo,{lat:p.lat,lon:p.lon,heading:turn(axis.heading+p.turn+yaw),floor:surface(log).sample(p)-DEPTH,underground:true});
  };
  for(const d of [15.5,31.5]){
    place(d,Math.PI/2);
    assert.ok(exoCommand(log,'carve'),log.interstellar.warning);
    const old=clone(log.exoGalleries);
    assert.ok(!exoCommand(log,'carve'));
    assert.deepEqual(old,clone(log.exoGalleries));
    assert.ok(validExo(clone(log)));
  }
  assert.equal(passage(log).local.junction.loops,1);
  const list=log.exoGalleries;
  for(const change of [q=>delete q.ties,q=>q.ties[0][1]=1,q=>q.ties[0][2]*=-1,q=>q.ties[0].push(0)]){
    const bad=clone(log);
    change(bad.exoGalleries[0]);assert.ok(!validExo(bad));
  }
  place(17,0);
  // One marked resident above the arch must survive the edit in place.
  const animals=log.biosphere.regions.flatMap(q=>q.animals).sort((a,b)=>rangeTo(log.exo,a,r).distance-rangeTo(log.exo,b,r).distance);
  const witness=animals[0],above={lat:log.exo.lat,lon:log.exo.lon};
  Object.assign(witness,above);
  assert.ok(validBiosphere(clone(log.biosphere)));
  assert.ok(exoCommand(log,'collapse'));
  assert.ok(validBiosphere(clone(log.biosphere)));
  assert.ok(log.biosphere.regions.some(q=>q.evacuations>0));
  assert.equal(witness.activity,'flee');
  assert.equal(rangeTo(above,witness,r).distance,0);
  assert.ok(rangeTo(above,witness.home,r).distance>84);
  assert.ok(validExo(clone(log)));
  assert.equal(passage(log).local.junction.loops,0);
  const ground=surface(log);
  function traverse(i,j){
    const from=list[i],to=list[j];
    const p=travel(from,from.heading,15.5,r),q=travel(to,to.heading,15.5,r);
    const {distance,bearing}=rangeTo(p,q,r);
    let at=p;
    for(let k=1;k<=180;k++){
      const target=travel(p,bearing,distance*k/180,r),step=ground.step(at,target,true);
      assert.ok(step.allowed&&step.underground,'couloir '+k);
      assert.ok(Math.abs(step.height-ground.sample(target)+DEPTH)<.001);
      assert.ok(!ground.openAt(target));
      if(k===90){
        Object.assign(log.exo,{lat:target.lat,lon:target.lon,floor:step.height});
        log=clone(log);assert.ok(validExo(log));
        assert.ok(!ground.step(target,travel(target,bearing+Math.PI/2,2.3,r),true).allowed);
      }
      at=target;
    }
  }
  traverse(0,2);traverse(2,3);traverse(3,1);
  place(25,Math.PI);
  assert.ok(exoCommand(log,'dig'));
  assert.ok(validExo(clone(log)));assert.equal(passage(log).local.junction.loops,1);
  const origin=surface(log).passages[0].local,root=buildGallery(origin,()=>0);
  const start=galleryWorld(origin,15.5,0);
  const ray=new Raycaster(new Vector3(start.x,-DEPTH+1.6,start.z),new Vector3(Math.cos(origin.heading),0,Math.sin(origin.heading)),0,15);
  assert.equal(ray.intersectObject(root,true).length,0);
  releaseGallery(root);
});
