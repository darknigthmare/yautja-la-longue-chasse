/** Controlled native painter, measured mask before camera projection. */
import assert from "node:assert/strict";
import {mkdir, mkdtemp, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output = process.argv.includes("--save") ? "production/fps-chasses-20261227/arsenal" :
  await mkdtemp(join(tmpdir(),"fps-metal-"));
await mkdir(output,{recursive:true});
console.log(output);
const {outputFiles} = await build({stdin:{contents:`
  export {resolveFpsArsenalItemV1 as item} from "./app/game/fps/fpsArsenalV1";
  export {FPS_REFERENCE_VIEWMODEL_ART_V1 as views} from "./app/game/fps/fpsReferenceViewmodelsV1";
  export {paintFpsWeaponFinishV1 as finish} from "./app/game/fps/fpsWeaponFinishV1";
  export {drawFpsHandsV1 as paint,resolveFpsHandsLayoutV1 as layout} from "./app/game/fps/fpsHandsV1";
  export {huntFirstPersonCameraV1 as camera,drawHuntFirstPersonV1 as draw} from "./app/game/fps/huntFirstPersonV1";
`,resolveDir:process.cwd()},bundle:true,format:"iife",platform:"browser",write:false,globalName:"game"});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
try{
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="http://study.local")return route.abort();
    return route.fulfill(url.pathname==="/"?{contentType:"text/html",body:"<!doctype html>"}:{path:"public"+url.pathname});
  });
  await page.goto("http://study.local/");
  await page.addScriptTag({content:outputFiles[0].text});
  const report=await page.evaluate(async()=>{
    const image=async src=>{const im=new Image();im.src=src;await im.decode();return im;};
    const backdrop=await image("/game/backgrounds/jungle-depth-v4.webp");
    const groundTexture=await image("/game/assets/fps/terrain-v1/surface.png");
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    const width=canvas.width=1120,height=canvas.height=700;
    const camera=game.camera({x:320,y:480,width:72,height:120,facing:1},width,height);
    const aim={x:width*.5,y:height*.44};
    const create=()=>{const c=document.createElement("canvas");c.width=1024;c.height=1536;return c.getContext("2d",{willReadFrequently:true});};
    const layer=create(),art=create(),results=[];
    const variants={"jungle-open":"jungle-wrist-gauntlet","shield-folded":"feral-wrist-shield"};
    for (const view of game.views) {
      const {id,family,src}=view;
      const key=id.split("-reference-")[1].slice(0,-3);
      const weapon=view.itemIds?.[0]??"wristblades",gear=weapon==="netgun";
      const part=view.visualIds?.[0];
      const modelId=variants[key]??(part?.startsWith("legacy-")?undefined:part?.replace(/-r2$/,""));
      const activeItem={id:weapon,kind:gear?"gear":"weapon",modelId,state:view.states[0]};
      const maskId={classic:"jungle",avp:"celtic",feral:"feral"}[family];
      const appearance={presetId:"jungle-hunter",armorStyleId:family==="avp"?"avp":"classic",bodyMorphId:family==="feral"?"feral":"classic",biomaskId:maskId};
      const ready={appearance,activeItem,weaponId:gear?"wristblades":weapon,modelId,bladeExtension:activeItem.state==="folded"?0:1,
        attack:0,charge:0,seconds:4,held:true,vanishingPoint:{x:.5,y:.44},
        medicalAction:key==="medicomp"?{kind:"medicomp",phase:"apply",progress:.65}:null};
      const action={...ready,...(view.sourceBore?{shotAge:.054,weaponHeat:key==="burner"?.7:0}
        :key==="computer"?{charge:.83}:{attack:.57})};
      const selected=game.layout(action,width,height).foreground;
      if(selected?.id!==id||selected.framingStatus!=="ready")throw Error(id+" selected "+selected?.id+" "+selected?.framingStatus);
      const im=await image(src);
      art.clearRect(0,0,1024,1536);art.drawImage(im,0,0);
      const original=art.getImageData(0,0,1024,1536).data;
      const render=frame=>{
        layer.clearRect(0,0,1024,1536);
        game.finish(layer,selected,im,frame);
        return layer.getImageData(0,0,1024,1536).data;
      };
      const a=render({...ready,medicalAction:null}),b=render(action),c=render(action);
      let spill=0,painted=0,changed=0,unstable=0;
      for(let p=3;p<original.length;p+=4){
        if(!original[p]&&(a[p]||b[p]))spill++;
        if(a[p])painted++;
        if(b[p]!==a[p]||b[p-1]!==a[p-1])changed++;
        if(b[p]!==c[p]||b[p-1]!==c[p-1])unstable++;
      }
      if(spill||unstable||painted<250||changed<10)throw Error(JSON.stringify({id,spill,unstable,painted,changed}));
      const mode=family==="avp"?"fixed":"mobile";
      const captures=[];
      if(family==="classic"||["burner","bolter","city-launcher","wristblades","scarface","medicomp"].includes(key)){
        for(const [phase,frame] of key==="burner"?[["repos",ready],["tir",action],["retour",{...ready,shotAge:.31,weaponHeat:.5}]]:[["action",action]]){
          const hud={width,height,maskId,worn:true,vision:"Naturelle",zoom:1,fixed:mode==="fixed",reticle:aim,
            health:160,maxHealth:160,energy:100,maxEnergy:100,stamina:100,maxStamina:100,
            weaponName:key==="medicomp"?"Médicomp":game.item(activeItem,appearance).label,ammo:null,heat:frame.weaponHeat??null,charge:frame.charge||null,cloaked:false,laser:{active:false}};
          game.draw(ctx,{camera,mode,seconds:frame.seconds,floorY:600,backdrop,groundTexture,aim,
            palette:{sky:"#29362e",danger:"#ff5244",haze:"#364339",ground:"#2a3023",accent:"#fbd899"},platforms:[],actors:[],projectiles:[],markers:[],hud,
            drawHands(context){
              const receipt=game.paint(context,frame,path=>path===src?im:null);
              if(!receipt.foregroundDrawn||receipt.foregroundId!==id)throw Error(id+" was not painted");
            }});
          captures.push({file:[family,key,phase].join("-")+".webp",data:canvas.toDataURL("image/webp",.91).split(",")[1]});
        }
      }
      results.push({id,mode,painted,changed,spill,unstable,captures});
    }
    return results;
  });
  assert.equal(report.length,72);
  assert.deepEqual(errors,[]);
  for(const entry of report){
    for(const capture of entry.captures)await writeFile(join(output,capture.file),Buffer.from(capture.data,"base64"));
    entry.captures=entry.captures.map(c=>c.file);
  }
  await writeFile(join(output,"controle.json"),JSON.stringify(report,null,2)+"\n");
  console.log(report.length+" vues, "+report.flatMap(e=>e.captures).length+" captures");
}finally{await browser.close();}
