import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const {outputFiles}=await build({entryPoints:["app/game/fps/fpsEnemyFacingV1.ts"],bundle:true,format:"esm",platform:"node",write:false});
const {fpsEnemySheetV1,fpsEnemyCellV1,huntEnemyViewV1,paintHuntEnemyFacingV1}=await import(
  "data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const sheets=JSON.parse(await readFile("app/game/data/fpsEnemyFacingV1.json","utf8"));
const body=Object.freeze({x:10,y:15,width:70,height:135,facing:-1});
const sheet=sheets[0],image={complete:true,naturalWidth:sheet.width,naturalHeight:sheet.height};

test("all 81 cells use exact roster identities, intact sources and disjoint padded rectangles",async()=>{
  assert.equal(new Set(sheets.map(s=>s.id)).size,9);
  for(const s of sheets){
    assert.deepEqual(fpsEnemySheetV1(s.id),s);
    assert.equal(s.frames.length,9);
    for(const [src,hash] of [[s.source,s.sourceSha256],[s.src,s.sha256]]){
      const bytes=await readFile("public"+src);
      assert.equal(createHash("sha256").update(bytes).digest("hex"),hash,src);
      if(src===s.src)assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[s.width,s.height]);
    }
    for(const [i,a] of s.frames.entries()){
      assert.ok(a.x>=0&&a.y>=0&&a.width>64&&a.height>64&&a.x+a.width<=s.width&&a.y+a.height<=s.height);
      assert.ok(s.frames.slice(i+1).every(b=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y));
    }
  }
  for(const id of ["AME-P03-boss","colonial-patrol","xeno","constructor",""])assert.equal(fpsEnemySheetV1(id),null);
});

test("front, inward three-quarter and retreat are stable when the hunter changes direction",()=>{
  for(const facing of [-1,1]){
    const target={...body,facing:-facing};
    for(const [step,col] of [0,1,0,2,0].entries()){
      assert.deepEqual(huntEnemyViewV1(target,facing,0,step),{index:col,mirror:false});
      for(const side of [-50,50]){
        assert.deepEqual(huntEnemyViewV1(target,facing,side,step),{index:col+3,mirror:side>0});
        assert.deepEqual(huntEnemyViewV1({...target,facing},facing,side,step),{index:col+6,mirror:false});
      }
    }
  }
  assert.deepEqual(fpsEnemyCellV1(.5,3,true),{index:5,mirror:true});
});

test("only visible known sources load, once per bank, with a fallback on failure or stale dimensions",async()=>{
  for(const result of [null,{...image,complete:false},{...image,naturalWidth:10},"reject",image]){
    const bank={},requested=[];
    const load=async src=>{requested.push(src);if(result==="reject")throw Error("missing");return result;};
    const ctx={globalAlpha:1,save(){},restore(){},translate(){},drawImage(){}};
    const render=id=>paintHuntEnemyFacingV1(ctx,id,body,1,0,0,1,bank,load);
    assert.equal(render("other"),false);assert.equal(requested.length,0);
    assert.equal(render(sheet.id),false);assert.equal(render(sheet.id),false);
    await Promise.resolve();
    assert.equal(render(sheet.id),result===image);
    assert.deepEqual(requested,[sheet.src]);
  }
});

test("feet stay on their world anchor, aspect and alpha survive mirroring, even on a failed draw",()=>{
  const calls=[],bank={[sheet.src]:image};
  let saved;
  const ctx={globalAlpha:.8,save(){saved=this.globalAlpha;},restore(){this.globalAlpha=saved;calls.push("restore");},
    translate(...args){calls.push(args);},scale(...args){calls.push(args);},
    drawImage(img,...args){assert.equal(img,image);calls.push(this.globalAlpha,args);}};
  const render=()=>paintHuntEnemyFacingV1(ctx,sheet.id,body,1,60,3,.5,bank,assert.fail);
  assert.equal(render(),true);
  const c=sheet.frames[5],width=body.height*c.width/c.height;
  assert.deepEqual(calls,[[45,150],[-1,1],.4,[c.x,c.y,c.width,c.height,-width/2,-135,width,135],"restore"]);
  assert.equal(ctx.globalAlpha,.8);
  ctx.drawImage=()=>{throw Error("context lost");};
  assert.throws(render,/context lost/);assert.equal(ctx.globalAlpha,.8);assert.equal(calls.at(-1),"restore");
});
