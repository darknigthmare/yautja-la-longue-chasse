import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/simulation';
    export {groundGate} from './app/game/spee/space';
    export {SOLID_IDS,sitePosition,worldSite} from './app/game/spee/worlds';
    export {createTerrain} from './app/game/spee/terrainModel';
    export {createSpeeStore} from './app/game/spee/storage';
    export {VERDANT} from './app/game/spee/geo';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,isSpeeState,act,step,pilotSpace,VERDANT,neutral,siteFor,sitePosition,worldSite,
  groundGate,SOLID_IDS,createTerrain,createSpeeStore,scanReady,rescueBlock,canInteract}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const idle=neutral(),up={...idle,lift:1,sprint:true};
const roundTrip=s=>JSON.parse(JSON.stringify(s));
function check(s,phase){
  assert.equal(s.phase,phase,s.siteId+' entered '+s.phase+' instead of '+phase);
  assert.ok(isSpeeState(s),s.siteId+' rejected in '+phase);
  const copy=roundTrip(s);
  assert.ok(isSpeeState(copy),s.siteId+' rejected after save in '+phase);
  Object.assign(s,copy);
}
function surface(id,lat=12.3456789,lon=179.999998){
  const s=createSpeeState();s.phase='orbit';
  assert.ok(pilotSpace(s,'free',{lat:45,lon:32}));
  s.space.body=id;
  Object.assign(s.space.skiff,{lat,lon,altitude:groundGate(id)+.01,up:-5,east:0,north:0,heading:.35,pitch:-.5});
  const carrier=roundTrip(s.space.carrier);
  check(s,'space');step(s,idle);check(s,'flight');
  assert.equal(s.location,id);
  assert.equal(s.siteId,worldSite(id,s.space.skiff.lat,s.space.skiff.lon).id);
  assert.equal(s.space.order,'manual');
  assert.equal(s.vertical,-5);
  const fix=sitePosition(siteFor(s),s.ship);
  assert.ok(Math.abs(fix.lat-lat)<1e-8);
  assert.ok(Math.abs(fix.lon-lon)<1e-8||Math.abs(lat)===90);
  assert.ok(Math.abs(fix.altitude-groundGate(id))<1e-6);
  const m=createTerrain(siteFor(s));
  function press(action,phase){
    act(s,action,m);check(s,phase);
  }
  function next(phase,c=idle){
    const from=s.phase;
    for(let n=0;n<12000&&s.phase===from;n++)step(s,c,m);
    check(s,phase);
  }
  function guide(){
    press('guide','foot');
    for(let i=0;i<2400&&s.auto;i++)step(s,idle,m);
    assert.ok(!s.auto);
    for(let i=0;i<60;i++)step(s,idle,m);
    assert.ok(canInteract(s,m));
  }
  return {s,m,carrier,press,next,guide};
}
for(const id of SOLID_IDS){
  test(id+' · manual local entry, touchdown, powered takeoff and return to the same body',()=>{
    const {s,carrier,press,next}=surface(id);
    press('interact','landing');next('landed');
    const receipt=s.siteId+'/withdraw';
    next('flight',up);next('space',up);
    assert.equal(s.space.body,id);assert.deepEqual(s.space.carrier,carrier);
    assert.ok(s.space.skiff.up>0&&s.space.skiff.altitude>=groundGate(id));
    assert.deepEqual(s.reports,[receipt]);assert.equal(s.siteId,VERDANT.id);
    assert.equal(s.location,'earth');assert.equal(s.samples,0);
    step(s,up);check(s,'space');assert.ok(s.space.skiff.altitude>groundGate(id));
  });
}
test('Mars · collect three samples, resume on foot and board before depositing the survey in orbit',async()=>{
  const {s,m,press,next,guide}=surface('mars',-14.125,46.6);
  const site=s.siteId,store=createSpeeStore('remote');
  press('interact','landing');next('landed');press('interact','disembark');next('foot');
  for(let i=1;i<=3;i++){
    guide();assert.ok(scanReady(s,m));press('interact','foot');assert.equal(s.samples,i);
    const save=await store.previewImport(await store.exportSave(s));
    assert.deepEqual(save.state,s);Object.assign(s,save.state);
  }
  guide();press('interact','board');next('landed');
  assert.deepEqual(s.reports,[]);
  press('interact','flight');next('space',up);
  assert.deepEqual(s.reports,[site+'/survey']);
  assert.ok(!s.observed&&!s.visited&&s.mask);
});
test('Lunar EVA · cancel recall, call again and return to manual flight with partial credit',()=>{
  const {s,m,press,next,guide}=surface('moon',3,-86);
  const site=s.siteId;
  press('interact','landing');next('landed');press('interact','disembark');next('foot');
  guide();press('interact','foot');
  assert.equal(rescueBlock(s,m),null);
  press('recall','recall');
  for(let i=0;i<45;i++)step(s,idle,m);
  press('back','recall');next('foot');
  press('recall','recall');next('winch');next('flight');
  assert.deepEqual(s.reports,[]);
  next('space',up);assert.deepEqual(s.reports,[site+'/partial1']);
});
test('Landing can be interrupted, local X brakes, movement updates the departure coordinates',()=>{
  for(const lat of [-90,0,90]){
    const {s,m,carrier,press,next}=surface('deimos',lat,59);
    press('interact','landing');
    for(let i=0;i<80;i++)step(s,idle,m);
    press('back','flight');assert.equal(s.vertical,0);
    for(let i=0;i<180;i++)step(s,{...idle,forward:1,right:1},m);
    press('back','flight');assert.equal(Math.hypot(s.vx,s.vz,s.vertical),0);
    const fix=sitePosition(m.site,{...s.ship,y:groundGate('deimos')});
    next('space',up);
    const h=s.space.skiff;
    assert.ok(Math.abs(h.lat-fix.lat)<1e-8&&Math.abs(h.lon-fix.lon)<1e-8);
    assert.ok(Math.abs(h.altitude-fix.altitude)<1e-7);
    assert.deepEqual(s.reports,[]);assert.deepEqual(s.space.carrier,carrier);
  }
});
test('A remote site cannot be paired with another orbit, an activity in progress or a terrestrial sortie',()=>{
  const {s,press,next}=surface('mars');
  for(const phase of ['orbit','transfer','ascent','hangar','docking','cockpit'])assert.ok(!isSpeeState({...s,phase}));
  for(const patch of [{body:'moon'},{order:'surface'},{pulse:true},{target:{lat:1,lon:1}},
    {skiff:undefined},{skiff:{...s.space.skiff,lon:50}},{skiff:{...s.space.skiff,altitude:10000}}]){
    assert.ok(!isSpeeState({...s,space:{...s.space,...patch}}));
  }
  assert.ok(!isSpeeState({...s,sortie:{}}));
  assert.ok(!isSpeeState({...s,ship:{...s.ship,y:10000}}));
  press('interact','landing');next('landed');press('back','flight');next('space',up);
});
test('A request to land while climbing near the boundary stays in the local save domain',()=>{
  const {s,m,press,next}=surface('mars');
  const ceiling=groundGate('mars');
  for(let n=0;n<240;n++)step(s,{...idle,lift:-1,sprint:true},m);
  assert.ok(s.ship.y<ceiling-80);
  for(let n=0;n<480&&s.ship.y<ceiling-3;n++)step(s,up,m);
  assert.ok(s.vertical>40&&s.ship.y>ceiling-4);
  press('interact','landing');
  for(let n=0;n<120;n++){
    step(s,idle,m);
    assert.ok(s.ship.y<=ceiling&&isSpeeState(s));
  }
  next('landed');next('flight',up);next('space',up);
});
