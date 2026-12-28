import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-coque');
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
  await walk('quarters');await act('delegate');
  await capture('01-Intendance');
  await walk('engine');await act('gravity');await act('gravity');
  await page.locator('[data-deck-gravity="0"]').waitFor();await capture('02-Gravite');
  await act('gravity');
  await walk('lock');await act('cycle');await page.locator('[data-pressure="0"]').waitFor();
  await walk('caisson');await act('seal');await act('outside');
  const suit=page.locator('[data-hull-walk]');
  await suit.waitFor();await capture('03-Dorsale');
  await page.keyboard.down('w');
  try{await page.getByText('E · Aligner · Optique',{exact:true}).waitFor({timeout:155000});}
  finally{await page.keyboard.up('w');}
  await page.locator('[data-hull=steady]').waitFor({state:'detached'});
  await page.waitForTimeout(300);
  await key('e');await page.getByText('Relais · 1 / 3',{exact:false}).first().waitFor();
  await capture('04-Optique');
  await page.locator('[data-hull=boots]').click();
  await page.locator('[data-hull=steady]').waitFor();
  // A pointer click must not retain Space and immediately re-anchor the boots.
  await page.keyboard.down('Space');
  try{await page.waitForFunction(()=>document.querySelector('[data-hull=boots]')?.disabled);}
  finally{await page.keyboard.up('Space');}
  await key('h');
  await key('Escape');await page.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
  await page.reload();await phase('hangar');await suit.waitFor();
  await page.locator('[data-hull=steady]').waitFor();
  await page.getByText('Relais · 1 / 3',{exact:false}).first().waitFor();
  await page.setViewportSize({width:390,height:844});await capture('05-Combinaison');
  for(const button of await suit.locator('button').all()){
    assert.ok(await button.evaluate(btn=>{
      const r=btn.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
  }
  await page.locator('[data-hull=reel]').click();await suit.waitFor({state:'detached'});
  await page.setViewportSize(viewport);
  if(process.env.SPEE_QA_FLANK==='1'){
    await act('outside');await suit.waitFor();
    await page.locator('[data-hull=port]').click();
    await page.locator('[data-flank="-1"]').waitFor();
    const approach=async label=>{
      await page.keyboard.down('w');
      try{await page.getByText('E · '+label,{exact:true}).waitFor();}
      finally{await page.keyboard.up('w');}
      await page.getByText('0.0 m/s',{exact:true}).waitFor();
    };
    await approach('Libérer le harnais');
    await page.locator('[data-rescue=ready]').waitFor();
    await capture('06-Secours');await key('e');
    await page.locator('[data-rescue=tow]').waitFor();
    await capture('07-Remorquage');
    await key('Escape');await page.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
    await page.reload();await phase('hangar');await page.locator('[data-flank="-1"]').waitFor();
    await approach('Contrôler · Canon');await key('e');
    await page.locator('[data-socket="1"][data-checked=true]').waitFor();
    await page.locator('[data-rescue=safe]').waitFor();await capture('08-Canon');
    await approach('Contrôler · Propulseur');await key('e');
    await page.locator('[data-socket="2"][data-checked=true]').waitFor();
    await capture('09-Aile');await key('r');await suit.waitFor({state:'detached'});
    await page.locator('[data-deck-rescues]').filter({hasText:'Bâbord à bord'}).waitFor();
    console.log('Rail bâbord · secours, reprise, canon, propulseur et rappel OK');
  }
  await walk('lock');await act('cycle');await page.locator('[data-pressure="1"]').waitFor();
  await walk('bridge');await key('e');await phase('space');
  assert.deepEqual(errors,[]);
  console.log('SPEE 20 coque OK');
}
try{await mission();}catch(e){
  console.error(e,errors); if(!page.isClosed())console.error((await page.locator('body').innerText()).slice(-900));
  if(!page.isClosed())await capture('incident');
  throw e;
}finally{close();await browser.close();}
