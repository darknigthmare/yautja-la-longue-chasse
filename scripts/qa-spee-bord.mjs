import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-bord');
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
    await page.locator('[data-deck-near="'+room+'"]').waitFor();
    console.log(room);
  };
  const act=name=>page.locator('[data-deck-action="'+name+'"]:enabled').first().click();
  await page.locator('[data-spee-action="interact"]').click();await phase('hangar');
  await map.click();await capture('01-Plan');await map.click();
  await walk('quarters');await act('order');await capture('02-Quart');
  await walk('forge');await key('e');await page.getByText('Bague forgée.',{exact:false}).first().waitFor();
  await capture('03-Forge');
  await walk('hold');await act('fit');await capture('04-Soute');
  await walk('circle');await act('call');await capture('05-Temoin');
  await act('inscribe');await page.getByText('Registre · 1',{exact:false}).first().waitFor();
  await capture('06-Retour');
  await key('Escape');await page.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
  await page.reload();await phase('atlas');
  await page.locator('[data-spee-action="interact"]').click();await phase('hangar');await map.click();
  await page.getByText('Bague du verrou · premier quart',{exact:true}).waitFor();
  await capture('07-Registre');
  await map.click();await act('replay');await act('dismiss');await map.click();
  await page.locator('[data-deck-route=gate]').click();
  await page.locator('[data-deck-going=gate]').click();
  await map.waitFor();
  await page.setViewportSize({width:390,height:844});await map.click();
  await page.locator('[data-deck-route=medical]').waitFor();
  for(const button of await page.locator('[data-deck-route]').all()){
    await button.scrollIntoViewIfNeeded();
    assert.ok(await button.evaluate(n=>{
      const r=n.getBoundingClientRect(),distance=n.querySelector('small');
      return r.right<=innerWidth&&n.scrollWidth<=n.clientWidth&&distance.getClientRects().length===1&&
        n.contains(document.elementFromPoint(r.right-6,r.top+r.height/2));
    }),await button.innerText());
  }
  await page.locator('[data-deck-route=quarters]').scrollIntoViewIfNeeded();
  await capture('08-Mobile');
  assert.deepEqual(errors,[]);
  console.log('SPEE 17 bord OK');
}
try{await mission();}catch(e){
  console.error(e,errors); if(!page.isClosed())console.error((await page.locator('body').innerText()).slice(-900));
  if(!page.isClosed())await capture('incident');
  throw e;
}finally{close();await browser.close();}
