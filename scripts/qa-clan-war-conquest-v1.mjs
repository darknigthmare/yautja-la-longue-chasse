/**
 * Browser QA for clan war battle campaigns (ClanWarConquestV1) mounted inside the
 * REAL ClanWarPanelV85 (fixture tests/browser/clan-war-v143.fixture.tsx), served
 * from an esbuild bundle. Drives: clan selection → war declaration (random world)
 * → region map → mission point launch → chief duel launch (PitCanvas), at 1440×900
 * and 390×844. Screenshots go to production/qa/evidence/clan-war-conquest-v1-20261205/.
 * Usage: node scripts/qa-clan-war-conquest-v1.mjs
 */
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root=fileURLToPath(new URL("../",import.meta.url));
const publicRoot=resolve(root,"public");
const out=resolve(root,"production/qa/evidence/clan-war-conquest-v1-20261205");
const imagePlugin={name:"qa-static-next-image-only",setup(compilation){
  compilation.onResolve({filter:/^next\/image$/},()=>({path:"qa-static-image",namespace:"qa-image"}));
  compilation.onLoad({filter:/.*/,namespace:"qa-image"},()=>({loader:"tsx",resolveDir:root,contents:`import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}`}));
}};
const bundle=await build({absWorkingDir:root,entryPoints:["tests/browser/clan-war-v143.fixture.tsx"],bundle:true,platform:"browser",format:"iife",jsx:"automatic",
  outfile:"conquest-v1.js",write:false,logLevel:"warning",define:{"process.env.NODE_ENV":'"development"'},
  loader:{".png":"file",".webp":"file",".jpg":"file",".mp3":"file",".ogg":"file",".wav":"file"},publicPath:"/assets-qa",external:["/game/*","/sprites/*","/audio/*","/fonts/*"],plugins:[imagePlugin]});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js"))?.contents;
const css=bundle.outputFiles.find(f=>f.path.endsWith(".css"))?.contents;
assert.ok(js&&css);
const html=`<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Campagnes de bataille V1</title><style>body{margin:0;background:#0c1e23;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/conquest-v1.css"></head><body><div id="root"></div><script src="/conquest-v1.js"></script></body></html>`;
const types={".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".json":"application/json",".mp3":"audio/mpeg",".ogg":"audio/ogg",".wav":"audio/wav",".glb":"model/gltf-binary"};
const server=createServer(async(req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url??"/","http://127.0.0.1").pathname);
  if(pathname==="/"){res.writeHead(200,{"content-type":"text/html;charset=utf-8"});res.end(html);return;}
  if(pathname==="/conquest-v1.js"){res.writeHead(200,{"content-type":"text/javascript;charset=utf-8"});res.end(js);return;}
  if(pathname==="/conquest-v1.css"){res.writeHead(200,{"content-type":"text/css;charset=utf-8"});res.end(css);return;}
  const asset=bundle.outputFiles.find(f=>pathname.startsWith("/assets-qa/")&&f.path.endsWith(pathname.slice("/assets-qa".length)));
  if(asset){res.writeHead(200,{"content-type":types[extname(pathname)]??"application/octet-stream"});res.end(asset.contents);return;}
  const path=resolve(publicRoot,pathname.slice(1));
  if(!path.startsWith(publicRoot+sep)){res.writeHead(403);res.end();return;}
  try{const data=await readFile(path);res.writeHead(200,{"content-type":types[extname(path)]??"application/octet-stream"});res.end(data);}
  catch{res.writeHead(404);res.end("absent");}
});

// A campaign where every non-capital region is captured: the chief duel is unlocked.
const sys=await build({stdin:{contents:"export * from './app/game/systems/clanWarConquestV1';",resolveDir:root},bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const conquest=await import("data:text/javascript;base64,"+Buffer.from(sys.outputFiles[0].text).toString("base64"));
let ready=conquest.createConquestCampaignV1("super-predators",0x5eed1234,Date.now());
for(const point of ready.regions.filter(r=>!r.capital).flatMap(r=>r.points))ready=conquest.applyConquestMissionResultV1(ready,{pointId:point.id,outcome:"victory"},Date.now()).campaign;
assert.ok(conquest.chiefDuelUnlockedV1(ready));

const report={startedAt:new Date().toISOString(),viewports:[],errors:[]};
await mkdir(out,{recursive:true});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const {port}=server.address();
const browser=await chromium.launch({channel:process.env.AUDIT_CHROME_CHANNEL||"chrome",headless:true});
try{
  for(const [label,viewport] of [["1440x900",{width:1440,height:900}],["390x844",{width:390,height:844}]]){
    const shots=[];
    const shot=async(page,name)=>{const file=`${label}-${name}.png`;await page.screenshot({path:resolve(out,file)});shots.push(file);};
    // Pass 1: fresh profile → clan selection, random world, mission launch.
    const context=await browser.newContext({viewport,locale:"fr-FR"});
    const page=await context.newPage();page.setDefaultTimeout(45000);
    page.on("pageerror",e=>report.errors.push(`${label}: ${e.message}`));
    await page.goto(`http://127.0.0.1:${port}/`,{waitUntil:"domcontentloaded"});
    await page.locator('[data-clan-war-v85="free-profile"]').waitFor();
    await page.locator('dialog[open]').first().waitFor();await page.keyboard.press("Escape");
    await page.locator('[data-command-section="conquest"]').click();
    const table=page.locator('[data-testid="clan-war-conquest-v1"]');
    await table.waitFor();
    await page.locator('[data-conquest-clan="maisons-du-givre"]').click();
    await page.locator('[data-conquest-declare]').waitFor();
    await table.scrollIntoViewIfNeeded();
    await shot(page,"01-clan-selection");
    await page.locator('[data-conquest-clan="super-predators"]').click();
    await page.locator('[data-conquest-declare]').click();
    await page.locator('[data-conquest-point]').first().waitFor();
    const key="yautja.clan-war.conquest.v1.super-predators";
    await page.waitForFunction(k=>localStorage.getItem(k)!==null,key);
    const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const firstPoint=stored.regions.filter(r=>!r.capital).flatMap(r=>r.points).find(p=>["v114-line","v114-rts","v114-stealth"].includes(p.modeId))
      ?? stored.regions.filter(r=>!r.capital).flatMap(r=>r.points).find(p=>!["hunt","chief-duel"].includes(p.modeId));
    await page.locator('[data-conquest-map-anchor], [data-conquest-view="campaign"]').first().scrollIntoViewIfNeeded();
    await shot(page,"02-region-map");
    await page.locator(`[data-conquest-point="${firstPoint.id}"]`).click();
    await page.locator('[data-conquest-launch]').click();
    await page.locator(`[data-conquest-run="${firstPoint.id}"]`).waitFor();
    await page.waitForTimeout(2500);
    await shot(page,`03-mission-launched-${firstPoint.modeId}`);
    await page.locator('[data-conquest-retreat]').click();
    await page.locator('[data-conquest-record]').click();
    await page.locator('[data-conquest-point]').first().waitFor();
    await page.waitForFunction(([k,id])=>JSON.parse(localStorage.getItem(k)).regions.flatMap(r=>r.points).find(p=>p.id===id).attempts===1,[key,firstPoint.id],{timeout:15000}).catch(()=>{});
    const afterRetreat=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const attempts=afterRetreat.regions.flatMap(r=>r.points).find(p=>p.id===firstPoint.id).attempts;
    if(attempts!==1)report.errors.push(`${label}: retreat not persisted; notice=${await page.locator('[data-testid="clan-war-conquest-v1"] [role=status], [data-testid="clan-war-conquest-v1"] [role=alert]').allInnerTexts()}`);
    else report.viewports.push({label,retreatPersisted:true});
    await context.close();
    // Pass 2: campaign with all other regions held → chief duel (G-7) in The Pit.
    const duelContext=await browser.newContext({viewport,locale:"fr-FR"});
    await duelContext.addInitScript(([k,v])=>{if(!sessionStorage.getItem("qa-seeded")){localStorage.setItem(k,v);sessionStorage.setItem("qa-seeded","1");}},[key,JSON.stringify(ready)]);
    const duel=await duelContext.newPage();duel.setDefaultTimeout(45000);
    duel.on("pageerror",e=>report.errors.push(`${label} duel: ${e.message}`));
    await duel.goto(`http://127.0.0.1:${port}/`,{waitUntil:"domcontentloaded"});
    await duel.locator('dialog[open]').first().waitFor();await duel.keyboard.press("Escape");
    await duel.locator('[data-command-section="conquest"]').click();
    await duel.locator('[data-conquest-open]').click();
    const duelPoint=ready.regions.find(r=>r.capital).points[0];
    await duel.locator(`[data-conquest-point="${duelPoint.id}"]`).click();
    await duel.locator('[data-conquest-view="campaign"]').scrollIntoViewIfNeeded();
    await shot(duel,"04-region-map-duel-unlocked");
    await duel.locator('[data-conquest-launch]').click();
    await duel.locator('[data-conquest-launcher="pit"]').waitFor({state:"attached"});
    await duel.waitForTimeout(6000);
    await shot(duel,"05-chief-duel-pit");
    report.viewports.push({label,firstPoint:{id:firstPoint.id,modeId:firstPoint.modeId},shots});
    await duelContext.close();
  }
}finally{
  await browser.close();server.close();
  report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,"report.json"),JSON.stringify(report,null,2));
}
console.log(JSON.stringify(report,null,2));
