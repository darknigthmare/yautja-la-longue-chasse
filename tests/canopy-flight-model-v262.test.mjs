import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
const loadedModel = { exports: {} };
new Function('module','exports','require',buildSync({entryPoints:['app/game/systems/homeworldCanopyFlightModelV262.ts'],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text)(loadedModel,loadedModel.exports,createRequire(import.meta.url));
const F=loadedModel.exports;
const idle={throttle:0,steer:0,brake:false,boost:false,interact:false};
const sample=p=>({elevation:p.x<=40?128:0,traction:1,damage:0,blocked:false,surface:'rock',featureId:null,districtId:null});
const env={sample,clear:()=>true,landable:()=>true,current:()=>null};
const fresh=()=>({worldVersion:231,roadNetworkVersion:237,traversalMobilityVersion:238,canopyFlightVersion:262,canopyFlightV262:F.createCanopyFlightV262(),modelId:'canopy_glider',isMount:false,mode:'vehicle',x:10,y:100,heading:0,speed:0,tick:0,energy:0,heat:60,overheated:false,health:100,condition:100,distance:0,impacts:0,hitCooldown:0,convoy:null,mobilityV238:{parked:null,transportDistance:0},log:''});
function step(s,input=idle,e=env){const events=[];const handled=F.stepCanopyFlightV262(s,input,events,e);s.tick++;return {handled,events};}
function air(altitude=300){const s=fresh();s.x=100;s.canopyFlightV262={...s.canopyFlightV262,phase:'gliding',altitude,airspeed:78};return s;}

test('launch uses actual drop, clear trajectory, ownership and opened wings; no flat-ground takeoff',()=>{
 const s=fresh();assert.equal(F.canopyLaunchActionV262(s,env).available,true);
 assert.equal(F.canopyLaunchActionV262({...s,x:100},env).available,false);
 assert.equal(F.canopyLaunchActionV262({...s,heading:Math.PI},env).available,false);
 assert.equal(F.canopyLaunchActionV262(s,{...env,clear:()=>false}).available,false);
 for(const extra of [{mode:'foot'},{condition:0},{health:0},{convoy:{loaded:true,delivered:false}},{mobilityV238:{parked:{}}},{canopyCarryV262:{carried:{}}},{canopyCarryV262:{gesture:{}}}])assert.equal(F.canopyLaunchActionV262({...s,...extra},env).available,false);
 s.canopyFlightV262.mountedTicks=47;assert.match(F.canopyLaunchActionV262(s,env).reason,/déployer/);
});
test('launch and a complete safe glide consume no energy, move in altitude, and settle exactly once',()=>{
 const s=fresh();const startEnergy=s.energy;
 assert.equal(step(s,{...idle,launchCanopyV262:true}).handled,true);
 assert.equal(F.canopyAirborneV262(s),true);assert.ok(s.canopyFlightV262.altitude>128);
 let ticks=0;while(F.canopyAirborneV262(s)&&ticks++<2400)step(s);
 assert.ok(ticks<2400);assert.equal(s.canopyFlightV262.phase,'grounded');assert.equal(s.canopyFlightV262.altitude,0);
 assert.ok(s.x>1000);assert.ok(s.distance>1000);assert.equal(s.energy,startEnergy);assert.equal(s.condition,100);
 assert.equal(s.canopyFlightV262.landings,1);assert.equal(s.canopyFlightV262.hardLandings,0);assert.equal(s.mobilityV238.transportDistance,s.distance);
 assert.equal(step(s).handled,false);assert.equal(s.canopyFlightV262.landings,1);
});
test('held launch cannot trigger another flight; descent and remount need a full wing transition',()=>{
 const s=fresh();step(s,{...idle,launchCanopyV262:true});
 while(F.canopyAirborneV262(s))step(s,{...idle,launchCanopyV262:true});
 Object.assign(s,{x:10,heading:0});step(s,{...idle,launchCanopyV262:true});assert.equal(s.canopyFlightV262.flights,1);
 step(s);step(s,{...idle,launchCanopyV262:true});assert.equal(s.canopyFlightV262.flights,2);
 const foot=fresh();foot.mode='foot';step(foot);assert.equal(foot.canopyFlightV262.mountedTicks,0);
 foot.mode='vehicle';for(let i=0;i<47;i++)step(foot);assert.equal(F.canopyLaunchActionV262(foot,env).available,false);
 step(foot);assert.equal(F.canopyLaunchActionV262(foot,env).available,true);
});
test('braking can stall; a controlled dive restores airspeed while paying altitude',()=>{
 const s=air(400);for(let i=0;i<170;i++)step(s,{...idle,brake:true});
 assert.equal(s.canopyFlightV262.phase,'stalled');assert.ok(s.canopyFlightV262.verticalSpeed<-20);
 const height=s.canopyFlightV262.altitude;for(let i=0;i<75;i++)step(s,{...idle,throttle:1});
 assert.equal(s.canopyFlightV262.phase,'gliding');assert.ok(s.canopyFlightV262.airspeed>36);assert.ok(s.canopyFlightV262.altitude<height);
});
test('steering banks the complete glider and costs height; releasing levels it',()=>{
 const turn=air(),straight=air();for(let i=0;i<90;i++){step(turn,{...idle,steer:1});step(straight);}
 assert.ok(turn.heading>1);assert.ok(turn.canopyFlightV262.bank>.4);assert.ok(turn.canopyFlightV262.altitude<straight.canopyFlightV262.altitude);
 for(let i=0;i<30;i++)step(turn);assert.equal(turn.canopyFlightV262.bank,0);
});
test('an environmental current adds lift but boost never creates propulsion',()=>{
 const up=air(150),normal=air(150),boost=air(150);
 for(let i=0;i<180;i++){step(up,idle,{...env,current:()=>({id:'authored-current',lift:12})});step(normal);step(boost,{...idle,boost:true});}
 assert.ok(up.canopyFlightV262.altitude>150);assert.ok(up.canopyFlightV262.altitude>normal.canopyFlightV262.altitude+25);
 assert.equal(up.canopyFlightV262.currentId,'authored-current');assert.deepEqual(boost,normal);
});
test('solid collisions do not tunnel or teleport the actor; impact cooldown limits wear',()=>{
 const s=air();const start={x:s.x,y:s.y};step(s,idle,{...env,clear:()=>false});
 assert.equal(s.x,start.x);assert.equal(s.y,start.y);assert.ok(s.condition<100);assert.equal(s.impacts,1);assert.ok(F.canopyAirborneV262(s));
 const c=s.condition;for(let i=0;i<20;i++)step(s,idle,{...env,clear:()=>false});assert.equal(s.condition,c);assert.equal(s.impacts,1);
});
test('hard ground landing applies bounded wear; an unlandable floor cannot become a safe parking point',()=>{
 const s=air(.05);s.canopyFlightV262.verticalSpeed=-33;s.canopyFlightV262.airspeed=24;
 step(s,{...idle,brake:true});assert.equal(s.canopyFlightV262.phase,'grounded');assert.equal(s.canopyFlightV262.hardLandings,1);assert.ok(s.condition>=72&&s.condition<100);
 const bad=air(.05);bad.canopyFlightV262.verticalSpeed=-33;step(bad,idle,{...env,landable:()=>false});assert.equal(bad.condition,0);assert.match(bad.log,/hors d’usage/);
});
test('old journeys and other models gain no flight state or action',()=>{
 for(const extra of [{canopyFlightVersion:undefined},{modelId:'clan_hoverbike'},{isMount:true},{worldVersion:225},{roadNetworkVersion:undefined}]){
  const s={...fresh(),...extra};const before=JSON.stringify(s);assert.equal(F.stepCanopyFlightV262(s,{...idle,launchCanopyV262:true},[],env),false);assert.equal(JSON.stringify(s),before);
 }
});
test('recorded control sequence reproduces every flight field and resource',()=>{
 const a=fresh(),b=JSON.parse(JSON.stringify(a));const inputs=[{...idle,launchCanopyV262:true},...Array.from({length:650},(_,i)=>({...idle,steer:i<60?1:i<120?-1:0,throttle:i>200&&i<260?1:0,brake:i>350&&i<390}))];
 for(const input of inputs){step(a,input);step(b,JSON.parse(JSON.stringify(input)));}
 assert.deepEqual(b,a);
});
