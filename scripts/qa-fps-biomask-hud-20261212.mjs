/** Static Chromium comparison of the real FPS painter. No mission state,
 * inventory, pointer or host telemetry is created by these sample frames. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {existsSync} from "node:fs";
import {mkdir,mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {maskOptions,measureCatalogue,geometryFile} from "./measure-fps-biomask-hud-v1.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const target=process.argv.includes("--write")?join(root,"production/fps-immersion-20261212/masks"):
  await mkdtemp(join(tmpdir(),"fps-immersion-masks-"));
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
const masks=await maskOptions(),measured=await measureCatalogue();
assert.equal(measured.json,await readFile(join(root,geometryFile),"utf8"),"Biomask art measurements are stale");
const executablePath=[process.env.CHROMIUM_PATH,"/usr/bin/chromium","/usr/bin/google-chrome"].find(p=>p&&existsSync(p));
const bundle=await build({stdin:{contents:`
  export {drawFpsBiomaskHudV1} from './app/game/fps/fpsBiomaskHudV1';
  export {fpsBiomaskProfileV1} from './app/game/fps/fpsBiomaskProfilesV1';
  export {drawFpsHandsV1} from './app/game/fps/fpsHandsV1';
`,resolveDir:root,loader:"ts"},bundle:true,format:"iife",platform:"browser",globalName:"masksQA",write:false});
const assets=["/game/assets/fps/reference-v1/classic-computer.png","/game/backgrounds/jungle-depth-v4.webp","/game/backgrounds/ruins-depth-v8.png"];
const files=await Promise.all(assets.map(src=>readFile(join(root,"public",src))));
const browser=await chromium.launch({executablePath,headless:true,args:["--disable-dev-shm-usage"]});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const result=await page.evaluate(async({masks,urls})=>{
    const api=window.masksQA;
    const images=new Map();
    for(const [src,url] of urls){
      const image=new Image();image.src=url;await image.decode();images.set(src,image);
    }
    const canvas=(w,h)=>{
      const c=document.createElement("canvas");c.width=w;c.height=h;
      return c.getContext("2d",{willReadFrequently:true});
    };
    const webp=ctx=>ctx.canvas.toDataURL("image/webp",.95).split(",")[1];
    const sample=(maskId,width,height,fixed,params={})=>({
      width,height,fixed,maskId,worn:true,vision:"Naturelle",zoom:2,reticle:{x:width/2,y:height/2},
      health:126,maxHealth:160,energy:85,maxEnergy:100,stamina:61,maxStamina:95,
      weaponName:"Canon plasma",ammo:null,chargeWeapon:"plasma-caster",charge:.64,heat:.38,
      cloaked:false,laser:{active:false},aimDistance:18.7,...params,
    });
    const base=canvas(640,480),tile=canvas(117,84),atlas=canvas(25*118,19*85);
    atlas.fillStyle="#273534";atlas.fillRect(0,0,atlas.canvas.width,atlas.canvas.height);
    const variants=new Set(),tiles=new Set(),index=[];
    for(const [n,{id}] of masks.entries()){
      const profile=api.fpsBiomaskProfileV1(id);
      if(profile.id!==id)throw Error(id);
      const f=sample(id,640,480,false,{charge:null,heat:null,energy:100,health:160});
      base.clearRect(0,0,640,480);api.drawFpsBiomaskHudV1(base,f);
      const left=n%25*118,top=Math.floor(n/25)*85;
      tile.fillStyle="#081414";tile.fillRect(0,0,117,84);
      tile.drawImage(base.canvas,0,5,33,73,0,3,35,78);
      tile.drawImage(base.canvas,607,5,33,73,82,3,35,78);
      tile.drawImage(base.canvas,307,227,26,26,34,17,49,49);
      tiles.add(tile.canvas.toDataURL());
      atlas.drawImage(tile.canvas,left,top);
      base.clearRect(0,0,640,480);api.drawFpsBiomaskHudV1(base,{...f,fixed:true});
      tile.clearRect(0,0,117,84);tile.drawImage(base.canvas,0,0,117,84,0,0,117,84);
      variants.add(tile.canvas.toDataURL());
      index.push(id);
    }
    const scene=(id,w,h,fixed,extra={})=>{
      const c=canvas(w,h),bg=images.get(urls[fixed?2:1][0]),s=Math.max(w/bg.width,h/bg.height);
      c.drawImage(bg,(w-bg.width*s)/2,(h-bg.height*s)/2,bg.width*s,bg.height*s);
      const frame=sample(id,w,h,fixed,extra);
      const receipt=api.drawFpsHandsV1(c,{appearance:{presetId:"jungle-hunter",armorStyleId:"classic",bodyMorphId:"classic",biomaskId:id},
        weaponId:"plasma-caster",activeItem:{kind:"weapon",id:"plasma-caster"},attack:0,charge:.64,seconds:0,vanishingPoint:{x:.5,y:.5}},
        src=>images.get(src)??null);
      if(!receipt.foregroundDrawn)throw Error("Missing native foreground "+receipt.foregroundSrc);
      api.drawFpsBiomaskHudV1(c,frame);
      return c.canvas;
    };
    const comparisons=canvas(1472,1376);
    comparisons.fillStyle="#061011";comparisons.fillRect(0,0,1472,1376);
    const choice=["jungle","city","celtic","wolf","feral","mask-edition-comics-ahab-oldschool"];
    for(const [i,id] of choice.entries()){
      const x=8+i%2*732,y=8+Math.floor(i/2)*456;
      const font=api.fpsBiomaskProfileV1(id).palette;
      comparisons.fillStyle=font.ink;comparisons.font="bold 19px sans-serif";
      comparisons.fillText(masks.find(m=>m.id===id).label,x+7,y+24,620);
      comparisons.drawImage(scene(id,724,414,false),x,y+34);
      comparisons.drawImage(atlas.canvas,index.indexOf(id)%25*118+34,Math.floor(index.indexOf(id)/25)*85+18,49,48,x+676,y-4,38,38);
    }
    const mobile=canvas(1262,864);
    mobile.fillStyle="#081414";mobile.fillRect(0,0,1262,864);
    mobile.drawImage(scene("clan-os-grave",390,844,true,{insetTop:120,insetBottom:190,reticle:{x:195,y:369},laser:{active:true}}),8,10);
    mobile.drawImage(scene("concept-v133-nova",844,286,false,{zoom:4,health:25,heat:.91}),410,10);
    mobile.drawImage(scene("concept-v133-nova",844,269,false,{jammed:true}),410,305);
    mobile.drawImage(scene("concept-v133-nova",844,269,false,{worn:false}),410,584);
    return {mobile:webp(mobile),comparisons:webp(comparisons),atlas:webp(atlas),fixed:variants.size,mobileCount:tiles.size,index};
  },{masks:masks.map(({id,label})=>({id,label})),urls:assets.map((src,i)=>[src,"data:image/"+(src.endsWith(".png")?"png":"webp")+";base64,"+files[i].toString("base64")])});
  assert.equal(result.index.length,475);
  assert.equal(result.fixed,475);
  assert.equal(result.mobileCount,475);
  await mkdir(target,{recursive:true});
  const proofs={};
  for(const [key,file] of [["comparisons","comparatif.webp"],["mobile","commandes.webp"],["atlas","catalogue.webp"]]){
    const bytes=Buffer.from(result[key],"base64");proofs[file]=sha256(bytes);
    await writeFile(join(target,file),bytes);
  }
  const report={scope:"Échantillons statiques des deux vues FPS dans Chromium. Les valeurs sont simulées et les zones tactiles sont réservées.",
    fixedVariants:result.fixed,mobileVariants:result.mobileCount,chromium:browser.version(),
    illustrationsSha256:measured.sourceSha256,artDataSha256:sha256(measured.json),assets:Object.fromEntries(assets.map((src,i)=>[src,sha256(files[i])])),
    proofs,atlas:{columns:25,rows:19,order:result.index}};
  await writeFile(join(target,"mesures.json"),JSON.stringify(report,null,2)+"\n");
  console.log({target,fixed:result.fixed,mobile:result.mobileCount});
}finally{await browser.close();}
