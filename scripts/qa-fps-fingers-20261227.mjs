/** Controlled render studies, with the native perspective painter and HUD.
 * Use --save to publish the WebP frames after reviewing the temporary run. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output = process.argv.includes("--save") ? "production/fps-chasses-20261227/mains" :
  await mkdtemp(path.join(tmpdir(),"fps-griffes-"));
await mkdir(output,{recursive:true});
console.log(output);
const sha = bytes=>createHash("sha256").update(bytes).digest("hex");
const {outputFiles} = await build({stdin:{contents:`
  export {observeFpsGripV1} from "./app/game/fps/fpsGripGestureV1";
  export {drawFpsHandsV1,resolveFpsHandsLayoutV1,fpsHandsAssetPathsV1} from "./app/game/fps/fpsHandsV1";
  export {huntFirstPersonCameraV1,drawHuntFirstPersonV1} from "./app/game/fps/huntFirstPersonV1";
`,resolveDir:process.cwd()},bundle:true,format:"iife",platform:"browser",write:false,globalName:"game"});
const sources=["scripts/qa-fps-fingers-20261227.mjs","app/game/data/fpsGripHandArtV1.json",
  ...["fpsHandsV1","fpsGripGestureV1","fpsFingerPoseV1","fpsFingerRigV1","fpsHandAssetsV1",
    "fpsGripProfilesV1","fpsGripHandArtRegistrationsV1"].map(f=>"app/game/fps/"+f+".ts")];
const hashes=async()=>Object.fromEntries(await Promise.all(sources.map(async file=>[file,sha(await readFile(file))])));
const initial=await hashes();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
try{
  const page=await browser.newPage(),errors=[],assets={};
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="http://hands.local")return route.abort();
    if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:"<!doctype html>"});
    const file="public"+url.pathname;
    assets[file]=sha(await readFile(file));
    return route.fulfill({path:file});
  });
  await page.goto("http://hands.local/");
  await page.addScriptTag({content:outputFiles[0].text});
  const {frames,checks}=await page.evaluate(async()=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const backdrop=await image("/game/backgrounds/jungle-depth-v4.webp");
    const groundTexture=await image("/game/assets/fps/terrain-v1/surface.png");
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    const atlas={},samples=[],checks=[];
    // Flood the alpha mask from the bottom of the real hand layer. A floating
    // fingertip or a piece of the previous row cannot pass via the opaque HUD.
    const isolate=document.createElement("canvas"),layer=isolate.getContext("2d",{willReadFrequently:true});
    function connections(frame,w,h){
      isolate.width=w;isolate.height=h;
      game.drawFpsHandsV1(layer,frame,get);
      const pixels=layer.getImageData(0,0,w,h).data,queue=new Int32Array(w*h);
      let head=0,tail=0,loose=0;
      const push=i=>{
        if(pixels[4*i+3]<70)return;
        pixels[4*i+3]=0;queue[tail++]=i;
      };
      for(let x=0;x<w;x++)push((h-1)*w+x);
      while(head<tail){
        const i=queue[head++],x=i%w;
        if(x>0)push(i-1);if(x+1<w)push(i+1);
        if(i>=w)push(i-w);if(i+w<w*h)push(i+w);
      }
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>127)loose++;
      return {attached:tail,loose};
    }
    const get=src=>atlas[src]??null;
    const cases=[
      ["fusil","classic","mobile",{kind:"weapon",id:"rifle",modelId:"broken-tusk-rifle-neca"},"Fusil"],
      ["arc","feral","fixed",{kind:"weapon",id:"yautja-bow"},"Arc"],
      ["capteur","avp","fixed",{kind:"gear",id:"motion-sensor"},"Capteur de mouvement"],
      ["lames","classic","mobile",{kind:"weapon",id:"wristblades",state:"extended"},"Lames de poignet"],
    ];
    for(const [name,family,mode,item,label] of cases){
      const fixed=mode==="fixed",portrait=name==="capteur";
      const width=canvas.width=portrait?390:960,height=canvas.height=portrait?638:600;
      const camera=game.huntFirstPersonCameraV1({x:320,y:480,width:72,height:120,facing:1},width,height);
      const maskId={classic:"jungle",avp:"celtic",feral:"feral"}[family];
      const appearance={presetId:"jungle-hunter",armorStyleId:family==="avp"?"avp":"classic",bodyMorphId:family==="feral"?"feral":"classic",biomaskId:maskId};
      const make=(activeItem,seconds)=>({appearance,activeItem,weaponId:activeItem.kind==="weapon"?activeItem.id:"wristblades",
        modelId:activeItem.modelId,bladeExtension:activeItem.state==="extended"?1:0,attack:0,charge:0,seconds,held:true,
        vanishingPoint:{x:.5,y:.44}});
      const owner={};
      game.observeFpsGripV1(owner,make({kind:"weapon",id:"plasma-caster"},0));
      const gesture=game.observeFpsGripV1(owner,make(item,1));
      for(const [step,elapsed] of [["ouverture",.158],["appui",.207],["prise",.252],["fermeture",.276],["garde",.49],["projection",.61]]){
        if(step==="projection"&&!portrait)continue;
        const frame=make(item,1+elapsed);
        if(step==="projection")frame.attack=.5;
        frame.gesture=game.observeFpsGripV1(owner,frame);
        const plan=game.resolveFpsHandsLayoutV1(frame,width,height);
        const calls=[],parts=[],paint=ctx.drawImage.bind(ctx),fill=ctx.fill.bind(ctx);
        const crops=[plan.left,plan.right].flatMap(h=>[h.art,h.closingGrip?.art]).filter(Boolean);
        for(const cell of crops)atlas[cell.src]??=await image(cell.src);
        if(step==="garde"){
          if(plan.foreground)atlas[plan.foreground.src]??=await image(plan.foreground.src);
          else for(const src of game.fpsHandsAssetPathsV1(frame))atlas[src]??=await image(src);
        }
        const aim={x:width*.5,y:height*.44};
        const hud={width,height,maskId,worn:true,vision:"Naturelle",zoom:1,fixed,reticle:aim,
          health:160,maxHealth:160,energy:100,maxEnergy:100,stamina:100,maxStamina:100,
          weaponName:label,ammo:portrait?3:null,heat:null,charge:null,cloaked:false,laser:{active:false}};
        game.drawHuntFirstPersonV1(ctx,{camera,mode,seconds:frame.seconds,floorY:600,backdrop,groundTexture,aim,
          palette:{sky:"#29362e",danger:"#ff5244",haze:"#364339",ground:"#2a3023",accent:"#fbd899"},platforms:[],actors:[],projectiles:[],markers:[],hud,
          drawHands(context){
            ctx.drawImage=(im,...args)=>{
              if(im.src?.includes("/assets/fps/"))calls.push([new URL(im.src).pathname,...args.slice(0,4)]);
              paint(im,...args);
            };
            ctx.fill=(...args)=>{
              if(ctx.fillStyle instanceof CanvasPattern){
                const m=ctx.getTransform();
                if(![m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite))throw Error("Invalid joint");
                parts.push([m.a,m.b,m.c,m.d]);
              }
              return fill(...args);
            };
            try{game.drawFpsHandsV1(context,frame,get);}finally{ctx.drawImage=paint;ctx.fill=fill;}
          }});
        const expected=plan.foreground?[plan.foreground]:[plan.left,plan.right].map(h=>h.closingGrip?.art??h.art);
        for(const art of expected){
          const [x,y,w,h]=art.crop;
          const clip=art.role==="wrist-braced-fist"&&y>0?[x,y+2,w,h-2]:art.crop;
          if(!calls.some(call=>call[0]===art.src&&clip.every((v,i)=>v===call[i+1])))throw Error(name+" "+step+" missed "+art.src);
        }
        if((step==="ouverture"||step==="appui")&&parts.length!==28)throw Error(name+" "+step+" fingers "+parts.length);
        if(step==="fermeture"&&!expected.some(art=>art.src.includes("/grips-v2/")))throw Error(name+" no contact cell");
        if(!frame.gesture&&portrait&&parts.length!==8)throw Error("Rest did not move free fingertips");
        const mask=frame.gesture?connections(frame,width,height):null;
        if(mask&&(mask.loose>0||mask.attached<2000))throw Error(name+" "+step+" detached pixels "+JSON.stringify(mask));
        samples.push({mask,file:name+"-"+step+".webp",family,mode,width,height,elapsed,item,
          attack:frame.attack,fingerBones:parts.length,calls,roles:plan.gesture?.roles,curl:plan.gesture?.fingers,
          bytes:canvas.toDataURL("image/webp",.96).split(",")[1]});
      }
      // Sample the interval between saved frames at 100 Hz, with the exact
      // switch event. No HUD draw or foreground can hide a detached digit.
      for(let ms=116;ms<=316;ms+=10){
        const frame={...make(item,1+ms/1000),gesture};
        const mask=connections(frame,width,height);
        checks.push({name,ms,...mask});
        if(mask.loose>0||mask.attached===0)throw Error(name+" "+ms+" detached silhouette "+JSON.stringify(mask));
      }
    }
    return {frames:samples,checks};
  });
  assert.equal(frames.length,21);
  assert.equal(checks.length,84);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await hashes(),initial);
  const captures=[];
  for(const {bytes,...frame} of frames){
    const data=Buffer.from(bytes,"base64");
    await writeFile(path.join(output,frame.file),data);
    captures.push({...frame,sha256:sha(data)});
  }
  await writeFile(path.join(output,"report.json"),JSON.stringify({scope:"Études du rendu de chasse avec équipement, cadrage et valeurs HUD préparés.",
    browser:browser.version(),sources:initial,assets,errors,checks,captures},null,2)+"\n");
  console.log(captures.length,"études avec contrôles des prises");
}finally{await browser.close();}
