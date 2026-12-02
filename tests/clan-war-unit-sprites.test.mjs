import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import sharp from "sharp";

const packed=await build({stdin:{contents:[
 "export * from './app/game/systems/clanWarUnitSprites';",
 "export {default as ClanWarUnitSprite} from './app/game/ClanWarUnitSprite';",
 "export * from './app/game/systems/clanWarBibleV6';",
].join("\n"),resolveDir:process.cwd()},bundle:true,write:false,
 format:"esm",platform:"node",target:"es2022",jsx:"automatic",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(packed.outputFiles[0].text).toString("base64"));
const manifest=JSON.parse(await readFile("public/game/p0-sprites-20261113/manifest.json","utf8"));
const all=api.CLAN_WAR_UNIT_SPRITES.entries;

test("all 30 W3 identities use their own two authored source cells, with native provenance intact",()=>{
 assert.equal(all.length,60);
 assert.equal(new Set(all.map(entry=>entry.unitId)).size,30);
 assert.equal(api.CLAN_WAR_UNIT_SPRITES.humanArtValidated,false);
 assert.equal(api.CLAN_WAR_UNIT_SPRITES.canonCertified,false);
 assert.equal(api.CLAN_WAR_UNIT_SPRITES.mirrored,false);
 assert.equal(api.CLAN_WAR_UNIT_SPRITES.pixelEditingPerformed,false);
 assert.equal(api.CLAN_WAR_UNIT_SPRITES.pose,"single-static-pose");
 for(const unit of api.DEFAULT_WAR_RULES_V6.units){
  for(const facing of ["left","right"]){
   const source=api.clanWarUnitSpriteSource(unit.id,facing,unit.name);
   assert(source,unit.id+" "+facing);
   const original=manifest.assets.find(entry=>entry.id===source.id);
   assert(original);
   assert.equal(original.sourceId,unit.id);
   assert.equal(source.label,unit.name);
   assert.equal(source.src,original.src);
   assert.equal(source.sha256,original.sha256);
   assert.deepEqual(source.sourceRect,original.sourceRect);
   assert.deepEqual(source.bounds,original.alpha.bounds16);
   assert.deepEqual(source.groundPivot,original.suggestedAlphaBottomPivot);
   assert.equal(source.bibleRow,original.sourceRows.find(row=>row.sheet==="Unités de guerre").row);
   assert.equal(original.view.wasMirror,false);
   assert.equal(original.frames,1);
   assert.equal(original.animated,false);
   assert.equal(original.alpha.edgePixels16,0);
   assert.equal(source.src.includes("-left.png"),facing==="left");
  }
  assert.equal(api.clanWarUnitSpriteSource(unit.id,"right","Un autre personnage"),null,
   "A private source replacement must opt into its own art");
 }
 for(const id of ["RTS-U01","W3-U00","W3-U31","unknown"])assert.equal(api.clanWarUnitSpriteSource(id,"right"),null);
 assert.equal(api.clanWarUnitSpriteSource("W3-U01","north"),null);
});

test("the 10 reused native images retain their exact bytes, alpha and sheet dimensions",async()=>{
 const byPath=new Map(all.map(entry=>[entry.src,entry]));
 assert.equal(byPath.size,10);
 for(const [src,entry] of byPath){
  const bytes=await readFile("public"+src);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256,src);
  const metadata=await sharp(bytes).metadata();
  assert.equal(metadata.width,entry.sheetSize[0],src);
  assert.equal(metadata.height,entry.sheetSize[1],src);
  assert.equal(metadata.hasAlpha,true,src);
 }
});

test("grounded atlas rendering clips only its own cell, preserves facing, and exposes the real label",()=>{
 for(const source of all){
  const geometry=api.clanWarUnitSpriteGeometry(source,72);
  assert.equal(geometry.scale,.15,"All authored poses share a fixed physical scale");
  const label=source.label+" · membre <A> · vie 7";
  const html=renderToStaticMarkup(React.createElement(api.ClanWarUnitSprite,{
   unitId:source.unitId,facing:source.facing,ground:{x:200,y:175},
   bodyHeight:72,label,expectedSourceLabel:source.label,
  }));
  assert(html.includes('viewBox="'+source.sourceRect.join(" ")+'"'));
  assert(html.includes('href="'+source.src+'"'));
  assert(html.includes('data-clan-war-facing="'+source.facing+'"'));
  assert(html.includes('data-clan-war-pose="static"'));
  assert(html.includes('data-clan-war-source-sha256="'+source.sha256+'"'));
  assert(html.includes('&lt;A&gt;'),"React must escape player-visible labels");
  assert(!html.includes("scale(-1"),"Left orientation is authored, never mirrored");
  const x=Number(html.match(/<svg[^>]*\bx="([^"]+)"/)?.[1]);
  const y=Number(html.match(/<svg[^>]*\by="([^"]+)"/)?.[1]);
  assert(Math.abs(x+geometry.anchorX-200)<1e-9);
  assert(Math.abs(y+geometry.anchorY-175)<1e-9);
  assert.equal((html.match(/<image /g)??[]).length,1);
 }
 const crouched=api.clanWarUnitSpriteGeometry(api.clanWarUnitSpriteSource("W3-U04","right"),72);
 const standing=api.clanWarUnitSpriteGeometry(api.clanWarUnitSpriteSource("W3-U01","right"),72);
 assert(crouched.visibleHeight<standing.visibleHeight,
  "A crouched source must not be stretched up to a standing source's height");
 const hidden=renderToStaticMarkup(React.createElement(api.ClanWarUnitSprite,{
  unitId:"W3-U01",facing:"right",decorative:true,
 }));
 assert(hidden.includes('aria-hidden="true"'));assert(!hidden.includes('role="img"'));
 assert.equal(renderToStaticMarkup(React.createElement(api.ClanWarUnitSprite,{
  unitId:"RTS-U01",facing:"right",
 })),"");
 assert.equal(renderToStaticMarkup(React.createElement(api.ClanWarUnitSprite,{
  unitId:"W3-U01",facing:"right",expectedSourceLabel:"Autre source",
 })),"");
 assert.equal(renderToStaticMarkup(React.createElement(api.ClanWarUnitSprite,{
  unitId:"W3-U01",facing:"right",ground:{x:NaN,y:0},
 })),"");
});
