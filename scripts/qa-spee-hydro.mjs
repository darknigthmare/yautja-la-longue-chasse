/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-hydro');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1152,height:720}});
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
const action=name=>page.locator('[data-planet-action="'+name+'"]');
const flight=page.locator('[data-planet-phase="flight"]');
const foot=page.locator('[data-planet-phase="foot"]');
const chart=name=>page.getByTestId('planet-chart-'+name);
const position=page.locator('[data-planet-position]');
const capture=async name=>{
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
async function selectLake(){
  await key('p');
  await page.getByTestId('planet-chart').waitFor();
  await page.getByRole('button',{name:'Léman',exact:true}).click();
  assert.equal(Number(await chart('lat').inputValue()),46.45);
  assert.equal(Number(await chart('lon').inputValue()),6.53);
}
async function guide(fast=false){
  await chart('go').click();
  await key('r');
  await page.locator('[data-planet-auto=true]').waitFor();
  if(fast){await key('f');await key('f');}
  assert.match(await action('fast').innerText(),/Grand trajet/);
  await page.locator('[data-planet-auto=false] [data-planet-distance="0"]').waitFor();
  console.log('Arrivée',await position.innerText());
}
async function descend(){
  await key('n');
  await page.locator('[data-planet-assist=off] [data-planet-altitude="12"]').waitFor();
}
async function walkUntil(condition){
  await page.keyboard.down('w');
  try {await condition();}
  finally {await page.keyboard.up('w');}
}
try {
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.locator('[data-spee-action="planet"]').click();
  await phase('planet');await flight.waitFor();
  await selectLake();
  await capture('01-Plan-Leman');
  await guide(true);
  await key('j');await descend();
  assert.equal(await flight.getAttribute('data-planet-water'),'lake');
  assert.equal(await action('mission').count(),0);
  assert.equal(await action('interact').count(),0);
  await key('e');await page.waitForTimeout(1000);
  assert.equal(await foot.count(),0);
  assert.equal(await flight.getAttribute('data-planet-water'),'lake');
  assert.equal(await flight.locator('[data-planet-altitude]').getAttribute('data-planet-altitude'),'12');
  assert.doesNotMatch(await flight.innerText(),/Atterrissage/i);
  await capture('02-Leman-12m');
  await selectLake();
  await chart('bank').click();
  const lat=Number(await chart('lat').inputValue()),lon=Number(await chart('lon').inputValue());
  assert.ok(Number.isFinite(lat)&&Number.isFinite(lon)&&(lat!==46.45||lon!==6.53));
  assert.ok(await chart('go').isEnabled());
  console.log('Rive',lat,lon,await chart('summary').innerText());
  await page.locator('canvas[data-ready=true]').waitFor();
  await capture('03-Plan-Rive');
  await guide();
  await descend();
  assert.notEqual(await flight.getAttribute('data-planet-water'),'lake');
  await action('interact').waitFor();
  const anchor=await position.innerText();
  await capture('04-Approche');
  await key('e');await foot.waitFor();
  await foot.locator('[data-planet-distance="9"]').waitFor();
  await key('f');
  assert.match(await action('fast').innerText(),/Temps réel/);
  await walkUntil(()=>page.waitForFunction(()=>Number(document.querySelector('[data-planet-distance]')?.dataset.planetDistance)>=18));
  assert.notEqual(await position.innerText(),anchor);
  await capture('05-Marche');
  await key('r');
  await page.locator('[data-planet-phase=foot][data-planet-auto=false] [data-planet-action=interact]').waitFor();
  await key('e');await flight.waitFor();
  assert.equal(await position.innerText(),anchor);
  await capture('06-Reembarquement');
  await action('mission').click();await phase('atlas');
  const site=await page.locator('#spee-site').inputValue();
  console.log('Site local',site);
  assert.match(site,/^wgs84@[-.\d]+,[-.\d]+~8$/);
  const [siteLat,siteLon]=site.slice(6,-2).split(',').map(Number);
  assert.ok(Math.abs(siteLat-lat)<=.00001&&Math.abs(siteLon-lon)<=.00001);
  await capture('07-Mission');
  await key('e');await phase('hangar');
  await walkUntil(()=>page.getByText('Prendre les commandes').waitFor());
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');await phase('descent');await key('f');await phase('flight');
  await capture('08-Vol-local');
  await key('e');await phase('landed');
  await key('e');await phase('foot');
  await capture('09-Rive-locale');
  assert.deepEqual(errors,[]);
  console.log('Léman, rive, marche et insertion locale vérifiés hors connexion');
} catch(error) {
  await capture('Incident').catch(()=>{});
  console.error(errors,(await page.locator('body').innerText()).slice(-1800));
  throw error;
} finally {
  close();await browser.close();
}
