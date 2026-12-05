/** Actual production editor, native PNGs, persistence and DOM/Canvas pose review. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const out = fileURLToPath(new URL('./', import.meta.url));
mkdirSync(out, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterVariants.json'), 'utf8'));
const arsenal = JSON.parse(readFileSync(resolve(root, 'app/game/data/producedArsenal.json'), 'utf8'));
const variantIds = ['ref02-heavy-twin-cannon','ref10-heavy-cannon-statue','ref12-crowned-cyber-hunter'];
const targets = variantIds.flatMap(variantId => {
  const variant = catalogue.variants.find(item => item.id === variantId);
  assert.ok(variant, `Missing requested variant ${variantId}`);
  return variant.weaponEntryIds.map(id => arsenal.entries.find(item => item.id === id))
    .filter(entry => entry?.binding.id === 'plasma-caster')
    .map(entry => {
      const asset = arsenal.assets.find(item => item.id === entry.defaultAssetId);
      assert.ok(asset, `Missing native image ${entry.id}`);
      return {variant,entry,asset};
    });
});
assert.equal(targets.length,5,'Review exactly the five requested equipped cannons');
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/user-hunter-variants.fixture.tsx'],
  bundle: true, write: false, jsx: 'automatic', platform: 'browser', target: 'es2022', external: ['/game/*','/assets/*'],
  outfile: '/tmp/user-variant-browser/fixture.js', logLevel: 'silent',
  plugins: [{ name: 'distinct-biomask-modules', setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')),
    }));
  } }, { name: 'stable-catalogue-inputs', setup(builder) {
    builder.onLoad({filter:/[/\\]data[/\\]userHunterVariants\.json$/},()=>({contents:JSON.stringify(catalogue),loader:'json'}));
    builder.onLoad({filter:/[/\\]data[/\\]producedArsenal\.json$/},()=>({contents:JSON.stringify(arsenal),loader:'json'}));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Variantes Yautja · contrôle réel</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}button,input,select{font:inherit}button{padding:9px 12px;border:1px solid #6d8070;border-radius:4px;background:#24372c;color:#edf6ee;cursor:pointer}select{max-width:100%}button:disabled{opacity:.55}button[aria-pressed=true]{border-color:#d6b971}h1{font-size:25px}h2{font-size:19px}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const missing = new Set(), served = new Set(), historical = new Map(), historicalRequests = new Map(), expectedFailures = new Set();
const executeFile = promisify(execFile);
const types = { '.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json' };
const publicRoot = resolve(root, 'public');
const server = createServer(async (request,response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') { response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}); response.end(html); return; }
  if (pathname === '/fixture.js') { response.writeHead(200, {'Content-Type':'text/javascript; charset=utf-8'}); response.end(js.contents); return; }
  if (pathname === '/fixture.css') { response.writeHead(200, {'Content-Type':'text/css; charset=utf-8'}); response.end(css?.contents || ''); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, '.' + decodeURIComponent(pathname));
  let content;
  if (path.startsWith(publicRoot + sep) && existsSync(path)) content = readFileSync(path);
  else if (/^\/(?:game|assets\/produced-arsenal)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes('..')) {
    if (!historicalRequests.has(pathname)) {
      historicalRequests.set(pathname, executeFile('git', ['show', `HEAD:public${pathname}`], { cwd: root,
        maxBuffer: 8 * 1024 * 1024, timeout: 45000, encoding: 'buffer' }).then(result => result.stdout, () => null));
    }
    content = await historicalRequests.get(pathname);
    historical.set(pathname, content);
  }
  if (content) { served.add('public'+pathname); response.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream'}); response.end(content); }
  else { missing.add('public'+pathname); response.writeHead(404); response.end(); }
});
const results = [], errors = [], comparisons = [], completeImages = [];
let browser, failure, version, base, page;
const state = async () => JSON.parse(await page.locator('[data-user-fixture-state]').textContent());
const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function scenario(name, run) {
  try { await run(); results.push({name,status:'PASS'}); console.log(JSON.stringify({scenario:name,status:'PASS'})); }
  catch (error) { results.push({name,status:'FAIL',error:String(error)}); throw error; }
}
async function ready() {
  await page.waitForSelector('[data-user-canvas-status="ready"]');
  await page.locator('[data-user-fixture-rig] [data-rig-framing="contain"][data-rig-frame-ready="true"]').waitFor();
  await page.locator('[data-user-fixture-rig] [data-user-variant-status="modular"]').waitFor();
  const bad = await page.locator('[data-user-fixture-rig] img').evaluateAll(async images => {
    const outcomes = await Promise.all(images.map(async image => { try { await image.decode(); return image.naturalWidth > 0; } catch { return false; } }));
    return outcomes.filter(value => !value).length;
  });
  assert.equal(bad,0,'Every displayed rig image must decode');
  await settle();
}
async function select(id) { await page.locator('[data-user-variant-select]').selectOption(id); await ready(); }
async function capture(label) {
  await page.locator('[data-user-fixture-rig]').screenshot({path:resolve(out,label+'-dom.png')});
  await page.locator('[data-user-canvas-status]').screenshot({path:resolve(out,label+'-canvas.png')});
}
async function verifyEquippedSurface(selector, asset) {
  const surface = page.locator(selector);
  assert.equal(await surface.locator('[data-rig-slot="caster-mount"], [data-rig-slot="caster-upper-arm"], [data-rig-slot="caster-lower-arm"], [data-rig-slot="caster-yoke"]').count(),0,'Native assemblies must not receive the historical support a second time');
  const native = surface.locator(`img[src="${asset.src}"]`);
  await native.waitFor({state:'visible'});
  assert.equal(await native.count(),1,'The selected native cannon is rendered once on each surface');
  const info = await native.evaluate(async image => {
    await image.decode();
    const rect = image.getBoundingClientRect();
    const slot = image.closest('[data-rig-slot]');
    return {src:image.getAttribute('src'),currentSrc:image.currentSrc,width:image.naturalWidth,height:image.naturalHeight,
      renderedRect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},
      rigSlot:slot?.getAttribute('data-rig-slot') ?? null,style:image.getAttribute('style'),
      transform:getComputedStyle(image).transform};
  });
  assert.equal(info.src,asset.src);
  assert.equal(info.width,asset.width);
  assert.equal(info.height,asset.height);
  assert.ok(info.renderedRect.width>1 && info.renderedRect.height>1,'Native cannon is visibly scaled');
  const surfaceRect=await surface.boundingBox();
  assert.ok(surfaceRect);
  info.withinSurface={left:info.renderedRect.x-surfaceRect.x,top:info.renderedRect.y-surfaceRect.y,right:surfaceRect.x+surfaceRect.width-info.renderedRect.x-info.renderedRect.width,bottom:surfaceRect.y+surfaceRect.height-info.renderedRect.y-info.renderedRect.height};
  assert.ok(Object.values(info.withinSurface).every(value=>value>=-1),`The native cannon must not be clipped by its capture surface: ${selector} ${asset.id} ${JSON.stringify(info.withinSurface)}`);
  const decoded = await surface.locator('img').evaluateAll(async images => Promise.all(images.map(async image => {
    try { await image.decode(); return image.naturalWidth>0; } catch { return false; }
  })));
  assert.ok(decoded.length && decoded.every(Boolean),'All equipped character images decode');
  return info;
}
try {
  await new Promise((ok,fail) => { server.once('error',fail); server.listen(0,'127.0.0.1',ok); });
  base = `http://127.0.0.1:${server.address().port}/`;
  const providerModule = createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER
    || '/tmp/yautja-lot14-browser-tools/node_modules/@sparticuz/chromium/build/cjs/index.cjs');
  const provider = providerModule.default ?? providerModule;
  browser = await chromium.launch({executablePath:await provider.executablePath(),args:provider.args,headless:true});
  version = browser.version();
  page = await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
  page.setDefaultTimeout(20000);
  page.on('pageerror',error => errors.push(error.message));
  await page.goto(base+'?reset=1',{waitUntil:'domcontentloaded'});
  await ready();
  await page.getByLabel('Pose',{exact:true}).selectOption('idle');
  for (const {variant,entry,asset} of targets) {
    await select(variant.id);
    await page.locator(`[data-user-weapon="${entry.id}"]`).click();
    await page.getByLabel('Montrer les armes équipées',{exact:true}).check();
    for (const facing of [1,-1]) {
      if ((await state()).facing !== facing) await page.locator('[data-user-facing]').click();
      await ready();
      await page.locator('[data-user-homeworld-rig] [data-modular-status="user-variant-rig"]').waitFor();
      const current = await state();
      assert.equal(current.pose,'idle');
      assert.equal(current.facing,facing);
      assert.equal(current.appearance.userVariant.variantId,variant.id);
      assert.equal(current.appearance.producedArsenalSelections['plasma-caster'],entry.id);
      assert.ok(current.loadout.weaponIds.includes('plasma-caster'));
      assert.equal(await page.locator('[data-user-homeworld-rig] [data-user-variant]').getAttribute('data-user-variant'),variant.id);
      const dom = await verifyEquippedSurface('[data-user-fixture-rig]',asset);
      const homeworld = await verifyEquippedSurface('[data-user-homeworld-rig]',asset);
      await settle();
      const name = entry.id+'-idle-'+(facing===1?'right':'left');
      const captures = {dom:name+'-dom.png',homeworld:name+'-homeworld.png'};
      await page.locator('[data-user-fixture-rig]').screenshot({path:resolve(out,captures.dom)});
      await page.locator('[data-user-homeworld-rig]').screenshot({path:resolve(out,captures.homeworld)});
      results.push({name,status:'PASS',variant:variant.id,entry:entry.id,facing,pose:'idle',
        exactSelection:current.appearance.producedArsenalSelections['plasma-caster'],
        nativeSrc:asset.src,nativeMuzzle:asset.muzzle,registration:asset.registration,dom,homeworld,captures});
      console.log(JSON.stringify({name,status:'PASS'}));
    }
  }
  assert.equal(results.length,10);
  assert.deepEqual(errors,[],'No unhandled browser exceptions');
  assert.deepEqual([...missing],[],'No missing public images');
} catch(error) { failure=String(error);console.error(error); }
finally {
  if(page && failure) { try { await page.screenshot({path:resolve(out,'failure.png'),fullPage:true}); } catch {} }
  const report = {date:'2026-12-05',scope:'Actual production DOM and Homeworld render, five selected native cannons, idle in both directions. Exact selection and decoded PNG dimensions only; no mission firing or artistic 1:1 certification.',
    fixture:'tests/browser/user-hunter-variants.fixture.tsx',helperSource:'scripts/qa-user-hunter-variants.mjs',
    browser:version,status:failure?'FAIL':'PASS',
    catalogueSha256:createHash('sha256').update(JSON.stringify(catalogue)).digest('hex'),
    arsenalSha256:createHash('sha256').update(JSON.stringify(arsenal)).digest('hex'),
    variants:variantIds,weaponEntries:targets.map(target=>target.entry.id),renderCases:results.length,
    captureCount:results.length*2,results,errors,missingAssets:[...missing],servedAssets:[...served].sort(),
    historicalAssetsReadFromHead:[...historical].filter(([,data])=>data).map(([path])=>path),failure};
  writeFileSync(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  await browser?.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
if(failure)process.exitCode=1;
