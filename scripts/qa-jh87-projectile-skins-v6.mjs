/** Short browser proof: real projectile painter and pixel compositor; no campaign is started. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(process.env.JH87_QA_OUTPUT ?? resolve(tmpdir(), "jh87-v6-projectile-browser"));
await mkdir(output, { recursive: true });
const hash = data => createHash("sha256").update(data).digest("hex");
const source = await readFile(resolve(root, "app/game/HuntCanvas.tsx"), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = ["applyAffine", "drawHunterProjectilePayloadV276"];
const declarations = names.map(name => {
  const node = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(node, `production function ${name}`); return node.getText(ast);
}).join("\n");
const manifest = JSON.parse(await readFile(resolve(root, "app/game/data/modularWeaponKits.json"), "utf8"));
const kit = manifest.kits.find(item => item.id === "dek-bow-badlands");
const parts = kit.parts.filter(part => part.role === "projectile");
assert.equal(parts.length, 2);
const images = new Map(), provenance = [];
for (const part of parts) {
  const path = `public${part.src}`;
  let bytes, origin;
  try { bytes = await readFile(resolve(root, path)); origin = "working-tree"; }
  catch { bytes = execFileSync("git", ["show", `HEAD:${path}`], { cwd: root, maxBuffer: 8 * 1024 * 1024 }); origin = "git-HEAD"; }
  assert.equal(hash(bytes), part.sha256, `registered native bytes ${part.id}`);
  images.set(part.src, bytes); provenance.push({ src: part.src, sha256: hash(bytes), bytes: bytes.length, origin });
}
const browserSource = `
import { HUNTER_RIG_CANVAS, multiplyAffine } from "./app/game/hunterRig.ts";
import { selectedProducedArsenal, producedArsenalVisualFor, producedArsenalRigPlacement } from "./app/game/producedArsenal.ts";
import { producedArsenalColorPiece, producedArsenalZoneColors } from "./app/game/hunterEquipmentColors.ts";
import { nativeHunterColorCanvasSource } from "./app/game/hunterNativeColorCanvas.ts";
import { normalizeHunterChromaticsV113 } from "./app/game/hunterChromaticsV113.ts";
import { modularWeaponKit, solveModularWeapon } from "./app/game/modularWeapons.ts";
${declarations}
const parts=${JSON.stringify(parts)};
const assets={hunterProducedArsenal:{}};
await Promise.all(parts.map(part=>new Promise((resolve,reject)=>{
  const image=new Image();image.onload=()=>{assets.hunterProducedArsenal[part.src]=image;resolve();};
  image.onerror=()=>reject(new Error('Missing '+part.src));image.src=part.src;
})));
const base={presetId:'custom',bodyMorphId:'classic',skinId:'jungle',biomaskId:'jungle',
  dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'gunmetal',trophyAdornmentId:'none',
  chromaticsV113:normalizeHunterChromaticsV113({}),producedArsenalSelections:{'yautja-bow':'dek-bow-badlands'}};
const variants=[base,{...base,weaponSkinsV5:{'yautja-bow':'clan-ochre'}},
  {...base,weaponSkinsV5:{'yautja-bow':'clan-ochre'},piecesV146:{weapons:{primary:'#227a9c',secondary:null,accent:null,light:null,finish:'matte'}}}];
const payloads=[{velocityX:120,velocityY:-16},{velocityX:-120,velocityY:16},{velocityX:0,velocityY:0,spentPickup:true}];
function render(canvas,appearance){
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
  const trace=[],drawImage=ctx.drawImage;
  ctx.drawImage=function(image,...args){const m=this.getTransform();trace.push({width:image.naturalWidth??image.width,
    height:image.naturalHeight??image.height,args,matrix:[m.a,m.b,m.c,m.d,m.e,m.f],alpha:this.globalAlpha});
    return drawImage.call(this,image,...args);};
  const state={elapsed:2.75,player:{height:384,aiming:false,aimAngle:0}};
  payloads.forEach((flags,i)=>{ctx.setTransform(4,0,0,4,0,0);ctx.globalAlpha=.85;
    drawHunterProjectilePayloadV276(ctx,state,appearance,assets,{weaponId:'yautja-bow',weaponModelId:'dek-bow-badlands',
      hostile:false,x:i===1?20:90,y:26+i*32,radius:3,color:'#11aaff',returning:false,spentPickup:false,...flags});});
  ctx.drawImage=drawImage;ctx.resetTransform();return {pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data,trace};
}
const canvases=[...document.querySelectorAll('canvas')];
const runs=canvases.map((canvas,i)=>render(canvas,variants[i]));
const diff=(a,b)=>{let colors=0,alpha=0,maxAlphaDelta=0,coverage=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])colors++;if(a[i+3]!==b[i+3])alpha++;maxAlphaDelta=Math.max(maxAlphaDelta,Math.abs(a[i+3]-b[i+3]));if(Boolean(a[i+3])!==Boolean(b[i+3]))coverage++;}return {colors,alpha,maxAlphaDelta,coverage};};
const sourceAlpha=parts.map(part=>{const image=assets.hunterProducedArsenal[part.src],original=document.createElement('canvas');
  original.width=image.naturalWidth;original.height=image.naturalHeight;const ctx=original.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const native=producedArsenalVisualFor(variants[1],'yautja-bow');const painted=nativeHunterColorCanvasSource(image,{channel:'armor',chromatics:base.chromaticsV113,colors:producedArsenalZoneColors(variants[1],native)});
  return {src:part.src,...diff(ctx.getImageData(0,0,original.width,original.height).data,painted.getContext('2d').getImageData(0,0,painted.width,painted.height).data)};});
const repeat=document.createElement('canvas');repeat.width=440;repeat.height=410;
render(repeat,variants[1]);const restored=render(repeat,{...base,weaponSkinsV5:{'yautja-bow':null}});
// Isolated control: copy untinted pixels into a same-sized canvas, then use
// the unchanged painter. This measures source kind without applying pigment.
const originals={...assets.hunterProducedArsenal};
for(const part of parts){const image=originals[part.src],canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);
  assets.hunterProducedArsenal[part.src]=canvas;}
const unpaintedCanvasRun=render(repeat,base);Object.assign(assets.hunterProducedArsenal,originals);
window.__projectileV6={sourceAlpha,sourceKindControl:{imageVsUntintedCanvas:diff(runs[0].pixels,unpaintedCanvasRun.pixels),
  untintedCanvasVsTintedCanvas:diff(unpaintedCanvasRun.pixels,runs[1].pixels),
  sameGeometry:JSON.stringify(unpaintedCanvasRun.trace)===JSON.stringify(runs[0].trace)},
  skin:diff(runs[0].pixels,runs[1].pixels),manual:diff(runs[1].pixels,runs[2].pixels),
  restored:diff(runs[0].pixels,restored.pixels),sameGeometry:runs.every(r=>JSON.stringify(r.trace)===JSON.stringify(runs[0].trace)),
  traces:runs.map(r=>r.trace),visiblePixels:runs.map(r=>r.pixels.filter((v,i)=>i%4===3&&v>0).length),ready:true};
`;
await build({ stdin: { contents: browserSource, loader: "ts", resolveDir: root }, bundle: true,
  outfile: resolve(output, "app.js"), format: "esm", platform: "browser", target: "es2022", logLevel: "warning" });
const titles = ["Sans habillage ajouté", "Skin · Pigments ocre", "Pigment manuel prioritaire"];
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Banc de rendu V6</title>
<style>*{box-sizing:border-box}body{margin:0;background:#111917;color:#dce7df;font:17px system-ui;padding:28px}h1{font-size:30px;margin:0 0 8px}p{color:#a5b7ad;margin:8px 0 22px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}article{background:#1b2822;border:1px solid #3c5044;border-radius:12px;padding:12px}h2{font-size:18px;margin:4px 0 12px;color:#d3d9b2}.stage{position:relative;background:repeating-linear-gradient(0deg,#17211b 0 31px,#233027 32px);border-radius:8px}.stage span{position:absolute;left:12px;color:#9daaa0;font-size:12px}.stage span:nth-child(1){top:12px}.stage span:nth-child(2){top:140px}.stage span:nth-child(3){top:268px}canvas{display:block;width:440px;height:410px;max-width:100%}footer{margin-top:20px;line-height:1.55;color:#a6b6ac;font-size:15px}</style>
<h1>Banc de rendu V6 · Projectiles de l’arc Dek</h1><p>Vrai renderer Canvas, vrai compositeur et deux PNG du kit publié. Zoom d’inspection ×4 identique dans les trois panneaux.</p>
<div class="grid">${titles.map(title=>`<article><h2>${title}</h2><div class="stage"><span>VOL · DIRECTION DROITE</span><span>VOL · DIRECTION GAUCHE</span><span>AU SOL · RÉCUPÉRABLE</span><canvas width="440" height="410"></canvas></div></article>`).join("")}</div>
<footer>Scène technique de vérification, hors campagne. Les découpes conservent le vide de la poignée : cette section reste à produire pour un projectile complet.<br>Couleurs, priorité manuelle et matrices vérifiées. Alpha natif conservé ; différences d’alpha après transformation mesurées séparément. Fidélité 1:1 non certifiée.</footer><script type="module" src="/app.js"></script></html>`;
await writeFile(resolve(output, "index.html"), html);
const missing = [], errors = [];
const server = createServer(async (req,res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  if(images.has(path)){res.writeHead(200,{"Content-Type":"image/png"});res.end(images.get(path));return;}
  const file=resolve(output,"."+(path==="/"?"/index.html":path));
  if(file.startsWith(output+sep)&&["/","/app.js"].includes(path)){
    try {res.writeHead(200,{"Content-Type":path==="/"?"text/html":"text/javascript"});res.end(await readFile(file));return;}catch{}
  }
  if(path!=="/favicon.ico")missing.push(path);res.writeHead(404);res.end();
});
await new Promise(ready=>server.listen(0,"127.0.0.1",ready));
let browser;
const report={version:"V6",scope:"Banc de rendu technique hors campagne; fonctions et compositeur de production, sans stub de rendu",status:"running",
  sourceFunctionSha256:hash(declarations),sourceFileSha256:hash(source),assets:provenance,errors,missing,
  kitHiddenSurfaceStatus:kit.hiddenSurfaceStatus,
  limitations:["No full campaign or gameplay capture", "No artistic 1:1 certification", "Fixed inspection zoom 4x",
    "Original rear/front crops retain the gap formerly hidden by the bow grip; this is not a completed projectile silhouette.",
    "Source alpha is checked exactly. Transformed HTMLImage and tinted Canvas alpha are measured separately; no cause or final alpha parity is claimed."]};
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,
    args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
  report.browser=browser.version();
  const page=await browser.newPage({viewport:{width:1460,height:670},deviceScaleFactor:1});
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`,{waitUntil:"networkidle"});
  await page.waitForFunction(()=>window.__projectileV6?.ready,{},{timeout:20000});
  report.pixels=await page.evaluate(()=>window.__projectileV6);
  report.screenshot="JH87_V6_banc_projectiles.png";
  await page.screenshot({path:resolve(output,report.screenshot),fullPage:true});
  assert.ok(report.pixels.skin.colors>0);assert.ok(report.pixels.manual.colors>0);
  assert.ok(report.pixels.sourceAlpha.every(part=>part.alpha===0&&part.coverage===0),"source-sized compositor preserves native alpha");
  assert.equal(report.pixels.manual.alpha,0);
  assert.equal(report.pixels.restored.colors,0);assert.equal(report.pixels.restored.alpha,0);assert.equal(report.pixels.sameGeometry,true);
  assert.ok(report.pixels.visiblePixels.every(count=>count>0));assert.equal(missing.length,0);assert.equal(errors.length,0);
  report.status=report.pixels.skin.alpha===0?"passed":"passed-with-transformed-alpha-difference";
} catch(error){report.status="failed";report.failure=error.message;process.exitCode=1;}
finally {await browser?.close();await new Promise(done=>server.close(done));await writeFile(resolve(output,"browser-results.json"),JSON.stringify(report,null,2)+"\n");}
console.log(JSON.stringify({status:report.status,pixels:report.pixels&&{skin:report.pixels.skin,manual:report.pixels.manual,restored:report.pixels.restored,sameGeometry:report.pixels.sameGeometry},output,failure:report.failure}));
