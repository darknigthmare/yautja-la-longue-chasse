import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({stdin:{contents:`export * from './tests/helpers/huntTrophyConservationV285.mjs';
  export * from './app/game/systems/harvestInventoryV112.ts';
  export {forgeMaterialKeyV146,planForgeRepairMaterialsV146} from './app/game/systems/hunterCustomizationPersistenceV146.ts';
  export {parseSaveImport} from './app/game/save.ts';`,resolveDir:root},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),TextEncoder,TextDecoder});
const api=compiled.exports,plain=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
const identity=value=>{const result=plain(value);delete result.stage;return result;};
function delivered(){const f=api.createConservationScenarioV285();f.harvest();assert.equal(f.deliver().ok,true);return f;}
function mount(f,id,withPause=false){
  for(const step of f.steps){
    const before=f.save.profile.clanMarks,started=f.act('start',id);assert.equal(started.ok,true,started.message);
    assert.equal(f.save.profile.clanMarks,before-step.cost);
    const duplicate=f.act('start',id);assert.equal(duplicate.ok,false);assert.equal(f.save.profile.clanMarks,before-step.cost);
    const jobId=id+':'+step.to;
    assert.equal(f.act('work',jobId).ok,true);
    if(withPause){
      assert.equal(f.act('pause',jobId).ok,true);f.roundtrip();
      const paused=JSON.stringify(f.save.inventory.harvestV112),marks=f.save.profile.clanMarks;
      assert.equal(f.act('work',jobId).ok,false);assert.equal(JSON.stringify(f.save.inventory.harvestV112),paused);
      assert.equal(f.act('resume',jobId).ok,true);assert.equal(f.save.profile.clanMarks,marks);
      assert.equal(f.save.inventory.harvestV112.jobs.find(job=>job.id===jobId).unitsDone,1);
    }
    for(let i=1;i<step.units;i++)assert.equal(f.act('work',jobId).ok,true);
    const finished=JSON.stringify(f.save.inventory.harvestV112);
    assert.equal(f.act('work',jobId).ok,false);assert.equal(JSON.stringify(f.save.inventory.harvestV112),finished);
    f.roundtrip();assert.equal(f.save.inventory.harvestV112.specimens.find(item=>item.id===id).stage,step.to);
  }
}

test('six sprite subjects and one incomplete parent are made by real rites and delivered once with their receipts',()=>{
  const f=delivered(),snapshot=plain(f.snapshot());
  assert.equal(snapshot.ledger.specimens.length,8);assert.equal(snapshot.ledger.toolCondition,60);
  assert.equal(snapshot.ledger.toolUseIds.length,8);assert.equal(snapshot.deliveries[0].returnedRiteHonor,20);
  assert.equal(new Set(snapshot.ledger.specimens.map(item=>item.id)).size,8);
  for(const entry of snapshot.cases){
    const item=snapshot.ledger.specimens.find(item=>item.id===entry.specimenId);assert.ok(item);
    assert.equal(item.stage,'raw');assert.equal(item.speciesId,entry.speciesId);assert.equal(item.partId,entry.partId);
    assert.deepEqual(item.anatomyV282.excludedPartIds,entry.child?[entry.child]:[]);
  }
  const before=JSON.stringify(f.save),repeated=f.deliver();
  assert.equal(repeated.ok,true);assert.equal(repeated.returnedRiteHonor,undefined);assert.equal(JSON.stringify(f.save),before);
  f.roundtrip();assert.deepEqual(plain(f.save.inventory.harvestV112),snapshot.ledger);
});

test('real paid jobs, pause/resume and campaign imports retain every identity and missing child through mounting',()=>{
  const f=delivered(),before=plain(f.snapshot()),selected=before.cases.map(entry=>entry.specimenId);
  for(const id of selected){
    const original=identity(f.save.inventory.harvestV112.specimens.find(item=>item.id===id));
    mount(f,id,true);
    assert.deepEqual(identity(f.save.inventory.harvestV112.specimens.find(item=>item.id===id)),original);
    assert.equal(f.save.inventory.harvestV112.jobs.filter(job=>job.specimenId===id&&job.status==='completed').length,4);
    assert.equal(f.act('start',id).ok,false);
  }
  assert.equal(f.save.profile.clanMarks,200-7*14);assert.equal(f.save.inventory.harvestV112.toolCondition,60);
  assert.equal(f.save.inventory.harvestV112.specimens.length,8);assert.equal(f.save.inventory.harvestV112.jobs.length,28);
  assert.equal(f.save.profile.honor,before.honor);assert.deepEqual(plain(f.save.trophies),before.trophies);
  assert.equal(f.deliver().returnedRiteHonor,undefined);
});

test('archiving a truly incomplete parent preserves its footprint instead of regrowing the missing child',()=>{
  const f=delivered(),entry=f.snapshot().cases.find(entry=>entry.child),id=entry.specimenId;
  mount(f,id);const before=plain(f.save.inventory.harvestV112.specimens.find(item=>item.id===id));
  assert.equal(f.act('archive',id).ok,true);f.roundtrip();
  const archived=f.save.inventory.harvestV112.archive[0];
  assert.deepEqual(plain(archived.anatomyV282),before.anatomyV282);
  const stable=JSON.stringify(f.save);assert.equal(f.act('archive',id).ok,false);assert.equal(JSON.stringify(f.save),stable);
  assert.equal(f.deliver().returnedRiteHonor,undefined);assert.equal(f.save.inventory.harvestV112.archive[0].count,1);
});

function archiveLots(){
  const first=plain(api.CONSERVATION_CASES_V285[0]),partial=plain(api.CONSERVATION_CASES_V285.find(entry=>entry.child));
  const f=api.createConservationScenarioV285({cases:[first,{...first,id:'second-intact-mandible'},partial]});
  f.harvest();assert.equal(f.deliver().ok,true);
  const originals=[];
  for(const entry of f.snapshot().cases){
    mount(f,entry.specimenId);originals.push(plain(f.save.inventory.harvestV112.specimens.find(item=>item.id===entry.specimenId)));
    assert.equal(f.act('archive',entry.specimenId).ok,true);
  }
  return {f,originals};
}

test('recorded full and partial lots remain distinct; equal footprints aggregate and historical unknown lots keep their old key',()=>{
  const {f,originals}=archiveLots(),archive=f.save.inventory.harvestV112.archive;
  assert.equal(archive.length,2);
  const full=archive.find(entry=>entry.anatomyV282.excludedPartIds.length===0),partial=archive.find(entry=>entry.anatomyV282.excludedPartIds.length===1);
  assert.equal(full.count,2);assert.equal(full.qualityTotal,originals[0].quality+originals[1].quality);
  assert.equal(partial.count,1);assert.equal(partial.qualityTotal,originals[2].quality);
  assert.notEqual(api.harvestArchiveKeyV285(full),api.harvestArchiveKeyV285(partial));
  const {anatomyV282,...legacy}=plain(full);legacy.count=4;legacy.qualityTotal=200;
  assert.equal(api.harvestArchiveKeyV285(legacy),JSON.stringify([legacy.speciesId,legacy.partId]));
  assert.equal(api.forgeMaterialKeyV146(legacy),JSON.stringify([legacy.speciesId,legacy.partId]));
  f.save.inventory.harvestV112.archive.push(legacy);f.roundtrip();
  assert.equal(f.save.inventory.harvestV112.archive.length,3);
  assert.deepEqual(plain(f.save.inventory.harvestV112.archive.find(entry=>!entry.anatomyV282)),legacy);
  const reordered={...full,anatomyV282:{...anatomyV282,resourceIds:[...anatomyV282.resourceIds].reverse()}};
  assert.equal(api.harvestArchiveKeyV285(reordered),api.harvestArchiveKeyV285(full));
});

test('actual campaign import rejects forged archive anatomy and duplicate physical groups while retaining legacy unknown anatomy',()=>{
  const {f}=archiveLots(),source=plain(f.save),partial=source.inventory.harvestV112.archive.find(entry=>entry.anatomyV282.excludedPartIds.length>0);
  const mutations=[
    entry=>entry.anatomyV282.version=2,
    entry=>entry.anatomyV282.excludedPartIds=['eye'],
    entry=>entry.anatomyV282.resourceIds.push('selected-tooth'),
    entry=>entry.anatomyV282.resourceIds=[],
    entry=>entry.anatomyV282.anatomyId='synthetic-humanoid',
    entry=>entry.anatomyV282.slotId='head-core',
    entry=>entry.anatomyV282=null,
    entry=>entry.label='Invented physical piece',
  ];
  for(const mutate of mutations){
    const invalid=plain(source),row=plain(partial);mutate(row);invalid.inventory.harvestV112.archive=[row];
    assert.equal(api.normalizeHarvestInventoryV112(invalid.inventory.harvestV112),null);
    assert.equal(api.parseSaveImport(JSON.stringify(invalid)).save,null);
  }
  for(const row of [partial,(()=>{const value=plain(partial);delete value.anatomyV282;return value;})()]){
    const invalid=plain(source);invalid.inventory.harvestV112.archive=[row,plain(row)];
    assert.equal(api.parseSaveImport(JSON.stringify(invalid)).save,null,'one physical group has one counted row');
  }
  const legacy=plain(source);legacy.inventory.harvestV112.archive.forEach(entry=>{delete entry.anatomyV282;});
  legacy.inventory.harvestV112.archive=legacy.inventory.harvestV112.archive.slice(0,1);
  assert.ok(api.parseSaveImport(JSON.stringify(legacy)).save,'old anatomy-free counted rows remain readable');
});

test('forge selection and combined debit preserve each physical lot and retire exact counts and quality',()=>{
  const {f}=archiveLots(),rows=plain(f.save.inventory.harvestV112.archive);
  const full={...rows.find(entry=>entry.anatomyV282.excludedPartIds.length===0),count:3,qualityTotal:240};
  const partial={...rows.find(entry=>entry.anatomyV282.excludedPartIds.length>0),count:2,qualityTotal:120};
  const chosen=api.planForgeRepairMaterialsV146([full,partial],1,api.forgeMaterialKeyV146(partial));
  assert.ok(chosen);assert.deepEqual(plain(chosen.archive),[full,{...partial,count:1,qualityTotal:60}]);
  assert.deepEqual(plain(chosen.quote.units),[{...partial,consumed:1}]);
  const combined=api.planForgeRepairMaterialsV146([full,partial],4);
  assert.ok(combined);assert.deepEqual(plain(combined.archive),[{...partial,count:1,qualityTotal:60}]);
  assert.deepEqual(plain(combined.quote.units),[{...full,consumed:3},{...partial,consumed:1}]);
  assert.equal(new Set(combined.archive.map(api.forgeMaterialKeyV146)).size,combined.archive.length);
  assert.ok(api.normalizeHarvestInventoryV112({...f.save.inventory.harvestV112,archive:combined.archive}));
  assert.equal(api.planForgeRepairMaterialsV146([full,partial],6),null,'insufficient stock cannot become a negative or duplicate lot');
});
