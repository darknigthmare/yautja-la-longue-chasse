import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const {outputFiles}=await build({stdin:{contents:`
  export * from "./fpsBossFacingV1";
  export * from "./huntGateV1";`,resolveDir:"app/game/fps"},bundle:true,format:"esm",platform:"node",write:false});
const {fpsBossSheetV1,fpsBossPoseV1,paintFpsBossV1,huntGateLayersV1,mappedHuntGatesV1,HUNT_GATE_SHEET_V1}=await import(
  "data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const sheets=JSON.parse(await readFile("app/game/data/fpsBossFacingV1.json","utf8"));
const body=Object.freeze({x:10,y:15,width:70,height:135,facing:-1,alive:true,active:true,velocityX:0,hitFlash:0,
  restrainedUntil:0,telegraph:0});
const cue=Object.freeze({seconds:20,facing:1,windup:1,reducedMotion:false,grounded:true});
const sheet=sheets[0],image={complete:true,naturalWidth:sheet.width,naturalHeight:sheet.height};

test("eight distinct portraits, 72 nonoverlapping cells with verified sources and anchors",async()=>{
  assert.equal(new Set(sheets.map(s=>s.id)).size,8);
  for(const s of sheets){
    assert.deepEqual(fpsBossSheetV1(s.id),s);
    assert.equal(s.frames.length,9);
    for(const [src,hash] of [[s.source,s.sourceSha256],[s.src,s.sha256]]){
      const bytes=await readFile("public"+src);
      assert.equal(createHash("sha256").update(bytes).digest("hex"),hash,src);
      if(src===s.src)assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[s.width,s.height]);
    }
    for(const [i,a] of s.frames.entries()){
      assert.ok(a.x>=0&&a.y>=0&&a.width>64&&a.height>64&&a.x+a.width<=s.width&&a.y+a.height<=s.height);
      assert.ok(a.anchor>0&&a.anchor<a.width&&a.feet<=a.height&&a.feet>a.height*.88);
      for(const b of s.frames.slice(i+1))assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y);
    }
  }
});

test("unknown, dormant and dead actors preserve host art. A missing or stale sheet stays on the native fallback",async()=>{
  let calls=0;
  const bank={},load=async()=>{calls++;return {...image,naturalWidth:3};};
  const paint=(id,b)=>paintFpsBossV1(null,id,b,cue,1,bank,load);
  assert.equal(paint(sheet.id+"-copy",body),false);
  assert.equal(paint(sheet.id,{...body,alive:false}),false);
  assert.equal(paint(sheet.id,{...body,active:false}),false);
  assert.equal(calls,0);
  assert.equal(paint(sheet.id,body),false);
  await Promise.resolve();
  assert.equal(paint(sheet.id,body),false);
  assert.equal(calls,1);
});

test("telegraphs, reaction priority, expired rush, recovery and reversed camera use simulation time",()=>{
  for(const {id} of sheets){
    const pose=(e={},c={})=>fpsBossPoseV1(id,{...body,...e},{...cue,...c});
    assert.equal(pose().index,0);
    const warning={telegraph:.8,pendingAttackId:"native"};
    assert.equal(pose(warning).index,5);
    assert.equal(pose({...warning,telegraph:.1}).index,2);
    assert.equal(pose({...warning,nettedUntilV275:23}).phase,"held");
    assert.equal(pose({...warning,hitStunSeconds:.2,restrainedUntil:25}).phase,"impact");
    assert.equal(pose({authoredChargeV1:{until:21}}).phase,"rush");
    assert.equal(pose({authoredChargeV1:{until:20}}).phase,"guard");
    assert.equal(pose({authoredAttackAtV1:19.95}).col,2);
    assert.equal(pose({}, {lastAction:19.8}).col,1);
    assert.equal(pose({}, {lastAction:19.7}).phase,"guard");
    assert.equal(pose({}, {facing:-1}).row,2);
    assert.notEqual(pose(warning).mirror,pose({...warning,facing:1},{facing:-1}).mirror);
    assert.equal(pose({velocityX:85}).row,1);
    assert.equal(pose({velocityX:85,facing:1}).row,2);
    assert.equal(pose({velocityX:-150},{reducedMotion:true}).index,0);
    assert.equal(pose({velocityX:-150},{grounded:false}).sway,0);
    assert.equal(pose(warning,{reducedMotion:true}).index,5);
    assert.deepEqual(pose({velocityX:-140}),pose({velocityX:-140}));
  }
});

test("the measured foot pivot stays on the world support and the body keeps its resting scale",()=>{
  const cell=sheet.frames[5],scale=body.height/sheet.frames[3].feet;
  const calls=[];
  const ctx={globalAlpha:1,save(){},restore(){},translate(...args){calls.push(args);},rotate(){},scale(){},
    beginPath(){},ellipse(){},fill(){},drawImage(...args){calls.push(args);}};
  assert.equal(paintFpsBossV1(ctx,sheet.id,{...body,telegraph:.9,pendingAttackId:"native"},cue,
    .72,{[sheet.src]:image},assert.fail),true);
  assert.deepEqual(calls,[[45,150],[image,cell.x,cell.y,cell.width,cell.height,-cell.anchor*scale,
    -cell.feet*scale,cell.width*scale,cell.height*scale]]);
  assert.equal(ctx.globalAlpha,.72);
});

test("the native gate masks only the obstructed interval, on both approaches, with or without art",async()=>{
  const plate={kind:"pressure-plate",id:"plate",x:61,width:60};
  const door={kind:"sealed-door",plateId:"plate",id:"door",x:182,width:36,height:320};
  const level={authoredScene:{missionKey:"AME-P-M05"},terrain:{primitives:[plate,door]}};
  assert.ok(mappedHuntGatesV1(level));
  assert.equal(mappedHuntGatesV1({...level,terrain:{primitives:[door]}}),false);
  assert.equal(mappedHuntGatesV1({...level,terrain:{primitives:[door,plate,{kind:"other"}]}}),false);
  const bytes=await readFile("public"+HUNT_GATE_SHEET_V1.src);
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1536,1024]);
  for(const facing of [-1,1]){
    const terrain=Object.freeze({pressedPlateIds:["plate"],openedAt:{door:1}});
    const bank={},cam={near:4,far:980,facing,x:facing===1?0:400,eyeY:220};
    const gate=(time,still=false)=>huntGateLayersV1(level,terrain,cam,320,time,still,bank,async()=>null);
    const target={x:facing===1?400:0,y:220};
    assert.equal(gate(.8).actors.length,2);
    assert.equal(gate(.8).blocks(target),true);
    assert.equal(gate(1.3).blocks(target),true);
    assert.equal(gate(1.3).blocks({...target,y:0}),false);
    assert.equal(gate(.8).blocks({...target,x:cam.x+50*facing}),false);
    assert.equal(gate(1.61).blocks(target),false);
    assert.equal(gate(1.3,true).blocks(target),false);
    assert.deepEqual(terrain,{pressedPlateIds:["plate"],openedAt:{door:1}});
  }
});
