/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-launch');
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
  // Keep the shutter open long enough to sample the threshold even on
  // software WebGL. Use one monotonic clock for all animation callbacks.
  await page.addInitScript(()=>{
    const next=requestAnimationFrame.bind(window);
    let last=0,time=0;
    window.requestAnimationFrame=fn=>next(now=>{
      const limit=document.querySelector('[data-spee="launch"]')?120:Infinity;
      time+=Math.min(now-last,limit);last=now;
      fn(time);
    });
  });
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  const site=process.env.SPEE_QA_SITE||'riviera';
  await page.selectOption('#spee-site',site);
  await page.locator('[data-spee-pad="safe"]').waitFor();
  await key('e');await phase('hangar');
  await page.keyboard.down('w');
  try{await page.getByText('Prendre les commandes').waitFor();}
  finally{await page.keyboard.up('w');}
  await key('e');await phase('cockpit');
  await capture('01-Cockpit');
  await key('e');await phase('launch');
  const root=page.locator('[data-spee]');
  const check=async(local=false)=>{
    assert.equal(await root.getAttribute('data-site'),site);
    assert.equal(await root.getAttribute('data-camera'),'chase');
    if(local)assert.equal(await root.getAttribute('data-map'),site);
  };
  await check();
  assert.equal(await root.getAttribute('data-time-rate'),'1');
  for(const [z,name] of [[-.25,'02-Levee'],[-9,'03-Sas'],[-33,'04-Sortie']]){
    await page.waitForFunction(z=>Number(document.querySelector('[data-spee="launch"]')?.dataset.flightZ)<z,z);
    await capture(name);
  }
  await phase('descent');await check();
  assert.equal(await root.getAttribute('data-time-rate'),'1');
  await capture('05-Descente');
  await key('f');
  await page.waitForFunction(()=>Number(document.querySelector('[data-spee="descent"]')?.dataset.altitude)<130000);
  await capture('06-Atmosphere');
  await page.locator('[data-spee="descent"][data-map]').waitFor();await check(true);
  await capture('07-Relief');
  await phase('flight');await check(true);
  await capture('08-Approche');
  await key('e');await phase('landed');
  await key('e');await phase('disembark');await phase('foot');
  assert.equal(await root.getAttribute('data-map'),site);
  await capture('09-Surface');
  assert.deepEqual(errors,[]);
}finally{
  if(errors.length)console.error(errors);
  close();await browser.close();
}
