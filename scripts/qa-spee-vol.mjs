import {serveStandalone} from './spee-qa-page.mjs';
/** Flight between worlds in the standalone SPEE: reticle, speeds, scan, great drive, arrival. Player controls only. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html'),output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-vol');
await mkdir(output,{recursive:true});
const phone=!!process.env.SPEE_QA_PORTRAIT;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({serviceWorkers:'block',viewport:phone?{width:390,height:844}:{width:1280,height:720}});
const {url,isolate,close}=await serveStandalone(target),errors=[];
page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
const suffix=(phone?'-tactile':'')+(process.env.SPEE_QA_VIEW==='cockpit'?'-cockpit':'');
const capture=async name=>{await page.screenshot({path:join(output,name+suffix+'.jpg'),quality:86});console.log(name);};
const wait=(s,o)=>page.locator(s).first().waitFor(o),key=k=>page.keyboard.press(k);
const command=name=>page.locator('[data-spee-action="'+name+'"]').click();
const hold=async(keys,ms)=>{for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(k);};
const speed=async()=>(await page.locator('[data-space-speed]').innerText()).replace(/\s/g,' ');
const aimed=page.locator('[data-space-mark][data-state="aimed"]:not([hidden])');
/** Turns with the arrows until the named world is under the nose. */
async function aim(id,tries=90){
  for(let i=0;i<tries;i++){
    if(await page.locator('[data-space-mark="'+id+'"][data-state="aimed"]:not([hidden])').count())return true;
    const b=await page.evaluate(()=>{const a=document.querySelector('[data-spee] span[style*="rotate"]')?.parentElement;return {turn:Number(/rotate\(([-\d.e]+)rad/.exec(a?.innerHTML??'')?.[1]??0),pitch:Number(/(-?\d+)°/.exec(a?.textContent??'')?.[1]??0)*Math.PI/180};});
    if(process.env.SPEE_QA_TRACE)console.log(i,b);
    const yaw=Math.abs(b.turn)>.03,k=yaw?(b.turn>0?'ArrowRight':'ArrowLeft'):(b.pitch>0?'ArrowUp':'ArrowDown'),a=Math.abs(yaw?b.turn:b.pitch);
    await hold([k],Math.min(1100,Math.max(40,a*420)));
  }
  return false;
}
try{
  await isolate(page);await page.goto(url);await wait('[data-spee="atlas"]');
  await key('Escape');await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="'+(process.env.SPEE_QA_QUALITY||'eco')+'"]').click();await key('Escape');
  await command('carrier');await wait('[data-spee="space"]');await page.waitForTimeout(900);
  await capture('260-orbite');
  if(process.env.SPEE_QA_SOLEIL){
    // From the solar system: a star of the measured sky is aimed at, then reached.
    await key('k');await wait('[data-voyage]');await page.waitForTimeout(2500);
    const far=page.locator('[data-far-star]');
    for(let i=0;i<60&&!await far.count();i++)await hold([i%9===8?'ArrowUp':'ArrowRight'],130);
    await key('c');await page.waitForTimeout(700);await capture('270-soleil-visee');
    const name=(await far.innerText()).replace(/^T?\s*Vers /,'').split(' · ')[0];console.log(name);
    await key('t');await wait('[data-stellar="transit"]');await page.waitForTimeout(1500);await capture('271-soleil-transit');
    await wait('[data-stellar="coast"]',{timeout:110000});await page.waitForTimeout(500);await capture('272-soleil-arrivee');
    assert.ok((await page.locator('body').innerText()).toLowerCase().includes(name.split(' ')[0].toLowerCase()));
    assert.deepEqual(errors,[]);console.log('SPEE VOL OK');await browser.close();close();process.exit(0);
  }
  await key('y');await command('interstellar');await wait('[data-stellar="coast"]',{timeout:90000});
  const select=page.locator('[data-spee-action="stellar-target"]');
  if(process.env.SPEE_QA_VIEW==='cockpit')await key('v');
  const before=await select.innerText();assert.match(before,/inconnue/,'unknown worlds have no name');
  const goal=await select.locator('option').evaluateAll(l=>l.map(o=>[o.value,o.textContent]).find(o=>/Planète inconnue/.test(o[1]))[0]);
  await select.selectOption(goal);
  assert.ok(await aim(goal),'the nose finds '+goal);
  await page.locator('[data-flight-units="si"]').waitFor();
  assert.match(await speed(),/m\/s$/);
  await page.locator('[data-flight-units="si"]').click();
  await page.locator('[data-flight-units="clan"]').waitFor();
  assert.match(await aimed.innerText(),/inconnue[\s\S]*(u|ks|Mks)/);await capture('261-inconnue');
  await hold(['w'],4200);console.log(await speed());assert.match(await speed(),/^3\d\d u\/s$/);await capture('262-croisiere');
  await page.keyboard.down('Shift');await page.waitForTimeout(5200);const fast=await speed();await capture('263-acceleration');await page.keyboard.up('Shift');
  console.log(fast);assert.match(fast,/^2 [56]\d\d u\/s$/);
  await key('c');await page.waitForTimeout(500);await capture('264-onde');
  await page.waitForTimeout(1600);await capture('265-noms');
  assert.doesNotMatch(await aimed.innerText(),/inconnue/);
  await page.keyboard.press('Space');await wait('[data-stellar="boost"]');await page.waitForTimeout(1500);await capture('266-elan');
  await page.waitForTimeout(3500);await capture('267-hyperespace');console.log(await speed(),(await aimed.count())&&await aimed.innerText());
  await wait('[data-stellar="coast"]',{timeout:110000});await page.waitForTimeout(300);
  await capture('268-arrivee');console.log(await page.locator('[role=status]').allInnerTexts());
  assert.equal(await select.inputValue(),goal);
  assert.deepEqual(errors,[]);console.log('SPEE VOL OK');
}catch(e){console.error(errors,(await page.locator('body').innerText()).slice(-700));await capture('incident');process.exitCode=1;console.error(e);}
finally{close();await browser.close();}
