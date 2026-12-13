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
import{selectUserHunterVariant,selectUserHunterPart,userHunterVariantById,userHunterVariantParts,USER_HUNTER_EQUIPMENT_SLOTS}from'./app/game/userHunterVariants';
import{defaultSave}from'./app/game/save';
import{solveHunterRig}from'./app/game/hunterRig';
const base=defaultSave('2026-12-11T00:00:00.000Z');
const specs=[
 ['spiderman-hunter-01','Chasseur 01',['wristblades'],{wristblades:'spiderman-hunter-01-wristblades'}],
 ['spiderman-hunter-02','Chasseur 02',['heavy-melee'],{'heavy-melee':'spiderman-hunter-02-multiblade'}],
 ['spiderman-hunter-03','Chasseur 03',['polearm'],{polearm:'spiderman-hunter-03-polearm'}],
 ['spiderman-skinner','Skinner',['sword','wristblades'],{sword:'spiderman-skinner-sword',wristblades:'spiderman-skinner-wristblade'}],
 ['spiderman-skinner-rat-outfit','Skinner — rats',['sword','wristblades'],{sword:'spiderman-skinner-sword',wristblades:'spiderman-skinner-wristblade'}],
];
const weaponSpecs=[...specs,
 ['spiderman-skinner','Skinner — lame courbe de main',['sword'],{sword:'spiderman-skinner-curved-hand-blade'}],
];
const selected=id=>({...selectUserHunterVariant(base.appearance,id),piecesV146:{},chromaticsV113:undefined,skinPatternIdV146:null});
const cards=(armed)=>(armed?weaponSpecs:specs).map(([id,label,weapons,models])=><article key={label}><h3>{label}</h3><div className="rig"><HunterRigPreview appearance={{...selected(id),producedArsenalSelections:models}} armorId="hunter" weaponIds={armed?weapons:[]} gearIds={[]} size={256} bladesExtended={armed} pose="idle" phase={0} /></div></article>);
const bare=()=>USER_HUNTER_EQUIPMENT_SLOTS.reduce((appearance,slot)=>selectUserHunterPart(appearance,slot,null),selected('spiderman-skinner'));
const isolatedCovers=[
 ['Masque souple seul','face-cover','spiderman-skinner-human-face-cover'],
 ['Biomask revêtu seul','mask','spiderman-skinner-human-face-biomask'],
 ['Couvre-bouche en peaux de rats','neck-wrap','spiderman-skinner-neck-wrap'],
].map(([label,slot,partId])=>({label,partId,appearance:selectUserHunterPart(bare(),slot,partId)}));
window.qaSkinnerIsolatedCovers=isolatedCovers.map(({label,partId,appearance})=>({label,partId,
 selectedParts:userHunterVariantParts(appearance).map(part=>({id:part.id,slot:part.slot,removable:part.removable,src:part.src}))}));
const mouthPoses=[1,-1].flatMap(facing=>[-.3,.3].map(headAngle=>({
 label:'Tête '+(headAngle<0?'inclinée −':'inclinée +')+' · orientation '+facing,
 facing,headAngle,appearance:selected('spiderman-skinner-rat-outfit'),
 frame:solveHunterRig({pose:'idle',facing,phase:0,jointRotations:{head:headAngle}}),
})));
window.qaSkinnerMouthPoses=mouthPoses.map(({label,facing,headAngle,appearance})=>({label,facing,headAngle,
 selectedParts:userHunterVariantParts(appearance).map(part=>({id:part.id,slot:part.slot,bone:part.bone,src:part.src}))}));
const goreStates=[false,true];
const expectedRigs=specs.length+weaponSpecs.length+isolatedCovers.length+mouthPoses.length+goreStates.length;
const fullBodySource=userHunterVariantById('spiderman-skinner-rat-outfit').fullBodySrc;
let face=selectUserHunterPart(selected('spiderman-skinner'),'face-cover','spiderman-skinner-human-face-cover');
face=selectUserHunterPart(face,'mask','spiderman-skinner-human-face-biomask');
face=selectUserHunterPart(face,'chest-accent','spiderman-skinner-chest-accent');
createRoot(document.getElementById('root')).render(<main data-expected-rigs={expectedRigs}><h1>Predator vs Spider-Man — contrôle du rig réel</h1><p>Montages de travail · PNG originaux inchangés · comparaison visuelle, sans certification artistique 1:1</p><h2>Pièces et tenue sélectionnées</h2><section className="variants">{cards(false)}<article data-full-body-preview><h3>Skinner — tenue complète source</h3><div className="rig"><img data-full-body-source src={fullBodySource} alt="Skinner : illustration complète de la tenue en plusieurs peaux de rats" style={{width:256,height:384,objectFit:'contain'}} /></div></article></section><h2>Six armes réellement équipées</h2><section className="weapons">{cards(true)}</section><h2>Revêtements séparés sur l’anatomie</h2><p>Un seul revêtement par aperçu ; armure, coiffure, accessoires et armes retirés.</p><section className="isolated" data-isolated-coverings>{isolatedCovers.map(({label,partId,appearance})=><article key={partId} data-isolated-cover={partId}><h3>{label}</h3><div className="rig"><HunterRigPreview appearance={appearance} armorId="hunter" showArmor={false} showNativeArmor={false} showGauntlet={false} weaponIds={[]} gearIds={[]} size={384} pose="idle" phase={0} /></div></article>)}</section><h2>Couvre-bouche, coiffe et inclinaison de la tête</h2><p>Deux orientations et deux inclinaisons locales du crâne ; le couvre-bouche reste attaché à la tête.</p><section className="mouth-poses" data-mouth-poses>{mouthPoses.map(({label,facing,headAngle,appearance,frame})=><article key={label} data-mouth-pose={label}><h3>{label}</h3><div className="rig"><HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={[]} gearIds={[]} size={320} facing={facing} rigFrame={frame} pose="idle" phase={0} /></div></article>)}</section><h2>Revêtements combinés et gore réduit</h2><section className="gore">{goreStates.map(reduced=><article key={String(reduced)}><h3>{reduced?'Gore réduit':'Revêtements activés'}</h3><div className="rig"><HunterRigPreview appearance={face} armorId="hunter" weaponIds={[]} gearIds={[]} size={256} reducedGore={reduced}/></div></article>)}</section></main>);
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
*{box-sizing:border-box}body{margin:0;background:#111719;color:#e3ddca;font-family:Arial,sans-serif}main{padding:24px}h1{font-size:24px;margin:0 0 8px}p{color:#a7b2b1;margin:0 0 24px}h2{font-size:17px;margin:25px 0 12px;color:#b9c9b9}section{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}article{background:linear-gradient(145deg,#233031,#182224);border:1px solid #435153;border-radius:8px;min-width:0}h3{font-size:14px;text-align:center;margin:14px 0 0;height:20px}.rig{height:410px;display:flex;justify-content:center;align-items:flex-end;padding-bottom:15px}.variants,.weapons{grid-template-columns:repeat(3,1fr)}.isolated{grid-template-columns:repeat(3,1fr)}.isolated .rig{height:610px}.mouth-poses{grid-template-columns:repeat(4,1fr)}.mouth-poses .rig{height:510px}.gore{grid-template-columns:repeat(2,280px)}
</style><div id="root"></div><script src="/bundle.js"></script>` });
    if (path === '/bundle.js') return route.fulfill({ contentType: 'application/javascript', body: result.outputFiles[0].text });
    try { return await route.fulfill({ contentType: path.endsWith('.webp') ? 'image/webp' : 'image/png',
      body: await readFile(resolve(root, 'public', '.' + path)) }); }
    catch { missing.push(path); return route.fulfill({ status: 404, body: '' }); }
  });
  await page.goto('http://sprites.test/');
  await page.waitForFunction(() => {
    const expected=Number(document.querySelector('main')?.dataset.expectedRigs);
    return expected>0&&document.querySelectorAll('[data-user-variant-status="modular"]').length===expected;
  });
  await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));
  const report = await page.evaluate(() => ({
    rigs: document.querySelectorAll('[data-user-variant-status="modular"]').length,
    expectedRigs: Number(document.querySelector('main').dataset.expectedRigs),
    failedRigs: document.querySelectorAll('[data-user-variant-error]').length,
    atlasWindows: document.querySelectorAll('[data-user-source-rect-v1]').length,
    brokenImages: Array.from(document.images).filter(image => !image.naturalWidth).map(image => image.src),
    sources: [...new Set(Array.from(document.images).map(image => new URL(image.src).pathname))],
    isolatedCovers: window.qaSkinnerIsolatedCovers.map(spec=>{
      const card=Array.from(document.querySelectorAll('[data-isolated-cover]')).find(card=>card.dataset.isolatedCover===spec.partId);
      return {...spec,renderedSlots:[...new Set(Array.from(card.querySelectorAll('[data-rig-slot]')).map(node=>node.dataset.rigSlot))],
        renderedSources:[...new Set(Array.from(card.querySelectorAll('img')).map(image=>new URL(image.src).pathname))]};
    }),
    mouthPoses: window.qaSkinnerMouthPoses.map(spec=>{
      const card=Array.from(document.querySelectorAll('[data-mouth-pose]')).find(card=>card.dataset.mouthPose===spec.label);
      return {...spec,renderedSources:[...new Set(Array.from(card.querySelectorAll('img')).map(image=>new URL(image.src).pathname))]};
    }),
    fullBodySources: Array.from(document.querySelectorAll('[data-full-body-source]')).map(image=>({
      src:new URL(image.src).pathname,width:image.naturalWidth,height:image.naturalHeight,
    })),
  }));
  assert.equal(report.rigs, report.expectedRigs); assert.equal(report.failedRigs, 0);
  assert.deepEqual(errors, []); assert.deepEqual(missing, []); assert.deepEqual(report.brokenImages, []);
  for(const cover of report.isolatedCovers){
    assert.deepEqual(cover.selectedParts.filter(part=>part.removable).map(part=>part.id),[cover.partId]);
    assert.equal(cover.selectedParts.filter(part=>!part.removable).length,15);
    const allowed=new Set(cover.selectedParts.map(part=>'user-variant-'+part.slot));
    assert.ok(cover.renderedSlots.every(slot=>allowed.has(slot)),cover.label);
    assert.ok(cover.renderedSources.includes(cover.selectedParts.find(part=>part.id===cover.partId).src),cover.label);
  }
  for(const pose of report.mouthPoses){
    const cover=pose.selectedParts.find(part=>part.slot==='neck-wrap');
    assert.equal(cover.bone,'head');
    assert.ok(pose.renderedSources.includes(cover.src));
    assert.equal(pose.selectedParts.some(part=>part.slot==='chest-accent'),false);
  }
  await page.screenshot({ path: resolve(output, 'rigs-and-weapons.png'), fullPage: true });
  await page.locator('[data-isolated-coverings]').screenshot({path:resolve(output,'isolated-face-coverings.png')});
  await page.locator('[data-full-body-preview]').screenshot({path:resolve(output,'full-body-source.png')});
  await page.locator('[data-mouth-poses]').screenshot({path:resolve(output,'mouth-cover-poses.png')});
  await writeFile(resolve(output, 'report.json'), JSON.stringify({ ...report, errors, missing,
    artStatus: 'generated-unvalidated', registrationStatus: 'working-placement' }, null, 2) + '\n');
  console.log(JSON.stringify({ output, rigs: report.rigs, atlasWindows: report.atlasWindows,
    missing: missing.length, errors: errors.length }));
} finally { await browser.close(); }
