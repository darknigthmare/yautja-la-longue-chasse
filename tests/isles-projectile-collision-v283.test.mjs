import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build,stop} from "esbuild";

const bundle=await build({stdin:{contents:`
  export * from './app/game/isles/islesMapV1';
  export * from './app/game/isles/islesProjectileCollisionV283';
  export * from './app/game/isles/islesEquipmentV268';
`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));stop();
const source=JSON.parse(await readFile("app/game/data/islesMapTestV1.json","utf8"));
const tuning=JSON.parse(await readFile("app/game/data/islesTuningV1.json","utf8"));
const map=G.parseIslesMapV1(source,tuning.tileMeters);
const clear=(from,to)=>G.islesProjectileSegmentClearV283(map,from,to);
const point=(x,y,z)=>({x,y,z});
const parsed=(rows,legend={})=>G.parseIslesMapV1({id:"physical-columns",name:"Native column geometry",seed:0,
  legend:{".":{kind:"grass",height:0},"#":{kind:"wall",height:5},...legend},rows,markers:{}},2);

test("short segments entering the actual test-island wall are blocked in both directions",()=>{
  assert.equal(G.kindAtV1(map,20,34),"wall");assert.equal(G.heightAtV1(map,20,34),5);
  assert.equal(G.kindAtV1(map,19,34),"grass");
  const a=point(39.9,1.35,69),b=point(40.2,1.35,69);
  assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<.5);
  assert.equal(clear(a,b),false);assert.equal(clear(b,a),false);
});

test("vertical ballistics and a point inside the native floor cannot skip that floor",()=>{
  const a=point(39,.1,69),b=point(39,-.1,69);
  assert.equal(G.heightAtV1(map,...G.tileAtV1(map,a.x,a.z)),0);
  assert.equal(clear(a,b),false);assert.equal(clear(b,a),false);
  assert.equal(clear(a,a),true);assert.equal(clear(b,b),false);
});

test("the actual short diagonal wall crossing blocks even when both endpoints are clear",()=>{
  const a=point(39.99,2,68.02),b=point(40.02,2,67.99),middle=point(40.005,2,68.005);
  for(const p of [a,b])assert.ok(G.heightAtV1(map,...G.tileAtV1(map,p.x,p.z))<p.y);
  assert.equal(G.kindAtV1(map,...G.tileAtV1(map,middle.x,middle.z)),"wall");
  assert.equal(clear(a,b),false);assert.equal(clear(b,a),false);
});

test("open space, flight above a wall and an exact corner graze remain clear",()=>{
  assert.equal(clear(point(39,1.35,69),point(39.2,1.35,69)),true);
  assert.equal(clear(point(39.9,5.1,69),point(40.2,5.1,69)),true);
  const corner=parsed([".#.","...","..."]),a=point(1,1,1),b=point(5,1,5);
  assert.equal(G.islesProjectileSegmentClearV283(corner,a,b),true);
  assert.equal(G.islesProjectileSegmentClearV283(corner,b,a),true);
});

test("the real paid City projectile stops at the native wall at the scene's 1/60 s step",()=>{
  const loadout={armorId:"hunter",weaponIds:["wrist-cannon","wristblades"],gearIds:["netgun","snare"]};
  const state=G.createIslesEquipmentV268(loadout,{modelIds:{"wrist-cannon":"city-wrist-launcher-phg"}});
  const before=state.ammo["wrist-cannon"],actor={x:39.9,y:0,z:69,facing:Math.PI/2,grounded:true};
  const input={dt:1/60,actor,loadout,targets:[],clear,health:100,maxHealth:200,firePressed:true,fireHeld:true};
  const out=G.stepIslesEquipmentV268(state,input);
  assert.deepEqual(out.fired,["wrist-cannon"]);
  assert.equal(state.ammo["wrist-cannon"],before-1);
  assert.equal(state.projectiles.length,0,"the same native shot is no longer kept inside the wall");
  assert.equal(out.hits.length,0,"the wall does not fabricate a target contact");
  const airborne=G.createIslesEquipmentV268(loadout,{modelIds:{"wrist-cannon":"city-wrist-launcher-phg"}});
  G.stepIslesEquipmentV268(airborne,{...input,actor:{...actor,y:5}});
  assert.equal(airborne.projectiles.length,1,"the identical projectile can pass above the wall");
  assert.equal(airborne.ammo["wrist-cannon"],before-1);
});

test("water remains traversable above its native bed and low foliage adds no physical wall",()=>{
  const water=parsed(["~~~"],{"~":{kind:"water",height:-1.2,base:-1.2,ground:"water"}});
  assert.equal(G.islesProjectileSegmentClearV283(water,point(1,-.4,1),point(5,-.4,1)),true);
  assert.equal(G.islesProjectileSegmentClearV283(water,point(1,.1,1),point(1,-.1,1)),true);
  assert.equal(G.islesProjectileSegmentClearV283(water,point(1,-1.1,1),point(1,-1.3,1)),false,"the actual bed still exists");
  for(const kind of ["bush","reed","crop"]){
    const plants=parsed([".b."],{b:{kind,height:0}});
    assert.equal(G.islesProjectileSegmentClearV283(plants,point(1,.1,1),point(5,.1,1)),true,kind+" is permeable");
  }
});

test("elevated shrub ground stays solid while foliage above it remains permeable",()=>{
  const shrubs=parsed(["bbb"],{b:{kind:"bush",height:6,base:4,ground:"grass"}});
  assert.equal(G.islesProjectileSegmentClearV283(shrubs,point(1,5,1),point(5,5,1)),true);
  assert.equal(G.islesProjectileSegmentClearV283(shrubs,point(1,4.1,1),point(1,3.9,1)),false);
  const tree=parsed([".T."],{T:{kind:"tree",height:7,base:0}});
  assert.equal(G.islesProjectileSegmentClearV283(tree,point(1,5,1),point(5,5,1)),false,"native tree columns stay solid");
});

test("the same native geometry works through the streamed map provider without mutation",()=>{
  const before=JSON.stringify(source);let calls=0;
  const streamed={...map,kinds:[],heights:new Float32Array(),sample(tx,tz){calls++;
    const index=tz*map.width+tx;return {kind:map.kinds[index],height:map.heights[index]};}};
  assert.equal(G.islesProjectileSegmentClearV283(streamed,point(39.9,1.35,69),point(40.2,1.35,69)),false);
  assert.equal(calls,2,"one sample for each actual column");
  calls=0;
  assert.equal(G.islesProjectileSegmentClearV283(streamed,point(39.9,5.1,69),point(40.2,5.1,69)),true);
  assert.equal(calls,2);assert.equal(JSON.stringify(source),before);
});

test("invalid and unexamined geometry fails closed with bounded provider work",()=>{
  assert.equal(G.islesProjectileSegmentClearV283({...map,tileMeters:0},point(1,1,1),point(2,1,1)),false);
  assert.equal(clear(point(NaN,1,1),point(2,1,1)),false);
  let calls=0;
  const microscopic={...map,width:1e9,depth:1e9,tileMeters:.00001,kinds:[],heights:new Float32Array(),
    sample(){calls++;return {kind:"grass",height:0};}};
  assert.equal(G.islesProjectileSegmentClearV283(microscopic,point(1,1,1),point(9,1,1)),false);
  assert.ok(calls>0&&calls<=G.ISLES_PROJECTILE_COLLISION_V283.maximumColumns);
});
