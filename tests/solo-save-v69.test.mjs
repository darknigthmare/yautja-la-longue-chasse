import test from 'node:test';
import assert from 'node:assert/strict';
import { thresholds, thresholdsCampaignRoute, stamp } from './helpers/solo-v69-played-route.mjs';
import { p } from './helpers/solo-v67-campaign-route.mjs';
const run=thresholdsCampaignRoute(),key=p.SAVE_STORAGE_KEY;
const storage=save=>{
  const values=new Map([[key,JSON.stringify(save)]]);
  return {values,getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
};
test('historical observation campaigns import without a fabricated new rule or rewritten receipts',()=>{
  for(const candidate of [run.commits[0].after,run.save]) {
    const historical=structuredClone(candidate);
    delete historical.soloV69.checkpoint.observationRules;
    const imported=p.parseSaveImport(JSON.stringify(historical));
    assert.equal(imported.failure,null);
    assert.equal(Object.hasOwn(imported.save.soloV69.checkpoint,'observationRules'),false);
    assert.deepEqual(imported.save.soloV69.receipts,historical.soloV69.receipts);
    assert.deepEqual(imported.save.prologue.chronicle,historical.prologue.chronicle);
    const changed={...imported.save.soloV69.checkpoint,observationRules:1};
    assert.equal(thresholds.withSoloV69Checkpoint(imported.save,changed,stamp),null);
  }
});
test('every actual V69 receipt survives the real save parser, while orphan and future chapters stay refused',()=>{
  for(const save of [run.origin,...run.commits.map(c=>c.after)]) {
    const parsed=p.parseSaveImport(JSON.stringify(save));assert.equal(parsed.failure,null);
    assert.deepEqual(parsed.save.soloV69,save.soloV69??null);
    assert.deepEqual(parsed.save.prologue.chronicle,save.prologue.chronicle);
  }
  for(const edit of [s=>s.soloV68=null,s=>s.soloV69.receipts.pop(),s=>s.soloV69.checkpoint.milestones['trainee-extracted']=0,s=>s.soloV69.status='active']) {
    const save=structuredClone(run.save);edit(save);assert.equal(p.parseSaveImport(JSON.stringify(save)).failure,'invalid-save');
  }
  for(const edit of [s=>s.soloV69.version=2,s=>s.soloV69.checkpoint.version=2]) {
    const save=structuredClone(run.save);edit(save);const s=storage(save),raw=s.getItem(key);
    assert.equal(p.parseSaveImport(raw).failure,'future-version');p.loadSaveWithStatus(s);assert.equal(s.getItem(key),raw);
  }
});
test('quota or a dropped write at all twelve physical receipts preserves old progression and retries once',()=>{
  for(const c of run.commits) for(const kind of ['quota','drop']) {
    const s=storage(c.before);p.loadSaveWithStatus(s);const raw=s.getItem(key),write=s.setItem;
    s.setItem=(k,v)=>{if(k===key){if(kind==='quota')throw new DOMException('QA quota','QuotaExceededError');return;}write(k,v);};
    const failed=p.writeSaveWithStatus(c.after,s);assert.equal(failed.persisted,false);assert.equal(s.getItem(key),raw);
    s.setItem=write;assert.equal(p.reconcileSaveWrite(failed,c.before.createdAt,s).status,'retry');
    assert.equal(p.writeSaveWithStatus(c.after,s).persisted,true);
    const loaded=p.loadSaveWithStatus(s).save,again=thresholds.withSoloV69Progress(loaded,c.receipts,c.state,stamp);
    assert(again);assert.deepEqual(again.soloV69.receipts,loaded.soloV69.receipts);assert.equal(again.profile.playTimeSeconds,loaded.profile.playTimeSeconds);
    assert.deepEqual(again.prologue.chronicle,c.before.prologue.chronicle,'preparation never grants Blooded');
  }
});
test('uncertain durable confirmation and a replaced owner cannot duplicate or import V69 receipts',()=>{
  const c=run.commits.at(-1),s=storage(c.before);p.loadSaveWithStatus(s);const write=s.setItem;
  s.setItem=(k,v)=>{write(k,v);if(k===key)throw Error('after-write failure');};
  const result=p.writeSaveWithStatus(c.after,s);assert.equal(result.persisted,false);s.setItem=write;
  const confirmed=p.reconcileSaveWrite(result,c.before.createdAt,s);assert.equal(confirmed.status,'confirmed');
  assert.equal(confirmed.save.soloV69.receipts.length,12);assert.equal(confirmed.save.prologue.chronicle.rites.length,2);
  for(const replacement of [run.save,p.defaultSave('2026-10-02T08:00:00.000Z')]) {
    const first=run.commits[0],target=storage(first.before);p.loadSaveWithStatus(target);const raw=JSON.stringify(replacement),oldWrite=target.setItem;
    target.setItem=()=>{throw Error('refused');};const pending=p.writeSaveWithStatus(first.after,target);target.setItem=oldWrite;target.values.set(key,raw);
    assert.equal(p.reconcileSaveWrite(pending,first.before.createdAt,target).status,'refused');
    assert.equal(p.writeSaveWithStatus(first.after,target).failure,'save-conflict');assert.equal(target.getItem(key),raw);
  }
});
test('manual slots retain active V69 routing, completed return and the exact twelve receipts',async()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:async(_n,_o,callback)=>callback({})}}});
  try {
    for(const save of [run.commits[4].after,run.save]) {
      const s=storage(save);assert.equal((await p.migrateLegacyCampaignSlot(s)).ok,true);
      let slot=JSON.parse(s.getItem(p.campaignSlotStorageKey(1)));
      const checkpoint=await p.saveCampaignCheckpoint(1,{kind:'manual',index:1,expectedRevision:slot.revision,location:'youth-training'},s);
      assert.equal(checkpoint.ok,true,checkpoint.message);assert.equal(checkpoint.checkpoint.resumeLocation,save.soloV69.status==='completed'?'homeworld':'youth-training');
      slot=JSON.parse(s.getItem(p.campaignSlotStorageKey(1)));
      const active=await p.activateCampaignCheckpoint(1,checkpoint.checkpoint.id,{expectedRevision:slot.revision},s);
      assert.equal(active.ok,true,active.message);assert.deepEqual(active.save.soloV69,save.soloV69);
    }
  } finally {if(old)Object.defineProperty(globalThis,'navigator',old);else delete globalThis.navigator;}
});
