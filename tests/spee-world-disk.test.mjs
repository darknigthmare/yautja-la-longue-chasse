import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

test('l’univers sur disque reste navigable au-delà de 192 systèmes et de 6 Mio, y compris les copies et les transferts du clan',
  {skip:!executablePath&&'Chromium requis pour IndexedDB.',timeout:240000},async t=>{
    const ui=await build({
      stdin:{loader:'tsx',resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
        import {createRoot} from 'react-dom/client';
        import Archives from './Archives';
        import {createSpeeStore} from './storage';
        import {isSpeeState,createSpeeState} from './simulation';
        import {newSpace} from './space';
        import {starSystem} from './starCatalog';
        import {validWorks} from './exoSurface';
        import {stepBiosphere} from './biosphere';
        import {openSystem} from './systemMemory';
        import {arenaLog,leaveHall,returnToHall} from './reserveDrop';
        import {newRegister} from './earthRegister';
        const id=(i:number)=>'sys-'+(0xc0de2a7b1050+i).toString(16);
        const site={lat:43.72,lon:7.42};
        const root=createRoot(document.querySelector('main')!);
        const render=s=>root.render(<Archives store={store} state={s} onLoad={render} register={newRegister()}/>);
        const store=createSpeeStore('voyage');
        const ready=async()=>{
          const s=createSpeeState();
          s.space=newSpace(site);
          const log=s.space;
          for(let i=0;i<257;i++){
            const system=id(i),body=starSystem(system)!.bodies.find(b=>b.kind==='planet')!.id;
            if(!openSystem(log,system,validWorks))throw Error('refus '+i);
            if(i%2===0)for(let k=0;k<6;k++){
              const scene={...log,interstellar:{systemId:system},exo:{lat:4+8*k,lon:site.lon,body,altitude:0,onFoot:true,alert:0}};
              stepBiosphere(scene,.125);log.biosphere=scene.biosphere;
            }
            log.exoDigs=Array.from({length:128},(_,lon)=>({system,body,lat:20,lon,depth:4}));
            if(i&&i%8===0){
              await store.save(s);
              if(log.systemArchive)throw Error('mémoire non libérée');
            }
          }
          render(s);
          return {volume:store.volume,revision:store.revision,live:JSON.stringify(s).length};
        };
        async function visit(s,i){
          const key=id(i),cold=await store.readWorld(key);
          if(!openSystem(s.space,key,validWorks,cold))throw Error('impossible de restaurer '+i);
          if(s.space.exoDigs[0].system!==key||!isSpeeState(s))throw Error('mauvaise surface');
        }
        Object.assign(window,{store,id,ready,visit,render,api:{createSpeeStore,arenaLog,leaveHall,returnToHall,site,isSpeeState,newRegister}});
      `},
      bundle:true,format:'iife',jsx:'automatic',platform:'browser',write:false,outdir:'out',
    });
    const browser=await chromium.launch({executablePath,headless:true,args:['--disable-dev-shm-usage']});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:502,height:875}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('https://spee.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{background:#031419;color:white;font:16px sans-serif;padding:16px;} button,input,select{background:#0b252e;color:#b5eee7;border:1px solid #26636e;padding:9px;min-width:0}</style><main></main>'}));
    await page.goto('https://spee.test/');
    // A real v1 database is upgraded in place.
    await page.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('yautja.spee',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('slots');
      req.onerror=()=>reject(req.error);req.onsuccess=()=>{req.result.close();resolve();};
    }));
    await page.addStyleTag({content:ui.outputFiles.find(f=>f.path.endsWith('.css')).text});
    await page.addScriptTag({content:ui.outputFiles.find(f=>f.path.endsWith('.js')).text});
    const result=await page.evaluate(()=>window.ready());
    t.diagnostic(JSON.stringify(result));
    assert.equal(result.volume.count,256);
    assert.ok(result.volume.bytes>6*1024*1024&&result.live<512*1024);
    assert.equal(result.revision,32);
    const memory=page.locator('[data-system-memory]');
    await memory.locator('summary').click();
    const next=memory.getByText('Suivants');
    await next.click();
    await page.waitForFunction(()=>document.querySelector('[aria-label="Système conservé"]').options.length===25);
    await memory.getByLabel('Adresse du système').fill('sys-c0de2a7b1050');
    await memory.getByText('Retrouver').click();
    await memory.getByText('sys-c0de2a7b1050',{exact:false}).last().waitFor();
    assert.match(await memory.innerText(),/128 · 512 m/);
    if(process.env.SPEE_QA_VOLUME)await page.screenshot({path:process.env.SPEE_QA_VOLUME,fullPage:true});
    const changes=await page.evaluate(async()=>{
      const {store,api,visit,id}=window;
      const s=await store.load();
      const before=JSON.stringify(s);
      // A lookup is not a descent and must leave the active planet intact.
      const cold=await store.readWorld(id(1));
      if(!cold||before!==JSON.stringify(s))throw Error('survol');
      await visit(s,1);
      s.space.exoDigs[0].depth=6;
      const put=IDBObjectStore.prototype.put;
      let error='';
      IDBObjectStore.prototype.put=function(...args){
        if(this.name==='slots')throw new DOMException('Full','QuotaExceededError');
        return put.apply(this,args);
      };
      try{await store.save(s);}catch(e){error=e.message;}finally{IDBObjectStore.prototype.put=put;}
      const other=api.createSpeeStore('voyage'),same=before===JSON.stringify(await other.load());
      if(!same||!s.space.systemArchive||store.revision!==32)throw Error('perte après refus');
      const rescue=await store.exportFile(s,api.newRegister());
      const preview=await store.previewImport(rescue);
      if(!preview.bundle||preview.worldCount!==256||preview.state.space.exoDigs[0].depth!==6)throw Error('copie de secours');
      store.cancelImport();
      const first=store.save(s);
      s.time+=2;
      const second=store.save(s);
      const revisions=await Promise.all([first,second]);
      if(s.space.systemArchive)throw Error('doublon après sauvegardes simultanées');
      let conflict='';
      try{await other.save(s);}catch(e){conflict=e.message;}
      await visit(s,77);await store.save(s);
      const previous=await store.previousFile();
      const old=await store.previewImport(previous);
      if(old.state.space.exoDigs[0].system!==id(1)||old.state.space.exoDigs[0].depth!==6||old.worldCount!==256)throw Error('copie précédente');
      const original=store.slotId;
      const clone=await store.importCopy(previous);
      await visit(clone.state,256);await store.save(clone.state);
      await visit(clone.state,1);
      const depth=clone.state.space.exoDigs[0].depth;
      const active=await store.load(original);
      const main=active.space.exoDigs[0].system;
      const full=await store.exportFile(active);
      window.full=full;
      return {error,revisions,depth,main,conflict,slots:await store.listSlots(),size:full.size,format:full.type};
    });
    t.diagnostic(JSON.stringify(changes));
    assert.match(changes.error,/insuffisant/);assert.match(changes.conflict,/changé/);
    assert.deepEqual(changes.revisions,[33,34]);
    assert.equal(changes.depth,6);assert.equal(changes.main,'sys-c0de2a7b109d');
    assert.equal(changes.slots.length,2);
    assert.equal(changes.format,'application/x-spee-worlds');
    assert.ok(changes.size>6*1024*1024);
    const hall=await page.evaluate(async()=>{
      const {api,store,visit}=window;
      const s=await store.load(),flight=()=>api.arenaLog(api.site,2450000);
      const first=flight(),system=first.interstellar.systemId,body=first.exo.body;
      const kept=api.leaveHall(s,first,await store.readWorld(system));
      s.space.exoDigs=[{system,body,lat:0,lon:1,depth:6}];
      api.returnToHall(s,kept);await store.save(s);
      await visit(s,2);await store.save(s);
      api.leaveHall(s,flight(),await store.readWorld(system));await store.save(s);
      const back=await store.load();
      api.returnToHall(back);
      await store.save(back);
      return {status:api.isSpeeState(back),phase:back.phase,depth:back.space.exoDigs[0].depth,reserve:store.volume.count};
    });
    assert.deepEqual(hall,{status:true,phase:'hangar',depth:6,reserve:257});
    const faults=await page.evaluate(async()=>{
      const {full,store,id}=window;
      const truncated=await store.previewImport(full.slice(0,-10)).then(()=>'',e=>e.message);
      await store.previewImport(full);
      const put=IDBObjectStore.prototype.put;
      let calls=0,error='';
      IDBObjectStore.prototype.put=function(...args){
        if(this.name==='staging'&&++calls===3)throw new DOMException('Full','QuotaExceededError');
        return put.apply(this,args);
      };
      try{await store.importCopy(full);}catch(e){error=e.message;}finally{IDBObjectStore.prototype.put=put;}
      const slots=await store.listSlots();
      const read=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('yautja.spee');
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>{
          const db=req.result,tx=db.transaction(['slots','staging','worlds'],'readwrite');
          const worlds=tx.objectStore('worlds');
          const pending=tx.objectStore('staging').count(),keys=worlds.getAllKeys();
          const c=worlds.openCursor(IDBKeyRange.bound(['voyage','main'],['voyage','main',[]]));
          c.onsuccess=()=>{
            const it=c.result;
            if(it&&JSON.parse(it.value)?.system===id(11))it.update('broken');
            else it?.continue();
          };
          tx.oncomplete=()=>{db.close();resolve({hidden:pending.result,owners:new Set(keys.result.map(k=>k[1])).size});};
          tx.onabort=()=>reject(tx.error);
        };
      });
      const session=await store.load(),before=JSON.stringify(session);
      const corrupt=await Promise.resolve(store.readWorld(id(11))).then(()=>'',e=>e.message);
      const neighbor=await store.readWorld(id(12));
      return {truncated,error,slots,read,corrupt,neighbor:!!neighbor,unchanged:JSON.stringify(session)===before};
    });
    assert.match(faults.truncated,/incomplète|altérée/);assert.match(faults.error,/insuffisant/);
    assert.deepEqual(faults.slots,changes.slots);
    assert.deepEqual(faults.read,{hidden:0,owners:2});
    assert.match(faults.corrupt,/illisible/);
    assert.ok(faults.unchanged&&faults.neighbor);
    assert.deepEqual(errors,[]);
  });
