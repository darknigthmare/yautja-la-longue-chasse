/** Real Chromium control of the biomask memory on Cinder-12 (story REPRISE-323-LOT6).
 *   node scripts/qa-fps-mask-memory-20261222.mjs [--save <dir>]
 * The hunter is placed beside the first clan mark through the QA state. Scan, view choice, reading and
 * return use the real controls. No full playthrough is claimed. */
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdir,mkdtemp,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const option=name=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const out=option("--save")?path.resolve(option("--save")):await mkdtemp(path.join(tmpdir(),"fps-mask-memory-"));
await mkdir(out,{recursive:true});
console.log("Captures",out);
const read=name=>readFile(path.join(root,"public",name)).catch(()=>
  execFileSync("git",["-c","gc.auto=0","show","HEAD:public"+name],{cwd:root,maxBuffer:40*1024*1024}));
const shared={absWorkingDir:root,write:false,bundle:true,platform:"browser",jsx:"automatic",target:"es2022",
  define:{"process.env.NODE_ENV":'"production"',"process.env":"{}"},logLevel:"silent",external:["/game/*","/sprites/*","/audio/*","/fonts/*"]};
const mime={".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".mp3":"audio/mpeg",".ogg":"audio/ogg",".json":"application/json"};
const origin="http://127.0.0.1:9724",files=new Map(),errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--disable-accelerated-2d-canvas"]});
async function serve(page,host,body){
  page.setDefaultTimeout(60000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200));});
  await page.route("**/*",async route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname);
    try{
      if(name==="/")return route.fulfill({contentType:"text/html;charset=utf-8",body});
      if(host.has(name))return route.fulfill({contentType:name.endsWith(".js")?"text/javascript":"text/css",body:host.get(name)});
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(name)&&!name.includes(".."),name);
      if(!files.has(name))files.set(name,await read(name));
      return route.fulfill({contentType:mime[path.extname(name)]??"application/octet-stream",body:files.get(name)});
    }catch(error){errors.push(name+" "+String(error).slice(0,120));return route.abort();}
  });
}
const outputs=result=>new Map(result.outputFiles.map(f=>["/"+path.basename(f.path),Buffer.from(f.contents)]));

const views={bureau:{width:1280,height:720},portrait:{width:390,height:844}};
const fragments=process.argv.includes("--fragments");
async function memory(){
  const host=outputs(await build({...shared,entryPoints:["tests/browser/fps-boss-encounters-20261222.fixture.tsx"],outfile:"host.js",
    format:"esm",loader:{".module.css":"local-css"},plugins:[{name:"qa",setup(builder){
      builder.onResolve({filter:/^next\/image$/},()=>({path:"img",namespace:"qa"}));
      builder.onLoad({filter:/.*/,namespace:"qa"},()=>({loader:"js",resolveDir:root,
        contents:'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}'}));
    }}]}));
  for(const view of Object.keys(views))for(const reduced of view==="bureau"?[false,true]:[false]){
    const context=await browser.newContext({viewport:views[view],deviceScaleFactor:1,hasTouch:view==="portrait",isMobile:view==="portrait",
      reducedMotion:reduced?"reduce":"no-preference"});
    const page=await context.newPage(),name=view+(reduced?"-mouvement-reduit":"");
    await serve(page,host,'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09110c;color:#eee;font:14px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/host.js"></script>');
    await page.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;window.hunt=()=>document.querySelector("canvas.hunt-canvas")?.__huntQaState;});
    await page.goto(origin+"/?scene=cinder");
    await page.getByRole("button",{name:"Commencer la chasse"}).click({timeout:110000});
    await page.waitForFunction(()=>window.hunt()?.elapsed>0);
    for (const index of fragments?[0,1,2]:[0]) {
    const fixed=fragments && (view==="portrait" ? index!==1 : index===1);
    // Set up only the approach. The keyboard scan, reading and return go through the host.
    const place=()=>page.evaluate(i=>{const g=window.hunt(),p=g.player,n=g.scanNodes[i];
      for(const e of g.enemies)if(Math.abs(e.x-n.x)<1500)e.active=false;
      const y=g.world.floorY-p.height;
      Object.assign(p,{x:n.x-p.width/2-60,y,previousY:y,velocityX:0,velocityY:0,grounded:true,facing:1,health:p.maxHealth,maskOn:true,scanCooldown:0});},index);
    const shot=async label=>writeFile(path.join(out,label+"-"+name+(fragments?"-"+(index+1)+(fixed?"-fixe":"-mobile"):"")+".jpg"),await page.screenshot({type:"jpeg",quality:fragments?90:72}));
    const open=page.locator("[data-hunt-fps-memory-open]"),screen=page.locator("[data-hunt-fps-memory]");
    await place();
    await page.getByRole("button",{name:"Mettre en pause, consulter la carte et le sac",exact:true}).click();
    const modal=page.getByRole("dialog",{name:"Chasse en pause · Carte et sac"});
    await modal.getByRole("radio",{name:fixed?"Poste d’affût":"Chasse subjective"}).check();
    await modal.getByRole("button",{name:"Reprendre",exact:true}).click();
    await page.waitForTimeout(500);
    assert.equal(await open.count(),0,"an unread mark stays silent");
    await place();
    await page.evaluate(()=>document.querySelector("canvas.hunt-canvas")?.focus());
    await page.keyboard.press("KeyV",{delay:120});
    await page.waitForFunction(i=>window.hunt().scanNodes[i].scanned,index,{timeout:20000});
    await open.waitFor();
    const box=await open.boundingBox();
    assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=views[view].width,JSON.stringify(box));
    if(!fragments)await shot("marque");
    assert.equal(await open.getAttribute("data-hunt-fps-memory-open"),await page.evaluate(i=>window.hunt().scanNodes[i].id,index));
    const state=()=>page.evaluate(()=>{const g=window.hunt();return JSON.stringify([g.elapsed,g.player.health,g.player.energy,g.player.medicomps,g.scanNodes.map(n=>n.scanned)]);});
    await open.click();
    await screen.waitFor();
    assert.equal(await page.evaluate(()=>window.hunt().paused),true);
    const frozen=await state();
    const phase=p=>page.waitForFunction(p=>document.querySelector("[data-hunt-fps-memory]")?.dataset.phase===p,p,{timeout:30000});
    await phase("echo");
    if (fragments) {
      for (const clue of [1,2,3]) {
        const button=page.getByRole("button",{name:"Arrêt sur l’indice "+clue});
        if(view==="portrait")await button.tap();else await button.press("Enter");
        await phase("held");
        await page.waitForFunction(i=>document.querySelector("[data-hunt-fps-memory]").dataset.clue===String(i),clue);
        assert.equal(await button.getAttribute("aria-pressed"),"true");
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await shot("indice"+clue);
      }
      await page.locator("[data-hunt-fps-replay]").click();
      await phase("link");await phase("end");
    }else{
      await page.waitForTimeout(1500);await shot("memoire");
      await phase("end");await shot("memoire-fin");
    }
    assert.equal(await state(),frozen,"the memory changes nothing in the hunt");
    const back=page.locator("[data-hunt-fps-memory-return]"),b=await back.boundingBox();
    assert.ok(b.height>=44&&b.y+b.height<=views[view].height,JSON.stringify(b));
    await back.click();
    await screen.waitFor({state:"detached"});
    assert.equal(await page.evaluate(()=>window.hunt().paused),false);
    console.log(name,index+1,fixed?"fixed":"mobile","lecture, pause, retour OK");
    }
    await context.close();
  }
}
try{
  await memory();
  if(errors.length)console.log("ERREURS",[...new Set(errors)]);else console.log("0 erreur de console");
  process.exitCode=errors.length?1:0;
}finally{await browser.close();}
