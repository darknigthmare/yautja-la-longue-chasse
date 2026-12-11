import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
const compiled=await build({stdin:{contents:[
  'export * as saves from "./app/game/save";',
  'export * as service from "./app/game/systems/fieldToolServiceV1";',
  'export * as forge from "./app/game/systems/fieldToolForgeV1";',
  'export * as persistence from "./app/game/systems/hunterCustomizationPersistenceV146";',
  'export * as tools from "./app/game/systems/fieldToolsV111";',
  'export * as harvest from "./app/game/systems/harvestInventoryV112";',
  'export * as anatomy from "./app/game/systems/anatomyProfilesV282";',
  'export {anatomyPartV112} from "./app/game/systems/anatomyHarvestV112";',
].join("\n"),resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const fresh=(source="CL7")=>{
  const s=api.saves.defaultSave("2026-12-10T20:00:00.000Z");
  s.inventory.fieldToolIds=["flaying-tool"];
  s.inventory.harvestV112.toolCondition=60;
  s.inventory.harvestV112.archive=[source==="bone"
    ?{speciesId:"rifle-soldier",partId:"bone",label:"Os secondaire",count:5,qualityTotal:377}
    :{speciesId:"echange-clan-v147",partId:source,label:"Métal du clan",count:5,qualityTotal:377}];
  return s;
};
const order=s=>s.inventory.harvestV112.fieldToolServiceV1;
const act=(s,action,request=api.service.fieldToolServiceRequestV1(order(s)),atForge=true)=>
  api.service.actFieldToolServiceV1(s,"tool-service-"+action,request,{atForge});
const deposit=(s=fresh())=>{
  const result=api.forge.forgeReinforcedFieldToolV1(s,"CL7",{atForge:true});
  assert.equal(result.ok,true,result.message);return result.save;
};
const receive=s=>{
  while(order(s).workDone<3){const r=act(s,"work");assert.equal(r.ok,true,r.message);s=r.save;}
  const r=act(s,"receive");assert.equal(r.ok,true,r.message);return r.save;
};
test("deposited original keeps ownership but cannot work or be bought again; both recipes share one order",()=>{
  const original=fresh(),before=JSON.stringify(original),s=deposit(original);
  assert.equal(JSON.stringify(original),before);
  assert.deepEqual(s.inventory.fieldToolIds,["flaying-tool"]);
  assert.equal(api.tools.ownsFieldToolV111(s.inventory,"flaying-tool"),true);
  assert.equal(api.tools.fieldToolAvailableV111(s.inventory,"flaying-tool"),false);
  assert.equal(api.tools.quoteFieldToolV111(s,"flaying-tool").failure,"already-owned");
  assert.equal(s.inventory.harvestV112.archive[0].count,3);
  assert.equal(order(s).materials[0].count,2);
  assert.equal(order(s).materials[0].qualityTotal+s.inventory.harvestV112.archive[0].qualityTotal,377);
  assert.equal(s.inventory.harvestV112.reinforcedTool,undefined);
  assert.equal(api.forge.forgeReinforcedFieldToolV1(s,"CL7",{atForge:true}).ok,false);
  assert.equal(api.persistence.planForgeToolReinforcementV146(s,"combined-lots"),null);
  assert.equal(api.harvest.repairFieldToolV112(s).ok,false);
});
test("interrupted work survives actual save import, leaves sharpness alone, and receives once",()=>{
  let s=deposit(),r=act(s,"work");assert.equal(r.ok,true);s=r.save;
  r=act(s,"pause");assert.equal(r.ok,true);s=r.save;
  const paid=structuredClone(order(s).materials),stock=structuredClone(s.inventory.harvestV112.archive);
  assert.equal(act(s,"work").ok,false);
  const imported=api.saves.parseSaveImport(JSON.stringify(s));
  assert.ok(imported.save,imported.failure);s=imported.save;
  assert.equal(order(s).status,"paused");assert.equal(order(s).workDone,1);
  r=act(s,"resume",undefined,false);assert.equal(r.ok,false);assert.strictEqual(r.save,s);
  s=act(s,"resume").save;s=receive(s);
  assert.equal(order(s).status,"received");assert.equal(api.tools.fieldToolAvailableV111(s.inventory,"flaying-tool"),true);
  assert.equal(s.inventory.harvestV112.toolCondition,60);
  assert.equal(s.inventory.harvestV112.reinforcedTool,true);
  assert.deepEqual(order(s).materials,paid);assert.deepEqual(s.inventory.harvestV112.archive,stock);
  assert.deepEqual(s.inventory.harvestV112.forgedToolReceiptV1,{version:1,clanId:"CL7",materialUnits:2});
  const native=api.harvest.deliverHarvestV112(s,[],["jungle-vey:0:flay:prey"],false,"jungle-vey",0);
  assert.equal(native.ok,true,native.reason);assert.equal(native.inventory.harvestV112.toolCondition,56);
});
test("expected revision prevents a duplicate gesture, stale command, or premature collection",()=>{
  const s=deposit(),request=api.service.fieldToolServiceRequestV1(order(s));
  assert.equal(act(s,"receive").ok,false);
  const first=act(s,"work",request);assert.equal(first.ok,true);
  const repeated=act(first.save,"work",request);assert.equal(repeated.ok,true);
  assert.strictEqual(repeated.save,first.save);assert.equal(order(repeated.save).workDone,1);
  assert.equal(act(first.save,"pause",request).ok,false);
  assert.equal(act(first.save,"work","other-order@1").ok,false);
  const second=act(first.save,"work");assert.equal(act(second.save,"work",request).ok,false);
  let ready=act(second.save,"work").save;
  const collection=api.service.fieldToolServiceRequestV1(order(ready));
  const received=act(ready,"receive",collection);assert.equal(received.ok,true);
  assert.strictEqual(act(received.save,"receive",collection).save,received.save);
  assert.equal(act(received.save,"work").ok,false);
});
test("bone route preserves its native cost and rounding, pending work blocks clan route",()=>{
  const s=fresh("bone"),plan=api.persistence.planForgeToolReinforcementV146(s,"combined-lots");
  assert.ok(plan);assert.equal(plan.quote.cost,2);
  assert.equal(api.persistence.applyHunterForgeToolReinforcementV146(s,plan.quote,{atForge:false}),null);
  const pending=api.persistence.applyHunterForgeToolReinforcementV146(s,plan.quote,{atForge:true});
  assert.ok(pending);assert.equal(order(pending).source,"bone");
  assert.equal(pending.inventory.harvestV112.archive[0].qualityTotal,226);
  assert.equal(pending.inventory.harvestV112.reinforcedTool,undefined);
  assert.equal(api.forge.fieldToolForgeQuoteV1(pending.inventory,"CL7",true).ok,false);
  const done=receive(pending);assert.equal(done.inventory.harvestV112.reinforcedTool,true);
  assert.equal(done.inventory.harvestV112.forgedToolReceiptV1,undefined);
  assert.equal(done.inventory.harvestV112.toolCondition,60);
  const changed=structuredClone(plan.quote);changed.units[0].qualityTotal--;
  assert.equal(api.persistence.applyHunterForgeToolReinforcementV146(s,changed,{atForge:true}),null);
});
test("legacy tools keep entitlement; malformed and future orders fail import without creating materials",()=>{
  const old=fresh();delete old.inventory.harvestV112.fieldToolServiceV1;
  assert.equal(api.saves.parseSaveImport(JSON.stringify(old)).save.inventory.harvestV112.fieldToolServiceV1,undefined);
  old.inventory.harvestV112.reinforcedTool=true;
  assert.equal(api.saves.parseSaveImport(JSON.stringify(old)).save.inventory.harvestV112.reinforcedTool,true);
  assert.equal(api.forge.forgeReinforcedFieldToolV1(old,"CL7",{atForge:true}).ok,false);
  const source=deposit(),before=JSON.stringify(source);
  for(const mutate of [
    o=>o.version=2,o=>o.id="another",o=>o.workDone=4,o=>o.status="received",o=>o.revision=-1,
    o=>o.lastAction="receive",o=>o.materials[0].count=1,o=>o.materials[0].partId="CL15",
    o=>o.materials[0].qualityTotal=201,o=>o.extra=true,
  ]){
    const altered=structuredClone(source);mutate(order(altered));
    assert.equal(api.harvest.normalizeHarvestInventoryV112(altered.inventory.harvestV112),null);
    assert.equal(api.saves.parseSaveImport(JSON.stringify(altered)).save,null);
    assert.equal(api.tools.fieldToolAvailableV111(altered.inventory,"flaying-tool"),false);
    assert.equal(api.forge.forgeReinforcedFieldToolV1(altered,"CL7",{atForge:true}).ok,false);
  }
  assert.equal(JSON.stringify(source),before);
});
test("unknown recipe, fabricated debit, remote station and inventory changes cannot deposit",()=>{
  const s=fresh(),paid=structuredClone(s.inventory.harvestV112);
  paid.archive[0].count-=2;paid.archive[0].qualityTotal-=150;
  assert.equal(api.service.depositFieldToolServiceV1(s,paid,"CL7",{atForge:false}).ok,false);
  assert.equal(api.service.depositFieldToolServiceV1(s,paid,"bone",{atForge:true}).ok,false);
  assert.equal(api.service.depositFieldToolServiceV1(s,{...paid,toolCondition:100},"CL7",{atForge:true}).ok,false);
  assert.equal(api.service.depositFieldToolServiceV1(s,{...paid,archive:[]},"CL7",{atForge:true}).ok,false);
  assert.equal(api.service.depositFieldToolServiceV1(s,{...paid,archive:[...paid.archive,{speciesId:"new",partId:"bone",label:"New",count:1,qualityTotal:1}]},"CL7",{atForge:true}).ok,false);
});
const anatomicalLot=(speciesId,partId,count,qualityTotal,previous=[])=>({
  speciesId,partId,label:api.anatomyPartV112(speciesId,"harvest-"+partId).label,count,qualityTotal,
  anatomyV282:api.anatomy.anatomyFootprintV282(speciesId,partId,previous),
});
test("tool deposit and collection preserve complete, partial and legacy trophies sharing the same species and part",()=>{
  const original=fresh(),speciesId="bad-blood-duelist",partId="mandible";
  const full=anatomicalLot(speciesId,partId,3,240);
  const partial=anatomicalLot(speciesId,partId,1,60,[{speciesId,partId:"tooth"}]);
  const {anatomyV282,...legacy}=anatomicalLot(speciesId,partId,2,100);
  assert.deepEqual(full.anatomyV282.excludedPartIds,[]);
  assert.deepEqual(partial.anatomyV282.excludedPartIds,["tooth"]);
  assert.equal(api.harvest.harvestArchiveKeyV285(legacy),JSON.stringify([speciesId,partId]));
  const trophies=[full,partial,legacy];original.inventory.harvestV112.archive.push(...trophies);
  const before=JSON.stringify(original);let s=deposit(original);
  assert.equal(JSON.stringify(original),before);
  assert.deepEqual(s.inventory.harvestV112.archive.slice(1),trophies);
  s=act(s,"work").save;s=act(s,"pause").save;
  const parsed=api.saves.parseSaveImport(JSON.stringify(s));assert.ok(parsed.save,parsed.failure);
  s=receive(act(parsed.save,"resume").save);
  assert.deepEqual(s.inventory.harvestV112.archive.slice(1),trophies);
  assert.equal(order(s).materials.length,1);assert.equal(order(s).materials[0].partId,"CL7");
});
test("a tool quote cannot regrow or erase anatomy of an unrelated conserved trophy",()=>{
  const original=fresh(),speciesId="bad-blood-duelist",partId="mandible";
  original.inventory.harvestV112.archive.push(anatomicalLot(speciesId,partId,1,60,[{speciesId,partId:"tooth"}]));
  const before=JSON.stringify(original),paid=structuredClone(original.inventory.harvestV112);
  paid.archive[0].count=3;paid.archive[0].qualityTotal=227;
  for(const alter of [
    row=>{row.anatomyV282=api.anatomy.anatomyFootprintV282(speciesId,partId);},
    row=>{delete row.anatomyV282;},
  ]){
    const changed=structuredClone(paid);alter(changed.archive[1]);
    assert.ok(api.harvest.normalizeHarvestInventoryV112(changed),"the unrelated change is otherwise a valid archive");
    const refused=api.service.depositFieldToolServiceV1(original,changed,"CL7",{atForge:true});
    assert.equal(refused.ok,false);assert.strictEqual(refused.save,original);
    assert.equal(JSON.stringify(original),before);
  }
});
test("bone reinforcement keeps recorded and legacy lots distinct in its paid receipt through pause, import and collection",()=>{
  const original=fresh("bone"),recorded=anatomicalLot("razorback-grazer","bone",1,83);
  assert.ok(recorded.anatomyV282);
  const {anatomyV282,...legacy}=structuredClone(recorded);legacy.qualityTotal=61;
  original.inventory.harvestV112.archive=[recorded,legacy];
  const plan=api.persistence.planForgeToolReinforcementV146(original,"combined-lots");assert.ok(plan);
  let s=api.persistence.applyHunterForgeToolReinforcementV146(original,plan.quote,{atForge:true});assert.ok(s);
  assert.deepEqual(order(s).materials,[recorded,legacy]);assert.deepEqual(s.inventory.harvestV112.archive,[]);
  s=act(s,"work").save;s=act(s,"pause").save;
  const paused=api.saves.parseSaveImport(JSON.stringify(s));assert.ok(paused.save,paused.failure);
  assert.deepEqual(order(paused.save).materials,[recorded,legacy]);
  const corrupt=structuredClone(s);order(corrupt).materials[0].anatomyV282.version=2;
  assert.equal(api.saves.parseSaveImport(JSON.stringify(corrupt)).save,null);
  s=receive(act(paused.save,"resume").save);
  assert.deepEqual(order(s).materials,[recorded,legacy]);assert.equal(s.inventory.harvestV112.reinforcedTool,true);
  assert.deepEqual(s.inventory.harvestV112.archive,[]);assert.equal(s.inventory.harvestV112.toolCondition,60);
});
test("native durable commit refuses wrong owner/write failure and reconciles a lost acknowledgement",()=>{
  const s=deposit(),before=JSON.stringify(s),request=api.service.fieldToolServiceRequestV1(order(s));
  let durable,attempts=0;
  const apply=current=>act(current,"work",request).save;
  const base={current:s,expectedOwnerCreatedAt:s.createdAt,apply,
    write:next=>{attempts++;durable=next;return {persisted:false,failure:"write-failed",save:next};},
    reconcile:()=>({status:"pending"})};
  assert.equal(api.persistence.commitHunterCustomizationV146({...base,expectedOwnerCreatedAt:"other"}).ok,false);
  assert.equal(attempts,0);
  assert.equal(api.persistence.commitHunterCustomizationV146(base).ok,false);
  assert.equal(JSON.stringify(s),before);
  const recovered=api.persistence.commitHunterCustomizationV146({...base,reconcile:()=>({status:"confirmed",save:durable})});
  assert.equal(recovered.ok,true);assert.equal(recovered.recovered,true);
  assert.equal(order(recovered.save).workDone,1);
  assert.strictEqual(act(recovered.save,"work",request).save,recovered.save);
});
test("deposited tool cannot settle invented field work or be remotely collected",()=>{
  const s=deposit();
  const proof=api.harvest.deliverHarvestV112(s,[],["jungle-vey:0:flay:prey"],false,"jungle-vey",0);
  assert.equal(proof.ok,false);
  const done=act(act(act(s,"work").save,"work").save,"work").save;
  const remote=act(done,"receive",undefined,false);assert.equal(remote.ok,false);
  assert.strictEqual(remote.save,done);assert.equal(api.tools.fieldToolAvailableV111(done.inventory,"flaying-tool"),false);
});

// Real campaign writer and reconciliation with the Storage interface. The browser
// recipe below uses the same path against window.localStorage.
const storageFixture=()=>{
  const values=new Map();let mode="normal";
  const storage={
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      if(key==="field-tool-writer" && mode==="before"){mode="normal";throw new Error("simulated quota");}
      values.set(key,value);
      if(key==="field-tool-writer" && mode==="after"){mode="normal";throw new Error("lost acknowledgement");}
    },
    removeItem:key=>values.delete(key),
    clear:()=>values.clear(),
    key:index=>[...values.keys()][index]??null,
    get length(){return values.size;},
  };
  return {storage,mode:value=>{mode=value;},bytes:()=>storage.getItem("field-tool-writer")};
};
const actualWrite=(save,fixture)=>api.saves.writeSaveWithStatus(save,fixture.storage,"field-tool-writer");
test("ordinary writer cannot erase a paid deposit after observation has been refreshed",()=>{
  const fixture=storageFixture();const initial=actualWrite(fresh(),fixture);assert.equal(initial.persisted,true);
  const stale=structuredClone(initial.save);
  const submitted=actualWrite(deposit(initial.save),fixture);assert.equal(submitted.persisted,true,submitted.failure);
  api.saves.loadSave(fixture.storage,"field-tool-writer");
  const durable=fixture.bytes();
  const refusal=actualWrite({...stale,settings:{...stale.settings,masterVolume:.31}},fixture);
  assert.equal(refusal.persisted,false);assert.equal(refusal.failure,"save-conflict");
  assert.equal(fixture.bytes(),durable);
  const retained=api.saves.loadSave(fixture.storage,"field-tool-writer");
  assert.equal(api.tools.fieldToolAvailableV111(retained.inventory,"flaying-tool"),false);
  assert.equal(retained.inventory.harvestV112.archive[0].count,3);
});
test("ordinary writer rejects paid-work regression, revision jump and loss of the original",()=>{
  const fixture=storageFixture();let current=actualWrite(fresh(),fixture).save;
  current=actualWrite(deposit(current),fixture).save;const stale=structuredClone(current);
  current=actualWrite(act(current,"work").save,fixture).save;
  api.saves.loadSave(fixture.storage,"field-tool-writer");const durable=fixture.bytes();
  for(const candidate of [stale,
    {...current,inventory:{...current.inventory,fieldToolIds:[]}},
    {...current,inventory:{...current.inventory,harvestV112:{...current.inventory.harvestV112,
      fieldToolServiceV1:{...order(current),revision:order(current).revision+2}}}},
  ]){
    const denied=actualWrite(candidate,fixture);assert.equal(denied.persisted,false);
    assert.equal(fixture.bytes(),durable);
  }
});
test("pending order without the owned original fails real import and ordinary write",()=>{
  const s=deposit();s.inventory.fieldToolIds=[];
  assert.equal(api.saves.parseSaveImport(JSON.stringify(s)).save,null);
  const fixture=storageFixture();actualWrite(fresh(),fixture);const before=fixture.bytes();
  const result=actualWrite(s,fixture);assert.equal(result.persisted,false);
  assert.equal(fixture.bytes(),before);
});
test("real writer failure before setItem keeps the exact request reusable without extra work",()=>{
  const fixture=storageFixture();let current=actualWrite(fresh(),fixture).save;
  current=actualWrite(deposit(current),fixture).save;
  const request=api.service.fieldToolServiceRequestV1(order(current)),before=fixture.bytes();
  fixture.mode("before");
  const failed=actualWrite(act(current,"work",request).save,fixture);
  assert.equal(failed.persisted,false);assert.equal(failed.failure,"write-failed");assert.equal(fixture.bytes(),before);
  const retried=actualWrite(act(current,"work",request).save,fixture);assert.equal(retried.persisted,true);
  assert.equal(order(api.saves.loadSave(fixture.storage,"field-tool-writer")).workDone,1);
});
test("real after-setItem lost acknowledgement reconciles one gesture and one collection",()=>{
  const fixture=storageFixture();let current=actualWrite(fresh(),fixture).save;
  current=actualWrite(deposit(current),fixture).save;
  const commit=(s,action)=>{
    const request=api.service.fieldToolServiceRequestV1(order(s));fixture.mode("after");
    const outcome=api.persistence.commitHunterCustomizationV146({
      current:s,expectedOwnerCreatedAt:s.createdAt,apply:value=>act(value,action,request).save,
      write:value=>actualWrite(value,fixture),
      reconcile:(attempt,owner)=>api.saves.reconcileSaveWrite(attempt,owner,fixture.storage,"field-tool-writer"),
    });
    assert.equal(outcome.ok,true);assert.equal(outcome.recovered,true);
    assert.strictEqual(act(outcome.save,action,request).save,outcome.save);
    return outcome.save;
  };
  current=commit(current,"work");assert.equal(order(current).workDone,1);
  current=actualWrite(act(current,"work").save,fixture).save;
  current=actualWrite(act(current,"work").save,fixture).save;
  current=commit(current,"receive");
  const restored=api.saves.loadSave(fixture.storage,"field-tool-writer");
  assert.equal(order(restored).status,"received");
  assert.equal(restored.inventory.harvestV112.archive[0].count,3);
  assert.equal(restored.inventory.harvestV112.toolCondition,60);
});
