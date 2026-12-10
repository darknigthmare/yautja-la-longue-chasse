import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
export * from './app/game/systems/sharedAnatomyStockV282';
export * from './app/game/systems/anatomyProfilesV282';
export * from './app/game/systems/anatomyHarvestV112';
export * from './app/game/systems/ritesOfHuntV77';
export * from './app/game/systems/huntRitesRuntimeV77';
export * from './app/game/systems/fieldStashV112';
export * from './app/game/systems/harvestInventoryV112';
export {defaultSave,normalizeSave} from './app/game/save';
export {enemyTrophyGameplayForEnemyId} from './app/game/enemyTrophyGameplayV18';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const mission='jungle-vey',runId=mission+':0';
function dropFor(speciesId,collected=false,runtimeId='body'){
  const asset=api.enemyTrophyGameplayForEnemyId(speciesId);assert.ok(asset,speciesId);
  return {enemyRuntimeId:runtimeId,sourceEnemyId:speciesId,collected,claim:{definitionId:asset.definitionId,sourceEnemyId:speciesId}};
}
const source=speciesId=>({id:'body',sourceEnemyId:speciesId});
function itemFor(speciesId,partId,previous=[]){
  const item=api.makeAnatomySpecimenV112(runId,'body',speciesId,'harvest-'+partId,100,false,'careful',undefined,previous);
  assert.ok(item,speciesId+'/'+partId);return item;
}
function scene(speciesId='xeno-drone',kind='beast'){
  const actors=[{id:'body',archetype:speciesId,kind,x:110,y:540,width:40,height:60,health:0,maxHealth:100,
    alive:false,active:true,boss:false,riteDefeatedAt:0,riteIntegrityLossV112:0}];
  const player={x:100,y:540,width:40,height:60,health:100,grounded:true,climbing:false};
  const drops=[dropFor(speciesId)],options={flayingToolOwned:true,acceptSpecimen:()=>true,toolWorkMultiplier:1,
    sharedAnatomyLockedReasonV282:(corpse,action)=>api.sharedAnatomyFieldLockedReasonV282(runId,corpse,action,drops)};
  let state=api.createRitesOfHuntV77(runId,mission);
  const context=()=>api.riteRuntimeContextV77(state,player,actors,id=>id,false,options);
  const ctx=context(),registered=api.registerRitePreyV77(state,ctx.prey[0],ctx);
  assert.equal(registered.accepted,true,registered.message);state=registered.state;
  return {get state(){return state},set state(v){state=v},actors,player,drops,options,context,
    menu:()=>api.huntRiteMenuSnapshotV77(state,context().actor,'body',true,options)};
}
function begin(f,part='head',method='careful'){
  const started=api.startHuntRiteV77(f.state,'body','harvest-'+part,f.context(),{methodV281:method});
  assert.equal(started.accepted,true,started.message);f.state=started.state;
}
function finish(f){
  let elapsed=0;
  while(f.state.operation&&elapsed<30){f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;elapsed+=.05;}
  assert.equal(f.state.operation,null);assert.ok(f.state.specimensV112.length);return f.state.specimensV112.at(-1);
}
const restore=f=>api.restoreRitesRuntimeV77(JSON.parse(JSON.stringify(f.state)),runId,mission,f.actors,f.state.elapsed,id=>id,f.options);

test('shared stock binds exact authored trophy definitions to real profile slots, never historical part categories',()=>{
  assert.equal(api.SHARED_ANATOMY_TROPHIES_V282.length,18);
  assert.equal(new Set(api.SHARED_ANATOMY_TROPHIES_V282.map(entry=>entry.definitionId)).size,16);
  for(const entry of api.SHARED_ANATOMY_TROPHIES_V282){
    const asset=api.enemyTrophyGameplayForEnemyId(entry.speciesId),profile=api.anatomyProfileForSpeciesV282(entry.speciesId);
    assert.equal(asset.definitionId,entry.definitionId);assert.ok(asset.enemyIds.includes(entry.speciesId));
    assert.ok(entry.resourceIds.every(id=>profile.parts.some(part=>part.resourceIds.includes(id))));
    assert.equal(api.sharedAnatomyOverlapV282(entry.speciesId,entry.definitionId),entry);
    assert.equal(api.sharedAnatomyOverlapV282(entry.speciesId,'trophy-cryostalker'),null);
  }
  for(const speciesId of ['colonial-marine','acheron-sigma--mercenary-guardian','bad-blood-duelist','acheron-sigma--trophy-seeker','weyland-synth']){
    const drop=dropFor(speciesId,true);
    assert.equal(api.sharedAnatomyOverlapV282(speciesId,drop.claim.definitionId),null);
    for(const part of api.anatomyPartsV112(speciesId))
      assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(speciesId),part.action,[drop]),null);
  }
});

test('the nine cranial xenomorph trophies and field heads exclude one another while inner jaws and unrelated parts stay distinct',()=>{
  const entries=api.SHARED_ANATOMY_TROPHIES_V282.filter(entry=>entry.resourceIds.includes('xeno-head-shell'));assert.equal(entries.length,9);
  for(const entry of entries){
    const drop=dropFor(entry.speciesId),head=itemFor(entry.speciesId,'head');
    assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(entry.speciesId),'harvest-head',[drop]),null,'an unclaimed drop consumes no stock');
    assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,drop,[head]));
    drop.collected=true;assert.ok(api.sharedAnatomyFieldLockedReasonV282(runId,source(entry.speciesId),'harvest-head',[drop]));
    for(const part of ['jaw','tooth','claw']){
      assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(entry.speciesId),'harvest-'+part,[drop]),null);
      assert.equal(api.sharedAnatomyTrophyLockedReasonV282(runId,drop,[itemFor(entry.speciesId,part)]),null);
    }
    assert.equal(api.sharedAnatomyStockValidV282(runId,[drop],[head]),false);
    assert.deepEqual(api.sharedAnatomyCollisionsV282(runId,[drop],[head])[0].resourceIds,['xeno-head-shell']);
  }
  const spitter='naraka-delta--swamp-xeno-spitter',gland=dropFor(spitter,true);
  assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(spitter),'harvest-head',[gland]),null);
  assert.equal(api.sharedAnatomyTrophyLockedReasonV282(runId,gland,[itemFor(spitter,'head')]),null);
});

test('inspected fauna lower jaws, selected canine, alar claw and horn fragment share only their declared stock',()=>{
  const cases=[['hell-hound-stalker','jaw'],['cinder-12--hell-hound-stalker','tooth'],['naraka-delta--reed-cat','jaw'],
    ['oseris-iv--thunder-macaque','tooth'],['canopy-razorwing','claw'],['oseris-iv--canopy-razorwing','claw'],
    ['nivalis-k--glacier-ram','horn'],['cinder-12--basalt-ram','horn'],['serekh-9--salt-ram','horn']];
  for(const [speciesId,partId] of cases){
    const drop=dropFor(speciesId,true),item=itemFor(speciesId,partId);
    assert.ok(api.sharedAnatomyFieldLockedReasonV282(runId,source(speciesId),'harvest-'+partId,[drop]));
    assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,drop,[item]));
    assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(speciesId),'analyze',[drop]),null);
    assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(speciesId),'flay',[drop]),null);
  }
  for(const speciesId of ['serekh-9--dust-jackal','oseris-iv--mist-pouncer','pelagos-m--razor-shark']){
    const drop=dropFor(speciesId,true);
    assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source(speciesId),'harvest-jaw',[drop]),null,'upper V18 object is not the selected lower mandible');
    assert.equal(api.sharedAnatomyTrophyLockedReasonV282(runId,drop,[itemFor(speciesId,'tooth')]),null);
  }
});

test('another actor, species, definition or encounter cannot reserve or free this body stock',()=>{
  const drop=dropFor('xeno-drone',true),head=itemFor('xeno-drone','head');
  for(const foreign of [{...drop,enemyRuntimeId:'another-body'},
    {...drop,sourceEnemyId:'xeno-praetorian'},
    {...drop,claim:{...drop.claim,definitionId:'enemy-trophy-biomask-fendu'}},
    {...drop,claim:{...drop.claim,sourceEnemyId:'xeno-praetorian'}}]){
    assert.equal(api.sharedAnatomyFieldLockedReasonV282(runId,source('xeno-drone'),'harvest-head',[foreign]),null);
    assert.equal(api.sharedAnatomyTrophyLockedReasonV282(runId,foreign,[head]),null);
  }
  assert.equal(api.sharedAnatomyTrophyLockedReasonV282('jungle-vey:1',drop,[head]),null);
  const old=structuredClone(drop);delete old.claim.sourceEnemyId;
  assert.ok(api.sharedAnatomyFieldLockedReasonV282(runId,source('xeno-drone'),'harvest-head',[old]),'old explicit source plus exact definition remains evidence');
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,old,[head]));
});

test('principal-first is shown by both method previews and rejected on admission without a specimen, receipt or tool use',()=>{
  const f=scene();f.drops[0].collected=true;
  const head=f.menu().parts.find(part=>part.partId==='head');assert.equal(head.available,false);
  assert.match(head.reason,/trophée secondaire/);
  for(const method of ['quick','careful']){
    assert.equal(head.methodsV281.find(option=>option.method===method).available,false);
    const before=structuredClone(f.state),started=api.startHuntRiteV77(f.state,'body','harvest-head',f.context(),{methodV281:method});
    assert.equal(started.accepted,false);assert.deepEqual(started.state,before);
  }
  assert.ok(f.menu().parts.find(part=>part.partId==='jaw').available);
  assert.equal(f.menu().stock.remaining,f.menu().stock.total-1,'the remaining-stock count excludes the consumed head');
  assert.deepEqual(f.state.specimensV112,[]);assert.deepEqual(f.state.completedEventIds,[]);
});

test('a newly conflicting principal receipt interrupts a running or restored gesture without disturbing elapsed time or rewards',()=>{
  const f=scene();begin(f);f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
  const elapsed=f.state.elapsed;f.drops[0].collected=true;
  const paused=api.stepHuntRiteV77(f.state,.05,{...f.context(),suspended:true});assert.deepEqual(paused.state,f.state);
  const imported=restore(f);assert.ok(imported);assert.equal(imported.operation,null);assert.equal(imported.elapsed,elapsed);
  assert.deepEqual(imported.specimensV112,[]);assert.deepEqual(imported.completedEventIds,[]);
  const step=api.stepHuntRiteV77(f.state,.05,f.context());assert.equal(step.accepted,false);assert.equal(step.state.operation,null);
  assert.match(step.message,/Aucun prélèvement ni usure/);assert.deepEqual(step.state.specimensV112,[]);assert.deepEqual(step.state.completedEventIds,[]);
  delete f.options.sharedAnatomyLockedReasonV282;assert.ok(restore(f).operation,'legacy callers without this adapter retain their contract');
});

test('field-first stays consumed after ground deposit, delivery, paid conservation, archive and campaign normalization',()=>{
  const f=scene();begin(f);const head=finish(f),before=structuredClone(f.state);
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],f.state.specimensV112));
  const deposited=api.moveFieldSpecimenV112(f.state,'drop',head.id,f.player,{width:500,floorY:600,platforms:[]},'hunter',
    {suspended:false,operationActive:false});assert.equal(deposited.accepted,true);f.state=deposited.state;
  assert.equal(api.carriedFieldSpecimensV112(f.state).length,0);
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],f.state.specimensV112),'the canonical ledger includes ground deposits');
  const taken=api.moveFieldSpecimenV112(f.state,'take',head.id,f.player,{width:500,floorY:600,platforms:[]},'hunter',
    {suspended:false,operationActive:false});assert.equal(taken.accepted,true);f.state=taken.state;
  let save=api.defaultSave('2026-12-10T00:00:00.000Z');save.profile.clanMarks=100;save.inventory.fieldToolIds=['flaying-tool'];
  const uses=f.state.completedEventIds.map(id=>runId+':'+id);
  const delivered=api.deliverHarvestV112(save,api.carriedFieldSpecimensV112(f.state),uses,true,mission,0);
  assert.equal(delivered.ok,true,delivered.reason);save={...save,inventory:delivered.inventory};
  assert.deepEqual(f.state.specimensV112,before.specimensV112,'delivery does not erase the source proof');
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],save.inventory.harvestV112.specimens));
  for(const step of api.CONSERVATION_STEPS_V112){
    const started=api.startConservationV112(save,head.id);assert.equal(started.ok,true,started.message);save=started.save;
    const job=save.inventory.harvestV112.jobs.find(job=>job.specimenId===head.id&&job.status==='active');
    for(let i=0;i<step.units;i++){const work=api.workConservationV112(save,job.id);assert.equal(work.ok,true);save=work.save;}
    assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],save.inventory.harvestV112.specimens));
  }
  save=api.normalizeSave(JSON.parse(JSON.stringify(save)));
  const archived=api.archiveMountedSpecimenV112(save,head.id);assert.equal(archived.ok,true);save=archived.save;
  assert.equal(save.inventory.harvestV112.specimens.length,0);
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],f.state.specimensV112),'archive never refills the defeated source');
  assert.equal(api.sharedAnatomyStockValidV282(runId,f.drops,f.state.specimensV112),true);
  assert.ok(restore(f));assert.equal(f.state.completedEventIds.length,1);
});

test('historical collisions remain loadable, are diagnosed, and cannot start another collection',()=>{
  const f=scene();begin(f);finish(f);f.drops[0].collected=true;
  const imported=restore(f);assert.ok(imported);assert.deepEqual(imported.specimensV112,f.state.specimensV112);
  assert.deepEqual(imported.completedEventIds,f.state.completedEventIds);
  assert.equal(api.sharedAnatomyStockValidV282(runId,f.drops,imported.specimensV112),false);
  const collision=api.sharedAnatomyCollisionsV282(runId,f.drops,imported.specimensV112);
  assert.deepEqual(collision,[{sourceId:runId+':body',speciesId:'xeno-drone',definitionId:'enemy-trophy-dome-cranien',partId:'head',resourceIds:['xeno-head-shell']}]);
  assert.equal(api.startHuntRiteV77(imported,'body','harvest-head',f.context(),{methodV281:'quick'}).accepted,false);
  assert.ok(api.sharedAnatomyTrophyLockedReasonV282(runId,f.drops[0],imported.specimensV112));
  const human=scene('colonial-marine','human');begin(human);finish(human);human.drops[0].collected=true;
  assert.ok(restore(human));assert.equal(api.sharedAnatomyStockValidV282(runId,human.drops,human.state.specimensV112),true);
});
