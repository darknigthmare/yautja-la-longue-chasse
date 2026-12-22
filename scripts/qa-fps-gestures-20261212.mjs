/** Dedicated pose studies. Every cell calls the live game painter at 4:3.
 * For in-game captures from player input see qa-fps-hunt-20261212.mjs. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const output=path.resolve(process.argv[2]??"production/fps-hunt-20261212/poses");
const sets=[
  {id:"arcs",title:"Arcs",weapon:"yautja-bow",
    labels:["Repos","Prise de corde","Pleine tension","Relâchement"],
    rows:[["Dek","dek-bow-badlands"],["PHG","yautja-bow-phg"]]},
  {id:"fouets",title:"Fouets et tentacule",weapon:"whip",
    labels:["Repos","Préparation","Extension du bras","Retour"],
    rows:[["Wolf","wolf-chain-whip-avpr"],["Dek","dek-whip-neca"],["Clan Leader","clan-leader-tentacle-neca"],["Oni","oni-chain-whip-phg"]]},
  {id:"bras",title:"Bras articulés",weapon:"articulated-arm",
    labels:["Repos","Déploiement","Stabilisation","Repli"],
    rows:[["Jungle","jungle-articulated-arm"],["Wolf","wolf-articulated-arm"],["Scar","scar-articulated-arm-avp"],
      ["Celtic","celtic-articulated-arm-avp"],["Chopper","chopper-articulated-arm-avp"]]},
];
const bundle=await build({entryPoints:["app/game/fps/fpsHandsV1.ts"],bundle:true,platform:"browser",write:false,
  format:"iife",globalName:"game",logLevel:"silent"});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
const results=[];
try{
  const page=await browser.newPage();
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="http://study.local")return route.abort();
    return url.pathname==="/"?route.fulfill({contentType:"text/html",body:"<!doctype html>"}):
      route.fulfill({path:path.join("public",url.pathname)});
  });
  await page.goto("http://study.local/");
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await mkdir(output,{recursive:true});
  for(const [family,label] of [["classic","Classique"],["avp","AvP"],["feral","Feral"]])for(const set of sets){
    const sheet=await page.evaluate(async({family,label,set})=>{
      const w=400,h=300,gap=12,left=24,top=97,step=343;
      const board=document.createElement("canvas"),tile=document.createElement("canvas");
      tile.width=w;tile.height=h;board.width=w*4+gap*3+left*2;board.height=top+step*set.rows.length+12;
      const ctx=board.getContext("2d"),view=tile.getContext("2d");
      ctx.fillStyle="#091216";ctx.fillRect(0,0,board.width,board.height);
      ctx.fillStyle="#edf5e6";ctx.font="bold 32px sans-serif";ctx.fillText(set.title,left,48);
      ctx.textAlign="right";ctx.fillStyle="#89d4c6";ctx.font="bold 18px sans-serif";
      ctx.fillText("FPS    /    "+label.toUpperCase()+"    /    ÉTUDE DE POSES  4∶3",board.width-left,46);
      ctx.textAlign="left";
      set.labels.forEach((text,i)=>{
        const x=left+(w+gap)*i;
        ctx.fillStyle="#60897f";ctx.fillRect(x,68,w,1);
        ctx.fillStyle="#abc9bf";ctx.font="bold 17px sans-serif";ctx.fillText("0"+(i+1)+"   "+text,x,93);
      });
      const appearance={presetId:"jungle-hunter",armorStyleId:family==="avp"?"avp":"classic",bodyMorphId:family==="feral"?"feral":"classic"};
      const images=window.studyImages??(window.studyImages=new Map()),cells=[];
      for(const [row,[name,modelId]] of set.rows.entries()){
        const y=top+row*step;
        ctx.fillStyle="#f1d09c";ctx.font="bold 17px sans-serif";ctx.fillText(name,left,y+24);
        for(let i=0;i<4;i++){
          const weaponId=set.weapon,bow=weaponId==="yautja-bow",whip=weaponId==="whip";
          const charge=bow?[0,.28,1,0][i]:0,attack=bow?[0,0,0,.25][i]:whip?[0,.17,.51,.81][i]:0;
          const state=whip&&modelId==="dek-whip-neca"?(i===0?"coiled":"extended"):undefined;
          const frame={weaponId,activeItem:{kind:"weapon",id:weaponId,modelId,state},charge,attack,seconds:1.25,appearance,
            stabilizer:{modelId,remainingSeconds:weaponId==="articulated-arm"?[0,7.77,5,.14][i]:0}};
          const layout=game.resolveFpsHandsLayoutV1(frame,w,h),v=layout.items[0].visual;
          if(layout.family!==family||!(layout.bow?.style||layout.items[0].whipOrSupport))throw Error(modelId);
          const sources=[v.src,layout.left.art.src,layout.right.art.src,...(v.kit?.parts??[]).map(part=>part.src)];
          if(bow)sources.push("/game/assets/v3/actors/yautja/hunter/weapons/registered/arrow.webp");
          for(const src of new Set(sources)){
            if(images.has(src))continue;
            const image=new Image();image.src=src;await image.decode();images.set(src,image);
          }
          const grad=view.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#253638");grad.addColorStop(.52,"#405450");grad.addColorStop(1,"#17242b");
          view.fillStyle=grad;view.fillRect(0,0,w,h);
          view.fillStyle="#db6557";view.fillRect(w/2-1,h*.44-1,2,2);
          const drawn=new Set();
          game.drawFpsHandsV1(view,frame,src=>{if(images.has(src))drawn.add(src);return images.get(src)??null;});
          if(!drawn.has(layout.right.art.src)||!drawn.has(layout.left.art.src)||(!drawn.has(v.src)&&!v.kit?.parts.some(p=>drawn.has(p.src))))throw Error("Images manquantes "+modelId);
          ctx.drawImage(tile,left+i*(w+gap),y+33);
          cells.push({modelId,visual:v.id,charge,attack,remaining:frame.stabilizer.remainingSeconds});
        }
      }
      return {cells,bytes:board.toDataURL("image/webp",.96).split(",")[1]};
    },{family,label,set});
    const bytes=Buffer.from(sheet.bytes,"base64"),file=set.id+"-"+family+".webp";
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
    await writeFile(path.join(output,file),bytes);
    results.push({file,sha256:createHash("sha256").update(bytes).digest("hex"),cells:sheet.cells});
  }
  assert.equal(results.flatMap(r=>r.cells).length,132);
  await writeFile(path.join(output,"report.json"),JSON.stringify({browser:browser.version(),results},null,2)+"\n");
  console.log("132 poses · 9 planches",output);
}finally{await browser.close();}
