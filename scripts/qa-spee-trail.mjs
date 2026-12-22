/** A physical route through Verdant, using only the player's controls. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=process.env.SPEE_QA_CAPTURE;
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
const {url,isolate,close}=await serveStandalone(target);
page.setDefaultTimeout(145000);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,320));});
page.on('request',req=>{if(/^http/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const wait=async phase=>{await page.locator('[data-spee="'+phase+'"]').waitFor();console.log(phase);};
const capture=async name=>{
  if(output)await page.screenshot({path:join(output,name+'.png')});
};
async function walk(text) {
  await page.keyboard.down('w');
  try {await page.getByText(text).waitFor();}
  finally {await page.keyboard.up('w');}
}
async function aim(down=0) {
  const meter=page.locator('[data-spee-bearing]');
  const bearing=Number(await meter.getAttribute('data-spee-bearing'));
  const {height,width}=page.viewportSize();
  const x=width/2,y=height/2;
  console.log('Approach',await meter.innerText(),Math.round(bearing*180/Math.PI));
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+bearing*height/Math.PI,y+down*height/Math.PI);
  await page.mouse.up();
  await page.waitForFunction(()=>Math.abs(Number(document.querySelector('[data-spee-bearing]')?.dataset.speeBearing))<.1);
}
async function camera() {
  await key('i');await page.locator('[data-spee-photo]').waitFor();
  await page.getByText('Grille',{exact:true}).click();
  await capture('Cadre');
  const download=page.waitForEvent('download');
  await page.getByText('Photo PNG',{exact:true}).click();
  const png=await download;
  const bytes=await readFile(await png.path());
  assert.equal(bytes.subarray(1,4).toString(),'PNG');assert(bytes.length>25000);
  console.log('PNG',bytes.readUInt32BE(16),bytes.readUInt32BE(20));
  if(output)await png.saveAs(join(output,'Photo.png'));
  await key('Escape');await page.locator('[data-spee-photo]').waitFor({state:'hidden'});
}
try {
  await isolate(page);
  await page.goto(url);await wait('atlas');
  await page.waitForTimeout(1700);await capture('Terre');
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await capture('Mobile');
  await page.setViewportSize({width:1280,height:720});
  await page.getByLabel('Prévisions locales').click();await capture('Meteo');
  await page.getByText('+3 h',{exact:true}).click();
  await page.getByText('16:00 UTC').waitFor();
  await key('Escape');await page.getByText('Affichage et performances').click();
  await page.locator('[data-quality=eco]').click();
  await page.getByText('Compteur de performances').click();
  await page.getByText('Prochaines expéditions').click();await capture('Carnet');
  await page.locator('[data-spee-recommend=isles-verdant-free-v1]').click();
  await wait('atlas');
  assert.equal(await page.inputValue('#spee-site'),'isles-verdant-free-v1');
  await page.getByText('Système solaire',{exact:true}).click();
  await wait('solar');await page.locator('#spee-utc').fill('2026-03-20T16:55');
  await page.getByText('Appliquer à la mission terrestre').click();
  await wait('atlas');await page.getByText('16:55 UTC').waitFor();
  await page.setViewportSize({width:1056,height:640});
  await key('e');await wait('hangar');await capture('Hangar');
  await page.getByRole('button',{name:'Son',exact:true}).click();
  await walk('Prendre les commandes');await key('e');await wait('cockpit');await capture('Cockpit');
  await key('e');await wait('launch');await wait('descent');await key('f');await wait('flight');
  await key('v');await page.getByText('Vue subjective').waitFor();await capture('Pilotage');
  await key('v');await key('e');await wait('landed');await key('e');await wait('foot');
  await key('p');await page.locator('[data-spee-traces="0"]').waitFor();
  for(let i=1;i<=3;i++){
    await aim(i===1?.26:0);
    await walk('Analyser l’indice '+i);
    if(i===2){await capture('Pistage');await camera();}
    await key('e');await page.locator('[data-spee-traces="'+i+'"]').waitFor();console.log('Indice',i);
    if(i===1){
      await key('Escape');await page.getByRole('dialog').waitFor();
      await page.reload();await wait('atlas');await key('e');await wait('foot');
      await page.locator('[data-spee-traces="1"]').waitFor();
    }
  }
  await aim(-.26);await capture('Piste');
  await page.getByText('Observer la faune').waitFor();await key('e');
  await page.getByText('Observation enregistrée').waitFor();await key('Escape');
  await page.getByText('Affichage et performances').click();
  assert.equal(await page.locator('[data-quality=eco]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log('Forecast, photo, tracking and restoration OK');
} catch(error) {
  await capture('Incident');
  console.error(errors,(await page.locator('body').innerText()).slice(-900));
  throw error;
} finally {close();await browser.close();}
