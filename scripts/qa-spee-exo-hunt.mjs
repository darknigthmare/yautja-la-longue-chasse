/** SPEE « Premier sang » in Chromium, real mode, keyboard, mouse and touch.
 * Usage: SPEE_QA_CHROMIUM_PATH=… node scripts/qa-spee-exo-hunt.mjs [scene…]
 * Every scene is independent: descent (a genuine trip) or a staged encounter. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const output=resolve(process.env.SPEE_QA_CAPTURE||'work/spee-premier-sang');
await mkdir(output,{recursive:true});
const {outputFiles}=await build({entryPoints:['tests/browser/spee-exo-hunt.fixture.tsx'],bundle:true,write:false,outdir:'x',
  // Class names stay readable: the overlap check looks blocks up by name.
  jsx:'automatic',minifySyntax:true,minifyWhitespace:true,target:'es2022',define:{'process.env.NODE_ENV':'"production"'}});
const js=outputFiles.find(f=>f.path.endsWith('.js')).contents,css=outputFiles.find(f=>f.path.endsWith('.css')).contents;
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>body{margin:0;background:#020911}</style><div id="game"></div><script src="/app.js"></script>';
const types={'.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const server=createServer(async (req,res)=>{
  const path=new URL(req.url,'http://x').pathname;
  const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
  if(path==='/')return send('text/html;charset=utf-8',html);
  if(path==='/app.js')return send('text/javascript;charset=utf-8',js);
  if(path==='/app.css')return send('text/css;charset=utf-8',css);
  try{
    if(!/^\/game\/(spee|models|the-pit\/campaign-rivals)\//.test(path)||path.includes('..'))throw 0;
    send(types[extname(path)]??'application/octet-stream',await readFile(join('public',path)));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const report={},errors=[],pages=new Map();

async function open(name,{size:full=[1280,720],touch=false,reduced=false,preview=!touch&&full[0]>1000}={}){
  // Play in a small window, photograph in the real one: three times faster here.
  let size=preview?[640,360]:full;
  const context=await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:touch,isMobile:touch,
    reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(Number(process.env.SPEE_QA_TIMEOUT)||20000);pages.set(name,page);
  page.on('pageerror',e=>errors.push(name+' · '+e.message));
  page.on('response',r=>{if(r.status()===404)console.log('404',new URL(r.url()).pathname);});
  page.on('console',m=>{if(m.type()==='error')errors.push(name+' · '+m.text().slice(0,300));});
  // Hold the game on the exact frame that a selector first matches.
  await page.addInitScript(()=>{
    // Counts the sounds that start, and reads the level that reaches the speakers.
    let voices=0,peak=0;const start=AudioScheduledSourceNode.prototype.start,connect=AudioNode.prototype.connect;
    AudioScheduledSourceNode.prototype.start=function(...a){voices++;return start.apply(this,a);};
    AudioNode.prototype.connect=function(to,...a){
      if(to instanceof AudioDestinationNode){const ear=this.context.createAnalyser(),b=new Float32Array(ear.fftSize);connect.call(this,ear);setInterval(()=>{ear.getFloatTimeDomainData(b);for(const x of b)peak=Math.max(peak,Math.abs(x));},20);}
      return connect.call(this,to,...a);
    };
    window.speeSound=()=>({voices,peak});
    const raf=window.requestAnimationFrame.bind(window),queue=[];let held=false,until=null,real=0,game=0;
    // Software WebGL may draw five frames a second. The game never sees a step above
    // 50 ms, so a slow machine plays in slow motion instead of skipping gestures.
    window.speeTime=()=>game;
    window.requestAnimationFrame=f=>raf(now=>{
      if(now!==real){if(!held||!window.speeStill)game+=Math.min(50,now-real);real=now;}
      const t=game;
      if(!held&&until&&document.querySelector(until)){held=true;until=null;}
      if(held)queue.push(f);else f(t);
    });
    window.speeHold=selector=>{until=selector;if(selector===null){held=false;for(const f of queue.splice(0))window.requestAnimationFrame(f);}};
    window.speeHeld=()=>held;
    window.speeFreeze=()=>{held=true;};
    /** While frozen, lets a few milliseconds of the game pass. */
    window.speeStep=ms=>new Promise(done=>raf(()=>{game+=ms;for(const f of queue.splice(0))f(game);done();}));
    window.speeRedraw=()=>new Promise(done=>raf(()=>{for(const f of queue.splice(0))f(game);done();}));
  });
  await page.goto(url);
  const hud=()=>page.evaluate(()=>({...document.querySelector('[data-hunt-health]')?.dataset}));
  const key=k=>page.keyboard.press(k);
  const pause=async ms=>{
    const from=await page.evaluate(()=>window.speeTime());
    await page.waitForFunction(t=>window.speeTime()>=t,from+ms,{polling:30});
  };
  const resize=async wanted=>{
    size=wanted;await page.setViewportSize({width:size[0],height:size[1]});
    for(let i=0;i<3;i++)await page.evaluate(()=>window.speeRedraw());
  };
  /** Freeze time, open the real window, look, then go back to playing. */
  const framed=async look=>{
    const held=await page.evaluate(()=>{const h=window.speeHeld();window.speeFreeze();return h;});
    if(preview)await resize(full);else await page.evaluate(()=>window.speeRedraw());
    const seen=await look();
    if(preview)await resize([640,360]);
    if(!held)await page.evaluate(()=>window.speeHold(null));
    return seen;
  };
  const shot=label=>framed(async ()=>{
    await page.screenshot({path:join(output,label+'.jpg'),type:'jpeg',quality:84});console.log(label);
  });
  const at=async (selector,label)=>{
    await page.evaluate(s=>window.speeHold(s),selector);
    await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    if(label)await shot(label);
    await page.evaluate(()=>window.speeHold(null));
  };
  /** Drag the view by an angle, like a player. */
  const turn=async (yaw,pitch=0,from=.45)=>{
    const [w,h]=size,scale=Math.max(360,h)/Math.PI,x=w*.5,y=h*from,most=w*.42;
    const strokes=Math.max(1,Math.ceil(Math.abs(yaw*scale)/most));
    for(let i=0;i<strokes;i++){
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x+yaw*scale/strokes,y-pitch*scale/strokes);await page.mouse.up();
    }
  };
  /** Freeze on a threat, turn to it while frozen, then photograph it under the reticle. */
  const meet=async (threat,label)=>{
    await page.evaluate(s=>window.speeHold(s),'[data-mode='+threat+']');
    await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    await face();
    await page.evaluate(()=>{window.speeHold(null);window.speeHold('[data-hunt-mode]');});
    await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    if(label)await shot(label);
  };
  const go=()=>page.evaluate(()=>window.speeHold(null));
  const face=async ()=>{
    const bearing=await page.evaluate(()=>{
      const all=[...document.querySelectorAll('[data-bearing]')].sort((a,b)=>a.dataset.range-b.dataset.range);
      return all.length?Number(all[0].dataset.bearing):null;
    });
    if(bearing!==null&&Math.abs(bearing)>.03)await turn(bearing);
    return bearing;
  };
  const mount=async ()=>{
    await page.evaluate(()=>window.speeMount());
    await page.waitForFunction(()=>document.querySelector('[data-hunt-health]')||
      [...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
    const resume=page.getByRole('button',{name:'Reprendre',exact:true});
    if(await resume.count())await resume.click();
    await page.locator('[data-hunt-health]').waitFor({state:'attached'});
  };
  // Timed fights run on the light tier: software rendering must not decide them.
  const start=async stage=>{await page.evaluate(s=>window.speeStage(s),{quality:process.env.SPEE_QA_QUALITY||'eco',...stage});await mount();};
  const save=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.hunt')));
  /** Freeze a gesture that lasts a tenth of a second. */
  const gesture=async (press,name,label)=>{
    await page.evaluate(s=>window.speeHold(s),'[data-hunt-gesture='+name+']');
    await key(press);
    await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    await shot(label);await go();
  };
  /** Walk with W towards a point, steering on the coordinates shown by the HUD. */
  const walkTo=async p=>{
    for(let i=0;i<60;i++){
      const e=await page.evaluate(()=>{const d=document.querySelector('[data-exo-lat]').dataset;return {lat:+d.exoLat,lon:+d.exoLon,heading:+d.exoHeading};});
      if(await page.locator('[data-hunt-take]').count())return;
      const north=p.lat-e.lat,east=(p.lon-e.lon)*Math.cos(e.lat*Math.PI/180);
      const a=Math.atan2(east,north)-e.heading;await turn(Math.atan2(Math.sin(a),Math.cos(a)));
      await page.keyboard.down('w');await pause(180);await page.keyboard.up('w');await pause(110);
    }
    throw Error('Corps hors d’atteinte');
  };
  /** Interface blocks that collide or leave the screen. */
  const overlaps=()=>framed(()=>page.evaluate(()=>{
    const names=['vitals','card','centre','touch','other','keys','mission','telemetry','actions','pad','hound'],out=[];
    const boxes=names.flatMap(n=>[...document.querySelectorAll('[class*='+n+']')].filter(e=>e.children.length&&e.getClientRects().length)
      .slice(0,1).map(e=>({n,r:e.getBoundingClientRect()}))).filter(b=>b.r.width>2&&b.r.height>2);
    if(boxes.length<4)out.push('blocs introuvables : '+boxes.map(b=>b.n));
    boxes.forEach((a,i)=>{
      if(a.r.left<-1||a.r.right>innerWidth+1||a.r.top<-1||a.r.bottom>innerHeight+1)out.push(a.n+' hors écran');
      for(const b of boxes.slice(i+1))if(a.r.left<b.r.right-2&&b.r.left<a.r.right-2&&a.r.top<b.r.bottom-2&&b.r.top<a.r.bottom-2)out.push(a.n+'×'+b.n);
    });
    return out;
  }));
  return {page,context,hud,key,shot,at,turn,face,start,mount,save,gesture,walkTo,overlaps,meet,go,pause};
}
/** In flight the hunt HUD is absent: wait for the surface readout instead. */
const skyStart=g=>async stage=>{
  await g.page.evaluate(s=>window.speeStage(s),stage);await g.page.evaluate(()=>window.speeMount());
  await g.page.waitForFunction(()=>document.querySelector('[data-exo-phase]')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
  const resume=g.page.getByRole('button',{name:'Reprendre',exact:true});
  if(await resume.count())await resume.click();
  await g.page.locator('[data-exo-phase]').waitFor({state:'attached'});
};
const home={system:'sys-c0de2a7b104f',lat:12,lon:Number(process.env.SPEE_QA_LON??-50)};
const stalker=(distance,bearing=0)=>({niche:'stalker',distance,bearing,heading:Math.PI});
/** Strike until the prey falls. Aim comes from the threat markers, as on screen. */
/** Reads and plays the fight with a banished hunter as a player would: from the card and the axis. */
function banned(g){
  const {page}=g;
  const read=()=>page.evaluate(()=>{const d=document.querySelector('[data-banned]')?.dataset;return d?{mode:d.banned,oath:d.bannedOath,hp:+(d.bannedHp??1),distance:+(d.bannedDistance??0),turn:+(d.bannedTurn??0)}:{mode:'none',hp:1,distance:0,turn:0};});
  const face=async()=>{const s=await read();if(Math.abs(s.turn)>.04)await g.turn(s.turn,0,.5);return s;};
  const walk=async(key,ms)=>{await page.keyboard.down(key);await g.pause(ms);await page.keyboard.up(key);};
  return {read,face,
    async when(mode,then){const end=Date.now()+90000;while(Date.now()<end){const s=await face();if(s.mode===mode){await then?.();return;}await g.pause(60);}throw Error('jamais '+mode);},
    async reach(){for(let i=0;i<40&&!await page.locator('[data-banned-gather]').isVisible();i++){await face();await walk('w',260);}},
    async fight({until,strike=true}){
      const end=Date.now()+150000;let s=await read();
      while(Date.now()<end){
        s=await face();if(await until(s))return s;
        if(s.mode==='none')throw Error('le banni a disparu');
        if(s.mode==='down')return s;
        if(!strike){await g.pause(80);continue;}
        if(await page.evaluate(()=>+(document.querySelector('[data-hunt-health]')?.dataset.huntHealth??100))<50&&s.mode!=='tell'&&s.mode!=='strike')await g.key('h');
        if(s.distance>3.4&&s.mode!=='aim'&&s.mode!=='tell')await walk('w',120);
        else if(s.mode==='tell')await g.key(' ');
        else if(s.mode==='circle')await g.key('1');
        else if(s.mode==='recover'||s.mode==='reel')await g.key('f');
        await g.pause(60);
      }
      throw Error('combat trop long '+JSON.stringify(s));
    }};
}
/** Time only runs when asked: let it pass until the errand reaches this step. */
async function until(g,step,limit=80){
  const line=g.page.locator('[data-mission-step="'+step+'"]');
  for(let i=0;i<limit&&!await line.count();i++)await g.pause(250);
  assert.equal(await line.count(),1,'étape '+step);
}
async function kill(g,limit=40){
  for(let i=0;i<limit;i++){
    await g.face();
    const h=await g.hud();
    if(h.huntHealth==='55')throw Error('Défaite inattendue');
    await g.key(Number(h.huntDistance)<3?'f':'r');
    await g.pause(330);
    const save=await g.save();
    if(save.takes.length)return save;
  }
  throw Error('Proie toujours debout');
}
const skies={
  jour:{sky:{biome:'jungle',sun:.6,cover:.45},pitch:.12},
  couchant:{sky:{biome:'ruins',sun:.06,cover:.4,west:true},pitch:.1,third:true},
  averse:{sky:{biome:'ocean',sun:.5,cover:.88,fall:.9},third:true},
  neige:{sky:{biome:'ice',sun:.35,cover:.8,fall:.8},third:true},
  sable:{sky:{biome:'desert',sun:.45,fall:.6},third:true},
  desert:{sky:{biome:'desert',sun:.4,cover:.1},third:true},
  cendre:{sky:{biome:'volcano',sun:.2,cover:.7,west:true},third:true},
  marais:{sky:{biome:'swamp',sun:.25,cover:.6},third:true},
  spores:{sky:{biome:'fungal',sun:.3,cover:.4},third:true},
  nuit:{sky:{biome:'jungle',sun:-.5,cover:.4},pitch:.12,third:true},
  survol:{sky:{biome:'ocean',sun:.5,cover:.55},altitude:6500,third:true},
};
// The clan ship aft of the hangar: the gate and the trophy room, then the bridge and its table, then the great hall.
/** The hall, its council, then the open country itself: stand at a few places, meet the prey, take one, come back. */
async function reserveHunt(id,name,views,then){
  const g=await open('reserve-'+id),{page,key,pause}=g;page.setDefaultTimeout(90000);
  const wait=s=>page.locator(s).first().waitFor({state:'attached'});
  await page.evaluate(s=>window.speeAboard(s),{x:-19.4,z:129.8,yaw:2.52});await page.evaluate(()=>window.speeMount());
  await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await pause(1200);
  const purse=()=>page.evaluate(async()=>await window.speeRecord('spee.exo.hunt')),before=await purse();
  await page.getByText('Conseil de la réserve').first().waitFor();await key('e');await wait('[data-reserve="council"]');await pause(800);
  await page.locator(`[data-reserve-world="${id}"]`).click();await page.locator('[data-reserve-prey="marek-toll"]').click();await page.locator('[data-reserve-prey="ilya-rhen"]').click();
  await page.getByLabel('Avance laissée').selectOption('0');await g.shot('219-conseil-'+id);
  await page.getByRole('button',{name:'Descendre sur '+name}).click();
  await wait('[data-reserve="deployment"]');await key('e');
  await page.locator('[data-prey="sere-voss"]').first().waitFor({state:'attached',timeout:240000});await pause(3000);await g.shot(views[0][0].slice(0,3)+'-arrivee-'+id);
  for(const [label,at,look,pitch=0] of views){await page.evaluate(([a,l,p])=>window.speeReserve.stand(a[0],a[1],l,p),[at,look,pitch]);await pause(2600);await g.shot(label);}
  await then?.(g);
  // Meet each of them face to face, then take the first one alive.
  const [n]=views[0][0].split('-'),near=async(who,far,side=0)=>page.evaluate(([i,d,side])=>window.speeReserve.meet(i,d,side),[who,far,side]);
  // Each of them up close: the modelled bodies must have replaced the sculpted figures.
  if(id==='vharuun')for(const [i,who] of [[0,'sere-voss'],[1,'marek-toll'],[2,'ilya-rhen']]){await near(i,4.2,1.3);await pause(420);await g.shot(n+'a-de-pres-'+who);}
  await near(1,15.6);await wait('[data-prey="marek-toll"][data-mode="aim"]');await pause(500);await g.shot(n+'b-en-joue-'+id);
  await near(0,2.1,1.5);await page.evaluate(()=>{const h=window.speeReserve.session.hunt,p=h.prey[0];p.stun=100;p.hp=12;p.mode='stunned';p.since=h.tick;p.until=h.tick+900;});
  await wait('[data-reserve-take]');await pause(700);await g.shot(n+'c-a-terre-'+id);await page.keyboard.down('e');await wait('[data-prey="sere-voss"][data-mode="taken"]');await page.keyboard.up('e');await pause(900);await g.shot(n+'d-captive-'+id);
  await page.evaluate(()=>{const h=window.speeReserve.session.hunt;for(const p of h.prey)if(p.mode!=='taken'){p.mode='gone';}});await wait('[data-reserve="extract"]');
  await page.evaluate(()=>{const [x,z]=window.speeReserve.session.scene(window.speeReserve.log).country.world.ship;window.speeReserve.stand(x+9,z,[x,z]);});
  await key('e');await wait('[data-reserve-flight="extract"]');
  await key('n');await page.locator('[data-reserve-receipt="orbit"]').waitFor({state:'attached',timeout:330000});
  await key('h');await page.locator('[data-reserve-receipt="solar"]').waitFor({state:'attached',timeout:240000});
  await key('h');await page.locator('[data-reserve="report"]').waitFor({state:'attached',timeout:330000});await pause(500);await g.shot(n+'e-compte-rendu-'+id);
  const log=await page.evaluate(()=>window.speeReserve.session.register);assert.equal(log.hunts.length,1);assert.deepEqual([log.hunts[0].captured,log.hunts[0].escaped,log.hunts[0].lost],[1,2,false]);
  await page.getByRole('button',{name:'Revenir à la salle'}).click();await wait('[data-spee="hangar"]');await pause(900);
  await g.shot(n+'f-salle-'+id);const honour=v=>v?JSON.parse(v).honor:0;assert.equal(honour(await purse()),honour(before));await g.context.close();
}
/** Down to the arena by the other door: the road of names, the council, a whole evening won with the blade, then the training ring. */
async function arenaNight(){
  const g=await open('arene'),{page,key,pause}=g;page.setDefaultTimeout(120000);
  const wait=s=>page.locator(s).first().waitFor({state:'attached'}),stand=(at,look,rest=1800)=>page.evaluate(([a,l])=>window.speeReserve.stand(a[0],a[1],l),[at,look]).then(()=>pause(rest));
  const honour=()=>page.evaluate(async()=>{const v=await window.speeRecord('spee.exo.hunt');return v?JSON.parse(v).honor:0;}),before=await honour();
  await page.evaluate(s=>window.speeAboard(s),{x:19.4,z:129.8,yaw:-2.52});await page.evaluate(()=>window.speeMount());
  await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await pause(1200);
  await page.getByText('Descendre à la Fosse').first().waitFor();await key('e');await wait('[data-arena="ground"]');await pause(3000);await g.shot('250-route-des-noms');
  await stand([-70,-4],[0,0]);await g.shot('251-devant-la-porte');await stand([-37,0],[-30.5,0]);await wait('[data-arena-hears]');await g.shot('252-pierre-du-conseil');
  await key('e');await wait('[data-arena="council"]');await pause(1500);await g.shot('253-conseil');await page.locator('[data-arena-tab="train"]').click();await pause(400);await g.shot('254-lecons');
  await page.locator('[data-arena-tab="career"]').click();await page.locator('[data-arena-begin]').click();await wait('[data-arena="enter"]');await pause(1100);await g.shot('255-entree');
  await wait('[data-arena="gesture"]');await pause(500);await g.shot('256-geste');await wait('[data-arena="fight"]');await pause(300);
  await page.evaluate(()=>{const b=window.speeArena.bout;b.trap={spot:1,from:b.tick};});await pause(700);await g.shot('257-grille-chaude');
  for(let i=0;i<400;i++){
    const s=await page.evaluate(()=>{const p=document.querySelector('[data-arena]'),f=p?.querySelector('[data-foe]');return{phase:p?.dataset.arena,mode:f?.dataset.mode,d:Number(f?.dataset.distance),turn:Number(f?.dataset.turn)};});
    if(i===14){await g.shot('258-duel');await page.evaluate(()=>{const f=window.speeArena.bout.foes[0];f.hp=Math.min(f.hp,34);});}
    if(s.phase==='won'){await g.shot('259-gradins-debout');break;}if(s.phase!=='fight')throw Error('Combat perdu : '+JSON.stringify(s));
    await page.evaluate(()=>{const {x,z}=window.speeFoe(),{stand}=window.speeReserve,n=Math.hypot(x,z)||1,far=2.2;stand(x-x/n*far,z-z/n*far,[x,z]);});
    if(['tell','strike'].includes(s.mode))await key(' ');else await key('f');await pause(180);
  }
  await wait('[data-arena="won"][role="dialog"]');await pause(800);await g.shot('260-victoire');
  const log=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.arena')));assert.equal(log.won,1);assert.equal(await honour(),before);
  await page.getByRole('button',{name:'Revenir au conseil'}).click();await wait('[data-event="rang-1-relais"]:enabled');await page.getByRole('button',{name:'Rester sur le sable'}).first().click();
  await stand([-5,12],[4,-14]);await g.shot('261-cercle-et-cube');await stand([0,6],[0,-28]);await g.shot('262-tribune');await page.evaluate(()=>window.speeReserve.face(-62,64,'reserve-lune'));await pause(1800);await g.shot('263-lune');await stand([9,103],[0,91]);await g.shot('264-entrainement');await stand([3,95],[0,91]);await wait('[data-arena-hears]');
  await key('e');await wait('[data-arena="council"]');await page.locator('[data-arena-leave]').click();await wait('[data-spee="hangar"]');await pause(900);await g.shot('265-retour');await g.context.close();
}
/** The hall of the captives beside the ring: its aisle, the sleepers, the beast, the red room. `SPEE_QA_LIEUX` picks views. */
async function captiveHall(){
  const g=await open('captifs'),{page,key,pause}=g;page.setDefaultTimeout(150000);
  await page.evaluate(s=>window.speeAboard(s),{x:19.4,z:129.8,yaw:-2.52});await page.evaluate(()=>window.speeMount());
  await page.locator('[data-spee="atlas"]').waitFor({state:'attached'});await page.locator('[data-spee-action="interact"]').click();await pause(1200);
  await page.getByText('Descendre à la Fosse').first().waitFor();await key('e');await page.locator('[data-arena="ground"]').waitFor({state:'attached'});await pause(3000);
  const only=process.env.SPEE_QA_LIEUX?.split(',');
  for(const [label,at,look,pitch,who] of [['500-nef-de-loin',[-128,8],[-176,48],.1],['501-entree',[-138,51],[-200,52],.12],['502-allee',[-166,54],[-200,51],.1],['503-dormeur',[-155.25,47.9],[-155.25,44],.06,'skene'],['504-dormeuse',[-174.75,47.9],[-174.75,44],.04,'dunn'],
    ['505-sergent',[-174.75,56.1],[-174.75,60],.05,'amari'],['506-bete',[-197.5,52],[-205,52],.14,'bete'],['507-gardes-et-caisson',[-186.6,49],[-190.9,50.9],-.02],['508-chambre-rouge',[-157,56.5],[-160,66],.04],['509-lune',[-150,51],[-60,60],.1]]){
    if(only&&!only.includes(label.slice(0,3)))continue;
    await page.evaluate(([a,l,p])=>window.speeReserve.stand(a[0],a[1],l,p),[at,look,pitch]);await pause(who?4500:2600);
    if(who)await page.locator(`[data-captive="${who}"]`).waitFor();await g.shot(label);
  }
  await g.context.close();
}
/** The old pyramid of the arena world: its face, its stair, its rooms, then the seal that moves its walls. Metres from its middle. */
const pyramidViews=[['514-porche',[-22,50],[-22,20],.05],['515-couloir',[-22,27],[-22,0],.04],
  ['516-gardiens',[-19,13],[-19,-8],.12],['517-gardien',[-23,3],[-28,3],.2],['518-sceau',[-19,8.5],[-19,2],-.5],['519-croisee',[-23,-9],[-30,-15],.05],['520-couloir-court',[-17,-10.7],[20,-10.7],.03],['521-couloir-long',[-17,-18.2],[20,-18.2],.03],
  ['522-seuil',[0,-17],[0,-30],.12],['523-mere',[0,-23.4],[0,-30],.32],['524-mere-de-cote',[-10,-25],[0,-29.6],.24],['525-sarcophage',[19,8],[19,0],-.05],['526-trois-canons',[19,4.2],[19,1.4],-.62],['527-offrandes',[19,15.4],[19,24],.02],['528-dalle',[16,19.4],[18,17.5],-.5],['529-oeufs',[13,18],[9.4,16.6],-.35]],
  // From outside, last: the storm of the first minutes has passed.
  pyramidFaces=[['510-face',[6,104],[0,0],.16],['511-trois-quarts',[-70,84],[-6,0],.14],['512-escalier',[0,60],[0,0],.45],['513-sommet',[0,3],[0,90],-.25]];
async function pyramidRooms(){
  const g=await open('pyramide'),{page,key,pause}=g;page.setDefaultTimeout(150000);
  await page.evaluate(s=>window.speeAboard(s),{x:19.4,z:129.8,yaw:-2.52});await page.evaluate(()=>window.speeMount());
  await page.locator('[data-spee="atlas"]').waitFor({state:'attached'});await page.locator('[data-spee-action="interact"]').click();await pause(1200);
  await page.getByText('Descendre à la Fosse').first().waitFor();await key('e');await page.locator('[data-arena="ground"]').waitFor({state:'attached'});await pause(3000);
  const only=process.env.SPEE_QA_LIEUX?.split(','),stand=([u,v],[a,b],p=0)=>page.evaluate(([u,v,a,b,p])=>window.speeReserve.stand(u-160,v-100,[a-160,b-100],p),[u,v,a,b,p]);
  for(const [label,at,look,pitch] of pyramidViews){if(only&&!only.includes(label.slice(0,3)))continue;await stand(at,look,pitch);await pause(2600);await g.shot(label);}
  if(!only||only.includes('530')){
    // The seal, then the slab that comes down in the short corridor while the long one stays open.
    await stand([19,4.4],[19,0],-.3);await page.locator('[data-pyramid="sarcophage"]').waitFor();await key('e');await page.locator('[data-pyramid-next]').waitFor();await g.shot('530-sceau-presse');
    await stand([4,-18.2],[14,-18.2],.02);await page.evaluate(()=>{window.speeArena.shift.clock+=43;});await page.waitForFunction(()=>window.speeReserve.country().tomb.gates[1]>.35,undefined,{timeout:150000});await g.shot('531-dalle-qui-descend');
    await page.waitForFunction(()=>window.speeReserve.country().tomb.gates[1]===1,undefined,{timeout:150000});await g.shot('532-couloir-ferme');
    const gates=await page.evaluate(()=>[...window.speeReserve.country().tomb.gates]);if(gates[0]!==0||gates[2]!==0)throw Error('Aucune issue : '+gates);
  }
  await page.evaluate(()=>window.speeReserve.later(150));
  for(const [label,at,look,pitch] of pyramidFaces){if(only&&!only.includes(label.slice(0,3)))continue;await stand(at,look,pitch);await pause(2600);await g.shot(label);}
  await g.context.close();
}
/** Down to the first city from the council of the hall: its quays, its streets, a word with those who live there, and back. */
const cityViews=[['451-avenue',[186,100],[76,-138],.12],['452-carrefour',[40,164],[62,34],.1],['453-grand-escalier',[40,152],[40,74],.14],['454-panorama',[70,-129],[-60,300],-.1],['455-pyramide',[76,-40],[76,-138],.3],['456-temple',[-42,-126],[-42,-176],.1],
  ['457-bas-quartiers',[40,66],[-60,240],-.12],['458-marche',[-316,96],[-353,128],.04],['459-forges',[-122,112],[-138,152],.1],['460-esplanade',[-446,36],[-438,82],.3],['461-memoire',[-426,-88],[-426,-130],.1],['462-gouffre',[-196,221],[-120,330],-.5],['463-vieux-foyer',[-532,112],[-566,96],.04],['464-jambes',[-520,170],[-556,186],.16],['465-soleils',[93.6,-131],[400,-130],.3]];
async function firstCity(views=cityViews){
  const g=await open('cite'),{page,key,pause}=g;page.setDefaultTimeout(150000);
  const wait=s=>page.locator(s).first().waitFor({state:'attached'}),stand=([x,z],look,pitch=0,rest=2200)=>page.evaluate(([a,l,p])=>window.speeReserve.stand(a[0],a[1],l,p),[[x,z],look,pitch]).then(()=>pause(rest));
  await page.evaluate(s=>window.speeAboard(s),{x:-19.4,z:129.8,yaw:2.52});await page.evaluate(()=>window.speeMount());
  await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await pause(1200);
  await page.getByText('Conseil de la réserve').first().waitFor();await key('e');await wait('[data-reserve="council"]');await page.locator('[data-reserve-home]').click();
  await wait('[data-home]');await pause(3500);await g.shot('450-quai');
  for(const [label,at,look,pitch] of views){if(typeof look==='string'){await page.evaluate(([a,id])=>window.speeReserve.face(a[0],a[1],id),[at,look]);await pause(2200);}else await stand(at,look,pitch);await g.shot(label);}
  // Someone at hand answers, and stops to do so.
  await page.evaluate(()=>{const {log}=window.speeReserve,n=window.speeHome.someone(log);window.speeReserve.stand(n.x+.8,n.z+.8,[n.x,n.z]);});
  await wait('[data-home="talk"]');await key('e');await wait('[data-home-said]');await pause(900);await g.shot('466-parole');
  await stand([-160,50],[-160,22]);await wait('[data-home="care"]');await key('e');await wait('[data-home-said]');
  await stand([-138,122],[-138,152]);await wait('[data-home="gear"]');await key('e');await pause(1200);await g.shot('467-forge-ouverte');await key('l');await pause(500);
  await stand([440,206],[440,120]);await wait('[data-home="leave"]');await key('e');await wait('[data-spee="hangar"]');await pause(900);await g.shot('468-retour');await g.context.close();
}
async function clanRooms(names){
  const visit=async (name,at,shots)=>{
    const g=await open('salles-'+name),{page}=g;page.setDefaultTimeout(40000);
    await page.evaluate(s=>window.speeAboard(s),at);await page.evaluate(()=>window.speeMount());
    await page.locator('[data-spee="atlas"]').first().waitFor({state:'attached'});
    await page.locator('[data-spee-action="interact"]').click();await g.pause(1500);
    await shots(g);await g.context.close();
  };
  const visits=[
    ['porte',{x:0,z:18.6,yaw:Math.PI},async g=>{
      await g.shot('200-porte');
    }],
    ['salle',{x:0,z:29.4,yaw:Math.PI},async g=>{
      await g.page.keyboard.down('w');await g.page.getByText('Atelier des trophées').first().waitFor();await g.pause(700);await g.page.keyboard.up('w');
      await g.shot('201-trophees');await g.key('v');await g.pause(400);await g.shot('202-trophees-yeux');
    }],
    ['passerelle',{x:-27.2,z:43,yaw:-Math.PI/2},async g=>{
      await g.shot('203-passerelle');
      await g.page.keyboard.down('w');await g.page.getByText('Choisir une destination').first().waitFor();await g.page.keyboard.up('w');
      await g.shot('204-table');await g.key('e');await g.page.locator('[data-spee="atlas"]').first().waitFor();await g.shot('205-carte');
    }],
    ['hall',{x:0,z:84,yaw:Math.PI},async g=>{await g.pause(1500);await g.shot('206-hall');}],
  ];
  await Promise.all(visits.filter(v=>names.includes(v[0])).map(v=>visit(...v)));
}
const scenes={
  async pied(){
    const g=await open('pied');
    await g.start({...home,animals:[{niche:'grazer',distance:18,bearing:.2,heading:1.2},stalker(46,-.25)]});
    await g.pause(900);await g.shot('01-pied');
    await g.key('v');await g.pause(500);await g.shot('02-vue-interne');
    await g.turn(.2);await g.at('[data-hunt-target]','03-espece-inconnue');
    await g.key('x');await g.at('[data-hunt-known]','04-analyse');
    assert.equal((await g.save()).catalogue[0].sightings.length,1);
    await g.context.close();
  },
  async charge(){
    const g=await open('charge');
    await g.start({...home,animals:[stalker(26)],surveyed:['stalker']});
    await g.meet('tell','05-annonce');await g.go();
    await g.at('[data-mode=charge]','06-charge');
    await g.context.close();
  },
  async lames(){
    const g=await open('lames');
    await g.start({...home,third:false,animals:[stalker(5)],surveyed:['stalker']});
    await g.meet('recover');await g.go();
    await g.gesture('f','active','07-lames-interne');
    await g.key('v');await g.pause(500);
    await g.meet('recover');await g.go();
    await g.gesture('f','active','08-lames-arriere');
    await g.context.close();
  },
  /** Heavy cut, then spear in hand: each begins as soon as the beast stands ahead. */
  async armes(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne';
    for(const [key,from,shots] of [['1',4.2,[['startup','190-lourd-leve'],['active','191-lourd-tombe']]],['2',4.4,[['startup','192-lance-armee'],['recovery','193-lance']]]]){
      const g=await open('armes'+key),{page}=g;
      await g.start({...home,third,animals:[stalker(from)],surveyed:['stalker']});
      await g.pause(60);await g.key(key);
      for(const [phase,label] of shots){
        await page.evaluate(q=>{window.speeHold(null);window.speeHold(q);},'[data-hunt-gesture='+phase+']');
        await page.waitForFunction(q=>document.querySelector(q)&&window.speeHeld(),'[data-hunt-gesture='+phase+']',{polling:30});await g.shot(label+tag);
      }
      await g.context.close();
    }
  },
  /** SPEE_QA_ARMES=id,poignet:id: each weapon at the instant asked by SPEE_QA_TEMPS (active by default). */
  async arsenal(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',phase=process.env.SPEE_QA_TEMPS??'active';
    for(const name of (process.env.SPEE_QA_ARMES??'great-axe,blade-glaive,poignet:scimitar').split(',')){
      const wrist=name.startsWith('poignet:')&&name.slice(8),main=wrist||name;
      const g=await open('arsenal-'+main),{page}=g;
      await g.start({...home,third,arms:wrist?{wrist}:{main},animals:[stalker(main==='shock-gauntlet'?14:4.2)],surveyed:['stalker']});
      await g.pause(60);
      await page.evaluate(q=>window.speeHold(q),'[data-hunt-gesture='+phase+']');await g.key(wrist?'f':'2');
      await page.waitForFunction(q=>document.querySelector(q)&&window.speeHeld(),'[data-hunt-gesture='+phase+']',{polling:30});
      await g.shot((wrist?'245-':'240-')+main+(phase==='active'?'':'-'+phase)+tag);
      if(process.env.SPEE_QA_REPOS){await g.go();await page.waitForFunction(()=>!document.querySelector('[data-hunt-gesture=active],[data-hunt-gesture=recovery]'),null,{polling:30});await g.pause(120);await g.shot('241-'+main+'-main'+tag);await g.pause(5200);await g.shot('242-'+main+'-repos'+tag);}
      await g.context.close();
    }
  },
  /** Launchers, named in SPEE_QA_ARMES: at rest, on the shot, then what the shot leaves behind. */
  async tirs(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',far=+process.env.SPEE_QA_LOIN,{caster:casters,ranged:rangeds}=JSON.parse(readFileSync('app/game/spee/data/exoLaunchers.json','utf8'));
    for(const id of (process.env.SPEE_QA_ARMES??'jungle-caster,hunter-disc,net-launcher').split(',')){
      const slot=casters.some(w=>w.id===id)?'caster':'ranged',w=[...casters,...rangeds].find(v=>v.id===id),g=await open('tirs-'+id),{page}=g;
      await g.start({...home,third,arms:{[slot]:id},animals:[stalker(far||Math.min(24,w.range*.85),.04)],surveyed:['stalker']});
      await g.pause(400);if(process.env.SPEE_QA_REPOS)await g.shot('252-'+id+'-repos'+tag);
      await g.face();await g.pause(180);await g.face();await g.pause(60);
      await page.evaluate(()=>window.speeHold('[data-hunt-gesture=shot]'));await g.key(slot==='caster'?'r':'6');
      await page.waitForFunction(()=>document.querySelector('[data-hunt-gesture=shot]')&&window.speeHeld(),null,{polling:30});
      await g.shot('250-'+id+'-tir'+tag);await g.go();await g.pause(+(process.env.SPEE_QA_APRES??(w.blast?w.blast[1]*1000+60:w.hold?700:260)));await g.shot('251-'+id+'-effet'+tag);
      await g.context.close();
    }
  },
  /** Drawn, held, looked at, put away. SPEE_QA_ARMES=id,…: main weapons or launchers. */
  async maniement(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',{caster:casters,ranged:rangeds}=JSON.parse(readFileSync('app/game/spee/data/exoLaunchers.json','utf8'));
    for(const id of (process.env.SPEE_QA_ARMES??'bronze-spear,hunter-disc').split(',')){
      const slot=casters.some(w=>w.id===id)?'caster':rangeds.some(w=>w.id===id)?'ranged':'main',g=await open('maniement-'+id),{page}=g;
      await g.start({...home,third,arms:{[slot]:id},animals:[],surveyed:['stalker']});await g.pause(300);
      // The list goes main, thrown, pistol: press until this one is in the hand.
      for(let i=0;i<3&&!await page.locator('[data-hunt-hand='+slot+']').count();i++){await g.key('o');if(!i&&slot==='main'){await g.pause(100);await g.shot('420-'+id+'-prise'+tag);}await g.pause(900);}
      assert.equal(await page.locator('[data-hunt-hand='+slot+']').count(),1,id+' n’est pas en main');
      await g.shot('421-'+id+'-en-main'+tag);
      await page.waitForFunction(()=>document.querySelector('[data-hunt-idle]'),null,{polling:30});await g.pause(1000);await g.shot('422-'+id+'-geste'+tag);
      await page.waitForFunction(()=>!document.querySelector('[data-hunt-idle]'),null,{polling:30,timeout:90000});
      await page.waitForFunction(()=>document.querySelector('[data-hunt-idle]'),null,{polling:30,timeout:90000});await g.pause(1000);await g.shot('423-'+id+'-geste-2'+tag);
      await g.context.close();
    }
  },
  /** The other use of each weapon, at the instant it counts. */
  async second(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',{caster:casters,ranged:rangeds}=JSON.parse(readFileSync('app/game/spee/data/exoLaunchers.json','utf8'));
    const {far}=JSON.parse(readFileSync('app/game/spee/data/exoSecond.json','utf8')),blows=new Set(far.filter(f=>f.cut).flatMap(f=>f.ids));
    for(const id of (process.env.SPEE_QA_ARMES??'blade-glaive,fork-gun,twin-pistol').split(',')){
      const slot=casters.some(w=>w.id===id)?'caster':rangeds.some(w=>w.id===id)?'ranged':'main',shot=slot!=='main'&&!blows.has(id),g=await open('second-'+id),{page}=g;
      await g.start({...home,third,arms:{[slot]:id},animals:[stalker(shot?14:3.6,.04)],surveyed:['stalker']});await g.pause(60);await g.face();
      const q=shot?'[data-hunt-gesture=shot]':'[data-hunt-gesture=active],[data-hunt-gesture=recovery],[data-hunt-spear]';
      await page.evaluate(s=>window.speeHold(s),q);await g.key('Shift+'+{main:'Digit2',caster:'KeyR',ranged:'Digit6'}[slot]);
      await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});await g.shot('425-'+id+'-second'+tag);
      if(shot){await g.go();await g.pause(700);await g.shot('426-'+id+'-recharge'+tag);}
      await g.context.close();
    }
  },
  /** A thrown spear comes back to the hand that calls it. */
  async rappel(){
    const g=await open('rappel'),{page}=g;
    await g.start({...home,third:true,animals:[stalker(17,.04)],surveyed:['stalker']});await g.pause(60);await g.face();
    await g.key('Shift+Digit2');await page.locator('[data-hunt-spear]').waitFor();await g.pause(700);await g.shot('427-lance-plantee');
    await g.key('Shift+Digit2');await g.pause(180);await g.shot('428-lance-rappelee');
    await page.locator('[data-hunt-spear]').waitFor({state:'detached'});await g.shot('429-lance-revenue');
    await g.context.close();
  },
  async maniementtactile(){
    const g=await open('maniement-tactile',{size:[390,844],touch:true}),{page}=g;
    await g.start({...home,third:true,animals:[stalker(24,.04)],surveyed:['stalker']});
    await page.locator('[data-hunt-other]').tap();await page.getByRole('button',{name:'En main'}).tap();await g.pause(900);assert.equal(await page.locator('[data-hunt-hand=main]').count(),1);
    await g.shot('430-second-tactile');
    const boxes=await page.locator('[data-hunt-health] button:visible').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return [e.getAttribute('aria-label')||e.textContent,r.x,r.y,r.right,r.bottom];}));
    for(const [n,x,y,r,b] of boxes)assert.ok(x>=0&&y>=0&&r<=390.5&&b<=844.5&&r-x>=40&&b-y>=40,n+' '+[x,y,r,b].map(Math.round));
    await g.context.close();
  },
  /** The rack: every picture drawn, a choice kept, refused while a beast hunts back. */
  async ratelier(){
    for(const [name,size,touch] of [['bureau',[1280,760],false],['tactile',[390,844],true]]){
      const g=await open('ratelier-'+name,{size,touch}),{page}=g;
      await g.start({...home,third:true,animals:[],surveyed:['stalker']});
      await page.keyboard.press('l');await page.getByRole('button',{name:'Arsenal'}).click();
      await page.waitForFunction(()=>document.querySelector('[data-armory="106"]'),null,{timeout:60000,polling:100});
      assert.equal(await page.locator('[data-arm]').count(),106);await g.shot('243-ratelier-'+name);
      await page.locator('[data-arm=great-axe]').click();await page.locator('[data-arm=great-axe][data-worn]').waitFor();
      await page.locator('[data-arm=scimitar]').click();await page.locator('[data-arm=scimitar][data-worn]').waitFor();
      await page.locator('[data-arm=great-bow]').click();await page.locator('[data-arm=great-bow][data-worn]').waitFor();await g.shot('244-ratelier-choix-'+name);
      assert.deepEqual(await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.arsenal'))),{version:2,main:'great-axe',wrist:'scimitar',caster:'jungle-caster',ranged:'great-bow'});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await g.context.close();
    }
  },
  async chasseurs(){
    for(const [name,size,touch] of [['bureau',[1280,760],false],['tactile',[390,844],true]]){
      const g=await open('chasseurs-'+name,{size,touch}),{page}=g;
      await g.start({...home,third:true,animals:[],surveyed:['stalker']});
      await page.keyboard.press('l');await page.getByRole('button',{name:'Chasseur',exact:true}).click();
      assert.equal(await page.locator('[data-hunter]').count(),37);
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('roster.webp')&&e.responseEnd>0),null,{polling:100});
      await g.shot('260-chasseurs-'+name);
      const ids=await page.locator('[data-hunter]').evaluateAll(l=>l.map(e=>e.dataset.hunter)),id=process.env.SPEE_QA_CHASSEUR??ids[6];
      await page.locator('[data-hunter='+id+']').click();await page.locator('[data-hunter='+id+'][data-worn]').waitFor();
      assert.deepEqual(await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.hunter'))),{version:1,hunter:id});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await g.shot('261-chasseur-choisi-'+name);
      await page.keyboard.press('Escape');await g.pause?.(900);await g.shot('262-chasseur-terrain-'+name);
      await g.context.close();
    }
  },
  async parade(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',g=await open('parade'),{page}=g;
    await g.start({...home,third,animals:[stalker(9)],surveyed:['stalker']});
    await g.meet('tell');await g.go();
    await page.evaluate(()=>window.speeHold('[data-mode=charge]'));await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    await g.key('3');await page.evaluate(()=>{window.speeHold(null);window.speeHold('[data-hunt-gesture=guard]');});
    await page.waitForFunction(()=>document.querySelector('[data-hunt-gesture=guard]')&&window.speeHeld(),null,{polling:30});
    await g.shot('194-garde'+tag);await g.go();
    await g.at('[data-hunt-riposte]','195-paree'+tag);
    assert.equal((await g.hud()).huntHealth,'100');
    await g.context.close();
  },
  /** A fight seen from the mask, sound on: gestures, dust, and what really leaves the mixer. */
  async monstres(){
    const g=await open('monstres'),{page}=g;
    await g.start({...home,third:false,animals:[stalker(11)],surveyed:['stalker'],hunt:{health:100,kits:1}});
    const mute=page.getByRole('button',{name:/son/i}).first();await mute.click();
    const count=()=>page.evaluate(()=>window.speeSound());
    await g.meet('tell','220-annonce');const told=await count();assert.ok(told.voices>4,'annonce muette '+JSON.stringify(told));await g.go();
    await g.at('[data-mode=charge]','221-charge');await g.pause(180);await g.shot('222-charge-lancee');
    await g.at('[data-mode=recover]','223-coup-porte');await g.pause(90);await g.shot('223-coup');await g.pause(500);await g.shot('224-essouffle');
    const all=await count();console.log('sons',JSON.stringify({told,all}));assert.ok(all.voices>told.voices);assert.ok(all.peak>.02&&all.peak<1,'niveau '+all.peak);
    await g.context.close();
  },
  /** The beasts of the campaign, met on the worlds where they live. */
  async campagne(){
    for(const [label,system,niche,name,body,moon] of [['gueule-cendre','system-cinder','stalker','Gueule-cendre volcanique',0],['traqueur','system-vardos','stalker','Traqueur Hell-Hound',1],['ravageur','system-eryndor','alpha','Ravageur à crête osseuse',0],['cryostalker','system-pelagos','alpha','Cryostalker alpha',0],['kalisk','system-oseris','alpha','Kalisk juvénile',1,true],['brute','system-kaail','stalker','Brute River Ghost',0,true]]){
      const g=await open('campagne-'+label);g.page.setDefaultTimeout(90000);
      await g.start({system,body,moon,lat:12,lon:-50,third:false,animals:[{...stalker(9),niche}],surveyed:[niche],hunt:{health:100,kits:1}});
      await g.meet('tell','230-'+label);console.log(label);
      assert.ok((await g.page.locator('body').innerText()).includes(name),name+' absent');
      await g.context.close();
    }
  },
  /** What flies, what hunts from under the ground, what heals: the body follows the rule. */
  async dons(){
    const only=process.env.SPEE_QA_LIEUX?.split(',');
    for(const [label,system,niche,body,moon,up] of [['razorwing','system-kaail','stalker',0,false,.42],['vermine','system-umbra','stalker',0,false,.42],['rodeur','system-naraka','stalker',0,false,-.12],['cendre','system-cinder','stalker',0,false,-.12]]){
      if(only&&!only.includes(label))continue;
      const g=await open('dons-'+label);g.page.setDefaultTimeout(120000);
      await g.start({system,body,moon,lat:12,lon:-50,third:false,animals:[{...stalker(9),niche}],surveyed:[niche],hunt:{health:100,kits:1}});
      // High above, the level reticle never meets it: raise the eyes instead.
      const facing=async(selector,pitch,shot)=>{await g.page.evaluate(q=>window.speeHold(q),selector);await g.page.waitForFunction(()=>window.speeHeld(),null,{polling:30});await g.turn(await g.page.evaluate(()=>Number(document.querySelector('[data-bearing]')?.dataset.bearing??0)),pitch,.5);await g.page.evaluate(()=>window.speeRedraw());await g.shot(shot);await g.go();};
      await facing('[data-mode=tell]',up,'351-'+label+'-annonce');await g.turn(0,-up,.5);
      await g.at('[data-mode=charge]','352-'+label+'-charge');await g.at('[data-mode=recover]','353-'+label+'-au-sol');
      // Back to its circle: high above, or a ridge of earth that travels.
      await g.page.waitForFunction(()=>!document.querySelector('[data-mode=recover]'),null,{polling:30});await g.pause(up>0?1300:750);await facing('[data-hunt-health]',up,'350-'+label+'-attend');console.log(label);
      await g.context.close();
    }
  },
  /** The guided first hunt: the tool in hand, a charge read to its end, then the hunter who already knows. */
  async premiere(){
    const g=await open('premiere'),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,party:null,third:false,animals:[stalker(11)],surveyed:['stalker'],hunt:{health:100,kits:1}});
    await page.locator('[data-outing=tool]').waitFor();await g.shot('240-outil');
    await g.key('o');await page.locator('[data-outing=read]').waitFor();
    await g.at('[data-outing-read="1"]','241-une-charge-lue');await g.go();
    await page.getByText('Je connais la chasse').evaluate(b=>b.click());await page.locator('[data-outing]').waitFor({state:'detached'});
    await g.context.close();
    const m=await open('premiere-tactile',{size:[844,390],touch:true});m.page.setDefaultTimeout(60000);
    await m.start({...home,third:false,animals:[],hunt:{health:100,kits:1}});
    await m.page.locator('[data-outing=tool]').waitFor();await m.shot('242-outil-tactile');await m.context.close();
    const w=await open('premiere-blessee',{size:[844,390],touch:true});w.page.setDefaultTimeout(60000);
    await w.start({...home,third:false,animals:[stalker(9)],surveyed:['stalker'],hunt:{health:60,kits:1}});
    await w.page.locator('[data-hunt-action=hands],[data-hunt-other]').first().click();await w.page.locator('[data-hunt-action=hands]').click();
    await w.page.locator('[data-outing=read]').waitFor();await w.at('[data-mode=tell]','243-lecture-tactile');await w.context.close();
  },
  /** The rank page: the elder hears two acts, the sentence freezes the rank, and the code of a world is said on the first step. */
  async tribunal(){
    for(const size of [[1280,800],[390,844]]){
      const small=size[0]<400,end=small?'-390':'',g=await open('tribunal'+end,{size,touch:small}),{page,pause}=g;page.setDefaultTimeout(60000);const wait=s=>page.locator(s).first().waitFor({state:'attached'});
      await page.evaluate(s=>window.speeHangar(s),{hung:6,carried:0,systems:[home.system],faults:['nursing','helpless']});await page.evaluate(()=>window.speeMount());await wait('[data-spee="atlas"]');
      await page.locator('[data-spee-action="interact"]').click();await wait('[data-spee="hangar"]');await pause(500);
      await page.getByRole('button',{name:'L’ancien vous attend'}).waitFor();await g.shot('249-appele'+end);await page.locator('[data-spee-action="trophies"]').click();
      await wait('[data-hearing="2"]');await pause(300);await g.shot('250-audience'+end);
      assert.equal(await page.evaluate(()=>{const d=document.querySelector('[role=dialog]');return d.scrollWidth>d.clientWidth;}),false);
      await page.locator('[data-plea="deny"]').evaluate(b=>b.click());await wait('[data-sentence="3"]');await wait('[data-honor-frozen]');await pause(300);await g.shot('251-reparation'+end);
      await page.getByRole('button',{name:'Appels',exact:true}).evaluate(b=>b.click());await wait('[data-calls-shunned]');await g.context.close();
    }
    const g=await open('code');g.page.setDefaultTimeout(60000);await g.start({...home,third:true,animals:[],hunt:{health:100,kits:1}});
    await g.page.getByText('Code de ce monde').waitFor();await g.shot('252-code-du-monde');await g.context.close();
  },
  /** The pod of an outlaw, the outlaw in bonds, an enforcer behind an outcast, then the page of one without a clan. */
  async mandat(){
    const pick=(process.env.SPEE_QA_LIEUX??'capsule,liens,justicier,page').split(','),state=p=>p.evaluate(()=>({...document.querySelector('[data-banned]')?.dataset}));
    if(pick.includes('capsule')){
      const g=await open('capsule'),{page}=g;page.setDefaultTimeout(90000);await g.start({...home,mandate:'pod',third:true,animals:[],hunt:{health:100,kits:1}});await g.pause(1200);await g.shot('253-capsule');
      for(let i=0;i<80&&!await page.locator('[data-exo-action="errand"]').count();i++){const t=await page.evaluate(()=>document.querySelector('[data-mission-turn]')?.dataset.missionTurn);if(Math.abs(+t)>.1)await g.turn(+t);await page.keyboard.down('w');await g.pause(350);await page.keyboard.up('w');}
      await g.pause(300);await g.shot('254-lire');await g.key('e');await page.getByText('« ').first().waitFor();await g.pause(200);await g.shot('255-cap');await g.context.close();
    }
    for(const [name,extra] of [['liens',{mandate:'lair'}],['justicier',{outcast:true}]]){
      if(!pick.includes(name))continue;
      const g=await open(name),{page}=g;page.setDefaultTimeout(90000);
      await g.start({...home,...extra,...name==='justicier'?{sky:{exile:0,biome:'',sun:.4,fall:0}}:{},third:true,animals:[],hunt:{health:100,kits:3},away:60,meetS:3,meetM:14,meetHp:70,meetHarm:3});
      await page.locator('[data-banned]').first().waitFor({state:'attached'});let called=false,shot=false;
      for(let i=0;i<500;i++){
        const d=await state(page);if(d.banned==='down')break;if(d.bannedTurn&&Math.abs(+d.bannedTurn)>.06)await g.turn(+d.bannedTurn);
        if(await page.locator('[data-banned-call]').count()&&!called){called=true;await g.shot(name==='liens'?'256-defi':'259-justicier');await g.key('e');await g.pause(500);continue;}
        if(+d.bannedDistance>3){await page.keyboard.down('w');await g.pause(+d.bannedDistance>8?400:120);await page.keyboard.up('w');}
        else{if(!shot){shot=true;await g.shot(name==='liens'?'257-duel':'260-duel');}await g.key(i%2?'1':'f');await g.pause(160);}
      }
      await page.locator('[data-banned-gather]').waitFor({timeout:30000}).catch(()=>{});
      for(let i=0;i<30&&!await page.locator('[data-banned-gather]').count();i++){const d=await state(page);if(d.bannedTurn)await g.turn(+d.bannedTurn);await page.keyboard.down('w');await g.pause(150);await page.keyboard.up('w');}
      await g.shot(name==='liens'?'258-a-genoux':'261-a-genoux');const text=page.getByText(name==='liens'?'est lié':'reprend son arme');await page.keyboard.down('e');await text.first().waitFor();await page.keyboard.up('e');await g.pause(700);await g.shot(name==='liens'?'258-lie':'262-repart');await g.context.close();
    }
    if(pick.includes('page')){
      const g=await open('sans-clan'),{page}=g;page.setDefaultTimeout(60000);await page.evaluate(s=>window.speeHangar(s),{hung:16,carried:0,systems:[home.system]});await page.evaluate(()=>window.speeMount());await page.locator('[data-spee-action="interact"]').click();
      await page.locator('[data-spee-action="trophies"]').click();await page.getByRole('button',{name:'Rang',exact:true}).click();await page.locator('[data-leave]').click();await g.pause(200);await g.shot('263-partir');
      await page.getByRole('button',{name:'Appels',exact:true}).click();await g.pause(300);await g.shot('264-mandats');
      await page.getByRole('button',{name:'Rang',exact:true}).click();await page.locator('[data-leave]').click();await page.locator('[data-leave-sure]').click();await page.locator('[data-exile]').waitFor();await g.pause(200);await g.shot('265-sans-clan');await g.context.close();
    }
  },
  async rivale(){
    const g=await open('rivale'),{page}=g;
    // An old enemy: scars on its hide, its name under the reticle, a feint before the charge.
    await g.start({...home,third:false,animals:[stalker(11)],surveyed:['stalker'],rival:{wounds:{blade:1,plasma:1,lance:1},dodge:2,parry:1}});
    await g.meet('circle');
    const name=await page.locator('[data-hunt-rival]').getAttribute('data-hunt-rival');assert.ok(name);await g.shot('210-rivale-visee');await g.go();
    await page.getByText('Feinte · Attendez la vraie charge').waitFor();await g.shot('211-rivale-feinte');
    await page.keyboard.press('l');await page.getByRole('button',{name:'Rivales'}).click();
    await page.locator('[data-book-rival=alive]').waitFor();assert.ok((await page.locator('[data-book-rival] h3').textContent()).startsWith(name));
    await g.shot('212-rivale-registre');await g.context.close();
    // A fresh predator leaves the hunter on the ground: it gets its name there.
    const n=await open('rivale-nee');
    await n.start({...home,third:true,animals:[{...stalker(9),niche:'alpha'}],surveyed:['alpha'],hunt:{health:14}});
    await n.page.waitForFunction(async()=>await window.speeRecord('spee.exo.rivals'),null,{timeout:90000,polling:100});
    const [born]=await n.page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.rivals')).beasts);
    assert.equal(born.origin,'victor');assert.equal(born.wins,1);await n.shot('213-rivale-nommee');await n.context.close();
  },
  async lancer(){
    const third=process.env.SPEE_QA_VUE!=='masque',tag=third?'-arriere':'-interne',g=await open('lancer'),{page}=g;
    await g.start({...home,third,animals:[stalker(24)],surveyed:['stalker']});
    await page.evaluate(()=>window.speeHold('[data-hunt-mode]'));await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});
    await g.key('2');await page.evaluate(()=>{window.speeHold(null);window.speeHold('[data-hunt-spear]');});
    await page.waitForFunction(()=>document.querySelector('[data-hunt-spear]')&&window.speeHeld(),null,{polling:30});await g.shot('196-lance-partie'+tag);await g.go();
    await g.pause(500);await g.shot('197-lance-plantee'+tag);
    await page.keyboard.down('Shift');await page.keyboard.down('w');
    await page.waitForFunction(()=>!document.querySelector('[data-hunt-spear]'),null,{polling:100});
    await page.keyboard.up('w');await page.keyboard.up('Shift');await g.shot('198-lance-reprise'+tag);
    await g.context.close();
  },
  async armestactile(){
    const g=await open('armestactile',{size:[390,844],touch:true});
    await g.start({...home,third:true,animals:[stalker(12)],hunt:{health:62},surveyed:['stalker']});
    for(const a of ['heavy','lance','parry'])await g.page.locator('[data-hunt-action='+a+']').waitFor();
    await g.page.evaluate(()=>window.speeHold('[data-hunt-gesture=guard]'));await g.page.locator('[data-hunt-action=parry]').tap();
    await g.page.waitForFunction(()=>window.speeHeld(),null,{polling:30});await g.shot('199-armes-390');
    const over=await g.overlaps();await g.go();assert.deepEqual(over,[]);
    await g.context.close();
  },
  async plasma(){
    const g=await open('plasma');
    await g.start({...home,third:false,animals:[stalker(24)],surveyed:['stalker']});
    await g.pause(300);
    await g.gesture('r','shot','09-plasma');
    await g.meet('recover');await g.go();await g.gesture('r','shot','10-impact');
    await g.context.close();
  },
  async trophee(){
    const g=await open('trophee');
    await g.start({...home,animals:[stalker(9)],hunt:{kits:3},surveyed:['stalker']});
    const [take]=(await kill(g)).takes;
    report.trophee={style:take.style,value:take.value};
    assert.ok(take.value>0);
    await g.pause(700);await g.shot('11-proie-abattue');
    await g.walkTo(take);
    await g.page.locator('[data-hunt-take]').waitFor();
    await g.page.keyboard.down('e');await g.pause(700);await g.page.keyboard.up('e');
    await g.pause(300);
    const before=(await g.save()).honor;
    await g.page.keyboard.down('e');
    await g.page.waitForFunction(()=>Number(document.querySelector('[data-hunt-trophy]')?.dataset.huntTrophy)>=45);
    await g.shot('12-prelevement');
    await g.page.waitForFunction(n=>Number(document.querySelector('[data-hunt-honor]')?.dataset.huntHonor)>n,before);
    await g.page.keyboard.up('e');
    await g.pause(400);await g.shot('13-trophee');
    assert.equal((await g.save()).honor,before+take.value);
    await g.key('l');await g.page.locator('[data-book-trophy]').waitFor();await g.shot('14-mur');
    await g.page.getByRole('button',{name:'Espèces'}).click();await g.shot('15-especes');
    await g.key('l');await g.page.locator('[data-hunt-health]').waitFor({state:'attached'});
    // A closed tab keeps the trophy, the place and the honour.
    await g.page.reload();await g.mount();
    assert.equal(Number((await g.hud()).huntHonor),before+take.value);
    await g.pause(700);await g.shot('16-reprise');
    await g.context.close();
  },
  async masque(){
    const g=await open('masque');
    await g.start({...home,third:false,animals:[{niche:'grazer',distance:15,bearing:.22,heading:1.3},{niche:'runner',distance:21,bearing:-.28,heading:.4},stalker(48,.02)],surveyed:['grazer','runner']});
    await g.key('t');await g.at('[data-hunt-thermal=true]');await g.pause(400);await g.shot('17-thermique');
    // Each lens reads its own thing: steps need the animals to have walked first.
    await g.key('t');await g.at('[data-hunt-vision=trace]');for(let i=0;i<4;i++)await g.pause(1800);await g.shot('17b-traces');
    await g.key('t');await g.at('[data-hunt-vision=relief]');await g.pause(400);await g.shot('17c-releve');
    await g.key('t');await g.at('[data-hunt-vision=bare]');await g.key('c');await g.at('[data-hunt-veil=true]');await g.pause(300);await g.shot('18-voile-interne');
    await g.key('v');await g.pause(400);await g.shot('19-voile-arriere');
    await g.context.close();
  },
  async traces(){
    const g=await open('traces');
    await g.start({...home,third:false,animals:[{niche:'runner',distance:7,bearing:.3,heading:.5},{niche:'runner',distance:9,bearing:-.25,heading:-.3},stalker(30,.02)],surveyed:['grazer','runner','stalker','alpha']});
    await g.key('t');await g.key('t');await g.at('[data-hunt-vision=trace]');
    for(let i=0;i<4;i++)await g.pause(1500);
    await g.turn(0,-.12);await g.pause(200);await g.shot('22-pas-frais');
    await g.key('l');await g.page.getByRole('button',{name:'Espèces'}).click();
    assert.equal(await g.page.locator('[data-book-species]').count(),4);await g.shot('23-bestiaire');
    await g.context.close();
  },
  async recolte(){
    // Dig one outcrop, read the bag far from the ship, then forge on the deck.
    const g=await open('recolte'),{page}=g,gear=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.gear')));
    page.setDefaultTimeout(40000);
    await g.start({...home,third:false,vein:true,animals:[]});
    await page.locator('[data-exo-action="harvest"]').waitFor();await g.turn(0,-.3,.3);await g.pause(200);await g.shot('60-filon');
    await g.key('t');await g.key('t');await g.key('t');await g.at('[data-hunt-vision=relief]');await g.pause(300);await g.shot('61-releve');
    await g.key('e');await page.waitForFunction(async()=>await window.speeRecord('spee.exo.gear'));
    const dug=await gear(),n=Object.values(dug.bag).reduce((a,b)=>a+b,0);
    assert.equal(dug.taken.length,1);assert.ok(n>0);
    assert.equal(await page.locator('[data-exo-action="harvest"]').count(),0);await g.shot('62-extrait');
    await g.key('l');await page.getByRole('button',{name:'Équipement',exact:true}).click();
    await page.locator('[data-forge-bag="'+n+'"]').waitFor();assert.equal(await page.getByRole('button',{name:'Forger'}).count(),0);
    await g.shot('63-paquetage');
    await g.context.close();
    // A new expedition starts on the deck.
    const deck=await open('recolte-bord'),ship=deck.page;
    ship.setDefaultTimeout(40000);
    await ship.evaluate(s=>window.speeHangar(s),{hung:0,carried:0,systems:[home.system]});
    await ship.evaluate(r=>localStorage.setItem('spee.exo.gear',JSON.stringify(r)),{...dug,bag:{metal:8,crystal:8,resin:4}});
    await ship.evaluate(()=>window.speeMount());
    await ship.locator('[data-spee-action="interact"]').click();await ship.locator('[data-spee-action="trophies"]').click();
    await ship.getByRole('button',{name:'Équipement',exact:true}).click();
    await ship.locator('[data-gear=coil]').getByRole('button',{name:'Forger'}).click();await ship.locator('[data-gear=coil][data-owned=true]').waitFor();
    await deck.shot('64-forge');
    const made=await ship.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.gear')));assert.deepEqual(made.gear,['coil']);assert.deepEqual(made.bag,{metal:5,crystal:3,resin:4});
    await deck.context.close();
  },
  async recoltetactile(){
    const g=await open('recoltetactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(40000);
    await g.start({...home,vein:true,animals:[],gear:{bag:{metal:4,crystal:2,resin:1},gear:['soles']}});
    await page.locator('[data-exo-action="harvest"]').waitFor();await g.pause(300);await g.shot('65-filon-390');
    assert.deepEqual(await g.overlaps(),[]);
    await page.locator('[data-exo-action="harvest"]').tap();await page.locator('[data-exo-action="harvest"]').waitFor({state:'detached'});
    await page.locator('[data-hunt-action="book"]').tap();await page.getByRole('button',{name:'Équipement',exact:true}).tap();
    await page.locator('[data-forge-gear="1"]').waitFor();await g.pause(400);await g.shot('66-forge-390');
    assert.deepEqual(await page.evaluate(()=>{const r=document.querySelector('[role=dialog]').getBoundingClientRect();return [r.left>=0,r.right<=innerWidth,r.top>=0,r.bottom<=innerHeight].join();}),'true,true,true,true');
    assert.equal(await page.evaluate(()=>{const p=document.querySelector('[role=dialog]');return p.scrollWidth>p.clientWidth;}),false);
    await g.context.close();
  },
  async camp(){
    // A talk at someone's fire, then a shelter of one's own under a night sky.
    const g=await open('camp'),{page}=g,book=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.camp')));
    page.setDefaultTimeout(40000);
    const who=process.env.SPEE_QA_WHO||'varekh',sky={biome:'jungle',sun:-.18,cover:.3};
    await g.start({...home,sky,fire:who,animals:[],third:true,quality:'high',gear:{bag:{metal:4,crystal:2,resin:5},gear:[]}});
    await page.locator('[data-exo-action="talk"]').waitFor();await g.pause(400);await g.shot('80-feu');
    await g.key('e');await page.locator('[data-fire-who]').waitFor();await g.pause(200);await g.shot('81-parole');
    await g.key('1');await page.locator('[data-fire-answered]').waitFor();await g.shot('82-reponse');
    const said=await book();assert.equal(said.met[0].who,who);assert.equal(said.met[0].choice,0);
    await g.key('e');await page.locator('[data-fire-who]').waitFor({state:'detached'});
    await g.context.close();
    const own=await open('camp-abri'),p=own.page;p.setDefaultTimeout(40000);
    await own.start({...home,sky,fire:'none',animals:[],third:true,quality:'high',hunt:{health:40,kits:1,charge:20},gear:{bag:{metal:4,crystal:2,resin:5},gear:[]}});
    await p.locator('[data-exo-action="camp"]').waitFor();await own.key('k');
    await p.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.camp')||'{}').camp);await own.pause(500);await own.shot('83-camp');
    const bag=()=>p.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.gear')).bag);
    assert.deepEqual(await bag(),{metal:2,crystal:2,resin:2});
    await p.keyboard.down('w');await own.pause(900);await p.keyboard.up('w');
    await p.locator('[data-exo-action="rest"]').waitFor();await own.key('e');await p.waitForFunction(()=>document.querySelector('[data-hunt-health]')?.dataset.huntHealth==='100');
    assert.equal((await bag()).resin,1);await own.shot('84-veille');
    await own.key('k');await p.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.camp')).camp===null);
    assert.equal((await bag()).metal,4);
    await own.context.close();
  },
  /** The wreck: the mask is read, the charge is set, the ground is bare. */
  async effacer(){
    const sky={biome:'jungle',sun:.5,cover:.4},base={...home,sky,animals:[],third:true,quality:'high',gear:{bag:{metal:0,crystal:0,resin:3},gear:[]}};
    const g=await open('effacer'),{page}=g,step=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.missions')).active.step);page.setDefaultTimeout(60000);
    await g.start({...base,errand:{kind:'wreck',step:'read',from:'body',distance:1.5,side:1.2}});
    await page.locator('[data-exo-action="errand"]').waitFor();await g.pause(500);await g.shot('410-corps');await g.key('e');
    for(let i=0;i<3;i++){await g.pause(i?1500:2200);await page.locator('[data-mission-memory="'+i+'"]').waitFor();await g.shot('411-memoire-'+(i+1));await g.key('e');}
    await until(g,'charge');assert.equal(await step(),'charge');await g.context.close();
    const h=await open('charge-mort'),p=h.page;p.setDefaultTimeout(90000);
    await h.start({...base,away:140,errand:{kind:'wreck',step:'charge',from:'core',distance:2.4,side:1.9,fuse:9}});
    await p.locator('[data-exo-action="errand"]').waitFor();await h.turn(-.5);await h.pause(400);await h.shot('412-coeur');await h.key('e');
    await h.pause(700);await p.locator('[data-mission-fuse]').waitFor();await h.shot('413-compte');
    await p.keyboard.down('s');await p.keyboard.down('Shift');
    await until(h,'report');await p.keyboard.up('s');await p.keyboard.up('Shift');await h.shot('414-souffle');await h.pause(2500);await h.shot('415-cendre');
    assert.ok(Number((await h.hud()).huntHealth)<100);await h.context.close();
  },
  /** The wounded: care, then his own steps to the ramp. */
  async sauver(){
    const g=await open('sauver'),{page}=g;page.setDefaultTimeout(90000);
    await g.start({...home,sky:{biome:'jungle',sun:.4,cover:.3},animals:[],third:true,quality:'high',gear:{bag:{metal:0,crystal:0,resin:3},gear:[]},errand:{kind:'kin',step:'tend',from:'body',distance:2.6,side:.5,ship:17}});
    await page.locator('[data-exo-action="errand"]').waitFor();await g.pause(500);await g.shot('420-blesse');await g.key('e');
    await until(g,'ship');await g.pause(1200);await g.shot('421-il-marche');
    assert.equal(await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.gear')).bag.resin),1);
    await until(g,'report');await g.shot('422-a-bord');await g.context.close();
  },
  /** The board in the book, then the same gestures under a thumb. */
  async tableau(){
    const base={...home,sky:{biome:'jungle',sun:.4,cover:.3},animals:[],third:true,gear:{bag:{metal:0,crystal:0,resin:3},gear:[]}};
    const g=await open('tableau'),{page}=g;page.setDefaultTimeout(60000);
    await g.start(base);await g.key('l');await page.getByRole('button',{name:'Appels',exact:true}).click();await page.locator('[data-mission-offer]').first().waitFor();
    assert.equal(await page.locator('[data-mission-offer]').count(),3);await g.pause(300);await g.shot('430-tableau');
    await page.locator('[data-mission-offer="trail"] button').click();await page.locator('[data-mission-active="trail"]').waitFor();await g.shot('431-pris');await g.context.close();
    const t=await open('mission-tactile',{size:[390,844],touch:true}),p=t.page;p.setDefaultTimeout(60000);
    await t.start({...base,errand:{kind:'wreck',step:'read',from:'body',distance:1.5,side:1.2}});await p.locator('[data-exo-action="errand"]').waitFor();await t.pause(400);await t.shot('432-corps-390');assert.deepEqual(await t.overlaps(),[]);
    await p.locator('[data-exo-action="errand"]').tap();await p.locator('[data-mission-memory]').waitFor();await t.pause(1500);await t.shot('433-memoire-390');
    assert.equal(await p.evaluate(()=>{const m=document.querySelector('[data-mission-memory]').getBoundingClientRect();return m.left>=0&&m.right<=innerWidth&&[...document.querySelectorAll('button')].filter(b=>!b.closest('[data-mission-memory]')).every(b=>{const r=b.getBoundingClientRect();return !r.width||r.bottom<=m.top||r.top>=m.bottom||r.right<=m.left||r.left>=m.right;});}),true);
    for(let i=0;i<3;i++){await p.locator('[data-mission-memory="'+i+'"]').waitFor();await p.locator('[data-mission-next]').tap();}
    await until(t,'charge');
    await p.locator('[data-hunt-action="book"]').tap();await p.getByRole('button',{name:'Appels',exact:true}).tap();await p.locator('[data-mission-active]').waitFor();await t.pause(300);await t.shot('434-tableau-390');
    assert.equal(await p.evaluate(()=>{const d=document.querySelector('[role=dialog]');return d.scrollWidth>d.clientWidth;}),false);await t.context.close();
  },
  /** The errands seen from afar and near: SPEE_QA_LIEUX picks some. */
  /** The way out of a world, height after height, then the sky it opens on. */
  async atmosphere(){
    const views={jour:[.5,'ocean'],soir:[.06,'jungle'],nuit:[-.5,'ice']};
    for(const [name,[sun,biome]] of Object.entries(views)){
      if(!(process.env.SPEE_QA_LIEUX??name).split(',').includes(name))continue;
      for(const km of (process.env.SPEE_QA_KM??'4,14,30,60,130,400,1500').split(',').map(Number)){
        const g=await open('air-'+name+'-'+km);g.page.setDefaultTimeout(90000);
        await skyStart(g)({...home,sky:{biome,sun,cover:.3},altitude:km*1000,animals:[],third:true,quality:'high'});
        await g.pause(700);
        await g.turn(0,km>600?.5:.95);
        assert.ok(await g.page.locator('[data-air-layer]').textContent());
        await g.shot('410-air-'+name+'-'+String(km).padStart(4,'0'));await g.context.close();
      }
    }
  },
  /** Leaving at full thrust: the hull burns through the high air, then a star is aimed at and reached. */
  async etoiles(){
    const g=await open('etoiles'),{page}=g;page.setDefaultTimeout(90000);
    await skyStart(g)({...home,sky:{biome:'ocean',sun:-.3,cover:.2},altitude:24000,animals:[],third:true,quality:'high'});
    await g.turn(0,.8);await page.keyboard.press('n');
    const height=async km=>page.waitForFunction(m=>+document.querySelector('[data-exo-altitude]')?.dataset.exoAltitude>m,km*1000,{polling:20});
    await height(38);await g.shot('420-feu');
    await page.locator('[data-star-action="sweep"]').waitFor();await g.pause(900);
    for(let i=0;i<24&&!await page.locator('[data-far-star]').count();i++)await g.turn(.37,i%5===0?.12:0);
    await g.key('c');await g.pause(700);await g.shot('421-etoile-visee');
    const name=(await page.locator('[data-far-star]').textContent()).replace(/^T?Vers /,'').split(' · ')[0];
    await g.key('t');await page.waitForFunction(()=>/Transit/.test(document.querySelector('h2').textContent));await g.pause(900);await g.shot('422-saut');
    await page.waitForFunction(n=>document.querySelector('h2').textContent==='Vol libre'&&document.querySelector('h2').previousElementSibling.textContent.includes(n),name.split(' ')[0],{timeout:120000});
    await g.pause(600);await g.shot('423-arrivee');await g.context.close();
  },
  async signaux(){
    const views={
      'epave-loin':[{kind:'wreck',step:'find',from:'site',distance:210}],'epave':[{kind:'wreck',step:'read',from:'site',distance:46,side:2.4}],'epave-flanc':[{kind:'wreck',step:'read',from:'site',distance:34,side:1.35}],
      'epave-corps':[{kind:'wreck',step:'read',from:'body',distance:3,side:.6}],'epave-coeur':[{kind:'wreck',step:'charge',from:'core',distance:3,side:2.9}],'epave-nuit':[{kind:'wreck',step:'read',from:'site',distance:34,side:1.35},{sun:-.4}],
      'capsule':[{kind:'trail',step:'track',from:'site',distance:9}],'sang':[{kind:'trail',step:'track',from:'trace',distance:7,found:1}],'sang-nuit':[{kind:'trail',step:'track',from:'trace',distance:7,found:1},{sun:-.4}],
      'chasseur-mort':[{kind:'trail',step:'read',from:'body',distance:3.4,side:.4}],'blesse':[{kind:'kin',step:'tend',from:'body',distance:3,side:.3}],'blesse-large':[{kind:'kin',step:'tend',from:'site',distance:13,side:2.2}]};
    for(const name of (process.env.SPEE_QA_LIEUX??Object.keys(views).join()).split(',')){
      const [errand,sky={}]=views[name],g=await open('signal-'+name);g.page.setDefaultTimeout(90000);
      await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME??'jungle',sun:.5,cover:.4,...sky},errand,animals:[],third:true,quality:'high',gear:{bag:{metal:0,crystal:0,resin:3},gear:[]}});
      await g.pause(900);await g.shot('400-'+name);await g.context.close();
    }
  },
  async camptactile(){
    const g=await open('camptactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(40000);
    await g.start({...home,sky:{biome:'desert',sun:.3,cover:.2},fire:'oumak',animals:[],third:true,gear:{bag:{metal:4,crystal:2,resin:5},gear:[]}});
    await page.locator('[data-exo-action="talk"]').waitFor();await g.pause(300);await g.shot('85-feu-390');
    await page.locator('[data-exo-action="talk"]').tap();await page.locator('[data-fire-choice="1"]').waitFor();await g.shot('86-parole-390');
    assert.equal(await page.evaluate(()=>{const p=document.querySelector('[data-fire-who]').getBoundingClientRect();return p.left>=0&&p.right<=innerWidth&&p.bottom<=innerHeight;}),true);
    await page.locator('[data-fire-choice="1"]').tap();await page.locator('[data-fire-answered]').waitFor();await g.shot('87-reponse-390');
    await g.context.close();
  },
  async duel(){
    // A challenge, a pierced veil, a dodge, then the gun: played with the real keys and the mouse.
    const g=await open('duel'),{page}=g;
    page.setDefaultTimeout(40000);
    const state=()=>page.evaluate(()=>({...document.querySelector('[data-duel-mode]')?.dataset}));
    const begin=async o=>{
      await page.evaluate(o=>window.speeStar(o),o);await page.evaluate(()=>window.speeMount());
      await page.waitForFunction(()=>document.querySelector('[data-duel-foe]')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
      const resume=page.getByRole('button',{name:'Reprendre',exact:true});if(await resume.count())await resume.click();
      await page.locator('[data-duel-foe]').waitFor();
    };
    await begin({rank:0,third:true});await g.pause(300);await g.shot('70-defi');
    await g.key('f');await g.at('[data-duel-mode]');await g.pause(400);await g.shot('71-duel');
    const aim=async()=>{const d=await state();if(!d.duelMode)return d;const off=+d.duelOff,t=+d.duelTurn;if(off>.02)await g.turn(off*Math.sin(t),off*Math.cos(t),.4);return d;};
    const taken={};let last;
    for(let i=0;i<260;i++){
      const d=await aim();if(!d.duelMode)break;last=d;
      if(d.duelMode==='tell'&&!taken.tell){taken.tell=1;await g.shot('72-alerte');}
      if(d.duelMode==='stalk'&&d.duelSeen==='false'){if(!taken.veil){taken.veil=1;await g.shot('73-voile');}await g.key('l');}
      if(d.duelMode==='volley'){await page.keyboard.down(i%2?'d':'a');await g.pause(420);await page.keyboard.up(i%2?'d':'a');}
      if(d.duelMode==='recover'){await page.keyboard.down('r');await g.pause(260);if(!taken.fire){taken.fire=1;await g.shot('74-tir');}await page.keyboard.up('r');}
      else await g.pause(90);
    }
    await page.locator('[data-duel-note]').waitFor();await g.pause(250);await g.shot('75-victoire');
    console.log(JSON.stringify(last));
    const saved=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.star.duels'))),gear=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.gear')));
    assert.equal(saved?.wins.length,1);assert.equal(gear.bag.metal,2);
    await g.context.close();
  },
  async flotte(){
    // Each film ship met in a duel, then the harpoon and the net: SPEE_QA_NAVIRES=conque,ecu…
    for(const ship of (process.env.SPEE_QA_NAVIRES??'conque,harponneur').split(',')){
      const g=await open('flotte-'+ship),{page}=g;
      page.setDefaultTimeout(40000);
      await page.evaluate(o=>window.speeStar(o),{ship,third:!process.env.SPEE_QA_POSTE,armed:true});await page.evaluate(()=>window.speeMount());
      await page.waitForFunction(()=>document.querySelector('[data-duel-foe]')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
      const resume=page.getByRole('button',{name:'Reprendre',exact:true});if(await resume.count())await resume.click();
      await page.locator('[data-duel-foe]').waitFor();await g.key('f');await g.at('[data-duel-mode]');
      assert.equal(await page.locator('[data-duel-mode]').getAttribute('data-duel-ship'),ship);
      const aim=async()=>{const d=await page.evaluate(()=>({...document.querySelector('[data-duel-mode]')?.dataset})),off=+d.duelOff,t=+d.duelTurn;if(off>.015)await g.turn(off*Math.sin(t),off*Math.cos(t),.4);return d;};
      const taken={};
      for(let i=0;i<200&&Object.keys(taken).length<7;i++){
        const d=await aim();if(!d.duelMode)break;
        const once=async label=>{if(!taken[label]){taken[label]=1;await g.shot('78-'+ship+'-'+label);}};
        if(d.duelMode==='stalk'&&+d.duelOff<.03)await once('vu');
        if(d.duelCaught)await once('pris-'+d.duelCaught);
        if(d.duelMode==='tell')await once('alerte-'+d.duelSends);
        if(+d.duelOff<.03&&!taken.harpon){await g.key('g');await g.pause(130);await once('harpon');await aim();await g.pause(250);await once('cable');}
        else if(+d.duelOff<.03&&taken.cable&&!taken.filet){await g.key('t');await g.pause(260);await once('filet');await aim();await g.pause(500);await once('pris');}
        else if(d.duelMode==='recover'){await page.keyboard.down('r');await g.pause(230);await once('plasma');await page.keyboard.up('r');}
        else await g.pause(80);
      }
      console.log(ship,Object.keys(taken).join());
      await g.context.close();
    }
  },
  async dueltactile(){
    const g=await open('dueltactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(40000);
    await page.evaluate(()=>window.speeStar({rank:1,third:true}));await page.evaluate(()=>window.speeMount());
    await page.waitForFunction(()=>document.querySelector('[data-duel-foe]')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
    const resume=page.getByRole('button',{name:'Reprendre',exact:true});if(await resume.count())await resume.click();
    await page.locator('[data-duel-action=challenge]').waitFor();await g.pause(200);await g.shot('76-defi-390');
    await page.locator('[data-duel-action=challenge]').tap();await page.locator('[data-duel-mode]').waitFor({state:'attached'});await g.pause(400);await g.shot('77-duel-390');
    await page.locator('[data-duel-action=flee]').tap();await page.locator('[data-duel-mode]').waitFor({state:'detached'});
    await g.context.close();
  },
  async defaite(){
    const g=await open('defaite');
    await g.start({...home,animals:[{niche:'alpha',distance:7,bearing:0,heading:Math.PI}],hunt:{health:30},surveyed:['alpha']});
    await g.at('[data-mode=tell]','20-blesse');
    await g.page.locator('[data-exo-phase=landed]').waitFor({state:'attached'});
    await g.pause(500);await g.shot('21-defaite');
    const save=await g.save();
    assert.equal(save.health,55);assert.equal(save.catalogue[0].sightings.length,1);
    await g.context.close();
  },
  async tactile(){
    const g=await open('tactile',{size:[390,844],touch:true});
    await g.start({...home,animals:[stalker(12)],hunt:{health:62},surveyed:['stalker']});
    await g.page.locator('[data-hunt-action=scan]').tap();
    await g.page.locator('[data-hunt-action=blade]').tap();
    await g.meet('tell','22-portrait-390');
    const over=await g.overlaps();await g.go();assert.deepEqual(over,[]);
    await g.page.locator('[data-hunt-action=book]').tap();await g.page.getByRole('button',{name:'Espèces'}).tap();
    await g.shot('23-portrait-especes');
    await g.context.close();
  },
  async moyen(){
    const g=await open('moyen',{size:[800,600],reduced:true});
    await g.start({...home,animals:[stalker(12)],hunt:{health:62},surveyed:['stalker']});
    await g.meet('tell','24-800');
    const over=await g.overlaps();await g.go();assert.deepEqual(over,[]);
    await g.context.close();
  },
  async descente(){
    // A genuine trip: no staged save, every control a player uses.
    const g=await open('descente'),{page,key,pause}=g;
    page.setDefaultTimeout(60000);
    const wait=s=>page.locator(s).first().waitFor({state:'attached'});
    await page.evaluate(()=>window.speeMount());await wait('[data-spee="atlas"]');
    await page.locator('[data-spee-action="carrier"]').click();await wait('[data-spee="space"]');
    await key('y');await page.locator('[data-frontier-address]').fill('C0DE-2A7B-104F');
    await page.locator('[data-frontier-open]').click();await page.locator('[data-spee-action="interstellar"]').click();
    await wait('[data-stellar="transit"]');await wait('[data-stellar="coast"]');
    await page.locator('[data-spee-action="stellar-target"]').selectOption('sys-c0de2a7b104f-b00');
    await key('j');await wait('[data-stellar="jump"]');await wait('[data-stellar="coast"]');
    await key('n');await wait('[data-exo-phase="flight"]');await g.shot('25-descente');
    await key('e');await wait('[data-exo-phase="landed"]');await key('e');await wait('[data-hunt-health]');
    // Sweep the horizon until the mask reads a wild animal, then analyse it.
    for(let i=0;i<150&&!(await g.hud()).huntTarget;i++){await g.turn(.09,i%25===24?.03:0);await pause(110);}
    if((await g.hud()).huntTarget){await key('x');await pause(300);await g.shot('26-faune-sauvage');}
    report.descente={wild:(await g.hud()).huntTarget??null};
    // The drill keeps G, the shuttle keeps E.
    await key('g');await wait('[data-excavations="1"]');
    await key('e');await wait('[data-exo-phase="landed"]');
    await g.context.close();
  },
  async salles(){await clanRooms(['porte','salle']);},
  async arene(){await arenaNight();},
  async captifs(){await captiveHall();},
  async pyramide(){await pyramidRooms();},
  async cite(){await firstCity();},
  async reserve(){await reserveHunt('vharuun','Vharuun',[['220-racines',[-392,112],[-250,20]],['221-cercle',[380,300],[448,318]],['222-balise',[580,-150],[612,-178]],['223-gue',[60,150],[110,60]]]);},
  async reserveavar(){await reserveHunt('avar-kesh','Avar’Kesh',[['225-couronnes',[-172,-228],[-60,-160]],['226-charnier',[190,215],[240,250]],['227-balise-avar',[525,-10],[560,-28]]]);},
  async reservekhar(){await reserveHunt('khar-duun','Khar-Duun',[['228-monolithe',[-110,250],[-30,150]],['229-carriere',[420,-140],[480,-200]],['230-balise-khar',[570,410],[604,432]]]);},
  async reserveoth(){await reserveHunt('oth-varr','Oth-Varr',[['440-clairiere-des-cages',[-300,30],[-292,14]],['441-cage-pendue',[-268,4],[-277,-7]],['442-crete-des-mondes',[-70,-306],[-30,-420],.62],['443-camp-et-captif',[312,216],[304,236]],['444-foreuse',[446,-132],[478,-190]],['445-sous-la-foreuse',[458,-190],[500,-189]],['446-balise-oth',[640,96],[668,60]]],async({page,shot,pause})=>{
    for(const [n,id] of [['a','voute'],['b','rayee'],['c','brisee']]){assert.ok((await page.evaluate(v=>window.speeReserve.face(-70,-306,v),'reserve-'+id))[1]>8,id);await pause(1500);await shot(`442${n}-${id}`);}
    // Before the post: hold the key, the bonds fall and every prey still free is shown.
    await page.evaluate(()=>window.speeReserve.stand(308.4,229.6,[306,232]));await page.locator('[data-reserve-kin]').waitFor();await pause(500);await shot('447-captif-au-poteau');
    await page.keyboard.down('e');await page.locator('[data-reserve-kin]').waitFor({state:'detached'});await page.keyboard.up('e');await pause(2600);
    assert.equal(await page.locator('[data-prey][data-known]').count(),3);await shot('448-captif-libre');});},
  async reserveiskhel(){await reserveHunt('iskhel','Iskhel',[['231-lac',[50,215],[90,120]],['232-forage',[570,85],[620,60]],['233-balise-iskhel',[380,-450],[410,-474]]]);},
  async siege(){
    const g=await open('siege'),{page,key,pause}=g;page.setDefaultTimeout(60000);
    const wait=s=>page.locator(s).first().waitFor({state:'attached'});
    await page.evaluate(s=>window.speeAboard(s),{x:0,z:133.4,yaw:Math.PI});await page.evaluate(()=>window.speeMount());
    await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await pause(1500);
    const purse=()=>page.evaluate(async()=>await window.speeRecord('spee.exo.hunt')),before=await purse();
    await page.keyboard.down('w');await page.getByText('Conseil de guerre').first().waitFor();await page.keyboard.up('w');await g.shot('210-porte-de-guerre');
    await key('e');await page.getByRole('button',{name:'Siège d’entraînement'}).click();await wait('[data-siege="briefing"]');await pause(2500);await g.shot('211-conseil');
    await page.getByRole('button',{name:'Lancer l’assaut'}).click();await wait('[data-siege="approche"]');
    for(const n of [1,2,3]){await key(String(n));await key('v');await key('e');}
    await wait('[data-squad="lanciers"][data-mode="advance"]');await wait('[data-squad="combistick"][data-mode="advance"]');await pause(2500);await g.shot('212-ordres');
    await key('t');await page.locator('[data-shelter]:not([data-shelter=unread])').first().waitFor({state:'attached'});await g.shot('213-balayage');
    await key('g');await page.locator('[data-war=cloak][aria-pressed=true]').waitFor();
    await key('x');await page.getByText('Appuie de nouveau').waitFor();await key('x');await wait('[data-siege="retreat"]');await g.shot('214-compte-rendu');
    const war=await page.evaluate(async()=>JSON.parse(await window.speeRecord('yautja-spee-war-v1')));
    assert.equal(war.sieges.length,1);assert.equal(war.sieges[0].outcome,'retreat');
    await page.getByRole('button',{name:'Revenir au vaisseau'}).click();await wait('[data-spee="hangar"]');await pause(1200);await g.shot('215-retour');
    assert.equal(await purse(),before);
    await g.context.close();
  },
  /** The war map, then each battle of SPEE_QA_BATAILLES (all by default) on its own ground, and the news brought back. */
  async conquete(){
    const g=await open('conquete'),{page,key,pause}=g;page.setDefaultTimeout(120000);const wait=s=>page.locator(s).first().waitFor({state:'attached'}),board=()=>page.evaluate(()=>({...document.querySelector('[data-battle]')?.dataset}));
    const [clan,entropy]=(process.env.SPEE_QA_GUERRE||'gardiens-des-hautes-branches/7').split('/');
    await page.evaluate(s=>window.speeAboard(s),{x:0,z:135.4,yaw:Math.PI});await page.evaluate(([c,n,won])=>window.speeWar(c,n,won),[clan,+entropy,process.env.SPEE_QA_BATAILLES==='duel']);await page.evaluate(()=>window.speeMount());
    await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await page.getByText('Conseil de guerre').first().waitFor();
    await key('e');await wait('[data-conquest="council"]');await pause(6000);await g.shot('360-carte');
    const kinds=await page.evaluate(()=>[...new Set([...document.querySelectorAll('[data-war-kind]')].map(b=>b.dataset.warKind))]),asked=(process.env.SPEE_QA_BATAILLES||kinds.filter(k=>k!=='siege'&&k!=='duel').join()).split(',');console.log(kinds.join(' '));
    let n=361;for(const kind of asked){
      await page.locator(`[data-war-kind="${kind}"]:not([data-done])`).first().evaluate(b=>b.click());await pause(2600);if(n===361)await g.shot(n+++'-point-choisi');
      await page.getByRole('button',{name:'Débarquer'}).click();await wait('[data-battle]');await pause(5000);await g.shot(`${n++}-${kind}-depose`);
      // Towards the place, close enough to see its works, without a blow.
      const from=await board();console.log(kind,JSON.stringify(from));
      if(kind!=='hunt'){for(let i=0;i<9;i++){const b=await board();if(b.battle!==kind||+b.battleZ<(process.env.SPEE_QA_PRES??46))break;await page.keyboard.down('Shift');await page.keyboard.down('w');await pause(1100);await page.keyboard.up('w');await page.keyboard.up('Shift');}
        await pause(700);await g.shot(`${n++}-${kind}-place`);console.log(JSON.stringify(await board()));}
      const back=page.getByRole('button',{name:'Sonner le repli'});if(await back.count())await back.evaluate(b=>b.click());
      await wait('[data-conquest="retreat"],[data-conquest="defeat"]');if(kind===asked[0]){await pause(1500);await g.shot(`${n++}-compte-rendu`);}
      await page.getByRole('button',{name:'Revenir à la carte'}).click();await wait('[data-conquest="council"]');
    }
    await page.getByRole('button',{name:'Revenir au vaisseau'}).click();await wait('[data-spee="hangar"]');await g.context.close();
  },
  async siegetactile(){
    const g=await open('siegetactile',{size:[390,844],touch:true}),{page,pause}=g;page.setDefaultTimeout(60000);
    const wait=s=>page.locator(s).first().waitFor({state:'attached'});
    await page.evaluate(s=>window.speeAboard(s),{x:0,z:135.4,yaw:Math.PI});await page.evaluate(()=>window.speeMount());
    await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await page.getByText('Conseil de guerre').first().waitFor();
    await page.locator('[data-spee-action="interact"]').click();await page.getByRole('button',{name:'Siège d’entraînement'}).click();await wait('[data-siege="briefing"]');await pause(1500);await g.shot('216-conseil-tactile');
    await page.getByRole('button',{name:'Lancer l’assaut'}).tap();await wait('[data-siege="approche"]');await page.locator('[data-squad="boucliers"]').tap();await page.locator('[data-war=advance]').tap();
    await wait('[data-squad="boucliers"][data-mode="advance"]');await pause(1500);await g.shot('217-siege-tactile');await g.context.close();
  },
  /** A body worked on the ground gesture by gesture, then the chain of blades and the last blow. */
  /** Veil, walk, bare face, postures, and a weapon that takes shape after it left a hidden hand. */
  async presence(){
    const g=await open('presence'),{page,key,pause}=g,flag=q=>page.waitForFunction(s=>document.querySelector(s),q,{timeout:60000,polling:30});page.setDefaultTimeout(90000);
    await g.start({...home,third:true,animals:[],hunt:{kits:2}});await pause(900);await g.shot('260-au-repos');
    await key('c');await pause(560);await g.shot('261-voile-gagne');await pause(900);await g.shot('262-voile');
    await g.turn(1.57);await page.keyboard.down('w');await pause(900);await g.shot('263-voile-en-marche');await page.keyboard.up('w');await pause(200);
    // A lance thrown from under the veil takes shape on its way.
    await page.evaluate(()=>window.speeHold('[class*=spear]'));await key('Shift+Digit2');await page.waitForFunction(()=>window.speeHeld(),null,{polling:10});
    // Frame by frame, with time truly stopped between two of them: a flight lasts half a second.
    await page.evaluate(()=>{window.speeStill=true;});
    for(let n=0;n<7;n++){await g.shot('264-lancer-'+n);await page.evaluate(()=>window.speeStep(30));}
    await page.evaluate(()=>{window.speeStill=false;window.speeHold(null);});await key('c');await pause(1500);
    await page.keyboard.down('w');await pause(700);await g.shot('266-marche-a');await pause(230);await g.shot('266-marche-b');await page.keyboard.down('Shift');await pause(700);await g.shot('267-course-a');await pause(120);await g.shot('267-course-b');await page.keyboard.up('Shift');await page.keyboard.up('w');await key('Shift+Digit2');await pause(1200);
    if(process.env.SPEE_QA_SHORT){await g.context.close();return;}
    await key('9');await pause(1500);await g.shot('268-rugissement-masque');await pause(2200);
    await key('m');await pause(1000);await g.shot('269-masque-en-main');await flag('[data-hunt-bare]');await pause(1500);
    await key('9');await pause(1500);await g.shot('270-rugissement-nu');await pause(2200);
    for(const name of ['271-arme-levee','272-lames','273-regard-penche','274-rire','275-salut','276-guet']){await key('0');await pause(80);if(name.startsWith('271')){await key('o');await pause(700);}
      await key('9');await flag('[data-hunt-posture]');await pause(name.startsWith('272')?1150:1500);await g.shot(name);await key('9');await pause(700);}
    await key('m');await pause(2600);assert.equal((await g.hud()).huntBare,undefined);
    await g.context.close();
  },
  /** The locks of three hunters: hanging, in a turn, in a run, at the stop, under the veil and in heat vision. */
  async tresses(){
    for(const [n,hunter] of ['jungle','plains','father'].entries()){
      const g=await open('tresses-'+hunter),{page,key,pause}=g;page.setDefaultTimeout(90000);
      await page.evaluate(h=>localStorage.setItem('spee.exo.hunter',JSON.stringify({version:1,hunter:h})),hunter);
      await g.start({...home,third:true,animals:[],hunt:{kits:2}});await pause(1200);const shot=name=>g.shot(`${300+n}-${hunter}-${name}`);await shot('repos');await g.turn(1.57);await pause(1200);
      await page.keyboard.down('w');await page.keyboard.down('Shift');await pause(900);await shot('course');await g.turn(2.2);await pause(130);await shot('virage');await page.keyboard.up('Shift');await page.keyboard.up('w');await pause(90);await shot('arret');await pause(1500);
      if(!n){await key('c');await pause(560);await shot('voile-gagne');await pause(900);await shot('voile');await key('c');await pause(1500);await key('t');await pause(700);await shot('thermique');}
      await g.context.close();
    }
  },
  /** Up a tree, then from limb to limb along the red road, and off it. */
  async predkour(){
    const g=await open('predkour'),{page,key,pause}=g;page.setDefaultTimeout(90000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME??'swamp',sun:.55,cover:.3},third:true,animals:[],hunt:{kits:2}});await pause(1500);
    // A tree that others follow: the one with the most neighbours within a bound.
    const goal=await page.evaluate(()=>{
      const all=window.speeLimbs??[],d=document.querySelector('[data-exo-lat]').dataset,R=6.0e6,k=Math.PI/180,xy=p=>[(p.lon-d.exoLon)*k*R*Math.cos(d.exoLat*k),(p.lat-d.exoLat)*k*R],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      return {count:all.length,best:all.map(l=>({root:l.rim?l:l.root,rim:l.rim,n:all.filter(m=>m!==l&&far(xy(m),xy(l))<20&&far(xy(m),xy(l))>3).length,d:far(xy(l),[0,0])})).sort((a,b)=>(b.n>1)-(a.n>1)||a.d-b.d)[0]};
    });
    report.canopy=goal;assert.ok(goal.best,'aucun arbre');
    for(let i=0;i<120&&!await page.locator('[data-exo-tree]').count();i++){
      const e=await page.evaluate(()=>{const d=document.querySelector('[data-exo-lat]').dataset;return {lat:+d.exoLat,lon:+d.exoLon,heading:+d.exoHeading};});
      const a=Math.atan2((goal.best.root.lon-e.lon)*Math.cos(e.lat*Math.PI/180),goal.best.root.lat-e.lat)-e.heading;await g.turn(Math.atan2(Math.sin(a),Math.cos(a)));
      await page.keyboard.down('w');await pause(200);await page.keyboard.up('w');await pause(80);
    }
    await page.locator('[data-exo-tree]').waitFor();await g.shot('290-arbre-signale');
    await key('n');await pause(700);await g.shot('291-grimpe-a');await pause(500);await g.shot('291-grimpe-b');
    const on=k=>page.waitForFunction(k=>document.querySelector('[data-exo-limb]')?.dataset.exoLimb===k,k,{timeout:60000,polling:16});
    await on('stand');await pause(700);await g.shot('292-perche');
    // Look round until a road opens.
    const long=async()=>+await page.locator('[data-exo-limb=stand]').getAttribute('data-exo-road');let most=0,way=0;
    for(let i=0;i<12;i++){const n=await long();if(n>most){most=n;way=i;}await g.turn(Math.PI/6);await pause(130);}
    for(let i=0;i<way;i++){await g.turn(Math.PI/6);await pause(130);}report.canopy.road=most;
    await pause(300);await g.shot('293-route-rouge');
    // Counted in the page: a whole run can pass during one picture.
    await page.evaluate(()=>{let was;window.speeHops=0;const look=()=>{const l=document.querySelector('[data-exo-leap]'),at=l?.dataset.exoLimb;if(at==='hop'&&was!=='hop')window.speeHops++;was=at;requestAnimationFrame(look);};look();});
    await page.keyboard.down('w');
    for(let n=0;n<4;n++){if(n&&await page.locator('[data-exo-limb=stand][data-exo-road="0"]').count())break;await page.waitForFunction(()=>document.querySelector('[data-exo-limb]')?.dataset.exoLimb==='hop',null,{timeout:4000,polling:16}).catch(()=>{});await pause(330);await g.shot('294-course-'+n);await on('stand').catch(()=>{});}
    await page.keyboard.up('w');await on('stand');await pause(600);report.canopy.hops=await page.evaluate(()=>window.speeHops);assert.ok(report.canopy.hops>=Math.min(2,most),'bonds : '+report.canopy.hops);await g.shot('295-arrivee');
    await key('n');await pause(380);await g.shot('296-quitte-la-branche');await pause(400);
    // A leap straight up comes back to its limb: then down the trunk, or a leap back off the edge of a cap.
    const settled=await page.waitForFunction(()=>{const l=document.querySelector('[data-exo-leap]');return !l?'ground':l.dataset.exoLimb==='stand'&&'stand';},null,{polling:16}).then(h=>h.jsonValue());report.canopy.off=settled;
    if(settled==='stand'){await page.keyboard.down('s');await page.waitForFunction(()=>document.querySelector('[data-exo-leap]')?.dataset.exoLimb!=='stand',null,{polling:16});await pause(350);await g.shot('297-redescend');await page.keyboard.up('s');}
    await page.waitForFunction(()=>!document.querySelector('[data-exo-leap]'),null,{timeout:30000});await pause(500);await g.shot('298-au-sol');
    await g.context.close();
  },
  /** Wounds on the hide, then each way of closing them, seen from the front. */
  async soins(){
    const scars={leftArm:0,rightArm:0,leftLeg:0,rightLeg:0,torso:0};
    for(const [n,[hunter,slot,shots]] of [['jungle','leftLeg',[[24,'liquide'],[46,'seringue'],[70,'pince-et-cri']]],['city','torso',[[22,'solvant'],[42,'gel'],[70,'aiguille']]],['cleaner','rightArm',[[46,'agrafes']]],['plains','rightLeg',[[46,'cauterisation']]],['exile','leftLeg',[[30,'feuille-machee'],[68,'feuille-posee']]]].entries()){
      const g=await open('soins-'+hunter),{page,key,pause}=g;page.setDefaultTimeout(90000);
      await page.evaluate(([h,b])=>{localStorage.setItem('spee.exo.hunter',h);localStorage.setItem('spee.exo.body',b);},[JSON.stringify({version:1,hunter}),JSON.stringify({version:1,wounds:[{slot,severity:2,age:9}],scars})]);
      await g.start({...home,third:true,animals:[],hunt:{kits:2,health:40}});await pause(1200);assert.equal((await page.locator('[data-hunt-wounds]').first().getAttribute('data-hunt-wounds')),slot);
      if(!n)await g.shot('280-blesse');
      await key('h');
      for(const [k,name] of shots){await page.waitForFunction(k=>parseInt((document.querySelector('[data-hunt-treatment]')?.textContent??'').match(/(\d+) %/)?.[1]??'0')>=k,k,{timeout:60000,polling:20});await g.shot(28+String(1+n)+'-'+hunter+'-'+name);}
      await page.waitForFunction(()=>!document.querySelector('[data-hunt-treatment]')&&!document.querySelector('[data-hunt-wounds]'),null,{timeout:60000});
      const h=await g.hud();assert.equal(Number(h.huntKits),1);assert.equal(Number(h.huntHealth),100);
      if(!n){await pause(1500);await g.shot('281-jungle-releve');}
      await g.context.close();
    }
  },
  async depouille(){
    const g=await open('depouille'),{page,key,pause}=g;page.setDefaultTimeout(90000);
    await g.start({...home,third:true,animals:[stalker(9)],hunt:{kits:3},surveyed:['stalker']});
    const [take]=(await kill(g)).takes;await pause(700);await g.walkTo(take);await page.locator('[data-hunt-take]').waitFor();
    await key('p');await page.locator('[data-rites="mark"]').waitFor();await g.shot('240-rites');
    const now=()=>page.evaluate(()=>document.querySelector('[data-rites]')?.dataset.rites??'');
    const during=async(k,name)=>{await page.waitForFunction(n=>parseInt(getComputedStyle(document.querySelector('[data-rite-hold]')??document.body).getPropertyValue('--fill'))>=n,k,{timeout:60000,polling:30});await g.shot(name);};
    const seen=[],views={tooth:[[45,'241-croc']],flay:[[50,'242-ecorcher']],hide:[[60,'243-lever-la-peau']],spine:[[50,'244-colonne-arrachee'],[90,'245-colonne-levee']]};
    for(let i=0;i<10;i++){
      const rite=await now();if(!rite||rite==='none')break;seen.push(rite);
      if(rite==='claw')await key('v');
      await page.keyboard.down('e');if(rite==='claw'){await during(55,'246-griffe-dans-les-yeux');}
      for(const [k,name] of views[rite]??[])await during(k,name);
      await page.waitForFunction(r=>document.querySelector('[data-rites]')?.dataset.rites!==r,rite,{timeout:90000});await page.keyboard.up('e');await pause(200);
      if(rite==='claw')await key('v');
    }
    report.rites=seen;assert.deepEqual(seen.filter(r=>r!=='horn'&&r!=='hang'),['mark','tooth','claw','flay','hide','bone','spine']);
    // Where nothing can hold a rope, the body is carried to what can.
    if(!seen.includes('hang')){
      if(await page.locator('[data-hunt-take]').count()){await page.keyboard.down('e');await page.locator('[data-hunt-take]').waitFor({state:'detached'});await page.keyboard.up('e');await pause(500);}
      for(let i=0;i<4&&await now()!=='carry';i++){await key('p');await pause(200);}
      assert.equal(await now(),'carry');await page.keyboard.down('e');await page.locator('[data-rite-drop]').waitFor();await page.keyboard.up('e');await page.locator('[data-rite-turn]').waitFor();await g.shot('247-prise-signalee');
      for(let i=0;i<90;i++){const d=await page.evaluate(()=>({...document.querySelector('[data-rite-anchor]')?.dataset}));if(d.riteAnchor==='ready'&&Number(d.riteDistance)<1.5)break;if(d.riteTurn)await g.turn(Number(d.riteTurn));await page.keyboard.down('w');await pause(Number(d.riteDistance)<4?90:Number(d.riteDistance)<9?300:1100);await page.keyboard.up('w');await pause(90);}
      await key('p');await pause(300);assert.equal(await now(),'hang');
      await page.keyboard.down('e');await during(18,'248-corde-lancee');await during(62,'249-corps-hisse');await page.waitForFunction(()=>document.querySelector('[data-rites]')?.dataset.rites!=='hang',null,{timeout:60000});await page.keyboard.up('e');
    }
    await pause(500);await g.shot('250-se-balance');await pause(9000);await g.shot('251-suspendu');
    const row=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.rites'))?.bodies[0]);report.hung=row;assert.ok(!row||row.high>2.7);
    await g.context.close();
  },
  /** At the bench: clean a piece by its signs, wear three, and look at them on the hunter. */
  async atelier(){
    const g=await open('atelier'),{page,key,pause}=g;page.setDefaultTimeout(90000);const wait=s=>page.locator(s).first().waitFor({state:'attached'});
    await page.evaluate(s=>window.speeAboard(s),{x:0,z:29.4,yaw:Math.PI});await page.evaluate(()=>window.speePieces());await page.evaluate(()=>window.speeMount());
    await wait('[data-spee="atlas"]');await page.locator('[data-spee-action="interact"]').click();await pause(1200);await page.keyboard.down('w');await page.getByText('Atelier des trophées').first().waitFor();await pause(300);await page.keyboard.up('w');await g.shot('252-chasseur-pare');
    await key('e');await wait('[data-bench]');await pause(400);await g.shot('253-atelier');
    await page.getByRole('button',{name:'Nettoyer'}).first().click();await wait('[data-bench-work]');await page.getByRole('button',{name:'Commencer'}).click();
    const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',confirm:'Space'};let photo=false;
    for(let i=0;i<4000;i++){
      const w=await page.evaluate(()=>({...document.querySelector('[data-bench-work]')?.dataset}));if(w.benchWork!=='playing')break;
      if(keys[w.benchCue]&&Number(w.benchAt)>=.55){if(!photo){photo=true;await g.shot('254-geste');}await key(keys[w.benchCue]);await page.waitForFunction(()=>{const d=document.querySelector('[data-bench-work]')?.dataset;return !d||d.benchWork!=='playing'||!(Number(d.benchAt)>=.5)||d.benchCue==='feedback';},null,{timeout:20000});}
      else await page.waitForTimeout(25);
    }
    await pause(1500);await g.shot('255-piece-propre');await page.getByRole('button',{name:'Poser la pièce'}).click();await page.getByText('Pièce nettoyée').waitFor();
    await page.locator('[data-piece="horn"]').getByRole('button',{name:'Porter'}).click();await wait('[data-bench-worn="3"]');await g.shot('256-trois-portes');
    await page.getByRole('button',{name:'Quitter l’atelier'}).click();await wait('[data-spee="hangar"]');await pause(500);await g.shot('257-pare-de-trois');
    const kept=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.rites')));assert.equal(kept.pieces.filter(p=>p.worn).length,3);assert.equal(kept.pieces.filter(p=>p.state==='raw').length,0);
    await g.context.close();
  },
  async passerelle(){await clanRooms(['passerelle','hall']);},
  async mur(){
    // Come aboard with three trophies: carry them to the wall, then read one.
    const g=await open('mur'),{page,key,pause}=g;
    page.setDefaultTimeout(40000);
    const wait=s=>page.locator(s).first().waitFor({state:'attached'});
    await page.evaluate(s=>window.speeHangar(s),{hung:16,carried:3,systems:[home.system]});
    await page.evaluate(()=>window.speeMount());await wait('[data-spee="atlas"]');
    await page.locator('[data-spee-action="interact"]').click();await wait('[data-wall-carried="3"]');
    await pause(600);await g.shot('27-hangar');
    const before=await g.save();
    const walk=async (k,ms)=>{await page.keyboard.down(k);await pause(ms);await page.keyboard.up(k);};
    await key('v');await pause(300);
    // Out from between the two consoles, sideways, then face the aft wall.
    await walk('w',420);
    for(let i=0;i<40&&!await page.getByText('Accrocher les 3 trophées').count();i++){await walk('d',220);await pause(130);}
    await key('b');await pause(300);
    // A slow frame may overshoot the strip in front of the wall: come back to it.
    const strip=()=>page.getByText('Accrocher les 3 trophées').count();
    for(let i=0;i<30&&!await strip();i++){await walk('w',160);await pause(130);}
    await g.shot('28-approche');
    await page.getByText('Accrocher les 3 trophées').waitFor();await g.shot('29-devant-le-mur');
    await key('e');await wait('[data-wall-carried="0"][data-wall-hung="19"]');await pause(330);await g.shot('30-accrochage');
    await pause(1200);await g.shot('31-mur-garni');
    const after=await g.save();
    assert.equal(after.honor,before.honor);assert.ok(after.takes.every(t=>t.hungJd!==null));
    for(let i=0;i<30&&!await page.locator('[data-wall-sight]').count();i++){await g.turn(i<10?.13:-.13,i%10===9?-.1:0);await pause(120);}
    await wait('[data-wall-sight]');await g.shot('32-lecture');
    await key('v');await pause(300);await g.shot('33-vue-arriere');
    await page.locator('[data-spee-action="trophies"]').click();await page.locator('[data-book-trophy]').first().waitFor();
    assert.equal(await page.locator('[data-book-trophy]').count(),19);
    await page.getByRole('button',{name:'Fermer'}).click();await wait('[data-wall-hung="19"]');
    await g.context.close();
  },
  async murtactile(){
    const g=await open('murtactile',{size:[390,844],touch:true}),{page,pause}=g;
    page.setDefaultTimeout(40000);
    await page.evaluate(s=>window.speeHangar(s),{hung:30,carried:1,systems:[home.system]});
    await page.evaluate(()=>window.speeMount());await page.locator('[data-spee-action="interact"]').tap();
    await page.locator('[data-wall-carried="1"]').waitFor({state:'attached'});await pause(500);
    await g.shot('34-hangar-390');
    const over=await page.evaluate(()=>{
      const r=n=>document.querySelector('[class*='+n+']').getBoundingClientRect(),a=r('deck'),b=r('mission');
      return a.top<b.bottom&&a.left<b.right||a.right>innerWidth;
    });
    assert.equal(over,false);
    await g.context.close();
  },
  async vestiges(){
    const ruin=(kind,at,look,more)=>({...home,animals:[],third:false,ruin:{kind,at,look,...more}});
    const far=await open('vestiges');
    await far.start(ruin('circle',[7,27],[0,0]));await far.pause(400);
    assert.match(await far.page.locator('[data-ruin-range]').textContent(),/Vestiges/);
    await far.shot('35-cercle');await far.context.close();
    const g=await open('vestiges'),{page,key,pause}=g;
    await g.start(ruin('circle',[7.3,7.3],[0,0]));await pause(300);
    const button=page.locator('[data-exo-action="read"]');await button.waitFor();
    await g.shot('36-stele-proche');
    await key('e');await page.locator('[data-stela-read="1"]').waitFor();await pause(200);
    assert.ok(await page.locator('[data-stela] svg[aria-label="signe inconnu"]').count()>0);
    await g.shot('37-lecture');
    await key('e');await page.locator('[data-stela]').waitFor({state:'detached'});
    const kept=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.ruins')));
    assert.equal(kept.visits[0].read.length,1);
    await g.context.close();
  },
  async sanctuaire(){
    const far=await open('sanctuaire');
    await far.start({...home,animals:[],ruin:{kind:'sanctuary',at:[5,27],look:[0,0],read:[0,1,3],others:1}});await far.pause(400);
    await far.shot('38-sanctuaire');await far.context.close();
    const g=await open('sanctuaire'),{page,key,pause}=g;
    await g.start({...home,animals:[],third:false,ruin:{kind:'sanctuary',at:[0,-11.6],look:[0,0],read:[0,1,3],others:2}});await pause(300);
    await key('e');await page.locator('[data-stela-read="4"]').waitFor();
    assert.match(await page.locator('[data-stela]').textContent(),/Site lu en entier/);
    await g.shot('39-site-complet');
    await key('e');await key('l');await page.getByRole('button',{name:'Vestiges',exact:true}).click();
    assert.equal(await page.locator('[data-book-ruin="4"]').count(),3);
    await g.shot('40-registre-vestiges');
    await g.context.close();
  },
  async porte(){
    const g=await open('porte'),{key,pause}=g;
    await g.start({...home,animals:[],ruin:{kind:'gate',at:[1,17],look:[0,-10]}});await pause(400);
    await g.shot('41-porte');
    await key('t');await pause(300);await g.shot('42-porte-thermique');
    await g.context.close();
  },
  async steletactile(){
    const g=await open('steletactile',{size:[390,844],touch:true}),{page,pause}=g;
    page.setDefaultTimeout(40000);
    await g.start({...home,animals:[],third:false,ruin:{kind:'circle',at:[7.3,7.3],look:[0,0]}});await pause(300);
    await g.shot('43-stele-390');
    assert.equal(await page.evaluate(()=>{
      const r=n=>document.querySelector('[class*='+n+']').getBoundingClientRect(),a=r('bearing'),hit=b=>a.top<b.bottom&&a.bottom>b.top&&a.left<b.right&&a.right>b.left;
      return hit(r('mission'))||hit(r('telemetry'));
    }),false);
    await page.locator('[data-exo-action="read"]').tap();await page.locator('[data-stela-read="1"]').waitFor();await pause(200);
    await g.shot('44-lecture-390');
    const box=await page.locator('[data-stela]').boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=390);
    await page.locator('[data-stela] button').tap();await page.locator('[data-stela]').waitFor({state:'detached'});
    await g.context.close();
  },
  async appels(){
    // Promise on the deck, then a kept word: accept, reload the page with the deed done, report.
    const g=await open('appels'),{page,pause}=g;
    page.setDefaultTimeout(40000);
    const calls=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.calls')));
    const aboard=async()=>{
      await page.evaluate(()=>window.speeMount());await page.locator('[data-spee-action="interact"]').click();
      await page.locator('[data-spee-action="trophies"]').click();
    };
    await page.evaluate(s=>window.speeHangar(s),{hung:0,carried:0,systems:[home.system]});
    await aboard();await page.locator('[data-call-offer]').first().waitFor();
    assert.equal(await page.locator('[data-call-offer]').count(),3);
    await g.shot('45-appels');
    await page.locator('[data-call-offer] button').first().click();await page.locator('[data-call-active][data-call-met=false]').waitFor();
    await g.shot('46-appel-accepte');
    const promised=await calls();assert.equal(promised.active.start.takes,0);
    // Three trophies later. Only the register of the hunt changes.
    await page.evaluate(()=>window.speeHangar({hung:0,carried:8,systems:['sys-c0de2a7b104f']}));
    await page.evaluate(r=>localStorage.setItem('spee.exo.calls',JSON.stringify(r)),{...promised,active:{...promised.active,kind:'alpha'}});
    await page.reload();await aboard();
    const honor=(await g.save()).honor;
    await page.locator('[data-call-met=true]').waitFor();await g.shot('47-parole-tenue');
    await page.locator('[data-call-report]').click();await page.locator('[data-call-marks="1"]').waitFor();
    await g.shot('48-marque');
    await page.getByRole('button',{name:'Fermer'}).click();await pause(200);
    const saved=await calls(),hunt=await g.save();
    assert.equal(saved.active,null);assert.equal(saved.done.length,1);assert.equal(hunt.honor,honor);assert.equal(hunt.kits,3);
    await g.context.close();
  },
  async appelstactile(){
    const g=await open('appelstactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(40000);
    await g.start({...home,animals:[],call:'stones'});
    await page.locator('[data-call-line="stones"]').waitFor({state:'attached'});await g.shot('51-chasse-390');
    await page.locator('[data-hunt-action="book"]').tap();await page.getByRole('button',{name:'Appels',exact:true}).tap();
    await page.locator('[data-call-active="stones"]').waitFor();await g.pause(400);await g.shot('49-appel-390');
    assert.equal(await page.evaluate(()=>{const p=document.querySelector('[role=dialog]');return p.scrollWidth>p.clientWidth;}),false);
    await page.locator('[data-call-drop]').tap();await page.locator('[data-call-offer]').first().waitFor();await g.shot('50-appels-390');
    await g.context.close();
  },
  /** Relief of each biome, from the foot of the walls and from the crests. SPEE_QA_BIOME narrows the list. */
  /** The leap: loaded legs, the arc, the landing, then a leap seen through the mask. */
  async saut(){
    const g=await open('saut'),{page}=g,till=async (selector,label)=>{await page.evaluate(s=>window.speeHold(s),selector);await page.waitForFunction(()=>window.speeHeld(),null,{polling:30});if(label)await g.shot(label);};
    await g.start({...home,sky:{biome:'jungle',sun:.45,cover:.35},vista:'foot',animals:[],third:true});
    const g0=Number(await page.locator('[data-exo-gravity]').getAttribute('data-exo-gravity'));assert.ok(g0>.04&&g0<1,'gravité '+g0);
    const where=()=>page.evaluate(()=>{const d=document.querySelector('[data-exo-lat]').dataset;return [d.exoLat,d.exoLon].join();}),from=await where();
    await page.keyboard.down('w');await page.keyboard.down('n');
    await till('[data-exo-leap=crouch]');await g.go();await g.pause(700);await page.evaluate(()=>window.speeFreeze());await g.shot('230-charge');
    await page.keyboard.up('n');await g.go();
    await till('[data-exo-leap=air]','231-envol');await g.go();await g.pause(420);await page.evaluate(()=>window.speeFreeze());await g.shot('232-sommet');
    const high=Number(await page.locator('[data-exo-leap]').getAttribute('data-exo-high'));assert.ok(high>1.5,'hauteur '+high);await g.go();
    await g.key('f');await till('[data-ready=true]');await g.go();await g.pause(200);await page.evaluate(()=>window.speeFreeze());await g.shot('233-lames-pretes');await g.go();
    await page.waitForFunction(()=>!document.querySelector('[data-exo-leap]'),null,{polling:30});await g.shot('234-reception');
    await page.keyboard.up('w');assert.notEqual(await where(),from);await g.context.close();
  },
  /** On a moon the light pull carries far, and the fall is slow. */
  async sautlune(){
    const g=await open('sautlune'),{page}=g;
    await g.start({...home,moon:true,animals:[],third:true});
    const pull=Number(await page.locator('[data-exo-gravity]').getAttribute('data-exo-gravity'));assert.ok(pull<.27,'gravité '+pull);
    const from=await page.evaluate(()=>window.speeTime());
    await page.keyboard.down('w');await page.keyboard.down('Shift');await page.keyboard.down('Space');await g.pause(700);await page.keyboard.up('Space');await page.keyboard.up('Shift');
    await page.waitForFunction(()=>document.querySelector('[data-exo-leap=air]'),null,{polling:20});await g.pause(1500);await g.shot('240-saut-lune');
    const high=Number(await page.locator('[data-exo-leap]').getAttribute('data-exo-high'));
    await page.getByText('Bondir encore · Plonger').waitFor();await g.key('n');
    await page.waitForFunction(()=>!document.querySelector('[data-exo-leap]'),null,{polling:20});
    const spent=await page.evaluate(()=>window.speeTime())-from;console.log('gravité',pull,'hauteur',high,'durée',Math.round(spent),'ms');assert.ok(high>4&&spent<9000);
    await page.keyboard.up('w');await g.context.close();
  },
  /** A wall taken in flight, then left by a second bound. */
  async sautparoi(){
    const g=await open('sautparoi'),{page}=g;
    await g.start({...home,sky:{biome:'desert',sun:.45,cover:.2},vista:'wall',animals:[],third:true});
    const floor=()=>page.evaluate(()=>+document.querySelector('[data-exo-ground]').dataset.exoGround),from=await floor();
    await page.keyboard.down('w');
    for(let i=0;i<4;i++){
      await page.keyboard.down('n');await g.pause(620);await page.keyboard.up('n');
      await page.waitForFunction(()=>document.querySelector('[data-exo-leap=air]'),null,{polling:20});await g.pause(260);if(i===1)await g.shot('235-paroi-vol');
      await page.waitForFunction(()=>!document.querySelector('[data-exo-leap]'),null,{polling:20});if(i===1)await g.shot('236-paroi-prise');
    }
    await page.keyboard.up('w');const rise=await floor()-from;console.log('montée en quatre bonds',rise.toFixed(1),'m');assert.ok(rise>4,'montée '+rise);
    await g.context.close();
  },
  /** The blades fall with the hunter on a prey. */
  async plongeon(){
    const g=await open('plongeon'),{page}=g;
    await g.start({...home,third:true,animals:[{...stalker(9),niche:'grazer'}],surveyed:['grazer']});
    await page.keyboard.down('w');await page.keyboard.down('n');await g.pause(420);await page.keyboard.up('n');
    await page.waitForFunction(()=>document.querySelector('[data-exo-leap=air]'),null,{polling:20});await g.key('1');
    await page.waitForFunction(()=>!document.querySelector('[data-exo-leap]'),null,{polling:20});await g.shot('237-plongeon');
    await page.keyboard.up('w');await g.pause(300);
    const s=await page.evaluate(()=>({...document.querySelector('[data-hunt-health]').dataset}));console.log(JSON.stringify(s));await g.context.close();
  },
  async sauttactile(){
    const g=await open('sauttactile',{size:[390,844],touch:true}),{page}=g;
    await g.start({...home,third:true,animals:[stalker(22)],hunt:{health:62},surveyed:['stalker']});
    const b=page.getByRole('button',{name:'Bondir'});await b.waitFor();
    await b.dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true});await page.waitForFunction(()=>document.querySelector('[data-exo-leap=crouch]'),null,{polling:20});await g.pause(500);
    await g.shot('238-saut-390');const over=await g.overlaps();
    await b.dispatchEvent('pointerup',{pointerId:1,pointerType:'touch',isPrimary:true});
    await page.waitForFunction(()=>document.querySelector('[data-exo-leap=air]'),null,{polling:20});await g.shot('239-vol-390');
    assert.deepEqual(over,[]);await g.context.close();
  },
  async relief(){
    for(const biome of (process.env.SPEE_QA_BIOME||'jungle,fungal,desert,ice,volcano,ocean,swamp,ruins').split(','))
      for(const vista of (process.env.SPEE_QA_VISTA||'foot,crest,wall,air').split(',')){
        const name=`relief-${biome}-${vista}`,g=await open(name,{size:[1280,720]});
        await (vista==='air'?skyStart(g):g.start)({...home,sky:{biome,sun:.45,cover:.35},vista:/^repere/.test(vista)?'repere':vista==='air'?'foot':vista,nth:+(vista.slice(6)||0),...vista==='air'&&{altitude:110},animals:[],third:true,quality:'high'});
        await g.turn(0,{foot:.16,wall:.3,air:.1,crest:-.05}[vista]??.16);
        await g.pause(500);await g.shot(name);
        await g.context.close();
      }
  },
  /** One world per signature: SPEE_QA_OWN=fleuves:fleuve,cristal:repere0,cristal:dedans … (signature:view[:sun]). */
  async mondes(){
    const views=(process.env.SPEE_QA_OWN||'fleuves:fleuve,cristal:repere-geode,cristal:dedans-geode,cathedrale:plaine,dos:colosse,ilots:repere-ilots').split(',').map(v=>v.split(':'));
    for(const [own,vista,sun='.45'] of views){
      const [view,mark]=vista.split('-');
      const name=`monde-${own}-${vista}`,g=await open(name,{size:[1280,720]});
      await g.start({...home,sky:{own,sun:+sun,cover:.35},...view==='colosse'?{titan:{plan:mark||'montagne',distance:150,side:1}}:{vista:view,mark},animals:[],third:view!=='dedans',quality:'high'});
      assert.equal(await g.page.locator('[data-exo-signature]').getAttribute('data-exo-signature'),own);
      await g.turn(0,{fleuve:.1,repere:.2,dedans:.22,plaine:.08,colosse:.14}[view]);
      await g.pause(500);await g.shot(name);await g.context.close();
    }
  },
  /** Cities: SPEE_QA_CITY=neon:rue:-.4,ivoire:toit:.5 … (style:view:sun). */
  async cites(){
    const spots={rue:{at:[0,-120],look:[0,0]},place:{at:[0,-37],look:[0,0]},toit:{at:'roof',look:[0,0]},porte:{at:[3,-430],look:[0,0]},loin:{at:[300,-1500],look:[0,0]},ciel:{at:[200,-900],look:[0,0]}};
    for(const [style,view,sun='.45'] of (process.env.SPEE_QA_CITY||'neon:rue:-.4').split(',').map(v=>v.split(':'))){
      const name=`cite-${style}-${view}-${+sun<0?'nuit':'jour'}`,g=await open(name,{size:[1280,720]});
      await (view==='ciel'?skyStart(g):g.start)({...home,city:{style,sun:+sun,...spots[view]},animals:[],third:true,quality:process.env.SPEE_QA_QUALITY||'high',...view==='ciel'?{altitude:420}:{}});
      await g.turn(0,{rue:.1,place:.12,toit:-.02,porte:.12,loin:.05,ciel:-.25}[view]);
      await g.pause(700);await g.shot(name);
      (report.cites??={})[name]=await g.page.evaluate(()=>({...document.querySelector('[data-city]')?.dataset,range:document.querySelector('[data-city-range]')?.dataset.cityRange}));
      await g.context.close();
    }
  },
  /** The law of the streets: a notice taken at a terminal, then a sentinel that aims, fires and falls. */
  async citeloi(){
    const g=await open('citeloi',{size:[1280,720]}),{page}=g,style=process.env.SPEE_QA_STYLE||'neon';page.setDefaultTimeout(60000);
    await g.start({...home,city:{style,sun:-.4,at:[5,2.6],look:[5,8]},animals:[],third:true,quality:'high',hunt:{health:100,kits:3}});
    await page.locator('[data-exo-action=consult]').waitFor();await g.shot('200-borne');
    await g.key('e');await page.locator('[data-city-notice]').waitFor();await g.shot('201-avis');
    await g.key('e');await page.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.cities')||'{}').contract);
    await page.keyboard.down('s');await page.locator('[data-city-wanted]').waitFor();await g.pause(500);await page.keyboard.up('s');await g.pause(400);await g.shot('202-piste');
    report.avis=await page.evaluate(()=>({...document.querySelector('[data-city-wanted]').dataset}));
    await g.context.close();
  },
  async citecombat(){
    const g=await open('citecombat',{size:[1280,720]}),{page}=g,style=process.env.SPEE_QA_STYLE||'neon';page.setDefaultTimeout(60000);
    await g.start({...home,city:{style,sun:-.4,at:[0,-120],look:[0,0]},animals:[],third:true,quality:'high',hunt:{health:100,kits:3}});
    const seen=()=>page.evaluate(()=>{const f=document.querySelector('[data-city-foe]')?.dataset;return {hp:f?+f.cityFoeHp:null,mode:f?.cityFoeMode,kind:f?.cityFoe,level:document.querySelector('[data-city]')?.dataset.cityLevel};});
    await page.waitForFunction(()=>document.querySelector('[data-city-foe-mode=tell]'));await g.shot('203-vise');
    let hurt=false,s=await seen();
    for(let i=0;i<26;i++){
      await g.key('r');await g.pause(140);if(i===1)await g.shot('204-echange');await g.pause(260);
      const n=await seen();if(n.hp!==null&&n.hp<1&&!hurt){hurt=true;await g.shot('205-touche');}
      if(hurt&&(n.hp===null||n.hp===1)&&s.hp<1)break;
      s=n;
    }
    assert.ok(hurt,'la sentinelle est touchée');report.combat=await seen();await g.shot('206-apres');
    await g.context.close();
  },
  async citetactile(){
    const g=await open('citetactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,city:{style:'ivoire',sun:.45,at:[5,2.6],look:[5,8]},animals:[],quality:'eco'});
    await page.locator('[data-exo-action=consult]').tap();await page.locator('[data-city-notice]').waitFor();await g.shot('207-avis-390');
    await page.locator('[data-city-notice] button').tap();await page.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.cities')||'{}').contract);
    await g.pause(400);await g.shot('208-apres-390');report.citetactile=await g.overlaps();
    await g.context.close();
  },
  /** Sky, light and weather: each view stands under a real sky of the catalogue. */
  async ciel(){
    const wanted=(process.env.SPEE_QA_SKY||Object.keys(skies).join()).split(',');
    for(const name of wanted){
      const {pitch=0,...stage}=skies[name],g=await open('ciel-'+name,{size:[1280,720]});
      g.page.setDefaultTimeout(60000);
      await g.page.evaluate(s=>window.speeStage(s),{...home,animals:[],quality:process.env.SPEE_QA_QUALITY||'high',third:false,...stage});
      await g.page.evaluate(()=>window.speeMount());
      await g.page.waitForFunction(()=>document.querySelector('[data-exo-phase]')||[...document.querySelectorAll('button')].some(b=>b.textContent==='Reprendre'));
      const resume=g.page.getByRole('button',{name:'Reprendre',exact:true});
      if(await resume.count())await resume.click();
      await g.page.locator('[data-exo-phase]').waitFor({state:'attached'});
      if(pitch)await g.turn(0,pitch);
      await g.pause(300);await g.shot('ciel-'+name);
      // Software rendering here: useful to compare tiers with each other, not as a real frame rate.
      (report.ciel??={})[name]=await g.page.evaluate(()=>new Promise(done=>{let n=0;const from=performance.now();
        const tick=()=>{n++;const t=performance.now()-from;if(t>2500)done(Math.round(t/n));else requestAnimationFrame(tick);};requestAnimationFrame(tick);}));
      await g.context.close();
    }
  },
  /** The air of a world: the mask sees the storm come, the mesh drains, the body suffers, the shuttle shelters. */
  async climat(){
    const g=await open('climat',{size:[1280,720]}),{page}=g,edge=()=>page.evaluate(()=>({...document.querySelector('[data-climate-guard]')?.dataset}));
    page.setDefaultTimeout(240000);
    await g.start({...home,sky:{world:'planet-nivalis-k',biome:'ice',sun:.45,storm:'soon'},third:true,quality:'eco',guard:64,away:20,animals:[]});
    await page.locator('[data-climate-storm=soon]').waitFor({state:'attached'});await g.pause(400);await g.shot('200-annonce');
    const soon=await edge();assert.equal(soon.climateGuard,'64');assert.ok(+soon.climateLoad>0&&+soon.climateLoad<.4);
    await page.locator('[data-climate-storm=here]').waitFor({state:'attached'});await g.pause(9000);await g.shot('201-blizzard');
    const storm=await edge();assert.ok(+storm.climateGuard<64&&+storm.climateLoad>.5,JSON.stringify(storm));
    await g.turn(Math.PI);await page.keyboard.down('w');
    await page.locator('[data-climate-shelter]').waitFor({state:'attached'});await page.keyboard.up('w');
    const from=+(await edge()).climateGuard;await g.pause(3000);await g.shot('202-abri');
    const roof=await edge();assert.equal(roof.climateLoad,'0.00');assert.ok(+roof.climateGuard>from);
    report.climat={soon,storm,roof};await g.context.close();
  },
  async climatvide(){
    const g=await open('climatvide',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(100000);
    await g.start({...home,sky:{world:'planet-naraka-theta',biome:'swamp',sun:.4,storm:'here'},third:true,quality:'high',guard:4,away:60,animals:[]});
    await page.locator('[data-climate-guard="0"]').waitFor({state:'attached'});
    await page.waitForFunction(()=>+document.querySelector('[data-hunt-health]').dataset.huntHealth<97);await g.shot('203-filtre');
    assert.equal((await g.hud()).huntVeil,'false');await g.context.close();
  },
  /** One look at the storm of several worlds. SPEE_QA_WORLD chooses others. */
  async tempetes(){
    for(const world of (process.env.SPEE_QA_WORLD||'planet-serekh-9,planet-fulmen,planet-cinder-ashen,moon-khepri,planet-noctis-4,planet-mycora-v').split(',')){
      const g=await open('tempetes',{size:[1280,720]});g.page.setDefaultTimeout(60000);
      await g.start({...home,sky:{world,biome:'',sun:.45,storm:'here'},third:true,quality:'high',guard:45,away:40,animals:[]});
      await g.pause(1500);await g.shot('204-'+world);await g.context.close();
    }
  },
  /** The hound seeks, points, flushes and holds the beast at bay; the hunter takes it. */
  async chien(){
    for(const breed of (process.env.SPEE_QA_CHIEN||'cornu,tresse').split(',')){
      const g=await open('chien',{size:[1280,720]}),{page}=g,state=()=>page.locator('[data-hound]').getAttribute('data-state');page.setDefaultTimeout(400000);
      await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'jungle',sun:.6,cover:.25},hound:{breed,distance:3.4,bearing:.55},animals:[stalker(24,-.12)],third:true,quality:'eco'});
      await page.locator('[data-hound]').waitFor();await g.key('c');await g.pause(300);await g.shot('330-'+breed+'-au-pied');
      await g.key('y');await page.locator('[data-hound-order=seek]').waitFor();await g.pause(900);await g.shot('331-'+breed+'-cherche');
      await page.locator('[data-hound][data-state=point]').waitFor();await g.pause(500);await g.shot('332-'+breed+'-marque');
      await g.key('y');await page.locator('[data-hound-order=flush]').waitFor();
      await page.locator('[data-hound][data-state=bay]').waitFor();
      for(let i=0;i<6;i++){const a=Number(await page.locator('[data-hound-prey]').getAttribute('data-hound-prey'));if(Math.abs(a)>.12)await g.turn(a,0,.6);}await g.pause(500);await g.shot('333-'+breed+'-abois');
      (report.chien??={})[breed]={state:await state(),distance:Number(await page.locator('[data-hound]').getAttribute('data-hound-distance'))};
      await g.key('y');await page.locator('[data-hound-order=heel]').waitFor();
      await g.context.close();
    }
  },
  /** Saar and Vek: out of the shuttle, on the trail, around the beast, in the way of a charge, down and tended, then on their page. */
  async compagnons(){
    const pick=(process.env.SPEE_QA_LIEUX??'suivre,piste,couvrir,soin,page,tactile').split(','),near={...home,third:true,party:['saar','vek'],sky:{biome:process.env.SPEE_QA_BIOME||'jungle',sun:.6,cover:.25},quality:process.env.SPEE_QA_QUALITY||'high'};
    const there=p=>p.locator('[data-party="2"]').waitFor(),face=async(g,id)=>{for(let i=0;i<4;i++){const t=await g.page.locator('[data-partner='+id+']').getAttribute('data-partner-turn');if(Math.abs(+t)>.15)await g.turn(+t,0,.5);}};
    if(pick.includes('suivre')){
      const g=await open('compagnons',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(200000);await g.start({...near,animals:[],hunt:{health:100,kits:1}});await there(page);
      await g.pause(3500);await face(g,'saar');await g.pause(600);await g.shot('270-a-vos-cotes');await face(g,'vek');await g.pause(400);await g.shot('271-vek');
      await page.keyboard.down('w');await g.pause(1500);await g.shot('272-en-marche');await page.keyboard.up('w');await g.context.close();
    }
    if(pick.includes('piste')){
      const g=await open('piste',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(400000);await g.start({...near,animals:[stalker(34,0)],hunt:{health:100,kits:1}});await there(page);await page.getByRole('button',{name:'Je connais la chasse'}).click();
      await g.key('i');await page.locator('[data-party-order=track]').waitFor();
      await page.locator('[data-party-point]').waitFor();await face(g,'vek');await g.pause(400);await g.shot('273-vek-montre');
      await g.key('i');await page.locator('[data-party-holds]').waitFor();const sight=async()=>{for(let i=0;i<4;i++){const a=await page.locator('[data-party-prey]').getAttribute('data-party-prey',{timeout:9000}).catch(()=>0);if(Math.abs(+a)>.1)await g.turn(+a,0,.5);}};await sight();
      for(let i=0;i<14&&+(await page.locator('[data-party-prey-distance]').getAttribute('data-party-prey-distance').catch(()=>0))>11;i++){await page.keyboard.down('w');await g.pause(700);await page.keyboard.up('w');}
      await sight();await g.shot('274-le-verrou');await g.context.close();
    }
    if(pick.includes('couvrir')){
      const g=await open('couvrir',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(200000);await g.start({...near,animals:[stalker(13)],hunt:{health:100,kits:1}});await there(page);await page.getByRole('button',{name:'Je connais la chasse'}).click({timeout:9000}).catch(()=>{});
      await g.key('Shift+I');await page.locator('[data-party-order=guard]').waitFor();await g.turn(.5,0,.5);await page.getByText('brise la charge').first().waitFor();await g.shot('275-charge-brisee');await g.context.close();
    }
    if(pick.includes('page')){
      const g=await open('page-compagnons',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(90000);await g.start({...near,party:['vek'],animals:[],hunt:{health:100,kits:1}});
      await page.keyboard.press('l');await page.getByRole('button',{name:'Chasseur',exact:true}).click();await g.pause(400);await g.shot('276-page');
      await page.locator('[data-partner-ask=saar]').click();await page.locator('[data-partner-ask=saar][aria-pressed=true]').waitFor();
      assert.deepEqual(await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.party'))),{version:1,along:['saar','vek']});await g.context.close();
    }
    if(pick.includes('tactile'))for(const [name,size] of [['portrait',[390,844]],['couche',[844,390]]]){
      const g=await open('compagnons-'+name,{size,touch:true}),{page}=g;page.setDefaultTimeout(120000);await g.start({...near,party:null,quality:'eco',animals:[],hunt:{health:100,kits:1}});await there(page);
      await page.locator('[data-outing]').waitFor();await g.pause(400);await g.shot('277-'+name);await page.getByRole('button',{name:'Ordres',exact:true}).click();await g.pause(200);await g.shot('278-ordres-'+name);
      await page.locator('[data-party-act=guard]').click();await page.locator('[data-party-order=guard]').waitFor();await g.context.close();
    }
  },
  /** Three horned hounds: beside the hunter, then all around the beast. */
  async meute(){
    const g=await open('meute',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(400000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.55,cover:.2},hound:{breed:'cornu',mates:2,distance:3.4,bearing:.5,bond:60},animals:[stalker(26,-.1)],third:true,quality:process.env.SPEE_QA_QUALITY||'high'});
    await page.locator('[data-hound-mate]').nth(1).waitFor();await g.key('c');await g.pause(700);await g.shot('340-meute-au-pied');
    await g.key('y');await page.locator('[data-hound][data-state=point]').waitFor();await g.shot('341-meute-marque');
    await g.key('y');await page.locator('[data-hound][data-state=bay]').waitFor();
    for(let i=0;i<4;i++){const a=Number(await page.locator('[data-hound-prey]').getAttribute('data-hound-prey'));if(Math.abs(a)>.12)await g.turn(a,0,.6);}await g.pause(900);await g.shot('342-meute-abois');
    report.meute={mates:await page.locator('[data-hound-mate]').count()};assert.equal(report.meute.mates,2);await g.context.close();
  },
  /** Beside the hunter: the body, the wound, the dressing. */
  async chiensoin(){
    const g=await open('chiensoin',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(90000);
    await g.start({...home,sky:{biome:'desert',sun:.5,cover:.2},hound:{breed:'cornu',distance:2.1,bearing:.35,health:0,down:true},hunt:{health:100,kits:1},animals:[],third:true,quality:'high'});
    await page.locator('[data-hound][data-down]').waitFor();await g.pause(500);await g.shot('334-a-terre');
    await g.key('h');await page.locator('[data-hound]:not([data-down])').waitFor();await g.pause(900);await g.shot('335-releve');
    assert.equal((await g.hud()).huntKits,'0');
    await g.key('l');await page.getByRole('button',{name:'Chenil',exact:true}).click();await page.locator('[data-kennel-hound]').waitFor();await g.shot('336-chenil');
    assert.equal(await page.locator('[data-kennel-adopt]:not([disabled])').count(),0,'pas de trophée, pas d’autre chien');
    await g.context.close();
  },
  async lancerapportee(){
    const g=await open('lancerapportee',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(400000);
    await g.start({...home,sky:{biome:'desert',sun:.5,cover:.2},hound:{breed:'tresse',distance:3,bearing:.5},animals:[stalker(26)],surveyed:['stalker'],third:true,quality:'eco'});
    await g.key('2');await page.locator('[data-hunt-spear]').waitFor({state:'attached'});await g.pause(1200);await g.key('y');
    await page.locator('[data-hound][data-state=back]').waitFor();await page.waitForFunction(()=>Number(document.querySelector('[data-hound]').dataset.houndDistance)<9,null,{polling:60});await g.shot('337-rapporte');
    await page.locator('[data-hound]:not([data-state=back])').waitFor();await g.context.close();
  },
  async chientactile(){
    const g=await open('chientactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(90000);
    await g.start({...home,hound:{breed:'tresse',distance:3,bearing:.45,health:70},animals:[stalker(40,.1)],hunt:{health:62},third:true});
    await page.locator('[data-hound]').waitFor();await g.pause(600);await g.shot('338-chien-390');assert.deepEqual(await g.overlaps(),[]);
    await page.getByRole('button',{name:'Ordres',exact:true}).tap();await g.pause(200);await g.shot('339-ordres-390');assert.deepEqual(await g.overlaps(),[]);
    await page.locator('[data-hound-act=guard]').tap();await page.locator('[data-hound-order=guard]').waitFor();await g.context.close();
  },
  /** Falling stones and the great migration, at their real dates. */
  async meteores(){
    const only=process.env.SPEE_QA_EVENT?.split(',');
    for(const [name,event] of [['ciel',{kind:'sky',sun:-.4,up:.75}],['chute',{kind:'stone',sun:-.3,age:-7,distance:27,up:.6,sky:true}],['cratere',{kind:'stone',sun:-.2,age:4,distance:4}],['jour',{kind:'stone',sun:.45,age:50,distance:2.4}]]){
      if(only&&!only.includes(name))continue;
      const g=await open('meteores-'+name,{size:[1280,720]}),{page}=g;page.setDefaultTimeout(120000);
      await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.3,cover:.1},event,animals:[],third:true,quality:'high',hunt:{health:100}});
      if(name==='ciel'){await page.locator('[data-event-shower=on]').waitFor({state:'attached'});for(let i=0;i<6;i++){await g.pause(300);await g.shot('400-ciel-'+i);}}
      if(name==='chute'){await page.locator('[data-event-impact]').waitFor({state:'attached'});await g.shot('401-chute');await g.pause(350);await g.shot('401-chute-b');await page.locator('[data-event-impact]').waitFor({state:'detached'});await g.shot('402-impact');await g.pause(500);await g.shot('403-poussiere');}
      if(name==='cratere'){await g.pause(500);await g.shot('404-braise');}
      if(name==='jour'){
        await g.pause(500);await g.shot('405-cratere-jour');
        await page.keyboard.down('w');await page.locator('[data-exo-action=harvest]').waitFor({state:'attached'});await page.keyboard.up('w');await g.shot('406-ramasser');
        await g.key('e');await page.locator('[data-exo-action=harvest]').waitFor({state:'detached'});await g.pause(300);await g.shot('407-pris');
        const raw=JSON.parse(await page.evaluate(async()=>await window.speeRecord('spee.exo.events')));assert.equal(raw.taken.length,1);
      }
      await g.context.close();
    }
  },
  async migration(){
    const only=process.env.SPEE_QA_EVENT?.split(',');
    for(const [name,event] of [['flanc',{kind:'herd',sun:.5,distance:24}],['milieu',{kind:'herd',sun:.5,distance:0,ahead:-22}],['charge',{kind:'herd',sun:.35,distance:15,ahead:-20}]]){
      if(only&&!only.includes(name))continue;
      const g=await open('migration-'+name,{size:[1280,720]}),{page}=g;page.setDefaultTimeout(120000);
      await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.5,cover:.2},event,animals:[],third:true,quality:'high',hunt:{health:100,charge:100}});
      await page.locator('[data-event-herd]').waitFor({state:'attached'});await g.pause(900);await g.shot('410-'+name);
      if(name==='milieu'){await page.locator('[data-event-herd][data-amid]').waitFor({state:'attached'});await g.shot('411-couvert');}
      if(name==='charge'){await page.keyboard.down('Shift');await page.keyboard.down('w');await page.locator('[data-event-herd][data-panic]').waitFor({state:'attached'});await page.keyboard.up('w');await page.keyboard.up('Shift');await g.pause(1200);await g.shot('412-emballee');}
      (report.migration??={})[name]=await page.locator('[data-event-herd]').evaluate(n=>({...n.dataset}));
      await g.context.close();
    }
  },
  /** Each anger of a world, where it stands and when it strikes. */
  async catastrophes(){
    const only=process.env.SPEE_QA_EVENT?.split(',');
    const all={tornade:['jungle',30,46,.16],trombe:['ocean',30,55,.12],brasier:['volcano',30,40,.12],derviche:['desert',30,42,.12],volute:['fungal',30,42,.12],tsunami:['ocean',9,10,.03],boue:['jungle',7,10,0],avalanche:['ice',8,10,.03],nuee:['volcano',9,10,.05],dune:['desert',8,10,0],floraison:['fungal',8,10,0],
      crue:['jungle',70,40,-.05],acide:['fungal',70,40,-.05],seisme:['desert',16,9,-.2],craquement:['ice',16,9,-.2],eruption:['volcano',42,62,.12],cryovolcan:['ice',30,16,.1],geysers:['volcano',30,16,.1],foudre:['desert',22,30,.12,-.25],pluieacide:['fungal',40,30,.02],diamants:['ice',40,30,.02],cristaux:['ruins',34,5,0],apesanteur:['ruins',40,20,.08],magnetar:['desert',26.6,60,.2,-.2]};
    for(const [name,[biome,t,distance,up,sun=.45]] of Object.entries(all)){
      if(only&&!only.includes(name))continue;
      const g=await open('catastrophe-'+name,{size:[1280,720]}),{page}=g;page.setDefaultTimeout(120000);
      await g.start({...home,sky:{biome,sun:.3,cover:.2},wrath:{kind:name,sun,t,distance,up},animals:[],third:true,quality:'high',hunt:{health:100,charge:100}});
      await page.locator(`[data-wrath=${name}]`).waitFor({state:'attached'});
      const row=(report.catastrophes??={})[name]={};
      for(let i=0;i<(['tsunami','boue','avalanche','nuee','dune','floraison','foudre','cristaux'].includes(name)?4:2);i++){await g.pause(name==='foudre'?250:500);await g.shot(`420-${name}-${i}`);row[i]=await page.locator('[data-wrath]').evaluate(n=>({...n.dataset,said:n.textContent}));}
      row.draw=await page.evaluate(()=>window.__qa?.info?.()??null);
      await g.context.close();
    }
  },
  async catastrophetactile(){
    const g=await open('catastrophetactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(120000);
    await g.start({...home,sky:{biome:'ocean',sun:.3,cover:.2},wrath:{kind:'tsunami',sun:.45,t:6,distance:10},animals:[],third:true,hunt:{health:62}});
    await page.locator('[data-wrath-alert]').waitFor({state:'attached'});await g.pause(600);await g.shot('430-tsunami-390');assert.deepEqual(await g.overlaps(),[]);await g.context.close();
  },
  async evenementtactile(){
    const g=await open('evenementtactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(120000);
    await g.start({...home,sky:{biome:'desert',sun:.5,cover:.2},event:{kind:'herd',sun:.5,distance:22},animals:[],third:true,hunt:{health:62}});
    await page.locator('[data-event-herd]').waitFor({state:'attached'});await g.pause(900);await g.shot('413-migration-390');assert.deepEqual(await g.overlaps(),[]);await g.context.close();
  },
  async climattactile(){
    const g=await open('climattactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,sky:{world:'planet-nivalis-k',biome:'ice',sun:.45,storm:'here'},guard:22,hunt:{health:62},animals:[]});
    await page.locator('[data-climate-storm=here]').waitFor({state:'attached'});await g.pause(1200);await g.shot('205-blizzard-390');
    assert.deepEqual(await g.overlaps(),[]);await g.context.close();
  },
  /** The fauna from close by: calm grazers, a stalker, an alpha that warns. */
  async faune(){
    const sky={biome:'jungle',sun:.7,cover:.3};
    const g=await open('faune',{size:[1280,720]});
    await g.start({...home,sky,third:false,quality:'high',animals:[{niche:'grazer',distance:6,bearing:.32,heading:1.5},{niche:'runner',distance:8,bearing:-.4,heading:-1.2},{niche:'grazer',distance:17,bearing:-.05,heading:.6}]});
    await g.pause(400);await g.shot('90-herbivores');await g.context.close();
    const h=await open('faune',{size:[1280,720]});
    await h.start({...home,sky,third:false,quality:'high',animals:[stalker(7,.3),{niche:'alpha',distance:9,bearing:-.25,heading:2.2}]});
    await h.pause(250);await h.shot('91-chasseurs');await h.pause(900);await h.shot('92-menace');await h.context.close();
  },
  /** A plant that feels steps: it warns, strikes, is cut down and kept as a specimen. */
  async plantes(){
    const g=await open('plantes',{size:[1280,720]}),{page}=g,book=()=>page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.naturalist')||'null'));
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'jungle',sun:.6,cover:.3},snare:process.env.SPEE_QA_PLANT||'any',animals:[],third:false,quality:'high',hunt:{health:100,kits:1}});
    await page.locator('[data-snare]').waitFor();await g.pause(300);await g.shot('110-plante');
    // Walking in wakes it.
    await page.keyboard.down('w');await page.waitForFunction(()=>['tell','strike'].includes(document.querySelector('[data-snare]')?.dataset.snare));await g.pause(330);await g.shot('111-frappe');
    // Then through the blow, down to the reach of the blades.
    await page.waitForFunction(()=>+document.querySelector('[data-snare]')?.dataset.snareDistance<2.5);await page.keyboard.up('w');await g.shot('111b-au-corps');
    for(let i=0;i<30&&!await page.locator('[data-snare-gather]').count();i++){await g.key('f');await g.pause(500);}
    await page.locator('[data-snare-gather]').waitFor();await g.shot('112-abattue');
    await page.keyboard.down('e');await page.locator('[data-snare-gather]').waitFor({state:'detached'});await page.keyboard.up('e');
    await page.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.naturalist')||'{}').flora?.length===1);
    const kept=await book();assert.equal(kept.flora[0].count,1);assert.equal(kept.cut.length,1);
    await g.key('l');await page.getByRole('button',{name:'Herbier'}).click();await page.locator('[data-book-flora]').waitFor();await g.shot('113-herbier');
    await g.context.close();
  },
  /** A settled people: roofs from afar, then a first meeting among them. */
  async hameau(){
    const sky={biome:process.env.SPEE_QA_BIOME||'jungle',sun:.5,cover:.3,settled:true};
    const g=await open('hameau',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,sky,hamlet:27,animals:[],third:false,quality:'high'});
    await page.locator('[data-hamlet-range]').waitFor();await g.pause(500);await g.shot('120-toits');
    await page.keyboard.down('w');await page.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.naturalist')||'{}').met?.length===1);await page.keyboard.up('w');
    await g.pause(300);await g.shot('121-rencontre');
    await g.key('l');await page.getByRole('button',{name:'Peuples'}).click();await page.locator('[data-book-people]').waitFor();await g.shot('122-peuples');
    await g.context.close();
  },
  /** A call in the rain: the beast leaves its path, reaches the device and breaks it. */
  async leurre(){
    const g=await open('leurre',{size:[1280,720]}),{page}=g;
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'jungle',sun:.5,fall:.8},third:true,quality:'high',animals:[stalker(44,.12),{niche:'grazer',distance:27,bearing:-.3,heading:1.2}],surveyed:['stalker','grazer'],hunt:{health:100}});
    await page.locator('[data-exo-air]').waitFor({state:'attached'});
    await g.key('c');await g.key('j');await page.locator('[data-hunt-decoy]').waitFor({state:'attached'});
    await g.pause(1500);await g.shot('130-leurre');
    await g.pause(3500);await g.shot('131-attire');
    await page.waitForFunction(()=>!document.querySelector('[data-hunt-decoy]'));
    await g.context.close();
  },
  /** Colossi: watched from afar, then fought knot by knot. SPEE_QA_TITAN and SPEE_QA_BIOME choose another one. */
  async colosse(){
    const g=await open('colosse',{size:[1280,720]}),{page}=g,plan=process.env.SPEE_QA_TITAN||'longcou',biome=process.env.SPEE_QA_BIOME||'jungle';
    page.setDefaultTimeout(90000);
    await g.start({...home,sky:{biome,sun:.5,cover:.35,titan:plan},titan:{plan,distance:+(process.env.SPEE_QA_RANGE||95),side:1},third:true,quality:'high',animals:[],hunt:{health:100}});
    await page.locator('[data-titan]').waitFor();await g.pause(500);await g.shot('140-'+plan+'-horizon');
    await page.waitForFunction(async()=>JSON.parse(await window.speeRecord('spee.exo.colossi')||'{}').seen?.length===1);
    await g.shot('141-'+plan+'-observe');
    await g.key('l');await page.getByRole('button',{name:'Colosses'}).click();await page.locator('[data-book-titan]').waitFor();await g.shot('142-registre');
    await g.context.close();
  },
  async colosseduel(){
    const g=await open('colosseduel',{size:[1280,720]}),{page}=g,plan=process.env.SPEE_QA_TITAN||'belier',biome=process.env.SPEE_QA_BIOME||'jungle';
    page.setDefaultTimeout(230000);
    await g.start({...home,sky:{biome,sun:.5,cover:.35,titan:plan},titan:{plan,distance:17,side:.4},third:true,quality:'high',animals:[],hunt:{health:100}});
    await page.waitForFunction(()=>['hunt','tell'].includes(document.querySelector('[data-titan]')?.dataset.titan));
    await page.waitForFunction(()=>document.querySelector('[data-titan]')?.dataset.titan==='tell');await g.pause(350);await g.shot('143-'+plan+'-menace');
    await page.waitForFunction(()=>document.querySelector('[data-titan]')?.dataset.titan==='recover');await g.shot('144-'+plan+'-impact');
    await g.context.close();
  },
  /** Up a limb, along the back, held through each thrash as a player would, then blades in the master knot. */
  async monture(){
    const plan=process.env.SPEE_QA_TITAN||'belier',g=await open('monture',{size:[720,450]}),{page}=g,end=Date.now()+95000;
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'jungle',sun:.5,cover:.35,titan:plan},titan:{plan,grab:true,distance:9},third:true,quality:'eco',animals:[],hunt:{health:100}});
    await page.locator('[data-exo-action=interact]').filter({hasText:'Grimper'}).waitFor();await g.key('e');await page.locator('[data-titan-ride]').waitFor();
    const down=new Set(),hold=async(k,on)=>{if(on!==down.has(k)){await page.keyboard[on?'down':'up'](k);down[on?'add':'delete'](k);}},shown=new Set();
    const shot=async n=>{if(!shown.has(n)){shown.add(n);await g.shot('15'+shown.size+'-'+plan+'-'+n);}};
    let struck=0,seen={};
    while(Date.now()<end&&seen.mode!=='down'){
      seen=await page.evaluate(()=>{const r=document.querySelector('[data-titan-ride]')?.dataset,t=document.querySelector('[data-titan]')?.dataset;return {on:r?.titanRide,grip:+r?.titanGrip,reach:!!r?.titanReach,way:+r?.titanWay,mode:t?.titan,master:+t?.titanMaster};});
      if(!seen.on)break;
      const wild=seen.mode==='tell'||seen.mode==='strike';
      await hold('e',wild);
      // Towards the arrow, as a player steers.
      const go=!wild&&!seen.reach,back=seen.on==='back';
      await hold('w',go&&(!back||Math.cos(seen.way)>.38));await hold('s',go&&back&&Math.cos(seen.way)<-.38);
      await hold('d',go&&back&&Math.sin(seen.way)>.38);await hold('a',go&&back&&Math.sin(seen.way)<-.38);
      if(seen.mode==='strike')await shot('se-debat');
      else if(seen.on==='limb')await shot('membre');else if(!seen.reach)await shot('dos');
      else{await shot('nuque');if(!wild){await g.key('f');struck++;}}
      await g.pause(120);
    }
    if(seen.mode==='down')await shot('a-terre');
    report.monture={...seen,struck,vues:[...shown]};
    assert.ok(seen.on,'la prise a lâché');assert.equal(seen.mode,'down','les lames l’ont couché');
    await g.context.close();
  },
  /** From the first steps to the gallop: trust, the wild ride, the saddle, a call, a blow in passing. */
  async destrier(){
    const g=await open('destrier'),{page}=g,sky={biome:process.env.SPEE_QA_BIOME||'jungle',sun:.45,cover:.3,steed:true};page.setDefaultTimeout(60000);
    await g.start({...home,sky,steed:{distance:13},third:true,quality:'high',animals:[]});
    await page.locator('[data-steed]').waitFor();await g.pause(400);await g.shot('300-sauvage');
    await page.keyboard.down('w');await page.locator('[data-grasp=offer]').waitFor();await page.keyboard.up('w');await page.keyboard.down('e');
    await page.waitForFunction(()=>Number(document.querySelector('[data-steed]')?.dataset.steedTrust)>.45,null,{polling:60});await page.evaluate(()=>window.speeFreeze());await g.shot('301-confiance');await g.go();await page.keyboard.up('e');
    await page.keyboard.down('w');await page.locator('[data-exo-action=interact]').filter({hasText:'Sauter sur son dos'}).waitFor();await page.keyboard.up('w');await g.shot('302-a-portee');await g.key('e');
    await page.locator('[data-buck]').waitFor();
    const down=new Set(),hold=async(k,on)=>{if(on!==down.has(k)){await page.keyboard[on?'down':'up'](k);down[on?'add':'delete'](k);}},shown=new Set(),end=Date.now()+90000;let calm=0;
    while(Date.now()<end){
      const b=await page.evaluate(()=>{const d=document.querySelector('[data-buck]')?.dataset;return d&&{kick:d.buck,pull:!!d.buckPull,calm:+d.buckCalm,grip:+d.buckGrip};});
      if(!b)break;calm=b.calm;
      await hold('d',b.kick==='left');await hold('a',b.kick==='right');await hold('w',b.kick==='rear');
      if(b.pull&&!shown.has(b.kick)){shown.add(b.kick);await page.evaluate(()=>window.speeFreeze());await g.shot('303-'+b.kick);await g.go();}
      await g.pause(60);
    }
    for(const k of [...down])await hold(k,false);
    await page.locator('[data-riding]').waitFor();report.destrier={calm,ecarts:[...shown]};await g.pause(500);await g.shot('304-apprivoise');
    await page.keyboard.down('w');await g.pause(900);await g.shot('305-pas');await page.keyboard.down('Shift');await page.waitForFunction(()=>document.querySelector('[data-riding=gallop]'),null,{polling:40});await g.pause(900);await page.evaluate(()=>window.speeFreeze());await g.shot('306-galop');await g.go();
    report.destrier.allure=Number(await page.locator('[data-riding]').getAttribute('data-riding-pace'));assert.ok(report.destrier.allure>12);
    await page.keyboard.up('Shift');await page.keyboard.up('w');await g.pause(1800);await g.key('e');await page.locator('[data-mount-near]').waitFor();await g.pause(500);await g.shot('307-a-pied');
    await g.key('l');await page.getByRole('button',{name:'Montures'}).click();await page.locator('[data-book-mount]').waitFor();await g.shot('308-ecurie');
    await g.context.close();
  },
  /** A mount already won: horse or beast of the catalogue, seen from the side, in the first person and at the gallop. */
  async selle(){
    for(const kind of (process.env.SPEE_QA_MONTURE||'destrier').split(',')){
      const g=await open('selle-'+kind),{page}=g,name='310-'+kind;page.setDefaultTimeout(60000);
      await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.4,cover:.2},steed:{distance:3.2,own:kind},third:true,quality:'high',animals:[]});
      await page.locator('[data-exo-action=interact]').filter({hasText:'Monter'}).waitFor();await g.pause(400);await g.shot(name+'-a-cote');await g.key('e');await page.locator('[data-riding]').waitFor();await g.pause(700);
      await g.turn(1.3,.02);await g.pause(500);await g.shot(name+'-profil');await g.turn(-1.3,0);
      await page.keyboard.down('w');await page.keyboard.down('Shift');await g.pause(2600);await page.evaluate(()=>window.speeFreeze());await g.shot(name+'-galop');await g.go();
      await page.keyboard.down('Space');await g.pause(420);await page.keyboard.up('Space');await g.pause(360);await page.evaluate(()=>window.speeFreeze());await g.shot(name+'-saut');await g.go();await page.keyboard.up('Shift');await page.keyboard.up('w');
      await g.key('v');await g.pause(600);await g.shot(name+'-interne');
      await g.context.close();
    }
  },
  async destriertactile(){
    const g=await open('destriertactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(120000);
    await g.start({...home,sky:{biome:'desert',sun:.4,cover:.2},steed:{distance:3.2,own:'destrier'},third:true,quality:'eco',animals:[]});
    await page.locator('[data-exo-action=interact]').filter({hasText:'Monter'}).waitFor();await g.pause(500);await g.shot('320-monture-390');assert.deepEqual(await g.overlaps(),[]);
    await page.locator('[data-exo-action=interact]').filter({hasText:'Monter'}).tap();await page.locator('[data-riding]').waitFor();await g.pause(700);await g.shot('321-en-selle-390');assert.deepEqual(await g.overlaps(),[]);
    await g.context.close();
  },
  async rodeotactile(){
    const g=await open('rodeotactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(120000);
    await g.start({...home,sky:{biome:'jungle',sun:.45,cover:.3,steed:true},steed:{distance:7},third:true,quality:'eco',animals:[]});
    await page.locator('[data-steed]').waitFor();await g.pause(500);await g.shot('322-sauvage-390');assert.deepEqual(await g.overlaps(),[]);
    // The finger stays down until trust is won: the button leaves, and the hand must open with it.
    const box=await page.locator('[data-grasp=offer]').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
    await page.waitForFunction(()=>Number(document.querySelector('[data-steed]')?.dataset.steedTrust)>.12,null,{polling:60});await g.shot('323-main-tendue-390');assert.deepEqual(await g.overlaps(),[]);
    await page.waitForFunction(()=>document.querySelector('[data-steed]')&&!document.querySelector('[data-grasp=offer]'),null,{polling:60});await page.mouse.up();
    report.rodeotactile=Number(await page.locator('[data-steed]').getAttribute('data-steed-trust'));assert.ok(report.rodeotactile>=.3);
    await g.context.close();
  },
  async monturetactile(){
    const g=await open('monturetactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(120000);
    await g.start({...home,sky:{biome:'jungle',sun:.5,cover:.2,titan:'belier'},titan:{plan:'belier',grab:true,distance:9},quality:'eco',animals:[],hunt:{health:62}});
    await page.locator('[data-exo-action=interact]').filter({hasText:'Grimper'}).tap();await page.locator('[data-titan-ride]').waitFor();await g.pause(600);await g.shot('154-monture-390');
    assert.deepEqual(await g.overlaps(),[]);
    await g.context.close();
  },
  async colossetactile(){
    const g=await open('colossetactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(90000);
    await g.start({...home,sky:{biome:'desert',sun:.5,cover:.2,titan:'montagne'},titan:{plan:'montagne',distance:85,side:.8},animals:[],hunt:{health:62}});
    await page.locator('[data-titan]').waitFor();await g.pause(700);await g.shot('145-colosse-390');
    assert.deepEqual(await g.overlaps(),[]);
    await g.context.close();
  },
  // The bracelet: its panel, then each device at the moment that shows it.
  async bracelet(){
    const g=await open('bracelet',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'jungle',sun:.6,fall:0},third:true,quality:'high',animals:[{niche:'grazer',distance:34,bearing:.4,heading:1.2}],surveyed:['grazer'],hunt:{health:62,charge:60}});
    await g.key('7');await page.locator(panel).waitFor();await g.pause(900);await g.shot('200-bracelet');await g.key('Escape');await g.key('v');await g.pause(600);await g.key('7');await g.pause(900);await g.shot('207-bracelet-vue');await g.key('Escape');await g.key('v');await g.pause(500);await g.key('7');await page.locator(panel).waitFor();
    assert.deepEqual(await g.overlaps(),[]);
    await g.key('4');await page.locator('[data-tech-shield]').waitFor({state:'attached'});await g.pause(900);await g.shot('201-bouclier-dos');
    await g.key('v');await g.pause(700);await g.shot('202-bouclier-vue');
    await g.context.close();
  },
  async carte(){
    const g=await open('carte',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'jungle',sun:.6,fall:0},third:false,quality:'high',animals:[{niche:'grazer',distance:34,bearing:.4,heading:1.2}],surveyed:['grazer'],hunt:{health:62,charge:4}});
    await wield(8);await g.turn(0,-.5);await g.pause(1200);await g.shot('206-puits');await g.turn(0,.5);
    await wield(7);await page.locator('[data-tech-map]').waitFor({state:'attached'});await g.pause(1600);await g.shot('203-carte-vue');
    await g.key('v');await g.pause(900);await g.shot('204-carte-dos');await wield(7);await g.key('v');await g.pause(500);await g.key('h');await g.pause(1000);await g.shot('208-soin-vue');
    await g.context.close();
  },
  async mines(){
    const g=await open('mines',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'desert',sun:.12,fall:0},third:false,quality:'high',animals:[stalker(46,.05)],surveyed:['stalker'],hunt:{health:100}});
    await g.turn(0,-.3);await wield(1);await g.pause(250);await g.shot('210-mine-vol');await g.pause(1500);await g.shot('211-mine-posee');
    await wield(6);await g.pause(120);await g.shot('212-faucon');
    await wield(2);await g.pause(1700);await g.shot('213-filet');
    await wield(3);await g.pause(780);await g.shot('214-onde');
    await g.context.close();
  },
  // On open ground: the knee that heals, the line, the mine under a charge, the liquid.
  async outils(){
    const g=await open('outils',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'desert',sun:.4,fall:0},third:true,quality:'high',animals:[stalker(24,.02)],surveyed:['stalker'],hunt:{health:62}});
    await g.key('h');await g.pause(1000);await g.shot('205-soin-dos');await g.pause(1300);
    await wield(5);await g.pause(130);await g.shot('217-grappin');await g.pause(6000);
    await wield(4);await g.pause(900);await g.shot('218-bouclier-face');await wield(4);
    await g.context.close();
  },
  async embuscade(){
    const g=await open('embuscade',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'desert',sun:.12,fall:0},third:false,quality:'high',animals:[stalker(20,.02)],surveyed:['stalker'],hunt:{health:100}});
    await g.turn(0,-.42);await wield(1);await g.turn(0,.3);
    await page.waitForFunction(()=>/Mine déclenchée/.test(document.body.textContent),null,{polling:30});await g.pause(60);await g.shot('219-mine-saute');
    await g.turn(0,-1);await wield(9);await g.pause(420);await g.shot('209-dissolvant');
    await g.context.close();
  },
  /** A banished hunter, from the first click behind the hunter to the count of the bracelet. */
  async banni(){
    const quality=process.env.SPEE_QA_QUALITY||'eco',g=await open('banni',{size:[1280,720]}),{page}=g,b=banned(g);page.setDefaultTimeout(90000);
    await g.start({...home,sky:{exile:1,biome:'',sun:.4,fall:0},third:true,quality,animals:[],hunt:{health:100,kits:3},away:60,meetS:9,meetHp:130,meetHarm:5});
    await page.waitForFunction(()=>/cliquetis/.test(document.body.textContent),null,{polling:30});await g.shot('240-cliquetis');
    await page.locator('[data-banned]').waitFor({state:'attached'});await b.face();await g.shot('241-sous-voile');
    for(let i=0;i<5&&await page.evaluate(()=>document.querySelector('[data-hunt-vision]')?.dataset.huntVision)!=='current';i++){await g.key('t');await g.pause(120);}
    await b.face();await g.pause(500);await g.shot('242-courant');
    await b.when('aim',()=>g.pause(650));await g.shot('243-visee');
    let s=await b.fight({until:v=>v.mode==='tell'});await g.shot('244-garde');
    s=await b.fight({until:v=>v.hp<.8});await g.shot('245-touche');
    s=await b.fight({until:v=>v.mode==='care'||v.mode==='down'});if(s.mode==='care'){await g.pause(1500);await b.face();await g.shot('246-plaies');}
    s=await b.fight({until:v=>v.mode==='down'});assert.equal(s.mode,'down');await g.pause(700);await b.face();await g.shot('247-bracelet');
    assert.deepEqual(await g.overlaps(),[]);
    await b.reach();await page.keyboard.down('e');await g.pause(500);await g.shot('248-arrache');
    await page.waitForFunction(()=>/Masque arraché/.test(document.body.textContent),null,{polling:50});await page.keyboard.up('e');await g.pause(300);await g.shot('249-masque');
    await g.key('l');await page.locator('[data-book-banned]').waitFor();await g.shot('250-carnet');report.banni=await page.locator('[data-book-banned]').textContent();
    await g.context.close();
  },
  /** The same hunter called to a duel: masks down, blades only. */
  async defi(){
    const quality=process.env.SPEE_QA_QUALITY||'eco',g=await open('defi',{size:[1280,720]}),{page}=g,b=banned(g);page.setDefaultTimeout(90000);
    await g.start({...home,sky:{exile:0,biome:'',sun:.25,fall:0},third:true,quality,animals:[],hunt:{health:100,kits:3},away:60,meetS:4,meetM:16,meetHp:90});
    await page.locator('[data-banned]').waitFor({state:'attached'});
    await b.fight({until:()=>page.locator('[data-banned-call]').isVisible(),strike:false});await g.shot('251-appel');
    await g.key('e');await page.locator('[data-banned-oath=sworn]').waitFor();await g.pause(900);await b.face();await g.shot('252-masques-bas');
    let s=await b.fight({until:v=>v.mode==='strike'});await g.shot('253-duel');
    s=await b.fight({until:v=>v.mode==='down'||v.oath==='broken'});report.defi=s;await g.pause(800);await b.face();await g.shot('254-'+(s.oath==='broken'?'parjure':'genou'));
    if(s.oath==='sworn'){await b.reach();await page.keyboard.down('e');await page.waitForFunction(()=>/Duel gagné/.test(document.body.textContent),null,{polling:50});await page.keyboard.up('e');
      const saved=await page.evaluate(async()=>JSON.parse(await window.speeRecord('spee.exo.banned')||'null'));report.defiSaved=saved;}
    await g.pause(500);await g.shot('255-fin');
    await g.context.close();
  },
  async bannitactile(){
    const g=await open('bannitactile',{size:[390,844],touch:true}),{page}=g,b=banned(g);page.setDefaultTimeout(90000);
    await g.start({...home,sky:{exile:0,biome:'',sun:.4,fall:0},quality:'eco',animals:[],hunt:{health:100,kits:3},away:60,meetS:3});
    await page.locator('[data-banned]').waitFor({state:'attached'});await b.fight({until:()=>page.locator('[data-banned-call]').isVisible(),strike:false});
    await g.shot('256-appel-390');report.bannitactile=await g.overlaps();assert.deepEqual(report.bannitactile,[]);
    await page.locator('[data-banned-call]').tap();await page.locator('[data-banned-oath=sworn]').waitFor();await g.pause(700);await g.shot('257-duel-390');
    await g.context.close();
  },
  async bombe(){
    const g=await open('bombe',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'desert',sun:.3,fall:0},third:true,quality:'high',animals:[stalker(20,.6)],surveyed:['stalker'],hunt:{health:100},away:70});
    await wield(0);await page.locator('[data-tech-count]').waitFor({state:'attached'});await g.pause(1300);await g.shot('215-bombe');
    assert.deepEqual(await g.overlaps(),[]);
    // Run out of the blast, then look back at it.
    await g.turn(Math.PI,0);await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');
    await page.waitForFunction(()=>+document.querySelector('[data-tech-count]')?.dataset.techCount<2.2,null,{polling:30});
    await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');await g.turn(Math.PI,.1);
    await page.waitForFunction(()=>document.querySelector('[data-tech-lost]')||document.querySelector('[data-hunt-health="0"]'),null,{polling:30});await g.pause(420);await g.shot('216-souffle');
    await g.context.close();
  },
  async visions(){
    const g=await open('visions',{size:[1280,720]}),{page}=g;
    page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:'jungle',sun:.5,fall:0},quality:'high',animals:[stalker(15,.12),{niche:'grazer',distance:18,bearing:-.25,heading:1.2}],surveyed:['stalker','grazer'],hunt:{health:100}});
    await g.key('c');
    for(const name of ['chaleur','traces','relief','courant','vivant']){await g.key('t');await g.pause(700);await g.shot('22'+['chaleur','traces','relief','courant','vivant'].indexOf(name)+'-'+name);}
    await g.context.close();
  },
  // The second face of the lid: what is held, planted and thrown by hand.
  async reliques(){
    const g=await open('reliques',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';page.setDefaultTimeout(60000);
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();if(await page.locator(panel).getAttribute('data-tech-panel')!=='1')await g.key('Tab');await page.locator('[data-tech-panel="1"]').waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    await g.start({...home,sky:{biome:'desert',sun:.35,fall:0},third:false,quality:'high',animals:[{niche:'grazer',distance:60,bearing:.9,heading:1.2}],surveyed:['grazer'],hunt:{health:40,charge:100}});
    await g.key('7');await g.key('Tab');await page.locator('[data-tech-panel="1"]').waitFor();await g.pause(700);await g.shot('290-page');assert.deepEqual(await g.overlaps(),[]);await g.key('Escape');
    await wield(3);await g.pause(330);await g.shot('291-eclat');await g.pause(900);
    await g.turn(0,-.35);await wield(5);await g.pause(900);await g.turn(0,.45);await g.shot('292-balise-nue');await g.key('t');await g.pause(700);await g.shot('293-balise-masque');for(let i=0;i<6&&await page.locator('[data-hunt-health]').getAttribute('data-hunt-vision')!=='bare';i++){await g.key('t');await g.pause(120);}
    await g.turn(.8,-.12);await wield(0);await g.pause(1700);await g.shot('294-autel');await g.key('v');await g.pause(900);await g.shot('295-autel-dos');await g.key('v');
    await wield(8);await g.pause(330);await g.shot('296-bille');await g.pause(600);await wield(9);await g.pause(330);await g.shot('297-depouille');
    await g.context.close();
  },
  async entrave(){
    const g=await open('entrave',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';page.setDefaultTimeout(60000);
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();if(await page.locator(panel).getAttribute('data-tech-panel')!=='1')await g.key('Tab');await page.locator('[data-tech-panel="1"]').waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    await g.start({...home,sky:{biome:'desert',sun:.12,fall:0},third:false,quality:'high',animals:[stalker(17,.01)],surveyed:['stalker'],hunt:{health:100}});
    for(let i=0;i<8&&!await page.locator('[data-tech-bound]').count();i++){await g.face();await wield(1);await g.pause(200);}
    await page.locator('[data-tech-bound]').waitFor({state:'attached'});await g.pause(500);await g.shot('299-entrave');
    await wield(7);await g.pause(60);await g.shot('298-disque');await g.pause(500);
    await wield(4);await g.pause(300);await g.shot('300-seringue');
    await g.context.close();
  },
  async collet(){
    const g=await open('collet',{size:[1280,720]}),{page}=g,panel='[data-tech-panel]';page.setDefaultTimeout(60000);
    const wield=async n=>{await g.key('7');await page.locator(panel).waitFor();if(await page.locator(panel).getAttribute('data-tech-panel')!=='1')await g.key('Tab');await page.locator('[data-tech-panel="1"]').waitFor();await g.key(String(n));await page.locator(panel).waitFor({state:'detached'});};
    await g.start({...home,sky:{biome:'desert',sun:.4,fall:0},third:false,quality:'high',animals:[stalker(30,.01)],surveyed:['stalker'],hunt:{health:100}});
    await g.turn(0,-.6);await wield(2);await g.pause(900);await g.shot('301-collet');
    // The stolen voice falls beside the wire.
    await wield(6);await g.turn(0,.5);await g.key('v');
    await page.locator('[data-tech-hung]').waitFor({state:'attached'});await g.turn(-.2,.12);await g.pause(500);await g.shot('302-hisse');
    await g.context.close();
  },
  async reliquestactile(){
    const g=await open('reliquestactile',{size:[390,844],touch:true}),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,animals:[stalker(40,.1)],surveyed:['stalker'],hunt:{health:40}});
    await page.locator('[data-hunt-action=gauntlet]').tap();await page.locator('[data-tech-page]').tap();await page.locator('[data-tech-panel="1"]').waitFor();await g.pause(600);await g.shot('303-page-390');
    assert.deepEqual(await g.overlaps(),[]);
    await page.locator('[data-tech=shrine]').tap();await page.locator('[data-tech-shrine]').waitFor({state:'attached'});await g.pause(1400);await g.shot('304-autel-390');
    assert.deepEqual(await g.overlaps(),[]);await g.context.close();
  },
  async braceletactile(){
    const g=await open('braceletactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(60000);
    await g.start({...home,animals:[stalker(40,.1)],surveyed:['stalker'],hunt:{health:62}});
    await page.locator('[data-hunt-action=gauntlet]').tap();await page.locator('[data-tech-panel]').waitFor();await g.pause(700);await g.shot('230-bracelet-390');
    assert.deepEqual(await g.overlaps(),[]);
    await page.locator('[data-tech=shield]').tap();await page.locator('[data-tech-shield]').waitFor({state:'attached'});await g.pause(700);await g.shot('231-bouclier-390');
    assert.deepEqual(await g.overlaps(),[]);
    await g.context.close();
  },
  async leurretactile(){
    const g=await open('leurretactile',{size:[390,844],touch:true}),{page}=g;
    page.setDefaultTimeout(60000);
    await g.start({...home,animals:[stalker(40,.1)],surveyed:['stalker'],hunt:{health:62}});
    await page.locator('[data-hunt-action=veil]').tap();await page.locator('[data-hunt-action=decoy]').tap();
    await page.locator('[data-hunt-decoy]').waitFor({state:'attached'});await g.pause(900);await g.shot('132-leurre-390');
    assert.deepEqual(await g.overlaps(),[]);
    await g.context.close();
  },
  /** Two traps and a sensor thrown, a beast called over them, held, then freed. */
  async pieges(){
    const g=await open('pieges',{size:[1280,720]}),{page}=g;page.setDefaultTimeout(60000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.5,cover:.2},third:true,quality:'high',animals:[{...stalker(46,.05)}],surveyed:['stalker'],hunt:{health:100}});
    await g.key('c');
    await g.key('4');await page.locator('[data-hunt-traps="2"]').waitFor({state:'attached'});
    await g.pause(1300);await g.shot('170-piege-arme');
    await g.key('5');await page.locator('[data-hunt-sensors="1"]').waitFor({state:'attached'});await g.pause(1300);await g.shot('171-capteur');
    await g.key('4');await g.pause(500);await g.key('j');
    await page.locator('[data-hunt-marks]').waitFor({state:'attached'});await g.shot('172-marque');
    await g.context.close();
  },
  /** A call laid on a trap, both where the eye rests: the leg is caught, then torn loose. */
  async prise(){
    const g=await open('prise',{size:[960,600]}),{page}=g;page.setDefaultTimeout(95000);
    await g.start({...home,sky:{biome:process.env.SPEE_QA_BIOME||'desert',sun:.5,cover:.2},third:true,quality:'eco',animals:[stalker(24,.05)],surveyed:['stalker'],hunt:{health:100}});
    await page.keyboard.down('ArrowDown');await g.pause(420);await page.keyboard.up('ArrowDown');await g.key('c');await g.key('4');await page.locator('[data-hunt-traps="2"]').waitFor({state:'attached'});await g.pause(700);await g.key('j');
    await page.locator('[data-hunt-held]').waitFor({state:'attached'});await g.pause(300);await g.shot('173-prise');
    await page.waitForFunction(()=>!document.querySelector('[data-hunt-held]'),null,{polling:30});await g.shot('174-libre');
    await g.context.close();
  },
  async piegestactile(){
    for(const [name,size] of [['390',[390,844]],['844',[844,390]]]){
      const g=await open('piegestactile-'+name,{size,touch:true}),{page}=g;page.setDefaultTimeout(60000);
      await g.start({...home,animals:[stalker(34,.1)],surveyed:['stalker'],hunt:{health:62}});
      await page.locator('[data-hunt-action=trap]').tap();await page.locator('[data-hunt-traps="2"]').waitFor({state:'attached'});await g.pause(700);
      await page.locator('[data-hunt-action=sensor]').tap();await page.locator('[data-hunt-sensors="1"]').waitFor({state:'attached'});await g.pause(1200);await g.shot('175-pieges-'+name);
      assert.deepEqual(await g.overlaps(),[]);
      await g.context.close();
    }
  },
  async cadence(){
    const g=await open('cadence');
    await g.start({...home,animals:[]});
    const measure=async()=>{
      const t=[];let last=performance.now();
      for(let i=0;i<60;i++){await new Promise(requestAnimationFrame);const n=performance.now();t.push(n-last);last=n;}
      t.sort((a,b)=>a-b);return {median:t[30],p95:t[56]};
    };
    await g.pause(500);const calm=await g.page.evaluate(measure);
    await g.context.close();
    const h=await open('cadence');
    await h.start({...home,animals:[stalker(12),stalker(16,.6),stalker(18,-.7),{niche:'grazer',distance:14,bearing:1}],hunt:{health:100}});
    await h.pause(500);const fight=await h.page.evaluate(measure);
    report.cadence={calm,fight};
    await h.context.close();
  },
};
const wanted=process.argv.slice(2);
try{
  // Two at a time; the frame measurement runs alone, last.
  const queue=Object.entries(scenes).filter(([name])=>name!=='cadence'&&(!wanted.length||wanted.includes(name))),failed=[];
  const one=async ([name,run])=>{
    const t=Date.now();
    try{await run();report[name]={...report[name],seconds:(Date.now()-t)/1000};}
    catch(e){
      failed.push(name+' · '+String(e.message).slice(0,300));
      const page=pages.get(name)??[...pages].reverse().find(([id,p])=>id.startsWith(name+'-')&&!p.isClosed())?.[1];
      console.error(String(e.stack).split('\n').slice(0,6).join('\n').slice(0,1100));
      if(page&&!page.isClosed()){
        failed.push(name+' · '+JSON.stringify(await page.evaluate(()=>({...document.querySelector('[data-hunt-health]')?.dataset,screen:document.body.innerText.slice(0,240)}))));
        await page.screenshot({path:join(output,'echec-'+name+'.jpg'),type:'jpeg',quality:70}).catch(()=>{});
        await page.context().close();
      }
    }
  };
  const worker=async ()=>{for(let next;next=queue.shift();)await one(next);};
  await Promise.all([worker(),worker()]);
  if(!wanted.length||wanted.includes('cadence'))await one(['cadence',scenes.cadence]);
  assert.deepEqual(failed,[]);
  assert.deepEqual(errors,[]);
  console.log('SPEE PREMIER SANG OK');
}catch(e){console.error(errors);throw e;}
finally{await writeFile(join(output,'rapport.json'),JSON.stringify({report,errors},null,1));server.close();await browser.close();}
