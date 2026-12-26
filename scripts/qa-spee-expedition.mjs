import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-expedition');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
// Keep layout and input coordinates while reducing the WebGL drawing
// buffer for software rendering in the optional preview mode.
const viewport=process.env.SPEE_QA_PORTRAIT?{width:390,height:844}:{width:1240,height:760};
const page=await browser.newPage({serviceWorkers:'block',viewport,
  deviceScaleFactor:process.env.SPEE_QA_PREVIEW?0.4:1});
const {url,isolate,close}=await serveStandalone(target);
const errors=[];
page.setDefaultTimeout(85000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
// A segmented build reads its own media scripts. Never let a browser
// request for a local file escape to the network.
const source=new URL(url).origin;
const media=req=>{
  if(req.method()!=='GET'||req.resourceType()!=='script')return;
  const {origin,pathname}=new URL(req.url());
  if(origin===source&&/^\/Medias\/[a-z0-9.-]+-[a-f0-9]{12}-\d+\.js$/.test(pathname))
    return join(dirname(target),pathname);
};
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url&&!media(req))errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor();
  console.log(name);
};
const capture=async name=>{
  await page.screenshot({timeout:150000,path:join(output,name+'.png')});
  console.log(name);
};
async function mission(){
  await isolate(page);
  await page.route(/^https?:/,route=>{
    const path=media(route.request());
    return path?route.fulfill({path,contentType:'text/javascript'}):route.fallback();
  });
  await page.goto(url);await phase('atlas');
  await key('Escape');
  if(process.env.SPEE_QA_PREVIEW){
    await page.getByText('Affichage et performances',{exact:true}).click();
    await page.locator('[data-quality="eco"]').click();
  }
  // Generate these with SPEE_QA_WORLDS and SPEE_QA_FIELD in spee-system-memory.test.mjs.
  const input=page.getByLabel('Fichier SPEE');
  await input.setInputFiles(process.env.SPEE_QA_WORLDS);
  const memory=page.locator('[data-system-memory]');
  await memory.locator('summary').click();
  const pick=memory.locator('select');
  await pick.waitFor();
  assert.equal(await pick.locator('option').count(),10);
  await pick.selectOption({index:9});
  assert.match(await memory.innerText(),/128 · 512 m/);
  await memory.scrollIntoViewIfNeeded();
  await capture('01-Memoire');
  await page.getByRole('button',{name:'Annuler',exact:true}).last().click();
  await input.setInputFiles(process.env.SPEE_QA_FIELD);
  await page.getByRole('button',{name:'Créer et charger la copie'}).click();
  await phase('space');
  const resume=page.getByRole('button',{name:'Reprendre',exact:true});
  if(await resume.isVisible())await resume.click();
  const wrist=page.locator('[data-tech-panel]');
  const command=async kind=>{
    await page.waitForTimeout(1000);
    await key('7');
    await wrist.waitFor();
    for(let i=0;i<2&&!await page.locator('[data-tech="'+kind+'"]').count();i++){
      await key('Tab');await page.waitForTimeout(250);
    }
    const button=page.locator('[data-tech="'+kind+'"]');
    await button.waitFor();
    assert.notEqual(await button.getAttribute('aria-disabled'),'true',kind);
    if(process.env.SPEE_QA_PREVIEW)await button.evaluate(el=>el.click());
    else await button.click();
    await wrist.waitFor({state:'hidden'});
    console.log(kind);
  };
  await command('drone');
  await page.locator('[data-tech-falcon]').waitFor();
  await key('7');
  await page.locator('[data-tech-panel="0"]').waitFor();
  await key('Tab');await page.locator('[data-tech-panel="1"]').waitFor();
  await key('Tab');await page.locator('[data-tech-panel="2"]').waitFor();
  assert.equal(await wrist.locator('[data-tech]').count(),10);
  await capture('02-Bracelet');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(500);
  assert.ok(await wrist.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await capture('03-Portable');
  await page.setViewportSize({width:1240,height:760});
  await key('8');
  await page.locator('[data-scout="forward"]').waitFor();
  await command('follow');await page.locator('[data-scout="follow"]').waitFor();
  await command('watch');await page.locator('[data-scout="watch"]').waitFor();
  for(const name of ['jammer','ember','relay']){
    // Passive regeneration can top off the mask between clicks. Exercise the
    // real cloak so a transfer remains possible even on slow renderers.
    if(name==='relay'){
      await key('c');
      await page.locator('[data-hunt-veil="true"]').waitFor();
    }
    await command(name);
    await page.locator('[data-field="'+name+'"]').waitFor();
  }
  await key('c');
  await page.locator('[data-hunt-veil="false"]').waitFor();
  await capture('04-Poste');
  await command('kit');
  await page.getByText('Sans odeur',{exact:false}).first().waitFor();
  await command('mist');
  await page.locator('[data-field="mist"]').waitFor();
  await capture('05-Brume');
  assert.deepEqual(errors,[]);
  console.log('SPEE 20 expédition OK');
}
try{await mission();}catch(e){
  console.error(e,errors);
  if(!page.isClosed()){
    console.error((await page.locator('body').innerText()).slice(-1024));
    await capture('incident');
  }
  throw e;
}finally{close();await browser.close();}
