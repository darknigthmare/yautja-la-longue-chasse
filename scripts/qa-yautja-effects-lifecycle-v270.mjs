import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {readFileSync} from "node:fs";
import {mkdir,writeFile} from "node:fs/promises";
import {dirname,resolve,relative} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";
import {createPinnedNativePublicServerV94} from "./qa-native-public-server-v94-20261203.mjs";
import {createPinnedNativeAudioServer20261208} from "./qa-native-audio-server-20261208.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const out=resolve(root,process.env.FACE_QA_OUTPUT??"production/yautja-effects-lifecycle-20261208-v270/review");
await mkdir(out,{recursive:true});
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),sources={};
const bundle=await build({
  absWorkingDir:root,entryPoints:["tests/browser/yautja-effects-lifecycle-v270.fixture.tsx"],bundle:true,write:false,metafile:true,
  jsx:"automatic",platform:"browser",target:"es2022",outfile:"/tmp/yautja-effects-qa-v270/fixture.js",logLevel:"silent",
  plugins:[{name:"capture-executed-source",setup(builder){
    builder.onLoad({filter:/\.(tsx?|jsx?|json|css)$/},args=>{
      if(!args.path.startsWith(root+"/")||args.path.includes("/node_modules/"))return;
      const bytes=readFileSync(args.path);sources[relative(root,args.path)]=sha(bytes);
      const extension=args.path.split(".").pop();return{contents:bytes,loader:extension==="css"?(args.path.endsWith(".module.css")?"local-css":"css"):extension};
    });
  }},{name:"case-sensitive-biomask-modules",setup(builder){
    builder.onResolve({filter:/\/[bB]iomaskEditions$/},args=>({path:resolve(args.resolveDir,args.path+(args.path.endsWith("/BiomaskEditions")?".tsx":".ts"))}));
  }}],
});
const js=bundle.outputFiles.find(file=>file.path.endsWith(".js")),css=bundle.outputFiles.find(file=>file.path.endsWith(".css"));
for(const path of ["scripts/qa-yautja-effects-lifecycle-v270.mjs","scripts/qa-native-public-server-v94-20261203.mjs","scripts/qa-native-audio-server-20261208.mjs"])sources[path]=sha(readFileSync(resolve(root,path)));
const native=createPinnedNativePublicServerV94({root}),nativeAudio=await createPinnedNativeAudioServer20261208({root});
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}button,input,select{font:inherit}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script src="/fixture.js"></script></html>';
const server=createServer(async(req,res)=>{
  if(await native.serve(req,res)||await nativeAudio.serve(req,res))return;
  const path=(req.url??"/").split("?")[0];
  res.writeHead(200,{"content-type":path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":"text/html"});
  res.end(path==="/fixture.js"?js.contents:path==="/fixture.css"?css?.contents??"":html);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin=`http://127.0.0.1:${server.address().port}`,checks=[],errors=[];let browser,failure;
const report={createdAt:new Date().toISOString(),scope:"V270 local mask-event ownership and automatic/manual controls, paused cloak profile/cause ownership, real partial-background refraction, combined facial intent. Native assets, original synthesis; no film-accuracy certification.",bundleSha256:sha(js.contents),sourceSha256:sources,checks};
const check=async(name,run)=>{try{const evidence=await run();checks.push({name,status:"pass",evidence});console.log("PASS",name);}catch(error){checks.push({name,status:"fail",error:String(error)});throw error;}};
const close=(actual,expected)=>assert.ok(Math.abs(Number(actual)-Number(expected))<1e-8,`${actual} != ${expected}`);

try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--autoplay-policy=no-user-gesture-required"]});
  const page=await browser.newPage({viewport:{width:1280,height:950},deviceScaleFactor:1});
  native.observe(page,origin);page.on("pageerror",error=>errors.push(String(error)));
  await page.goto(origin);await page.waitForSelector("[data-face-fx-lab]");await page.evaluate(()=>window.effectsLifecycleQA.ready());
  const state=()=>page.locator("canvas").evaluate(canvas=>({...canvas.dataset}));
  const rendered=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const step=async(frames=1)=>{
    const before=await state();
    await page.evaluate(frames=>{const button=document.querySelector('[data-lab-step]');for(let i=0;i<frames;i++)button.click();},frames);
    await rendered();const after=await state();close(Number(after.elapsed)-Number(before.elapsed),frames/30);return after;
  };

  await check("native partial-cloak renders preserve opaque output and untouched exterior across four profiles",async()=>{
    const result=await page.evaluate(()=>window.effectsLifecycleQA.partialCloakSheet());
    for(const row of result.evidence){assert.equal(row.minimumAlpha,255);assert.equal(row.outerBorderChanged,0);assert.ok(row.amount===0?row.changedPixels===0:row.changedPixels>100);}
    for(const row of result.reduced)assert.equal(row.changedPixels,0);
    for(const profile of new Set(result.evidence.map(row=>row.profile))){const rows=result.evidence.filter(row=>row.profile===profile);close(rows[2].refractionPx*2,rows[4].refractionPx);}
    await writeFile(resolve(out,"native-four-profile-partial-cloak.png"),Buffer.from(result.png.split(",")[1],"base64"));
    const{png,...evidence}=result;return evidence;
  });

  await check("manual optics survive automatic-off but removal, mask change and pause cancel old pulses",async()=>{
    await page.locator('[data-lab-pause]').click();await page.locator('[data-lab-tab="lenses"]').click();
    await page.locator('[data-lab-auto-flash]').uncheck();await page.locator('[data-lab-mask-toggle]').click();await rendered();
    assert.equal((await state()).maskFlashAt,"none");
    await page.locator('[data-lab-flash]').click();const manual=await step(3);
    assert.equal(manual.maskFlashCause,"manual");assert.ok(Number(manual.lensIntensity)>0);
    await page.locator('[data-lab-mask-toggle]').click();await page.locator('[data-lab-mask-toggle]').click();await rendered();
    const equipped=await state();assert.equal(equipped.maskFlashAt,"none");assert.equal(Number(equipped.lensIntensity),0);
    await step(4);await page.locator('[data-lab-flash]').click();assert.ok(Number((await step(3)).lensIntensity)>0);
    await page.locator('[data-lab-mask]').selectOption("city");await rendered();assert.equal((await state()).maskFlashAt,"none");
    await step(6);await page.locator('[data-lab-flash]').click();await step(2);
    await page.locator('[data-lab-pause]').click();await rendered();await page.locator('[data-lab-pause]').click();await rendered();
    const paused=await state();assert.equal(paused.maskFlashAt,"none");assert.equal(Number(paused.lensIntensity),0);
    await page.waitForTimeout(120);const held=await state();assert.equal(held.elapsed,paused.elapsed);assert.equal(held.maskFlashAt,"none");
    return{manual,equipped,paused,held};
  });

  await check("activation and scan share the automatic preference and Feral never gains optical lenses",async()=>{
    await step(6);await page.locator('[data-lab-auto-flash]').check();
    await page.locator('[data-lab-mask-toggle]').click();await page.locator('[data-lab-mask-toggle]').click();
    const activation=await step(3);assert.equal(activation.maskFlashCause,"activation");assert.ok(Number(activation.lensIntensity)>0);
    await page.locator('[data-lab-auto-flash]').uncheck();await rendered();assert.equal((await state()).maskFlashAt,"none");
    await page.locator('[data-lab-auto-flash]').check();await rendered();assert.equal((await state()).maskFlashAt,"none");
    await step(4);await page.locator('[data-lab-scan-flash]').click();const scan=await step(3);
    assert.equal(scan.maskFlashCause,"scan");assert.ok(Number(scan.lensIntensity)>0);
    await page.locator('[data-lab-mask]').selectOption("feral");await rendered();const feral=await state();
    assert.equal(feral.maskFlashAt,"none");assert.equal(Number(feral.lensIntensity),0);assert.equal(await page.locator('[data-lab-flash]').isDisabled(),true);
    return{activation,scan,feral};
  });

  await check("reduced flashing clamps a manually requested pulse without disabling manual control",async()=>{
    await page.locator('[data-lab-auto-flash]').uncheck();await page.locator('[data-lab-mask]').selectOption("jungle");
    await page.getByLabel("Réduire mouvements et flashes",{exact:true}).check();await step(6);
    await page.locator('[data-lab-flash]').click();const reduced=await step(4);
    assert.equal(reduced.maskFlashCause,"manual");assert.ok(Number(reduced.lensIntensity)>0&&Number(reduced.lensIntensity)<=.28);
    await page.screenshot({path:resolve(out,"manual-optics-reduced-flashing.png")});
    await page.getByLabel("Réduire mouvements et flashes",{exact:true}).uncheck();return reduced;
  });

  await check("paused partial cloak keeps its engaged profile and cause, then reverses continuously across profiles",async()=>{
    await page.locator('[data-lab-tab="cloak"]').click();await page.locator('[data-lab-cloak-profile]').selectOption("classic-1987");
    await page.getByLabel("Cause de décamouflage").selectOption("water");await page.locator('[data-lab-cloak]').click();
    const partial=await step(6);assert.ok(Number(partial.cloak)>0&&Number(partial.cloak)<1);assert.equal(partial.cloakRupture,"manual");
    close(partial.refractionPx,Number(partial.cloak)*3.2);
    await page.locator('[data-lab-cloak-profile]').selectOption("feral-2022");await page.getByLabel("Cause de décamouflage").selectOption("energy");await rendered();
    const selected=await state();for(const key of ["elapsed","cloak","cloakProfile","cloakRupture","refractionPx"])assert.equal(selected[key],partial[key]);
    await page.screenshot({path:resolve(out,"partial-cloak-owned-transition.png")});
    await page.locator('[data-lab-cloak]').click();await rendered();const reversed=await state();
    close(reversed.cloak,partial.cloak);assert.equal(reversed.cloakProfile,"feral-2022");assert.equal(reversed.cloakRupture,"energy");
    const fading=await step(3);assert.ok(Number(fading.cloak)>0&&Number(fading.cloak)<Number(reversed.cloak));
    await page.locator('[data-lab-cloak-profile]').selectOption("surface-2010");await page.getByLabel("Cause de décamouflage").selectOption("water");
    await page.locator('[data-lab-cloak]').click();await rendered();const reactivated=await state();
    close(reactivated.cloak,fading.cloak);assert.equal(reactivated.cloakProfile,"surface-2010");assert.equal(reactivated.cloakRupture,"manual");
    return{partial,selected,reversed,fading,reactivated};
  });

  await check("water, damage and energy remain latched and preserve the authored rupture timing order",async()=>{
    await page.locator('[data-lab-cloak-profile]').selectOption("classic-1987");await step(30);const traces={};
    for(const cause of ["water","damage","energy"]){
      assert.equal(Number((await state()).cloak),1);await page.getByLabel("Cause de décamouflage").selectOption(cause);
      await page.locator('[data-lab-cloak]').click();const trace=await step(3);
      assert.equal(trace.cloakRupture,cause);assert.equal(trace.cloakProfile,"classic-1987");assert.ok(Number(trace.cloak)>0&&Number(trace.cloak)<1);
      await page.getByLabel("Cause de décamouflage").selectOption("manual");await rendered();const selected=await state();
      assert.equal(selected.cloakRupture,cause);assert.equal(selected.cloak,trace.cloak);traces[cause]=trace;
      if(cause!=="energy"){await page.locator('[data-lab-cloak]').click();await step(30);}
    }
    assert.ok(Number(traces.damage.cloak)<Number(traces.water.cloak));assert.ok(Number(traces.water.cloak)<Number(traces.energy.cloak));
    await step(36);assert.equal(Number((await state()).cloak),0);return traces;
  });

  await check("the compound intent control preserves a real roar receipt while adding gaze, blink and effort",async()=>{
    await page.locator('[data-lab-tab="face"]').click();await page.locator('[data-lab-mask-toggle]').click();await page.locator('[data-lab-pause]').click();
    await page.locator('[data-face-cue="roar"]').click();await page.waitForFunction(()=>{const d=document.querySelector("canvas").dataset;return d.voiceCue==="roar"&&Number(d.jaw)>.8;});
    await page.locator('[data-lab-combine-intents]').click();await page.waitForFunction(()=>{const d=document.querySelector("canvas").dataset;return d.voiceCue==="roar"&&Number(d.gazeX)>.7&&Number(d.blink)>.6&&Number(d.jaw)>.7;});
    const combined=await state();assert.equal(await page.locator('[data-lab-effort]').inputValue(),"0.8");
    await page.locator('[data-lab-pause]').click();await page.screenshot({path:resolve(out,"compound-intents-owned-voice.png")});return combined;
  });

  await check("the expanded face and optics controls fit a 390px mobile viewport",async()=>{
    await page.setViewportSize({width:390,height:844});await rendered();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await page.screenshot({path:resolve(out,"lifecycle-lab-mobile-390.png"),fullPage:true});
  });

  native.assertSuccessful();nativeAudio.assertSuccessful();assert.deepEqual(errors,[]);
}catch(error){failure=error;report.failure=String(error);}
finally{
  report.assets=native.evidence();report.audio=nativeAudio.evidence();report.browserErrors=errors;report.status=failure?"fail":"pass";
  await writeFile(resolve(out,"verification.json"),JSON.stringify(report,null,2)+"\n");
  await browser?.close();await new Promise(r=>server.close(r));
}
if(failure)throw failure;
console.log(JSON.stringify({status:"pass",checks:checks.length,bundleSha256:report.bundleSha256,output:out}));
