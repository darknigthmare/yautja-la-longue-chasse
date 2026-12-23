import {serveStandalone} from './spee-qa-page.mjs';
/** Signals and rocks between the worlds in the standalone SPEE. Player controls only: scan, fly to the signal, answer it, then break a rock. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';

const target=resolve(process.argv[2]||'out/spee/SPEE.html'),output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-signaux');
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
const hold=async(keys,ms)=>{for(const k of keys)await page.keyboard.down(k);await page.waitForTimeout(ms);for(const k of keys)await page.keyboard.up(k);};
const hud=()=>page.evaluate(()=>{
  const e=document.querySelector('[data-rocks]'),t=document.querySelector('[data-space-mark="'+(e?.dataset.findState==='open'?'signal':'rock')+'"]:not([hidden])'),n=document.querySelector('[data-part="nose"]');
  const at=o=>o?(/translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(o.style.transform)??[]).slice(1).map(Number):null;
  return {kind:e?.dataset.find,state:e?.dataset.findState,range:Number(e?.dataset.findRange),rocks:Number(e?.dataset.rocks),aimed:e?.dataset.findAimed,tag:at(t),edge:t?.dataset.edge==='true',nose:at(n),
    note:document.querySelector('[data-find-note]')?.textContent,charge:Number(/Énergie · (\d+)/.exec(document.body.textContent)?.[1])};
});
/** Drags the view the way the mark tells, until the signal is under the nose. */
async function face(close=phone?45:18){
  const w=phone?390:1280,x0=w/2,y0=phone?330:250;
  for(let i=0;i<70;i++){
    const {tag,nose,edge}=await hud();
    if(!tag||!nose){await page.waitForTimeout(200);continue;}
    const x=tag[0]-nose[0],y=tag[1]-nose[1];
    if(process.env.SPEE_QA_TRACE)console.log(i,edge,Math.round(x),Math.round(y));
    if(!edge&&Math.hypot(x,y)<close)return true;
    const k=edge?(phone?40:110)/Math.hypot(x,y):.38;
    await page.mouse.move(x0,y0);await page.mouse.down();await page.mouse.move(x0+x*k,y0+y*k,{steps:3});await page.mouse.up();await page.waitForTimeout(260);
  }
  return false;
}
try{
  await isolate(page);await page.goto(url);await wait('[data-spee="atlas"]');
  await key('Escape');await page.getByText('Affichage et performances',{exact:true}).click();
  await page.locator('[data-quality="'+(process.env.SPEE_QA_QUALITY||'eco')+'"]').click();await key('Escape');
  await command('carrier');await wait('[data-spee="space"]');await page.waitForTimeout(900);
  await key('y');await command('interstellar');await wait('[data-stellar="coast"]',{timeout:90000});
  const select=page.locator('[data-spee-action="stellar-target"]'),worlds=await select.locator('option').evaluateAll(l=>l.map(o=>[o.value,o.textContent]));
  await key('c');await page.waitForTimeout(700);
  for(const [id] of worlds){
    if((await hud()).kind)break;
    await select.selectOption(id);await key('j');await page.waitForTimeout(1500);await wait('[data-stellar="coast"]',{timeout:60000});
    await page.waitForTimeout(6500);await key('c');await page.waitForTimeout(700);
  }
  let h=await hud();assert.ok(h.kind,'a signal is heard somewhere');console.log(h);await capture('280-signal');
  assert.ok(await face(),'the nose finds the signal');await capture('281-cap');assert.ok(!(await hud()).edge);
  const near=h.kind==='lode'?500:300,start=Date.now();
  while((h=await hud()).range>near&&(h.kind==='lode'||!await page.locator('[data-find-act]').count())&&Date.now()-start<(phone?600000:420000)){
    if(process.env.SPEE_QA_TRACE)console.log('distance',h.range);
    // The phone draws fewer frames a second here: the same push lasts longer.
    const slow=phone?2.4:1;
    if(h.range>9000)await hold(['w','ShiftLeft'],900*slow);
    else if(h.range>1500)await hold(['w'],700*slow);
    else{
      // A short push, then the ship glides in; the brakes stop it before the hull.
      await key('x');await page.waitForTimeout(500);await hold(['w'],(h.range>600?900:300)*slow);
      for(let i=0,last=h.range;i<40;i++){const {range}=await hud();if(range<=near-20||range>last+5)break;last=range;await page.waitForTimeout(150);}
      await key('x');await page.waitForTimeout(1300);
    }
    await face();
  }
  await key('x');await page.waitForTimeout(1500);h=await hud();console.log(h);await capture('282-'+h.kind);
  if(h.kind!=='lode'){
    if(phone)await page.locator('[data-find-act]').click();else await key('e');
    await page.waitForTimeout(700);await capture('283-geste');
    await wait('[data-find-state="done"],[data-find-state="erased"]',{timeout:30000});await page.waitForTimeout(300);h=await hud();console.log(h.note);await capture('284-reponse');
    if(h.kind==='wreck'){await face();await hold(['r'],1200);await capture('285-tir');for(let i=0;i<20&&(await hud()).state!=='erased';i++)await hold(['r'],900);await capture('286-efface');assert.equal((await hud()).state,'erased');}
  }
  const belt=worlds.find(([,t])=>/ceinture|champ|amas/i.test(t))?.[0];console.log('ceinture',belt);
  if(belt){await page.waitForTimeout(6500);await select.selectOption(belt);await key('j');await page.waitForTimeout(1500);await wait('[data-stellar="coast"]',{timeout:60000});}
  let broken='';
  for(let i=0;i<60&&!broken;i++){
    h=await hud();
    if(!h.rocks){await hold(['w','ShiftLeft'],1200);continue;}
    if(i<2)await capture('287-roches');
    if(h.aimed){await page.keyboard.down('r');await page.waitForTimeout(500);await capture('288-mine');await page.waitForTimeout(1600);await page.keyboard.up('r');h=await hud();if(/Énergie|\+\d|brisée/.test(h.note??''))broken=h.note;}
    else{
      // The mark tells where the closest rock is.
      await face(phone?14:7);await page.waitForTimeout(400);
    }
  }
  console.log('roche',broken);assert.ok(broken,'a rock is broken');await capture('289-gain');
  assert.deepEqual(errors,[]);console.log('SPEE SIGNAUX OK');
}catch(e){console.error(errors,(await page.locator('body').innerText()).slice(-700));await capture('incident');process.exitCode=1;console.error(e);}
finally{close();await browser.close();}
