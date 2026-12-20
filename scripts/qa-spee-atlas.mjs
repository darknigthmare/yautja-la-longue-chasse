/** Play the migration with the standalone atlas, with all network access disabled. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE-Carte.html');
const output=process.env.SPEE_QA_CAPTURE;
if(output)await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage']});
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',hasTouch:true});
  const url='http://localhost/SPEE-Carte.html';
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
  await page.route(url,r=>r.fulfill({path:target}));
  await page.goto(url);
  await page.locator('body[data-ready="true"]').waitFor({timeout:90000});
  assert.equal(await page.locator('#jump optgroup option').count(),2409);
  for(const [width,height] of [[1280,920],[390,844]]){
    await page.setViewportSize({width,height});
    await page.locator('#hydro').tap();
    await page.getByRole('button',{name:'Léman',exact:true}).tap();
    assert.equal(await page.locator('#readings').getAttribute('data-kind'),'lake');
    assert.match(await page.locator('#floor').innerText(),/372 m/);
    await page.locator('#height').tap();
    await page.locator('#herd summary').tap();
    const stage=page.locator('#stage'),season=page.locator('#season');
    await season.selectOption('0');
    await stage.fill('12');
    const pos=page.locator('#pos');
    await page.locator('#moment').filter({hasText:'18/04 à 05:00 UTC'}).waitFor();
    assert.equal(await pos.innerText(),'69.03600° / 23.58749°');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    if(output)await page.screenshot({path:join(output,'Finnmark-'+width+'.png'),fullPage:true});
    await stage.press('End');
    assert.equal(await pos.innerText(),'69.25600° / 23.57700°');
    await season.selectOption('1');
    assert.equal(await pos.innerText(),'69.00500° / 23.58000°');
    await stage.fill('87');
    assert.match(await page.locator('#moment').innerText(),/24\/09 à 05:00 UTC/);
    assert.equal(await pos.innerText(),'69.03600° / 23.58749°');
    await page.locator('#herd summary').tap();
    await page.locator('#home').tap();
    assert.equal(await page.locator('#zoom').innerText(),'×1');
    console.log(width,'×',height,'· Léman, aller et retour au Finnmark et retour à la vue mondiale.');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
