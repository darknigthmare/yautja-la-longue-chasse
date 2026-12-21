/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-bay');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:1040,height:650}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(180000);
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
  const root=page.locator('[data-spee]');
  const command=name=>page.locator('[data-spee-action="'+name+'"]').click();
  await command('carrier');await phase('space');
  await key('e');await phase('hangar');
  await page.keyboard.down('w');
  try{await page.getByText('Prendre les commandes').waitFor();}
  finally{await page.keyboard.up('w');}
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');await phase('space');
  assert.equal(await root.getAttribute('data-craft'),'skiff');
  await key('u');await page.locator('[data-berth=pilot]').waitFor();
  await key('r');await page.locator('[data-berth=orient]').waitFor();
  await page.locator('[data-berth=pilot]').waitFor();
  await capture('01-Alignement');
  const advance=z=>page.waitForFunction(edge=>Number(document.querySelector('[data-bay-z]')?.dataset.bayZ)>edge,z);
  await page.keyboard.down('w');
  try{
    await advance(-84);await capture('02-Baie');
    await advance(-25);await capture('03-Seuil');
    await phase('docking');
  }finally{await page.keyboard.up('w');}
  await capture('04-Berceau');await phase('hangar');await capture('05-Hangar');
  assert.deepEqual(errors,[]);
}catch(e){
  console.error(errors,(await page.locator('body').innerText()).slice(-900));
  await capture('incident');
  throw e;
}finally{close();await browser.close();}
