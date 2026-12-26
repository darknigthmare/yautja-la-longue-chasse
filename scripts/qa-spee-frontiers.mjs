import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-frontiers');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:1240,height:760}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(85000);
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
  const wait=selector=>page.locator(selector).waitFor();
  const stellar=mode=>wait('[data-stellar="'+mode+'"]');
  const star=action=>page.locator('[data-star-action="'+action+'"]');
  const destination=page.locator('[data-spee-action="stellar-target"]');
  const which=process.env.SPEE_QA_ONLY;
  await capture('00-Atlas');
  if(which!=='stars'){
    await command('register');await wait('[data-directory="earth"]');
    assert.equal(await page.locator('[data-earth-site]').count(),20);
    await page.locator('[data-earth-site="1"]').click();
    await capture('01-Registre');
    await command('earth-trip');
    await wait('[data-planet-phase="flight"]');
    await key('j');await key('n');
    await capture('02-Survol');
    await wait('[data-planet-assist=off] [data-planet-altitude="12"]');
    await key('e');await wait('[data-planet-phase="foot"]');
    await key('g');await capture('03-Approche');
    await page.keyboard.down('w');
    try{await wait('[data-field-signal="ready"]');}finally{await page.keyboard.up('w');}
    await key('l');await wait('[data-field-signal="return"]');
    await capture('04-Releve');
    await key('r');
    await wait('[data-planet-auto=false] [data-planet-action=interact]');
    await key('e');await wait('[data-planet-phase="flight"]');
    await key('y');await wait('[data-directory="earth"]');
    assert.match(await page.locator('[data-earth-site="1"]').innerText(),/✓/);
    await capture('05-Depot');await key('Escape');
    await page.locator('[data-planet-action=exit]').click();
    await phase('atlas');
  }
  if(which!=='earth'){
    await command('carrier');await phase('space');
    await key('y');await wait('[data-directory="galaxy"]');
    assert.equal(await page.locator('[data-star-route]').count(),18);
    await capture('06-Routes');
    await command('interstellar');await stellar('transit');await capture('07-Transit');
    await stellar('coast');
    assert.equal(await root.getAttribute('data-system-id'),'system-nivalis');
    const station=await destination.inputValue();
    await key('e');await stellar('docked');
    await capture('08-Quai');
    await star('job').click();await star('abandon').waitFor();
    await key('e');await stellar('coast');
    await destination.selectOption('planet-nivalis-k');
    await key('j');await stellar('jump');await capture('09-Saut');
    await stellar('coast');await key('l');await capture('10-Nivalis');
    await destination.selectOption(station);
    await key('j');await stellar('jump');await stellar('coast');await key('e');
    await stellar('docked');await star('job').click();
    await page.getByText('Station visitée',{exact:false}).waitFor();await capture('11-Livraison');
    await key('e');await stellar('coast');await key('k');
    await stellar('transit');await wait('[data-craft=carrier]:not([data-stellar])');
    await capture('12-Soleil');
    await key('y');await command('orbital-register');
    await page.locator('[data-earth-site="2"]').click();await command('earth-trip');
    await wait('[data-craft=carrier][data-space-order=manual]');
    await capture('13-Repere');
    await key('e');await phase('hangar');
  }
  assert.deepEqual(errors,[]);
  console.log('SPEE 16 OK');
}catch(e){
  console.error(errors,(await page.locator('body').innerText()).slice(-900));
  await capture('incident');
  throw e;
}finally{close();await browser.close();}
