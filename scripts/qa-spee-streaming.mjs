/** Exercise the real atlas and flight HUD with zero external network access.
 * SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-streaming.mjs out/spee/SPEE.html [tile.pbf]
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {serveStandalone} from './spee-qa-page.mjs';

const file=resolve(process.argv[2]||'out/spee/SPEE.html');
// Synthetic MVT 2.1, extent 4096. One square building near the corner.
const vector=process.argv[3]?await readFile(process.argv[3]):
  Buffer.from('1a2078020a086275696c64696e67288020120f1803220b0920201a100000100f000f','hex');
const photo=await sharp({create:{width:256,height:256,channels:3,background:'#578751'}}).jpeg().toBuffer();
const catalog='https://tiles.openfreemap.org/planet';
const pattern=catalog+'/{z}/{x}/{y}.pbf';
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const {url,close}=await serveStandalone(file);

async function profile(limited){
  const limit=limited?2:3,lane=limited?1:2;
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:960,height:600}});
  page.setDefaultTimeout(150000);
  const errors=[],requested=[];
  const gate=Promise.withResolvers();
  const busy={photos:0,streets:0},peak={photos:0,streets:0,total:0};
  const action=name=>page.locator('[data-spee-action="'+name+'"]');
  const pref=()=>page.evaluate(()=>localStorage.getItem('spee.maps.v2'));
  const checkActive=async(enabled)=>{
    for(const id of ['satellite','streets']){
      await action(id).waitFor();
      assert.equal(await action(id).getAttribute('aria-pressed'),String(enabled),id);
    }
  };
  const zoom=async()=>{
    await action('inspect').click();
    await action('flyover').waitFor();
  };
  const quiet=async()=>{
    // Cover the source debounce and several rendered frames even on SwiftShader.
    await page.evaluate(async()=>{
      const start=performance.now();
      let n=0;
      do{await new Promise(resolve=>requestAnimationFrame(resolve));n++;}
      while(n<5||performance.now()-start<850);
    });
  };
  page.on('pageerror',error=>errors.push(error.message.slice(0,200)));
  page.on('console',message=>{
    // The relief this recipe itself keeps out of reach is the one refusal expected.
    if(message.type()==='error'&&!message.location().url.startsWith('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'))errors.push(message.text().slice(0,200));
  });
  // Choose deterministic device profiles, leaving all SPEE settings untouched.
  await page.addInitScript(slow=>{
    Object.defineProperties(navigator,{
      deviceMemory:{value:8},connection:{value:{saveData:slow,effectiveType:'4g'}},
      onLine:{get:()=>!window.simulatedOffline},
    });
    window.simulatedOffline=slow;
  },limited);

  // Only the HTML on loopback may reach a server. Streamed builds also
  // request local media scripts, resolved here with no directory traversal.
  await page.route(/^https?:/,async route=>{
    const req=route.request(),address=req.url(),u=new URL(address);
    if(address===url&&req.isNavigationRequest())return route.continue();
    if(u.origin===new URL(url).origin&&/^\/Medias\/[\w.-]+\.js$/.test(u.pathname)){
      return route.fulfill({path:join(dirname(file),u.pathname),contentType:'text/javascript'});
    }
    // The measured relief has its own recipe (qa-spee-planet-dem): here it stays out of reach.
    if(address.startsWith('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'))return route.abort();
    const jpeg=/^https:\/\/tiles\.maps\.eox\.at\/wmts\/1\.0\.0\/s2cloudless_3857\/default\/g\/(?:[3-9]|1[0-4])\/\d+\/\d+\.jpg$/.test(address);
    const pbf=/^https:\/\/tiles\.openfreemap\.org\/planet\/14\/\d+\/\d+\.pbf$/.test(address);
    if(!jpeg&&!pbf&&address!==catalog){
      errors.push('Adresse inattendue · '+address);
      return route.abort();
    }
    if(req.method()!=='GET'||req.headers().referer||req.headers().cookie)
      errors.push('Requête imprévue · '+address);
    const channel=jpeg?'photos':'streets';
    requested.push(address);
    busy[channel]++;
    peak[channel]=Math.max(peak[channel],busy[channel]);
    peak.total=Math.max(peak.total,busy.photos+busy.streets);
    try{
      // Keep requests in flight across frames to exercise the shared cap.
      if(peak.total>=limit)gate.resolve();
      if(requested.length<=limit){
        // Keep the first requests pending even on a slow software renderer.
        await Promise.race([gate.promise,delay(6500,null,{ref:false})]);
        await delay(350);
      }else await delay(110);
      const data=jpeg?{body:photo,contentType:'image/jpeg'}:
        pbf?{body:vector,contentType:'application/vnd.mapbox-vector-tile'}:
          {body:JSON.stringify({tiles:[pattern]}),contentType:'application/json'};
      await route.fulfill({...data,headers:{'Access-Control-Allow-Origin':'*'}});
    }finally{busy[channel]--;}
  });

  try{
    await page.goto(url);
    await page.locator('[data-spee="atlas"]').waitFor();
    await checkActive(true);
    assert.equal(await pref(),null);
    await quiet();
    assert.equal(requested.length,0,'no detailed tiles for an unselected distant globe');
    await zoom();
    if(limited){
      await quiet();
      assert.match(await action('satellite').textContent(),/hors ligne/);
      assert.match(await action('streets').textContent(),/hors ligne/);
      assert.equal(requested.length,0,'an offline zoom must not attempt a download');
      await action('flyover').click();
      await page.locator('[data-planet-phase="flight"][data-street-tiles="0"]').waitFor();
      await quiet();
      assert.equal(requested.length,0,'offline flight must not request either provider');
      console.log('Hors ligne · atlas et vol sans requête');
      await page.evaluate(()=>{window.simulatedOffline=false;window.dispatchEvent(new Event('online'));});
      await page.locator('[data-planet-phase="flight"][data-street-tiles="9"]').waitFor();
    }else{
      // Only a camera zoom so far. Neither provider was clicked.
      await action('satellite').filter({hasText:/EOX · z/}).waitFor();
      await action('streets').filter({hasText:/9 \/ 9/}).waitFor();
    }
    const deadline=Date.now()+150000;
    while(requested.length<26&&Date.now()<deadline)await delay(150);
    await quiet();
    await page.keyboard.press('Escape');
    await page.locator('[data-imagery-mode="world"]').waitFor();
    // Node observes requests and the game counts slots through decoding.
    const stats=await page.locator('[data-map-workers]').textContent();
    assert.match(stats,new RegExp('/ '+limit+' · Pic '+limit));
    const images=await page.locator('[data-imagery-source="world"]').textContent();
    assert.match(images,/16 \/ 16 tuiles/);
    assert.equal(requested.filter(x=>x===catalog).length,1);
    assert.equal(requested.filter(x=>x.endsWith('.pbf')).length,9);
    // The land up to the horizon has its own mosaic of 16 tiles, three levels coarser.
    const levels=requested.filter(x=>x.endsWith('.jpg')).map(x=>Number(x.split('/').at(-3))),finest=Math.max(...levels),wide=levels.filter(z=>z!==finest);
    assert.equal(levels.length-wide.length,16);
    assert.ok(wide.length<=16&&wide.every(z=>z===finest-3),'horizon '+wide);
    assert.equal(new Set(requested).size,requested.length,'no duplicate catalogue or tile');
    assert.equal(peak.total,limit);
    assert.ok(peak.photos<=lane&&peak.streets<=lane);
    assert.deepEqual(errors,[]);
    console.log(limited?'Retour en ligne · débit limité':'Atlas · débit normal',stats,peak);

    if(!limited){
      await page.keyboard.press('Escape');
      // Check both independent switches before revisiting the same place.
      await action('satellite').click();
      assert.equal(await pref(),'6');
      assert.equal(await action('streets').getAttribute('aria-pressed'),'true');
      await action('streets').click();
      assert.equal(await pref(),'4');
      await checkActive(false);
      const before=requested.length;
      await page.reload();
      await page.locator('[data-spee="atlas"]').waitFor();
      await checkActive(false);
      await zoom();
      await quiet();
      assert.equal(requested.length,before,'opt-out must survive a fresh navigation');
      assert.equal(await pref(),'4');
      console.log('Choix mémorisés · aucune nouvelle requête');
    }else{
      await page.getByRole('dialog',{name:'Vol planétaire en pause'}).waitFor();
      assert.equal(await action('satellite').getAttribute('aria-pressed'),'true');
      assert.match(await page.getByTestId('planet-streets').textContent(),/OpenFreeMap/);
      assert.equal(await pref(),null);
      console.log('Vol 3D · 9 tuiles vectorielles · '+images);
    }
    assert.deepEqual(errors,[]);
  }catch(error){
    console.error({limited,requests:requested.length,peak,errors:errors.slice(0,4)});
    throw error;
  }finally{gate.resolve();await page.close();}
}

try{
  await profile(false);
  await profile(true);
}finally{
  await browser.close();
  close();
}
