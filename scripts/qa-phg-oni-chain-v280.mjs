/** Portable Chromium proof of the real HuntCanvas projectile call. Does not
 * substitute a renderer, mutate campaign files, or certify PHG mesh fidelity.
 * --prepare-only builds the fixture without starting a browser or server. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.env.QA_PHG_ONI_V280_OUT ?? resolve(root, "production/phg-mimicry-arsenal-20261210/v280/art/oni-native"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const sourcePaths = ["app/game/HuntCanvas.tsx", "app/game/systems/phgOniChainRenderingV280.ts",
  "app/game/systems/huntWeaponEffectsV276.ts", "app/game/systems/weaponModelGameplay.ts",
  "app/game/visionCanvas.ts", "app/game/visionMaterials.ts", "app/game/visionPaintV271.ts",
  "app/game/data/producedArsenal.json", "app/game/data/modularWeaponKits.json", "scripts/qa-phg-oni-chain-v280.mjs"];
const sourceHashes = {};
for (const path of sourcePaths) sourceHashes[path] = sha(await readFile(resolve(root, path)));
const source = await readFile(resolve(root, "app/game/HuntCanvas.tsx"), "utf8");
const fixture = source.replace("export default function HuntCanvas", "function HuntCanvas") + `
import {defaultSave as oniProofDefaultSave} from './save';
window.runOniChainProofV280=async()=>{
  const check=(condition,message)=>{if(!condition)throw Error(message);};
  const make=()=>{
    const save=oniProofDefaultSave('2026-12-10T12:00:00.000Z'),mission=MISSION_BY_ID['jungle-vey'];
    save.loadout.weaponIds=['wristblades','whip'];
    save.appearance.producedArsenalSelections={whip:'oni-chain-whip-phg'};
    const state=makeGameState(mission,save.loadout,save.inventory,'hunter',save.appearance,false,false,1,save.exploration);
    const enemyTemplate=state.enemies[0];
    state.world={...state.world,platforms:[],covers:[],hazards:[],climbables:[],pits:[]};
    Object.assign(state.player,{x:1000,y:state.world.floorY-state.player.height-60,
      activeWeaponSlot:1,facing:1,aiming:true,aimAngle:0,grounded:true,
      energy:state.player.maxEnergy,stamina:state.player.maxStamina});
    state.player.aimPoint={x:1700,y:state.player.y+state.player.height/2};
    state.enemies=[];state.boss.active=false;state.insertion.patrolIds=[];state.insertion.alertedIds=[];
    playerWeapon(state,mission,save.loadout,save.inventory,save.appearance);
    check(state.projectiles.length===1,'The actual Oni weapon must launch exactly one projectile');
    return{save,mission,state,enemyTemplate};
  };
  const paint=async(f,mode,reduced)=>{
    f.state.reducedMotionV270=reduced;
    const projectile=f.state.projectiles[0];
    const wrist=hunterModelUsesWristAimV275('whip',f.save.appearance);
    const angle=wrist?wristCannonAimAngle(f.state):f.state.player.aiming?f.state.player.aimAngle:undefined;
    const frame=solvePlayerRigFrame(f.state,f.state.player,wrist?undefined:angle,wrist?angle:undefined,f.save.appearance);
    const origin=hunterWeaponProjectileOrigin(frame,'whip',angle,f.save.appearance)??frame.anchors.handGrip;
    const canvas=document.createElement('canvas');canvas.width=360;canvas.height=140;
    const raw=canvas.getContext('2d'),strokes=[],arcs=[];let closes=0;
    const stroke=raw.stroke.bind(raw),arc=raw.arc.bind(raw),close=raw.closePath.bind(raw);
    raw.stroke=function(...args){strokes.push({color:this.strokeStyle,width:this.lineWidth,alpha:this.globalAlpha});return stroke(...args);};
    raw.arc=function(...args){arcs.push(args);return arc(...args);};
    raw.closePath=function(){closes++;return close();};
    const before=JSON.stringify(f.state);
    raw.translate(48-origin.x,70-origin.y);
    drawHunterProjectile(createVisionCanvasContext(raw,mode),f.state,f.save.appearance,{hunterProducedArsenal:{}},projectile);
    check(JSON.stringify(f.state)===before,'Rendering changed native simulation state');
    const bytes=raw.getImageData(0,0,canvas.width,canvas.height).data;
    const dx=projectile.x-origin.x,dy=projectile.y-origin.y,length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
    const widths=[];let visiblePixels=0;
    for(let i=3;i<bytes.length;i+=4)if(bytes[i]>12)visiblePixels++;
    for(let distance=12;distance<length-24;distance++){
      let width=0;
      for(let offset=-4;offset<=4;offset++){
        const x=Math.round(48+distance*ux-offset*uy),y=Math.round(70+distance*uy+offset*ux);
        if(x>=0&&x<canvas.width&&y>=0&&y<canvas.height&&bytes[(y*canvas.width+x)*4+3]>12)width++;
      }
      widths.push(width);
    }
    let transitions=0;for(let i=1;i<widths.length;i++)if(widths[i]!==widths[i-1])transitions++;
    const pixelDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
    return{canvas,report:{mode,reducedMotion:reduced,strokes,links:closes,arcs,visiblePixels,
      chainSpan:length,columnWidthRange:[Math.min(...widths),Math.max(...widths)],widthTransitions:transitions,
      pixelSha256:pixelDigest,origin,endpoint:{x:projectile.x,y:projectile.y},projectileRadius:projectile.radius}};
  };
  const cases=[],modes=['normal','thermal','electro','predtech'];
  const board=document.querySelector('canvas'),out=board.getContext('2d');
  board.width=400*4;board.height=310*2;out.fillStyle='#182127';out.fillRect(0,0,board.width,board.height);
  for(let row=0;row<2;row++)for(let col=0;col<modes.length;col++){
    const f=make();updateProjectiles(f.state,f.mission,.16);
    check(f.state.projectiles.length===1,'Oni must still be in flight before this draw');
    const result=await paint(f,modes[col],row===1);cases.push(result.report);
    out.fillStyle='#edf5ee';out.font='15px sans-serif';out.fillText(modes[col]+' · '+(row?'mouvements réduits':'normal'),col*400+12,row*310+24);
    out.drawImage(result.canvas,col*400+20,row*310+35);
    out.fillStyle='#b9c9d1';out.font='12px sans-serif';out.fillText('Appel natif 1:1 au-dessus · détail ×3 ci-dessous',col*400+12,row*310+192);
    out.imageSmoothingEnabled=false;out.drawImage(result.canvas,65,58,100,24,col*400+35,row*310+210,300,72);out.imageSmoothingEnabled=true;
    out.strokeStyle='#43515a';out.strokeRect(col*400+.5,row*310+.5,399,309);
  }
  const physics=[];
  for(const blocked of [false,true]){
    const f=make(),shot=f.state.projectiles[0];
    f.state.enemies=[{...f.enemyTemplate,active:true,alive:true,health:500,maxHealth:500,scanned:true,
      x:shot.x+140,y:shot.y-25,width:42,height:100,moveSpeed:0,damage:0,attackCooldown:1000,
      restrainedUntil:0,hitStunSeconds:0,knockbackVelocityX:0,knockbackVelocityY:0,waveActivationAt:null}];
    if(blocked)f.state.world.covers=[{id:'oni-proof-wall',x:shot.x+65,y:shot.y-100,width:12,height:200,protection:1,destructible:false}];
    f.state.reducedMotionV270=false;
    const withoutPaint=structuredClone(f.state);
    await paint(f,'normal',false);
    updateProjectiles(f.state,f.mission,.3);updateProjectiles(withoutPaint,f.mission,.3);
    const digestState=s=>JSON.stringify({player:s.player,projectiles:s.projectiles,enemies:s.enemies,elapsed:s.elapsed});
    const same=digestState(f.state)===digestState(withoutPaint),enemy=f.state.enemies[0];
    physics.push({blocked,paintDidNotChangePhysics:same,health:enemy.health,pullVelocity:enemy.knockbackVelocityX,
      restrainedUntil:enemy.restrainedUntil,projectiles:f.state.projectiles.length,
      expectedContact:blocked?enemy.health===500:enemy.health<500&&enemy.knockbackVelocityX<0&&enemy.restrainedUntil>f.state.elapsed});
  }
  return{cases,physics,scope:'Real makeGameState → playerWeapon → updateProjectiles → drawHunterProjectile in Chromium. Synthetic QA hunt only; no campaign write, no replacement renderer or generated weapon tip. Original generic impact arc retained. Art remains unvalidated.'};
};`;
const bundle = await build({ absWorkingDir: root, stdin: { contents: fixture, resolveDir: resolve(root, "app/game"), loader: "tsx" },
  bundle: true, write: false, format: "esm", platform: "browser", jsx: "automatic", target: "es2022",
  outfile: "/tmp/phg-oni-v280/fixture.js", loader: { ".css": "empty", ".module.css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
  plugins: [{ name: "case-sensitive-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
      args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
stop();
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
await mkdir(output, { recursive: true });
if (process.argv.includes("--prepare-only")) {
  await writeFile(resolve(output, "fixture.js"), js);
  await writeFile(resolve(output, "prepared.json"), JSON.stringify({ schemaVersion: 1, sourceHashes,
    bundleSha256: sha(js), browserExecuted: false, scope: "Prepared fixture only; no runtime claim." }, null, 2) + "\n");
  console.log(JSON.stringify({ output, preparedOnly: true, bundleBytes: js.length }));
} else {
  const errors = [], requests = [];
  const server = createServer((req, res) => {
    if (req.url === "/") { res.setHeader("content-type", "text/html"); res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#182127}canvas{display:block}</style><canvas></canvas><script type="module" src="/fixture.js"></script>'); }
    else if (req.url === "/fixture.js") { res.setHeader("content-type", "text/javascript"); res.end(js); }
    else if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); }
    else { requests.push(req.url); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium", headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage({ viewport: { width: 1600, height: 680 }, deviceScaleFactor: 1 });
    page.on("pageerror", error => errors.push(error.message));
    const origin = `http://127.0.0.1:${server.address().port}`;
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin);
    const report = await page.evaluate(() => window.runOniChainProofV280());
    const checks = [
      { name: "native call draws all four visions with and without reduced motion", pass: report.cases.length === 8 },
      { name: "bounded metallic link strokes replace only the Oni cable", pass: report.cases.every(row => row.links > 1 && row.links <= 96 && row.strokes.length === (row.reducedMotion ? 2 : 3)) },
      { name: "real canvas pixels expose segmented chain widths", pass: report.cases.every(row => row.visiblePixels > 150 && row.columnWidthRange[1] >= 3 && row.widthTransitions > 10) },
      { name: "native impact circle is retained", pass: report.cases.every(row => row.arcs.length === 1 && row.arcs[0][2] === row.projectileRadius && row.arcs[0][0] === row.endpoint.x && row.arcs[0][1] === row.endpoint.y) },
      { name: "spectral modes transform actual pixels", pass: new Set(report.cases.filter(row => !row.reducedMotion).map(row => row.pixelSha256)).size === 4 },
      { name: "drawing leaves native collision pull and damage unchanged", pass: report.physics.length === 2 && report.physics.every(row => row.paintDidNotChangePhysics && row.expectedContact && row.projectiles === 0) },
      { name: "no browser or asset error", pass: errors.length === 0 && requests.length === 0 },
    ];
    const changedInputs = [];
    for (const [path, hash] of Object.entries(sourceHashes)) if (sha(await readFile(resolve(root, path))) !== hash) changedInputs.push(path);
    checks.push({ name: "source remained stable during the proof", pass: changedInputs.length === 0 });
    await page.screenshot({ path: resolve(output, "oni-chain-native.png"), fullPage: true });
    const final = { schemaVersion: 1, capturedAt: new Date().toISOString(), browser: browser.version(), ...report,
      sourceHashes, bundleSha256: sha(js), errors, unexpectedRequests: requests, changedInputs, checks,
      passed: checks.every(row => row.pass), humanArtReviewGranted: false };
    await writeFile(resolve(output, "report.json"), JSON.stringify(final, null, 2) + "\n");
    console.log(JSON.stringify({ output, cases: report.cases.length, physics: report.physics, checks }));
    assert.ok(final.passed, "Native Oni chain render must satisfy every targeted gate");
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
}
