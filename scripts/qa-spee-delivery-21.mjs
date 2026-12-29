/** Validate the assembled offline directory in a disposable browser profile. */
import assert from 'node:assert/strict';
import {mkdir,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {serveStandalone} from './spee-qa-page.mjs';

const root=resolve(process.argv[2]||'out/spee-portable');
const captures=process.env.SPEE_QA_CAPTURE;
if(captures)await mkdir(captures,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const errors=[];
const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1366,height:768}});
page.setDefaultTimeout(155000);
page.on('pageerror',err=>errors.push(err.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
const {url,isolate,close}=await serveStandalone(join(root,'SPEE.html'));
const host=new URL(url).origin;
async function save(name){
  if(captures)await page.screenshot({path:join(captures,name+'.png')});
}
async function guide(){
  await page.goto(host+'/SPEE-Bible.html');
  const docs=page.locator('details[data-find]');
  assert.ok(await docs.count()>=5);
  assert.equal(await page.locator('.gallery .zoom').count(),18);
  const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
  for(const name of links){
    if(name.startsWith('#')){
      assert.ok(await page.evaluate(id=>!!document.getElementById(id),name.slice(1)),name);
    }else if(!/^https?:/.test(name)){
      assert.match(name,/^(Departs\/)?[\w.-]+$/);
      assert.ok((await stat(join(root,name))).isFile(),name);
    }
  }
  assert.equal(links.filter(f=>f.startsWith('Departs/')).length,9);
  for(const [width,height] of [[1366,768],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>window.scrollTo(0,0));
    await save('Bible-'+width);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Largeur '+width);
    await page.locator('.zoom').first().click();
    await page.locator('dialog[open] img').evaluate(img=>img.decode());
    await page.locator('#close').click();
    await page.locator('#search').fill('qaz159abc');
    assert.equal(await page.locator('details[data-find]:visible').count(),0);
    await page.locator('#search').fill('masque');
    assert.ok(await page.locator('details[data-find]:visible').count()>=1);
    await page.locator('#reset').click();
    assert.equal(await page.locator('details[data-find]:visible').count(),await docs.count());
    await page.locator('details[data-find] summary').first().click();
    await save('Fiches-'+width);
  }
  const profiles=page.locator('#profiles');
  assert.equal(await profiles.locator('option').count(),10);
  for(const [index,level,kind] of [[5,372,'lake'],[6,3812,'lake'],[7,-422,'lake'],[8,-85.3,'land'],[9,-28,'lake']]){
    await profiles.locator('select').selectOption({index});
    assert.equal(await profiles.locator('output').getAttribute('data-height'),String(level));
    assert.equal(await profiles.locator('output').getAttribute('data-surface'),kind);
    await profiles.locator('input').press('Home');
    assert.equal(await profiles.locator('output').getAttribute('data-surface'),'land');
    await profiles.locator('input').press('End');
    assert.equal(await profiles.locator('output').getAttribute('data-surface'),'land');
  }
  await profiles.locator('select').selectOption({index:7});
  await profiles.evaluate(el=>el.scrollIntoView({block:'center'}));
  await save('Coupe');
  console.log('Bible',await docs.count(),'fiches, 18 captures, 9 liens de départ, 3 largeurs');
}
async function atlas(){
  await page.setViewportSize({width:1366,height:768});
  await page.goto(host+'/SPEE-Carte.html');
  await page.locator('body[data-ready=true]').waitFor();
  await page.locator('#lat').fill('31.5');
  await page.locator('#lon').fill('35.5');
  await page.locator('#lon').press('Enter');
  await page.waitForFunction(()=>/[-−]422 m/.test(document.querySelector('#floor').textContent));
  await save('Mer-Morte');
  console.log('Carte',await page.locator('#floor').textContent(),'sur la mer Morte');
}
async function flight(){
  await page.goto(url);
  await page.locator('[data-spee=atlas]').waitFor();
  await page.locator('[data-spee-action=planet]').click();
  await page.locator('[data-planet-phase=flight]').waitFor();
  await page.keyboard.press('p');
  for(const [name,field,value] of [['Finnmark','lat','69.005'],['New York','lon','-74.005463'],['Singapour','lat','1.281625']]){
    await page.getByRole('button',{name}).click();
    await page.getByTestId('planet-chart-go').waitFor();
    assert.equal(await page.getByTestId('planet-chart-'+field).inputValue(),value);
    console.log('Vol',name,field,value);
  }
  await save('Singapour');
}
try{
  await isolate(page);
  await page.route(/^https?:/,async route=>{
    const req=route.request(),full=req.url(),{origin,pathname}=new URL(full);
    if(req.method()==='GET'&&origin===host){
      if(req.isNavigationRequest()&&full===url)return route.continue();
      if(req.isNavigationRequest()&&/^\/SPEE-(Carte|Bible)\.html$/.test(pathname)){
        return route.fulfill({path:join(root,pathname),contentType:'text/html;charset=utf-8'});
      }
      if(req.resourceType()==='script'&&/^\/(Donnees\/(Vol|Terre)-\d\d|Medias\/[a-z0-9.-]+-[a-f0-9]{12}-\d+)\.js$/.test(pathname)){
        return route.fulfill({path:join(root,pathname),contentType:'application/javascript'});
      }
    }
    errors.push(full);return route.abort();
  });
  await guide();await atlas();await flight();
  assert.deepEqual(errors,[]);
}finally{
  await save('Ecran');
  await browser.close();close();
  if(errors.length)console.error(errors.slice(0,8));
}
