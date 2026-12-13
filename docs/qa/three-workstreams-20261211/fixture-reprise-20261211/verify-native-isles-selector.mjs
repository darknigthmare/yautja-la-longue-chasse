import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const root=process.cwd(),out="/workspace/scratch/c96408ee1221/integration-fixtures";
const require=createRequire(resolve(root,"package.json"));
const {build}=require("esbuild"),React=require("react"),{renderToStaticMarkup}=require("react-dom/server"),{chromium}=require("playwright-core");
const source=await readFile(resolve(root,"app/game/IslesModeV1.tsx"),"utf8");
const result=await build({stdin:{contents:source+`
export {IslesPlayV1};
export {defaultSave as fixtureSave} from "./save";
export {islesHunterLoadoutV268 as fixtureHunter} from "./isles/islesHunterLoadoutV268";`,resolveDir:resolve(root,"app/game"),loader:"tsx"},bundle:true,write:false,platform:"node",format:"cjs",packages:"external",jsx:"automatic",loader:{".module.css":"empty"},logLevel:"silent"});
const mod={exports:{}};new Function("require","module","exports",result.outputFiles[0].text)(require,mod,mod.exports);
const hunter=mod.exports.fixtureHunter(mod.exports.fixtureSave("2026-12-11T00:00:00.000Z"));
const html=renderToStaticMarkup(React.createElement(mod.exports.IslesPlayV1,{kind:"world",seed:269,embedded:false,hunter,onQuit(){},readProfileStorage:()=>null}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/usr/bin/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
const report={scope:"Actual IslesPlayV1 component SSR DOM in Chromium; selector and native tab-stop focus only, no scene simulation or transport qualification",sourceSha256:createHash("sha256").update(source).digest("hex"),checks:[]};
try{
 const page=await browser.newPage();await page.setContent(html);
 const oldSelector="[data-isles-play-v1] > canvas",newSelector='[data-isles-play-v1] > canvas[tabindex="0"]';
 assert.equal(await page.locator(oldSelector).count(),2);
 await assert.rejects(page.locator(oldSelector).focus({timeout:2000}),/strict mode violation/);
 report.checks.push({name:"Original selector reproduces strict-mode failure on actual component DOM",status:"PASS"});
 assert.equal(await page.locator(newSelector).count(),1);
 await page.locator(newSelector).focus();
 assert.equal(await page.locator(newSelector).evaluate(el=>document.activeElement===el),true);
 assert.equal(await page.locator(newSelector).getAttribute("aria-hidden"),null);
 assert.equal(await page.locator("[data-isles-first-person-overlay]").getAttribute("aria-hidden"),"true");
 report.checks.push({name:"Unique native keyboard canvas receives real Chromium focus, separate from hidden overlay",status:"PASS"});
 for(const name of ["scripts/qa-isles-vocal-v272.mjs","scripts/qa-isles-multiclient-v272.mjs"]){
  const code=await readFile(resolve(root,name),"utf8");assert.equal(code.includes("locator('[data-isles-play-v1] > canvas')"),false);assert.equal(code.split(newSelector).length-1,2);
  report.checks.push({name,sha256:createHash("sha256").update(code).digest("hex"),status:"PASS"});
 }
 report.status="PASS";
}finally{await browser.close();await writeFile(resolve(out,"isles-selector-report.json"),JSON.stringify(report,null,2)+"\n");}
console.log(JSON.stringify(report));
