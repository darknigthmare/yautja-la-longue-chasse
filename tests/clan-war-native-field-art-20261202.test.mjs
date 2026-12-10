import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {build} from "esbuild";
import sharp from "sharp";
const projection=JSON.parse(readFileSync("app/game/data/clanWarFieldArt.json","utf8"));
const source=JSON.parse(readFileSync("public/game/p0-sprites-20261113/manifest.json","utf8"));
const bible=JSON.parse(readFileSync("app/game/clanWarBibleV6Source.json","utf8"));
const bundle=await build({stdin:{contents:"export * from './app/game/systems/clanWarFieldArt'; export * from './app/game/ClanWarFieldSprite';",resolveDir:process.cwd()},bundle:true,write:false,format:"esm",platform:"node",target:"es2022",logLevel:"silent",jsx:"automatic"});
const api=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
test("original prop states and structure identities bind exact authored images, without changing production approval",()=>{
 assert.equal(projection.entries.length,30);
 assert.equal(projection.entries.filter(item=>item.kind==="props").length,12);
 assert.equal(projection.entries.filter(item=>item.kind==="structures").length,18);
 assert.equal(projection.humanArtValidated,false);assert.equal(projection.canonCertified,false);
 assert.equal(projection.artStatus,"generated-candidate");assert.equal(projection.animated,false);
 assert.equal(source.humanArtValidated,false);assert.equal(source.canonCertified,false);
 assert.equal(source.runtimeIntegrated,false,"The historical generation manifest is retained as historical evidence");
 for(const entry of projection.entries){
  const original=source.assets.find(item=>item.id===entry.id);
  assert.ok(original,entry.id);assert.equal(entry.src,original.src);
  assert.equal(entry.path,original.path);assert.equal(entry.sha256,original.sha256);
  assert.deepEqual(entry.sourceRect,original.sourceRect);
  assert.equal(entry.width,original.width);assert.equal(entry.height,original.height);
  assert.equal(entry.animated,false);assert.equal(entry.frames,1);
  assert.deepEqual(entry.pivot,original.suggestedAlphaBottomPivot??original.pivot);
  assert.equal(entry.src,"/"+entry.path.slice("public/".length));
  if(entry.kind==="structures"){
   const row=bible.entries.find(item=>item.id===entry.id&&item.sheet==="Structures de guerre");
   assert.ok(row,entry.id);assert.equal(entry.sourceDesignId,row.id);
   assert.equal(entry.label,row.title);
  }
  assert.equal(api.clanWarFieldArt(entry.id,entry.kind)?.sha256,entry.sha256);
 }
});
test("all twelve native props and the three original structure pages retain source pixels, size and alpha",async()=>{
 const paths=new Map(projection.entries.map(entry=>[entry.path,entry]));
 assert.equal(paths.size,15);
 for(const [path,entry] of paths){
  const bytes=readFileSync(path);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256,path);
  const meta=await sharp(bytes).metadata();
  assert.equal(meta.width,entry.width);assert.equal(meta.height,entry.height);
  assert.equal(meta.hasAlpha,true,path);
 }
 for(const entry of projection.entries){
  const [x,y,width,height]=entry.sourceRect;
  assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&width>0&&height>0);
  assert.ok(x>=0&&y>=0&&x+width<=entry.width&&y+height<=entry.height);
  const {data,info}=await sharp(entry.path).extract({left:x,top:y,width,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=0,clear=0;
  for(let i=3;i<data.length;i+=info.channels){if(data[i]>16)visible++;if(data[i]===0)clear++;}
  assert.ok(visible>width*height*.02,entry.id+" needs a visible authored body");
  assert.ok(clear>0,entry.id+" requires original transparency");
 }
});
test("field prop URLs are selected from native records and cannot be supplied by a save",()=>{
 for(const id of api.FIELD_SPRITE_IDS){
  const entry=projection.entries.find(item=>item.id===id&&item.kind==="props");assert.ok(entry);
  assert.equal(api.fieldSpriteUrl(id),entry.src);assert.equal(api.nativeFieldSpriteUrl(id),entry.src);
 }
 for(const bad of ["../main","https://example.com/","unknown","W3-S01",null]){
  assert.throws(()=>api.fieldSpriteUrl(bad),RangeError);
 }
 for(const bad of ["W3-S99","W3-U01","../main","https://example.com/"])
  assert.equal(api.clanWarFieldArt(bad),null);
});
