import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './exoTerrain';
    export {digCount,digDepth,digsOn,digField,editSites,soilImpact} from './digSites';
    export {SoilImpactView} from './SoilImpactView';
    export {openSystem,systemReport} from './systemMemory';
    export {graze,habitatSites} from './ExoHabitat';
    export {ExoGround} from './ExoGround';
    export * from './exoSurface';
    export * from './starflight';
    export {newVoyage} from './voyage';
    export {START_JD} from './physics';
    export {dot,norm,unit,sub} from './starCatalog';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {ExoGround,travel,surfacePoint,rangeTo,makeTerrain,stepExo,exoLook,exoCommand,validExo,validWorks,SoilImpactView,openSystem,systemReport,digCount,digDepth,digsOn,digField,editSites,soilImpact,
  newVoyage,START_JD,newStarflight,starCommand,starTarget,stepStarflight,starLanding}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const clone=o=>JSON.parse(JSON.stringify(o));
function visit(system='system-nivalis',body='planet-nivalis-k'){
  const home=newVoyage({lat:43.72,lon:7.42,heading:1.55,altitude:408000,east:28,north:0,up:0,pitch:.1},START_JD,true);
  const f=newStarflight(home,system);
  const log={interstellar:f};
  assert.equal(exoCommand(log,'land'),false);
  stepStarflight(f,idle,8);
  assert.ok(starTarget(f,body));
  assert.ok(starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(starLanding(f));
  assert.ok(exoCommand(log,'land'));
  assert.ok(validExo(clone(log)));
  return log;
}
function toFoot(log){
  stepExo(log,idle,13);
  assert.equal(log.exo.phase,'flight');
  assert.equal(log.exo.altitude,16);
  assert.ok(exoCommand(log,'interact'));
  assert.equal(log.exo.phase,'landed');
  assert.ok(exoCommand(log,'interact'));
  assert.equal(log.exo.phase,'foot');
  assert.ok(validExo(clone(log)));
}

test('un geste de dix mètres, l’horizon inchangé, la même géométrie et les mêmes hauteurs après retour',t=>{
  const log=visit();toFoot(log);
  const {exo:e,interstellar:f}=log,b=starLanding(f);
  const ground=new ExoGround(null),natural=makeTerrain(b);
  ground.update(e,b,natural,0);
  const before=ground.far.geometry.getAttribute('position').version;
  assert.ok(exoCommand(log,'trench'),f.warning);
  assert.equal(digCount(log.exoDigs),6);assert.equal(log.exoDigs.length,1);
  const terrain=makeTerrain(b,log.exoDigs,f.systemId),impact=soilImpact(e);
  assert.equal(impact.marks.length,6);
  const start=performance.now();
  const chart=ground.update(e,b,terrain,0,impact.marks);
  t.diagnostic('reprise locale · '+(performance.now()-start).toFixed(2)+' ms');
  assert.equal(ground.far.geometry.getAttribute('position').version,before);
  const other=new ExoGround(null);
  other.update(e,b,terrain,0);
  for(const name of ['position','color','normal']){
    const a=ground.mesh.geometry.getAttribute(name),b=other.mesh.geometry.getAttribute(name);
    let error=0;
    for(let i=0;i<a.array.length;i++)error=Math.max(error,Math.abs(a.array[i]-b.array[i]));
    assert.ok(error<.0001,name+' '+error);
  }
  for(const site of impact.marks)assert.ok(Math.abs(natural.sample(site)-terrain.sample(site)-2)<1e-5);
  const debris=new SoilImpactView();
  debris.update(chart,e,impact,f.time+.11,4.4,0xceb297);
  assert.ok(debris.root.visible&&debris.root.children[0].count>0&&debris.root.children[0].count<=96);
  debris.update(chart,e,impact,f.time+3,4.4,0xceb297);
  assert.ok(!debris.root.visible);
  assert.ok(exoCommand(log,'trench')&&exoCommand(log,'trench'));
  assert.equal(exoCommand(log,'trench'),false);
  assert.ok(validExo(clone(log)));
  const stats=systemReport(log).find(s=>s.id===f.systemId);
  assert.equal(stats.digs,6);assert.equal(stats.depth,36);
  const departure=clone(log);
  delete departure.exo;
  assert.ok(openSystem(departure,'sys-bbcc44338812',validWorks));
  assert.ok(openSystem(departure,f.systemId,validWorks));
  assert.deepEqual(departure.exoDigs,log.exoDigs);
  assert.ok(exoCommand(log,'backfill')&&exoCommand(log,'backfill')&&exoCommand(log,'backfill'));
  assert.equal(digCount(log.exoDigs),5);
  assert.equal(digDepth(log.exoDigs[0]),30);
  assert.ok(validExo(clone(log)));
  const bad=clone(log);
  bad.exoDigs[0].samples[0][1]+=40;
  assert.equal(validExo(bad),false);
  for(const sample of [[],[45,181,4],[12,56,-8],[13,15,4,0]]){
    const changed=clone(log);changed.exoDigs[0].samples=[sample];assert.equal(validExo(changed),false);
  }
});

test('la navette, les camps et les accès sont protégés même à l’extrémité opposée du tracé',()=>{
  const log=visit();toFoot(log);
  const e=log.exo,b=starLanding(log.interstellar),site=travel(e,e.heading,18,b.radius);
  assert.equal(exoCommand(log,'trench',undefined,[site]),false);
  assert.match(log.interstellar.warning,/camp/);
  assert.equal(log.exoDigs,undefined);
  exoLook(e,Math.PI,0);assert.equal(exoCommand(log,'trench'),false);exoLook(e,-Math.PI,0);
  assert.ok(exoCommand(log,'trench'));
  assert.equal(exoCommand(log,'bore'),false);assert.match(log.interstellar.warning,/fosse/i);
  assert.equal(log.exoGalleries,undefined);
  assert.equal(editSites([], 'sol','earth',6371000,[site]),undefined);
});

test('4 096 emplacements dans 128 groupes · index spatial au pôle et à la ligne de date',t=>{
  const log=visit(),b=starLanding(log.interstellar),system=log.interstellar.systemId,r=b.radius;
  const list=[];
  for(let n=0;n<128;n++){
    const p={lat:n?24+n*.01:89.99995,lon:179.99998};
    const all=Array.from({length:32},(_,i)=>travel(p,Math.PI/2,1.08*i,r));
    const patch=editSites([],system,b.id,r,all);
    assert.ok(patch&&patch.next.length===1);
    list.push(...patch.next);
  }
  assert.ok(validWorks({exoDigs:list}));
  const holes=digsOn(list,system,b.id);
  assert.equal(holes.length,4096);assert.ok(holes.some(p=>p.lon<0));
  const field=makeTerrain(b,list,system),plain=makeTerrain(b);
  for(let n=0;n<holes.length;n+=39)assert.ok(Math.abs(plain.sample(holes[n])-field.sample(holes[n])-2)<.00001);
  const cut=digField(list,system,b.id,r);
  const start=performance.now();
  for(let i=0;i<100000;i++)assert.equal(cut(r,i*.5,0),0);
  t.diagnostic('100 000 échantillons loin des travaux · '+(performance.now()-start).toFixed(2)+' ms');
  assert.equal(digField(list,system,b.id,r),cut);
  assert.equal(digField(list,system,'earth',r)(r,0,0),0);
});

test('marche en aveugle au pôle · 360°, sans trou et sans remplacement en cours de calcul',()=>{
  const log=visit(),b=starLanding(log.interstellar),g=new ExoGround(null),terrain=makeTerrain(b);
  const from={lat:89.99997,lon:179.99999},position=g.mesh.geometry.getAttribute('position');
  let chart=g.update(from,b,terrain,0);
  const copy=position.array.slice(),horizon=g.far.geometry.getAttribute('position');
  const normal=g.far.geometry.getAttribute('normal');
  for(let i=1;i<=360;i++){
    const p=travel(from,.00001,i*.3,b.radius);
    chart=g.update(p,b,terrain,0);
    if(i===18){
      assert.deepEqual(position.array,copy);
      assert.equal(g.scheduling.started,1);
    }
    assert.ok(rangeTo(surfacePoint(chart.axes.up),p,b.radius).distance<6.01);
  }
  assert.equal(g.scheduling.discarded,0);
  assert.equal(g.scheduling.direct,1);
  assert.ok(g.scheduling.adopted>=17);
  assert.equal(position,g.mesh.geometry.getAttribute('position'));
  assert.ok(horizon.version>=4);
  for(const geo of [g.mesh.geometry,g.far.geometry]){
    const expected=geo.clone();
    expected.computeVertexNormals();
    const actual=geo.getAttribute('normal').array,check=expected.getAttribute('normal').array;
    let err=0;
    for(let i=0;i<actual.length-(geo===g.mesh.geometry?2*176*3:0);i++)err=Math.max(err,Math.abs(actual[i]-check[i]));
    assert.ok(err<.000005,'écart sur la normale '+err);
  }
  assert.equal(normal,g.far.geometry.getAttribute('normal'));
});

test('demi-tour, tranchée sous une future maille et transfert hors zone annulent toute prévision périmée',()=>{
  const log=visit();toFoot(log);
  const {exo:e,interstellar:f}=log,b=starLanding(f),g=new ExoGround(null),terrain=makeTerrain(b),r=b.radius;
  const point=distance=>travel(e,.95,distance,r);
  g.update(e,b,terrain,0);
  for(let i=1;i<=11;i++)g.update(point(.25*i),b,terrain,0);
  assert.equal(g.scheduling.started,1);
  for(let i=10;i>=-10;i--)g.update(point(.25*i),b,terrain,0);
  assert.ok(g.scheduling.discarded>0);
  const patch=editSites([],f.systemId,b.id,r,[point(-6)]);
  const field=makeTerrain(b,patch.next,f.systemId),discarded=g.scheduling.discarded;
  let chart=g.update(point(-2.5),b,field,0,patch.marks);
  assert.equal(g.scheduling.discarded,discarded+1);
  for(let i=26;i<=65;i++)chart=g.update(point(-.1*i),b,field,0);
  assert.equal(chart.terrain,field);
  assert.ok(g.scheduling.adopted>0);
  const centre=surfacePoint(chart.axes.up);
  assert.ok(rangeTo(centre,point(-6),r).distance<.0001);
  assert.ok(Math.abs(g.mesh.geometry.getAttribute('position').getY(0)-field.sample(centre))<.0001);
  assert.ok(g.mesh.geometry.getAttribute('excavated').getX(0)>1.99);
  g.update(point(-8.1),b,field,0);
  const away=g.update(point(-2000),b,terrain,0);
  assert.ok(rangeTo(surfacePoint(away.axes.up),point(-2000),r).distance<.0001);
  assert.equal(g.mesh.geometry.getAttribute('excavated').getX(0),0);
  g.update(point(-1999),b,terrain,0);
  g.update(point(-1998),b,terrain,500);
  assert.equal(g.scheduling.started,g.scheduling.adopted+g.scheduling.discarded);
});
