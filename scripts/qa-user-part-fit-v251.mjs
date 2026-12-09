/** Inspect actual PNGs and production DOM/Canvas when grafting limbs between measured bodies. */
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'production/freeroam-modular-presence-20261208/continuation-v251/part-fit');
await mkdir(out, { recursive: true });
const bundle = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
import React from 'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';
import{HunterRigPreview}from'./app/game/HunterRigPreview';
import{defaultSave,normalizeSave}from'./app/game/save';
import{selectUserHunterVariant,selectUserHunterPart,userHunterVariantParts,userHunterVariantLayers,retargetUserHunterRigFrame,USER_HUNTER_EQUIPMENT_SLOTS,drawUserHunterVariantLayer}from'./app/game/userHunterVariants';
import{solveHunterRig,relativeBoneMatrix,transformPoint}from'./app/game/hunterRig';
import{USER_HUNTER_DISTAL_JOINTS_V251}from'./app/game/userHunterPartFitV251';
import{traversalAvatarLayersV246}from'./app/game/homeworldTraversalAvatarV246';
const base=defaultSave('2026-12-08T00:00:00.000Z');
const limbSlots=['upper-arm-back','forearm-back','upper-arm-front','forearm-front','thigh-back','shin-back','thigh-front','shin-front'];
const pairs=[['observations-spiked-tail','observations-bone-crown'],['observations-hornhead','observations-spiked-tail'],['observations-bone-crown','observations-hornhead']];
const dom=createRoot(document.getElementById('dom')), images=new Map();
const select=id=>selectUserHunterVariant(base.appearance,id);
const bind=solveHunterRig({pose:'idle',facing:1,phase:0});
const cases=pairs.flatMap(([target,donor],row)=>[1,-1].map(facing=>{
let appearance=select(target);
for(const slot of USER_HUNTER_EQUIPMENT_SLOTS)appearance=selectUserHunterPart(appearance,slot,null);
for(const part of userHunterVariantParts(select(donor)).filter(p=>limbSlots.includes(p.slot)))appearance=selectUserHunterPart(appearance,part.slot,part.id);
return{row,target,donor,facing,appearance:normalizeSave({...base,appearance}).appearance};}));
async function load(){await Promise.all([...new Set(cases.flatMap(item=>userHunterVariantParts(item.appearance).map(p=>p.src)))].map(async src=>{const im=new Image();im.src=src;await im.decode();images.set(src,im);}));}
function legacyLayers(item,frame){const target=retargetUserHunterRigFrame(item.appearance,frame);return userHunterVariantParts(item.appearance).map(part=>({part,matrix:relativeBoneMatrix(target,retargetUserHunterRigFrame(select(part.variantId),bind),part.bone)}));}
function frame(item){return solveHunterRig({pose:'run',facing:item.facing,phase:.34,speed:240});}
function renderDom(index){const item=cases[index];flushSync(()=>dom.render(<HunterRigPreview appearance={item.appearance} armorId="scout" weaponIds={[]} gearIds={[]} pose="run" facing={item.facing} phase={.34} speed={240} size={256} maskWorn={false}/>));}
function paint(){const c=document.getElementById('sheet'),g=c.getContext('2d');g.fillStyle='#13231e';g.fillRect(0,0,c.width,c.height);
g.fillStyle='#eef1db';g.font='600 23px sans-serif';g.fillText('Échange de membres — articulations et rendu réel',24,34);
g.fillStyle='#b8c5b1';g.font='14px sans-serif';g.fillText('Même sélection de PNG avant/après • silhouettes originales conservées • raccords de peau à revoir artistiquement',24,61);
const results=[];
for(const [index,item]of cases.entries()){
const row=item.row,side=item.facing===1?0:1,pose=frame(item),before=legacyLayers(item,pose),after=userHunterVariantLayers(item.appearance,pose);
let beforeError=0,afterError=0;
const target=retargetUserHunterRigFrame(item.appearance,pose);
for(const[version,layers]of [[0,before],[1,after]]){
const x=18+side*600+version*286,y=100+row*450;
g.fillStyle='#203b30';g.fillRect(x,y,272,415);g.save();g.translate(x+8,y+12);
for(const layer of layers)drawUserHunterVariantLayer(g,images.get(layer.part.src),layer);
g.restore();g.fillStyle=version?'#b8e4ae':'#e5bf99';g.font='600 14px sans-serif';g.fillText(version?'Deux articulations raccordées':'Ancien placement : un seul pivot',x+8,y+402);
for(const layer of layers.filter(l=>limbSlots.includes(l.part.slot))){const distal=USER_HUNTER_DISTAL_JOINTS_V251[layer.part.bone],source=retargetUserHunterRigFrame(select(layer.part.variantId),bind),p=transformPoint(layer.matrix,transformPoint(source.bones[distal],{x:0,y:0})),expected=transformPoint(target.bones[distal],{x:0,y:0}),gap=Math.hypot(p.x-expected.x,p.y-expected.y);if(version)afterError=Math.max(afterError,gap);else beforeError=Math.max(beforeError,gap);}}
const canvas=traversalAvatarLayersV246({appearance:item.appearance,armorId:'scout',weaponIds:[]},pose);
results.push({target:item.target,donor:item.donor,facing:item.facing,layers:after.length,oldDistalGap:beforeError,newDistalGap:afterError,canvasMatricesAgree:after.every(layer=>JSON.stringify(canvas.find(p=>p.id===layer.part.id).matrix)===JSON.stringify(layer.matrix))});
g.fillStyle='#d3dbc5';g.font='13px sans-serif';g.fillText(item.target.replace('observations-','')+' ← '+item.donor.replace('observations-','')+' · '+(item.facing===1?'droite':'gauche'),18+side*600,91+row*450);}
return results;}
window.qa={cases,load,paint,renderDom,checkDom(index){const item=cases[index];return userHunterVariantLayers(item.appearance,frame(item)).every(layer=>{const node=document.querySelector('[data-rig-placement="user-variant-'+layer.part.slot+'"]');if(!node)return false;const raw=new DOMMatrix(getComputedStyle(node).transform),m=layer.matrix;return ['a','b','c','d'].every(k=>Math.abs(raw[k]-m[k])<.00001)&&Math.abs(raw.e-m.e)<.001&&Math.abs(raw.f-m.f)<.001;});}};
` }, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false, logLevel: 'silent' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
const errors = [], missing = [];
try {
  const page = await browser.newPage({ viewport: { width: 1220, height: 1460 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error)));
  await page.route('http://part-fit.local/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#13231e}#dom{position:absolute;left:1250px;top:0;width:256px;height:384px}</style><canvas id="sheet" width="1220" height="1460"></canvas><div id="dom"></div><script src="/qa.js"></script>' });
    if (path === '/qa.js') return route.fulfill({ contentType: 'text/javascript', body: bundle.outputFiles[0].text });
    const file = resolve(root, 'public', '.' + decodeURIComponent(path));
    if (!file.startsWith(resolve(root, 'public') + sep)) return route.fulfill({ status: 400 });
    try { return route.fulfill({ body: await readFile(file), contentType: ({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(file)] ?? 'application/octet-stream' }); }
    catch { missing.push(path); return route.fulfill({ status: 404 }); }
  });
  await page.goto('http://part-fit.local/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => window.qa.load());
  const cases = await page.evaluate(() => window.qa.paint());
  assert.equal(cases.length, 6);
  for (let index = 0; index < cases.length; index++) {
    await page.evaluate(index => window.qa.renderDom(index), index);
    await page.locator('#dom img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    cases[index].domMatricesAgree = await page.evaluate(index => window.qa.checkDom(index), index);
    assert.ok(cases[index].domMatricesAgree, 'Actual DOM transform must match fitted production layer ' + index);
    assert.ok(cases[index].canvasMatricesAgree);
    assert.equal(cases[index].layers, 15);
    assert.ok(cases[index].newDistalGap < 1e-8);
  }
  const pixels = await page.locator('#sheet').evaluate(canvas => {
    const g = canvas.getContext('2d'); let different = 0;
    for (let row = 0; row < 3; row++) for (const side of [0, 1]) {
      const before = g.getImageData(26 + side * 600, 112 + row * 450, 256, 384).data;
      const after = g.getImageData(312 + side * 600, 112 + row * 450, 256, 384).data;
      for (let i = 0; i < before.length; i++) different += Number(before[i] !== after[i]);
    } return different;
  });
  assert.ok(pixels > 1000, 'The geometry changes rendered pixels, not only metadata');
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  await page.locator('#sheet').screenshot({ path: resolve(out, 'comparison.png') });
  const report = { cases, changedPixelComponents: pixels, missing, pageErrors: errors,
    limitation: 'Limb endpoints and source proportions are verified. Different skin contours, heads and trunk shapes still require artistic review; this is not directional art.' };
  await writeFile(resolve(out, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally { await browser.close(); }
