/** Recreate the Isles FPS model checks in a fresh temporary directory.
 * --save writes the initial evidence once, after the sources are frozen.
 * The map and camera path are fixtures. Phase changes, events, projection,
 * geometry and materials come from the production code. No profile is used. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir, mkdtemp, readFile, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = "production/fps-immersion-20261212/isles-boss";
const save = process.argv.includes("--save");
const out = save ? path.join(root, dir) : await mkdtemp(path.join(tmpdir(), "isles-boss-"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
console.log(out);
const script = `
import {TextureLoader} from "three";
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {createIslesBossV1, stepIslesBossV1} from "./app/game/isles/islesBossV1";
import {createIslesBossObserverV1} from "./app/game/isles/islesBossAppearanceV1";
import rules from "./app/game/data/islesBossesV1.json";
const loaded = [];
const load = TextureLoader.prototype.load;
TextureLoader.prototype.load = function(src, done, progress, fail) {
  return load.call(this, src, texture => { done(texture); loaded.push(src); }, progress, fail);
};
const tuning = {pitchDegrees:35,distance:100,cutawayRadius:2,cutawayMinDepth:1,cutawayFeetMargin:.1};
const map = {id:"boss-render-check",name:"stage",width:32,depth:32,tileMeters:1,kinds:[],heights:new Float32Array(),markers:{},
  sample(x,z) {
    if (x===10 && z>=10 && z<=14) return {kind:"wall",height:5};
    if (z===17 && x>0 && x<16) return {kind:"wall",height:4};
    return {kind:"road",height:0};
  }};
const canvas=document.querySelector("canvas");
const scene=createIslesSceneV1(canvas,map,tuning,{streamRadius:0});
scene.resize(960,720,1);
const observer=createIslesBossObserverV1();
const forward={x:8.5,y:0,z:9.55}, at={x:8.5,y:0,z:12.5};
let b, events=[];
function tick(dt,hits=[],lineOfSight=true) {
  const before=JSON.stringify(b);
  const step=stepIslesBossV1(rules,b,{hunter:forward,cloaked:false,moving:false,canStand:()=>false,hits,lineOfSight},dt);
  const after=JSON.stringify(step);
  observer.observe(b,step,forward);
  if (before!==JSON.stringify(b) || after!==JSON.stringify(step)) throw Error("observer mutated game state");
  b=step.state; events.push(...step.events.map(e=>e.type));
}
function start(id) {
  b=createIslesBossV1(rules,id,at,7312); tick(0); tick(.49);
}
function draw(eye=forward, vision="normal", empty=false, iso=false) {
  const pose=observer.frame(rules,b);
  const yaw=Math.atan2(at.x-eye.x,at.z-eye.z);
  const entity={id:"boss:"+b.boss,kind:"human",bossAppearance:pose,x:b.x,y:b.y,z:b.z,
    facing:Math.atan2(eye.x-b.x,eye.z-b.z),downed:b.status!=="fighting",alive:b.health>0,
    color:b.boss==="hale"?"#c9b27a":"#7a2630",scale:b.boss==="hale"&&b.phase<2?1.25:1,deadFor:1};
  const source=JSON.stringify(entity);
  scene.render({feet:eye,target:at,yaw:.15,zoomHalfHeight:4,thermal:false,vision,seconds:b.seconds,
    entities:empty?[]:[entity],firstPerson:iso?undefined:{yaw,pitch:b.status==="awaitingChoice"?-.37:-.258,fovDegrees:53}});
  if (JSON.stringify(entity)!==source) throw Error("render changed an entity");
  return {png:canvas.toDataURL("image/png").split(",")[1],pose,vision,events:events.splice(0),eye,drawCalls:scene.stats().drawCalls};
}
start("kost"); draw();
window.ready=()=>loaded.length===2;
window.capture = name => {
  if(name==="kost-oblique")return draw({x:6.11,y:0,z:10.73});
  if(name==="kost-event"){tick(.74);tick(.14);return draw();}
  if(name==="kost-gas"){tick(.01,[{weapon:"blade",damage:200}]);tick(.51);}
  if(name==="kost-knife"){tick(.01,[{weapon:"blade",damage:120}]);tick(.51);}
  if(name==="kost-fallen"){tick(.01,[{weapon:"blade",damage:110}]);}
  if(name==="hale-hunter")start("hale");
  if(name==="hale-thermal")return draw(forward,"thermal");
  if(name==="hale-concealed" || name==="empty-wall")return draw({x:11.42,y:0,z:12.5},"normal",name==="empty-wall");
  if(name==="hale-broken"){tick(.01,[{weapon:"blade",target:"shoulderGun",damage:150}]);tick(.51);}
  if(name==="hale-old-man"){tick(.01,[{weapon:"blade",damage:470}]);tick(1.1);}
  if(name==="hale-rear")return draw({x:8.5,y:0,z:15.45});
  if(name==="isometric")return draw(forward,"normal",false,true);
  return draw();
};
window.release=()=>{scene.dispose();return scene.stats().resources.resources;};
`;
const bundle = await build({stdin:{contents:script,loader:"ts",resolveDir:root},platform:"browser",logLevel:"silent",
  target:"es2022",bundle:true,format:"esm",write:false});
const assets = ["/game/props/v4/foreground-ferns.png", "/game/assets/fps/terrain-v1/surface.png"];
const sources = ["scripts/qa-fps-isles-boss-v1.mjs", "app/game/data/islesBossesV1.json", ...assets.map(x=>"public"+x),
  ...["islesBossV1","islesBossAppearanceV1","islesBossSculptV1","islesBossCostumesV1","islesBossRigV1","islesSceneV1","islesFpsSurfaceV1","islesFpsVaultV1","islesVisionV268"]
    .map(x=>"app/game/isles/"+x+".ts")];
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async file=>[file,sha(await readFile(path.join(root,file)))])));
const report = {scope:"Controlled WebGL2 scene and real encounter state. No campaign, progression, profile or performance assertion.",
  command:"node scripts/qa-fps-isles-boss-v1.mjs",sources:await hashes(),captures:[],errors:[]};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const files = new Map();
try {
  report.chromium = browser.version();
  const page = await browser.newPage({viewport:{width:960,height:720}});
  page.on("console",msg=>{if(msg.type()==="error")report.errors.push(msg.text());});
  page.on("pageerror",err=>report.errors.push(err.message));
  const origin="http://127.0.0.1:9513";
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url()), resource=url.pathname;
    if(url.origin!==origin)return route.abort();
    if(resource==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><link rel="icon" href="data:,"><canvas></canvas><script src="/qa.js" type="module"></script>'});
    if(resource==="/qa.js")return route.fulfill({contentType:"application/javascript",body:bundle.outputFiles[0].text});
    if(assets.includes(resource))return route.fulfill({contentType:"image/png",body:await readFile(path.join(root,"public",resource))});
    return route.abort();
  });
  await page.goto(origin+"/");
  await page.waitForFunction(()=>window.ready?.(),null,{timeout:45000});
  for (const [name,phase] of Object.entries({
    "kost-thermal":"thermal","kost-oblique":"thermal","kost-event":"thermal","kost-gas":"gas","kost-knife":"knife","kost-fallen":"knife",
    "hale-hunter":"hunter","hale-thermal":"hunter","hale-rear":"hunter","hale-concealed":"hunter","empty-wall":"hunter",
    "hale-broken":"broken","hale-old-man":"old-man",isometric:"old-man",
  })) {
    const {png,...info}=await page.evaluate(n=>window.capture(n),name);
    const bytes=Buffer.from(png,"base64"),file=name+".png";
    assert.equal(info.pose.phase,phase); assert.ok(info.drawCalls>0);
    if(name==="kost-event")assert.ok(info.events.includes("attack") && Math.abs(info.pose.gesture-.5)<1e-6);
    if(name==="kost-fallen")assert.ok(info.pose.fallen);
    if(name==="kost-gas")assert.ok(info.pose.gas);
    if(name==="hale-broken")assert.equal(info.pose.shoulder,false);
    if(name==="hale-old-man")assert.equal(info.pose.sees,false);
    report.captures.push({file,...info,sha256:sha(bytes)}); files.set(file,bytes);
    if(!save)await writeFile(path.join(out,file),bytes);
    console.log("OK",name,info.drawCalls);
  }
  assert.ok(files.get("hale-concealed.png").equals(files.get("empty-wall.png")), "fully hidden actor leaves no pixels");
  assert.equal(new Set(report.captures.map(c=>c.sha256)).size,report.captures.length-1);
  assert.equal(await page.evaluate(()=>window.release()),0);
  assert.deepEqual(report.errors,[]); assert.deepEqual(report.sources,await hashes());
  if(save) {
    await mkdir(path.dirname(out),{recursive:true}); await mkdir(out);
    for(const [file,bytes] of files)await writeFile(path.join(out,file),bytes,{flag:"wx"});
  }
  await writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n",{flag:"wx"});
} catch(error) {
  console.error(report.errors); throw error;
} finally { await browser.close(); }
