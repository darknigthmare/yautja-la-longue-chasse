/** Compare the production renderers on a fixed set of sight lines. The
 * foreground and population are deliberately absent. This is a material
 * fixture, complementary to the interactive host run. No game state writes.
 * Run without flags to preview under /tmp, --save to publish once. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir,mkdtemp,readFile,writeFile,copyFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import sharp from "sharp";

const root=fileURLToPath(new URL("../",import.meta.url));
const dir="production/fps-immersion-20261212/terrain";
const out=await mkdtemp(path.join(tmpdir(),"fps-immersion-terrain-"));
console.log("Comparisons",out);
const baseline="4036b7c6820b5d45c47dc42858676ec5878cb4a7";
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const git=(...args)=>execFileSync("git",["-c","gc.auto=0",...args],{cwd:root,maxBuffer:40*1024*1024});
const origin="http://fps.test";
const labels={
  forest:"Chasse   /   Canopée de Vey",
  passage:"Chasse   /   Sous une dalle de basalte",
  cinder:"Chasse   /   Cinder-12",
  surface:"Îles   /   Ruines en surface",
  cave:"Îles   /   Grottes de Verdant",
  lava:"Îles   /   Tunnels de lave d’Ember",
  metro:"Îles   /   Métro de Calder",
  interior:"Îles   /   Lodge Halcyon",
};
const deps=["app/game/fps/huntGroundV1.ts","app/game/fps/huntPassageReliefV1.ts","app/game/fps/huntFirstPersonV1.ts",
  "app/game/isles/islesSceneV1.ts","app/game/isles/islesFpsSurfaceV1.ts"];
const files=[...deps,"app/game/fps/huntPassageDepthV1.ts","app/game/isles/islesFpsVaultV1.ts",
  "scripts/qa-fps-immersion-terrain-20261212.mjs","package-lock.json"];
const sourceSha256=Object.fromEntries(await Promise.all(files.map(async file=>[file,hash(await readFile(path.join(root,file)))])));
const report={schema:1,baseline,sourceSha256,assets:{},captures:{},sheets:{},errors:[],
  scope:"Renderer fixtures. Vey and Cinder use campaign platforms. The sheltered slab and surface crossroads are controlled geometry. The four underground scenes use native place data and generators. Actors, hands and progression excluded. Baseline exchanges only the five listed renderer modules.",
  exchanged:deps,dimensions:[720,405],softwareWebGL:true};
const entry=String.raw`
import {huntFirstPersonCameraV1,drawHuntFirstPersonV1,projectHuntFirstPersonPlatformV1} from "./app/game/fps/huntFirstPersonV1";
import {worldBlueprintFor} from "./app/game/systems/worldBlueprints";
import {backgroundSourceRectForBiome,getWorldScreenAtX} from "./app/game/worldScreens";
const fetchImage=async url=>{const image=new Image();image.src="/game/"+url;await image.decode();return image;};
const stone="assets/v19/biome-decor/desert/";
const basalt="assets/v19/biome-decor/volcano/plt/plt-basalt-slab-";
const images=Promise.all(["backgrounds/jungle-depth-v4.webp","backgrounds/ruins-depth-v8.png","props/v4/foreground-ferns.png","props/v4/tree-trunk.png", "props/v4/root-platform.png","props/v4/ruin-platform.png","assets/fps/terrain-v1/surface.png",
  stone+"cov/cov-ruin-pillar-02-broad.webp",stone+"cov/cov-ruin-pillar-04-fallen.webp",stone+"plt/plt-sandstone-ledge-01-low-wide.webp","backgrounds/volcanic-depth-v4.webp",basalt+"01-low-wide.webp",basalt+"02-high-narrow.webp"].map(fetchImage));

async function hunt(id,advance=0) {
  const [jungle,ruins,ferns,trunks,root,stone,groundTexture,cover,rubble,ledge,volcano,basaltLip,basaltPier]=await images;
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");
  const forest=id==="forest",cinder=id==="cinder";
  const level=worldBlueprintFor(cinder?"volcano-bad-blood":"jungle-vey");
  const x=(forest?730:cinder?144:810)+advance;
  const camera=huntFirstPersonCameraV1({x,y:508,width:72,height:116,facing:1},width,height);
  const frame={camera,mode:advance?"mobile":"fixed",vision:"normal",maskOn:false,aim:{x:width/2,y:camera.horizon},health:100,maxHealth:100,energy:100,maxEnergy:100,ammo:null,
    weapon:"",objective:"",actors:[],markers:[],projectiles:[],drawHands(){},seconds:1,
    palette:{sky:"#263a3f",haze:"#88918a",ground:forest?"#302f1c":cinder?"#331715":"#3f3a32",platform:"#5e6250",accent:"#dfc676",danger:"#ed6f5c"},
    backdrop:forest?jungle:cinder?volcano:ruins,passageWidth:level.width,floorY:624,groundTexture,
    materials:forest||cinder?undefined:{ledge:"carved-stone",roof:"cave-basalt",cover:"wet-rock"},
    relief:forest?{}:cinder?{basaltLip,basaltPier}:{cover,rubble,ledge},
    scenery:{root,stone,placements:[],images:{},ferns:forest?ferns:null,trunks:forest?trunks:null,
      backdropBand:forest?backgroundSourceRectForBiome("jungle",getWorldScreenAtX("jungle-vey",camera.x).layers.background.band):undefined},
    platforms:forest||cinder?level.platforms:[{x:664,y:301,width:1324,height:123,collision:"solid"},{x:2060,y:540,width:300,height:24,collision:"one-way"}]};
  drawHuntFirstPersonV1(ctx,frame);
  const image=canvas.toDataURL("image/png");
  frame.seconds=180;
  drawHuntFirstPersonV1(ctx,frame);
  return {frame:image,stationary:image===canvas.toDataURL("image/png"),
    geometry:frame.platforms.map(p=>projectHuntFirstPersonPlatformV1(camera,p))};
}

import {DefaultLoadingManager} from "three";
import {createIslesSceneV1} from "./app/game/isles/islesSceneV1";
import {islesUndergroundCavesTileV1} from "./app/game/isles/islesUndergroundCavesV1";
import {islesUndergroundMetroTileV1} from "./app/game/isles/islesUndergroundMetroV1";
import {islesUndergroundInteriorsTileV1} from "./app/game/isles/islesUndergroundInteriorsV1";
import {ISLES_UNDERGROUND_ROCK_V1} from "./app/game/isles/islesUndergroundV1";
import caves from "./app/game/data/islesUndergroundCavesV1.json";
import metro from "./app/game/data/islesUndergroundMetroV1.json";
import interiors from "./app/game/data/islesUndergroundInteriorsV1.json";
const canvas=document.createElement("canvas");
const width=720,height=405, t=2;
function surface(x,z) {
  if (x===12 && z>7 && z<19 || x===20 && z>9 && z<16) return {kind:"ruin",height:4};
  if (x===18 && z===15 || x===13 && z===18) return {kind:"pillar",height:5};
  if ((x<=14 || x>=18) && (x*7 + z*11)%17===1) return {kind:"tree",height:9,ground:"jungle",base:0};
  if ((x<=14 || x>=18) && (x+z*2)%7===0) return {kind:"bush",height:1.2,ground:"jungle",base:0};
  return {kind:x===15 || x===16 ? "road" : "jungle",height:0};
}
const scenes={
  surface:[null,surface,16,10,0.12],
  cave:[caves.places[1],islesUndergroundCavesTileV1,58,108,2.1],
  lava:[caves.places[0],islesUndergroundCavesTileV1,211,268,4.0],
  metro:[metro.places[0],islesUndergroundMetroTileV1,98,31,1.32],
  interior:[interiors.places[1],islesUndergroundInteriorsTileV1,40,46,3.33],
};
async function capture(id) {
  const [place,gen,x,z,yaw]=scenes[id];
  const sample=place ? (u,v)=>gen(place,u,v,1234) ?? ISLES_UNDERGROUND_ROCK_V1 : gen;
  const map={id:place?.id??"fps-terrain",name:id,width:place?.size[0]??32,depth:place?.size[1]??32,tileMeters:t,kinds:[],heights:new Float32Array(),markers:{},sample};
  const tile=sample(x,z);
  if(tile.height>=40)throw Error(id+" out of bounds");
  const scene=createIslesSceneV1(canvas,map,{pitchDegrees:35,distance:100,cutawayRadius:2,cutawayMinDepth:1,cutawayFeetMargin:.1},{streamRadius:place?1:0});
  scene.resize(width,height,1);
  const feet={x:(x+.5)*t,y:tile.height,z:(z+.5)*t},state={target:feet,feet,yaw,zoomHalfHeight:12,firstPerson:{yaw,pitch:.016,fovDegrees:74},
    entities:[],vision:"normal",thermal:false,seconds:10,underground:place?{kind:id,floor:feet.y}:null};
  let loading=false,resolve;
  const complete=new Promise(done=>{resolve=done;});
  DefaultLoadingManager.onStart=()=>{loading=true;};
  DefaultLoadingManager.onLoad=()=>resolve();
  scene.render(state);
  if(loading)await complete;
  scene.render(state);
  const frame=canvas.toDataURL("image/png");
  const stats=scene.stats();
  const geometry={terrain:stats.terrainTriangles,instances:stats.instances,
    marker:scene.project(feet.x+Math.sin(yaw)*4,feet.y+1.9,feet.z+Math.cos(yaw)*4)};
  scene.render({...state,seconds:20});
  const stationary=frame===canvas.toDataURL("image/png");
  scene.render({...state,vision:"thermal"});
  const thermal=canvas.toDataURL("image/png");
  const moved={...feet,x:feet.x+0.57,z:feet.z+0.21};
  scene.render({...state,feet:moved,target:moved});
  const advanced=canvas.toDataURL("image/png");
  scene.dispose();
  return {frame,advanced,thermal,stationary,geometry,draw:stats.drawCalls,triangles:stats.renderTriangles,place:map.id,x,z,yaw};
}
window.capture=async id=> {
  if(scenes[id])return capture(id);
  const still=await hunt(id);
  const moved=await hunt(id,94);
  return {...still,advanced:moved.frame};
};
`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",
  args:["--disable-dev-shm-usage","--no-sandbox","--enable-unsafe-swiftshader"]});
report.chromium=browser.version();
const shots={};
async function render(legacy){
  const script=await build({stdin:{contents:entry,loader:"ts",resolveDir:root},platform:"browser",format:"iife",
    bundle:true,write:false,target:"es2022",logLevel:"silent",plugins:legacy?[{name:"prior-renderer",setup(build){
      build.onLoad({filter:/\.ts$/},({path:file})=>{
        const rel=path.relative(root,file);
        return deps.includes(rel)?{contents:git("show",baseline+":"+rel),loader:"ts"}:undefined;
      });
    }}]:[]});
  const page=await browser.newPage();
  page.on("pageerror",err=>report.errors.push(err.message));
  page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());});
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:"<html></html>"});
    assert(url.pathname.startsWith("/game/"));
    const file="public"+url.pathname,body=await readFile(path.join(root,file));
    report.assets[file]=hash(body);
    return route.fulfill({body,contentType:file.endsWith(".webp")?"image/webp":"image/png"});
  });
  await page.goto(origin+"/");
  await page.addScriptTag({content:script.outputFiles[0].text});
  const results={};
  for(const id of Object.keys(labels)){
    const {frame,advanced,thermal,geometry,...observations}=await page.evaluate(id=>window.capture(id),id);
    const decode=url=>Buffer.from(url.split(",")[1],"base64");
    const pixels=decode(frame),travel=decode(advanced);
    assert.deepEqual(report.errors,[]);
    assert(observations.stationary,id+" should be stationary");
    assert.notEqual(hash(pixels),hash(travel),id+" should show movement");
    results[id]={pixels,travel,thermal:thermal?hash(decode(thermal)):null,geometry:hash(JSON.stringify(geometry)),...observations};
    console.log(legacy?"before":"after",id,observations.draw??"Canvas");
  }
  await page.close();
  return results;
}
try{
  shots.before=await render(true);
  shots.after=await render(false);
}finally{await browser.close();}
async function difference(a,b) {
  const [left,right]=await Promise.all([a,b].map(x=>sharp(x).removeAlpha().raw().toBuffer()));
  let changed=0;
  assert.equal(left.length,right.length);
  for(let i=0;i<left.length;i+=3)if(Math.abs(left[i]-right[i])+Math.abs(left[i+1]-right[i+1])+Math.abs(left[i+2]-right[i+2])>=12)changed++;
  return Number((300*changed/left.length).toFixed(2));
}
for(const id of Object.keys(labels)){
  const a=shots.before[id],b=shots.after[id];
  assert.equal(a.geometry,b.geometry,id+" native projection");
  assert.equal(a.thermal,b.thermal,id+" thermal map");
  if(b.draw){assert(b.draw<=a.draw+1);assert(b.triangles<=a.triangles+2);}
  const changed=await difference(a.pixels,b.pixels);
  assert(changed>1,id+" insufficient change");
  const {pixels,travel,...info}=b;
  report.captures[id]={...info,priorCalls:a.draw,priorTriangles:a.triangles,prior:hash(a.pixels),current:hash(pixels),
    advanced:hash(travel),changedPercent:changed,travelPercent:await difference(pixels,travel)};
}
async function sheet(name,rows,travel=false){
  const w=720,h=405,g=16,head=96,label=37,width=w*2+3*g,height=head+rows.length*(h+label+g);
  const layers=[],text=[];
  const caption=(x,y,size,color,content)=>text.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+content+'</text>');
  caption(g,34,22,"#ece4cf",travel?"Parallaxe au déplacement":"Profondeur des passages");
  caption(g,76,15,"#a3b6b5",travel?"POINT DE DÉPART":"AVANT   /   4036b7c6");
  caption(2*g+w,76,15,"#83dbbe",travel?"APRÈS DÉPLACEMENT":"APRÈS   /   MÊME CAMÉRA");
  for(const [index,id] of rows.entries()){
    const top=head+index*(h+label+g);
    caption(g,top+22,17,"#d1b483",labels[id]);
    layers.push({input:travel?shots.after[id].pixels:shots.before[id].pixels,top:top+label,left:g},
      {input:travel?shots.after[id].travel:shots.after[id].pixels,top:top+label,left:g*2+w});
  }
  const svg='<svg width="'+width+'" height="'+height+'" xmlns="http://www.w3.org/2000/svg"><g font-family="DejaVu Sans">'+text.join("")+'</g></svg>';
  const bytes=await sharp({create:{width,height,channels:3,background:"#0b1318"}})
    .composite([{input:Buffer.from(svg)},...layers]).jpeg({quality:91,chromaSubsampling:"4:4:4"}).toBuffer();
  report.sheets[name]=hash(bytes);
  await writeFile(path.join(out,name),bytes);
}
await sheet("surface.jpg",["forest","passage","cinder","surface"]);
await sheet("underground.jpg",["cave","lava","metro","interior"]);
await sheet("parallax.jpg",["forest","passage","cave","metro"],true);
for(const [file,sha] of Object.entries({...report.assets,...sourceSha256}))assert.equal(hash(await readFile(path.join(root,file))),sha,file+" changed");
report.passed=true;
await writeFile(path.join(out,"report.json"),JSON.stringify(report,null,2)+"\n");
if(process.argv.includes("--save")){
  await mkdir(path.dirname(path.join(root,dir)),{recursive:true});
  await mkdir(path.join(root,dir));
  for(const name of [...Object.keys(report.sheets),"report.json"])await copyFile(path.join(out,name),path.join(root,dir,name));
}
console.log("PASS",out);
