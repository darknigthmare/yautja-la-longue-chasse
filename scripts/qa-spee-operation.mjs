/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-operation');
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
const position=page.locator('[data-planet-position]');
const capture=async name=>{
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
const op=name=>page.locator('[data-operation="'+name+'"]');
const journal=page.getByTestId('planet-journal');
const pause=page.getByRole('dialog',{name:'Vol planétaire en pause'});
try{
  await isolate(page);
  await page.goto(url);await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.locator('[data-spee-action="planet"]').click();
  await phase('planet');await flight.waitFor();
  await key('j');
  await key('f');await key('f');
  await key('o');
  await op('entry').waitFor();
  await capture('01-Entree');
  await op('braking').waitFor();
  await capture('02-Freinage');
  await op('survey').waitFor();await foot.waitFor();
  const origin=await position.innerText();
  await capture('03-Poste');
  await key('m');
  assert.equal(await position.count(),0);
  assert.ok(await action('scan').isDisabled());
  await key('m');await action('scan').click();
  await page.locator('[data-records="1"]').waitFor();
  await capture('04-Scan');
  await key('k');
  await pause.waitFor();
  assert.ok(await journal.isVisible());
  await page.locator('[data-record] a[download]').waitFor();
  await capture('05-Carnet');
  await page.reload();await phase('atlas');
  await page.locator('[data-spee-action="planet"]').click();
  await page.locator('[data-spee-action="planet-resume"]').click();
  await op('survey').waitFor();
  assert.equal(await position.innerText(),origin);
  await action('operation').click();
  await op('walk').waitFor();
  await op('survey').waitFor();
  assert.match(await action('operation').innerText(),/Faire le relevé/);
  await page.setViewportSize({width:390,height:844});
  await capture('06-Releve-mobile');
  await action('operation').click();
  await op('return').waitFor();
  await capture('07-Retour');
  await page.setViewportSize({width:1152,height:720});
  await op('ascent').waitFor();
  await capture('08-Extraction');
  await op('complete').waitFor();
  assert.ok(Number(await page.locator('[data-planet-altitude]').getAttribute('data-planet-altitude'))>400000);
  await capture('09-Orbite');
  await action('journal').click();
  await page.locator('[data-record="survey"]').waitFor();
  assert.equal(await page.locator('[data-record]').count(),2);
  await capture('10-Rapport');
  await page.getByRole('button',{name:/Guider vers ce point/}).last().click();
  await flight.waitFor();
  assert.deepEqual(errors,[]);
  console.log('Insertion, scan, reprise, marche guidée, extraction à 408 km et carnet vérifiés.');
} catch(e) {
  console.error(errors,(await page.locator('body').innerText()).slice(-900));
  await capture('Incident').catch(()=>{});
  throw e;
} finally {close();await browser.close();}
