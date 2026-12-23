/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-manual');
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
  // Plan a marker on the globe, and keep the controls after the launch rail.
  await page.selectOption('#spee-site','marseille');
  assert.equal(await page.locator('[data-spee-action="guided"]').getAttribute('aria-pressed'),'false');
  await command('interact');await phase('hangar');
  await key('u');await page.getByTestId('field-kit').waitFor();
  await capture('01-Atelier');
  await key('Escape');await page.getByTestId('field-kit').waitFor({state:'hidden'});
  await page.keyboard.down('w');
  try{await page.getByText('Prendre les commandes').waitFor();}
  finally{await page.keyboard.up('w');}
  await key('e');await phase('cockpit');
  await key('e');await phase('launch');await phase('space');
  assert.equal(await root.getAttribute('data-space-order'),'manual');
  assert.equal(await root.getAttribute('data-camera'),'chase');
  await capture('02-Pilotage');
  await key('f');await page.keyboard.down('PageDown');
  try{await phase('planet');}
  finally{await page.keyboard.up('PageDown');}
  const atmosphere=page.locator('[data-planet-phase="flight"]');
  assert.equal(await atmosphere.getAttribute('data-planet-manual'),'true');
  assert.equal(await atmosphere.getAttribute('data-planet-assist'),'off');
  assert.equal(await atmosphere.getAttribute('data-planet-auto'),'false');
  assert.ok(Number(await atmosphere.getAttribute('data-flight-altitude'))<=120000);
  await key('x');await capture('03-Atmosphere');
  await page.keyboard.down('Shift');await page.keyboard.down('Space');
  try{await phase('space');}
  finally{await page.keyboard.up('Space');await page.keyboard.up('Shift');}
  assert.equal(await root.getAttribute('data-space-order'),'manual');
  assert.ok(Number(await root.getAttribute('data-altitude'))>=120000);
  await key('x');await capture('04-Orbite');
  assert.deepEqual(errors,[]);
}catch(e){
  console.log((await page.locator('main').innerText()).slice(0,600));
  await capture('Erreur').catch(()=>{});
  throw e;
}finally{
  if(errors.length)console.error(errors);
  close();await browser.close();
}
