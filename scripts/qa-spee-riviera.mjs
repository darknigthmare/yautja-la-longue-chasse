/** A physical route across all three Riviera stops, using only the player's controls. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=process.env.SPEE_QA_CAPTURE;
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1056,height:640}});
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
try {
  await isolate(page);
  await page.goto(url);await wait('atlas');
  await page.selectOption('#spee-site','riviera');
  await page.locator('[data-spee-pad="safe"]').waitFor();
  assert(await page.locator('[data-insertion=pod]').isDisabled());
  await page.waitForTimeout(2500);await capture('Riviera');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(500);await capture('Mobile');
  await page.setViewportSize({width:1056,height:640});
  await key('e');await wait('hangar');await walk('Prendre les commandes');
  await key('e');await wait('cockpit');await capture('Cockpit');
  await key('e');await wait('launch');await wait('descent');
  await key('f');await wait('flight');
  for(let i=0;i<3;i++) {
    if(i){
      await key('f');await page.waitForTimeout(2700);await capture('Vol'+i);
      if(i===1){
        await key('Escape');await page.getByRole('dialog').waitFor();
        await page.reload();await wait('atlas');await key('e');await wait('flight');
      }
      await page.locator('[data-spee-action="guide"][aria-pressed=false]').waitFor();
    }
    await capture('Approche'+i);await key('e');await wait('landed');
    await key('e');await wait('foot');await aim();await capture('Quai'+i);
    await walk('Relever la balise');await key('e');
    await page.locator('[data-spee-verified="'+((1<<(i+1))-1)+'"]').waitFor();
    console.log('Balise',i+1);
    await key('b');await aim();await walk('Remonter à bord');
    await key('e');await wait('landed');await key('e');await wait(i===2?'ascent':'flight');
  }
  await key('f');await wait('orbit');await key('e');await wait('hangar');
  await walk('Déposer le rapport');await key('e');
  await page.getByText('Rapports déposés · 1').waitFor();
  await key('Escape');await page.getByText('Journal de reconnaissance · 1').click();
  await page.getByText('3 / 3 balises').waitFor();await capture('Rapport');
  assert.deepEqual(errors,[]);
  console.log('Riviera OK');
} catch(error){
  await capture('Incident');console.error(errors,(await page.locator('body').innerText()).slice(-900));throw error;
} finally {close();await browser.close();}
