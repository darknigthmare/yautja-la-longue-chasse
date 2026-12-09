/** Native PNG placement on the production rig matrices. The skeleton is a
 * calibration guide, not a substitute for an integrated hunter art review. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/phg-mimicry-arsenal-20261209/art");
const source = JSON.parse(await readFile(resolve(out, "compiled-arsenal.json"), "utf8"));
const paths = new Set(source.assets.map(asset => asset.src));
const fixture = `
import {producedArsenalRigPlacement,producedArsenalWristCannonRegistration,producedArsenalMuzzlePoint,producedArsenalAimRegistration} from './app/game/producedArsenal';
import {solveHunterRig,relativeBoneMatrix,multiplyAffine,transformPoint,HUNTER_RIG_BIND_POINTS} from './app/game/hunterRig';
const assets=${JSON.stringify(source.assets)};
window.run=async()=>{
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const cellW=540,cellH=440;canvas.width=cellW*5;canvas.height=cellH*2;
  ctx.fillStyle='#182127';ctx.fillRect(0,0,canvas.width,canvas.height);
  const bind=solveHunterRig({pose:'idle',facing:1,phase:0}),rows=[];
  const edges=[['head','torso'],['torso','pelvis'],['armFrontUpper','armFrontLower'],['armFrontLower','handFront'],
    ['armBackUpper','armBackLower'],['armBackLower','handBack'],['legFrontUpper','legFrontLower'],['legFrontLower','footFront'],
    ['legBackUpper','legBackLower'],['legBackLower','footBack'],['armFrontUpper','armBackUpper'],['legFrontUpper','legBackUpper']];
  const marker=(p,color)=>{ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();};
  for(let col=0;col<assets.length;col++){
    const asset=assets[col],image=new Image();image.src=asset.src;await image.decode();
    for(let row=0;row<2;row++){
      const facing=row?-1:1,aim=row?Math.PI-.18:undefined;
      const wrist=asset.registration.anchor.startsWith('wrist');
      const frame=solveHunterRig({pose:'idle',facing,phase:0,...(aim===undefined?{}:wrist?{wristAimAngle:aim}:{handAimAngle:aim})});
      const bone=wrist?'armFrontLower':'handFront';let mount=relativeBoneMatrix(frame,bind,bone);
      if(asset.registration.anchor==='wrist-cannon')mount=multiplyAffine(mount,producedArsenalWristCannonRegistration(asset,mount,'classic',aim));
      else if(asset.id==='feral-crossbolt-gun-phg'&&aim!==undefined)mount=multiplyAffine(mount,producedArsenalAimRegistration(mount,aim,asset.registration.rigPivot));
      const fit=producedArsenalRigPlacement(asset),matrix=multiplyAffine(mount,fit.sourceToRig);
      ctx.save();ctx.translate(col*cellW+(facing===1?60:270),row*cellH+42);
      ctx.strokeStyle='#77939c';ctx.lineWidth=5;ctx.globalAlpha=.55;
      for(const [a,b] of edges){const pa=transformPoint(relativeBoneMatrix(frame,bind,a),HUNTER_RIG_BIND_POINTS[a]),pb=transformPoint(relativeBoneMatrix(frame,bind,b),HUNTER_RIG_BIND_POINTS[b]);
        ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.stroke();}
      ctx.globalAlpha=1;
      ctx.save();ctx.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);ctx.drawImage(image,0,0);ctx.restore();
      const pivot=transformPoint(matrix,asset.pivot),muzzle=producedArsenalMuzzlePoint(asset,mount);
      marker(pivot,'#66ffca');if(muzzle)marker(muzzle,'#ffb14d');
      ctx.restore();ctx.strokeStyle='#39454a';ctx.lineWidth=1;ctx.strokeRect(col*cellW+.5,row*cellH+.5,cellW-1,cellH-1);
      ctx.fillStyle='#edf5ee';ctx.font='16px sans-serif';ctx.fillText(asset.id,col*cellW+12,row*cellH+22);
      ctx.fillStyle='#a5bbc4';ctx.font='12px sans-serif';ctx.fillText(row?'Visée gauche · 1 pixel rig = 1 pixel canvas':'Repos droite · guide rig natif',col*cellW+12,row*cellH+40);
      const bounds=asset.bounds,corners=[{x:bounds.x,y:bounds.y},{x:bounds.x+bounds.width,y:bounds.y},
        {x:bounds.x,y:bounds.y+bounds.height},{x:bounds.x+bounds.width,y:bounds.y+bounds.height}].map(p=>transformPoint(matrix,p));
      const displayed=corners.map(p=>({x:p.x+(facing===1?60:270),y:p.y+42}));
      rows.push({id:asset.id,pose:row?'aim-left':'idle-right',anchor:asset.registration.anchor,pivot,muzzle,
        loadedWidth:image.naturalWidth,loadedHeight:image.naturalHeight,rigPixelScale:1,
        withinCell:displayed.every(p=>p.x>=0&&p.x<=cellW&&p.y>=0&&p.y<=cellH)});
    }
  }
  return {cases:rows,scope:'Original PNG bytes rendered at native rig scale with production transforms; schematic guide only, no full hunter art or animated chain proof.'};
};`;
const bundled = await build({ stdin: { contents: fixture, resolveDir: root, loader: "ts" }, bundle: true,
  write: false, format: "iife", platform: "browser", logLevel: "silent" });
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    if (pathname === "/") { res.setHeader("content-type", "text/html"); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#182127}canvas{display:block}</style><canvas></canvas><script src="/bundle.js"></script>'); }
    else if (pathname === "/bundle.js") { res.setHeader("content-type", "text/javascript"); res.end(bundled.outputFiles[0].contents); }
    else if (paths.has(pathname)) { res.setHeader("content-type", "image/png"); res.end(await readFile(resolve(root, `public${pathname}`))); }
    else { res.statusCode = 404; res.end(); }
  } catch { res.statusCode = 500; res.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 2700, height: 880 }, deviceScaleFactor: 1 });
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const report = await page.evaluate(() => window.run());
  assert.deepEqual(errors, []); assert.equal(report.cases.length, 10);
  assert.ok(report.cases.every(row => row.withinCell), "Native alpha bounds must fit the calibration cells");
  await mkdir(out, { recursive: true });
  await page.screenshot({ path: resolve(out, "calibration-sheet.png"), fullPage: true });
  await writeFile(resolve(out, "calibration.json"), JSON.stringify({ ...report, pageErrors: errors }, null, 2) + "\n");
  console.log(JSON.stringify({ cases: report.cases.length, nativeImages: source.assets.length, pageErrors: errors,
    report: "production/phg-mimicry-arsenal-20261209/art/calibration.json", screenshot: "production/phg-mimicry-arsenal-20261209/art/calibration-sheet.png" }));
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
