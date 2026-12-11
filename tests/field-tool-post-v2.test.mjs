import {readFile} from "node:fs/promises";
import ts from "typescript";
import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
const built=await build({stdin:{contents:[
  'export * as saves from "./app/game/save";',
  'export * as service from "./app/game/systems/fieldToolServiceV1";',
  'export * as forge from "./app/game/systems/fieldToolForgeV1";',
  'export * as access from "./app/game/systems/fieldToolPostAccessV2";',
  'export * as posts from "./app/game/systems/fieldToolPostV2";',
  'export * as ship from "./app/game/systems/shipAcquisitionV89";',
  'export * as receipt from "./app/game/systems/shipReceiptV161";',
  'export * as homeworld from "./app/game/systems/homeworld";',
  'export * as interiors from "./app/game/systems/homeworldInteriorsV64";',
  'export * as locations from "./app/game/systems/homeworldLocationV77";',
  'export * as navigation from "./app/game/systems/homeworldInteriorNavigationV112";',
  'export * as fixtures from "./tests/helpers/field-tool-post-v2";',
].join("\n"),resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(built.outputFiles[0].text).toString("base64"));
const fresh=()=>{
  const s=api.saves.defaultSave("2026-12-11T00:00:00.000Z");
  s.inventory.fieldToolIds=["flaying-tool"];s.inventory.harvestV112.toolCondition=60;
  s.inventory.harvestV112.archive=[{speciesId:"echange-clan-v147",partId:"CL7",label:"Métal du clan",count:5,qualityTotal:377}];
  return api.fixtures.prepareHomeworldFieldToolPostV2(s,"market-armory");
};
const order=s=>s.inventory.harvestV112.fieldToolServiceV1;
const context=s=>({atForge:true,post:api.access.homeworldFieldToolPostV2(s)});
const deposit=(s=fresh())=>{
  const r=api.forge.forgeReinforcedFieldToolV1(s,"CL7",context(s));assert.equal(r.ok,true,r.message);return r.save;
};
const act=(s,action,ctx=context(s),request=api.service.fieldToolServiceRequestV1(order(s)))=>
  api.service.actFieldToolServiceV1(s,"tool-service-"+action,request,ctx);
const ready=s=>{for(let i=0;i<3;i++){const r=act(s,"work");assert.equal(r.ok,true,r.message);s=r.save;}return s;};
const storage=()=>{
  const bytes=new Map();let mode="normal";
  return {values:{getItem:key=>bytes.get(key)??null,removeItem:key=>bytes.delete(key),
    setItem(key,value){if(key==="post-test"&&mode==="before"){mode="normal";throw Error("refused");}
      bytes.set(key,value);if(key==="post-test"&&mode==="after"){mode="normal";throw Error("lost ACK");}}},
    mode:value=>{mode=value;},bytes:()=>bytes.get("post-test")};
};
const write=(s,f)=>api.saves.writeSaveWithStatus(s,f.values,"post-test");
const load=f=>api.saves.loadSaveWithStatus(f.values,"post-test").save;

test("new deposit records the existing artisan post, preserves exact quality and survives real save load",()=>{
  const f=storage(),s=write(fresh(),f).save;
  assert.equal(write(deposit(s),f).persisted,true);
  const restored=load(f),o=order(restored);
  assert.deepEqual(o.postV2,{version:2,post:{kind:"homeworld",buildingId:"market-armory",pointId:"market-service"},origin:"deposit"});
  assert.equal(restored.inventory.harvestV112.archive[0].count,3);
  assert.equal(o.materials[0].qualityTotal+restored.inventory.harvestV112.archive[0].qualityTotal,377);
  assert.equal(restored.inventory.harvestV112.toolCondition,60);
  assert.equal(api.saves.parseSaveImport(JSON.stringify(restored)).save.inventory.harvestV112.fieldToolServiceV1.postV2.origin,"deposit");
});
test("all gestures and reception reject another real post and the old screen-only permission",()=>{
  const s=deposit(),elsewhere=api.fixtures.prepareHomeworldFieldToolPostV2(s,"deep-forge");
  for(const candidate of [s,act(s,"pause").save,ready(s)])
    for(const action of ["work","pause","resume","receive","take-charge"])
      for(const ctx of [context(elsewhere),{atForge:true},{atForge:true,post:null},{atForge:false,post:context(s).post}]) {
        const r=act(candidate,action,ctx);assert.equal(r.ok,false);assert.strictEqual(r.save,candidate);
      }
  const moved=act(ready(s),"receive",context(elsewhere));assert.equal(moved.ok,false);
  const received=act(ready(s),"receive");assert.equal(received.ok,true);assert.equal(order(received.save).status,"received");
});
test("real writer refuses fabricated same-write arrival, post replacement and a stale erase",()=>{
  const f=storage();let s=write(fresh(),f).save;const stale=structuredClone(s);s=write(deposit(s),f).save;
  const originalContext=context(s);
  s=write(api.fixtures.prepareHomeworldFieldToolPostV2(s,"deep-forge"),f).save;
  const durable=f.bytes(),pretended=act(s,"work",originalContext);assert.equal(pretended.ok,true);
  const fakeArrival=api.fixtures.prepareHomeworldFieldToolPostV2(pretended.save,"market-armory");
  assert.equal(write(fakeArrival,f).persisted,false);assert.equal(f.bytes(),durable);
  const replaced=structuredClone(s);order(replaced).postV2.post=context(s).post;
  assert.equal(write(replaced,f).persisted,false);assert.equal(f.bytes(),durable);
  api.saves.loadSave(f.values,"post-test");
  assert.equal(write(stale,f).persisted,false);assert.equal(f.bytes(),durable);
  s=write(api.fixtures.prepareHomeworldFieldToolPostV2(load(f),"market-armory"),f).save;
  assert.equal(write(act(s,"work").save,f).persisted,true);
  assert.equal(order(load(f)).workDone,1);
});
test("legacy pending order is inert at a real post until explicit take-charge, without changing cost or work",()=>{
  const f=storage();let s=write(fresh(),f).save;
  const legacy=api.forge.forgeReinforcedFieldToolV1(s,"CL7",{atForge:true});assert.equal(legacy.ok,true);
  s=write(legacy.save,f).save;
  s=write(api.service.actFieldToolServiceV1(s,"tool-service-work",api.service.fieldToolServiceRequestV1(order(s)),{atForge:true}).save,f).save;
  s=write(api.service.actFieldToolServiceV1(s,"tool-service-pause",api.service.fieldToolServiceRequestV1(order(s)),{atForge:true}).save,f).save;
  const before=structuredClone(order(s)),archive=structuredClone(s.inventory.harvestV112.archive);
  assert.equal(act(s,"resume").ok,false);
  const request=api.service.fieldToolServiceRequestV1(order(s)),r=act(s,"take-charge");assert.equal(r.ok,true,r.message);
  assert.equal(write(r.save,f).persisted,true);s=load(f);
  assert.equal(order(s).postV2.origin,"unrecorded");assert.equal(order(s).status,"paused");
  assert.equal(order(s).workDone,before.workDone);assert.equal(order(s).id,before.id);
  assert.deepEqual(order(s).materials,before.materials);assert.deepEqual(s.inventory.harvestV112.archive,archive);
  assert.strictEqual(act(s,"take-charge",context(s),request).save,s);
  assert.equal(act(s,"take-charge").ok,false);assert.equal(act(s,"resume").ok,true);
});
test("take-charge refusal and lost acknowledgement preserve one owner, one payment and exact retained work",()=>{
  const f=storage();let s=write(fresh(),f).save;
  s=write(api.forge.forgeReinforcedFieldToolV1(s,"CL7",{atForge:true}).save,f).save;
  const request=api.service.fieldToolServiceRequestV1(order(s)),change=act(s,"take-charge");
  const before=f.bytes();f.mode("before");const refused=write(change.save,f);
  assert.equal(refused.persisted,false);assert.equal(f.bytes(),before);assert.equal(order(load(f)).postV2,undefined);
  f.mode("after");const lost=write(change.save,f);assert.equal(lost.persisted,false);
  const recovered=api.saves.reconcileSaveWrite(lost,s.createdAt,f.values,"post-test");
  assert.equal(recovered.status,"confirmed");s=recovered.save;
  assert.strictEqual(act(s,"take-charge",context(s),request).save,s);
  assert.equal(order(s).workDone,0);assert.equal(s.inventory.harvestV112.archive[0].count,3);
  const changedOwner={...act(s,"work").save,createdAt:"2026-12-11T00:01:00.000Z"};
  const durable=f.bytes();assert.equal(write(changedOwner,f).persisted,false);assert.equal(f.bytes(),durable);
});
test("checkpoint owner, wrong floor, blocked actor and menu names do not establish presence",()=>{
  const s=fresh();assert.ok(api.access.homeworldFieldToolPostV2(s));
  for(const mutate of [p=>p.ownerCreatedAt="foreign",p=>p.levelId=p.levelId==="0"?"1":"0",
    p=>p.local={x:0,y:0},p=>p.exterior={x:0,y:0},p=>p.interiorId="clan-lodge"]) {
    const altered=structuredClone(s);mutate(altered.homeworld.locationV77);
    assert.equal(api.access.homeworldFieldToolPostV2(altered),null);
  }
  assert.equal(api.access.fieldToolPostPresenceV2(s,{site:"remote",selectedShipId:"",observation:null}),null);
});
test("invalid, future or extra post data fails import instead of dropping a paid location",()=>{
  const s=deposit();
  for(const mutate of [
    p=>p.version=3,p=>p.origin="inferred",p=>p.origin=["deposit"],p=>p.origin=["unrecorded"],p=>p.extra=true,p=>p.post.pointId="forge-service",
    p=>p.post.buildingId="nonexistent",p=>p.post.kind="clan",p=>p.post.extra=true,
  ]) {
    const altered=structuredClone(s);mutate(order(altered).postV2);
    assert.equal(api.saves.parseSaveImport(JSON.stringify(altered)).save,null);
  }
});
function ownedShip() {
  const s=fresh();s.profile.rankId="blooded";s.prologue=null;
  const b=api.ship.SHIP_ACQUISITION_BINDING_V89;
  const ctx={save:s,active:true,focused:true,suspended:false,...api.ship.shipAcquisitionSceneFactsV89(),
    authority:api.receipt.shipAcquisitionAuthorityV161(s)};
  let state=null;
  const act=action=>{const r=api.ship.actShipAcquisitionV89(state,action,ctx);assert.equal(r.accepted,true,r.message);state=r.state;};
  const walk=x=>{for(let n=0;(state?.actor.x??b.spawnX)!==x;n++){assert.ok(n<200);act({kind:"walk",direction:(state?.actor.x??b.spawnX)<x?1:-1});}};
  act({kind:"intent",option:"A"});walk(b.posts.hull);act({kind:"inspect-hull"});walk(b.posts.load);act({kind:"inspect-load"});
  walk(b.posts.sas);act({kind:"test-sas"});act({kind:"align-latch",direction:1});act({kind:"align-latch",direction:1});
  act({kind:"seat-latch"});act({kind:"lock-latch"});act({kind:"test-sas"});walk(b.posts.responsible);
  act({kind:"report"});act({kind:"request-rights"});walk(b.entryX);s.shipAcquisitionV89=state;
  assert.ok(api.receipt.shipReceiptV161(s).receipt);return s;
}
test("personal post requires actual acquired hull, current fleet selection and a live armory observation",()=>{
  const s=ownedShip(),receipt=api.receipt.shipReceiptV161(s).receipt;
  const ctx={site:"personal",selectedShipId:receipt.shipId,observation:{roomId:"wall-armory",x:590,y:355}};
  const post=api.access.fieldToolPostPresenceV2(s,ctx);assert.ok(post);
  assert.equal(post.instanceId,receipt.instanceId);assert.equal(post.shipId,receipt.shipId);
  for(const changed of [{...ctx,selectedShipId:"another-hull"},{...ctx,observation:null},
    {...ctx,observation:{...ctx.observation,x:0,y:0}},{...ctx,observation:{...ctx.observation,roomId:"appearance-forge"}},
    {...ctx,site:"remote"}])assert.equal(api.access.fieldToolPostPresenceV2(s,changed),null);
  const unowned=structuredClone(s);delete unowned.shipAcquisitionV89;
  assert.equal(api.access.fieldToolPostPresenceV2(unowned,ctx),null);
  const r=api.forge.forgeReinforcedFieldToolV1(s,"CL7",{atForge:true,post});assert.equal(r.ok,true);
  const other={...post,instanceId:"foreign-instance"};
  assert.equal(act(r.save,"work",{atForge:true,post:other}).ok,false);
});

test("real client callback rejects a different mounted hull after sidecar refusal, without blocking Homeworld",async t=>{
  const source=await readFile(new URL("../app/game/GameClient.tsx",import.meta.url),"utf8");
  const ast=ts.createSourceFile("GameClient.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const expressions=new Map();
  function visit(node) {
    if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&
      ["readFieldToolPostV2","performConservationActionV112"].includes(node.name.text))
      expressions.set(node.name.text,node.initializer.arguments[0].getText(ast));
    ts.forEachChild(node,visit);
  }
  visit(ast);assert.equal(expressions.size,2);
  const native=await build({stdin:{contents:[
    'import type {SaveGame} from "./app/game/types";',
    'import type {FieldToolPostV2} from "./app/game/systems/fieldToolPostV2";',
    'import {loadShipProgression,SHIP_PROGRESSION_STORAGE_KEY} from "./app/game/systems/progression";',
    'import {isShipId} from "./app/game/shipCatalogue";',
    'import {fieldToolPostPresenceV2} from "./app/game/systems/fieldToolPostAccessV2";',
    'import {loadActiveHuntSave} from "./app/game/systems/activeHuntSave";',
    'import {startConservationV112,workConservationV112,pauseConservationV112,resumeConservationV112,repairFieldToolV112,archiveMountedSpecimenV112} from "./app/game/systems/harvestInventoryV112";',
    'import {forgeReinforcedFieldToolV1} from "./app/game/systems/fieldToolForgeV1";',
    'import {actFieldToolServiceV1} from "./app/game/systems/fieldToolServiceV1";',
    'export {loadShipProgression,SHIP_PROGRESSION_STORAGE_KEY,isShipId};',
    'export function callbacks(h){',
    'const {sessionAliveRef,entry,newGamePhase,screen,hubLocation,stationReturnScreen,selectedShipId,biomaskWorkshopObserverRefV2,settingsOpen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,saveRef,activeHuntSessionRef,persistSocialProgress}=h;',
    'const readFieldToolPostV2='+expressions.get("readFieldToolPostV2")+';',
    'const performConservationActionV112='+expressions.get("performConservationActionV112")+';',
    'return {readFieldToolPostV2,performConservationActionV112};}',
  ].join("\n"),resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
  const host=await import("data:text/javascript;base64,"+Buffer.from(native.outputFiles[0].text).toString("base64"));
  const f=storage(),initial=write(ownedShip(),f);assert.equal(initial.persisted,true);
  const s=initial.save,saveRef={current:s},before=f.bytes();
  const receipt=api.receipt.shipReceiptV161(s).receipt;
  const displayedShipId="lost-tribe-spaceship";
  assert.equal(host.isShipId(displayedShipId),true);assert.notEqual(displayedShipId,receipt.shipId);
  let sidecarReads=0,writes=0;
  const blocked={...f.values,getItem(key){
    if(key===host.SHIP_PROGRESSION_STORAGE_KEY){sidecarReads++;throw Error("sidecar read refused");}
    return f.values.getItem(key);
  }};
  const previousWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
  Object.defineProperty(globalThis,"window",{configurable:true,value:{localStorage:blocked}});
  t.after(()=>{if(previousWindow)Object.defineProperty(globalThis,"window",previousWindow);else delete globalThis.window;});
  assert.equal(host.loadShipProgression(s).selectedShipId,receipt.shipId,"the refused read really falls back to the acquired classic hull");
  const bindings={saveRef,entry:{ownerCreatedAt:s.createdAt},sessionAliveRef:{current:true},newGamePhase:false,
    screen:"armory",hubLocation:"deck",stationReturnScreen:"deck",selectedShipId:displayedShipId,
    biomaskWorkshopObserverRefV2:{current:()=>({roomId:"wall-armory",x:590,y:355})},
    settingsOpen:false,archiveTransferBusy:false,archiveRecoveryIssue:null,campaignSaveBusy:false,
    activeHuntSessionRef:{current:null},persistSocialProgress(update){
      writes++;const result=write({...saveRef.current,...update},f);
      if(result.persisted)saveRef.current=result.save;
      return result.persisted;
    }};
  const personal=host.callbacks(bindings),denied=personal.performConservationActionV112("forge-tool","CL7");
  assert.equal(denied.ok,false);assert.ok(sidecarReads>=2);assert.equal(writes,0);
  assert.equal(f.bytes(),before);assert.equal(order(saveRef.current),undefined);
  assert.deepEqual(saveRef.current.inventory.harvestV112.archive,s.inventory.harvestV112.archive);
  const readsBeforeHomeworld=sidecarReads;
  const homeworld=host.callbacks({...bindings,hubLocation:"homeworld",stationReturnScreen:"homeworld"});
  const accepted=homeworld.performConservationActionV112("forge-tool","CL7");
  assert.equal(accepted.ok,true,accepted.message);assert.equal(sidecarReads,readsBeforeHomeworld);
  assert.equal(writes,1);assert.equal(order(saveRef.current).postV2.post.kind,"homeworld");
  assert.equal(saveRef.current.inventory.harvestV112.archive[0].count,3);
});

test("actual Homeworld service opener checkpoints a repeated artisan visit before closing and opening",async()=>{
  const source=await readFile(new URL("../app/game/HomeworldHub.tsx",import.meta.url),"utf8");
  const ast=ts.createSourceFile("HomeworldHub.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const expressions=new Map();let opener;
  function visit(node) {
    if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&
      ["persistAction","recordLocationV77"].includes(node.name.text))
      expressions.set(node.name.text,node.initializer.arguments[0].getText(ast));
    if(ts.isJsxAttribute(node)&&node.name.getText(ast)==="onClick"&&
      node.initializer&&ts.isJsxExpression(node.initializer)&&node.initializer.expression&&
      node.initializer.expression.getText(ast).includes("const service = selectedPoint.service;")) {
      assert.equal(opener,undefined,"the native service opener is unique");
      opener=node.initializer.expression.getText(ast);
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);assert.equal(expressions.size,2);assert.ok(opener);
  const native=await build({stdin:{contents:[
    'import {applyHomeworldAction} from "./app/game/systems/homeworld";',
    'export function callbacks(h){',
    'const {saveRef,save,progressRef,transitRefV77,skiffRefV77,suspendedRef,onProgress,setAnnouncement,onNotify,selectedPoint,closeDialog,onService}=h;',
    'const persistAction='+expressions.get("persistAction")+';',
    'const recordLocationV77='+expressions.get("recordLocationV77")+';',
    'return {greet:persistAction,open:'+opener+'};}',
  ].join("\n"),resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
  const host=await import("data:text/javascript;base64,"+Buffer.from(native.outputFiles[0].text).toString("base64"));
  for(const [buildingId,pointId,npcId,service] of [
    ["market-armory","market-service","market-artisan","armory"],
    ["deep-forge","forge-service","forge-artisan","customization"],
  ]) {
    const room=api.interiors.HOMEWORLD_INTERIORS_V64.find(item=>item.buildingId===buildingId);
    assert.ok(room);
    const prepared=api.fixtures.prepareHomeworldFieldToolPostV2(fresh(),buildingId);
    prepared.homeworld.greetedNpcIds=[npcId];
    const actorRef={current:{...api.homeworld.createHomeworldActor(),...room.spawn}};
    const exterior={...api.homeworld.createHomeworldActor(),...prepared.homeworld.locationV77.exterior};
    const levelId=prepared.homeworld.locationV77.levelId;
    prepared.homeworld.locationV77=api.locations.createHomeworldCheckpointV77(prepared.createdAt,levelId,actorRef.current,buildingId,exterior);
    const f=storage(),initial=write(prepared,f);assert.equal(initial.persisted,true);
    const saveRef={current:initial.save},progressRef={current:initial.save.homeworld};
    const before=f.bytes(),inventory=structuredClone(initial.save.inventory),profile=structuredClone(initial.save.profile);
    assert.equal(api.access.homeworldFieldToolPostV2(saveRef.current),null,"the durable entry spawn is outside the service");
    const route=api.navigation.homeworldInteriorRouteV112(room,actorRef.current,pointId);
    assert.equal(route.status,"reachable");
    let travelled=0,frames=0;
    for(const waypoint of route.points.slice(1)) {
      while(Math.hypot(waypoint.x-actorRef.current.x,waypoint.y-actorRef.current.y)>.00001) {
        assert.ok(++frames<3000,"the native walking route must finish");
        const previous=actorRef.current,dt=1/30;
        const moveX=(waypoint.x-previous.x)/(api.homeworld.HOMEWORLD_ACTOR.walkSpeed*dt);
        const climb=(waypoint.y-previous.y)/(api.homeworld.HOMEWORLD_ACTOR.depthSpeed*dt);
        const divisor=Math.max(1,Math.hypot(moveX,climb));
        actorRef.current=api.homeworld.stepHomeworldActorOnFloor(previous,
          {moveX:moveX/divisor,climb:climb/divisor,jumpPressed:false},dt,
          point=>api.interiors.isHomeworldInteriorWalkableV64(room,point),
          ()=>({...api.homeworld.createHomeworldActor(),...room.spawn}));
        const distance=Math.hypot(actorRef.current.x-previous.x,actorRef.current.y-previous.y);
        assert.ok(distance>0,"walking must not stall or teleport");travelled+=distance;
      }
    }
    assert.ok(travelled>64);
    const reached=api.interiors.nearestHomeworldInteriorTargetV64(room,actorRef.current);
    assert.equal(reached?.kind,"point");assert.equal(reached?.pointId,pointId);
    const events=[],notices=[];let dialogOpen=true,openedPost;
    const bindings={saveRef,save:initial.save,progressRef,transitRefV77:{current:null},
      skiffRefV77:{current:null},suspendedRef:{current:false},selectedPoint:{service},
      setAnnouncement:message=>notices.push(message),onNotify:message=>notices.push(message),
      closeDialog(){events.push("close");dialogOpen=false;},
      onService(opened){events.push("service:"+opened);openedPost=api.access.homeworldFieldToolPostV2(saveRef.current);},
      onProgress(next){
        events.push("checkpoint");
        const locationV77=api.locations.createHomeworldCheckpointV77(saveRef.current.createdAt,levelId,actorRef.current,buildingId,exterior);
        const result=write({...saveRef.current,homeworld:{...next,locationV77}},f);
        if(result.persisted){saveRef.current=result.save;progressRef.current=result.save.homeworld;}
        return result.persisted;
      }};
    const callbacks=host.callbacks(bindings);
    assert.equal(callbacks.greet({type:"greet",npcId},false).ok,true);
    assert.deepEqual(events,[],"an already greeted artisan does not save the newly walked position");
    assert.equal(f.bytes(),before);
    f.mode("before");callbacks.open();
    assert.deepEqual(events,["checkpoint"]);assert.equal(dialogOpen,true);assert.equal(openedPost,undefined);
    assert.ok(notices.length>0);assert.equal(f.bytes(),before);
    assert.deepEqual(saveRef.current.inventory,inventory);assert.deepEqual(saveRef.current.profile,profile);
    assert.equal(order(saveRef.current),undefined,"a refused opener neither deposits nor debits");
    events.length=0;callbacks.open();
    assert.deepEqual(events,["checkpoint","close","service:"+service]);assert.equal(dialogOpen,false);
    assert.deepEqual(openedPost,{kind:"homeworld",buildingId,pointId});
    assert.deepEqual(api.access.homeworldFieldToolPostV2(load(f)),openedPost,"the native writer and reload retain the reached post");
    assert.deepEqual(saveRef.current.inventory,inventory);assert.deepEqual(saveRef.current.profile,profile);
    assert.equal(order(saveRef.current),undefined,"opening a service is not a tool purchase");
    events.length=0;dialogOpen=true;f.mode("before");
    host.callbacks({...bindings,selectedPoint:{service:"medbay"}}).open();
    assert.deepEqual(events,["checkpoint"]);assert.equal(dialogOpen,true,"the pre-existing medical guard remains");
    events.length=0;
    host.callbacks({...bindings,selectedPoint:{service:"training"}}).open();
    assert.deepEqual(events,["close","service:training"],"other services keep their existing opener");
  }
});
