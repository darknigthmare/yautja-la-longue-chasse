import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync,stop} from 'esbuild';
import {createRequire} from 'node:module';
const built=buildSync({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`export * from './app/game/systems/homeworldCanopyFlightV262';export * from './app/game/systems/homeworldOpenWorldV225';export {terrainDetailsInCellV231} from './app/game/systems/homeworldTerrainV231';`},bundle:true,format:'cjs',platform:'node',write:false});
stop();const mod={exports:{}};new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));const W=mod.exports;
const versions={worldVersion:231,explorationVersion:232,roadNetworkVersion:237,traversalMobilityVersion:238,instancesVersion:241,canopyCarryVersion:262,canopyCarryBackBlockedV262:false,canopyFlightVersion:262,rulesVersion:2};
const idle={throttle:0,steer:0,brake:false,boost:false,interact:false};
const setup={...versions,companions:[],convoy:null,expeditions:[]};
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(site=W.canopyLaunchSitesV262().find(s=>s.id==='pillar-jungle-district-4-terrasse-launch-v262')){const s=W.createOpenWorldV225('canopy_glider',versions);Object.assign(s,{x:site.x,y:site.y,heading:site.heading,enemies:{},companions:[],patrols:{}});return s;}

test('all 16 launch hints occupy real clear terrace rims with a sufficient physical drop',()=>{
 const sites=W.canopyLaunchSitesV262();assert.equal(sites.length,16);assert.equal(new Set(sites.map(s=>s.id)).size,16);
 for(const site of sites){assert.equal(W.CANOPY_ENVIRONMENT_V262.sample(site).elevation,site.elevation);assert.ok(site.drop>=40);const s=fixture(site);assert.equal(W.canopyLaunchActionV262(s).available,true,site.id);
  const after=W.stepOpenWorldV225(s,{...idle,launchCanopyV262:true}).state;assert.ok(W.canopyAirborneV262(after),site.id);assert.ok(after.canopyFlightV262.altitude>site.elevation);}
});
test('the actual fixed step flies without energy, retains unique ownership and lands; each source state stays immutable',()=>{
 let s=fixture();s.energy=0;let previous=clone(s),events=[];
 let result=W.stepOpenWorldV225(s,{...idle,launchCanopyV262:true});assert.deepEqual(s,previous);s=result.state;events.push(...result.events);
 assert.equal(W.traversalMobilityActionV238(s).available,false);assert.match(W.traversalMobilityActionV238(s).reason,/Atterris/);
 previous=clone(s);result=W.stepOpenWorldV225(s,{...idle,toggleMobility:true,interact:true,toggleCanopyCarryV262:true});assert.deepEqual(s,previous);s=result.state;
 assert.equal(s.mode,'vehicle');assert.equal(s.mobilityV238.parked,null);assert.equal(s.canopyCarryV262.carried,null);
 let ticks=0;while(W.canopyAirborneV262(s)&&s.condition>0&&ticks++<2400){result=W.stepOpenWorldV225(s,idle);s=result.state;events.push(...result.events);}
 assert.ok(ticks<2400);assert.equal(s.canopyFlightV262.phase,'grounded');assert.equal(s.energy,0);assert.equal(s.canopyFlightV262.landings,1);assert.equal(s.canopyFlightV262.hardLandings,0);
 assert.ok(s.canopyFlightV262.flightDistance>800);assert.ok(s.canopyFlightV262.currentTicks>=120);assert.ok(s.condition>=75);assert.equal(s.mobilityV238.transportDistance,s.distance);
 assert.ok(events.some(e=>e.type==='mobility'&&e.accepted&&e.text.includes('posé')));
 assert.equal(W.traversalMobilityActionV238(s).available,true,'safe touchdown re-enables F');
 s=W.stepOpenWorldV225(s,{...idle,toggleMobility:true}).state;assert.equal(s.mode,'foot');assert.ok(s.mobilityV238.parked);assert.equal(s.mobilityV238.parked.energy,0);
});
test('a ground raider cannot bite or be rammed by a glider flying above its contact envelope',()=>{
 function elevated(z){const s=W.createOpenWorldV225('canopy_glider',versions);Object.assign(s,{companions:[],patrols:{},enemies:{'pillard#0':{x:s.x,y:s.y+10,hp:110,phase:'attack',t:0,cool:0}},raid:'active'});s.canopyFlightV262={...s.canopyFlightV262,phase:'gliding',altitude:z,groundElevation:0,airspeed:78};return s;}
 const high=W.stepOpenWorldV225(elevated(150),idle).state;assert.equal(high.condition,100);assert.equal(high.enemies['pillard#0'].hp,110);
 const low=W.stepOpenWorldV225(elevated(40),idle).state;assert.ok(low.condition<100,'low flight is still vulnerable to ground contact');
});
test('launch bit belongs only to its opted-in replay and all recording limits remain enforced',()=>{
 assert.equal(W.validTravelSetupV227(setup),true);assert.equal(W.validTravelSetupV227({...setup,canopyFlightVersion:265}),false);
 assert.equal(W.validTravelSetupV227({...setup,roadNetworkVersion:undefined}),false);
 assert.equal(W.validTravelSegmentsV227([[0,0,16384,1]],setup),true);
 assert.equal(W.validTravelSegmentsV227([[0,0,16384,1]],{...setup,canopyFlightVersion:undefined}),false);
 assert.equal(W.validTravelSegmentsV227([[0,0,32768,1]],setup),false);
 assert.equal(W.validTravelSegmentsV227([[0,0,16384,W.OPEN_TRAVEL_MAX_TICKS_V227+1]],setup),false);
 const segments=[];W.encodeTravelInputV227(segments,{...idle,launchCanopyV262:true,toggleCanopyCarryV262:true});assert.equal(segments[0][2],24576);
});
test('full-world input replay reproduces refused flat-ground launches and preserves all flight/resource fields',()=>{
 const segments=[],start={energy:70,condition:90};let live=W.createOpenWorldV225('canopy_glider',{...versions,...start});
 for(let tick=0;tick<90;tick++){const input={...idle,throttle:tick<55?1:0,steer:tick<20?1:0,launchCanopyV262:tick===0||tick===70};W.encodeTravelInputV227(segments,input);live=W.stepOpenWorldV225(live,input).state;}
 assert.equal(W.validTravelSegmentsV227(segments,setup),true);assert.deepEqual(W.replayOpenTravelV227('canopy_glider',start,setup,segments),live);
 assert.equal(live.canopyFlightV262.flights,0);assert.match(live.log,/hauteur/);
});
test('a real flight trajectory reproduces from its fixed exercise seed using only recorded commands',()=>{
 let live=fixture(),replayed=fixture();const commands=[];
 for(let i=0;i<1500;i++){const input={...idle,launchCanopyV262:i===0};W.encodeTravelInputV227(commands,input);live=W.stepOpenWorldV225(live,input).state;}
 for(const [throttle,steer,flags,n] of commands)for(let i=0;i<n;i++)replayed=W.stepOpenWorldV225(replayed,{throttle,steer,brake:!!(flags&1),boost:!!(flags&2),interact:!!(flags&4),launchCanopyV262:!!(flags&16384)}).state;
 assert.deepEqual(replayed,live);assert.equal(live.canopyFlightV262.landings,1);assert.ok(live.canopyFlightV262.currentTicks>=120);
});

await test('wing-only obstacle blocks flight even when the centre and a perpendicular frame clear it',()=>{
 let found=null;const site=W.canopyLaunchSitesV262()[0],cx=Math.floor(site.x/512),cy=Math.floor(site.y/512);
 outer:for(let x=cx-3;x<=cx+3;x++)for(let y=cy-3;y<=cy+3;y++)for(const d of W.terrainDetailsInCellV231(x,y)){
  const p={x:d.x,y:d.y+d.radius+35};
  if(W.canopyAirClearV262(p,400,p,Math.PI/2,0)&&!W.canopyAirClearV262(p,400,p,0,0)){found={id:d.id,p};break outer;}
 }
 assert.ok(found,'A real terrain obstacle intersects a wing while leaving the harness centre clear');
 assert.ok(W.CANOPY_AIRFRAME_V262.minimumWingClearance>29&&W.CANOPY_AIRFRAME_V262.minimumWingClearance<30,'vertical envelope derives from the source mask');
});
