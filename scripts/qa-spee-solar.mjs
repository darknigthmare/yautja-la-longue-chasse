/** Browser test for the bundled build, with no network or developer hooks. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=process.env.SPEE_QA_CAPTURE;
const harness=process.env.SPEE_QA_HARNESS==='1';
if(output) await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
const {url,isolate,close}=await serveStandalone(target);
page.setDefaultTimeout(150000);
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
try {
  await isolate(page);
  await page.goto(url);
  await wait('atlas');
  if(harness) {
    await page.selectOption('#spee-site','roquebrune');
    await page.getByRole('button',{name:'Système solaire',exact:true}).click();
    await wait('solar');
    await page.locator('#spee-utc').fill('2026-03-20T22:00');
    await page.getByText('Appliquer à la mission terrestre').click();
    await wait('atlas');
    await page.getByText(/22:00 UTC · Nuit/).waitFor();
    await page.locator('[data-insertion=drop]').click();
  } else {
    await page.getByRole('button',{name:'Système solaire',exact:true}).click();
    await wait('solar');
    const body=page.getByLabel('Astre à explorer');
    await page.waitForTimeout(1400);await capture('Systeme-solaire');
    await body.selectOption('mars');
    await page.getByText('Trajet depuis Terre').click();
    await page.getByText('Transfert idéal').waitFor();
    await page.getByRole('button',{name:'1 j/s',exact:true}).click();
    const clock=page.locator('#spee-utc');
    const first=await clock.inputValue();
    await page.waitForFunction(t=>document.querySelector('#spee-utc').value!==t,first);
    await page.getByRole('button',{name:'Heure de mission'}).click();
    await body.selectOption('saturn');
    await page.waitForTimeout(3200);await capture('Saturne');
    await body.selectOption('earth');
    await page.waitForTimeout(3000);await capture('Orbite-terrestre');
    await page.getByRole('button',{name:'Station',exact:true}).click();
    await page.waitForTimeout(1000);await capture('Station');
    await page.getByRole('button',{name:'Terre 3D'}).click();
    await wait('atlas');assert.equal(await page.inputValue('#spee-site'),'monaco');
    await page.locator('[data-insertion=pod]').click();
  }
  await key('e');await wait('hangar');await walk('Prendre les commandes');
  await key('e');await wait('cockpit');await key('e');await wait('launch');await wait('descent');await key('f');await wait('release');
  await capture('Largage');await key('e');await wait('fall');
  await page.waitForTimeout(1500);await capture('Chute');
  if(harness) {
    await key('x');
    await page.getByText('Extraction demandée à la pose').waitFor();
    await capture('Harnais-nuit');
  } else {
    await wait('opening');await wait('foot');await capture('Monaco');
    await walk('Relever la balise');await key('e');
    await page.getByText('Observation enregistrée').waitFor();
    await capture('Releve');
    await key('b');await walk('Réintégrer la capsule');await key('h');
    await wait('board');
  }
  await wait('recall');await wait('winch');
  await page.waitForTimeout(1800);await capture('Extraction');
  await key('Escape');await page.getByRole('dialog').waitFor();
  await page.reload();await wait('atlas');
  await page.getByText('Reprendre · Hélitreuillage').waitFor();
  await key('e');await wait('ascent');await key('f');await wait('orbit');
  await key('e');await wait('hangar');await walk('Déposer le rapport');
  await key('e');await page.getByText('Rapports déposés · 1').waitFor();
  assert.deepEqual(errors,[]);
  console.log(harness?'Night harness, automatic retrieval, in-air resume and report OK':
    'Offline solar navigation, capsule, OSM, extraction, in-air resume and report OK');
} catch(error) {
  await capture('Incident');
  console.error(errors,(await page.locator('body').innerText()).slice(-800));
  throw error;
} finally {close();await browser.close();}
