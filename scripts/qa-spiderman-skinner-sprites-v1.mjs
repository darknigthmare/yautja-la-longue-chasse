/** Inspect the actual modular renderer; never rewrites generated source pixels. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url).pathname;
const output = process.env.SPRITES_QA_OUTPUT_DIR ?? '/tmp/yautja-spiderman-sprites-qa';
await mkdir(output, { recursive: true });
const result = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
import React from 'react';import{createRoot}from'react-dom/client';
import{HunterRigPreview}from'./app/game/HunterRigPreview';
import{selectUserHunterVariant,selectUserHunterPart}from'./app/game/userHunterVariants';
import{defaultSave}from'./app/game/save';
const base=defaultSave('2026-12-11T00:00:00.000Z');
const specs=[
 ['spiderman-hunter-01','Chasseur 01',['wristblades'],{wristblades:'spiderman-hunter-01-wristblades'}],
 ['spiderman-hunter-02','Chasseur 02',['heavy-melee'],{'heavy-melee':'spiderman-hunter-02-multiblade'}],
 ['spiderman-hunter-03','Chasseur 03',['polearm'],{polearm:'spiderman-hunter-03-polearm'}],
 ['spiderman-skinner','Skinner',['sword','wristblades'],{sword:'spiderman-skinner-sword',wristblades:'spiderman-skinner-wristblade'}],
 ['spiderman-skinner-rat-outfit','Skinner — rats',['sword','wristblades'],{sword:'spiderman-skinner-sword',wristblades:'spiderman-skinner-wristblade'}],
];
const selected=id=>({...selectUserHunterVariant(base.appearance,id),piecesV146:{},chromaticsV113:undefined,skinPatternIdV146:null});
const cards=(armed)=>specs.map(([id,label,weapons,models])=><article key={id}><h3>{label}</h3><div className="rig"><HunterRigPreview appearance={{...selected(id),producedArsenalSelections:models}} armorId="hunter" weaponIds={armed?weapons:[]} gearIds={[]} size={256} bladesExtended={armed} pose="idle" phase={0} /></div></article>);
let face=selectUserHunterPart(selected('spiderman-skinner'),'face-cover','spiderman-skinner-human-face-cover');
face=selectUserHunterPart(face,'mask','spiderman-skinner-human-face-biomask');
face=selectUserHunterPart(face,'chest-accent','spiderman-skinner-chest-accent');
createRoot(document.getElementById('root')).render(<main><h1>Predator vs Spider-Man — contrôle du rig réel</h1><p>Montages de travail · PNG originaux inchangés · comparaison visuelle, sans certification artistique 1:1</p><h2>Pièces et tenue sélectionnées</h2><section>{cards(false)}</section><h2>Cinq armes réellement équipées</h2><section>{cards(true)}</section><h2>Revêtements optionnels et gore réduit</h2><section className="gore">{[false,true].map(reduced=><article key={String(reduced)}><h3>{reduced?'Gore réduit':'Revêtements activés'}</h3><div className="rig"><HunterRigPreview appearance={face} armorId="hunter" weaponIds={[]} gearIds={[]} size={256} reducedGore={reduced}/></div></article>)}</section></main>);
` }, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false, logLevel: 'silent' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [], missing = [];
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1100 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('http://sprites.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#111719;color:#e3ddca;font-family:Arial,sans-serif}main{padding:24px}h1{font-size:24px;margin:0 0 8px}p{color:#a7b2b1;margin:0 0 24px}h2{font-size:17px;margin:25px 0 12px;color:#b9c9b9}section{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}article{background:linear-gradient(145deg,#233031,#182224);border:1px solid #435153;border-radius:8px;min-width:0}h3{font-size:14px;text-align:center;margin:14px 0 0;height:20px}.rig{height:410px;display:flex;justify-content:center;align-items:flex-end;padding-bottom:15px}.gore{grid-template-columns:repeat(2,280px)}
</style><div id="root"></div><script src="/bundle.js"></script>` });
    if (path === '/bundle.js') return route.fulfill({ contentType: 'application/javascript', body: result.outputFiles[0].text });
    try { return await route.fulfill({ contentType: path.endsWith('.webp') ? 'image/webp' : 'image/png',
      body: await readFile(resolve(root, 'public', '.' + path)) }); }
    catch { missing.push(path); return route.fulfill({ status: 404, body: '' }); }
  });
  await page.goto('http://sprites.test/');
  await page.waitForFunction(() => document.querySelectorAll('[data-user-variant-status="modular"]').length === 12);
  await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));
  const report = await page.evaluate(() => ({
    rigs: document.querySelectorAll('[data-user-variant-status="modular"]').length,
    failedRigs: document.querySelectorAll('[data-user-variant-error]').length,
    atlasWindows: document.querySelectorAll('[data-user-source-rect-v1]').length,
    brokenImages: Array.from(document.images).filter(image => !image.naturalWidth).map(image => image.src),
    sources: [...new Set(Array.from(document.images).map(image => new URL(image.src).pathname))],
  }));
  assert.equal(report.rigs, 12); assert.equal(report.failedRigs, 0);
  assert.deepEqual(errors, []); assert.deepEqual(missing, []); assert.deepEqual(report.brokenImages, []);
  await page.screenshot({ path: resolve(output, 'rigs-and-weapons.png'), fullPage: true });
  await writeFile(resolve(output, 'report.json'), JSON.stringify({ ...report, errors, missing,
    artStatus: 'generated-unvalidated', registrationStatus: 'working-placement' }, null, 2) + '\n');
  console.log(JSON.stringify({ output, rigs: report.rigs, atlasWindows: report.atlasWindows,
    missing: missing.length, errors: errors.length }));
} finally { await browser.close(); }
