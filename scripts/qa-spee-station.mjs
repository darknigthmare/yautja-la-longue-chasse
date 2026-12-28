import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE: flies to the quay of a system, walks to its four services and comes back aboard. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html'),output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-station');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1240,height:760}});
const {url,isolate,close}=await serveStandalone(target),errors=[];
page.setDefaultTimeout(120000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
const key=k=>page.keyboard.press(k),wait=selector=>page.locator(selector).waitFor({state:'attached'});
const capture=async name=>{await page.screenshot({path:join(output,name+'.png')});console.log(name);};
const quality=async name=>{
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="'+name+'"]').click();await key('Escape');
};
try{
  await isolate(page);await page.goto(url);await wait('[data-spee="atlas"]');await key('Escape');await quality('eco');
  await page.locator('[data-spee-action="carrier"]').click();await wait('[data-spee="space"]');
  await key('y');await wait('[data-directory="galaxy"]');await page.locator('[data-spee-action="interstellar"]').click();
  await wait('[data-stellar="coast"]');await capture('01-Approche');
  await key('e');await wait('[data-stellar="docked"]');
  await key('Escape');await quality('high');await capture('02-Quai');
  await key('i');await wait('[data-station-interior]');await capture('03-Sas');
  for(const [stop,name] of [['market','04-Comptoir'],['cargo','05-Fret'],['scope','06-Belvedere']]){
    await page.locator('[data-station-action="'+stop+'"]').click();await wait('[data-station-near="'+stop+'"]');await capture(name);
    await key('e');await wait('[data-station-panel="'+stop+'"]');await key('x');
  }
  await key('v');await capture('07-Exterieure');
  await page.locator('[data-station-action="home"]').click();await wait('[data-station-near="home"]');await capture('08-Cabine');
  await key('e');await wait('[data-stellar="docked"]');await page.locator('[data-station-interior]').waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('SPEE STATION OK');
}catch(e){
  console.error(errors,(await page.locator('body').innerText()).slice(-900));await capture('incident');throw e;
}finally{close();await browser.close();}
