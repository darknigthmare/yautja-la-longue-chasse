import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const levels=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");
const crews=qa.load("app/game/systems/shipBoardingCrewV6.ts");
const terrain=qa.load("app/game/systems/huntCustomRuntimeV1.ts");
const validate=qa.load("app/game/systems/huntCustomLevelV1.ts");

const CLASSES=["rodeur-epine","barge-ecorcheuse","fregate-braise",
  "escorte-coloniale","transport-synth","brouilleur-renegat"];
const create=(classId,seed=7,direction="attack")=>levels.createDeepShipBoardingV5({
  shipClassId:classId,direction,seed,enemyName:"Navire QA",
});

test("all 6 classes and both directions have valid pressure/lift instanced geometry",()=>{
  let totalLifts=0,totalLeaks=0;
  for(const classId of CLASSES)for(const direction of ["attack","defence"])
    for(const seed of [1,7,42,95]){
      const ship=create(classId,seed,direction);
      assert.deepEqual(ship.errors,[],classId+"/"+direction+"/"+seed+" "+ship.errors.join("; "));
      const props=ship.level.terrain?.primitives??[];
      totalLifts+=props.filter(x=>x.kind==="ship-gravlift").length;
      totalLeaks+=props.filter(x=>x.kind==="vacuum-leak").length;
      const pressures=props.filter(x=>x.kind==="vacuum-leak");
      for(const leak of pressures) {
        const repair=props.find(x=>x.id===leak.sealPlateId&&x.kind==="pressure-plate");
        assert(repair,"every vacuum leak needs an actual repair pad");
        assert(repair.x>=leak.x+leak.width);
      }
      for(const lift of props.filter(x=>x.kind==="ship-gravlift")) {
        assert(ship.level.world.platforms.some(platform=>
          platform.y<=ship.level.world.floorY-200&&
          platform.x<=lift.x+lift.width&&platform.x+platform.width>=lift.x));
      }
    }
  assert(totalLifts>0,"no physically usable gravlifts were placed");
  assert(totalLeaks>0,"no atmospheric breaches were placed");
});

test("pressure breach pushes and hurts until a downstream repair pad permanently seals it",()=>{
  const p=[
    {kind:"vacuum-leak",id:"qa-breach",x:800,width:120,height:240,
      force:-350,damagePerSecond:17,cycle:{periodSeconds:10,activeSeconds:9},sealPlateId:"qa-repair"},
    {kind:"pressure-plate",id:"qa-repair",x:1000,width:60},
  ];
  const body={x:840,y:508,width:72,height:116,grounded:true,velocityX:0};
  const before=terrain.stepHuntTerrainV1(terrain.createHuntTerrainStateV1(),p,
    {body,elapsed:1,floorY:624,deltaSeconds:1/60});
  assert(before.damagePerSecond>0);
  assert(before.pushX<0);
  assert(before.movementMultiplier<1);
  const repaired=terrain.stepHuntTerrainV1(before.state,p,
    {body:{...body,x:1010},elapsed:2,floorY:624,deltaSeconds:1/60});
  assert(repaired.events.includes("pressure-sealed"));
  assert(repaired.state.openedAt["qa-breach"]!==undefined);
  const after=terrain.stepHuntTerrainV1(repaired.state,p,
    {body,elapsed:3,floorY:624,deltaSeconds:1/60});
  assert.equal(after.damagePerSecond,0);
  assert.equal(after.pushX,0);
});

test("the ship gravlift raises the body when standing under the open beam",()=>{
  const p=[{kind:"ship-gravlift",id:"qa-lift",x:500,width:100,height:290,
    lift:370,cycle:{periodSeconds:8,activeSeconds:7}}];
  const body={x:515,y:508,width:72,height:116,grounded:true,velocityX:0};
  const inside=terrain.stepHuntTerrainV1(terrain.createHuntTerrainStateV1(),p,
    {body,floorY:624,elapsed:2,deltaSeconds:1/60});
  assert.equal(inside.liftSpeed,370);
  const outside=terrain.stepHuntTerrainV1(inside.state,p,
    {body:{...body,x:50},floorY:624,elapsed:2,deltaSeconds:1/60});
  assert.equal(outside.liftSpeed,null);
});

test("colonials, synthetic patrols and Bad Blood raiders use actual V8 species and combat AI parameters",()=>{
  assert.equal(crews.SHIP_BOARDING_CREWS_V6.length,3);
  for(const profile of crews.SHIP_BOARDING_CREWS_V6){
    const ship=create(profile.classId,42);
    assert.deepEqual(ship.errors,[]);
    assert(ship.mission.enemyWaves.every(wave=>
      ship.level.roster.waveSpecies[wave.id]===profile.wave));
    assert.equal(ship.level.roster.bossSpecies,profile.boss);
    assert(ship.mission.boss.attacks.some(attack=>profile.attacks.includes(attack.behavior)));
    assert.equal(ship.mission.targetName,ship.mission.boss.name);
  }
  assert.equal(crews.shipBoardingCrewForV6("rodeur-epine"),null);
});


test("deep station and ship hunt instances keep physical pressure and lift primitives",()=>{
  const sites=qa.load("app/game/systems/spaceHuntSitesV4.ts");
  const playable=qa.load("app/game/systems/spaceHuntPlayableV4.ts");
  for(const site of sites.SPACE_HUNT_SITES_V4.filter(item=>
    item.kind==="ship"||item.kind==="station"||item.kind==="derelict")){
    const battle=playable.createPlayableSpaceHuntV4(site.id,1);
    assert(battle,site.id);
    assert.deepEqual(battle.errors,[],site.id+": "+battle.errors.join("; "));
    assert(battle.level.shipInterior,site.id);
    const original=levels.createDeepShipBoardingV5({
      direction:"attack",shipClassId:site.shipClassId??
        (site.hostMissionId==="volcano-bad-blood"?"barge-ecorcheuse":"rodeur-epine"),
      seed:1,enemyName:site.title});
    assert.deepEqual(battle.level.terrain?.primitives??[],original.level.terrain?.primitives??[],
      site.id+" pressure/gravlifts lost during portal handoff");
  }
});
