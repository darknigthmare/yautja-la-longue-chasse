import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesMapV1';
export * from './app/game/isles/islesWorldGenV1';
export {lineOfSightFreeV1} from './app/game/isles/islesFreeHuntV1';
export * from './app/game/isles/islesEquipmentV268';`,resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const source=JSON.parse(await readFile("app/game/data/islesVerdantWorldV1.json","utf8"));
const {map}=m.generateIslesWorldV1(source,2);
const cover=JSON.parse(await readFile("app/game/data/islesFreeHuntV1.json","utf8")).perception.bushCover;
const find=predicate=>{
  for(let z=1;z<map.depth-1;z++)for(let x=1;x<map.width-1;x++)if(predicate(x,z))return {tx:x,tz:z,...m.tileCenterV1(map,x,z),height:m.heightAtV1(map,x,z)};
  throw new Error("Native Verdant fixture was not found");
};
const open=(x,z)=>["grass","road","mud","jungle","sand"].includes(m.kindAtV1(map,x,z))&&m.heightAtV1(map,x,z)===0;
const ground=find((x,z)=>open(x,z));
const point=(p,y)=>({x:p.x,y,z:p.z});
const clear=(a,b)=>m.lineOfSightFreeV1(map,a,b,cover);

test("short and purely vertical native rays reject arrival below the real ground while surface and upward rays stay clear",()=>{
  assert.equal(clear(point(ground,1.65),point(ground,-47)),false);
  assert.equal(clear(point(ground,.04),{x:ground.x+.04,y:-.04,z:ground.z}),false,"a sub-.1m segment still has a physical endpoint");
  assert.equal(clear(point(ground,1.65),point(ground,50)),true);
  assert.equal(clear(point(ground,.1),point(ground,0)),true,"touching the surface remains legal");
  assert.equal(clear(point(ground,1.6),{x:ground.x+.1,y:1.6,z:ground.z+.1}),true);
  assert.equal(clear(point(ground,1.6),{x:NaN,y:1,z:ground.z}),false);
});

test("native raised terrain blocks a short descending segment at its actual height",()=>{
  const rock=find((x,z)=>m.kindAtV1(map,x,z)==="rock"&&m.heightAtV1(map,x,z)>=3);
  assert.equal(clear(point(rock,rock.height+.04),point(rock,rock.height-.04)),false);
  assert.equal(clear(point(rock,rock.height+.1),point(rock,rock.height+3)),true);
  assert.equal(clear(point(rock,rock.height+.1),point(rock,rock.height)),true);
});

test("the real wall boundary and a brief corner crossing stop short rays without making the origin face opaque",()=>{
  const wall=find((x,z)=>["wall","ruin","roof","pillar","crate"].includes(m.kindAtV1(map,x,z))&&m.heightAtV1(map,x,z)>1.6&&open(x-1,z)&&open(x,z-1));
  const x=wall.tx*map.tileMeters,z=wall.tz*map.tileMeters;
  const outside={x:x-.05,y:1.6,z:z+.1},face={x,y:1.6,z:z+.1};
  assert.equal(clear(outside,face),false,"the destination on the next wall column is checked");
  assert.equal(clear(face,outside),true,"an origin on its outward face can leave the column");
  assert.equal(clear(outside,{x:x+.1,y:1.6,z:z-.05}),false,"both endpoints are open but the short segment cuts the solid corner");
  assert.equal(clear({...outside,y:wall.height+1},{x:x+.1,y:wall.height+1,z:z-.05}),true);
});

test("standing native NPC eyes remain above bush cover while low bodies inside that same bush stay concealed",()=>{
  const bush=find((x,z)=>m.kindAtV1(map,x,z)==="bush"&&open(x-1,z));
  const from={x:bush.x-2,y:1.6,z:bush.z};
  assert.equal(clear(from,point(bush,1.2)),true);
  assert.equal(clear(point(bush,1.6),{x:bush.x+.1,y:1.2,z:bush.z}),true,"close NPC sight is not blinded by testing its target endpoint");
  assert.equal(clear(from,point(bush,.5)),false);
  assert.equal(clear(point(bush,1.6),{x:bush.x+.1,y:.5,z:bush.z}),false);
});

test("the native .35m aim march stops above the floor instead of returning a point tens of metres underground",()=>{
  let ray=point(ground,1.65),accepted=ray,steps=0;
  for(;steps<200;steps++){
    const next={x:ray.x+.005,y:ray.y-.35,z:ray.z+.002};
    if(!clear(ray,next))break;
    accepted=next;ray=next;
  }
  assert.ok(steps<10);assert.ok(accepted.y>=0&&accepted.y<.35);
});

test("real native projectiles use the same segment test to stop at the ground and cannot hit a body beneath it",()=>{
  for(const weapon of ["rifle","combistick"]){
    const loadout={armorId:"hunter",weaponIds:[weapon,"wristblades"],gearIds:["netgun","snare"]},state=m.createIslesEquipmentV268(loadout);
    const input={dt:1/60,actor:{x:ground.x,y:0,z:ground.z,facing:0,grounded:true},loadout,health:100,maxHealth:100,
      targets:[{id:"buried",x:ground.x,y:-3,z:ground.z}],clear,aimPoint:{x:ground.x+.01,y:-2,z:ground.z+.01}};
    const results=[m.stepIslesEquipmentV268(state,{...input,firePressed:true})],drops=[];
    for(let i=0;i<120;i++){results.push(m.stepIslesEquipmentV268(state,input));drops.push(...state.projectiles.filter(p=>p.dropped).map(p=>p.y));}
    assert.deepEqual(results[0].fired,[weapon]);assert.equal(results.flatMap(r=>r.hits).length,0);
    assert.ok(state.projectiles.every(p=>p.y>=-1e-8),"a recoverable physical item may not be dropped beneath the floor");
    if(weapon==="rifle")assert.equal(state.projectiles.length,0);else{assert.ok(drops.length>0);assert.ok(drops.every(y=>y>=-1e-8),"the ground impact creates a physical pickup before legitimate nearby recovery");}
  }
});
