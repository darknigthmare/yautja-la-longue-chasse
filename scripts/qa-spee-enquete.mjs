/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-enquete');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:1240,height:760}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(150000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor();
  console.log(name);
};
const capture=async name=>{
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
try{
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  const wait=async selector=>{
    await page.locator(selector).waitFor();
    console.log(selector);
  };
  const hold=async(k,until)=>{
    await page.keyboard.down(k);
    try{await until();}finally{await page.keyboard.up(k);}
  };
  const signal=page.locator('[data-field-signal] b');
  const ready=()=>wait('[data-field-signal="ready"]');
  await page.locator('[data-spee-action="register"]').click();
  await page.locator('[data-earth-site="1"]').click();
  const start=page.locator('[data-field-order="T-CT-01A"]');
  await start.scrollIntoViewIfNeeded();
  await capture('01-Contrat');
  await start.click();
  await wait('[data-planet-phase="flight"]');
  await key('j');await key('n');
  await wait('[data-planet-assist=off] [data-planet-altitude="12"]');
  await key('e');await wait('[data-planet-phase="foot"]');
  await key('g');
  await hold('w',ready);
  assert.match(await signal.innerText(),/Piste de Lisle/);
  await capture('02-Piste');
  await key('l');await signal.filter({hasText:'Éléphant vivant'}).waitFor();
  await key('t');
  // Follow the arrow with a single pointer drag. Its angle is independent
  // of the frame rate, including under software rasterization.
  const bearing=await signal.locator('span').evaluate(s=>Number.parseFloat(s.style.transform.slice(7)));
  const {width,height}=page.viewportSize();
  await page.mouse.move(width/2,height/2);
  await page.mouse.down();
  await page.mouse.move(width/2+bearing*Math.max(height,360)/Math.PI,height/2);
  await page.mouse.up();
  await page.waitForFunction(()=>{
    const transform=document.querySelector('[data-field-signal] b span')?.style.transform;
    return transform&&Math.abs(Number.parseFloat(transform.slice(7)))<.08;
  });
  console.log('Repère en vue');
  await hold('w',ready);
  assert.match(await signal.innerText(),/Éléphant vivant/);
  await capture('03-Thermique');
  await key('l');await wait('[data-field-signal="return"]');
  await capture('04-Extraction');
  await key('r');
  await wait('[data-planet-auto=false] [data-planet-action=interact]');
  await key('e');await wait('[data-planet-phase="flight"]');
  await key('y');await wait('[data-directory="earth"]');
  await page.locator('[data-earth-site="1"]').click();
  const receipt=page.getByText('Rapport reçu',{exact:false});
  await receipt.scrollIntoViewIfNeeded();
  assert.match(await receipt.innerText(),/Aucune image/);
  assert.equal(await start.count(),0);
  assert.doesNotMatch(await page.locator('[data-earth-site="1"]').innerText(),/✓/);
  await capture('05-Depot');
  assert.deepEqual(errors,[]);
  console.log('SPEE · Enquête T-CT-01A OK');
}catch(e){
  console.error(errors,(await page.locator('body').innerText()).slice(-1200));
  await capture('incident');
  throw e;
}finally{close();await browser.close();}
