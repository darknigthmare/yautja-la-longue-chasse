import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

// Production movement, the actual Canvas snapshot writer/decoder and the
// existing archive inspector share one realm. No surrogate checkpoint shape.
const canvasUrl=new URL("../app/game/HuntCanvas.tsx",import.meta.url);
const canvas=await readFile(canvasUrl,"utf8");
const built=await build({stdin:{contents:canvas.replace("export default function HuntCanvas","function HuntCanvas")+`
export {makeGameState,updateHuntInsertionCompanions,persistencePayloadFor,
  deserializeActiveHuntCheckpoint,restoreCheckpoint,beginBoardingDecisionV13,
  boardingDecisionReportV13,beginBoardingReturnV13,stepBoardingNativeReturnV13};
export * from "./systems/shipBoardingDeckNavigationV16";
export * from "./systems/shipBoardingFollowerNavigationV12";
export * from "./systems/shipBoardingCaptivesV10";
export * from "./systems/shipBoardingV1";
export * from "./systems/shipBoardingNativeResumeV14";
export {prepareBoardingReturnV2,resolveBoardingWithdrawalV3} from "./systems/shipBoardingResolutionV2";
export {boardingNativePassengerOnDeckV13} from "./systems/shipBoardingNativeSessionV13";
export * from "./systems/huntInsertion";
export {overlapsSolidPlatform} from "./systems/platformCollision";
export {defaultSave} from "./save";
export const json=text=>JSON.parse(text);
`,resolveDir:fileURLToPath(new URL("../app/game/",import.meta.url)),
  sourcefile:fileURLToPath(canvasUrl),loader:"tsx"},bundle:true,write:false,
  format:"cjs",platform:"node",jsx:"automatic",loader:{".module.css":"empty"},
  external:["react","react/jsx-runtime","react-dom"],logLevel:"silent"});
const mod={exports:{}};
runInNewContext(built.outputFiles[0].text,{module:mod,exports:mod.exports,
  require:createRequire(import.meta.url),TextEncoder,
  document:{hidden:false,hasFocus:()=>true},navigator:{getGamepads:()=>[]}});
const r=mod.exports;
const plain=value=>r.json(JSON.stringify(value));
const comparable=value=>JSON.parse(JSON.stringify(value));
const owner="2026-12-08T15:00:00.016Z";
const contact=plain({tripId:"voyage-v159-4",contactId:"barge-v16",routeId:"route-oseris-cinder",
  atLeg:2,shipClassId:"barge-ecorcheuse",seed:19,direction:"attack",stance:"passant",shipName:"Barge V16"});
const ship=r.createShipBoardingV1({direction:"attack",shipClassId:contact.shipClassId,
  seed:contact.seed,approach:"stealth"});
assert.deepEqual(comparable(ship.errors),[]);
assert.equal(ship.captivesV10.length,1);
const plan=plain({version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]});
const runId=`boarding-v6:${contact.tripId}:${contact.contactId}`;
const player=(center,feet,facing=1)=>({x:center-32,y:feet-120,width:64,height:120,
  velocityX:0,velocityY:0,grounded:true,climbing:false,facing});
const platform=(id,x,y,width,collision="one-way",height=20)=>({id,x,y,width,height,
  collision,material:"metal",routeId:"ground",noiseMultiplier:1,trackPersistence:0});
const ladder=(id,x,y,height)=>({id,kind:"ladder",x,y,width:40,height,
  routeId:"ground",climbSpeedMultiplier:1,staminaPerSecond:0,dismounts:[]});
const world=(overrides={})=>plain({...ship.level.world,width:1400,minY:0,
  spawn:{x:40,y:624},extraction:{x:1300,y:624},platforms:[],climbables:[],hazards:[],covers:[],
  ...overrides});
const threeDecks=()=>world({platforms:[
  platform("middle",260,414,500),platform("upper",620,204,520),
],climbables:[ladder("lower-middle",300,414,210),ladder("middle-upper",660,204,210)]});
const aroundWall=()=>world({platforms:[
  platform("bridge",400,204,720),platform("bulkhead",600,340,80,"solid",284),
],climbables:[ladder("west-ladder",410,204,420),ladder("east-ladder",1060,204,420)]});

function actor(mode,level,center,feet,{id=runId,health}={}){
  let state,body;
  if(mode==="crew"){
    state=r.createHuntInsertion(plan,id,level);
    state.companions[1].order="hold";
    body=state.companions[0];
  }else if(mode==="captive")body=plain({...ship.captivesV10[0],status:"freed"});
  else body=plain({x:0,y:0,width:48,height:94,velocityX:0,velocityY:0,grounded:true,climbing:false});
  Object.assign(body,{x:center-body.width/2,y:feet-body.height});
  if(health!==undefined)body.health=health;
  const keys=Object.keys(body).sort();
  const observed={up:false,down:false,floor:false,feet:new Set(),ladderIds:new Set()};
  return {state,observed,get body(){return body;},
    step(goal,dt,elapsed){
      const before={...body};
      if(mode==="crew")r.stepHuntCompanions(state,{delta:dt,elapsed,player:goal,
        world:level,enemies:[],extracting:false});
      else if(mode==="captive")r.stepBoardingCaptivesV10([body],level,goal,elapsed,dt);
      else body=r.stepBoardingFollowerNavigationV12(body,goal,{...level,minY:level.minY??0},dt,
        {speed:95,followDistance:62,hatchInset:52},false);
      const actualDt=mode==="legacy"?dt:Math.min(.1,dt);
      assert.ok(Math.abs(body.x-before.x)<=400*actualDt+.001,"bounded native horizontal movement");
      assert.ok(Math.abs(body.y-before.y)<=1400*actualDt+.001,"bounded native vertical movement");
      assert.ok(body.x>=0&&body.x+body.width<=level.width);
      assert.ok(body.y+body.height<=level.floorY+.001);
      assert.equal(r.overlapsSolidPlatform(body,level.platforms),false,"every real body clears solids");
      assert.deepEqual(Object.keys(body).sort(),keys,"no new actor or save properties");
      const climbing=body.climbing??r.boardingDeckClimbingV16(body,level,210,175);
      if(climbing){
        observed.up ||= body.y<before.y;
        observed.down ||= body.y>before.y;
        for(const z of level.climbables)if(Math.abs(body.x+body.width/2-z.x-z.width/2)<40)
          observed.ladderIds.add(z.id);
      }
      if(body.grounded){observed.feet.add(body.y+body.height);observed.floor ||= body.y+body.height===624;}
      return body;
    }};
}
function travel(a,goal,seconds=25,dt=.05){
  for(let n=0;n<Math.ceil(seconds/dt);n++)a.step(goal,dt,n*dt);
  return a.body;
}
function onDeck(body,deck,goal){
  assert.ok(Math.abs(body.y+body.height-deck)<.001,`feet ${body.y+body.height} should reach ${deck}`);
  assert.equal(body.grounded,true);
  assert.ok(Math.abs(body.x+body.width/2-(goal.x+goal.width/2))<220,
    `arrived in the existing follow formation: ${JSON.stringify({x:body.x,feet:body.y+body.height,goal:goal.x+32,width:body.width,health:body.health})}`);
}

test("V16 native crew and authored captive traverse two generated catwalks in both directions",()=>{
  // These are actual seed19 catwalks, with the original hazards and ladders.
  const level=ship.level.world;
  assert.ok(level.platforms.some(p=>p.x===2604&&p.y===404));
  assert.ok(level.platforms.some(p=>p.x===3614&&p.y===404));
  for(const mode of ["crew","captive","legacy"])for(const dt of [1/60,.1]){
    const a=actor(mode,level,2684,404),east=player(3780,404),west=player(2660,404,-1);
    onDeck(travel(a,east,22,dt),404,east);
    assert.ok(a.observed.down&&a.observed.up&&a.observed.floor,
      `${mode} must descend, walk the lower hull, and ascend another real ladder`);
    const first=a.observed.ladderIds;
    assert.ok([...first].some(id=>id.includes("s3-chain")));
    assert.ok([...first].some(id=>id.includes("s4-ladder")));
    onDeck(travel(a,west,22,dt),404,west);
    if(mode!=="legacy")assert.equal(a.body.health,a.body.maxHealth);
  }
});

test("V16 routes successive partial-height ladders across three decks, outward and home",()=>{
  for(const mode of ["crew","captive","legacy"])for(const dt of [1/60,.1]){
    const level=threeDecks(),a=actor(mode,level,150,624);
    const upper=player(1020,204),lower=player(150,624,-1);
    onDeck(travel(a,upper,22,dt),204,upper);
    assert.ok(a.observed.feet.has(414),`${mode} must step onto the intermediate support`);
    assert.deepEqual([...a.observed.ladderIds].sort(),["lower-middle","middle-upper"]);
    onDeck(travel(a,lower,22,dt),624,lower);
    assert.ok(a.observed.up&&a.observed.down);
  }
});

test("V16 routes above a tall solid bulkhead with the real bodies, in both directions",()=>{
  for(const mode of ["crew","captive","legacy"]){
    const level=aroundWall(),a=actor(mode,level,220,624);
    const east=player(1280,624),west=player(180,624,-1);
    onDeck(travel(a,east,30),624,east);
    assert.ok(a.observed.feet.has(204),"the full body actually used the upper bridge");
    assert.ok(a.observed.up&&a.observed.down);
    onDeck(travel(a,west,30),624,west);
  }
});

test("V16 body height selects an accessible corridor or a real ladder detour",()=>{
  const level=world({platforms:[platform("catwalk",180,414,1040),
    platform("low-ceiling",500,300,160,"solid",14)],
    climbables:[ladder("west",220,414,210),ladder("east",980,414,210)]});
  const goal=player(1120,414),civilian=actor("captive",level,330,414),yautja=actor("crew",level,330,414);
  onDeck(travel(civilian,goal,20),414,goal);
  assert.equal(civilian.body.height,94);
  assert.equal(civilian.observed.floor,false,"94-unit body fits the actual 100-unit corridor");
  onDeck(travel(yautja,goal,20),414,goal);
  assert.equal(yautja.body.height,112);
  assert.ok(yautja.observed.floor&&yautja.observed.up&&yautja.observed.down,
    "112-unit body must descend around the solid ceiling");
});

test("V16 changing the existing ladder invalidates the path; an impossible route stays physically blocked",()=>{
  for(const mode of ["crew","captive","legacy"]){
    const level=aroundWall(),a=actor(mode,level,220,624),goal=player(1280,624);
    const observedBody={...a.body,climbing:false};
    const target={centerX:goal.x+32-75,supportX:goal.x+32,feetY:624};
    assert.equal(r.planBoardingDeckNavigationV16(observedBody,target,level).kind,"ladder");
    // Keep the arrays and platform identity. A stale cached edge cannot survive.
    level.climbables[1].height=100;
    assert.equal(r.planBoardingDeckNavigationV16(observedBody,target,level),null);
    const result=travel(a,goal,14);
    assert.ok(result.x+result.width<=600+.001,"the closed bulkhead is never crossed");
    assert.ok(Math.abs(result.x+result.width/2-(goal.x+32))>600);
    level.climbables[1].height=420;
    onDeck(travel(a,goal,30),624,goal);
  }
});

test("V16 missing support under a nominal ladder endpoint cannot fabricate a deck",()=>{
  const level=world({platforms:[platform("unconnected-upper",800,204,300)],
    climbables:[ladder("unsupported-end",300,204,420)]});
  const goal=player(980,204);
  for(const mode of ["crew","captive","legacy"]){
    const a=actor(mode,level,150,624);
    assert.equal(r.planBoardingDeckNavigationV16({...a.body,climbing:false},{
      centerX:900,supportX:980,feetY:204},level),null);
    travel(a,goal,20);
    assert.ok(Math.abs(a.body.x+a.body.width/2-980)>220||a.body.y+a.body.height>204+100,
      "the distant upper deck is never reached without support");
    assert.equal(a.body.grounded&&Math.abs(a.body.y+a.body.height-204)<.001,false,
      "holding an unsupported ladder endpoint never fabricates a landing");
  }
});

function nativeFixture(){
  const save=r.defaultSave(owner);
  const configuration=plain({loadout:save.loadout,inventory:save.inventory,appearance:save.appearance,difficulty:"hunter"});
  const state=r.makeGameState(ship.mission,configuration.loadout,configuration.inventory,"hunter",configuration.appearance,
    false,false,ship.encounterRun,undefined,plan,runId,undefined,ship.level,undefined,ship.captivesV10);
  state.nativeBoardingV13=true;state.paused=false;
  for(const enemy of state.enemies)enemy.active=false;
  state.insertion.companions[1].order="hold";
  for(const body of [state.insertion.companions[0],state.boardingCaptivesV10[0]])
    Object.assign(body,{x:2684-body.width/2,y:404-body.height,velocityX:0,velocityY:0,grounded:true});
  state.boardingCaptivesV10[0].status="freed";
  Object.assign(state.player,player(3780,404));
  return {state,configuration};
}
function nativeTick(state,dt=.05){
  state.elapsed+=dt;
  r.updateHuntInsertionCompanions(state,ship.mission,dt);
  r.stepBoardingCaptivesV10(state.boardingCaptivesV10.filter(captive=>
    r.boardingNativePassengerOnDeckV13(state.boardingReturnV13,"captive",captive.id)),
  state.world,state.player,state.elapsed,dt);
}
function capture(f){
  const payload=r.persistencePayloadFor(f.state);
  assert.ok(payload);
  const saved=r.captureShipBoardingNativeResumeV14(owner,contact,"stealth",f.configuration,f.base??null,payload);
  assert.ok(saved,"the current native archive accepts physically travelled bodies");
  assert.equal(saved.version,3,"no navigation migration");
  return plain(saved);
}

test("V16 an actual native mid-ladder checkpoint reloads and reaches the same deck frame for frame",()=>{
  const f=nativeFixture();
  let found=false;
  for(let n=0;n<100;n++){
    nativeTick(f.state);
    if(f.state.insertion.companions[0].climbing&&r.boardingDeckClimbingV16(
      f.state.boardingCaptivesV10[0],f.state.world,210,175)){found=true;break;}
  }
  assert.ok(found,`both real bodies are suspended on the authored chain: ${JSON.stringify({
    crew:f.state.insertion.companions[0],captive:f.state.boardingCaptivesV10[0],run:f.state.insertion.runId,
    phase:f.state.phase,paused:f.state.paused,playerHealth:f.state.player.health})}`);
  const saved=capture(f);
  const decoded=r.deserializeActiveHuntCheckpoint(saved.nativeV14.snapshot,ship.level);
  assert.ok(decoded);
  const fresh=nativeFixture();
  fresh.state=r.restoreCheckpoint(fresh.state,decoded.checkpoint,"resume");
  assert.equal(fresh.state.paused,true);
  fresh.state.paused=false;
  assert.deepEqual(comparable(fresh.state.insertion),comparable(f.state.insertion));
  assert.deepEqual(comparable(fresh.state.boardingCaptivesV10),comparable(f.state.boardingCaptivesV10));
  for(let n=0;n<420;n++){
    nativeTick(f.state);nativeTick(fresh.state);
    assert.deepEqual(comparable(fresh.state.insertion),comparable(f.state.insertion));
    assert.deepEqual(comparable(fresh.state.boardingCaptivesV10),comparable(f.state.boardingCaptivesV10));
    if(n%80===0)capture(fresh);
  }
  onDeck(fresh.state.insertion.companions[0],404,fresh.state.player);
  onDeck(fresh.state.boardingCaptivesV10[0],404,fresh.state.player);
  assert.equal(Object.hasOwn(fresh.state.boardingCaptivesV10[0],"climbing"),false);
});

test("V16 native passengers walk from the real upper catwalk to the original hatch before boarding",()=>{
  const f=nativeFixture(),state=f.state,origin=state.insertion.origin.x;
  // The target position is controlled; no passenger is moved to the hatch.
  Object.assign(state.player,player(origin,state.world.floorY,-1));
  assert.equal(r.beginBoardingDecisionV13(state,"abandoned"),true);
  const report=r.boardingDecisionReportV13(state,ship.mission,"hunter");
  f.base=r.shipBoardingOutcomeV1(report,"attack");
  const initial=r.prepareBoardingReturnV2(ship.briefing.decks,contact.seed,"stealth",
    f.base.hostileAlertsV2??0,f.base.exitVitalsV2,f.base.survivingHostilesV3??[],f.base.exitPositionV3,
    100,report.boardingWorldHazardsV5,state.elapsed,f.base.boardingCrewWitnessV6,
    report.boardingWorldGeometryV7,f.base.boardingCaptivesWitnessV10);
  assert.equal(r.beginBoardingReturnV13(state,plain({id:1,decision:"withdraw",initial})),true);
  const completed=[];
  let sealed=false,descended=false;
  for(let n=0;n<1000&&!completed.length;n++){
    const before=[...state.insertion.companions,...state.boardingCaptivesV10].map(body=>({...body}));
    nativeTick(state);
    r.stepBoardingNativeReturnV13(state,ship.mission,"hunter",plain({recallCrew:true,interact:true,forward:true}),.05,
      result=>completed.push(result));
    const bodies=[...state.insertion.companions,...state.boardingCaptivesV10];
    for(let i=0;i<bodies.length;i++){
      assert.ok(Math.abs(bodies[i].x-before[i].x)<=400*.05+.001,"continuous passenger horizontal travel");
      assert.ok(Math.abs(bodies[i].y-before[i].y)<=1400*.05+.001,"continuous passenger vertical travel");
      assert.equal(r.overlapsSolidPlatform(bodies[i],state.world.platforms),false);
    }
    descended ||= state.insertion.companions[0].climbing&&state.insertion.companions[0].velocityY>0;
    const escape=state.boardingReturnV13.escape;
    if(n===0){
      assert.equal(escape.hatchSealed,false);
      assert.equal(escape.crewV6[0].status,"active");
      assert.equal(escape.captivesV10[0].status,"freed");
    }
    if(!sealed&&escape.hatchSealed){sealed=true;capture(f);}
  }
  assert.ok(descended,"the returning companion uses the real catwalk chain");
  assert.ok(sealed,"all original passengers must arrive before the hatch can seal");
  assert.equal(completed.length,1);
  const result=r.resolveBoardingWithdrawalV3(r.shipBoardingOutcomeV1(completed[0],"attack"),
    "stealth",state.boardingReturnV13.escape);
  assert.equal(result.returnedToAirlock,true);
  assert.deepEqual(comparable(result.boardingCrewOutcomeV6.extracted),["karhek","saketh"]);
  assert.deepEqual(comparable(result.boardingCaptivesOutcomeV10.rescued),[ship.captivesV10[0].id]);
  for(const body of [...state.insertion.companions,...state.boardingCaptivesV10]){
    assert.equal(body.grounded,true);
    assert.equal(body.y+body.height,state.world.floorY);
    assert.ok(Math.abs(body.x+body.width/2-origin)<=145);
  }
});

test("V16 a downed climber releases the ladder and settles physically without changing identity",()=>{
  const level=threeDecks(),goal=player(1020,204);
  for(const mode of ["crew","captive"]){
    const a=actor(mode,level,320,624);
    for(let n=0;n<8;n++)a.step(goal,.05,n*.05);
    assert.ok(a.body.y+a.body.height<624);
    const id=a.body.id,startY=a.body.y;
    if(mode==="crew")r.hurtHuntCompanion(a.body,1000);
    else r.hurtBoardingCaptiveV12(a.body,1000);
    travel(a,goal,8);
    assert.equal(a.body.id,id);assert.equal(a.body.health,0);assert.equal(a.body.status,"downed");
    assert.equal(a.body.grounded,true);
    assert.ok(a.body.y>startY,"injury never leaves a frozen body or a claimed rescue");
  }
});

test("V16 a target changed during a climb is followed from the current real body",()=>{
  const level=threeDecks(),a=actor("crew",level,320,624),upper=player(1020,204),lower=player(150,624,-1);
  for(let n=0;n<10;n++)a.step(upper,.05,n*.05);
  assert.ok(a.body.climbing);
  const turnY=a.body.y;
  a.step(lower,.05,.5);
  assert.ok(a.body.y>turnY,"the old ascent intent cannot survive a changed destination");
  onDeck(travel(a,lower,10),624,lower);
});

test("V16 a copied ladder array keeps the same mid-climb route on retained platforms",()=>{
  const level=threeDecks(),a=actor("crew",level,320,624),goal=player(1020,204);
  for(let n=0;n<10;n++)a.step(goal,.05,n*.05);
  assert.ok(a.body.climbing);
  const target={centerX:920,supportX:1020,feetY:204};
  const before=r.planBoardingDeckNavigationV16(a.body,target,level);
  const platforms=level.platforms;
  level.climbables=plain(level.climbables);
  assert.equal(level.platforms,platforms);
  const after=r.planBoardingDeckNavigationV16(a.body,target,level);
  assert.deepEqual(comparable(after),comparable(before));
  onDeck(travel(a,goal,22),204,goal);
});

test("V16 the existing local ground following remains exact for planetary expeditions",()=>{
  const level=world(),ordinary=actor("crew",level,300,624,{id:"planetary-existing-run"});
  const goal=player(900,624);
  ordinary.step(goal,.1,0);
  assert.equal(ordinary.body.x+ordinary.body.width/2,320.5);
  assert.equal(ordinary.body.velocityX,205);
  assert.equal(ordinary.body.y+ordinary.body.height,624);
  ordinary.body.order="hold";
  ordinary.step(goal,.1,.1);
  assert.equal(ordinary.body.x+ordinary.body.width/2,320.5);
  assert.equal(ordinary.body.velocityX,0);
});
