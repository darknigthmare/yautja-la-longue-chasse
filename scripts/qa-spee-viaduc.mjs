/** Two levels of the Larvotto bridge, offline, using the player's controls only. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-viaduc');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({viewport:{width:1152,height:720}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(90000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const capture=name=>page.screenshot({path:join(output,name+'.png')});
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor({timeout:360000});
  console.log(name);
};
const progress=bits=>page.locator('[data-spee-viaduc="'+bits+'"]').waitFor();
const recall=page.locator('[data-spee-action="recall"]');
const pause=async()=>{
  await key('Escape');
  await page.getByRole('dialog',{name:'SPEE en pause'}).waitFor();
};
async function walk(text) {
  await page.keyboard.down('w');
  try {await page.getByText(text).waitFor();}
  finally {await page.keyboard.up('w');}
}
async function guide(name,prompt) {
  await key('r');
  await page.locator('[data-spee-action="guide"][aria-pressed=true]').waitFor();
  await key('f');
  await page.locator('[data-spee-action="guide"][aria-pressed=false]').waitFor({timeout:270000});
  if(prompt)await page.locator('[data-spee-action="interact"]').filter({hasText:prompt}).waitFor();
  await capture(name);
  console.log(name);
}

try {
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await pause();
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.selectOption('#spee-site','viaduc');
  await page.locator('[data-spee-pad="safe"]').waitFor();
  await page.waitForTimeout(1400);await capture('Viaduc');
  await key('e');await phase('hangar');await walk('Prendre les commandes');
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');await phase('descent');
  await key('f');await phase('flight');await capture('Approche');
  await key('e');await phase('landed');
  await key('e');await phase('foot');await progress(0);
  await guide('Dessus','Relever la balise du tablier');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(600);await capture('Tablier-mobile');
  await page.setViewportSize({width:1152,height:720});
  await key('e');await progress(1);
  await pause();await capture('Pause');
  await page.reload();await phase('atlas');
  await key('e');await phase('foot');await progress(1);
  await guide('Dessous','Relever la balise inférieure');
  await key('e');await progress(3);
  await page.getByText(/Câble bloqué.*viaduc/).waitFor();
  assert.equal(await recall.count(),0,'Extraction interdite sous le tablier');
  assert(await page.locator('[data-spee-action="probe"]').isEnabled());
  await key('h');
  await page.locator('[data-spee-pickup]').filter({hasText:/Treuil possible · 5 m · Cap 090°/}).waitFor();
  await page.locator('[data-spee-winch-heading="90"]').waitFor();
  assert(await page.locator('[data-spee="foot"]').isVisible(),'Le joueur doit rester sous le tablier');
  await progress(3);await capture('Rappel-refuse');
  await guide('Sortie');
  assert.equal(await page.locator('[data-spee-winch-heading]').count(),0);
  assert(await recall.isEnabled(),'Extraction possible au point de sortie');
  await key('h');await phase('recall');await capture('Rappel');
  await phase('winch');await capture('Treuil');
  await phase('ascent');await key('f');await phase('orbit');
  await key('e');await phase('hangar');await walk('Déposer le rapport');
  await key('e');await page.getByText('Rapports déposés · 1').waitFor();
  await pause();
  const journal=page.locator('details').filter({hasText:'Journal de reconnaissance · 1'});
  await journal.locator('summary').click();
  const report=journal.locator('p').filter({hasText:'2 / 2 niveaux'});
  await report.scrollIntoViewIfNeeded();
  console.log(await report.innerText());
  await capture('Rapport');
  assert.deepEqual(errors,[]);
  console.log('Larvotto offline level survey, reload, extraction and report OK',output);
} catch(error) {
  await capture('Incident').catch(()=>{});
  console.error(errors,(await page.locator('body').innerText()).slice(-1400));
  throw error;
} finally {
  close();await browser.close();
}
