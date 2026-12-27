/** Names of the real Earth in the mask, in the whole game: "name,lat,lon,agl,heading[,width,height[,pied]]" …; live tiles, kept in <capture>/tuiles. */
import {serveStandalone} from './spee-qa-page.mjs';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {FLIGHT_KEY,newFlight,isPlanetFlight} from '../app/game/spee/planetFlight.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
const out=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-noms'),store=join(out,'tuiles');mkdirSync(store,{recursive:true});
const run=promisify(execFile),allowed=/^https:\/\/(tiles\.openfreemap\.org\/planet|s3\.amazonaws\.com\/elevation-tiles-prod\/terrarium\/|tiles\.maps\.eox\.at\/wmts\/)/;
const {url,close}=await serveStandalone(resolve('out/spee/SPEE.html'));
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  for(const place of process.argv.slice(2)){
    const [name,lat,lon,agl,heading,width=1440,height=810,foot='']=place.split(',');
    const s=newFlight({lat:+lat,lon:+lon},Math.floor(START_JD)-lon/360);
    s.altitude=surfaceHeight(+lat,+lon)+ +agl;s.agl=+agl;s.heading=heading*Math.PI/180;s.speed=0;s.target=null;s.auto=false;
    assert.ok(isPlanetFlight(s),'departure '+name);
    const page=await browser.newPage({viewport:{width:+width,height:+height}});page.setDefaultTimeout(240000);
    page.on('pageerror',e=>console.log('ERREUR',e.message));
    await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[FLIGHT_KEY,JSON.stringify({version:2,state:s})]);
    await page.route(/^https?:/,async route=>{
      const to=route.request().url();if(to===url)return route.continue();if(!allowed.test(to))return route.abort();
      const file=join(store,to.replace(/[^\w.-]+/g,'_').slice(-150));
      if(!existsSync(file)||!readFileSync(file).length)await run('curl',['-sS','-f','-m','25','-o',file,to]).catch(()=>{});
      if(!existsSync(file))return route.fulfill({status:404});
      await route.fulfill({body:readFileSync(file),contentType:/\.png$/.test(to)?'image/png':/\.jpg$/.test(to)?'image/jpeg':/planet$/.test(to)?'application/json':'application/x-protobuf',headers:{'access-control-allow-origin':'*'}});
    });
    await page.goto(url);await page.locator('[data-spee="atlas"]').waitFor();
    await page.locator('[data-spee-action="planet"]').click();await page.locator('[data-spee-action="planet-resume"]').click();
    await page.locator('[data-planet-phase]').waitFor();
    const found=await page.locator('[data-planet-place]').waitFor({timeout:150000}).then(()=>true,()=>false);
    if(foot){await page.keyboard.press('e');await page.locator('[data-planet-phase="foot"]').waitFor();}
    await page.waitForTimeout(+(process.env.SPEE_QA_ATTENTE??100)*1000);
    await page.screenshot({path:join(out,name+'.png')});
    const read=await page.evaluate(()=>({place:document.querySelector('[data-planet-place]')?.textContent,label:document.querySelector('[data-planet-place]')?.previousElementSibling?.textContent,marks:[...document.querySelectorAll('[data-planet-mark]')].map(e=>e.textContent),tiles:document.querySelector('[data-street-tiles]')?.dataset.streetTiles}));
    console.log(name,found,JSON.stringify(read));await page.close();
  }
}finally{await browser.close();close();}
