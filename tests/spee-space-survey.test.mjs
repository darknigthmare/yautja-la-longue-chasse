import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {enuToGeo} from '../app/game/spee/geo.ts';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/spaceSurvey';
    export {helm,newSpace,validSpace,spaceCommand} from './app/game/spee/space';
    export {fieldKit} from './app/game/spee/fieldKit';
    export {SpaceSurveyView} from './app/game/spee/SpaceSurveyView';
    export {PerspectiveCamera} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {surveyCommand,stepSurvey,surveyInfo,surveyPoint,validSpaceSurvey,
  newSpace,helm,validSpace,spaceCommand,fieldKit,SpaceSurveyView,PerspectiveCamera}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

function start(skiff=false,offset=3500){
  const log=newSpace({lat:31,lon:179.999});
  if(skiff){
    const fix=enuToGeo({east:offset,north:0,up:0},log.carrier);
    log.skiff={...log.carrier,...fix};
  }
  return log;
}
function tick(log,frames=1){
  for(let i=0;i<frames;i++)stepSurvey(log,1/60);
  assert.ok(validSpace(log),'Invalid space state · '+JSON.stringify(log));
}
function scan(log){
  surveyCommand(log,'scan');
  assert.equal(surveyInfo(log).phase,'scanning');
  assert.equal(surveyInfo(log).canFire,false);
  surveyCommand(log,'beam');
  tick(log,82);
  assert.equal(surveyInfo(log).phase,'ready');
  assert.equal(surveyInfo(log).aim.id,0);
  assert.equal(surveyInfo(log).canFire,true);
}
function face(log,id){
  const t=surveyInfo(log).objects[id],h=helm(log);
  h.heading+=t.yaw;
  h.pitch+=t.pitch;
  assert.equal(surveyInfo(log).aim.id,id);
  assert.equal(surveyInfo(log).canFire,true);
}
function fire(log,id,credit){
  face(log,id);
  surveyCommand(log,'beam',credit);
  assert.equal(surveyInfo(log).canFire,false);
  surveyCommand(log,'beam');
  tick(log,36);
}

for(const skiff of [false,true]){
  const label=skiff?'skiff':'carrier';
  test(label+' · no unsolicited attack, three real veins, two armed sentries and six credited units',()=>{
    const log=start(skiff);
    tick(log,600);
    assert.equal(log.survey,undefined);
    scan(log);
    tick(log,600);
    assert.equal(log.survey.shield,100);
    assert.equal(log.survey.active,false);
    const credits=[];
    const award=n=>{credits.push(n);return n;};
    fire(log,0,award);
    assert.equal(surveyInfo(log).phase,'defence');
    for(const id of [3,4])for(let i=0;i<2;i++)fire(log,id,award);
    assert.equal(log.survey.active,false);
    for(const id of [0,0,1,1,1,2,2,2])fire(log,id,award);
    assert.deepEqual(credits,[1,2,3]);
    assert.deepEqual(log.survey.hits,[3,3,3,2,2]);
    assert.equal(surveyInfo(log).ore,6);
    assert.equal(surveyInfo(log).phase,'complete');
    surveyCommand(log,'beam');tick(log,120);
    assert.deepEqual(credits,[1,2,3]);
    surveyCommand(log,'leave');
    assert.equal(log.survey,undefined);
  });

  test(label+' · a telegraphed hit can be jammed or evaded, depletion disarms drones and recovers without death',()=>{
    const log=start(skiff);
    scan(log);fire(log,0);
    tick(log,193);
    assert.ok(log.survey.lock);
    surveyCommand(log,'scan');
    assert.equal(log.survey.lock,null);
    assert.equal(log.survey.scanner,9);
    tick(log,145);
    assert.ok(log.survey.lock);
    const h=helm(log);
    Object.assign(h,enuToGeo({east:0,north:120,up:0},h));
    tick(log,96);
    assert.ok(log.survey.impact<0);
    assert.equal(log.survey.shield,100);
    tick(log,240);
    assert.ok(log.survey.impact>0);
    assert.ok(log.survey.shield<100);
    tick(log,240*(skiff?2:3));
    assert.equal(surveyInfo(log).phase,'recovery');
    assert.equal(log.survey.active,false);
    assert.equal(surveyInfo(log).canFire,false);
    tick(log,800);
    assert.equal(log.survey.shield,100);
    assert.equal(log.survey.active,false);
    assert.equal(log.survey.hits[0],1);
  });
}

test('Launch and return corridor remain protected and a course change stops the encounter',()=>{
  const log=start(true,800);
  surveyCommand(log,'scan');
  assert.equal(log.survey,undefined);
  assert.match(log.warning,/Zone protégée/);
  const inward=start(true,1700);
  inward.skiff.heading=-Math.PI/2;
  surveyCommand(inward,'scan');
  assert.equal(inward.survey,undefined);
  assert.match(inward.warning,/Sas/);
  const home=start(true);scan(home);fire(home,0);
  spaceCommand(home,'recall');tick(home);
  assert.equal(home.survey,undefined);
  assert.equal(home.order,'return');
  const boost=start();scan(boost);fire(boost,0);
  spaceCommand(boost,'fast');tick(boost);
  assert.equal(boost.survey,undefined);
  for(const unsafe of [{body:'mars'},{voyage:{}},{boost:true}]){
    const away=Object.assign(start(),unsafe);surveyCommand(away,'scan');
    assert.equal(away.survey,undefined);
  }
  const quick=start();quick.carrier.east=201;
  surveyCommand(quick,'scan');
  assert.equal(quick.survey,undefined);
});

test('Partial deposits preserve the rest in the vein and real fieldKit only receives an impact once',()=>{
  const log=start();scan(log);
  const before=fieldKit().snapshot().ore;
  for(let i=0;i<3;i++)fire(log,0);
  assert.equal(fieldKit().snapshot().ore,before+1);
  tick(log,80);
  assert.equal(fieldKit().snapshot().ore,before+1);
  for(let i=0;i<3;i++)fire(log,2,()=>1);
  assert.equal(log.survey.stock[2],2);
  assert.equal(log.survey.hits[2],2);
  fire(log,2,()=>0);
  assert.equal(log.survey.stock[2],2);
  assert.match(log.warning,/Réserve/);
  fire(log,2,n=>n);
  assert.equal(log.survey.stock[2],0);
  assert.equal(surveyInfo(log).ore,4);
});

test('A saved pulse is deterministic through the date line and malformed state cannot mint ore',()=>{
  const log=start();scan(log);
  surveyCommand(log,'beam');tick(log,3);
  const other=JSON.parse(JSON.stringify(log));
  tick(log,320);tick(other,320);
  assert.deepEqual(log,other);
  assert.ok(surveyPoint(log.survey,0).lon<0);
  for(const patch of [{stock:[1,20,3]},{shield:101},{hits:[2]},{beam:18},{skiff:2},{lock:{lat:0}},{junk:1},{attack:NaN}]){
    assert.equal(validSpaceSurvey({...log.survey,...patch}),false);
  }
  const t=surveyPoint(log.survey,0);
  Object.assign(log.carrier,enuToGeo({east:-200,north:0,up:0},t),{east:100});
  tick(log);
  assert.equal(log.carrier.east,0);
  assert.ok(log.survey.collision>0);
  log.carrier.east=-20;tick(log);
  assert.equal(log.carrier.east,-20);
});

test('The survey render pass restores both camera planes, reuses geometry and disposes resources',()=>{
  const log=start();scan(log);fire(log,0);
  const view=new SpaceSurveyView(),camera=new PerspectiveCamera(65,1.6,.03,567);
  let renders=0;
  const geometries=new Set();
  const renderer={clearDepth(){},render(scene,c){
    renders++;assert.equal(c.far,18000);
    scene.traverse(node=>{if(node.geometry)geometries.add(node.geometry);});
  }};
  view.render(log,renderer,camera);
  const count=geometries.size;
  assert.ok(count>=10);
  view.render(log,renderer,camera);
  assert.equal(geometries.size,count);
  assert.equal(camera.near,.03);assert.equal(camera.far,567);
  surveyCommand(log,'leave');view.render(log,renderer,camera);
  assert.equal(renders,2);
  let released=0;
  for(const g of geometries)g.addEventListener('dispose',()=>released++);
  view.dispose();view.dispose();
  assert.equal(released,count);
});
