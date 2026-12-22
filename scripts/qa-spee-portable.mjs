import {serveStandalone} from './spee-qa-page.mjs';
/** Two isolated offline profiles. Transfer only the file the player downloads. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html');
const {url,isolate,close}=await serveStandalone(target);
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
});

function unpack(file){
  const archive=JSON.parse(file);
  assert.equal(archive.schema,'spee/expedition-v1');
  assert.match(archive.digest,/^[0-9a-f]{64}$/);
  const mission=JSON.parse(archive.mission),field=JSON.parse(archive.field);
  assert.equal(field.schema,'spee/earth-field-kit');
  const equipment=JSON.parse(field.payload);
  assert(Array.isArray(equipment.sites));
  assert(Array.isArray(archive.register.reports));
  assert(mission.payload&&mission.slotId);
  return {mission,equipment,register:archive.register};
}

// A copied mission gets a new slot and the local equipment revision advances.
// Compare the whole playable state, including all rooms, cargo and contracts.
function progress({mission,equipment,register}){
  const kit={...equipment};
  delete kit.revision;
  return {state:mission.payload,kit,register};
}

async function profile(name,play){
  const context=await browser.newContext({
    serviceWorkers:'block',acceptDownloads:true,viewport:{width:1240,height:760},
  });
  const page=await context.newPage();
  const errors=[];
  page.setDefaultTimeout(85000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
  page.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==url)errors.push(req.url());});
  const phase=id=>page.locator('[data-spee="'+id+'"]').waitFor();
  const button=id=>page.locator('[data-spee-action="'+id+'"]');
  const panel=page.locator('section[aria-label="Sauvegardes SPEE"]');
  const pause=async()=>{
    await page.keyboard.press('Escape');
    await panel.waitFor();
  };
  const download=async()=>{
    const [download]=await Promise.all([page.waitForEvent('download'),button('save-all').click()]);
    assert.match(download.suggestedFilename(),/^spee-expedition-.*\.json$/);
    const file=await readFile(await download.path(),'utf8');
    assert(Buffer.byteLength(file)<=1024*1024);
    return file;
  };
  const inspect=async text=>{
    const [chooser]=await Promise.all([
      page.waitForEvent('filechooser'),
      panel.getByRole('button',{name:'Importer un fichier',exact:true}).click(),
    ]);
    assert.equal(await chooser.element().getAttribute('aria-label'),'Fichier SPEE');
    await chooser.setFiles({name:'expedition.json',mimeType:'application/json',buffer:Buffer.from(text)});
  };
  try{
    await isolate(page);
    await page.goto(url,{timeout:85000});
    await phase('atlas');
    await pause();
    await page.getByText('Affichage et performances',{exact:true}).click();
    await page.locator('[data-quality="eco"]').click();
    await button('save-all').waitFor();
    console.log(name,'· atlas hors ligne');
    const result=await play({page,phase,button,panel,pause,download,inspect});
    assert.deepEqual(errors,[]);
    return result;
  }catch(e){
    console.error(name,errors.slice(0,4),(await page.locator('body').innerText()).slice(-900));
    throw e;
  }finally{await context.close();}
}

try{
  const file=await profile('A',async({page,phase,button,pause,download})=>{
    await page.keyboard.press('Escape');
    await button('register').click();
    await page.locator('[data-earth-site="1"]').click();
    await button('earth-trip').click();
    await page.locator('[data-planet-phase="flight"]').waitFor();
    await page.locator('[data-planet-action="exit"]').click();
    await phase('atlas');
    await page.selectOption('#spee-site','isles-verdant-free-v1');
    await button('interact').click();
    await phase('hangar');
    await button('equipment').click();
    await page.locator('[data-kit-tab="market"]').click();
    const row=name=>page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
    await row('Fer').getByRole('button',{name:/Céder 2/}).click();
    await row('Carbone').getByRole('button',{name:/recevoir 1/}).click();
    await page.locator('[data-kit-tab="orders"]').click();
    await page.locator('[data-kit-order="survey"]').click();
    await page.getByTestId('kit-close').click();
    await pause();
    const text=await download();
    const {mission,equipment,register}=unpack(text);
    assert.equal(mission.payload.phase,'hangar');
    assert.equal(register.trip?.id,1);
    assert.deepEqual(equipment.bag,{iron:0,quartz:1,carbon:1});
    assert.equal(equipment.market.iron,10);
    assert.equal(equipment.market.carbon,7);
    assert.equal(equipment.active,'survey');
    console.log('A · relevé actif, fer cédé, carbone acheté, contrat accepté, export',Buffer.byteLength(text),'octets');
    return text;
  });

  await profile('B',async({page,phase,button,panel,pause,download,inspect})=>{
    const source=unpack(file),initial=unpack(await download());
    assert.equal(initial.register.trip,null);
    assert.equal(initial.equipment.active,null);
    assert.notDeepEqual(initial.equipment.bag,source.equipment.bag);
    const corrupt=JSON.parse(file);
    corrupt.register.trip.id=2;
    await inspect(JSON.stringify(corrupt));
    await panel.getByRole('alert').filter({hasText:/endommagée/}).waitFor();
    assert.equal(await button('restore-all').count(),0);
    assert.deepEqual(unpack(await download()),initial);
    console.log('B · fichier altéré refusé, état inchangé');

    await inspect(file);
    await button('restore-all').waitFor();
    await panel.getByRole('button',{name:'Annuler',exact:true}).click();
    await panel.getByText('Import annulé.',{exact:true}).waitFor();
    assert.deepEqual(unpack(await download()),initial);
    console.log('B · aperçu annulé, état inchangé');

    await inspect(file);
    await panel.getByRole('button',{name:'Copier la mission seule',exact:true}).click();
    await panel.getByRole('status').filter({hasText:'Partie chargée'}).waitFor();
    const partial=unpack(await download());
    assert.deepEqual(partial.mission.payload,source.mission.payload);
    assert.deepEqual(partial.equipment,initial.equipment);
    assert.deepEqual(partial.register,initial.register);
    console.log('B · copie de la mission seule, équipement et registre locaux préservés');

    await inspect(file);
    await button('restore-all').click();
    await panel.getByRole('status').filter({hasText:'Partie chargée'}).waitFor();
    const restored=unpack(await download());
    assert.match(restored.mission.slotId,/^copy-/);
    assert.notEqual(restored.mission.slotId,partial.mission.slotId);
    assert(restored.equipment.revision>source.equipment.revision);
    assert.deepEqual(progress(restored),progress(source));
    console.log('B · copie complète réexportée, mission, inventaire, installations et registre identiques');

    // IndexedDB holds mission copies. The register and the equipment are
    // shared by all slots in this browser. Check both again after a reload.
    await page.reload({timeout:85000});
    await phase('atlas');
    await pause();
    const slots=panel.getByLabel('Partie à charger');
    await slots.selectOption(restored.mission.slotId);
    await panel.getByRole('button',{name:'Charger',exact:true}).click();
    await panel.getByRole('status').filter({hasText:'Partie chargée'}).waitFor();
    const resumed=unpack(await download());
    assert.equal(resumed.mission.slotId,restored.mission.slotId);
    assert.deepEqual(progress(resumed),progress(source));
    console.log('B · après rechargement du navigateur et sélection de la copie, progression conservée');
  });
  console.log('SPEE · transfert entre deux profils hors ligne réussi');
}finally{close();await browser.close();}
