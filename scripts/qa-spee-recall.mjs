/** Offline, standalone SPEE. Use only visible player controls and the HUD. */
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const html=await readFile(target);
const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-recall');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});
const width=Number(process.env.SPEE_QA_WIDTH||1152);
const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width,height:Math.round(width*.625)}});
const url='http://localhost/SPEE.html';
const errors=[];
page.setDefaultTimeout(180000);
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,320));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
const key=k=>page.keyboard.press(k);
const phase=async name=>{
  await page.locator('[data-spee="'+name+'"]').waitFor();
  console.log(name);
};
const action=name=>page.locator('[data-planet-action="'+name+'"]');
const flight=page.locator('[data-planet-phase="flight"]');
const foot=page.locator('[data-planet-phase="foot"]');
const position=page.locator('[data-planet-position]');
const capture=async name=>{
  const collisions=await page.locator('[data-planet-action]:visible').evaluateAll(buttons=>{
    const rects=buttons.map(button=>button.getBoundingClientRect());
    return buttons.flatMap((button,i)=>buttons.slice(i+1).flatMap((other,j)=>{
      const a=rects[i],b=rects[i+1+j];
      return Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1
        ?[button.dataset.planetAction+' / '+other.dataset.planetAction]:[];
    }));
  });
  assert.deepEqual(collisions,[],name+' · superposition des commandes '+collisions.join(', '));
  await page.screenshot({path:join(output,name+'.png')});
  console.log(name);
};
const op=name=>page.locator('[data-operation="'+name+'"]');
const recall=name=>page.locator('[data-recall="'+name+'"]');
const clock=page.locator('meter[aria-label="Rappel de la navette"]');
const progress=()=>clock.evaluate(el=>el.value);
const pause=page.getByRole('dialog',{name:'Vol planétaire en pause'});
try{
  await page.route(url,r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
  await page.goto(url);await phase('atlas');
  await key('Escape');
  await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="eco"]').click();
  await key('Escape');
  await page.locator('[data-spee-action="planet"]').click();
  await phase('planet');await flight.waitFor();
  await key('j');
  await key('f');await key('f');
  await key('o');

  await op('survey').waitFor({timeout:300000});await foot.waitFor();
  await key('o');await op('walk').waitFor();await op('survey').waitFor();
  assert.match(await action('operation').innerText(),/Faire le relevé/);
  await key('b');
  const post=await position.innerText();
  assert.ok(await action('recall').isEnabled());
  await capture('01-Poste');
  await key('h');
  await recall('launch').waitFor();
  assert.equal(await action('interact').count(),0);
  assert.equal(await action('operation').count(),0);
  await capture('02-Decollage');
  await recall('lower').waitFor();
  await capture('03-Cable');
  await recall('hoist').waitFor();
  await key('x');
  await recall('abort').waitFor();
  assert.ok(await action('recall').isDisabled());
  await capture('04-Annulation');
  await recall('returning').waitFor();
  await recall('idle').waitFor();
  assert.equal(await position.innerText(),post);
  assert.ok(await action('recall').isEnabled());
  await op('survey').waitFor();
  await capture('05-Retour');
  // Slow the second run down to leave time to pause under load.
  await key('f');
  await key('o');
  await key('h');
  await op('return').waitFor();
  await recall('inbound').waitFor();
  const pickup=await position.innerText();
  // On foot the display reports MSL. In flight it reports terrain clearance.
  const altitude=page.locator('[data-planet-altitude]');
  const ground=Number.parseInt((await altitude.innerText()).replace(/\s/g,''),10);
  assert.ok(ground>=0&&ground<100);
  console.log('approche à',pickup);
  await recall('hoist').waitFor();
  const before=await progress();
  await key('Escape');await pause.waitFor();
  console.log('signet au treuil',Math.round(before*100)+' %');
  await page.reload();await phase('atlas');
  await page.locator('[data-spee-action="planet"]').click();
  await page.locator('[data-spee-action="planet-resume"]').click();
  // Capture an atomic HUD reading. On a slow software renderer, a single
  // screenshot may span the remaining hoist and the transfer to the cockpit.
  const resumed=await page.waitForFunction(()=>{
    const hud=document.querySelector('[data-recall="hoist"]');
    const meter=hud?.querySelector('meter[aria-label="Rappel de la navette"]');
    if(meter)return {progress:meter.value,position:hud.querySelector('[data-planet-position]').innerText};
  },undefined,{timeout:45000});
  const after=await resumed.jsonValue();
  assert.ok(after.progress>=before);
  assert.equal(after.position,pickup);
  console.log('reprise au treuil',Math.round(after.progress*100)+' %');
  await capture('06-Reprise');
  if(await recall('hoist').count())await capture('07-Treuil');
  await op('ascent').waitFor();
  await key('f');await key('f');await key('f');
  await capture('08-Remontee');
  await op('complete').waitFor({timeout:300000});
  const clearance=Number(await altitude.getAttribute('data-planet-altitude'));
  assert.ok(Math.abs(clearance+ground-408000)<=1);
  console.log('hauteur sol',clearance,'m + terrain',ground,'m');
  await capture('09-Orbite');
  await action('journal').click();
  await page.locator('[data-record="survey"]').waitFor();
  assert.equal(await page.locator('[data-record]').count(),1);
  await capture('10-Rapport');
  assert.deepEqual(errors,[]);
  console.log('Rappel, annulation au treuil, reprise, ascension à 408 km et relevé vérifiés hors ligne.');
} catch(e) {
  console.error(errors,(await page.locator('body').innerText()).slice(-900));
  await capture('Incident').catch(()=>{});
  throw e;
} finally {await browser.close();}
