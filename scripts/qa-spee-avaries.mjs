import {serveStandalone} from './spee-qa-page.mjs';
/** Damage and repair of the ship in the standalone SPEE. The first state is written before the page opens; everything after it
 * is done with the controls of the player: fly wounded, mend at rest, take hits in a duel, finish the work at a quay. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html'),output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-avaries');
await mkdir(output,{recursive:true});
const phone=!!process.env.SPEE_QA_PORTRAIT;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({serviceWorkers:'block',viewport:phone?{width:390,height:844}:{width:1280,height:720},hasTouch:phone,isMobile:phone});
const {url,isolate,close}=await serveStandalone(target),errors=[];
page.setDefaultTimeout(60000);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
const suffix=phone?'-tactile':'';
const capture=async name=>{await page.screenshot({path:join(output,name+suffix+'.jpg'),quality:86});console.log(name);};
const wait=(s,o)=>page.locator(s).first().waitFor(o),key=k=>page.keyboard.press(k);
const command=name=>page.locator('[data-spee-action="'+name+'"]').click();
const parts=()=>page.evaluate(()=>Object.fromEntries((document.querySelector('[data-damage]')?.dataset.damage??'').split(' ').filter(Boolean).map(p=>p.split(':'))));
const speed=async()=>Number((await page.locator('[data-space-speed]').innerText()).replace(/\s| /g,'').match(/^\d+/)?.[0]);
const hull={port:10,starboard:100,keel:45,gunPort:15,gunStarboard:80,shield:50,eyes:100};
try{
  await isolate(page);
  await page.addInitScript(([hull])=>{
    if(localStorage.getItem('spee.star.damage'))return;
    localStorage.setItem('spee.star.damage',JSON.stringify({version:1,ships:{'classic-predator-spaceship':hull}}));
    localStorage.setItem('spee.exo.gear',JSON.stringify({version:1,bag:{metal:2,crystal:0,resin:1},gear:[],taken:[]}));
  },[hull]);
  await page.goto(url);await wait('[data-spee="atlas"]');
  await key('Escape');await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="'+(process.env.SPEE_QA_QUALITY||'eco')+'"]').click();await key('Escape');
  // On foot to the ramp, then the launch: the shuttle is the ship that the pilot chose.
  await command('free');await wait('[data-spee="hangar"]');await page.keyboard.down('w');
  try{await page.getByText('Prendre les commandes').waitFor();}finally{await page.keyboard.up('w');}
  await key('e');await wait('[data-spee="cockpit"]');await key('e');await wait('[data-spee="space"][data-craft="skiff"]',{timeout:90000});await page.waitForTimeout(900);
  await key('y');await command('interstellar');await wait('[data-stellar="coast"]',{timeout:90000});await page.waitForTimeout(900);
  console.log(await parts());await capture('300-avaries');
  assert.deepEqual(await parts(),{port:'out',keel:'damaged',gunPort:'out',gunStarboard:'marked',shield:'damaged'});
  const select=page.locator('[data-spee-action="stellar-target"]'),worlds=await select.locator('option').evaluateAll(l=>l.map(o=>o.value));
  const jump=async id=>{
    await page.waitForFunction(()=>Number(/Énergie · (\d+)/.exec(document.body.textContent)?.[1])>45,null,{timeout:90000});
    await select.selectOption(id);await key('j');await page.waitForTimeout(1500);await wait('[data-stellar="coast"]',{timeout:60000});await page.waitForTimeout(500);
  };
  await jump(worlds[0]);
  await page.keyboard.down('ArrowUp');await page.waitForTimeout(1400);await page.keyboard.up('ArrowUp');
  await page.keyboard.down('w');await page.waitForTimeout(6000);const slow=await speed();await capture('301-boiteux');
  // Under thrust the ship refuses the work.
  await key('o');await page.waitForTimeout(500);assert.equal(await page.locator('[data-damage-work]').count(),0);assert.match(await page.locator('[data-duel-note]').innerText(),/Arrêtez/);
  await page.keyboard.up('w');console.log('vitesse',slow);assert.ok(slow>200&&slow<300,'the wounded ship is slower: '+slow);
  await key('x');await page.waitForTimeout(3000);
  if(phone)await page.locator('[data-damage-act]').click();else await key('o');
  await wait('[data-damage-work]');await page.waitForTimeout(1200);await capture('302-soudure');
  await page.waitForFunction(()=>!/port:out/.test(document.querySelector('[data-damage]').dataset.damage.split(' ')[0]+' '+document.querySelector('[data-damage]').dataset.damage.replace(/gunPort:out/,'')),null,{timeout:40000});
  console.log(await parts());await capture('303-remis');assert.equal((await parts()).port,'marked');
  // The call waits for the notes of the arrival to fade.
  const met=()=>page.locator('[data-duel-foe]').waitFor({timeout:9000}).then(()=>true,()=>false);
  for(const id of worlds){await jump(id);if(await met())break;}
  assert.ok(await page.locator('[data-duel-foe]').count(),'someone waits in this system');
  const before=JSON.stringify(await parts());
  await page.locator('[data-duel-action="challenge"]').click();await wait('[data-duel-mode]');
  for(let i=0;i<220&&JSON.stringify(await parts())===before&&await page.locator('[data-duel-mode]').count();i++)await page.waitForTimeout(400);
  await capture('304-touche');console.log(await parts());assert.notEqual(JSON.stringify(await parts()),before,'a hit through the shield wounds the ship');
  await page.locator('[data-duel-action="flee"]').click();await page.waitForTimeout(6000);
  // The station is the last place of the list; the shuttle berths there and the workshop finishes the work.
  await jump(worlds.at(-1));const berth=page.getByRole('button',{name:/Amarrer/});
  for(let i=0;i<40&&!await berth.count();i++){await page.keyboard.down('w');await page.waitForTimeout(350);await page.keyboard.up('w');await page.waitForTimeout(500);}
  await berth.click();await wait('[data-damage-act]');await page.waitForTimeout(1500);await capture('305-quai');
  await page.locator('[data-damage-act]').click();await wait('[data-damage-work]');await page.waitForTimeout(500);await capture('306-atelier');
  await page.waitForFunction(()=>!/:(out|damaged)/.test(document.querySelector('[data-damage]')?.dataset.damage??''),null,{timeout:30000});
  await page.waitForTimeout(600);await capture('307-repare');console.log(await parts());
  assert.deepEqual(errors,[]);console.log('SPEE AVARIES OK');
}catch(e){console.error(errors,(await page.locator('body').innerText()).slice(-700));await capture('incident');process.exitCode=1;console.error(e);}
finally{close();await browser.close();}
