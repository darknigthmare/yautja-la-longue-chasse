import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {mobilitySourceLoader} from './mobility/load-source.mjs';

const load=mobilitySourceLoader();
const tow=load('app/game/systems/mobility/towRigV24.ts');
const course=load('app/game/systems/mobility/course.ts');
const ledger=load('app/game/systems/mobility/ledger.ts');
const catalog=load('app/game/systems/mobility/catalogue.ts');
const V23=load('app/game/systems/mobility/derelictRecoveryV23.ts').DERELICT_RECOVERY_V23;
const V=tow.TOW_RIG_V24;
const PORT=V23.carrierModelId;
const ROUTE=V.route;
const neutral={throttle:0,steer:0,brake:true,boost:false,interact:false};

test('V24 articulated trailer has independent yaw and realistic full-body footprint behind carrier',()=>{
 const pose=tow.towPoseV24(500,500,0,0);
 assert.equal(pose.center.x,500-V.hitchOffset-V.hitchToCenter);
 assert.equal(pose.center.y,500);
 assert.equal(pose.corners.length,4);
 assert(pose.corners.some(p=>p.x<pose.center.x));
 assert(pose.corners.some(p=>p.x>pose.center.x));
 assert(pose.corners.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
 assert.equal(tow.validTowRigV24({heading:0,integrity:100}),true);
 for(const bad of [{heading:0,integrity:101},{heading:4,integrity:100},
   {heading:0,integrity:50,freeChassis:true},null,{}])
   assert.equal(tow.validTowRigV24(bad),false);
 const a={heading:0,integrity:87},b=tow.followTowHeadingV24(a,Math.PI/2,1/60);
 assert(b.heading>0&&b.heading<Math.PI/2,'rig turns gradually rather than teleporting with the truck');
 assert.equal(a.heading,0,'yaw projection remains pure');
 assert(Math.abs(tow.angleDeltaV24(3.1,-3.1))<.2,'heading wraps around PI');
});
test('V24 trailer hits a rock or convoy even while driver centre clears them',()=>{
 const noObstacles={width:1000,height:620,radius:18,obstacles:[]};
 const rock={x:390,y:280,w:130,h:70};
 const layout={...noObstacles,obstacles:[rock]};
 const rig={heading:0,integrity:100};
 assert.equal(tow.towRigCollisionV24(620,314,0,rig,noObstacles),false);
 assert.equal(tow.towRigCollisionV24(620,314,0,rig,layout),true,
   'trailer overlaps obstacle far behind the driver centre');
 assert.equal(tow.towRigCollisionV24(140,140,0,rig,noObstacles),true,
   'hitch cannot cross the yard exterior wall');
 assert.equal(tow.towRigCollisionV24(140,140,-Math.PI/2,
   {heading:-Math.PI/2,integrity:100},noObstacles),false);
 const center=tow.towPoseV24(620,314,0,0).center;
 assert.equal(tow.towRigCollisionV24(620,314,0,rig,noObstacles,[center]),true,
   'traffic also collides with trailer footprint');
 assert.equal(tow.damageTowRigV24(rig,60).integrity<rig.integrity,true);
});
test('native course loads full 150kg vehicle only where the articulated trailer has space',()=>{
 const yard=course.mobilityCourseLayout(ROUTE);
 const good={...course.createMobilityCourse(),x:yard.cargo.x,y:yard.cargo.y,
   heading:-Math.PI/2,checkpoint:2,tick:640,npcTicks:[0,0]};
 assert.equal(course.validMobilityCourse(good,ROUTE),true);
 const loaded=course.stepMobilityCourse(good,{...neutral,interact:true},
   PORT,catalog.emptyMobilityLevels(),ROUTE);
 assert.equal(loaded.cargoKg,V.payloadKg);
 assert.equal(loaded.towV24.integrity,100);
 assert.equal(loaded.towV24.heading,-Math.PI/2);
 assert.equal(course.validMobilityCourse(loaded,ROUTE),true);
 const forgedBeforeHitch={...good,towV24:{heading:good.heading,integrity:100}};
 assert.equal(course.validMobilityCourse(forgedBeforeHitch,ROUTE),false,
   'attelage cannot be registered before picking up 150kg at the proper checkpoint');
 const forgedAfterPick={...loaded,cargoKg:0,cargoDelivered:false};
 assert.equal(course.validMobilityCourse(forgedAfterPick,ROUTE),false,
   'cannot silently delete physical cargo while keeping its trailer receipt');
 assert.equal(course.validMobilityCourse(loaded,'trophy-convoy'),false,
   'physical tow proof cannot be imported into a different route');
 const impossible={...good,heading:0};
 assert.equal(tow.towRigCollisionV24(impossible.x,impossible.y,0,
   {heading:0,integrity:100},yard),true);
 const refused=course.stepMobilityCourse(impossible,{...neutral,interact:true},
   PORT,catalog.emptyMobilityLevels(),ROUTE);
 assert.equal(refused.cargoKg,0,'cannot hitch a long derelict across the boundary wall');
 assert.equal(refused.towV24,undefined);
});
test('V24 physical 2-body collision stops truck and damages separate trailer integrity',()=>{
 const base={...course.createMobilityCourse(),x:690,y:490,heading:-Math.PI/2,
  speed:60,checkpoint:2,cargoKg:150,tick:850,npcTicks:[0,0],
  towV24:{heading:-Math.PI/2,integrity:100}};
 assert.equal(course.validMobilityCourse(base,ROUTE),true);
 const withWall=course.stepMobilityCourse(base,{
   throttle:1,steer:0,brake:false,boost:false,interact:false,
 },PORT,catalog.emptyMobilityLevels(),ROUTE);
 assert.equal(withWall.speed,0,'boundary contact blocks carrier locomotion');
 assert.equal(withWall.distance,base.distance,'blocked rig cannot log fake progress');
 assert(withWall.towV24.integrity<100,'physical trailer has independent damage');
 assert.equal(withWall.impacts,base.impacts+1);
 assert(withWall.condition<base.condition,'carrier also absorbs a realistic contact');
 assert.equal(course.validMobilityCourse(withWall,ROUTE),true);
});
test('V24 a dangerously broken trailer cannot yield a mission-success proof at depot',()=>{
 const completed={...course.createMobilityCourse(),x:140,y:490,heading:Math.PI,
   checkpoint:3,cargoKg:0,cargoDelivered:true,tick:1100,npcTicks:[0,0],
   towV24:{heading:Math.PI,integrity:V.minimumIntegrity-1}};
 assert.equal(course.validMobilityCourse(completed,ROUTE),true);
 assert.equal(course.mobilityCoursePassed(completed),false,'broken tow cannot certify intact return');
 const safe=structuredClone(completed);safe.towV24.integrity=V.minimumIntegrity;
 assert.equal(course.mobilityCoursePassed(safe),true);
 const oldV23=structuredClone(safe);delete oldV23.towV24;
 assert.equal(course.validMobilityCourse(oldV23,ROUTE),true,'old V23 saves remain readable');
 assert.equal(course.mobilityCoursePassed(oldV23),true,'legacy historical return is unchanged');
});
test('saved owner-bound V23 completed salvage can archive V24 hitch integrity without any ownership grant',()=>{
 const state=ledger.createMobilityLedger('2026-12-08T10:00:00.000Z');
 state.circulationPermit=true;state.spentMarks=540;
 state.owned.push({id:V23.lostModelId,acquiredBy:'purchase',condition:90,energy:90,
   bond:0,upgrades:catalog.emptyMobilityLevels(),distance:0});
 state.owned.push({id:PORT,acquiredBy:'quest',condition:90,energy:90,
   bond:0,upgrades:catalog.emptyMobilityLevels(),distance:0});
 state.trophyHallRefit={trophyId:'real-hunt-witness',marks:120};
 state.revision=5;state.nextRunId=2;state.derelictV23={
   version:1,siteId:V23.siteId,ownerFinding:V23.ownerFinding,
   quartermaster:V23.quartermaster,proofTrophyId:'real-hunt-witness',
   honorAtClearance:150,clearanceRevision:1,
   recovered:{runId:1,ticks:900,distance:1200,impacts:1,finalCondition:72,
     cargoKg:150,recoveredRevision:5,towIntegrityV24:62},
 };
 state.lastReport={runId:1,modelId:PORT,result:'passed',distance:1200,impacts:1,ticks:900};
 assert.equal(ledger.inspectMobilityLedger(state,state.ownerCreatedAt).status,'valid');
 const invalid=structuredClone(state);invalid.derelictV23.recovered.towIntegrityV24=2;
 assert.equal(ledger.inspectMobilityLedger(invalid,state.ownerCreatedAt).status,'invalid-save');
 assert.equal(state.derelictV23.commissioned,undefined,'the proof grants no new chassis');
});
test('screen renders the same independent trailer yaw and integrity as native physics',()=>{
 const ui=readFileSync('app/game/MobilityDrivingYard.tsx','utf8');
 assert.match(ui,/data-articulated-trailer-v24/);
 assert.match(ui,/towPoseV24\(course.x,course.y,course.heading/);
 assert.match(ui,/course\.towV24\?\.heading/);
 assert.match(ui,/course.towV24.integrity/);
 assert.match(ui,/data-derelict-transported-v23/);
 assert.match(ui,/data-articulated-trailer-integrity-v24/);
 assert.match(ui,/data-tow-too-damaged-v24/);
});
