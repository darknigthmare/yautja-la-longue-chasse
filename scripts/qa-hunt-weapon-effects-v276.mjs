/** Browser pixel proof of the production VFX and spectral adapter. Rectangles
 * are calibration surfaces; this does not certify character art or PHG fidelity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(root, "production/phg-mimicry-arsenal-20261209/v276/weapon-effects");
const files = ["app/game/systems/huntWeaponEffectsV276.ts", "app/game/systems/phgWeaponBurnV275.ts",
  "app/game/visionCanvas.ts", "app/game/visionMaterials.ts", "app/game/visionPaintV271.ts"];
const hashes = async () => Object.fromEntries(await Promise.all(files.map(async file =>
  [file, createHash("sha256").update(await readFile(resolve(root, file))).digest("hex")])));
const input = await hashes();
const fixture = `
import {drawHuntWeaponBurnV276,huntProjectileVisionV276} from './app/game/systems/huntWeaponEffectsV276';
import {applyWeaponBurnV275,tickWeaponBurnV275} from './app/game/systems/phgWeaponBurnV275';
import {createVisionCanvasContext,withVisionSignature} from './app/game/visionCanvas';
const modes=['normal','thermal','electro','predtech'];
const target={x:22,y:12,width:56,height:90,alive:true,active:true,
  weaponBurnV275:applyWeaponBurnV275(null,'wrist-cannon','city-wrist-launcher-phg')};
function render(mode,remaining=4,reducedMotion=false,alive=true,active=true){
  const canvas=document.createElement('canvas');canvas.width=100;canvas.height=126;
  const native=canvas.getContext('2d',{willReadFrequently:true}),ctx=createVisionCanvasContext(native,mode);
  withVisionSignature(ctx,{material:'terrain'},()=>{ctx.fillStyle='#21313b';ctx.fillRect(0,0,100,126);});
  withVisionSignature(ctx,{material:'vegetation'},()=>{ctx.fillStyle='#99dd77';ctx.fillRect(5,16,8,90);});
  withVisionSignature(ctx,{material:'human'},()=>{ctx.fillStyle='#b9a784';ctx.fillRect(22,12,56,90);});
  const state={...target,alive,active,weaponBurnV275:remaining>0?{...target.weaponBurnV275,remainingSeconds:remaining}:undefined};
  const before=JSON.stringify(state);
  const drawn=drawHuntWeaponBurnV276(ctx,state,{reducedMotion});
  return{canvas,bytes:Array.from(native.getImageData(0,0,100,126).data),drawn,unchanged:before===JSON.stringify(state)};
}
const diff=(a,b)=>a.reduce((n,value,i)=>n+(value!==b[i]?1:0),0);
window.run=()=>{
  const board=document.querySelector('canvas'),out=board.getContext('2d');board.width=700;board.height=568;
  out.fillStyle='#101820';out.fillRect(0,0,700,568);out.fillStyle='#d9eadf';out.font='16px sans-serif';
  out.fillText('V276 · Effets natifs / surfaces de calibration',20,24);
  const checks=[],rows=[];
  modes.forEach((mode,index)=>{
    const full=render(mode),paused=render(mode),later=render(mode,3.75),reduced=render(mode,4,true),reducedLater=render(mode,3.5,true);
    const absent=render(mode,0),dead=render(mode,4,false,false),inactive=render(mode,4,false,true,false);
    checks.push({mode,pausedIdentical:diff(full.bytes,paused.bytes)===0,animated:diff(full.bytes,later.bytes)>0,
      reducedIdentical:diff(reduced.bytes,reducedLater.bytes)===0,expiredDiff:diff(full.bytes,absent.bytes)>0,
      deadIsAbsent:diff(dead.bytes,absent.bytes)===0,inactiveIsAbsent:diff(inactive.bytes,absent.bytes)===0,
      stateUntouched:full.unchanged&&later.unchanged&&reduced.unchanged,
      vegetationUntouched:[0,1,2,3].every(c=>full.bytes[(40*100+8)*4+c]===absent.bytes[(40*100+8)*4+c]),
      faceUntouched:[0,1,2,3].every(c=>full.bytes[(22*100+50)*4+c]===absent.bytes[(22*100+50)*4+c])});
    out.fillStyle='#d9eadf';out.fillText(mode,28+index*172,54);
    [full,reduced,absent].forEach((frame,row)=>out.drawImage(frame.canvas,22+index*172,66+row*148));
    rows.push({mode,surface:'warm human calibration rectangle and cold vegetation strip',frames:['burning','reduced motion','expired']});
  });
  const shotChecks=[];
  for(const [name,projectile] of [
    ['City incendiary',{weaponId:'wrist-cannon',weaponModelId:'city-wrist-launcher-phg'}],
    ['Assassin plasma',{weaponId:'wrist-cannon',weaponModelId:'assassin-wrist-cannon-neca'}],
    ['PHG crossbolt',{weaponId:'spear-gun',weaponModelId:'feral-crossbolt-gun-phg'}],
    ['hostile plasma',{weaponId:null,hostile:true,payloadV276:'plasma'}],
    ['disc pickup',{weaponId:'smart-disc',spentPickup:true}]]){
    const pixels={};
    for(const mode of modes){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
      const native=canvas.getContext('2d',{willReadFrequently:true}),ctx=createVisionCanvasContext(native,mode);
      withVisionSignature(ctx,huntProjectileVisionV276(projectile),()=>{ctx.fillStyle='#d79366';ctx.fillRect(0,0,12,12);});
      pixels[mode]=Array.from(native.getImageData(5,5,1,1).data);
    }
    shotChecks.push({name,signature:huntProjectileVisionV276(projectile),pixels});
  }
  out.fillStyle='#b0c6bc';out.font='12px sans-serif';out.fillText('Lignes : brûlure active · mouvements réduits · effet expiré',20,542);
  return{checks,rows,shotChecks};
};`;
const bundle = await build({ absWorkingDir: root, stdin: { contents: fixture, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "browser", target: "es2022", logLevel: "silent" });
const javascript = bundle.outputFiles[0].contents;
let browser;
const errors = [];
const server = createServer((request, response) => {
  if (request.url === "/fixture.js") { response.setHeader("content-type", "text/javascript"); response.end(javascript); }
  else { response.setHeader("content-type", "text/html"); response.end('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#101820"><canvas></canvas><script type="module" src="/fixture.js"></script>'); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 700, height: 568 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => typeof window.run === "function");
  const result = await page.evaluate(() => window.run());
  assert.deepEqual(errors, []);
  for (const check of result.checks) for (const [key, value] of Object.entries(check))
    if (key !== "mode") assert.equal(value, true, `${check.mode}: ${key}`);
  const [city, plasma, crossbolt, hostile, pickup] = result.shotChecks;
  assert.ok(city.pixels.thermal[0] > city.pixels.thermal[2]);
  assert.ok(plasma.pixels.electro[1] > city.pixels.electro[1] * 2);
  assert.ok(crossbolt.pixels.thermal[2] > crossbolt.pixels.thermal[0]);
  assert.deepEqual(hostile.pixels, plasma.pixels);
  assert.ok(pickup.pixels.thermal[2] > pickup.pixels.thermal[0]);
  assert.deepEqual(await hashes(), input, "production sources unchanged during measurement");
  await mkdir(output, { recursive: true });
  await page.screenshot({ path: resolve(output, "weapon-visions.png") });
  await writeFile(resolve(output, "verification.json"), JSON.stringify({ status: "PASS", scope:
    "Production Canvas2D burn painter and spectral adapter, geometric calibration surfaces, real browser pixels. Not a full campaign, native character-art or PHG 1:1 review.",
    sourceSha256: input, errors, ...result }, null, 2) + "\n");
  console.log(JSON.stringify({ status: "PASS", modes: result.checks.length, pixelChecks: result.checks.length * 9,
    projectileKinds: result.shotChecks.length, errors, output }));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
