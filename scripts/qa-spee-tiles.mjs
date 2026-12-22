/** Offline Berlin flight, using a local z14 vector fixture and synthetic HGT posts.
 * Pass SPEE.html then the path to Mapbox's 14-8801-5371.vector.pbf fixture.
 * The test supplies both files to the normal player controls. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
if(!process.argv[3])throw Error('Indique le chemin de 14-8801-5371.vector.pbf en second argument.');
const vector=await readFile(process.argv[3]);
const hgt=Buffer.alloc(1201*1201*2).fill(Buffer.from([3,219])); // 987 m, signed big-endian.
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-tiles');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1152,height:720}});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(150000);
page.on('pageerror',error=>errors.push(error.message.slice(0,200)));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,200));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const get=k=>page.getByTestId('planet-'+k);
const flight=page.locator('[data-planet-phase="flight"]');
const layers='[data-street-tiles="1"][data-dem-source="HGT local"]';
const position=page.locator('[data-planet-position]');
const pause=page.getByRole('dialog',{name:'Vol planétaire en pause'});
const capture=async name=>{
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
const upload=(id,name,buffer)=>get(id).setInputFiles({name,buffer,mimeType:'application/octet-stream'});
try{
  await isolate(page);
  await page.goto(url);
  await page.locator('[data-spee="atlas"]').waitFor();
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.getByLabel('Saisir des coordonnées').click();
  await page.getByLabel('Latitude',{exact:true}).fill('52.543');
  await page.getByLabel('Longitude',{exact:true}).fill('13.392');
  await page.getByText('Viser',{exact:true}).click();
  await page.getByText('Choisir ce point').click();
  await page.locator('[data-spee-action="planet"]').click();
  await flight.waitFor();
  assert.match(await position.innerText(),/52.54300° N\s+13.39200° E/);
  await key('Escape');await pause.waitFor();
  await get('dem-toggle').click();
  await upload('dem-single','N52E013.hgt',hgt);
  assert.match(await get('dem-status').innerText(),/1 dalle sélectionnée/);
  assert.equal(await get('dem-online').getAttribute('aria-pressed'),'false');
  await get('dem-toggle').click();
  await get('streets').click();
  await upload('street-files','14-8801-5371.vector.pbf',vector);
  await get('streets').filter({hasText:/1 tuile/}).waitFor();
  await get('streets').scrollIntoViewIfNeeded();
  await capture('01-Imports-Berlin');
  await key('Escape');await flight.waitFor();
  await key('j');await key('f');await key('f');await key('n');
  await page.locator(layers).waitFor();
  assert.match(await flight.innerText(),/OSM · 14\/8801\/5371/);
  await page.locator('[data-planet-assist="off"] [data-planet-altitude]').waitFor();
  const overRoof=await flight.innerText();
  assert.match(overRoof,/Bâtiment sous la coque/);
  assert.match(overRoof,/Toit à 12 m/);
  assert.match(overRoof,/HGT local · 93 m/);
  assert.ok(+await page.locator('[data-planet-altitude]').getAttribute('data-planet-altitude')>12);
  await key('e');await page.waitForTimeout(500);
  assert.equal(await flight.count(),1);
  await capture('02-Toits-Berlin');
  await key('p');await get('chart').waitFor();
  await get('chart-lat').fill('52.5435');
  await get('chart-lon').fill('13.392');
  await get('chart-go').click();
  await key('r');
  await page.locator('[data-planet-auto=false] [data-planet-distance="0"]').waitFor();
  await key('n');
  await page.locator('[data-planet-assist="off"] [data-planet-altitude="12"]').waitFor();
  await page.locator('[data-planet-action=interact]').waitFor();
  await capture('03-Approche-Berlin');
  await key('e');
  const foot=page.locator(layers+'[data-planet-phase=foot]');
  await foot.waitFor();
  const onGround=await foot.innerText();
  assert.match(onGround,/OSM · 14\/8801\/5371/);
  assert.match(onGround,/HGT local · 93 m/);
  assert.match(onGround,/987 m/);
  await capture('04-Sol-Berlin');
  await key('Escape');await pause.waitFor();
  await get('dem-toggle').click();
  assert.ok(await get('dem-single').isDisabled());
  await get('streets').click();
  assert.ok(await get('street-files').isDisabled());
  await get('streets').scrollIntoViewIfNeeded();
  await capture('05-Verrouillage-Berlin');
  assert.deepEqual(errors,[]);
  console.log('Berlin · tuile OSM locale, HGT 987 m, refus au-dessus du toit, pose à proximité et verrouillage au sol vérifiés sans réseau.');
}catch(error){
  console.error(errors.slice(0,3),(await page.locator('body').innerText()).slice(-660));
  await capture('Incident').catch(()=>{});
  throw error;
}finally{close();await browser.close();}
