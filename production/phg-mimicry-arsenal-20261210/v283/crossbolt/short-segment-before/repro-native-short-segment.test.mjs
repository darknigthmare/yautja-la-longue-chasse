import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build,stop} from "esbuild";

// Reproduction only: the production callback and the unmodified native map.
// Deliberately red assertions preserve the desired physical contract before a fix.
const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesMapV1';
  export {lineOfSightFreeV1} from './app/game/isles/islesFreeHuntV1';
  export * from './app/game/isles/islesEquipmentV268';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const source=JSON.parse(await readFile("app/game/data/islesMapTestV1.json","utf8"));
const tuning=JSON.parse(await readFile("app/game/data/islesTuningV1.json","utf8"));
const rules=JSON.parse(await readFile("app/game/data/islesFreeHuntV1.json","utf8"));
const map=G.parseIslesMapV1(source,tuning.tileMeters);
const clear=(from,to)=>G.lineOfSightFreeV1(map,from,to,rules.perception.bushCover);
const wall={tx:20,tz:34};
assert.equal(G.kindAtV1(map,wall.tx,wall.tz),"wall");
assert.equal(G.heightAtV1(map,wall.tx,wall.tz),5);
assert.equal(G.kindAtV1(map,19,34),"grass");
assert.equal(G.heightAtV1(map,19,34),0);

test("native free air and a segment above the native five-metre wall remain clear",()=>{
  assert.equal(clear({x:39,y:1.35,z:69},{x:39.2,y:1.35,z:69}),true);
  assert.equal(clear({x:39.9,y:5.1,z:69},{x:40.2,y:5.1,z:69}),true);
});

test("a real 0.3 m segment entering the native wall must be blocked",t=>{
  const from={x:39.9,y:1.35,z:69},to={x:40.2,y:1.35,z:69};
  t.diagnostic(JSON.stringify({map:map.id,from,to,length:Math.hypot(to.x-from.x,to.z-from.z),
    endpointTile:G.tileAtV1(map,to.x,to.z),endpointHeight:G.heightAtV1(map,...G.tileAtV1(map,to.x,to.z)),actualClear:clear(from,to)}));
  assert.equal(clear(from,to),false,"the projectile endpoint is inside the native wall column");
});

test("a real 0.2 m vertical segment crossing the native grass floor must be blocked",t=>{
  const from={x:39,y:.1,z:69},to={x:39,y:-.1,z:69};
  t.diagnostic(JSON.stringify({from,to,floor:G.heightAtV1(map,...G.tileAtV1(map,to.x,to.z)),actualClear:clear(from,to)}));
  assert.equal(clear(from,to),false,"vertical ballistics cannot pass through their native floor");
});

test("two clear endpoints do not excuse the native wall crossed by a short diagonal",t=>{
  const from={x:39.99,y:2,z:68.02},to={x:40.02,y:2,z:67.99},middle={x:40.005,y:2,z:68.005};
  for(const p of [from,to])assert.ok(G.heightAtV1(map,...G.tileAtV1(map,p.x,p.z))<p.y);
  assert.equal(G.kindAtV1(map,...G.tileAtV1(map,middle.x,middle.z)),"wall");
  t.diagnostic(JSON.stringify({from,to,middle,horizontalLength:Math.hypot(to.x-from.x,to.z-from.z),actualClear:clear(from,to)}));
  assert.equal(clear(from,to),false,"the positive-length diagonal wall crossing must be considered");
});

test("the actual City wrist-launcher shot must stop at that wall at the scene's 1/60 s step",t=>{
  const loadout={armorId:"hunter",weaponIds:["wrist-cannon","wristblades"],gearIds:["netgun","snare"]};
  const state=G.createIslesEquipmentV268(loadout,{modelIds:{"wrist-cannon":"city-wrist-launcher-phg"}});
  const before=state.ammo["wrist-cannon"],actor={x:39.9,y:0,z:69,facing:Math.PI/2,grounded:true};
  const out=G.stepIslesEquipmentV268(state,{dt:1/60,actor,loadout,targets:[],clear,health:100,maxHealth:200,firePressed:true,fireHeld:true});
  assert.deepEqual(out.fired,["wrist-cannon"]);
  assert.equal(state.ammo["wrist-cannon"],before-1,"one real paid shot is preserved");
  t.diagnostic(JSON.stringify({from:{x:actor.x,y:actor.y+1.35,z:actor.z},projectile:state.projectiles[0],
    reserveAfter:state.ammo["wrist-cannon"],liveProjectiles:state.projectiles.length}));
  assert.equal(state.projectiles.length,0,"the new ballistic City projectile is currently kept inside the wall");
});
