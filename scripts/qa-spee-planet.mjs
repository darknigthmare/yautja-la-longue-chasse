/** Continuous planetary flight and landing, offline, using the player's controls only. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-planet');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({viewport:{width:1152,height:720}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(240000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error'||/GL_INVALID/.test(message.text()))errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const capture=name=>page.screenshot({path:join(output,name+'.png')});
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor({timeout:360000});
  console.log(name);
};
const pause=async()=>{
  await key('Escape');
  await page.getByRole('dialog',{name:'SPEE en pause'}).waitFor();
};
try {
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await pause();
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');

  const enter=page.locator('[data-spee-action="planet"]');
  const flight=page.locator('[data-planet-phase="flight"]');
  const foot=page.locator('[data-planet-phase="foot"]');
  const action=name=>page.locator('[data-planet-action="'+name+'"]');
  const shot=async(name)=>{
    await page.waitForTimeout(1000);
    await capture(name);
    console.log(name);
  };
  const screen=async(width,height,name)=>{
    await page.setViewportSize({width,height});
    await shot(name);
  };
  await shot('Atlas');
  await screen(390,844,'Atlas-mobile');
  await enter.click();await phase('planet');await flight.waitFor();
  await shot('Survol-mobile');
  await screen(1152,720,'Survol');
  await key('p');await page.getByTestId('planet-chart').waitFor();
  await page.getByRole('button',{name:'Sahara'}).click();
  assert.match(await page.getByTestId('planet-chart-summary').innerText(),/Terre/);
  await shot('Sahara');
  await page.getByTestId('planet-chart-go').click();
  await page.keyboard.press('r');
  await page.locator('[data-planet-auto=true]').waitFor();
  await key('f');await key('f');
  await shot('Guidage');
  await page.locator('[data-planet-auto=false] [data-planet-distance="0"]').waitFor();
  await key('j');
  await key('n');
  await page.locator('[data-planet-assist=off] [data-planet-altitude="12"]').waitFor();
  await shot('Approche');
  await key('v');
  await shot('Cockpit');
  await key('e');await foot.waitFor();await key('v');
  await shot('Reconnaissance');
  await key('i');
  await page.locator('[data-spee-photo]').waitFor();
  const receipt=page.waitForEvent('download');
  await key('e');
  const picture=await receipt;
  assert.match(picture.suggestedFilename(),/^SPEE-Terre-24\.3/);
  const filename=join(output,'Cliche.png');
  await picture.saveAs(filename);
  const png=await readFile(filename);
  assert.equal(png.toString('ascii',1,4),'PNG');
  assert.ok(png.length>12000);
  console.log(picture.suggestedFilename(),png.length);
  await key('Escape');await foot.waitFor();
  await key('t');await key('g');
  for(const name of ['thermal','cloak'])assert.equal(await action(name).getAttribute('aria-pressed'),'true');
  await screen(390,844,'Masque-mobile');
  await screen(1152,720,'Masque');
  await key('g');await key('t');
  const coordinates=page.locator('[data-planet-position]');
  const saved=await coordinates.innerText();
  await key('Escape');await page.getByRole('dialog',{name:'Vol planétaire en pause'}).waitFor();
  await page.reload();await phase('atlas');await enter.click();
  const resume=page.locator('[data-spee-action="planet-resume"]');
  await resume.waitFor();await shot('Reprise');await resume.click();await foot.waitFor();
  assert.equal(await coordinates.innerText(),saved);
  await key('e');await flight.waitFor();await shot('Reembarquement');
  await key('h');
  await page.locator('[data-planet-assist=off] [data-planet-altitude]').waitFor();
  assert.ok(Number(await page.locator('[data-planet-altitude]').getAttribute('data-planet-altitude'))>400000);
  await shot('Orbite');
  await key('p');
  await page.getByTestId('planet-chart-lat').fill('0');
  await page.getByTestId('planet-chart-lon').fill('0');
  assert.match(await page.getByTestId('planet-chart-summary').innerText(),/Océan/);
  await page.getByTestId('planet-chart-close').click();
  await flight.waitFor();
  await action('mission').click();await phase('atlas');
  const site=await page.locator('#spee-site').inputValue();
  console.log(site);
  assert.equal(site,'wgs84@24.3,9.5~8');
  await page.getByText(/NOAA ETOPO5/).first().waitFor();
  await page.getByText(/Désert/).first().waitFor();
  await shot('Mission');
  assert.deepEqual(errors,[]);
  console.log('Offline planetary navigation, on-foot exploration, persistence and mission transfer OK');
} catch(error) {
  await capture('Incident').catch(()=>{});
  console.error(errors,(await page.locator('body').innerText()).slice(-1400));
  throw error;
} finally {
  close();await browser.close();
}
