import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/simulation';
    export {groundGate} from './app/game/spee/space';
    export {meridianTurn,localGate} from './app/game/spee/remoteFlight';
    export {sitePosition} from './app/game/spee/worlds';
    export {createTerrain} from './app/game/spee/terrainModel';
    export {BODY} from './app/game/spee/solar';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,step,act,neutral,pilotSpace,siteFor,sitePosition,groundGate,meridianTurn,localGate,
  isSpeeState,createTerrain,BODY}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

function start(id,lat,lon,east,north){
  const s=createSpeeState();s.phase='orbit';
  assert.ok(pilotSpace(s,'free',{lat:0,lon:0}));
  s.space.body=id;
  Object.assign(s.space.skiff,{lat,lon,east,north,heading:Math.atan2(east,north),
    altitude:groundGate(id)+.01,pitch:-1.52,up:-1,roll:.37});
  step(s,neutral());
  assert.equal(s.phase,'flight');
  assert.ok(Math.abs(Math.hypot(s.vx,s.vz)-Math.hypot(east,north))<1e-6);
  assert.equal(s.pitch,-1.52);
  assert.ok(isSpeeState(s));
  s.ship.y=461;
  return s;
}

for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
  test(id+' · real velocity, curvature and save continuity far across the antimeridian',()=>{
    const s=start(id,0,179.94,7900,0);
    const cruise={...neutral(),forward:1,sprint:true};
    const initial=sitePosition(siteFor(s),s.ship);
    let m,changes=0,metres=0;
    for(let i=0;i<80;i++){
      if(m?.site.id!==s.siteId){m=createTerrain(siteFor(s));changes++;}
      step(s,cruise,m);
      assert.equal(s.phase,'flight');
      assert.ok(Math.hypot(s.ship.x,s.ship.z)<=192.001);
      metres+=Math.hypot(s.vx,s.vz)/60;
      const snapshot=JSON.parse(JSON.stringify(s));
      assert.ok(isSpeeState(snapshot),'frame '+i);
      Object.assign(s,snapshot);
    }
    const p=sitePosition(siteFor(s),s.ship);
    assert.ok(p.lon< -180+11000*180/Math.PI/BODY[id].radius&&p.lon> -180);
    const distance=(p.lon+360-initial.lon)*Math.PI/180*(BODY[id].radius+461);
    assert.ok(Math.abs(metres-distance)<3,JSON.stringify({distance,metres}));
    assert.ok(metres>10600&&changes>30);
    assert.ok(!isSpeeState({...s,vx:11300,vz:3600}));
    assert.ok(!isSpeeState({...s,vx:'64'}));
  });
  for(const sign of [-1,1])test(id+' · transported heading on crossing the '+(sign>0?'north':'south')+' pole',()=>{
    const s=start(id,sign*89.98,12,0,sign*3600);
    const cruise={...neutral(),forward:1,sprint:true,roll:1};
    let m;
    for(let i=0;i<36;i++){
      if(m?.site.id!==s.siteId)m=createTerrain(siteFor(s));
      step(s,cruise,m);
      assert.ok(isSpeeState(s));
    }
    const site=siteFor(s),fix=sitePosition(site,s.ship);
    const course=s.yaw+meridianTurn(site,fix);
    assert.ok(Math.abs(fix.lon+168)<.00001);
    assert.ok(sign*Math.cos(course)<-.9999);
    assert.ok(s.space.skiff.roll>.8);
    assert.ok(Math.hypot(s.vx,s.vz)>3700);
    const h=s.space.skiff;
    act(s,'back',createTerrain(site));
    assert.equal(s.vx,0);
    const climb={...neutral(),sprint:true,lift:1,roll:1};
    s.ship.y=localGate(s,site)-.001;s.vertical=10;
    step(s,climb,createTerrain(site));
    assert.equal(s.phase,'space');
    assert.ok(isSpeeState(s));
    assert.ok(sign*Math.cos(h.heading)<-.9999&&h.roll>.8);
  });
}
