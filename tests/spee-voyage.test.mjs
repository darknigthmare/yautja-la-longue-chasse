import test from 'node:test';
import assert from 'node:assert/strict';
import { START_JD as epoch } from '../app/game/spee/physics.ts';
import { BODIES, position } from '../app/game/spee/solar.ts';
import { SOLID_IDS, profile } from '../app/game/spee/worlds.ts';
import { MAX_BANK } from '../app/game/spee/planetFrame.ts';
import {
  newVoyage, fromBody, bodyHelm, earthHelm, voyagelook, stepVoyage,
  voyageCommand, voyageInfo, voyageFrame, setVoyageTarget, validVoyage,
} from '../app/game/spee/voyage.ts';

const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const surface={lat:46.41,lon:6.53,altitude:408000,east:53,north:-22,up:60,heading:1.75,pitch:-.5,roll:.3};
const solids=['earth',...SOLID_IDS];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const near=(a,b,tolerance,context='')=>assert.ok(Math.abs(a-b)<tolerance,context+' '+a+' vs '+b);
const plus=(jd,dt)=>jd+dt/86400;

test('ENU to inertial round trip retains location, attitude and velocity on every solid',()=>{
  assert.equal(solids.length,30);
  for(const id of solids)for(const lat of [-90,-20,53,90]){
    const h={...surface,lat,lon:lat>0?179.99:-179.99,roll:Math.sign(lat)*MAX_BANK,altitude:profile(id).orbit};
    const v=fromBody(h,id,epoch,true),out=bodyHelm(v,id,epoch);
    assert.ok(validVoyage(v),id);
    for(const key of ['heading','roll','pitch','lat','lon'])near(out[key],h[key],1e-5,id+' '+key);
    for(const key of ['altitude','east','north','up'])near(out[key],h[key],.01,id+' '+key);
  }
  for(const dir of [-1,1]){
    const v=newVoyage(surface,epoch,false);
    voyagelook(v,0,0,dir*2.2);
    assert.equal(earthHelm(v,epoch).roll,dir*MAX_BANK);
  }
});

test('manual rotation remains orthogonal and corrupt saved frames are rejected',()=>{
  const v=newVoyage(surface,epoch,false);
  for(let i=0;i<10000;i++)voyagelook(v,.02,-.04,.01);
  assert.ok(validVoyage(v));
  for(const change of [{up:v.forward},{charge:101},{skiff:0},{target:'constructor'},{mode:'jump'},
    {position:{x:1,y:2,z:Infinity}},{extra:1},{velocity:{x:0,y:0,z:1e9}}]){
    assert.equal(validVoyage({...v,...change}),false);
  }
});

test('35 on-axis arrivals reach the orbital gate without premature safety cutoff',()=>{
  assert.equal(BODIES.length,35);
  for(const {id,radius} of BODIES){
    // One unoccluded departure for every destination at the game's epoch.
    const v=newVoyage(surface,epoch,false),centre=position('earth',epoch);
    v.position={...centre,z:centre.z+1e10};
    assert.ok(setVoyageTarget(v,id));
    assert.ok(voyageCommand(v,'jump',epoch),id+' '+v.warning);
    const duration=v.jump.duration;
    stepVoyage(v,idle,duration,epoch);
    const jd=plus(epoch,duration),info=voyageInfo(v,jd);
    assert.match(v.warning,/^Arrivée/,id);
    assert.equal(info.nearest,id);
    near(info.altitude,solids.includes(id)?profile(id).orbit:radius*.22,4,id);
    assert.ok(validVoyage(v),id);
  }
});

test('carrier and skiff complete Earth–Moon–Earth at 60 Hz with one shared charge',()=>{
  for(const skiff of [true,false]){
    const v=newVoyage(surface,epoch,skiff);
    let elapsed=0;
    for(const id of ['moon','earth']){
      const jd=plus(epoch,elapsed),reserve=v.charge;
      assert.ok(setVoyageTarget(v,id));
      const info=voyageInfo(v,jd);
      assert.ok(voyageCommand(v,'jump',jd));
      assert.equal(v.charge,reserve-info.cost);
      assert.equal(earthHelm(v,jd),null);
      let result;
      while(v.jump&&elapsed<12){
        result=stepVoyage(v,idle,1/60,plus(epoch,elapsed));
        elapsed+=1/60;
        assert.ok(validVoyage(v));
      }
      assert.equal(result,id==='earth'?'earth':undefined);
      assert.equal(v.reference,id);
      const h=bodyHelm(v,id,plus(epoch,elapsed));
      near(h.altitude,profile(id).orbit,4,id);
      assert.ok(Math.hypot(h.east,h.north,h.up)<2);
      assert.equal(voyageInfo(v,plus(epoch,elapsed)).canReturn,id==='earth');
    }
    assert.ok(v.charge>=30&&v.charge<51);
  }
});

test('occlusion and charge are checked before engagement and batteries refill in coast',()=>{
  const masked=newVoyage({...surface,lat:0,lon:-160},epoch,false);
  assert.equal(setVoyageTarget(masked,'__proto__'),false);
  assert.equal(voyageCommand(masked,'jump',epoch),false);
  assert.match(masked.warning,/Terre/);
  assert.equal(masked.charge,100);
  const v=newVoyage(surface,epoch,false);
  v.charge=1;
  for(const action of ['jump','boost'])assert.equal(voyageCommand(v,action,epoch),false);
  assert.equal(v.charge,1);
  stepVoyage(v,idle,12,epoch);
  near(v.charge,31,.001);
  assert.ok(voyageCommand(v,'jump',plus(epoch,12)));
});

test('a mid-jump save can resume, abort, steer off course or engage braking',()=>{
  const v=newVoyage(surface,epoch,true);
  const velocity=v.velocity,start=v.position;
  assert.ok(voyageCommand(v,'jump',epoch));
  const half=v.jump.duration/2,jd=plus(epoch,half),charge=v.charge;
  stepVoyage(v,idle,half,epoch);
  near(distance(v.position,start),v.jump.distance/2,1);
  near(voyageInfo(v,jd).progress,.5,1e-6);
  assert.equal(setVoyageTarget(v,'mars'),false);
  assert.equal(validVoyage({...v,jump:{...v.jump,elapsed:51}}),false);
  assert.equal(validVoyage({...v,charge:100}),false);
  const clone=()=>JSON.parse(JSON.stringify(v));
  const abort=clone(),resume=clone(),steer=clone();
  assert.ok(validVoyage(resume));
  assert.ok(voyageCommand(abort,'jump',jd));
  assert.equal(abort.mode,'coast');
  assert.equal(abort.charge,charge);
  assert.deepEqual(abort.position,v.position);
  assert.deepEqual(abort.velocity,velocity);
  stepVoyage(steer,{...idle,right:1,pitch:-.1},half,jd);
  assert.match(steer.warning,/hors trajectoire/);
  stepVoyage(resume,idle,half,jd);
  assert.equal(resume.reference,'moon');
  assert.ok(distance(resume.position,steer.position)>1e6);
  voyageCommand(v,'brake',jd);
  assert.equal(v.mode,'brake');
  assert.equal(v.jump,null);
  assert.deepEqual(v.velocity,velocity);
});

test('the hull holds its height, thrust follows the nose, and an empty drive falls back to cruise',()=>{
  const h={...surface,pitch:1.4,east:0,north:0,up:0};
  const v=newVoyage(h,epoch,true),free=newVoyage(h,epoch,true);
  stepVoyage(free,idle,.5,epoch);
  assert.ok(Math.abs(bodyHelm(free,'earth',plus(epoch,.5)).up)<1);
  stepVoyage(v,{...idle,forward:1},.5,epoch);
  assert.ok(bodyHelm(v,'earth',plus(epoch,.5)).up>30);
  v.charge=3;
  assert.ok(voyageCommand(v,'boost',plus(epoch,.5)));
  stepVoyage(v,idle,2,plus(epoch,.5));
  assert.equal(v.mode,'boost');
  assert.ok(voyageInfo(v,plus(epoch,2.5)).speed>50000);
  assert.ok(validVoyage(JSON.parse(JSON.stringify(v))));
  stepVoyage(v,idle,1,plus(epoch,2.5));
  assert.equal(v.mode,'coast');
  assert.match(v.warning,/Recharge/);
  near(voyageInfo(v,plus(epoch,3.5)).speed,366,40);
  voyageCommand(v,'brake',plus(epoch,3.5));
  stepVoyage(v,idle,3,plus(epoch,3.5));
  assert.ok(voyageInfo(v,plus(epoch,6.5)).speed<100);
  assert.ok(v.charge>0);
});

test('swept relative segment stops a 12,000 km/s flight through Deimos',()=>{
  const v=newVoyage(surface,epoch,true),centre=position('deimos',epoch);
  v.position={...centre,z:centre.z+600000};
  v.velocity={x:0,y:0,z:-12000000};v.forward={x:0,y:0,z:-1};v.up={x:0,y:1,z:0};
  stepVoyage(v,idle,.1,epoch);
  assert.match(v.warning,/Garde/);
  assert.equal(v.reference,'deimos');
  assert.ok(v.position.z>position('deimos',plus(epoch,.1)).z);
  near(bodyHelm(v,'deimos',plus(epoch,.1)).altitude,.6*profile('deimos').orbit+2,1);
});

test('manual return waits until the ship leaves and re-enters local Earth range',()=>{
  const v=newVoyage({...surface,altitude:20000100,up:-4000},epoch,false);
  assert.equal(earthHelm(v,epoch),null);
  assert.equal(stepVoyage(v,idle,.01,epoch),undefined);
  assert.equal(v.leftEarth,true);
  assert.equal(stepVoyage(v,idle,.1,plus(epoch,.01)),'earth');
  assert.equal(v.leftEarth,false);
  assert.equal(stepVoyage(v,idle,.01,plus(epoch,.11)),undefined);
  assert.ok(earthHelm(v,plus(epoch,.12)));
});

test('the carrier is above the local entry floor after a high-speed lunar stop',()=>{
  const v=newVoyage(surface,epoch,false),centre=position('moon',epoch);
  v.position={...centre,z:centre.z+2000000};
  v.velocity={x:0,y:0,z:-40000000};v.forward={x:0,y:0,z:-1};v.up={x:0,y:1,z:0};
  stepVoyage(v,idle,.1,epoch);
  assert.match(v.warning,/Garde/);
  const h=bodyHelm(v,'moon',plus(epoch,.1));
  assert.ok(h.altitude>=profile('moon').orbit*.6);
  assert.ok(Math.hypot(h.east,h.north,h.up)<.1);
});

test('a long-range departure from Earth reaches Eris, then needs to recharge',()=>{
  const v=newVoyage({...surface,lat:43.7,lon:7.42},epoch,false);
  setVoyageTarget(v,'eris');
  const plan=voyageInfo(v,epoch);
  assert.ok(plan.range>1e13&&plan.cost>50&&plan.eta>18);
  assert.ok(voyageCommand(v,'jump',epoch));
  for(let i=0;i<1200&&v.jump;i++)stepVoyage(v,idle,1/60,plus(epoch,i/60));
  assert.equal(v.reference,'eris');
  assert.ok(validVoyage(v));
  const end=plus(epoch,Math.ceil(plan.eta*60)/60);
  near(bodyHelm(v,'eris',end).altitude,profile('eris').orbit,4);
  setVoyageTarget(v,'earth');
  assert.equal(voyageCommand(v,'jump',end),false);
  assert.match(v.warning,/insuffisante/);
});

test('the renderer receives an invertible frame and cockpit aim follows the pilot',()=>{
  const vector={x:123,y:-251,z:458};
  for(const {id} of BODIES){
    const axes=voyageFrame(id,epoch);
    near(distance(axes.toLocal(axes.toWorld(vector)),vector),0,1e-8,id);
  }
  const v=newVoyage(surface,epoch,false);
  const target=position('moon',epoch);
  v.position={...target,z:target.z+1e8};
  v.forward={x:0,y:0,z:-1};
  v.up={x:0,y:1,z:0};
  near(voyageInfo(v,epoch).bearing,0,1e-8);
  near(voyageInfo(v,epoch).pitch,0,1e-8);
  voyagelook(v,.4,0);
  near(voyageInfo(v,epoch).bearing,-.4,1e-8);
  voyagelook(v,-.4,.3);
  near(voyageInfo(v,epoch).pitch,-.3,1e-8);
});
