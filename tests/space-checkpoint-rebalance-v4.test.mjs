import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const world=qa.load("app/game/systems/worldBlueprints.ts");
const hunts=qa.load("app/game/systems/spaceHuntPlayableV4.ts");

test("the Cryostalker whiteout never hosts an unsafe checkpoint relay",()=>{
  const geometry=world.worldBlueprintFor("ice-cryostalker");
  const positions=world.safeCheckpointPositions(geometry,4,{hazardMargin:72});
  assert.equal(positions.length,4);
  assert(positions.every((p,i)=>Number.isFinite(p)&&
    (i===0||p-positions[i-1]>=60)));
  for(const x of positions)
    for(const obstacle of world.groundBlockingSpans(geometry))
      assert(x<obstacle.x-72||x>obstacle.x+obstacle.width+72,
        "checkpoint at "+x+" overlaps "+obstacle.id);
  const p=hunts.createPlayableSpaceHuntV4("sh-nivalis-frost",1);
  assert(p);
  assert.deepEqual(p.errors,[],"ice space hunt geometry must be playable");
});

test("checkpoint fallback preserves all older placements whenever local slots are safe",()=>{
  for(const mission of ["jungle-vey","desert-sandmaw","volcano-bad-blood"]){
    const geometry=world.worldBlueprintFor(mission);
    const count=3;
    const minX=Math.max(geometry.spawn.x,geometry.spawn.x+720,geometry.width*.22);
    const maxX=Math.min(geometry.bossArena.x-320,geometry.bossArena.x-.001);
    const targets=Array.from({length:count},(_,i)=>
      Math.round(minX+(maxX-minX)*((i+1)/(count+1))));
    let expected=[];
    let originalPossible=true;
    for(const [i,target] of targets.entries()){
      const slotMin=i===0?minX:(targets[i-1]+target)/2+.001;
      const slotMax=i===count-1?maxX:(target+targets[i+1])/2-.001;
      const pos=world.resolveNearestSafeGroundX(
        geometry,target,{minX:slotMin,maxX:slotMax},72);
      if(pos===null){originalPossible=false;break;}
      expected.push(pos);
    }
    if(!originalPossible)continue;
    assert.deepEqual(world.safeCheckpointPositions(geometry,count,{hazardMargin:72}),expected,
      mission+" should keep checkpoint identity exactly when historical slots work");
  }
});

test("completely blocked worlds still fail rather than placing fictional unsafe relays",()=>{
  const geometry=structuredClone(world.worldBlueprintFor("ice-cryostalker"));
  geometry.hazards=[{...geometry.hazards[0],id:"qa-unbroken-void",
    x:0,width:geometry.width}];
  assert.throws(()=>world.safeCheckpointPositions(geometry,4,{hazardMargin:72}),
    /checkpoint .* has no safe ground slot/);
});
