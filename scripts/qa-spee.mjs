/** Real menu, real controls, no patches to the physics clock or save data.
 * Use a local test server with SPEE enabled. Each run has its own profile.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const url=process.env.SPEE_QA_URL || 'http://localhost:3000';
const output=process.env.SPEE_QA_CAPTURE;
if(output) await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});

async function play(width,height,mobile) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    if(!response.url().includes('/game/spee/')) return;
    console.log('SPEE HTTP',response.status(),new URL(response.url()).pathname);
    if(!response.ok()&&response.status()!==304) errors.push([response.status(),response.url()]);
  });
  const capture=async name=>{
    console.log(width,name);
    if(output) await page.screenshot({path:join(output,width+'-'+name+'.png')});
  };
  const button=page.locator('[data-menu-action="spee"]');
  const phase=async name=>page.locator('[data-spee="'+name+'"]').waitFor();
  const key=name=>page.keyboard.press(name);
  const action=()=>page.locator('[data-spee-action="interact"]').click();
  const storage=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
    .filter(([k])=>/save|campaign|isles|clan-war|the-pit/i.test(k))));
  async function enter() {
    await page.locator('[data-menu-section="modes"], [data-menu-action="spee"]').first().waitFor();
    if(!await button.count()) await page.locator('[data-menu-section="modes"]').click();
    await button.click();
    await phase('atlas');
    await page.waitForFunction(()=>!document.body.innerText.includes('Chargement des cartes NASA'));
    assert.equal(await page.getByText(/Carte orbitale indisponible|Catalogue stellaire indisponible/).count(),0);
  }
  async function walkUntil(text,jump=false) {
    await page.keyboard.down('w');
    try {
      if(jump) {
        await page.getByText('Saute ou contourne').waitFor();
        // Wait at the face of the obstacle. Staying on it makes the jump
        // reproducible even on a renderer that runs below real time.
        await page.waitForTimeout(1400);
        await key('Space');
      }
      await page.getByText(text).waitFor();
    } finally {await page.keyboard.up('w');}
  }
  try {
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await enter();
    const before=await storage();
    await capture('atlas');
    const activate=async locator=>mobile?locator.tap():locator.click();
    await activate(page.locator('[data-spee-action="planet"]'));
    await phase('planet');
    await page.locator('[data-planet-phase="flight"]').waitFor();
    await activate(page.locator('[data-planet-action="chart"]'));
    await page.getByTestId('planet-chart').waitFor();
    await activate(page.getByRole('button',{name:'Himalaya'}));
    assert.match(await page.getByTestId('planet-chart-summary').innerText(),/Terre/);
    await capture('plan-de-vol');
    await activate(page.getByTestId('planet-chart-close'));
    await activate(page.locator('[data-planet-action="exit"]'));
    await phase('atlas');
    assert.deepEqual(await storage(),before);
    if(!mobile) {
      for(const id of ['cap-d-ail','roquebrune','baltimore','new-york','singapore','vaduz','monaco']){
        await page.selectOption('#spee-site',id);
        await page.locator('[data-spee-pad="safe"]').waitFor();
        assert.equal(await page.inputValue('#spee-site'),id);
        await page.getByLabel('Zoom du plan OSM').click();
        await page.getByLabel('Zoom du plan OSM').click();
        if(id==='vaduz'){
          await page.getByText('Copernicus GLO-30').waitFor();
          await capture('vaduz');
        }
        await page.getByLabel('Zoom du plan OSM').click();
      }
    }
    await page.getByLabel('Saisir des coordonnées').click();
    await page.getByLabel('Latitude',{exact:true}).fill('48.85661');
    await page.getByLabel('Longitude',{exact:true}).fill('2.35222');
    await page.getByText('Viser',{exact:true}).click();
    await page.getByText('Choisir ce point').click();
    assert.equal(await page.inputValue('#spee-site'),'wgs84@48.85661,2.35222');
    await page.selectOption('#spee-site','isles-verdant-free-v1');
    if(mobile) {
      await page.locator('[data-spee-action="interact"]').tap();
      await phase('hangar');await capture('hangar');
      await page.getByLabel('Pause',{exact:true}).tap();
    } else {
      await action();await phase('hangar');await capture('hangar');
      await walkUntil('Prendre les commandes');await key('e');await phase('cockpit');
      await action();await phase('orbit');await action();await phase('descent');await key('f');
      await phase('flight');await capture('flight');
      await key('e');await phase('landed');await action();await phase('foot');
      await walkUntil('Observer la faune',true);
      await key('t');await capture('thermal');
      await action();await page.getByText('Observation enregistrée').waitFor();
      await key('Escape');await page.getByRole('dialog').waitFor();await capture('pause');
      await page.reload({waitUntil:'domcontentloaded'});await enter();await action();await phase('foot');
      await page.getByText('Observation enregistrée').waitFor();
      await key('t');await key('b');
      await walkUntil('Remonter à bord',true);await key('e');await phase('landed');
      await action();await phase('ascent');await key('f');await phase('orbit');
      await action();await phase('docking');await phase('hangar');
      await walkUntil('Déposer le rapport');await key('e');
      await page.getByText('Rapports déposés · 1').waitFor();
      await capture('rapport');await key('Escape');
    }
    await page.getByText('Retour au menu',{exact:true}).click();
    await button.waitFor();
    assert.deepEqual(await storage(),before);
    assert.deepEqual(errors,[]);
  } catch(error) {
    await capture('erreur');
    console.error((await page.locator('body').innerText()).slice(-500));
    throw error;
  } finally {await page.close();}
}

try {
  await play(390,844,true);
  await play(1280,720,false);
} finally {await browser.close();}
