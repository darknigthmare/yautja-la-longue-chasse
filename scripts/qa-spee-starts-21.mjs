/** Exercise the real copies without altering or inspecting a local profile. */
import assert from 'node:assert/strict';
import {mkdir,readdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {serveStandalone} from './spee-qa-page.mjs';

const file=resolve(process.argv[2]||'out/spee/SPEE.html'),root=dirname(file);
const selected=process.argv.slice(3);
const files=(await readdir(join(root,'Departs'))).filter(x=>/^\d\d-[\w-]+\.json$/.test(x)).sort()
  .filter(x=>!selected.length||selected.includes(x.slice(0,2)));
assert.ok(files.length&&selected.every(id=>files.some(x=>x.startsWith(id+'-'))));
const captures=process.env.SPEE_QA_CAPTURE;
if(captures)await mkdir(captures,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1152,height:704},
  deviceScaleFactor:process.env.SPEE_QA_PREVIEW ? .45 : 1});
page.setDefaultTimeout(155000);
const {url,isolate,close}=await serveStandalone(file);
const errors=[];
const asset=req=>{
  if(req.method()!=='GET'||req.resourceType()!=='script')return;
  const {origin,pathname}=new URL(req.url());
  if(origin===new URL(url).origin&&/^\/Medias\/[a-z0-9.-]+-[a-f0-9]{12}-\d+\.js$/.test(pathname))return join(root,pathname);
};
page.on('pageerror',err=>errors.push(err.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,270));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url&&!asset(req))errors.push(req.url());});
const hit=k=>page.keyboard.press(k);
const wait=selector=>page.locator(selector).first().waitFor();
const resume=page.getByRole('button',{name:'Reprendre',exact:true});
const input=page.getByLabel('Fichier SPEE');
async function snapshot(id){
  if(captures)await page.screenshot({path:join(captures,id+'.png')});
}
async function check(id){
  switch(id){
    case '01':case '02':{
      await wait('[data-flank="'+(id==='01'?-1:1)+'"]');
      await wait('[data-rescue=ready]');await hit('e');await wait('[data-rescue=tow]');
      break;
    }
    case '03':
      await page.locator('[data-exo-body]').waitFor({state:'attached'});
      await wait('[data-exo-action]');await hit('7');await wait('[data-tech-panel]');
      await wait('[data-tech=drone]');await hit('6');
      await wait('[data-scout]');break;
    case '04':
      await wait('[data-local=speeder]');await hit('e');await wait('[data-cargo]');
      await hit('Space');
      await page.locator('[data-home=speeder]').getByText(/Capteur de crue/).first().waitFor();
      await page.locator('[data-cargo]').waitFor({state:'hidden'});break;
    case '05':
      await wait('[data-home-act]');await hit('e');await wait('[data-civic-inside=deep-forge]');break;
    case '06':
      await wait('[data-local=camp]');await hit('e');await wait('[data-person]');
      await hit('Escape');await wait('[data-civic-guide]');break;
    case '07':
      await page.locator('[data-deck-clinic]').first().click();await wait('[data-clinic]');
      await page.locator('[data-clinic-site=leftEye]').click();await wait('[data-reconstruct]');
      await snapshot('07-bilan');await hit('Escape');break;
    case '08':
      await hit('e');await wait('[data-vivarium]');await snapshot('08-registre');await hit('Escape');break;
    case '09':await wait('[data-salvage=signal]');break;
    default:throw Error('Exercice inconnu '+id);
  }
  await snapshot(id);
  assert.deepEqual(errors,[]);
}
try{
  await isolate(page);
  await page.route(/^https?:/,route=>{
    const path=asset(route.request());
    return path?route.fulfill({path,contentType:'text/javascript'}):route.fallback();
  });
  await page.goto(url);await wait('[data-spee=atlas]');await hit('Escape');
  if(process.env.SPEE_QA_PREVIEW){
    await page.getByText('Affichage et performances',{exact:true}).click();
    await page.locator('[data-quality=eco]').click();
  }
  for(const name of files){
    const id=name.slice(0,2);
    console.log('Import',name);
    await input.setInputFiles(join(root,'Departs',name));
    const approve=page.getByRole('button',{name:'Créer et charger la copie'});
    await approve.click();await approve.waitFor({state:'hidden'});
    await wait(['03','04','05','06','09'].includes(id)?'[data-spee=space]':'[data-spee=hangar]');
    if(await resume.isVisible())await resume.click();
    await check(id);
    console.log('Vérifié',name);
    if(!(await resume.isVisible()))await hit('Escape');
    await resume.waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log(files.length,'copies contrôlées');
}catch(error){
  if(!page.isClosed()){
    console.error((await page.locator('body').innerText()).slice(-1024));
    console.error(errors.slice(0,8));
    await snapshot('incident');
  }
  throw error;
}finally{close();await browser.close();}
