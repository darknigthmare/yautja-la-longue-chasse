/** Browser test for the bundled build, with no network or developer hooks. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=process.env.SPEE_QA_CAPTURE;
const mars=process.env.SPEE_QA_MARS==='1';
if(output) await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
const errors=[];
const url='http://localhost/SPEE.html';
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
  await page.route(url,r=>r.fulfill({path:target}));
  await page.goto(url);
  await wait('atlas');
  await page.getByRole('button',{name:'Système solaire',exact:true}).click();
  await wait('solar');
  const body=page.getByLabel('Astre à explorer');
  await body.selectOption('jupiter');
  await page.getByText('Aucune surface accessible').waitFor();
  await body.selectOption('venus');
  await page.locator('[data-spee-world=venus]').click();
  await wait('atlas');
  assert(await page.locator('[data-insertion=drop]').isDisabled());
  await page.getByRole('button',{name:'Système solaire',exact:true}).click();
  await body.selectOption(mars?'mars':'moon');
  await page.locator(mars?'[data-spee-world=mars]':'[data-spee-world=moon]').click();
  await wait('atlas');
  const site=mars?'mars-jezero':'moon-tsiolkovskiy';
  await page.getByLabel('Saisir des coordonnées').click();
  await page.getByLabel('Latitude').fill('-21.25');
  await page.getByLabel('Longitude').fill('151.5');
  await page.getByText('Viser',{exact:true}).click();
  await page.getByText('Choisir ce point').click();
  assert.equal(await page.inputValue('#spee-site'),(mars?'mars':'moon')+'@-21.25,151.5');
  await page.selectOption('#spee-site',site);
  if(mars)await page.locator('[data-insertion=pod]').click();
  await page.waitForTimeout(1400);await capture('Globe');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(600);await capture('Mobile');
  await page.setViewportSize({width:1280,height:720});
  await key('e');await wait('hangar');
  await page.getByRole('button',{name:'Son',exact:true}).click();
  await walk('Prendre les commandes');
  await key('e');await wait('cockpit');await key('e');await wait('orbit');
  await key('e');await wait('transfer');
  await page.waitForTimeout(2500);await capture('Transit');
  if(!mars){
    await key('Escape');await page.getByRole('dialog').waitFor();
    await page.reload();await wait('atlas');
    await page.getByText('Reprendre · Transit interplanétaire').waitFor();
    await key('e');await wait('transfer');
  }
  await key('f');await wait('orbit');
  await capture('Orbite');
  await key('e');await wait('descent');await key('f');
  if(!mars){
    await wait('flight');await capture('Vol');
    await key('e');await wait('landed');await key('e');await wait('disembark');
  }else{
    await wait('release');await key('e');await wait('fall');await key('f');
    await wait('opening');
  }
  await wait('foot');await capture('Surface');
  for(let i=1;i<=3;i++){
    await key('r');
    await page.getByText('Prélever l’échantillon '+i).waitFor();
    if(i===2)await capture('Geologie');
    await key('e');await page.locator('[data-spee-samples="'+i+'"]').waitFor();console.log('Sample '+i);
    if(!mars&&i===1){
      await key('Escape');await page.getByRole('dialog').waitFor();
      await page.reload();await wait('atlas');
      await page.getByText('Reprendre · Reconnaissance').waitFor();
      await key('e');await wait('foot');
      await page.locator('[data-spee-samples="1"]').waitFor();
    }
  }
  await key('r');await page.getByText(mars?'Réintégrer la capsule':'Remonter à bord').waitFor();
  await capture('Retour');await key('e');await wait('board');
  if(mars){await wait('recall');await wait('winch');await capture('Treuil');}
  else {await wait('landed');await key('e');}
  await wait('ascent');await key('f');await wait('orbit');
  await key('e');await wait('transfer');await key('f');await wait('docking');await wait('hangar');
  await walk('Déposer le rapport');await key('e');
  await page.getByText('Rapports déposés · 1').waitFor();
  await key('Escape');await page.getByText('Journal de reconnaissance').click();
  await page.getByText('Prélèvements 3 / 3').waitFor();await capture('Journal');
  assert.deepEqual(errors,[]);
  console.log(site,'offline survey, extraction and report OK');
} catch(error) {
  await capture('Incident');
  console.error(errors,(await page.locator('body').innerText()).slice(-800));
  throw error;
} finally {await browser.close();}
