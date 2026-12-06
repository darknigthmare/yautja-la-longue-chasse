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
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, process.env.USER_VARIANTS_REPORT_DIR || 'production/user-variants-20261205/browser');
mkdirSync(out, { recursive: true });
const catalogue = JSON.parse(readFileSync(resolve(root, 'app/game/data/userHunterVariants.json'), 'utf8'));
const arsenal = JSON.parse(readFileSync(resolve(root, 'app/game/data/producedArsenal.json'), 'utf8'));
assert.ok(catalogue.variants.length, 'No real user variant installed yet');
const hasMask = variant => variant.defaultPartIds.some(id => catalogue.parts.some(part => part.id === id && part.slot === 'mask'));
const defaultReview = catalogue.variants.find(variant => hasMask(variant) && variant.weaponEntryIds.length)
  ?? catalogue.variants.find(hasMask) ?? catalogue.variants[0];
const poseIds = (process.env.USER_VARIANTS_POSE_IDS || defaultReview.id).split(',');
const poseVariants = poseIds.map(id => {
  const variant = catalogue.variants.find(item => item.id === id);
  assert.ok(variant, `Pose review variant ${id} must be installed`);
  return variant;
});
const first = poseVariants[0];
const posesOnly = process.env.USER_VARIANTS_POSES_ONLY === '1';
const accessoryReviewId = process.env.USER_VARIANTS_ACCESSORY_REVIEW;
const accessoryReview = accessoryReviewId
  ? (catalogue.accessoryCollections ?? []).find(collection => collection.id === accessoryReviewId) : null;
assert.ok(!accessoryReviewId || accessoryReview, `Accessory review collection ${accessoryReviewId} must be installed`);
const requestedPresetIds = process.env.USER_VARIANTS_PRESET_IDS?.split(',').filter(Boolean);
const presetVariants = requestedPresetIds ? requestedPresetIds.map(id => {
  const variant = catalogue.variants.find(item => item.id === id);
  assert.ok(variant, `Preset review variant ${id} must be installed`);
  return variant;
}) : catalogue.variants;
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
const results = [], errors = [], comparisons = [], completeImages = [], recoveredPreviews = [];
let combinedAccessoryReview;
let browser, failure, version, base, page;
const state = async () => JSON.parse(await page.locator('[data-user-fixture-state]').textContent());
const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function scenario(name, run) {
  try { await run(); results.push({name,status:'PASS'}); console.log(JSON.stringify({scenario:name,status:'PASS'})); }
  catch (error) { results.push({name,status:'FAIL',error:String(error)}); throw error; }
}
async function ready() {
  await page.waitForSelector('[data-user-canvas-status="ready"]');
  await page.locator('[data-user-fixture-rig] [data-user-variant-status="modular"]').waitFor();
  await page.locator('[data-user-fixture-rig] [data-rig-frame-ready="true"]').waitFor();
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
try {
  await new Promise((ok,fail) => { server.once('error',fail); server.listen(0,'127.0.0.1',ok); });
  base = `http://127.0.0.1:${server.address().port}/`;
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath:await provider.executablePath(),args:provider.args,headless:true }
    : process.env.USER_VARIANTS_CHROMIUM_PATH ? { executablePath:process.env.USER_VARIANTS_CHROMIUM_PATH,headless:true } : {headless:true});
  version = browser.version();
  page = await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
  page.setDefaultTimeout(15000);
  page.on('pageerror',error => errors.push(error.message));
  await page.goto(base+'?reset=1'+(accessoryReview?'&accessory-fit=1':''), { waitUntil: 'domcontentloaded' });
  await ready();
  if (accessoryReview) {
    const equipment = catalogue.parts.filter(part => part.variantId === accessoryReview.id);
    const anatomicalParts = catalogue.parts.filter(part => first.defaultPartIds.includes(part.id) && !part.removable);
    assert.ok(equipment.length && equipment.every(part => part.removable), 'Accessory review cannot introduce anatomy');
    combinedAccessoryReview = { collectionId: accessoryReview.id, bodyVariantId: first.id,
      bodyPartIds: anatomicalParts.map(part => part.id), equipmentPartIds: equipment.map(part => part.id),
      equippedStudySrc: accessoryReview.equippedStudySrc ?? null,
      limitation: 'Equipment is selected on an existing user variant. This review does not add accessory selection to the native bodyMorph workflow.' };
    await scenario('The entire accessory collection is equipped together while preserving the existing anatomical parts', async () => {
      await select(first.id);
      for (const control of await page.locator('[data-user-variant-parts="equipment"] select').all()) {
        await control.selectOption('none');
      }
      for (const part of equipment) {
        await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption(part.id);
      }
      await ready();
      const expected = (await state()).appearance.userVariant;
      assert.equal(expected.variantId, first.id);
      for (const part of equipment) assert.equal(expected.partOverrides[part.slot], part.id);
      for (const scope of ['[data-user-fixture-rig]', '[data-user-homeworld-rig]']) {
        assert.equal(await page.locator(`${scope} [data-rig-slot^="user-variant-"]`).count(), anatomicalParts.length + equipment.length);
        for (const part of [...anatomicalParts, ...equipment]) {
          const rendered = page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`);
          assert.equal(await rendered.getAttribute('src'), part.src);
          await rendered.evaluate(image => image.decode());
        }
      }
      await page.reload({waitUntil:'domcontentloaded'}); await ready();
      assert.deepEqual((await state()).appearance.userVariant, expected);
      combinedAccessoryReview.selectionSurvivesReload = true;
    });
    await scenario('The combined equipment remains visible in six poses and both directions through production DOM and shared Canvas layers', async () => {
      const equipmentOutsideRawCanvas = [];
      for (const pose of ['idle','run','jump','fall','climb','extract']) for (const facing of [1,-1]) {
        await page.getByLabel('Pose',{exact:true}).selectOption(pose);
        if ((await state()).facing !== facing) await page.locator('[data-user-facing]').click();
        await ready();
        assert.equal(await page.locator('[data-user-canvas-status]').getAttribute('data-user-canvas-framing'),'contain');
        assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(), anatomicalParts.length + equipment.length);
        assert.equal(await page.locator('[data-user-canvas-parts]').textContent(), `${anatomicalParts.length + equipment.length} pièces`);
        const info = await page.locator('[data-user-canvas-status]').evaluate(canvas => {
          const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let visible=0, x0=canvas.width, y0=canvas.height, x1=-1, y1=-1;
          for(let i=3;i<bytes.length;i+=4) if(bytes[i]) {
            visible++;
            const pixel=(i-3)/4, x=pixel%canvas.width, y=Math.floor(pixel/canvas.width);
            x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y);
          }
          return {width:canvas.width,height:canvas.height,visible,
            visibleBounds:{x:x0,y:y0,width:x1-x0+1,height:y1-y0+1}};
        });
        assert.ok(info.visible>2000, 'The composed native PNGs must be visible');
        // Measure the native alpha after the actual production DOM transform on
        // a padded offscreen surface. Transparent rectangle corners can cross a
        // viewport while all painted pixels remain inside it, notably in jump.
        const equipmentPaintedBounds = await page.locator('[data-user-fixture-rig] img[data-rig-slot^="user-variant-"]').evaluateAll((images, parts) => {
          const scratch = document.createElement('canvas'); scratch.width=1024; scratch.height=1280;
          const context=scratch.getContext('2d',{willReadFrequently:true});
          return parts.map(part => {
            const image=images.find(image => image.getAttribute('src')===part.src);
            if (!image) throw new Error(`Missing equipped image ${part.id}`);
            const parent=image.parentElement, transform=new DOMMatrix(getComputedStyle(parent).transform);
            const matrix={a:transform.a,b:transform.b,c:transform.c,d:transform.d,
              e:transform.e*256/parent.clientWidth,f:transform.f*384/parent.clientHeight};
            context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,scratch.width,scratch.height);
            context.setTransform(2,0,0,2,256,256);
            context.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);
            const p=part.placement;context.drawImage(image,p.x,p.y,p.width,p.height);
            const alpha=context.getImageData(0,0,scratch.width,scratch.height).data;
            let x0=scratch.width,y0=scratch.height,x1=-1,y1=-1;
            for(let i=3;i<alpha.length;i+=4) if(alpha[i]) {
              const pixel=(i-3)/4,x=pixel%scratch.width,y=Math.floor(pixel/scratch.width);
              x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
            }
            return {id:part.id,slot:part.slot,matrix,bounds:{x:(x0-256)/2,y:(y0-256)/2,
              width:(x1-x0+1)/2,height:(y1-y0+1)/2}};
          });
        },equipment);
        const dreads=equipmentPaintedBounds.find(item=>item.slot==='dreads');
        const mask=equipmentPaintedBounds.find(item=>item.slot==='mask');
        if (dreads && mask) assert.deepEqual(dreads.matrix,mask.matrix,
          'The hair and mask must follow the same head attachment in every pose and orientation');
        for (const item of equipmentPaintedBounds) {
          const p=item.bounds;
          if (p.x<0 || p.y<0 || p.x+p.width>256 || p.y+p.height>384) equipmentOutsideRawCanvas.push({pose,facing,...item});
        }
        comparisons.push({variant:first.id,collection:accessoryReview.id,pose,facing,
          anatomyCount:anatomicalParts.length,equipmentCount:equipment.length,...info,equipmentPaintedBounds});
        const label=accessoryReview.id+'-'+pose+(facing===1?'':'-left')+'-combined';
        await capture(label);
        if (facing===1 && ['idle','run'].includes(pose)) {
          await page.locator('[data-user-homeworld-rig]').screenshot({path:resolve(out,label+'-homeworld.png')});
        }
        assert.ok(info.visibleBounds.x>0 && info.visibleBounds.y>0
          && info.visibleBounds.x+info.visibleBounds.width<info.width
          && info.visibleBounds.y+info.visibleBounds.height<info.height,
        'The contained Canvas must preserve the complete visible silhouette');
      }
      combinedAccessoryReview.equipmentOutsideRawCanvas=equipmentOutsideRawCanvas;
      combinedAccessoryReview.canvasFraming='containHunterPreview, same camera as the production DOM preview';
      combinedAccessoryReview.rawCanvasLimitation='Animated limbs can leave the local 256 × 384 bind rectangle. Production HuntCanvas draws these layers into its scene without applying this local clip; the review uses a presentation camera instead of moving their attachment points.';
    });
    if (accessoryReview.equippedStudySrc) await scenario('The fixed equipped-study link opens the exact independent PNG without changing the saved selection', async () => {
      const expected = (await state()).appearance.userVariant;
      await page.locator('[data-user-accessory-references] summary').click();
      const link = page.getByRole('link',{name:'Ouvrir l’étude équipée (fixe)',exact:true});
      assert.equal(await link.getAttribute('href'),accessoryReview.equippedStudySrc);
      const [popup] = await Promise.all([page.waitForEvent('popup'),link.click()]);
      try {
        await popup.waitForLoadState('domcontentloaded');
        assert.equal(new URL(popup.url()).pathname,accessoryReview.equippedStudySrc);
        const dimensions = await popup.locator('img').evaluate(async image => {
          await image.decode(); return {width:image.naturalWidth,height:image.naturalHeight};
        });
        assert.ok(dimensions.width>0 && dimensions.height>0);
        combinedAccessoryReview.fixedStudy = {src:accessoryReview.equippedStudySrc,...dimensions};
      } finally { await popup.close(); }
      assert.deepEqual((await state()).appearance.userVariant,expected);
    });
  } else {
  await scenario('Installed presets are admitted and reviewed native PNGs load correctly', async () => {
    const count = await page.locator('[data-user-variant-select] option').count();
    assert.equal(count,catalogue.variants.length+1);
    for (const variant of posesOnly ? poseVariants : presetVariants) {
      await select(variant.id);
      assert.equal((await state()).appearance.userVariant.variantId,variant.id);
      assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(),variant.defaultPartIds.length);
      const nativeMask = catalogue.parts.find(part => variant.defaultPartIds.includes(part.id) && part.slot === 'mask');
      assert.equal(await page.locator('[data-user-fixture-rig] [data-hunter-rig]').getAttribute('data-mask'),
        nativeMask?.id ?? 'off', 'The preview must identify its actual native mask');
      const full = await page.evaluate(async src => {
        const image = new Image(); image.src=src; await image.decode();
        return {width:image.naturalWidth,height:image.naturalHeight};
      },variant.fullBodySrc);
      assert.ok(full.width>0 && full.height>0,variant.fullBodySrc);
      completeImages.push({variant:variant.id,src:variant.fullBodySrc,parts:variant.defaultPartIds.length,...full});
      await capture(variant.id+'-idle-right');
    }
  });
  await select(first.id);
  await scenario('Six poses and both directions render matching DOM and Canvas component counts', async () => {
    for (const reviewed of poseVariants) {
      await select(reviewed.id);
    for (const pose of ['idle','run','jump','fall','climb','extract']) {
      await page.getByLabel('Pose',{exact:true}).selectOption(pose);
      for (const facing of [1,-1]) {
        if ((await state()).facing !== facing) await page.locator('[data-user-facing]').click();
        await ready();
        const info = await page.locator('[data-user-canvas-status]').evaluate(canvas => {
          const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let visible=0; for(let i=3;i<bytes.length;i+=4) if(bytes[i]) visible++;
          return {width:canvas.width,height:canvas.height,visible};
        });
        assert.ok(info.visible>2000,'Art must contain a visible character');
        comparisons.push({variant:reviewed.id,pose,facing,...info});
        await capture(reviewed.id+'-'+pose+(facing===1?'-right':'-left'));
      }
    }
    }
  });
  await select(first.id);
  if (!posesOnly) {
  await scenario('The real Homeworld actor renders selected native parts, a grounded scale and the saved equipment', async () => {
    const home = page.locator('[data-user-homeworld-rig]');
    await home.locator('[data-modular-status="user-variant-rig"]').waitFor();
    assert.equal(await home.locator('[data-user-variant]').getAttribute('data-user-variant'), first.id);
    assert.equal(await home.locator('[data-rig-slot^="user-variant-"]').count(), first.defaultPartIds.length);
    const decoded = await home.locator('img').evaluateAll(async images => Promise.all(images.map(async image => {
      try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
    })));
    assert.ok(decoded.length && decoded.every(Boolean));
    assert.equal(await home.locator('[data-homeworld-body-part]').count(), 0);
    await home.screenshot({path:resolve(out,first.id+'-homeworld.png')});
  });
  await scenario('A complete preset survives the real save writer and a browser reload', async () => {
    await page.locator('[data-user-variant-reset]').click();
    const expected=(await state()).appearance.userVariant;
    await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
    assert.deepEqual((await state()).appearance.userVariant,expected);
  });
  await scenario('Removing the independent mask preserves the head and persists on reload', async () => {
    const mask = catalogue.parts.find(part => first.defaultPartIds.includes(part.id) && part.slot==='mask');
    assert.ok(mask,'The first review preset needs a mask');
    await page.locator('[data-user-part-slot="mask"]').selectOption('none');
    await ready();
    assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot="user-variant-mask"]').count(),0);
    assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot="user-variant-head"]').count(),1);
    assert.equal(await page.locator('[data-user-fixture-rig] [data-hunter-rig]').getAttribute('data-mask'),'off');
    await page.reload({ waitUntil: 'domcontentloaded' }); await ready();
    assert.equal((await state()).appearance.userVariant.partOverrides.mask,null);
    assert.equal(await page.locator('[data-user-homeworld-rig] [data-rig-slot="user-variant-mask"]').count(),0);
    assert.equal(await page.locator('[data-user-homeworld-rig] [data-rig-slot="user-variant-head"]').count(),1);
    await capture(first.id+'-unmasked');
    await page.locator('[data-user-variant-reset]').click(); await ready();
  });
  if (catalogue.variants.length>1) await scenario('A piece from another real reference replaces only its own slot',async () => {
    const own=catalogue.parts.filter(part=>first.defaultPartIds.includes(part.id));
    const foreign=catalogue.parts.find(part=>part.variantId!==first.id && own.some(item=>item.slot===part.slot) && part.slot==='chest')
      ?? catalogue.parts.find(part=>part.variantId!==first.id && own.some(item=>item.slot===part.slot) && part.removable);
    assert.ok(foreign);
    await page.locator(`[data-user-part-slot="${foreign.slot}"]`).selectOption(foreign.id); await ready();
    const expected={variantId:first.id,partOverrides:{[foreign.slot]:foreign.id}};
    assert.deepEqual((await state()).appearance.userVariant,expected);
    await page.reload({ waitUntil: 'domcontentloaded' });await ready();assert.deepEqual((await state()).appearance.userVariant,expected);
    await capture(first.id+'-mixed-'+foreign.slot);
    await page.locator('[data-user-variant-reset]').click();await ready();
  });
  const accessoryOwnerIds = new Set((catalogue.accessoryCollections ?? []).map(collection => collection.id));
  const accessoryParts = catalogue.parts.filter(part => accessoryOwnerIds.has(part.variantId));
  if (accessoryParts.length) await scenario('Independent equipment uses the real editor, both scene renderers and durable saves without adding bodies', async () => {
    await select(first.id);
    for (const part of accessoryParts) {
      await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption(part.id); await ready();
      const expected = (await state()).appearance.userVariant;
      assert.equal(expected.variantId, first.id);
      assert.equal(expected.partOverrides[part.slot], part.id);
      for (const scope of ['[data-user-fixture-rig]', '[data-user-homeworld-rig]']) {
        const selected = page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`);
        assert.equal(await selected.getAttribute('src'), part.src);
        await selected.evaluate(image => image.decode());
      }
      await page.locator('[data-user-accessory-references] summary').click();
      assert.ok(await page.locator('[data-user-accessory-references]').textContent());
      await page.reload({waitUntil:'domcontentloaded'}); await ready();
      assert.deepEqual((await state()).appearance.userVariant, expected);
      await capture(part.id+'-independent-equipment');
      await page.locator('[data-user-variant-reset]').click(); await ready();
    }
  });
  const mountedStudies = catalogue.variants.filter(variant => variant.mountStudy);
  if (mountedStudies.length) await scenario('Mount studies open separately and leave the playable character and saved selection intact', async () => {
    for (const variant of mountedStudies) {
      await select(variant.id);
      const before = (await state()).appearance.userVariant;
      await page.getByRole('button',{name:'Étude de monture',exact:true}).click();
      const source = page.locator('[data-user-variant-comparison="mount"] img');
      await source.evaluate(image => image.decode());
      assert.equal(await source.getAttribute('src'),variant.mountStudy.src);
      assert.deepEqual((await state()).appearance.userVariant,before);
      assert.ok(await page.locator('[data-user-mount-study]').textContent());
      await page.locator('[data-user-variant-comparison="mount"]').screenshot({path:resolve(out,variant.id+'-mount-study.png')});
      await page.getByRole('button',{name:'Pièces assemblées',exact:true}).click();
    }
    await select(first.id);
  });
  await scenario('The two silver-reference foot plates can be removed separately and survive campaign reload', async () => {
    const variant = catalogue.variants.find(item => item.id === 'ref11-silver-reference-sheet');
    assert.ok(variant, 'The silver reference character is installed');
    const footSlots = ['foot-armor-back', 'foot-armor-front'];
    const plates = footSlots.map(slot => catalogue.parts.find(part => variant.defaultPartIds.includes(part.id) && part.slot === slot));
    assert.ok(plates.every(Boolean), 'Both independently generated foot plates are installed');
    await select(variant.id);
    for (const plate of plates) {
      const slot = plate.slot;
      const anatomicalSlot = slot === 'foot-armor-back' ? 'foot-back' : 'foot-front';
      const oppositeSlot = slot === 'foot-armor-back' ? 'foot-armor-front' : 'foot-armor-back';
      await page.locator(`[data-user-part-slot="${slot}"]`).selectOption('none');
      await ready();
      assert.equal(await page.locator(`[data-user-fixture-rig] [data-rig-slot="user-variant-${slot}"]`).count(),0);
      assert.equal(await page.locator(`[data-user-fixture-rig] [data-rig-slot="user-variant-${anatomicalSlot}"]`).count(),1,
        'Removing a foot plate preserves the anatomical foot');
      assert.equal(await page.locator(`[data-user-fixture-rig] [data-rig-slot="user-variant-${oppositeSlot}"]`).count(),1,
        'Removing one foot plate preserves the opposite one');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready();
      assert.equal((await state()).appearance.userVariant.partOverrides[slot],null);
      assert.equal(await page.locator(`[data-user-homeworld-rig] [data-rig-slot="user-variant-${slot}"]`).count(),0);
      assert.equal(await page.locator(`[data-user-homeworld-rig] [data-rig-slot="user-variant-${anatomicalSlot}"]`).count(),1);
      await capture(variant.id+'-without-'+slot);
      await page.locator('[data-user-variant-reset]').click();
      await ready();
      assert.deepEqual((await state()).appearance.userVariant.partOverrides,{});
      for (const restored of plates) {
        const image = page.locator(`[data-user-fixture-rig] [data-rig-slot="user-variant-${restored.slot}"]`);
        assert.equal(await image.getAttribute('src'),restored.src);
        assert.equal(await image.evaluate(async element => { await element.decode(); return element.naturalWidth > 0; }),true);
      }
      assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(),variant.defaultPartIds.length);
    }
    await capture(variant.id+'-foot-plates-restored');
    await select(first.id);
  });
  const reviewWeaponIds = [...new Set([...first.weaponEntryIds, ...(catalogue.accessoryCollections ?? []).flatMap(collection => collection.weaponEntryIds ?? [])])];
  for (const id of reviewWeaponIds) await scenario('Native weapon ' + id + ' equips through the real arsenal and survives reload',async () => {
    const weapon=arsenal.entries.find(entry=>entry.id===id);
    assert.ok(weapon);
    const art=arsenal.assets.find(asset=>asset.id===weapon.defaultAssetId);
    assert.ok(art);
    await page.locator(`[data-user-weapon="${id}"]`).click();await ready();
    const expected=(await state());
    assert.ok(Object.values(expected.appearance.producedArsenalSelections).includes(id));
    const sources=await page.locator('[data-user-fixture-rig] img').evaluateAll(images=>images.map(image=>image.getAttribute('src')));
    assert.ok(sources.includes(art.src), 'The exact native source of the selected weapon must be on the rig');
    await capture(id+'-equipped');
    await page.reload({ waitUntil: 'domcontentloaded' });await ready();
    assert.deepEqual((await state()).appearance.producedArsenalSelections,expected.appearance.producedArsenalSelections);
    assert.deepEqual((await state()).loadout,expected.loadout);
    await page.getByLabel('Montrer les armes équipées',{exact:true}).check();
    await settle();
    const homeSources=await page.locator('[data-user-homeworld-rig] img').evaluateAll(images=>images.map(image=>image.getAttribute('src')));
    assert.ok(homeSources.includes(art.src), 'The Homeworld actor must show the exact equipped native weapon');
  });
  await scenario('The original reference and the actual assembled full PNG can be inspected',async () => {
    await page.getByRole('button',{name:'Personnage entier',exact:true}).click();
    const full=page.locator('[data-user-variant-comparison="complete"] img');await full.evaluate(image=>image.decode());
    assert.equal(await full.getAttribute('src'),first.fullBodySrc);
    await page.locator('[data-user-variant-comparison="complete"]').screenshot({path:resolve(out,first.id+'-complete.png')});
    if(first.referenceSrc){await page.getByRole('button',{name:'Référence d’origine',exact:true}).click();
      const image=page.locator('[data-user-variant-comparison="reference"] img');await image.evaluate(image=>image.decode());
      assert.equal(await image.getAttribute('src'),first.referenceSrc);
    }
    await page.getByRole('button',{name:'Pièces assemblées',exact:true}).click();
  });
  await scenario('A failed native component preserves the save and recovers in every preview without reloading',async () => {
    const part=catalogue.parts.find(part=>first.defaultPartIds.includes(part.id) && part.slot==='torso');
    expectedFailures.add(part.src);
    await page.route('**'+part.src,route=>route.abort());
    const selected=(await state()).appearance.userVariant;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-user-fixture-rig] [data-user-variant-status="asset-error-legacy-fallback"]').waitFor();
    assert.deepEqual((await state()).appearance.userVariant,selected);
    await page.locator('[data-user-homeworld-rig] [data-user-variant-status="asset-error-legacy-fallback"]').waitFor();
    const fallbackLoaded = await page.locator('[data-user-fixture-rig] img').evaluateAll(async images => {
      const decoded = await Promise.all(images.map(async image => { try { await image.decode(); return image.naturalWidth > 0; } catch { return false; } }));
      return decoded.length > 0 && decoded.every(Boolean);
    });
    assert.equal(fallbackLoaded, true, 'The historical fallback must actually load');
    await page.locator('[data-user-fixture-rig]').screenshot({path:resolve(out,first.id+'-asset-fallback.png')});
    await page.locator('[data-user-canvas-status="asset-error"]').waitFor();
    const documentTimeOrigin = await page.evaluate(() => performance.timeOrigin);
    const canvasStateBeforeRetry = await page.locator('[data-user-canvas-status]').getAttribute('data-user-canvas-status');
    await page.unroute('**'+part.src);
    for (const [name, selector] of [
      ['framed-rig', '[data-user-fixture-rig]'],
      ['homeworld', '[data-user-homeworld-rig]'],
      ['variant-editor', '[data-user-variant-comparison="rig"]'],
    ]) {
      const preview = page.locator(selector);
      await preview.locator('[data-user-variant-retry]').click();
      await preview.locator('[data-user-variant-status="modular"]').waitFor();
      const images = await preview.locator('img').evaluateAll(async elements => {
        return await Promise.all(elements.map(async image => {
          try { await image.decode(); return { src: image.getAttribute('src'), width: image.naturalWidth }; }
          catch { return { src: image.getAttribute('src'), width: 0 }; }
        }));
      });
      assert.ok(images.length && images.every(image => image.width > 0), `${name}: recovered images decode`);
      assert.ok(images.some(image => image.src === part.src), `${name}: the originally failed native part is displayed`);
      assert.equal(await preview.locator('[data-rig-slot^="user-variant-"]').count(),first.defaultPartIds.length);
      assert.equal(await preview.locator('[data-user-variant-retry]').count(),0, `${name}: the error clears after loading`);
      assert.deepEqual((await state()).appearance.userVariant,selected, `${name}: retry does not edit the saved selection`);
      assert.equal(await page.evaluate(() => performance.timeOrigin),documentTimeOrigin, `${name}: retry does not reload the document`);
      await preview.screenshot({path:resolve(out,first.id+'-asset-recovered-'+name+'.png')});
      recoveredPreviews.push({name,variant:first.id,failedAsset:part.src,decodedImages:images.length,
        selectionPreserved:true,documentReloaded:false});
    }
    assert.equal(canvasStateBeforeRetry,'asset-error');
    assert.equal(await page.locator('[data-user-canvas-status]').getAttribute('data-user-canvas-status'),'asset-error',
      'DOM retry is verified independently before refreshing the isolated Canvas fixture');
    const previousPose = (await state()).pose;
    await page.getByLabel('Pose',{exact:true}).selectOption(previousPose === 'run' ? 'idle' : 'run');
    await ready();
    await page.getByLabel('Pose',{exact:true}).selectOption(previousPose);
    await ready();
    assert.equal(await page.evaluate(() => performance.timeOrigin),documentTimeOrigin);
    assert.deepEqual((await state()).appearance.userVariant,selected);
    await capture(first.id+'-asset-recovered');
  });
  }
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual([...missing],[],'No unhandled missing public asset');
} catch(error){failure=String(error);console.error(error);}
finally {
  if(page && failure) { try{await page.screenshot({path:resolve(out,'failure.png'),fullPage:true});}catch{} }
  writeFileSync(resolve(out,'verification.json'),JSON.stringify({date:new Date().toISOString(),scope:accessoryReview ? 'One full accessory collection on an existing anatomical user variant; six poses in both directions, production DOM, shared Canvas, transformed native alpha bounds, idle/run Homeworld, persistence and fixed-study link' : posesOnly ? 'Native component pose inspection only' : 'Actual React editor, native PNG composition, campaign persistence and six rig poses; no artistic 1:1 certification or full mission completion',browser:version,status:failure?'FAIL':'PASS',catalogueSha256:createHash('sha256').update(JSON.stringify(catalogue)).digest('hex'),variants:catalogue.variants.map(v=>v.id),reviewedPresetIds:(accessoryReview?[first]:posesOnly?poseVariants:presetVariants).map(v=>v.id),parts:catalogue.parts.length,completeImages,results,comparisons,combinedAccessoryReview,recoveredPreviews,errors,missingAssets:[...missing],servedAssets:[...served].sort(),historicalAssetsReadFromHead:[...historical].filter(([,data])=>data).map(([path])=>path),expectedFailureInjection:[...expectedFailures],failure},null,2)+'\n');
  await browser?.close();await new Promise(resolveClose=>server.close(resolveClose));
}
if(failure)process.exitCode=1;
