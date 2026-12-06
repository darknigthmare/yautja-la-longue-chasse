/**
 * Browser evidence for the piloted space battle (ClanShipSpaceBattleV1) and its
 * wiring into the order table (ClanShipSpaceEncounter « Piloter soi-même » / « Commander »).
 * Bundles a small fixture with esbuild, serves it locally, and drives Chromium at
 * 1440×900 and 390×844 (deviceScaleFactor 2). End states that need aiming are flown
 * by a scripted helm (the component's `pilotAssist` prop) on fixed seeds; retreat,
 * the mid-battle shot and the table flows use real keyboard / pointer input.
 * Usage: node production/qa/evidence/clan-ship-space-battle-v1-20261205/capture.mjs
 */
import {createServer} from "node:http";
import {writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const out=fileURLToPath(new URL("./",import.meta.url));
const root=resolve(out,"../../../..")+"/";
const fixture=`
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {ClanShipSpaceBattleV1} from "./app/game/ClanShipSpaceBattleV1";
import ClanShipSpaceEncounter from "./app/game/ClanShipSpaceEncounter";
import {SPACE_BATTLE_CONFIG_V1 as C} from "./app/game/systems/clanShipSpaceBattleV1";
import {createClanShipSpaceEncounter,actClanShipSpaceEncounter} from "./app/game/systems/clanShipSpaceEncounter";
const q=new URLSearchParams(location.search);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const hunter=s=>{const p=s.player,e=s.enemy,d=Math.hypot(e.x-p.x,e.y-p.y),lt=d/C.weapons.plasma.speed,dx=e.x+(e.vx-p.vx)*lt-p.x,dy=e.y+(e.vy-p.vy)*lt-p.y,
  off=Math.atan2(Math.sin(Math.atan2(dy,dx)-p.angle),Math.cos(Math.atan2(dy,dx)-p.angle));const ready=e.shield<=0&&s.scan.level>=2;
  return{turn:clamp(off*4,-1,1),thrust:d>(ready?100:240)?1:d<80?-.5:0,firePlasma:!ready&&e.state!=="disabled"&&Math.abs(off)<.12&&d<600,scan:s.scan.level<2,grapple:ready};};
const killer=s=>{const h=hunter(s);return{...h,grapple:false,firePlasma:s.enemy.state!=="disabled"&&Math.abs(h.turn)<.5&&Math.hypot(s.enemy.x-s.player.x,s.enemy.y-s.player.y)<600};};
const bots={hunter,killer,passive:()=>({})};
function Battle(){
  const [result,setResult]=useState(null);const [calls,setCalls]=useState(0);
  return <main style={{maxWidth:1180,margin:"0 auto",padding:"8px"}}>
    <ClanShipSpaceBattleV1 seed={Number(q.get("seed")||1)} encounterId="qa-interception" enemyName="le bâtiment hostile"
      pilotAssist={bots[q.get("bot")]} onExit={()=>setResult({exit:true})}
      onComplete={r=>{setResult(r);setCalls(n=>n+1);}} onBoarding={q.get("hook")?r=>{setResult({hook:true,...r});setCalls(n=>n+1);}:undefined}/>
    <pre data-qa-result data-qa-calls={calls} style={{font:"11px monospace",color:"#9fb"}}>{result?JSON.stringify(result):""}</pre>
  </main>;
}
function Table(){
  const [encounter,setEncounter]=useState(()=>createClanShipSpaceEncounter(q.get("kind")||"interception"));
  const [piloting,setPiloting]=useState(false);
  return <main style={{maxWidth:1180,margin:"0 auto",padding:"8px"}} data-qa-status={encounter.status} data-qa-turn={encounter.turn} data-qa-history={encounter.history.join(",")} data-qa-piloting={piloting}>
    <ClanShipSpaceEncounter encounter={encounter} pilot={{seed:Number(q.get("seed")||3),encounterId:"qa-"+encounter.kind}} onPilotingChange={setPiloting}
      onCommand={command=>{const r=actClanShipSpaceEncounter(encounter,command);if(r.accepted)setEncounter(r.state);return r.accepted;}}/>
  </main>;
}
createRoot(document.getElementById("root")).render(q.get("view")==="table"?<Table/>:<Battle/>);
`;
const bundle=await build({absWorkingDir:root,stdin:{contents:fixture,resolveDir:root,loader:"tsx",sourcefile:"space-battle-fixture.tsx"},bundle:true,platform:"browser",format:"iife",jsx:"automatic",
  outfile:"fixture.js",write:false,logLevel:"warning",define:{"process.env.NODE_ENV":'"development"'},external:["/game/*","/audio/*"]});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js")).contents;
const css=bundle.outputFiles.find(f=>f.path.endsWith(".css")).contents;
const html=`<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Combat spatial V1</title><style>body{margin:0;background:#0c1e23;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
const server=createServer((req,res)=>{
  const pathname=new URL(req.url??"/","http://127.0.0.1").pathname;
  if(pathname==="/"){res.writeHead(200,{"content-type":"text/html;charset=utf-8"});res.end(html);}
  else if(pathname==="/fixture.js"){res.writeHead(200,{"content-type":"text/javascript;charset=utf-8"});res.end(js);}
  else if(pathname==="/fixture.css"){res.writeHead(200,{"content-type":"text/css;charset=utf-8"});res.end(css);}
  else{res.writeHead(404);res.end("absent");}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const {port}=server.address();
let browser;
try{browser=await chromium.launch({headless:true});}
catch{browser=await chromium.launch({headless:true,executablePath:"/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"});}
const report={startedAt:new Date().toISOString(),shots:[],checks:[],errors:[]};
const only=process.argv[2];
try{
  for(const [label,viewport,mobile] of [["1440x900",{width:1440,height:900},false],["390x844",{width:390,height:844},true]]){
    if(only&&only!==label)continue;
    const context=await browser.newContext({viewport,deviceScaleFactor:2,locale:"fr-FR",hasTouch:mobile,isMobile:mobile});
    const page=await context.newPage();page.setDefaultTimeout(120000);
    page.on("pageerror",e=>report.errors.push(`${label}: ${e.message}`));
    page.on("console",m=>{if(m.type()==="error")report.errors.push(`${label} console: ${m.text()}`);});
    const battle=page.locator('[data-testid="clan-ship-space-battle-v1"]');
    const shot=async(name,what)=>{const file=`${label}-${name}.png`;await page.screenshot({path:resolve(out,file)});report.shots.push({file,what});};
    const check=(name,ok,detail="")=>{report.checks.push({viewport:label,name,ok:!!ok,detail});if(!ok)report.errors.push(`${label}: ${name} ${detail}`);};
    const open=async query=>{await page.goto(`http://127.0.0.1:${port}/?${query}`,{waitUntil:"load"});};
    const start=async()=>{await page.locator("[data-space-battle-start]").click();await battle.and(page.locator('[data-stage="play"]')).waitFor();};
    const result=async()=>JSON.parse(await page.locator("[data-qa-result]").innerText());
    const debrief=async(name,what,expected)=>{
      await page.locator('[data-stage="debrief"]').waitFor();await page.waitForTimeout(250);
      await shot(name,what);
      const finish=page.locator("[data-space-battle-finish]");
      await finish.click();await page.waitForFunction(()=>document.querySelector("[data-qa-result]").textContent!=="");
      const r=await result();
      check(`${name} result`,r.outcome===expected&&Number.isInteger(r.hullLeft)&&Number.isInteger(r.dishonour),JSON.stringify(r));
      check(`${name} finish disabled after one call`,await finish.isDisabled()&&await page.locator("[data-qa-result]").getAttribute("data-qa-calls")==="1");
      return r;
    };

    // 1. Briefing, then a mid-battle frame flown with real keyboard / touch input.
    await open("view=battle&seed=3");
    await battle.waitFor();await shot("01-briefing","Briefing : rôle, code d’honneur, tableau des commandes, bouton « Prendre la barre »");
    await start();
    if(mobile){
      const stick=await page.locator("[data-space-battle-stick]").boundingBox();
      await page.mouse.move(stick.x+stick.width/2,stick.y+stick.height/2);await page.mouse.down();
      await page.mouse.move(stick.x+stick.width*.62,stick.y+stick.height*.12,{steps:4});
      await page.waitForTimeout(2500);await page.mouse.up();
    }else{
      await page.keyboard.down("KeyW");await page.keyboard.down("KeyR");await page.waitForTimeout(2500);
      await page.keyboard.down("Space");await page.waitForTimeout(900);await page.keyboard.up("Space");await page.keyboard.up("KeyW");await page.keyboard.up("KeyR");
    }
    const moved=await battle.getAttribute("data-enemy-state");
    check("real input advances the battle",moved&&await battle.getAttribute("data-outcome")==="",String(moved));
    // Pause (P / button) freezes the simulation.
    if(mobile)await page.locator('[data-space-battle-action="pause"]').click();else await page.keyboard.press("KeyP");
    await page.locator('[data-paused="true"]').waitFor();await shot("02-pause","Pause : bandeau de pause, simulation figée");
    if(mobile)await page.locator('[data-space-battle-action="pause"]').click();else await page.keyboard.press("KeyP");
    // Retreat with the real control: hold X (or the Repli button) for the jump charge.
    if(mobile){const b=await page.locator('[data-space-battle-action="retreat"]').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();}
    else await page.keyboard.down("KeyX");
    await page.locator('[data-stage="debrief"]').waitFor();
    if(mobile)await page.mouse.up();else await page.keyboard.up("KeyX");
    await debrief("07-end-retreat","Fin « Contact rompu » : saut de repli tenu à la main (X / bouton Repli)","retreat");

    // 2. Mid-battle and victory, scripted helm, seed 3 (Barge écorcheuse).
    await open("view=battle&seed=3&bot=killer");await start();
    await page.waitForTimeout(13000);
    await shot("03-mid-battle","Plein combat : tirs de plasma échangés, champ de débris, jauges des deux bâtiments, bande de portée");
    await debrief("05-end-victory","Fin « Victoire » : contact détruit ou désemparé puis laissé","victory");

    // 3. Grapple in progress, then boarding-attack through the onBoarding hook, seed 1 (Frégate Braise).
    await open("view=battle&seed=1&bot=hunter&hook=1");await start();
    await page.locator('[class*="progress"][data-tone="clan"]').waitFor();await page.waitForTimeout(900);
    await shot("04-grapple","Grappin en prise : ligne de grappin, arc de progression sur la coque adverse, jauge « Grappin en prise »");
    const attack=await debrief("06-end-boarding-attack","Fin « À l’abordage » : bouton « Lancer l’abordage »","boarding-attack");
    check("onBoarding hook receives the boarding result instead of onComplete",attack.hook===true&&typeof attack.targetShipClassId==="string"&&attack.seed===1,JSON.stringify(attack));

    // 4. Boarding-defence: a passive hunter against the barge, seed 3 (no hook: onComplete gets it).
    await open("view=battle&seed=3&bot=passive");await start();
    await page.locator('[class*="progress"][data-tone="danger"]').waitFor();await page.waitForTimeout(1200);
    await shot("08-enemy-grapple","Abordage adverse en cours : boucliers tombés, grappins ennemis, jauge d’alerte");
    const defence=await debrief("09-end-boarding-defence","Fin « Abordés ! » : bouton « Aux postes de défense »","boarding-defence");
    check("boarding-defence without hook goes to onComplete",defence.hook===undefined&&defence.attackerShipClassId==="barge-ecorcheuse"&&defence.seed===3,JSON.stringify(defence));

    // 5. Defeat: a passive hunter against the raider, seed 5 (Rôdeur Épine).
    await open("view=battle&seed=5&bot=passive");await start();
    await debrief("10-end-defeat","Fin « Défaite » : Lame de chasse détruite","defeat");

    // 6. Wiring: the order table offers both modes; a piloted retreat is recorded as a withdrawal.
    await open("view=table&kind=interception&seed=3");
    const table=page.locator("main[data-qa-status]");
    await page.locator('[data-clan-space-mode-choice="pilot"]').waitFor();
    check("Commander is the default mode",await page.locator('[data-clan-space-mode="command"]').count()===1&&await page.locator("[data-clan-space-order]").count()>0);
    await shot("11-table-both-modes","Table d’ordres : « Piloter soi-même » et « Commander » côte à côte, ordres au tour par tour inchangés");
    await page.locator('[data-clan-space-mode-choice="pilot"]').click();
    await battle.waitFor();
    check("piloting hides the order table and notifies the owner",await page.locator("[data-clan-space-order]").count()===0&&await table.getAttribute("data-qa-piloting")==="true");
    await battle.scrollIntoViewIfNeeded();
    await shot("12-table-piloting","Combat piloté monté dans la table d’ordres (briefing)");
    await start();
    if(mobile){const b=await page.locator('[data-space-battle-action="retreat"]').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();}
    else await page.keyboard.down("KeyX");
    await page.locator('[data-stage="debrief"]').waitFor();
    if(mobile)await page.mouse.up();else await page.keyboard.up("KeyX");
    await page.locator("[data-space-battle-finish]").click();
    await page.locator('main[data-qa-status="withdrawn"]').waitFor({timeout:10000});
    check("piloted retreat → withdrawn through the withdraw order",await table.getAttribute("data-qa-history")==="withdraw");

    // 7. Wiring: a boarding-defence goes through resolveBoardingPlaceholderV1 and a multi-order journal.
    await open("view=table&kind=interception&seed=3");
    await page.locator('[data-clan-space-mode-choice="pilot"]').click();await start();
    await page.locator('[data-stage="debrief"]').waitFor();
    check("table battle ends boarded",await battle.getAttribute("data-outcome")==="boarding-defence");
    await page.locator("[data-space-battle-finish]").click();
    await page.waitForFunction(()=>document.querySelector("main[data-qa-status]").dataset.qaStatus!=="active",null,{timeout:10000});
    const status=await table.getAttribute("data-qa-status"),history=await table.getAttribute("data-qa-history");
    check("boarding placeholder resolves to victory or defeat with a replayed order journal",["victory","defeat"].includes(status)&&history.split(",").length>1,`${status}: ${history}`);
    await page.locator("[data-clan-space-status]").scrollIntoViewIfNeeded();
    await shot("13-table-resolved",`Table après le combat piloté : opération close (${status}) par le journal d’ordres rejoué`);
    await context.close();
  }
}catch(error){report.errors.push(String(error?.stack??error));}
finally{
  await browser.close();server.close();
  report.finishedAt=new Date().toISOString();
  await writeFile(resolve(out,only?`report-${only}.json`:"report.json"),JSON.stringify(report,null,2));
}
console.log(JSON.stringify({checks:report.checks.map(c=>`${c.ok?"ok":"FAIL"} ${c.viewport} ${c.name} ${c.ok?"":c.detail}`),errors:report.errors,shots:report.shots.length},null,1));
process.exitCode=report.errors.length?1:0;
