import {serveStandalone} from './spee-qa-page.mjs';
/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-frontiers');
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
page.setDefaultTimeout(155000);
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
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
async function mission(){
  const freight=process.env.SPEE_QA_FREIGHT==='1';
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
  const root=page.locator('[data-spee]');
  const command=name=>page.locator('[data-spee-action="'+name+'"]').click();
  const wait=async selector=>{await page.locator(selector).waitFor({state:'attached'});console.log(selector);};
  const stellar=mode=>wait('[data-stellar="'+mode+'"]');
  const at=action=>page.locator('[data-station-action="'+action+'"]').click();
  const destination=page.locator('[data-spee-action="stellar-target"]');
  const local=mode=>wait('[data-exo-phase="'+mode+'"]');
  await command('carrier');await phase('space');
  await key('y');await wait('[data-directory="galaxy"]');
  await page.locator('[data-frontier-address]').fill('C0DE-2A7B-104F');
  await page.locator('[data-frontier-open]').click();await capture('01-Adresse');
  await command('interstellar');await stellar('transit');await capture('02-Transit');
  await stellar('coast');
  assert.equal(await root.getAttribute('data-system-id'),'sys-c0de2a7b104f');
  await key('e');await stellar('docked');await key('i');
  await wait('[data-station-interior]');await capture('03-Quai');
  await at('market');await wait('[data-station-near="market"]');await key('e');
  await wait('[data-station-panel="market"]');await at('sell-iron');
  if(process.env.SPEE_QA_MARKET==='1'){
    await wait('[data-exchange="28"]');await at('acquire-plate');await wait('[data-hold="1"]');
    await at('deliver-plate');await wait('[data-exchange="26"][data-hold="0"]');
    await at('acquire-cell');await wait('[data-hold="1"]');
  }
  await capture('04-Marche');
  await key('x');await at('cargo');await wait('[data-station-near="cargo"]');await key('e');
  await at('order-carbon');await wait('[data-station-cart=ready]');await capture('05-Commande');
  const leaveStation=async()=>{
    await key('x');await key('h');await wait('[data-station-near=home]');
    await key('e');await page.locator('[data-station-interior]').waitFor({state:'detached'});
    await key('e');await stellar('coast');
  };
  await at('collect');
  if(freight){
    await wait('[data-shipment=offer]');await at('seal');await wait('[data-shipment=loaded]');
    const cargo=page.locator('[data-shipment=loaded] b'),bill=await cargo.innerText();
    const units=parseInt(bill,10);
    assert.ok(units>0,bill);
    await capture('06-Scelle');await leaveStation();
    await key('y');await wait('[data-directory=galaxy]');
    const route=page.locator('[data-freight-target]'),target=await route.getAttribute('data-freight-target');
    assert.ok(target&&target!==await root.getAttribute('data-system-id'));
    await route.click();await capture('07-Destinataire');
    await command('interstellar');await stellar('transit');await stellar('coast');
    assert.equal(await root.getAttribute('data-system-id'),target);
    await key('e');await stellar('docked');await key('i');await wait('[data-station-interior]');
    await at('cargo');await wait('[data-station-near=cargo]');await key('e');
    await wait('[data-station-action=unload]');
    assert.equal(await cargo.innerText(),bill);
    await capture('08-Livraison');await at('unload');
    await wait('[data-shipment=offer]');
    assert.ok((await page.locator('[data-shipment] small').first().innerText()).includes(units+' unités reçues'));
    await capture('09-Recu');await leaveStation();
    const voucher=page.locator('[data-star-action=freight-cell]');
    await voucher.waitFor();
    assert.match(await voucher.innerText(),/\+25 % ×1$/);
    await capture('10-Bon');assert.deepEqual(errors,[]);
    console.log('SPEE 17 fret OK',target,bill);
    return;
  }
  await leaveStation();
  await destination.selectOption('sys-c0de2a7b104f-b00');
  await key('j');await stellar('jump');await stellar('coast');await capture('06-Orbite');
  await key('n');await local('approach');await capture('07-Descente');
  await local('flight');await capture('08-Surface');
  await key('e');await local('landed');await key('e');await local('foot');await capture('09-Pied');
  const voxels=!!process.env.SPEE_QA_VOXELS;
  const galleries=voxels||!!process.env.SPEE_QA_GALLERIES;
  const walk=async (key,selector)=>{
    await page.keyboard.down(key);
    try{await wait(selector);}finally{await page.keyboard.up(key);}
  };
  if(galleries){
    await wait('[data-biosphere]');
    const audit=page.getByLabel('Bilan de la biosphère');
    await audit.click();await capture('10-Biosphere');await audit.click();
    await key('b');await wait('[data-exo-galleries="1"]');await capture('11-Rampe');
    await walk('w','[data-exo-layer=tunnel] [data-exo-action=bore]:enabled');
    await capture('12-Galerie');
    if(voxels){
      await key('i');await wait('[data-exo-volume="1"]');
      await walk('w','[data-exo-penetrated=true]');
      await key('i');await wait('[data-exo-volume="2"]');await capture('12b-Cavite');
      await wait('[data-exo-action=collapse]:enabled');await key('Backspace');
    }else{
      await key('b');await wait('[data-exo-sections="2"]');
      await walk('w','[data-exo-layer=tunnel] [data-exo-action=bore]:enabled');
      await key('b');
    }
    await wait('[data-exo-blocked=true]');await capture('13-Eboulement');
  }else{
    await key('g');await wait('[data-excavations="1"]');await capture('10-Forage');
  }
  await key('Escape');
  await page.getByRole('button',{name:'Reprendre',exact:true}).waitFor();
  await page.reload();await local('foot');
  if(galleries){
    await wait('[data-exo-layer=tunnel][data-exo-blocked=true]');
    if(voxels)await wait('[data-exo-volume="2"][data-exo-penetrated=true]');
    await capture('14-Reprise');
    await walk('w','[data-exo-action=dig]:enabled');await key('g');await wait('[data-exo-blocked=false]');
    await capture('15-Deblaiement');await walk('s','[data-exo-action=interact]:enabled');
    await capture('16-Sortie');
  }else{
    await wait('[data-excavations="1"]');await capture('10-Reprise');
  }
  await key('e');await local('landed');await key('n');await local('ascent');
  await wait('[data-stellar=coast]:not([data-exo-phase])');
  await key('k');await stellar('transit');await wait('[data-craft=carrier]:not([data-stellar])');
  assert.equal(await root.getAttribute(galleries?'data-galleries':'data-excavations'),'1');
  await capture(galleries?'17-Retour':'11-Retour');
  assert.deepEqual(errors,[]);
  console.log(voxels?'SPEE 17 volumes OK':'SPEE 17 OK');
}
try{await mission();}catch(e){
  console.error(e,errors); if(!page.isClosed())console.error((await page.locator('body').innerText()).slice(-900));
  if(!page.isClosed())await capture('incident');
  throw e;
}finally{close();await browser.close();}
