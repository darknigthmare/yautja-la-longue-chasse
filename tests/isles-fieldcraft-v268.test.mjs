import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesFieldcraftV268';
export * from './app/game/isles/islesSaveV1';
export {defaultSave} from './app/game/save';
export {WRISTCOMP_SCAN} from './app/game/systems/huntWristcomp';
export {anatomyPartsV112} from './app/game/systems/anatomyHarvestV112';
export {CARCASS_HANG_DROP_V112} from './app/game/systems/carcassSupportsV112';`,resolveDir:process.cwd(),loader:"ts"},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const G=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const kit=(owned=true)=>({armorId:"hunter",carryingCapacity:4,fieldToolIds:owned?["flaying-tool"]:[],toolCondition:100,reinforcedTool:false});
const subject=(extra={})=>({id:"animal:real-jaguar",speciesId:"jaguar",label:"Jaguar",kind:"beast",health:0,maxHealth:110,
  defeated:true,active:true,worthy:true,protectedPrey:false,x:11,y:0,z:10,...extra});
function fixture(subjects=[subject()],customKit=kit()){
  const state=G.createIslesFieldcraftV268({runId:"seed-268",modeId:"archipelago",kit:customKit});
  const input={actor:{x:10,y:0,z:10,health:100,grounded:true,climbing:false,speed:0},subjects,seconds:0,dt:.05,energy:100,
    maskWorn:true,clear:()=>true,groundHeight:()=>0,surfaceAt:()=>"grass",supports:[]};
  G.stepIslesFieldcraftV268(state,input);return{state,input};
}
function tick(f,n=1){let out;for(let i=0;i<n;i++){f.input.seconds+=f.input.dt;out=G.stepIslesFieldcraftV268(f.state,f.input);}return out;}
function command(f,value){return G.commandIslesFieldcraftV268(f.state,value,f.input);}
function view(f){return G.islesFieldcraftViewV268(f.state,f.input);}
function finish(f){let out;for(let i=0;i<500&&f.state.rites.operation;i++)out=tick(f);assert.equal(f.state.rites.operation,null,"real reducer must finish or interrupt within the bounded fixture");return out;}
function rite(f,action,options={}){
  const corpseId=view(f).nearest?.id;assert.ok(corpseId,"fixture needs a real nearby defeated actor");
  return command(f,{type:"rite",corpseId,action,...options});
}
function harvest(f,action="harvest-tissue"){assert.equal(rite(f,action).accepted,true);finish(f);assert.ok(view(f).items.length>0);}

test("the fieldcraft kit copies real tool ownership and improved capacity without changing campaign storage",()=>{
  const save=G.defaultSave();save.inventory.fieldToolIds=[];save.inventory.armorUpgrades[save.loadout.armorId]=2;
  const before=JSON.stringify(save),snapshot=G.createIslesFieldcraftSnapshot(save);
  assert.deepEqual(snapshot.fieldToolIds,[]);assert.ok(snapshot.carryingCapacity>0);
  snapshot.fieldToolIds.push("flaying-tool");snapshot.toolCondition=0;
  assert.equal(JSON.stringify(save),before);
  const none=fixture([subject()],kit(false));assert.equal(rite(none,"flay").accepted,false);
  assert.equal(rite(none,"harvest-tissue").accepted,false);assert.equal(view(none).items.length,0);
});

test("armor upgrades add trophy slots while preserving the established separate kilogram and volume limits",()=>{
  const save=G.defaultSave();save.inventory.fieldToolIds=["flaying-tool"];save.inventory.armorUpgrades[save.loadout.armorId]=0;
  const base=G.createIslesFieldcraftSnapshot(save);save.inventory.armorUpgrades[save.loadout.armorId]=2;
  const improved=G.createIslesFieldcraftSnapshot(save);assert.equal(improved.carryingCapacity,base.carryingCapacity+2);
  const first=fixture([subject()],base),second=fixture([subject()],improved);harvest(first);harvest(second);
  assert.equal(view(second).trophyCapacity,view(first).trophyCapacity+2);
  assert.deepEqual(view(second).load,view(first).load,"shared harvest capacity uses armor class, independently of trophy slots");
});

test("Wristcomp uses established scan costs, blocks lost masks and cover, and pins an observed fixed position",()=>{
  const f=fixture([subject({id:"a",health:30,defeated:false,x:12}),subject({id:"covered",health:30,defeated:false,x:13})]);
  f.input.clear=(_a,b)=>b.x!==13;
  const scan=command(f,{type:"scan"});assert.equal(scan.energyCost,G.WRISTCOMP_SCAN.signatures.cost);
  assert.equal(view(f).wristcomp.journal.length,1);
  assert.equal(command(f,{type:"scan"}).accepted,false,"cooldown is shared, not a second immediate scan");
  assert.equal(command(f,{type:"pin",id:"contact:a"}).accepted,true);
  const pin={...view(f).wristcomp.pin};f.input.subjects[0].x=16;tick(f,20);command(f,{type:"scan"});
  assert.deepEqual(view(f).wristcomp.pin,pin,"a moving contact cannot drag the old observation pin");
  tick(f,20);f.input.maskWorn=false;assert.equal(command(f,{type:"scan"}).energyCost,0);
  f.input.maskWorn=true;f.input.energy=NaN;assert.equal(command(f,{type:"scan"}).accepted,false);
});

test("tracks come from actual movement on a supporting material, age out and respect height and cover",()=>{
  const prey=subject({health:30,defeated:false,x:11});const f=fixture([prey]);assert.equal(f.state.tracks.length,0);
  prey.x=12;tick(f,9);assert.equal(f.state.tracks.length,1);
  let reading=command(f,{type:"tracks"});assert.equal(reading.energyCost,G.WRISTCOMP_SCAN.tracks.cost);
  assert.equal(view(f).wristcomp.journal[0].kind,"track");
  f.input.seconds+=100;G.stepIslesFieldcraftV268(f.state,f.input);assert.equal(f.state.tracks.length,0);
  prey.x=13;f.input.surfaceAt=()=>"water";tick(f,10);assert.equal(f.state.tracks.length,0);
});

test("boue follows the shared pickup and washing reducer; pause preserves every live state",()=>{
  const f=fixture([]);f.input.surfaceAt=()=>"mud";f.input.actor.speed=6;tick(f,400);
  assert.ok(f.state.mud.coating>.7);assert.ok(f.state.mud.thermalVisibility<.6);
  const before=structuredClone(f.state);f.input.paused=true;f.input.dt=20;G.stepIslesFieldcraftV268(f.state,f.input);
  assert.deepEqual(f.state,before);
  f.input.paused=false;f.input.dt=.05;f.input.actor.swimming=true;f.input.actor.grounded=false;f.input.surfaceAt=()=>"water";tick(f,80);
  assert.equal(f.state.mud.coating,0);assert.equal(f.state.mud.thermalVisibility,1);
});

test("only an active real defeat creates a worksite; revival removes its visual override",()=>{
  const living=subject({health:10,defeated:false}),inactive=subject({id:"gone",active:false});
  const f=fixture([living,inactive]);assert.equal(view(f).nearest,null);assert.equal(f.state.rites.corpses.length,0);
  living.health=0;living.defeated=true;tick(f);const first=view(f).nearest.id;assert.equal(view(f).bodies.length,1);
  living.health=30;living.defeated=false;tick(f);assert.equal(view(f).nearest,null);assert.equal(view(f).bodies.length,0);
  living.health=0;living.defeated=true;tick(f);assert.notEqual(view(f).nearest.id,first,"a genuine respawn is a distinct body, not the former receipt");
});

test("anatomy remains species-specific and real accumulated damage reduces harvested quality",()=>{
  assert.deepEqual(G.anatomyPartsV112("isles:human"),[]);assert.deepEqual(G.anatomyPartsV112("isles:unknown"),[]);
  assert.equal(G.anatomyPartsV112("isles:jaguar").length,2);
  const prey=subject({health:15,defeated:false}),f=fixture([prey]);
  G.recordIslesFieldcraftDamageV268(f.state,{targetId:prey.id,damage:100,remainingHealth:15,maxHealth:110,source:"weapon"});
  prey.health=0;prey.defeated=true;tick(f);assert.ok(view(f).nearest.integrity<60);
  assert.equal(rite(f,"analyze").accepted,true);finish(f);harvest(f);
  assert.ok(view(f).items[0].quality<70);assert.equal(view(f).items[0].speciesId,"isles:jaguar");
  const human=fixture([subject({kind:"human",speciesId:"braconnier"})]);assert.equal(rite(human,"harvest-bone").accepted,false);
});

test("all human trophy choices require catalogued worthy human anatomy in the Isles menu and commands",()=>{
  const humanActions=["harvest-skull","harvest-head","harvest-spine","harvest-limb"];
  for(const proof of [subject(),subject({kind:"human",speciesId:"braconnier"}),
    subject({kind:"human",speciesId:"weyland-synthetic"}),subject({kind:"beast",speciesId:"colonial-marine"}),
    subject({kind:"human",speciesId:"colonial-marine",worthy:false}),
    subject({kind:"human",speciesId:"colonial-marine",protectedPrey:true})]){
    const f=fixture([proof]);
    assert.ok(view(f).nearest,"the anatomy filter must be exercised on a registered body");
    for(const action of humanActions){
      assert.equal(view(f).actions.some(choice=>choice.action===action),false,`${action} must be hidden for ${proof.speciesId}/${proof.kind}`);
      assert.equal(rite(f,action).accepted,false,`${action} must also be refused by the real command`);
    }
    assert.equal(f.state.rites.operation,null);assert.equal(view(f).items.length,0);assert.equal(f.state.persistent.toolCondition,100);
  }
  assert.equal(view(fixture()).actions.find(choice=>choice.action==="harvest-tissue").enabled,true,"eligible fauna parts stay available");
  const human=fixture([subject({kind:"human",speciesId:"colonial-marine"})]);
  const choices=view(human).actions.filter(choice=>humanActions.includes(choice.action));
  assert.deepEqual(choices.map(choice=>choice.action),humanActions);
  assert.deepEqual(choices.map(choice=>choice.label),["Prélever le crâne et la colonne","Séparer la tête pour préparation ultérieure",
    "Prélever la colonne seule","Prélever un avant-bras de trophée"]);
  assert.ok(choices.every(choice=>choice.enabled),"all four choices retain their existing admission for an eligible body");
});

test("work has real duration, pauses exactly, and damage interrupts without item or tool wear",()=>{
  const f=fixture();assert.equal(rite(f,"flay").accepted,true);tick(f,10);
  assert.equal(f.state.persistent.toolCondition,100);assert.equal(view(f).nearest!==null,true);
  const before=f.state.rites.operation.elapsed;f.input.paused=true;G.stepIslesFieldcraftV268(f.state,f.input);assert.equal(f.state.rites.operation.elapsed,before);
  f.input.paused=false;f.input.actor.health-=1;tick(f);assert.equal(f.state.rites.operation,null);assert.equal(f.state.rites.corpses[0].flayed,false);
  assert.equal(f.state.persistent.toolCondition,100);assert.equal(view(f).items.length,0);
  assert.equal(rite(f,"flay").accepted,true);finish(f);assert.equal(f.state.persistent.toolCondition,95);
  assert.equal(rite(f,"flay").accepted,false);assert.equal(f.state.persistent.toolCondition,95);
});

test("anatomical work refuses blocked or high bodies and interrupts on another committed action",()=>{
  const f=fixture();f.input.clear=()=>false;assert.equal(rite(f,"analyze").accepted,false);
  f.input.clear=()=>true;assert.equal(rite(f,"analyze").accepted,true);f.input.actor.busy=true;tick(f);
  assert.equal(f.state.rites.operation,null);assert.equal(f.state.rites.corpses[0].analyzed,false);
  const roof=fixture([subject({y:12})]);assert.equal(view(roof).nearest,null);
});

test("dropping and retrieving a specimen keeps its identity, honors 3D reach and never repeats extraction",()=>{
  const f=fixture();harvest(f);const item=view(f).items[0],wear=f.state.persistent.toolCondition;
  assert.equal(command(f,{type:"drop",specimenId:item.id}).accepted,true);assert.equal(view(f).items.length,0);
  assert.equal(rite(f,"harvest-tissue").accepted,false);
  f.input.actor.y=8;assert.equal(command(f,{type:"take",specimenId:item.id}).accepted,false);
  f.input.actor.y=0;f.input.clear=()=>false;assert.equal(command(f,{type:"take",specimenId:item.id}).accepted,false);
  f.input.clear=()=>true;assert.equal(command(f,{type:"take",specimenId:item.id}).accepted,true);
  assert.equal(command(f,{type:"take",specimenId:item.id}).accepted,false);assert.deepEqual(view(f).items,[item]);
  assert.equal(f.state.persistent.toolCondition,wear);assert.ok(view(f).load.movementMultiplier<1);
});

test("shared mass and volume capacity leave an unavailable part on its body without charging wear",()=>{
  const f=fixture([], {...kit(),armorId:"scout"});
  for(let i=0;i<4;i++){
    f.input.subjects=[subject({id:"rhino-"+i,speciesId:"rhinoceros"})];tick(f);assert.equal(rite(f,"flay").accepted,true);finish(f);harvest(f,"harvest-hide");
  }
  assert.equal(view(f).load.massKg,24);
  f.input.subjects=[subject({id:"rhino-overfull",speciesId:"rhinoceros"})];tick(f);assert.equal(rite(f,"flay").accepted,true);finish(f);
  const condition=f.state.persistent.toolCondition;assert.equal(rite(f,"harvest-hide").accepted,false);
  assert.equal(f.state.persistent.toolCondition,condition);assert.equal(view(f).items.length,4);
});

test("hanging requires an actual elevated anchor and a carried prepared body, never northern z",()=>{
  const f=fixture();assert.equal(rite(f,"flay").accepted,true);finish(f);assert.equal(rite(f,"carry").accepted,true);tick(f);
  f.input.supports=[{id:"branch",x:10,y:0,z:7,suitable:true,maximumMass:100}];
  assert.equal(rite(f,"hang",{supportId:"branch"}).accepted,false,"a point north is not above the corpse");
  f.input.supports=[{id:"branch",x:10,y:3,z:10,suitable:true,maximumMass:100}];
  assert.equal(rite(f,"hang",{supportId:"branch"}).accepted,true);finish(f);
  const body=view(f).bodies[0];assert.equal(body.hung,true);assert.equal(body.y,3-G.CARCASS_HANG_DROP_V112/40);
  assert.equal(body.z,10);assert.equal(f.state.rites.carryingCorpseId,null);
});

test("a support that ceases to be elevated interrupts hanging without duplicate body or completion",()=>{
  const f=fixture();assert.equal(rite(f,"flay").accepted,true);finish(f);assert.equal(rite(f,"carry").accepted,true);tick(f);
  f.input.supports=[{id:"branch",x:10,y:3,z:10,suitable:true,maximumMass:100}];
  assert.equal(rite(f,"hang",{supportId:"branch"}).accepted,true);tick(f,5);f.input.supports[0].y=0;tick(f);
  assert.equal(f.state.rites.operation,null);assert.equal(view(f).bodies[0].hung,false);assert.equal(view(f).bodies.length,1);
});

test("protected prey requires explicit dishonor and witnesses add fear once on real sight",()=>{
  const witness=subject({id:"witness",speciesId:"soldier",kind:"human",health:100,defeated:false,x:14,facing:-Math.PI/2});
  const f=fixture([subject({worthy:false,protectedPrey:true}),witness]);
  assert.equal(rite(f,"flay").accepted,false);assert.equal(rite(f,"flay",{confirmDishonor:true}).accepted,true);
  const out=finish(f);assert.equal(out.honorDelta,-15);assert.equal(f.state.rites.honorDelta,-15);
  assert.equal(out.witnesses.length,1);assert.equal(out.witnesses[0].id,"witness");assert.equal(out.witnesses[0].until,f.input.seconds+6);
  assert.equal(f.state.rites.fear,20);tick(f,20);assert.equal(f.state.rites.fear,20);assert.equal(f.state.rites.honorDelta,-15);
});

test("witness receipts require facing the actual worksite beyond immediate proximity",()=>{
  const witness=subject({id:"back-turned",speciesId:"soldier",kind:"human",health:100,defeated:false,x:14,facing:Math.PI/2});
  const f=fixture([subject(),witness]);assert.equal(rite(f,"mark").accepted,true);let out=finish(f);
  assert.equal(out.witnesses.length,0);assert.equal(f.state.rites.fear,0);
  witness.facing=-Math.PI/2;out=tick(f);assert.equal(out.witnesses.length,1);assert.equal(out.witnesses[0].fear,8);
  assert.equal(tick(f).witnesses.length,0);
});

test("death deposits only carried field items once; reaching the lair delivers once and persists only durable stock",()=>{
  const f=fixture();harvest(f);const id=view(f).items[0].id;
  f.input.actor.health=0;tick(f,2);assert.equal(view(f).stashes.length,1);assert.equal(view(f).items.length,0);
  f.input.actor.health=100;assert.equal(command(f,{type:"take",specimenId:id}).accepted,true);
  assert.equal(command(f,{type:"deliver"}).accepted,false);f.input.atLair=true;
  assert.equal(command(f,{type:"deliver"}).accepted,true);assert.equal(command(f,{type:"deliver"}).accepted,false);
  const saved=G.exportIslesFieldcraftV268(f.state);assert.equal(saved.depot.length,1);assert.equal(saved.depot[0].id,id);
  assert.deepEqual(Object.keys(saved).sort(),["depot","nextRun","toolCondition","version"]);
  const next=G.createIslesFieldcraftV268({runId:"seed-268",modeId:"archipelago",kit:kit(),persisted:JSON.parse(JSON.stringify(saved))});
  assert.equal(next.persistent.depot.length,1);assert.equal(next.rites.corpses.length,0);assert.equal(next.tracks.length,0);assert.notEqual(next.rites.runId,f.state.rites.runId);
  assert.equal(next.persistent.toolCondition,f.state.persistent.toolCondition);
});

test("tool sharpening is an explicit safe-lair action and cannot grant ownership",()=>{
  const f=fixture();harvest(f);assert.equal(command(f,{type:"repair"}).accepted,false);
  f.input.atLair=true;assert.equal(command(f,{type:"repair"}).accepted,true);assert.equal(f.state.persistent.toolCondition,100);
  assert.equal(command(f,{type:"repair"}).accepted,false);
  const none=fixture([],kit(false));none.input.atLair=true;none.state.persistent.toolCondition=20;assert.equal(command(none,{type:"repair"}).accepted,false);
});

test("local profile migration keeps valid delivered stock, rejects forged anatomy and leaves old profiles unchanged",()=>{
  const f=fixture();harvest(f);f.input.atLair=true;command(f,{type:"deliver"});
  const data=G.exportIslesFieldcraftV268(f.state),profile=G.defaultIslesProfileV1();assert.equal(Object.hasOwn(profile,"fieldcraftV268"),false);
  const restored=G.migrateIslesProfileV1({...profile,fieldcraftV268:data});assert.deepEqual(restored.fieldcraftV268,data);
  const invalid=structuredClone(data);invalid.depot[0].label="Invented trophy";assert.equal(G.normalizeIslesFieldcraftV268(invalid),null);
  assert.equal(G.normalizeIslesFieldcraftV268({...data,depot:[...data.depot,...data.depot]}),null);
  assert.equal(G.normalizeIslesFieldcraftV268({...data,version:2}),null);
  assert.equal(Object.hasOwn(G.migrateIslesProfileV1({...profile,fieldcraftV268:invalid}),"fieldcraftV268"),false);
});
