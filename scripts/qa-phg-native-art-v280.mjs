/** Actual hunt/Isles modular compositor, unchanged native source images and
 * production equipment selection. This is placement evidence, not art approval. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.env.QA_PHG_ART_V280_OUT ?? resolve(root, "production/phg-mimicry-arsenal-20261210/v280/art/native-render"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceHashes = {}, served = new Map(), missing = new Set(), errors = [];
const sources = ["app/game/HuntCanvas.tsx", "app/game/producedArsenal.ts", "app/game/hunterRig.ts",
  "app/game/HunterRigPreview.tsx", "app/game/data/producedArsenal.json", "app/game/data/modularWeaponKits.json",
  "scripts/qa-phg-native-art-v280.mjs"];
for (const path of sources) sourceHashes[path] = sha(await readFile(resolve(root, path)));
const fixture = `
import {createModularHunterCanvasRenderer} from './app/game/HuntCanvas';
import {defaultSave} from './app/game/save';
import {equipProducedArsenal,producedArsenalById,producedArsenalEntryVisual} from './app/game/producedArsenal';
import {producedArsenalMuzzlePoint,producedArsenalAimRegistration} from './app/game/producedArsenal';
import {solveHunterRig,relativeBoneMatrix,multiplyAffine} from './app/game/hunterRig';
import {modularWeaponKit} from './app/game/modularWeapons';
const rows=[], renderers=[];
window.run=async()=>{
  const board=document.querySelector('canvas'),out=board.getContext('2d');
  const models=['elder-sword-phg','war-club-phg','exalted-dual-swords-phg','feral-crossbolt-gun-phg'];
  const frames=[{pose:'idle',phase:0},{pose:'walk',phase:.28,speed:130},{pose:'run',phase:.63,speed:250}];
  const cellW=512,bind=solveHunterRig({pose:'idle',facing:1,phase:0});
  board.width=cellW*4;board.height=552*8;out.fillStyle='#182127';out.fillRect(0,0,board.width,board.height);
  const original=CanvasRenderingContext2D.prototype.drawImage;
  let observed=null;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(observed&&this.canvas===observed.canvas&&image instanceof HTMLImageElement){
      const path=new URL(image.currentSrc||image.src,location.href).pathname;
      if(path.startsWith('/assets/produced-arsenal/')||path.startsWith('/assets/modular-weapons/')){
        const m=this.getTransform();observed.draws.push({path,transform:[m.a,m.b,m.c,m.d,m.e,m.f],args});
      }
    }
    return original.call(this,image,...args);
  };
  try{
    for(let col=0;col<models.length;col++){
      const id=models[col],entry=producedArsenalById(id),visual=producedArsenalEntryVisual(entry);
      const save=defaultSave('2026-12-10T00:00:00.000Z');
      save.inventory.unlockedWeaponIds=[...new Set([...save.inventory.unlockedWeaponIds,entry.binding.id])];
      const selected=equipProducedArsenal(save,id);if(!selected.ok)throw Error('Equipment selection failed '+id);
      const s=selected.save,slot=s.loadout.weaponIds.indexOf(entry.binding.id);
      if(slot<0)throw Error('Selected weapon is absent from native loadout');
      const renderer=await createModularHunterCanvasRenderer({appearance:s.appearance,loadout:s.loadout});renderers.push(renderer);
      const kit=modularWeaponKit(visual.id),expectedPaths=kit?kit.parts.map(p=>p.src):[visual.src];
      let row=0;
      const poses=id==='feral-crossbolt-gun-phg'?[...frames,{pose:'idle',phase:0,aiming:true}]:frames;
      for(const facing of [1,-1])for(const frame of poses){
        const draws=[];observed={canvas:renderer.canvas,draws};
        const args={...frame,seconds:10+row*.1,facing,aimAngle:facing===1?0:Math.PI,weaponSlot:slot,visionMode:'normal'};
        renderer.render(args);observed=null;
        const native=renderer.canvas.getContext('2d'),pixels=native.getImageData(0,0,renderer.canvas.width,renderer.canvas.height).data;
        let visible=0,border=0,minX=renderer.canvas.width,minY=renderer.canvas.height,maxX=-1,maxY=-1;
        for(let y=0;y<renderer.canvas.height;y++)for(let x=0;x<renderer.canvas.width;x++){
          if(pixels[(y*renderer.canvas.width+x)*4+3]<128)continue;
          visible++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
          if(x===0||y===0||x===renderer.canvas.width-1||y===renderer.canvas.height-1)border++;
        }
        const counts=Object.fromEntries(expectedPaths.map(path=>[path,draws.filter(d=>d.path===path).length]));
        let muzzleRegistration=null;
        if(visual.muzzle){
          const rig=solveHunterRig({pose:frame.pose,phase:frame.phase,facing,speed:frame.speed||0,verticalVelocity:0,
            scale:1,aimAngle:frame.aiming?args.aimAngle:undefined,worldX:64,worldY:70});
          let mount=relativeBoneMatrix(rig,bind,'handFront');
          if(frame.aiming)mount=multiplyAffine(mount,producedArsenalAimRegistration(mount,args.aimAngle,visual.registration.rigPivot));
          const expected=producedArsenalMuzzlePoint(visual,mount);expected.x+=(renderer.canvas.width-384)/2;
          const draw=draws.find(draw=>draw.path===visual.src),m=new DOMMatrix(draw.transform),a=draw.args;
          const actual=m.transformPoint(new DOMPoint(a[0]+visual.muzzle.x*a[2]/visual.width,a[1]+visual.muzzle.y*a[3]/visual.height));
          muzzleRegistration={expected,actual:{x:actual.x,y:actual.y},error:Math.hypot(expected.x-actual.x,expected.y-actual.y)};
        }
        out.drawImage(renderer.canvas,col*cellW+(cellW-renderer.canvas.width)/2,row*552+36);
        out.fillStyle='#edf5ee';out.font='14px sans-serif';out.fillText(id+' · '+(frame.aiming?'aim':frame.pose)+' · '+(facing===1?'droite':'gauche'),col*cellW+10,row*552+22);
        out.strokeStyle='#43515a';out.strokeRect(col*cellW+.5,row*552+.5,cellW-1,551);
        rows.push({modelId:id,visualId:visual.id,pose:frame.pose,phase:frame.phase,facing,weaponSlot:slot,
          aiming:!!frame.aiming,canvas:[renderer.canvas.width,renderer.canvas.height],
          optics:[renderer.maskOpticsCanvas.width,renderer.maskOpticsCanvas.height],footAnchor:renderer.footAnchor,
          nativePixelScale:1,expectedPaths,counts,draws,muzzleRegistration,
          missingAssets:[...renderer.missingAssets],visiblePixels:visible,opaqueBorderPixels:border,
          alpha128Bounds:{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}});row++;
      }
    }
  }finally{observed=null;CanvasRenderingContext2D.prototype.drawImage=original;for(const r of renderers)r.dispose();}
  return{cases:rows,scope:'Native createModularHunterCanvasRenderer shared by hunt and Isles, full existing modular body and equipment, idle/walk/run both facings and Crossbolt aim. No image replacement or drawing function stub. No campaign, melee timing, hidden-side reconstruction or human art certification.'};
};`;
const bundle = await build({ absWorkingDir: root, stdin: { contents: fixture, resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", target: "es2022",
  outfile: "/tmp/phg-art-v280/fixture.js", loader: { ".css": "empty", ".module.css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
  plugins: [{ name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
stop();
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
const publicRoot = await realpath(resolve(root, "public"));
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    if (path === "/") { res.setHeader("content-type", "text/html"); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#182127}canvas{display:block}</style><canvas></canvas><script type="module" src="/fixture.js"></script>'); return; }
    if (path === "/fixture.js") { res.setHeader("content-type", "text/javascript"); res.end(js); return; }
    if (path === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    if (!/^\/(game|assets|audio|sprites)\//.test(path) || path.includes("\\")) throw Error("Invalid asset path");
    const target = await realpath(resolve(publicRoot, "." + path));
    if (!target.startsWith(publicRoot + sep)) throw Error("Asset outside public root");
    const bytes = await readFile(target); served.set(path, { bytes: bytes.length, sha256: sha(bytes) });
    res.setHeader("content-type", ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json" })[extname(target)] ?? "application/octet-stream");res.end(bytes);
  } catch { missing.add((req.url ?? "").split("?")[0]);res.writeHead(404);res.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 2048, height: 900 }, deviceScaleFactor: 1 });
  page.on("pageerror", error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin);
  const report = await page.evaluate(() => window.run());
  const checks = [
    { name: "all twenty-six native poses rendered", pass: report.cases.length === 26 },
    { name: "every native body and equipment asset loaded", pass: missing.size === 0 && report.cases.every(row => row.missingAssets.length === 0) },
    { name: "revision selection paints the actual new native images", pass: report.cases.filter(row => row.modelId !== "exalted-dual-swords-phg").every(row => row.visualId.endsWith("-v280") && Object.values(row.counts).every(n => n === 1)) },
    { name: "Exalted paints each native piece once on each hand", pass: report.cases.filter(row => row.modelId === "exalted-dual-swords-phg").every(row => Object.values(row.counts).every(n => n === 2)) },
    { name: "actual full hunters remain visible", pass: report.cases.every(row => row.visiblePixels > 10000) },
    { name: "complete native silhouettes stay inside the shared hunter canvas", pass: report.cases.every(row => row.opaqueBorderPixels === 0) },
    { name: "Crossbolt padding preserves native scale and matching optical/foot anchors", pass: report.cases.every(row =>
      row.canvas[0] === (row.modelId === "feral-crossbolt-gun-phg" ? 512 : 384) && row.canvas[1] === 512 &&
      row.optics[0] === row.canvas[0] && row.optics[1] === row.canvas[1] && row.footAnchor.x === .5 && row.footAnchor.y === 436 / 512) },
    // Chromium exposes float32 Canvas transform components; 0.0001 px tolerates
    // their observed <0.000009 px rounding while still rejecting any pixel drift.
    { name: "Crossbolt real painted muzzle follows production projectile registration", pass: report.cases.filter(row => row.modelId === "feral-crossbolt-gun-phg")
      .every(row => row.muzzleRegistration && row.muzzleRegistration.error < .0001) },
    { name: "no browser exception", pass: errors.length === 0 },
  ];
  const changedInputs = [];
  for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedInputs.push(path);
  checks.push({ name: "source remained stable during the proof", pass: changedInputs.length === 0 });
  await mkdir(output, { recursive: true });
  await page.screenshot({ path: resolve(output, "native-hunters.png"), fullPage: true });
  const final = { schemaVersion: 1, capturedAt: new Date().toISOString(), browser: browser.version(), ...report,
    sourceHashes, bundleSha256: sha(js), served: Object.fromEntries([...served].sort()), missing: [...missing].sort(),
    errors, changedInputs, checks, passed: checks.every(row => row.pass), humanArtReviewGranted: false };
  await writeFile(resolve(output, "report.json"), JSON.stringify(final, null, 2) + "\n");
  console.log(JSON.stringify({ output, cases: report.cases.length, assets: served.size, missing: [...missing], checks,
    borders: report.cases.filter(row => row.opaqueBorderPixels).map(row => ({ modelId: row.modelId, pose: row.pose, facing: row.facing, pixels: row.opaqueBorderPixels })) }));
  assert.ok(final.passed, "Native equipment render must satisfy every placement gate");
} finally { await browser?.close();await new Promise(resolve => server.close(resolve)); }
