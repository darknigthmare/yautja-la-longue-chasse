import assert from "node:assert/strict";
import test from "node:test";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {build} from "esbuild";

const historical=await readFile("production/fps-followup-20261210/bleeding/BOSS-BASELINE-SOURCE.txt");
assert.equal(createHash("sha256").update(historical).digest("hex"),"28b91848df58d76874bcb254c510f542c032935e99f618c98fe9f18c453a6e17");
assert.equal(createHash("sha1").update(`blob ${historical.length}\0`).update(historical).digest("hex"),"d042d6f5896f2a30ab9263df9a0f1f7199cca984");
async function compile(contents){
  const bundle=await build({stdin:{contents,resolveDir:resolve("app/game/isles"),loader:"ts"},
    bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
  return import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
}
const [b,old]=await Promise.all([compile('export * from "./islesBossV1";'),compile(historical.toString("utf8"))]);
const rules=JSON.parse(await readFile("app/game/data/islesBossesV1.json","utf8"));
const at={x:100,y:-4,z:200};
const input=hits=>({hunter:{x:120,y:-4,z:200},cloaked:false,moving:false,hits});
const body=(damage,weapon="blade")=>({damage,weapon});
const fresh=(id="hale")=>b.createIslesBossV1(rules,id,at,1962);

test("boss receipts keep original impact indices and exclude damage to a separate part",()=>{
  const state=fresh(),hits=[body(0),{damage:20,weapon:"blade",target:"shoulderGun"},body(40,"plasma"),body(20)],receipts=[];
  const result=b.stepIslesBossV1(rules,state,{...input(hits),onHitApplied:(...args)=>receipts.push(args)},.05);
  assert.deepEqual(receipts,[[2,600,590],[3,590,585]]);
  assert.deepEqual(result.appliedHitsV284,[
    {index:1,target:"shoulderGun",healthBefore:150,healthAfter:130},
    {index:2,target:"body",healthBefore:600,healthAfter:590},
    {index:3,target:"body",healthBefore:590,healthAfter:585},
  ],"the shared contact ledger retains both part and body impacts exactly once");
  assert.equal(result.state.parts.shoulderGun,130);
  assert.equal(result.state.health,585);
  assert.equal(state.health,600,"receipts observe resolved cloned state, not a second health owner");
  assert.deepEqual(result,b.stepIslesBossV1(rules,state,input(hits),.05),"observing impacts cannot alter native state/events");
});

test("phase health floors and disarmed final choices never forge a body-health receipt",()=>{
  const receipts=[],hits=[body(1000),body(40),{damage:999,weapon:"plasma",target:"shoulderGun"}];
  const first=b.stepIslesBossV1(rules,fresh(),{...input(hits),onHitApplied:(...args)=>receipts.push(args)},.05);
  assert.deepEqual(receipts,[[0,600,420]],"the capped second blow and the part destruction do not injure the body");
  const broken=b.stepIslesBossV1(rules,first.state,input([body(1000)]),.05).state;
  assert.equal(broken.status,"awaitingChoice");
  const finalReceipts=[];
  const final=b.stepIslesBossV1(rules,broken,{...input([body(1)]),onHitApplied:(...args)=>finalReceipts.push(args)},.05);
  assert.equal(final.state.status,"resolved");
  assert.deepEqual(finalReceipts,[],"finishing a narrative choice is not a surviving blade-contact wound");
});

test("a lethal body impact reports actual health once and no subsequent hit can claim the kill",()=>{
  const receipts=[],hits=[body(419),body(200),body(5)];
  const out=b.stepIslesBossV1(rules,fresh("kost"),{...input(hits),onHitApplied:(...args)=>receipts.push(args)},.05);
  assert.deepEqual(receipts,[[0,420,1],[1,1,0]]);
  assert.equal(out.state.health,0);assert.equal(out.state.status,"defeated");
  assert.equal(out.events.filter(e=>e.type==="defeated").length,1);
  const late=[];b.stepIslesBossV1(rules,out.state,{...input(hits),onHitApplied:(...args)=>late.push(args)},.05);
  assert.deepEqual(late,[]);
});

test("without a callback native boss state and events remain byte-identical to the exact f92ec49e source",()=>{
  for(const id of ["kost","hale"]){
    let a=old.createIslesBossV1(rules,id,at,1962),current=fresh(id);
    assert.equal(JSON.stringify(a),JSON.stringify(current));
    for(let frame=0;frame<360;frame++){
      const hits=frame%17===0?[body(23)]:frame%29===0?[{damage:35,weapon:"plasma",target:"shoulderGun"}]:[];
      const data={...input(hits),moving:frame%3===0,cloaked:frame%5===0,hunter:{x:100+frame%40,y:-4+(frame%11===0?2:0),z:200}};
      const previous=old.stepIslesBossV1(rules,a,data,.05),actual=b.stepIslesBossV1(rules,current,data,.05);
      const {appliedHitsV284,...native}=actual;
      assert.deepEqual(native,previous,`${id} frame ${frame}`);
      assert.equal(JSON.stringify(native),JSON.stringify(previous),`${id} serialized frame ${frame}`);
      a=previous.state;current=actual.state;
    }
  }
});
