/** Offline carrier flight through the public HUD, without a test save or a GPS override. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-navigation');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',
  viewport:process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:960,height:600}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(180000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const stage=name=>page.locator('[data-spee="'+name+'"]').waitFor();
const action=name=>page.locator('[data-spee-action="'+name+'"]');
const root=page.locator('[data-spee]');
const star=action('star');
async function capture(name){
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
}
async function jump(body,image){
  assert.equal(await star.inputValue(),body);
  await key('j');
  await page.locator('[data-voyage="jump"][data-star="'+body+'"]').waitFor({timeout:30000});
  assert.ok(await star.isDisabled());
  await page.waitForFunction(()=>document.querySelector('progress[aria-label="Progression du saut"]')?.value>.2);
  await capture(image);
  await page.locator('[data-body="'+body+'"][data-phase="space"]:not([data-voyage])').waitFor();
  assert.equal(await root.getAttribute('data-craft'),'carrier');
  assert.equal(await root.getAttribute('data-space-order'),'manual');
  assert.ok(await star.isEnabled());
}

try{
  await isolate(page);
  await page.goto(url);await stage('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await action('carrier').click();await stage('space');
  assert.equal(await root.getAttribute('data-body'),'earth');
  assert.equal(await root.getAttribute('data-craft'),'carrier');
  await capture('01-Depart');
  await jump('moon','02-Vers-la-Lune');
  await capture('03-Orbite-lunaire');
  await key('b');
  await page.locator('[data-body="moon"][data-pulse="true"]').waitFor();
  await page.getByRole('heading',{name:'Impulsion',exact:true}).waitFor();
  await capture('04-Impulsion');
  await key('x');
  await page.locator('[data-body="moon"][data-pulse="false"][data-space-order="brake"]').waitFor();
  await capture('05-Freinage');
  await star.selectOption('earth');
  await star.blur();
  await jump('earth','06-Vers-la-Terre');
  await capture('07-Orbite-terrestre');
  await key('e');await stage('hangar');await capture('08-Hangar');
  assert.deepEqual(errors,[]);
}catch(error){
  console.error(await root.evaluate(el=>({...el.dataset})).catch(()=>null));
  console.error(await page.getByRole('status').allTextContents());
  await capture('Erreur').catch(()=>{});
  throw error;
}finally{
  if(errors.length)console.error(errors);
  close();await browser.close();
}
