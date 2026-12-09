import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { build } from 'esbuild';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = new URL('../', import.meta.url).pathname;
const nodeBundle = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
export {HunterRigPreview} from './app/game/HunterRigPreview';
export * from './app/game/userHunterVariants';
export * from './app/game/userHunterPartCanvasV251';
export {defaultSave,normalizeSave} from './app/game/save';
export {allowedSkinPatternV146} from './app/game/systems/hunterCustomizationV146';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', nodeBundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-08T00:00:00.000Z');
const selection = id => ({ ...m.selectUserHunterVariant(base.appearance, id), piecesV146: {}, chromaticsV113: undefined, skinPatternIdV146: null });

test('a modular body applies each chosen skin motif to exactly its fifteen anatomical cutouts', () => {
  const plain = selection('observations-hornhead');
  const render = appearance => renderToStaticMarkup(createElement(m.HunterRigPreview,
    { appearance, armorId: 'hunter', weaponIds: [], gearIds: [], maskWorn: true, pose: 'idle', phase: 0 }));
  assert.doesNotMatch(render(plain), /data-skin-pattern-v146=/);
  for (const id of ['spots', 'stripes', 'marbled', 'scales', 'bands']) {
    const appearance = { ...plain, skinPatternIdV146: id };
    const html = render(appearance);
    assert.equal([...html.matchAll(/data-skin-pattern-v146=/g)].length, 15);
    assert.equal([...html.matchAll(new RegExp(`data-skin-pattern-v146="${id}"`, 'g'))].length, 15);
    const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance })));
    assert.equal(restored.appearance.skinPatternIdV146, id);
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
  }
});

test('an uncustomized kit needs no painted surface and pattern unlock rules remain enforced', () => {
  const appearance = selection('observations-spiked-tail');
  for (const part of m.userHunterVariantParts(appearance)) assert.equal(m.paintedUserHunterPartV251({}, part, appearance), null);
  assert.equal(m.allowedSkinPatternV146('marbled', [], null), null);
  assert.equal(m.allowedSkinPatternV146('marbled', ['pattern:marbled'], null), 'marbled');
});

test('browser: the actual hunting draw path and traversal preserve the same colours, motifs and source alpha',
  { skip: !process.env.CHROMIUM_PATH }, async () => {
    const { chromium } = await import('playwright-core');
    const source = await readFile(resolve(root, 'app/game/HuntCanvas.tsx'), 'utf8');
    const ast = ts.createSourceFile('HuntCanvas.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    // Execute these actual production functions. Empty weapon/gear slots keep
    // combat art outside this test without replacing the avatar painter.
    const names = ['drawUserHunterInHunt', 'huntEquipmentUseV254', 'currentHuntFieldWorkV112', 'drawHunterHandWeapon',
      'drawHunterBeltLoadout', 'drawHunterWristCannon', 'selectedHandWeapon'];
    const functions = names.map(name => {
      const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
      assert.ok(node, name); return node.getText(ast);
    }).join('\n');
    const bundle = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
import React from 'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';
import{HunterRigPreview}from'./app/game/HunterRigPreview';
import{defaultSave}from'./app/game/save';
import{selectUserHunterVariant,userHunterVariantParts,userHunterVariantLayers,retargetUserHunterRigFrame}from'./app/game/userHunterVariants';
import{drawPaintedUserHunterLayerV251,paintedUserHunterPartV251}from'./app/game/userHunterPartCanvasV251';
import{goldenAngelScabbardV252,drawGoldenAngelScabbardLayerV252}from'./app/game/hunterGoldenAngelScabbardV252';
import{feralBackpackV253,feralBackpackSelectedV253,drawFeralBackpackLayerV253}from'./app/game/hunterFeralBackpackV253';
import{hunterEquipmentLayersV254,hunterEquipmentReplacesSlotV254,hunterEquipmentShieldStateV254,drawHunterEquipmentV254}from'./app/game/hunterEquipmentV254';
import{drawTraversalAvatarV246}from'./app/game/homeworldTraversalAvatarV246';
import{solveHunterRig}from'./app/game/hunterRig';
import{hunterWeaponIsCarried,hunterWeaponUsesHandAim}from'./app/game/systems/huntSystems';
${functions}
const base=defaultSave('2026-12-08T00:00:00.000Z'),ids=['observations-spiked-tail','observations-hornhead','observations-bone-crown'];
const root=createRoot(document.getElementById('dom')),bank={hunterUserVariants:{}},empty={weaponIds:[],gearIds:[],armorId:'hunter'};
let appearance,frame,plain;const make=id=>({...selectUserHunterVariant(base.appearance,id),piecesV146:{},chromaticsV113:undefined,skinPatternIdV146:null});
const pixels=c=>c.getContext('2d').getImageData(0,0,256,384).data;
const render=(phase=.34,facing=1)=>{frame=solveHunterRig({pose:'run',facing,phase,speed:240});flushSync(()=>root.render(<HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={[]} gearIds={[]} pose="run" facing={facing} phase={phase} speed={240} size={256} maskWorn={true}/>));};
window.qa={async load(){for(const id of ids)await Promise.all(userHunterVariantParts(make(id)).map(async p=>{const im=new Image();im.src=p.src;await im.decode();bank.hunterUserVariants[p.id]=im;}));},
set(id,pattern=null,tint=false,facing=1,material=false){appearance=make(id);if(tint)appearance={...appearance,piecesV146:{skin:{primary:'#3f759e',secondary:null,accent:null,light:null},chest:{primary:'#bf632e',secondary:null,accent:null,light:null},'skin-pattern':{primary:'#162d53',secondary:'#dfb17a',accent:null,light:null}}};appearance.skinPatternIdV146=pattern;if(material)appearance.chromaticsV113={skinMaterialId:'phg-shatter-demon-study'};
render(.34,facing);},
async animateSamePaint(){const surfaces=[...document.querySelectorAll('canvas[data-user-painted-surface-v251="ready"]')],before=surfaces.map(pixels),transforms=surfaces.map(c=>c.style.transform),NativeImage=window.Image;let imageAllocations=0;
window.Image=class extends NativeImage{constructor(...args){super(...args);imageAllocations++;}};
try{for(let step=1;step<=24;step++){appearance={...appearance,piecesV146:JSON.parse(JSON.stringify(appearance.piecesV146))};render(.34+step*.02);await new Promise(requestAnimationFrame);}
return{frames:24,imageAllocations,articulationsMoved:surfaces.some((c,i)=>c.style.transform!==transforms[i]),canvasSourcesUnchanged:surfaces.every((c,i)=>c.isConnected&&pixels(c).every((v,j)=>v===before[i][j]))};}
finally{window.Image=NativeImage;render();}},
paint(){const hunt=document.getElementById('hunt'),travel=document.getElementById('travel');hunt.getContext('2d').clearRect(0,0,256,384);travel.getContext('2d').clearRect(0,0,256,384);
const drawn=drawUserHunterInHunt(hunt.getContext('2d'),{player:{maskOn:true,activeWeaponSlot:0}},empty,appearance,bank,frame,1,false);
const result=drawTraversalAvatarV246(travel.getContext('2d'),{appearance,armorId:'hunter',weaponIds:[],gearIds:[]},frame);return{...result,huntDrawn:drawn};},
compare(){const a=pixels(document.getElementById('hunt')),b=pixels(document.getElementById('travel'));return{identical:a.every((n,i)=>n===b[i]),visible:a.filter((v,i)=>i%4===3&&v>0).length};},
rememberPlain(){plain=pixels(document.getElementById('hunt'));},
changedFromPlain(){return pixels(document.getElementById('hunt')).some((v,i)=>v!==plain[i]);},
pattern(){return appearance.skinPatternIdV146;},
domParity(){return userHunterVariantParts(appearance).filter(p=>!p.removable).every(part=>{const actual=document.querySelector('canvas[data-user-painted-surface-v251="ready"][data-rig-slot="user-variant-'+part.slot+'"]'),expected=paintedUserHunterPartV251(bank.hunterUserVariants[part.id],part,appearance);if(!actual||!expected)return false;const a=pixels(actual),b=pixels(expected);return a.every((v,i)=>v===b[i]);});},
alpha(){return userHunterVariantParts(appearance).filter(p=>!p.removable).every(part=>{const image=bank.hunterUserVariants[part.id],painted=paintedUserHunterPartV251(image,part,appearance);if(!painted)return false;const c=document.createElement('canvas');c.width=256;c.height=384;const p=part.placement;c.getContext('2d').drawImage(image,p.x,p.y,p.width,p.height);const a=pixels(c),b=pixels(painted);return a.every((v,i)=>i%4!==3||v===b[i]);});}};
` }, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false, logLevel: 'silent' });
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
    const errors = [], missing = [], cases = [];
    let releaseMaterial;
    const materialGate = new Promise(resolve => { releaseMaterial = resolve; });
    try {
      const page = await browser.newPage({ viewport: { width: 900, height: 510 }, deviceScaleFactor: 1 });
      page.on('pageerror', error => errors.push(String(error)));
      await page.route('http://part-paint.local/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#1a2c25;color:#efe9ce;font:16px sans-serif}main{display:flex;gap:20px}figure{margin:0}figcaption{text-align:center;padding:10px}#dom{position:relative;width:256px;height:384px}canvas{width:256px;height:384px}</style><h2>Couleurs et motifs du même corps modulaire</h2><main><figure><div id="dom"></div><figcaption>Atelier DOM</figcaption></figure><figure><canvas id="hunt" width="256" height="384"></canvas><figcaption>Chasse Canvas</figcaption></figure><figure><canvas id="travel" width="256" height="384"></canvas><figcaption>Free roam Canvas</figcaption></figure></main><script src="/qa.js"></script>' });
        if (path === '/qa.js') return route.fulfill({ contentType: 'text/javascript', body: bundle.outputFiles[0].text });
        if (path === '/game/assets/v113/phg/skin_shatter_demon_provisoire.png') await materialGate;
        const file = resolve(root, 'public', '.' + decodeURIComponent(path));
        if (!file.startsWith(resolve(root, 'public') + sep)) return route.fulfill({ status: 400 });
        try { return route.fulfill({ body: await readFile(file), contentType: ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(file)] ?? 'application/octet-stream' }); }
        catch { missing.push(path); return route.fulfill({ status: 404 }); }
      });
      await page.goto('http://part-paint.local/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => window.qa.load());
      const settle = async () => {
        await page.locator('#dom img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
        await page.waitForFunction(() => !window.qa.pattern() || document.querySelectorAll('canvas[data-user-painted-surface-v251="ready"]').length === 15);
        for (let attempt = 0; attempt < 12; attempt++) {
          const result = await page.evaluate(() => window.qa.paint());
          if (result.huntDrawn && result.selected === result.ready) return result;
          await page.waitForTimeout(100);
        }
        assert.fail('Selected traversal sprites did not load');
      };
      for (const id of ['observations-spiked-tail', 'observations-hornhead', 'observations-bone-crown']) {
        await page.evaluate(id => window.qa.set(id), id); await settle();
        await page.evaluate(() => window.qa.rememberPlain());
        assert.ok((await page.evaluate(() => window.qa.compare())).identical);
        await page.evaluate(id => window.qa.set(id, null, true), id); await settle();
        assert.ok(await page.evaluate(() => window.qa.changedFromPlain()), 'Colours must change the actual hunting draw path');
        for (const [index, pattern] of ['spots', 'stripes', 'marbled', 'scales', 'bands'].entries()) {
          const facing = index % 2 ? -1 : 1;
          await page.evaluate(({ id, pattern, facing }) => window.qa.set(id, pattern, true, facing), { id, pattern, facing });
          await settle();
          const actual = await page.evaluate(() => window.qa.compare());
          const alpha = await page.evaluate(() => window.qa.alpha());
          assert.ok(actual.identical, id + ' ' + pattern + ': hunt/traversal pixel parity');
          assert.ok(actual.visible > 1000); assert.ok(alpha, 'Pattern cannot thicken alpha or paint outside skin');
          assert.equal(await page.locator('#dom [data-skin-pattern-v146]').count(), 15);
          const domParity = await page.evaluate(() => window.qa.domParity());
          assert.ok(domParity, 'The DOM uses the identical composed surface, including semi-transparent edges');
          cases.push({ id, pattern, facing, identicalHuntTraversalPixels: true, sourceAlphaPreserved: alpha, domComposedPixelsIdentical: domParity });
        }
        await page.evaluate(id => window.qa.set(id), id); await settle();
        assert.equal(await page.evaluate(() => window.qa.changedFromPlain()), false, 'Clearing custom paint restores exact original pixels');
      }
      await page.evaluate(() => window.qa.set('observations-hornhead', 'stripes', true)); await settle();
      await page.evaluate(() => window.qa.rememberPlain());
      await page.evaluate(() => window.qa.set('observations-hornhead', 'stripes', true, 1, true));
      await page.waitForFunction(() => document.querySelectorAll('canvas[data-user-painted-surface-v251="loading"]').length === 15);
      releaseMaterial(); await settle();
      assert.ok(await page.evaluate(() => window.qa.changedFromPlain()), 'Loading the material must affect the composed source');
      assert.ok((await page.evaluate(() => window.qa.compare())).identical);
      assert.ok(await page.evaluate(() => window.qa.domParity()), 'The DOM must await a delayed skin material, not retain its first untextured canvas');
      const animation = await page.evaluate(() => window.qa.animateSamePaint());
      assert.equal(animation.imageAllocations, 0, 'Recreated appearance objects during motion must reuse their painted surfaces');
      assert.ok(animation.articulationsMoved, 'The same painted surfaces must still follow the animated rig');
      assert.ok(animation.canvasSourcesUnchanged, 'Pose-only changes preserve already composed pixels');
      await settle();
      const out = resolve(root, 'production/freeroam-modular-presence-20261208/continuation-v251/part-paint');
      await mkdir(out, { recursive: true });
      await page.screenshot({ path: resolve(out, 'three-renderers.png') });
      assert.deepEqual(errors, []); assert.deepEqual(missing, []);
      await writeFile(resolve(out, 'browser-report.json'), JSON.stringify({ cases, pageErrors: errors, missing,
        actualHuntFunctionExecuted: true, coloursChangeHuntPixels: true, clearingRestoresOriginalPixels: true,
        delayedMaterialLoadedInDomAndBothCanvases: true,
        animation,
        domPatternSurfaces: 15, limitation: 'The isolated actual avatar draw path is tested, not a full hunt or frame-rate qualification.' }, null, 2) + '\n');
    } finally { releaseMaterial(); await browser.close(); }
  });
