/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-space-survey-ui');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:960,height:600}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(90000);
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
  assert.equal(await root.getAttribute('data-craft'),'carrier');
  const controls=page.locator('[data-survey-phase]');
  assert.equal(await controls.count(),0);
  await key('l');
  await page.locator('[data-survey-phase="ready"]').waitFor();
  await capture('01-Scanner');
  await key('g');
  await page.locator('[data-survey-phase="defence"]').waitFor();
  await capture('02-Rayon');
  await command('survey-beam');
  await command('survey-beam');
  await page.locator('[data-survey-ore="1"]').waitFor();
  await capture('03-Extraction');
  await page.locator('[data-survey-phase][data-warning="true"]').waitFor();
  await command('survey-scan');
  await page.locator('[data-survey-phase][data-warning="false"]').waitFor();
  await key('v');
  await page.locator('[data-camera="internal"]').waitFor();
  await capture('04-Poste');
  await command('survey-leave');
  await controls.waitFor({state:'detached'});
  await page.locator('[data-spee-action="scan"]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Scanner L, tir G, extraction, brouillage, vue interne et sortie du défi vérifiés.');
}catch(error){
  console.error(errors.slice(0,3),(await page.locator('body').innerText()).slice(-540));
  await capture('Incident').catch(()=>{});
  throw error;
}finally{close();await browser.close();}
