import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {createRequire} from "node:module";
const bundle=await build({stdin:{contents:'export {FighterCard} from "./app/game/PitCanvas";export {refreshPitDlc} from "./app/game/systems/pitDlcRuntime";export {PIT_OPTIONAL_DLC_PACKS} from "./app/game/systems/pitDlcCatalogue";export {createElement} from "react";export {renderToStaticMarkup} from "react-dom/server";',loader:"tsx",resolveDir:process.cwd()},bundle:true,write:false,platform:"node",format:"cjs",jsx:"automatic",loader:{".module.css":"empty"},logLevel:"silent"});
const evaluated={exports:{}};
new Function("require","module","exports",bundle.outputFiles[0].text)(createRequire(import.meta.url),evaluated,evaluated.exports);
const {FighterCard,createElement,renderToStaticMarkup,refreshPitDlc,PIT_OPTIONAL_DLC_PACKS}=evaluated.exports;
// DLC gating (The PIT pack split): expansion fighters render a locked silhouette until their pack is installed.
// These tests cover the installed artwork, so publish a native-scanner status with every pack installed.
globalThis.location={protocol:"yautja:"};
await refreshPitDlc(async()=>({ok:true,json:async()=>({schemaVersion:1,packs:PIT_OPTIONAL_DLC_PACKS.map(pack=>({id:pack.id,status:"installed"}))})}));
delete globalThis.location;
const card=(fighterId,side)=>renderToStaticMarkup(createElement(FighterCard,{fighterId,side}));
test("actual selection preserves three V23 plates and aims their right-hand cards toward the opponent",()=>{
 for(const id of ["jungle-hunter","berserker","wolf"]){
  const left=card(id,"GAUCHE"),right=card(id,"DROITE");
  assert.match(left,new RegExp("/v23/pit/fighters/"+id+"-key-art.webp"));
  assert.match(right,/data-native-facing="right"/);assert.match(right,/data-facing="left"/);
  assert.match(left,/data-facing="right"/);assert.doesNotMatch(right,/film-plates/);
 }
});
test("actual selection falls back to exact-ID V5 cutouts and preserves frontal illustrations",()=>{
 for(const id of ["scar","celtic","feral-hunter","falconer","kok-warlord"]){
  const right=card(id,"DROITE");assert.match(right,new RegExp("/film-plates/"+id+".png"));
  assert.match(right,/data-fighter-art="static-bitmap"/);
  assert.doesNotMatch(right,/Image à produire/);
  if(["feral-hunter","kok-warlord"].includes(id)){assert.match(right,/data-native-facing="neutral"/);assert.match(right,/data-facing="neutral"/);}
  else assert.match(right,/data-facing="left"/);
 }
});
test("the five previously missing fighters now select their own V31 image without a mask glyph",()=>{
 for(const id of ["scarface", "stone-heart", "valkyrie", "witch", "enforcer"]) for(const side of ["GAUCHE", "DROITE"]) {
  const html=card(id,side);
  assert.match(html,new RegExp("/game/sprites/v31/film-plates/"+id+".png"));
  assert.match(html,/data-fighter-art="static-bitmap"/);
  assert.match(html,/data-native-facing="right"/);
  assert.match(html,side==="DROITE"?/data-facing="left"/:/data-facing="right"/);
  assert.doesNotMatch(html,/mask-glyph|Image à produire/);
 }
});

test("actual City Hunter selection uses the repaired V31 combat plate on both sides", () => {
 for (const side of ["GAUCHE", "DROITE"]) {
  const html = card("city-hunter", side);
  const rightCard = side === "DROITE";
  // An installed pack serves the same plate from its own asset root.
  assert.match(html, rightCard ? /src="(?:\/game\/dlc\/the-pit\/pit-city-hunter\/assets)?\/game\/sprites\/v31\/film-plates\/city-hunter-left.png"/ : /src="(?:\/game\/dlc\/the-pit\/pit-city-hunter\/assets)?\/game\/sprites\/v31\/film-plates\/city-hunter.png"/);
  assert.match(html, rightCard ? /width="1098"/ : /width="987"/);
  assert.match(html, rightCard ? /height="1493"/ : /height="1568"/);
  assert.match(html, /data-fighter-art="static-bitmap"/);
  assert.match(html, rightCard ? /data-native-facing="left"/ : /data-native-facing="right"/);
  assert.match(html, side === "DROITE" ? /data-facing="left"/ : /data-facing="right"/);
  assert.doesNotMatch(html, /\/v23\/|\/v5\//);
 }
});


test("atlas portraits own their loading notice without falsely asking for a static plate", () => {
 for (const id of ["tracker", "greyback", "theta", "machiko-noguchi"]) for (const side of ["GAUCHE", "DROITE"]) {
  const html = card(id, side);
  assert.match(html, /data-fighter-art="authored-idle-pose"/);
  assert.match(html, /<canvas/);
  assert.doesNotMatch(html, /Image à produire|mask-glyph/);
 }
});
