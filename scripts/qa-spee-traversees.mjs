import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-traversees');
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
page.setDefaultTimeout(360000);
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
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  const map=page.locator('[data-deck-map]');
  const walk=async(room)=>{
    await map.click();
    await page.locator('[data-deck-route="'+room+'"]').click();
    await map.waitFor();
    if(room!=='bridge')await page.locator('[data-deck-near="'+room+'"]').waitFor();
    console.log(room);
  };
  const act=name=>page.locator('[data-deck-action="'+name+'"]:enabled').first().click();
  const cmd=name=>page.locator('[data-spee-action="'+name+'"]').click();
  await cmd('interact');await phase('hangar');
  await cmd('carrier');await phase('space');
  await cmd('walk-deck');await phase('hangar');
  await page.locator('[data-deck-flight]').waitFor();
  await map.click();
  assert.equal(await page.locator('[data-deck-route]').count(),13);
  await capture('01-Passerelle');await map.click();
  await walk('engine');await act('fabricate');await capture('02-Machines');
  await walk('lock');await act('cycle');
  await page.locator('[data-pressure="0"]').waitFor();
  await capture('03-Sas');
  await walk('caisson');await act('seal');
  await page.locator('[data-deck-action=repair]').waitFor();
  await capture('04-Caisson');
  await walk('lock');await act('cycle');await page.locator('[data-pressure="1"]').waitFor();
  await walk('armory');
  const weapon=page.locator('[data-deck-arm=main]');
  const [picked]=await weapon.selectOption({index:1});
  await capture('05-Armurerie');
  await key('Escape');await page.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
  await page.reload();await phase('hangar');
  await page.locator('[data-deck-flight]').waitFor();
  assert.equal(await weapon.inputValue(),picked);
  await walk('archives');await capture('06-Archives');
  await page.setViewportSize({width:390,height:844});await map.click();
  for(const button of await page.locator('[data-deck-route]').all()){
    await button.scrollIntoViewIfNeeded();
    assert.ok(await button.evaluate(n=>{
      const r=n.getBoundingClientRect();
      return r.right<=innerWidth&&n.scrollWidth<=n.clientWidth&&
        n.contains(document.elementFromPoint(r.right-6,r.top+r.height/2));
    }),await button.innerText());
  }
  await page.locator('[data-deck-route=quarters]').scrollIntoViewIfNeeded();
  await capture('07-Mobile');
  await map.click();await page.setViewportSize(viewport);
  await walk('bridge');await key('e');await phase('space');
  await page.locator('[data-spee-action=walk-deck]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('SPEE 18 traversées OK');
}
try{await mission();}catch(e){
  console.error(e,errors); if(!page.isClosed())console.error((await page.locator('body').innerText()).slice(-900));
  if(!page.isClosed())await capture('incident');
  throw e;
}finally{close();await browser.close();}
