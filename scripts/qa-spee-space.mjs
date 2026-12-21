/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-space');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:960,height:600}});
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
  async function gps(lat,lon){
    await page.getByLabel('Saisir des coordonnées').click();
    await page.getByLabel('Latitude',{exact:true}).fill(String(lat));
    await page.getByLabel('Longitude',{exact:true}).fill(String(lon));
    await page.getByRole('button',{name:'Viser',exact:true}).click();
  }
  await gps(52.52,13.405);
  await command('inspect');
  await page.waitForFunction(()=>Number(document.querySelector('[data-spee]').dataset.altitude)<=2500);
  await capture('01-Atlas');
  await command('carrier');
  await phase('space');
  assert.equal(await root.getAttribute('data-craft'),'carrier');
  const start=Number(await root.getAttribute('data-space-lon'));
  assert.ok(Math.abs(start-13.405)<1e-6);
  await page.keyboard.down('w');
  await page.waitForFunction(x=>Number(document.querySelector('[data-spee]').dataset.spaceLon)>x+.00005,start);
  await page.keyboard.up('w');
  await capture('02-Carrier');
  await key('v');
  await page.locator('[data-camera="internal"]').waitFor();
  await capture('03-Bridge');
  await key('v');await key('e');await phase('hangar');
  await page.keyboard.down('w');
  try{await page.getByText('Prendre les commandes').waitFor();}
  finally{await page.keyboard.up('w');}
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');
  await phase('space');
  assert.equal(await root.getAttribute('data-craft'),'skiff');
  assert.equal(await root.getAttribute('data-space-order'),'manual');
  assert.equal(await root.getAttribute('data-camera'),'chase');
  await capture('04-Skiff');
  await key('p');await phase('atlas');
  await gps(52.53,13.46);
  await command('approach');await phase('space');
  await key('f');await phase('planet');
  const position=await page.locator('[data-planet-position]').textContent();
  console.log(position);assert.match(position,/52\.53000.*13\.46000/);
  await capture('05-Approche');
  await key('Escape');
  await page.reload();await phase('atlas');
  await command('interact');await phase('planet');
  assert.equal(await page.locator('[data-planet-position]').textContent(),position);
  console.log('Reprise à la même position');
  await page.locator('[data-planet-action=exit]').click();
  await phase('space');await key('h');await key('f');
  await phase('docking');
  await page.waitForFunction(()=>Number(document.querySelector('[data-spee="docking"]')?.dataset.flightZ)>-345);
  await capture('06-Retour');
  await key('f');await phase('hangar');await capture('07-Hangar');
  assert.deepEqual(errors,[]);
}finally{
  if(errors.length)console.error(errors);
  close();await browser.close();
}
