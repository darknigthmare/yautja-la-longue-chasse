import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const pressure=qa.load("app/game/systems/shipPressureNetworkV8.ts");
const ships=qa.load("app/game/systems/shipBoardingInteriorsV5.ts");

const sample={
  version:1,classId:"qa-ship",direction:"attack",width:900,
  rooms:[
    {id:"r1",sourceDeck:"airlock",kind:"airlock",title:"Sas",startX:0,width:300,
      deckLevel:"lower",resistance:"light",atmosphere:"stable",objectives:[]},
    {id:"r2",sourceDeck:"corridor",kind:"corridor",title:"Coursive",startX:300,width:300,
      deckLevel:"lower",resistance:"medium",atmosphere:"stable",objectives:[]},
    {id:"r3",sourceDeck:"engine-room",kind:"reactor",title:"Machine",startX:600,width:300,
      deckLevel:"lower",resistance:"heavy",atmosphere:"stable",objectives:[]},
  ],
  fixtures:[],
  doorways:[
    {x:300,leftRoomId:"r1",rightRoomId:"r2",locked:true,plateId:"qa-seal"},
    {x:600,leftRoomId:"r2",rightRoomId:"r3",locked:false,plateId:null},
  ],
};
const leak={kind:"vacuum-leak",id:"qa-breach",x:85,width:95,height:230,
  force:-300,damagePerSecond:12,cycle:{periodSeconds:10,activeSeconds:8},
  sealPlateId:"qa-repair"};
const get=(net,id)=>pressure.shipPressureAtV8(net,id);

test("decompression stays behind a physically sealed bulkhead",()=>{
  const result=pressure.shipPressureNetworkV8(sample,[leak],{},45);
  assert(get(result,"r1").pressure<.3);
  assert(get(result,"r1").respiratoryDamagePerSecond>0);
  assert.equal(get(result,"r2").pressure,1);
  assert.equal(get(result,"r3").pressure,1);
  assert.equal(get(result,"r1").connectedRooms,1);
  assert.equal(get(result,"r2").connectedRooms,2);
  assert(result.breachedRoomIds.includes("r1"));
  assert.equal(pressure.shipPressureAtWorldX_V8(sample,result,450).roomId,"r2");
  assert.equal(pressure.shipPressureAtWorldX_V8(sample,result,1000),null);
});

test("opening a real bulkhead makes pressure spread gradually through connected rooms",()=>{
  const open=pressure.shipPressureNetworkV8(sample,[leak],{"sh5-sealed-0":5},45);
  assert(get(open,"r1").pressure<get(open,"r2").pressure);
  assert(get(open,"r2").pressure<get(open,"r3").pressure);
  assert(get(open,"r2").pressure<1);
  assert.equal(get(open,"r1").connectedRooms,3);
  assert.equal(get(open,"r2").connectedRooms,3);
});

test("a repaired breach recovers pressure, not an instant magical full-ship reset",()=>{
  const sealed=pressure.shipPressureNetworkV8(sample,[leak],{"qa-breach":10},11);
  assert(get(sealed,"r1").pressure<1);
  assert.deepEqual(sealed.repairedLeakIds,["qa-breach"]);
  assert.deepEqual(sealed.breachedRoomIds,[]);
  const recovered=pressure.shipPressureNetworkV8(sample,[leak],{"qa-breach":10},70);
  assert.equal(get(recovered,"r1").pressure,1);
  assert.equal(get(recovered,"r1").respiratoryDamagePerSecond,0);
  assert.equal(recovered.averagePressure,1);
});

test("pressure is deterministic from the existing terrain timestamps; no second save clock",()=>{
  // Compare before saturation (late fixed-time readings legitimately share the
  // same .04 floor and therefore must NOT be considered a clock failure).
  const a=pressure.shipPressureNetworkV8(sample,[leak],{},2);
  const b=pressure.shipPressureNetworkV8(sample,[leak],{},2);
  assert.deepEqual(a,b);
  const later=pressure.shipPressureNetworkV8(sample,[leak],{},7);
  assert(get(later,"r1").pressure<get(a,"r1").pressure);
  assert.notDeepEqual(a,later);
  assert.deepEqual(pressure.shipPressureNetworkV8(sample,[],{},35).rooms.map(x=>x.pressure),[1,1,1]);
});

test("new original ship interiors use existing physical leak primitives in a pressure network",()=>{
  let found=0;
  for(const classId of ["escorte-coloniale","transport-synth","brouilleur-renegat"]){
    const game=ships.createDeepShipBoardingV5({
      direction:"attack",shipClassId:classId,seed:42,enemyName:"Pressure QA",
    });
    assert.deepEqual(game.errors,[],classId+" "+game.errors.join("; "));
    const model=pressure.shipPressureNetworkV8(game.interior,
      game.level.terrain?.primitives??[],{},30);
    assert.equal(model.rooms.length,game.interior.rooms.length);
    assert(model.rooms.every(x=>x.pressure>=.04&&x.pressure<=1));
    found+=model.breachedRoomIds.length;
  }
  assert(found>0,"at least one new ship needs a genuine pressure breach");
});

test("native HuntCanvas applies low-pressure damage and renders real room gauges",()=>{
  const host=fs.readFileSync("app/game/HuntCanvas.tsx","utf8");
  const art=fs.readFileSync("app/game/shipBoardingInteriorDrawV5.ts","utf8");
  assert.match(host,/shipPressureAtWorldX_V8/);
  assert.match(host,/totalEnvironmentalDamage/);
  assert.match(host,/pressureAtHunter\?\.respiratoryDamagePerSecond/);
  assert.match(art,/PRESSION /);
  assert.match(art,/pressure\?\.rooms\.find/);
});
