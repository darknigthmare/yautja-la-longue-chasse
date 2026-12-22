/** Offline Verdant field journal. Only the player's controls touch the game. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-living');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({viewport:{width:960,height:640}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(45000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor({timeout:145000});
  console.log(name);
};
const capture=name=>page.screenshot({path:join(output,name+'.png')});
const evidence=n=>page.locator('[data-spee-evidence="'+n+'"]').waitFor();
const tracker=active=>page.locator('[data-spee-action="tracker"][aria-pressed="'+active+'"]').waitFor();
async function notebook() {
  await key('Escape');
  const dialog=page.getByRole('dialog',{name:'SPEE en pause'});
  const summary=dialog.locator('summary').filter({hasText:/Lectures de terrain\s*·\s*1$/});
  await summary.click();
  const note=summary.locator('..').locator('p');
  await note.scrollIntoViewIfNeeded();
  const text=await note.innerText();
  assert.match(text,/^(?:Lecture 1 · )?\d+ s · .+ · .+/);
  return text;
}

try {
  await isolate(page);
  await page.goto(url);
  await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await page.getByRole('button',{name:/Pistes croisées/}).click();
  await phase('atlas');
  assert.equal(await page.inputValue('#spee-site'),'isles-verdant-free-v1');
  await key('e');await phase('hangar');
  await page.keyboard.down('w');
  try {await page.getByText('Prendre les commandes').waitFor();}
  finally {await page.keyboard.up('w');}
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');await phase('descent');
  await key('f');await phase('flight');
  await key('e');await phase('landed');
  await key('e');await phase('foot');
  await key('n');await evidence(0);await tracker(true);
  await page.locator('[data-spee-action="interact"]').filter({hasText:'Examiner la trace'}).waitFor();
  await capture('Trace');
  await key('e');await evidence(1);
  await capture('Pistes-croisees');
  const original=await notebook();
  console.log('Lecture',original);
  await capture('Lectures-de-terrain');
  const herd=page.locator('[data-spee-herd="20"]');
  await herd.locator('summary').click();
  await herd.scrollIntoViewIfNeeded();
  const [,near,far]=(await herd.innerText()).match(/20 individus · (\d+) détaillés · (\d+) simplifiés/);
  assert.equal(Number(near)+Number(far),20);
  await capture('Troupeau');
  await page.reload();
  await phase('atlas');
  await key('e');await phase('foot');
  await evidence(1);await tracker(true);
  await key('p');await tracker(false);
  await evidence(1);
  await key('p');await tracker(true);
  await key('m');await page.getByText('Masque retiré',{exact:true}).waitFor();
  await tracker(false);
  assert.equal(await page.locator('[data-spee-evidence]').count(),0);
  await key('m');await evidence(1);
  await key('p');await tracker(true);
  await capture('Reprise');
  assert.equal(await notebook(),original);
  await herd.locator('summary').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Verdant offline field journal, reload, tracker and mask OK',output);
} catch(error) {
  await capture('Incident').catch(()=>{});
  console.error(errors,(await page.locator('body').innerText()).slice(-1200));
  throw error;
} finally {
  close();await browser.close();
}
