import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
export * from './app/game/systems/anatomyProfilesV282';
export * from './app/game/systems/anatomyHarvestV112';
export * from './app/game/systems/ritesOfHuntV77';
export * from './app/game/systems/huntRitesRuntimeV77';
export * from './app/game/systems/harvestInventoryV112';
export * from './app/game/systems/fieldStashV112';
export {defaultSave,normalizeSave} from './app/game/save';
export {ENEMY_V7_DEFINITIONS} from './app/game/enemyRosterV7';
export {ECOLOGY_V8_ENEMIES} from './app/game/ecologyV8';
export {LEGACY_ANATOMY_CATALOGUE_V112} from './app/game/systems/anatomyCatalogueDataV282';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const mission='jungle-vey';
function scene(species='colonial-marine',kind='human',actorFlags={}){
  const actors=[{id:'body',archetype:species,kind,x:110,y:540,width:40,height:60,health:0,maxHealth:100,
    alive:false,active:true,boss:false,riteDefeatedAt:1,riteIntegrityLossV112:0,...actorFlags}];
  const player={x:100,y:540,width:40,height:60,health:100,grounded:true,climbing:false};
  const options={flayingToolOwned:true,acceptSpecimen:()=>true,toolWorkMultiplier:1};
  let state=api.createRitesOfHuntV77(mission+':0',mission);
  const context=()=>api.riteRuntimeContextV77(state,player,actors,id=>id,false,options);
  const ctx=context(),registered=api.registerRitePreyV77(state,ctx.prey[0],ctx);
  assert.equal(registered.accepted,true,registered.message);state=registered.state;
  return {get state(){return state},set state(v){state=v},actors,player,options,context,
    menu:()=>api.huntRiteMenuSnapshotV77(state,context().actor,'body',true,options)};
}
function begin(f,part,method='careful'){
  const result=api.startHuntRiteV77(f.state,'body','harvest-'+part,f.context(),{methodV281:method});
  assert.equal(result.accepted,true,result.message);f.state=result.state;return f.state.operation;
}
function finish(f){
  let elapsed=0,result;
  while(f.state.operation&&elapsed<30){result=api.stepHuntRiteV77(f.state,.05,f.context());f.state=result.state;elapsed+=.05;}
  assert.equal(f.state.operation,null);assert.equal(result?.accepted,true,result?.message);return elapsed;
}
function take(f,part,method){begin(f,part,method);finish(f);return f.state.specimensV112.at(-1);}
function restore(f,raw=JSON.parse(JSON.stringify(f.state))){return api.restoreRitesRuntimeV77(raw,f.state.runId,f.state.missionId,f.actors,f.state.elapsed,id=>id,f.options);}
function freshSave(){const save=api.defaultSave('2026-12-10T00:00:00.000Z');save.profile.clanMarks=100;save.inventory.fieldToolIds=['flaying-tool'];return save;}
const uses=f=>f.state.completedEventIds.filter(id=>id.startsWith('harvest-')||id.startsWith('flay:')).map(id=>f.state.runId+':'+id);
const returned=(f,items=api.carriedFieldSpecimensV112(f.state),receipts=uses(f))=>api.deliverHarvestV112(freshSave(),items,receipts,true,mission,0);
const parts=id=>api.anatomyPartsV112(id).map(p=>p.partId);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} must equal ${expected}`);

test('closed profiles resolve authored identities only, without label or substring admission',()=>{
  const known=new Set(['rifle-soldier','scout','heavy',...api.ENEMY_V7_DEFINITIONS.map(e=>e.id),...api.ECOLOGY_V8_ENEMIES.map(e=>e.id),
    ...Object.keys(api.LEGACY_ANATOMY_CATALOGUE_V112)]);
  const ids=api.ANATOMY_PROFILES_V282.flatMap(p=>p.speciesIds);assert.equal(new Set(ids).size,ids.length);
  for(const id of ids){assert.ok(known.has(id),'profile needs an authored source: '+id);assert.ok(api.anatomyProfileForSpeciesV282(id));}
  for(const id of ['unknown-human','friendly-colonial-marine','fake-xeno-drone','new-weyland-synth','isles:human','prototype','__proto__',
    'serekh-9--fossil-parasite','acheron-sigma--nanite-swarm']){
    assert.equal(api.anatomyProfileForSpeciesV282(id),null,id);assert.deepEqual(parts(id),[],id);
  }
  for(const id of ids)for(const p of api.anatomyPartsV112(id)){
    const descriptor=api.anatomyPartDescriptorV282(id,p.partId);assert.ok(descriptor,id+'/'+p.partId);
    assert.equal(descriptor.action,p.action);assert.equal(api.anatomyRegionForPartV282(id,p.partId).id,descriptor.regionId);
  }
});

test('synthetic, xenomorph, Yautja and fauna structures retain their own materials and admissible parts',()=>{
  assert.deepEqual(parts('weyland-synth'),['head','hand','finger','eye','component']);
  for(const partId of parts('weyland-synth'))assert.equal(api.anatomyPartDescriptorV282('weyland-synth',partId).material,'synthetic');
  for(const id of ['ancient-guardian','oseris-iv--jungle-smuggler-drone','nivalis-k--mining-exosuit'])assert.deepEqual(parts(id),['component']);
  assert.deepEqual(parts('xeno-drone'),['bone','head','jaw','tooth','claw']);
  for(const partId of parts('xeno-drone'))assert.equal(api.anatomyPartDescriptorV282('xeno-drone',partId).material,'exoskeleton');
  assert.equal(api.anatomyPartDescriptorV282('xeno-praetorian','bone').slotId,'thoracic-spur');
  assert.equal(api.anatomyRegionForPartV282('xeno-praetorian','bone').id,'torso');
  assert.equal(api.anatomyRegionForPartV282('xeno-drone','bone').id,'tail');
  assert.deepEqual(parts('bad-blood-duelist'),['head','mandible','tooth','hand','finger']);
  assert.equal(api.anatomyProfileForSpeciesV282('bad-blood-duelist').fluid,'green');
  assert.equal(api.anatomyPartDescriptorV282('bad-blood-duelist','mandible').slotId,'left-lower-mandible');
  assert.equal(api.anatomyProfileForSpeciesV282('nivalis-k--glacier-ram').bodyPlan,'quadruped');
  assert.ok(parts('nivalis-k--glacier-ram').includes('horn'));assert.ok(!parts('hell-hound-stalker').includes('horn'));
  assert.equal(api.anatomyProfileForSpeciesV282('serekh-9--armored-scarab').bodyPlan,'arthropod');
  assert.equal(api.anatomyProfileForSpeciesV282('oseris-iv--needle-frog').bodyPlan,'amphibian');
  assert.equal(api.anatomyProfileForSpeciesV282('pelagos-m--storm-eel').bodyPlan,'serpentine');
});

test('each new action completes both fixed methods with matching worn-tool preview, metadata and receipt',()=>{
  const cases=[['colonial-marine','human','finger'],['colonial-marine','human','ear'],['colonial-marine','human','eye'],
    ['colonial-marine','human','tooth'],['colonial-marine','human','hand'],['colonial-marine','human','jaw'],
    ['bad-blood-duelist','yautja','mandible'],['hell-hound-stalker','beast','claw'],['nivalis-k--glacier-ram','beast','horn'],['weyland-synth','human','component']];
  for(const [species,kind,partId] of cases)for(const method of ['quick','careful']){
    const f=scene(species,kind);f.options.toolWorkMultiplier=1.65;
    const menu=f.menu(),preview=menu.parts.find(p=>p.partId===partId).methodsV281.find(p=>p.method===method);
    assert.equal(menu.sourceEnemyId,species);assert.equal(preview.available,true,preview.reason);
    const op=begin(f,partId,method),frozen=structuredClone(op.anatomyV282);
    assert.deepEqual(f.menu().operation.anatomyV282,frozen);assert.equal(op.techniqueV281,preview.technique);
    const elapsed=finish(f),item=f.state.specimensV112[0];
    assert.ok(elapsed>=preview.seconds&&elapsed<preview.seconds+.050001);
    assert.equal(item.quality,preview.quality);assert.deepEqual(item.anatomyV282,frozen);assert.equal(item.stage,'raw');
    assert.ok(api.normalizeFieldSpecimenV112(item));assert.ok(restore(f));assert.equal(uses(f).length,1);
    assert.equal(api.startHuntRiteV77(f.state,'body','harvest-'+partId,f.context(),{methodV281:method}).accepted,false);
  }
});

test('finger then hand then forearm conserve one stock, mass and volume through save reloads',()=>{
  const f=scene(),finger=take(f,'finger','quick');f.state=restore(f);
  const preview=f.menu().parts.find(p=>p.partId==='hand');assert.equal(preview.available,true);
  assert.deepEqual(preview.anatomyV282.excludedPartIds,['finger']);near(preview.massKg,.425);
  const hand=take(f,'hand');f.state=restore(f);const limb=take(f,'limb');
  assert.deepEqual(hand.anatomyV282.excludedPartIds,['finger']);assert.deepEqual(limb.anatomyV282.excludedPartIds,['finger','hand']);
  near(finger.massKg+hand.massKg+limb.massKg,1.6);near(finger.volumeUnits+hand.volumeUnits+limb.volumeUnits,2.2);
  const claimed=f.state.specimensV112.flatMap(item=>item.anatomyV282.resourceIds);assert.equal(new Set(claimed).size,claimed.length);
  for(const partId of ['finger','hand','limb'])assert.equal(f.menu().parts.find(p=>p.partId===partId).available,false);
  assert.ok(restore(f));const delivered=returned(f);assert.equal(delivered.ok,true,delivered.reason);assert.equal(delivered.returnedRiteHonor,3);
});

test('tooth then jaw and small facial parts remain absent from a later head, never repaired by careful handling',()=>{
  const f=scene(),full=api.makeAnatomySpecimenV112(f.state.runId,'body','colonial-marine','harvest-head',100,false,'careful');
  const tooth=take(f,'tooth'),jaw=take(f,'jaw'),ear=take(f,'ear'),eye=take(f,'eye');
  assert.deepEqual(jaw.anatomyV282.excludedPartIds,['tooth']);
  const head=take(f,'head');assert.deepEqual(head.anatomyV282.excludedPartIds,['ear','eye','jaw','tooth']);
  assert.ok(head.quality<full.quality);near(tooth.massKg+jaw.massKg+ear.massKg+eye.massKg+head.massKg,full.massKg);
  near(tooth.volumeUnits+jaw.volumeUnits+ear.volumeUnits+eye.volumeUnits+head.volumeUnits,full.volumeUnits);
  assert.equal(f.menu().parts.find(p=>p.partId==='skull').available,false);assert.equal(f.menu().parts.find(p=>p.partId==='spine').available,true);
  take(f,'spine');assert.ok(restore(f));assert.equal(returned(f).ok,true);
});

test('parent before child blocks all embedded stock while independent parts stay available',()=>{
  for(const [species,kind,parent,children,independent] of [
    ['colonial-marine','human','head',['eye','ear','tooth','jaw'],'hand'],
    ['colonial-marine','human','limb',['hand','finger'],'eye'],
    ['weyland-synth','human','head',['eye'],'component'],
    ['xeno-drone','beast','head',['jaw','tooth'],'claw'],
    ['bad-blood-duelist','yautja','head',['mandible','tooth'],'hand'],
  ]){
    const f=scene(species,kind);take(f,parent);
    for(const child of children){assert.equal(f.menu().parts.find(p=>p.partId===child).available,false);assert.equal(api.startHuntRiteV77(f.state,'body','harvest-'+child,f.context()).accepted,false);}
    assert.equal(f.menu().parts.find(p=>p.partId===independent).available,true);take(f,independent);assert.ok(restore(f));
  }
});

test('xeno teeth and Yautja fangs use their own selected parent instead of a human jaw',()=>{
  for(const [species,kind,parent] of [['xeno-drone','beast','jaw'],['bad-blood-duelist','yautja','mandible']]){
    const f=scene(species,kind),tooth=take(f,'tooth'),piece=take(f,parent),head=take(f,'head');
    assert.deepEqual(piece.anatomyV282.excludedPartIds,['tooth']);assert.deepEqual(head.anatomyV282.excludedPartIds,[parent,'tooth'].sort());
    assert.equal(api.anatomyItemsConflictV282(tooth,piece),false);assert.equal(api.anatomyItemsConflictV282(piece,head),false);
    assert.ok(restore(f));assert.equal(returned(f).ok,true);
  }
});

test('partial parents and dropped children keep their exact receipts at delivery, with no second honor or wear',()=>{
  const f=scene(),finger=take(f,'finger'),drop=api.moveFieldSpecimenV112(f.state,'drop',finger.id,f.player,
    {width:1000,floorY:600,platforms:[]},'hunter',{suspended:false,operationActive:false});
  assert.equal(drop.accepted,true);f.state=drop.state;const hand=take(f,'hand');
  const result=returned(f);assert.equal(result.ok,true,result.reason);assert.deepEqual(result.inventory.harvestV112.specimens,[hand]);
  assert.equal(result.inventory.harvestV112.toolCondition,90);assert.equal(result.returnedRiteHonor,3);
  assert.equal(returned(f,[hand],uses(f).filter(id=>!id.includes('harvest-finger:'))).ok,false,'invented exclusions require their earlier real receipt');
  assert.equal(returned(f,[hand],[...uses(f)].reverse()).ok,false,'a future child cannot explain a parent already completed');
  const save={...freshSave(),inventory:result.inventory},again=api.deliverHarvestV112(save,[hand],uses(f),true,mission,0);
  assert.equal(again.ok,true);assert.equal(again.inventory,save.inventory);assert.equal(again.returnedRiteHonor,undefined);
  const face=scene();take(face,'eye');take(face,'head');
  const fakeLegacyHead=api.makeAnatomySpecimenV112(face.state.runId,'body','colonial-marine','harvest-head',100,false,'careful',undefined,[],false);
  assert.ok(api.normalizeFieldSpecimenV112(fakeLegacyHead),'a genuine intact V281 head remains importable on its own');
  assert.equal(returned(face,[fakeLegacyHead]).ok,false,'legacy absence cannot restore a child proved absent by an earlier receipt');
});

test('paid conservation preserves parent absences, quality, material identity and idempotent jobs',()=>{
  const f=scene('weyland-synth','human');take(f,'eye','quick');const head=take(f,'head','careful');
  const delivered=returned(f);assert.equal(delivered.ok,true,delivered.reason);
  let save={...freshSave(),inventory:delivered.inventory};const start=api.startConservationV112(save,head.id);assert.equal(start.ok,true);save=start.save;
  const jobId=save.inventory.harvestV112.jobs.find(job=>job.specimenId===head.id).id;
  const paid=save.profile.clanMarks,duplicate=api.startConservationV112(save,head.id);assert.equal(duplicate.ok,false);assert.equal(duplicate.save.profile.clanMarks,paid);
  const paused=api.pauseConservationV112(save,jobId);assert.equal(paused.ok,true);save=paused.save;
  const resumed=api.resumeConservationV112(save,jobId);assert.equal(resumed.ok,true);save=resumed.save;
  for(let i=0;i<3;i++){const worked=api.workConservationV112(save,jobId);assert.equal(worked.ok,true);save=worked.save;}
  const cleaned=save.inventory.harvestV112.specimens.find(item=>item.id===head.id);
  assert.equal(cleaned.stage,'cleaned');assert.equal(cleaned.quality,head.quality);assert.deepEqual(cleaned.anatomyV282,head.anatomyV282);
  assert.equal(cleaned.massKg,head.massKg);assert.equal(save.profile.clanMarks,paid);
  assert.deepEqual(api.normalizeSave(JSON.parse(JSON.stringify(save))).inventory.harvestV112,save.inventory.harvestV112);
});

test('forged resources, missing metadata, cross-species claims and changed partial measures fail closed',()=>{
  const f=scene();take(f,'finger');const hand=take(f,'hand');
  for(const change of [i=>delete i.anatomyV282,i=>i.anatomyV282.resourceIds.push('left-index'),i=>i.anatomyV282.excludedPartIds=[],
    i=>i.anatomyV282.excludedPartIds.push('tail'),i=>i.anatomyV282.slotId='right-hand',i=>i.anatomyV282.anatomyId='xenomorph',
    i=>i.massKg=.45,i=>i.speciesId='unknown-human',i=>i.anatomyV282.version=2]){
    const invalid=structuredClone(hand);change(invalid);assert.equal(api.normalizeFieldSpecimenV112(invalid),null);
    const state=structuredClone(f.state);state.specimensV112[1]=invalid;assert.equal(restore(f,state),null);
  }
  const full=api.makeAnatomySpecimenV112(f.state.runId,'body','colonial-marine','harvest-hand',100,false,'careful');
  assert.equal(api.normalizeHarvestInventoryV112({...api.emptyHarvestInventoryV112(),specimens:[f.state.specimensV112[0],full]}),null);
});

test('old V281 specimens and active gestures retain valid identity without optional V282 metadata',()=>{
  const legacy=scene(),started=api.startHuntRiteV77(legacy.state,'body','harvest-skull',legacy.context());
  assert.equal(started.accepted,true);legacy.state=started.state;assert.equal(legacy.state.operation.anatomyV282,undefined);finish(legacy);
  assert.equal(legacy.state.specimensV112[0].anatomyV282,undefined);assert.ok(restore(legacy));
  for(const partId of ['skull','head','spine','limb']){
    const f=scene();begin(f,partId,'quick');delete f.state.operation.anatomyV282;assert.ok(restore(f));finish(f);
    const item=f.state.specimensV112[0];assert.equal(item.anatomyV282,undefined);assert.ok(api.normalizeFieldSpecimenV112(item));assert.ok(restore(f));
    assert.equal(returned(f).ok,true);
  }
  const partial=scene();take(partial,'tooth');
  const cut=api.startHuntRiteV77(partial.state,'body','harvest-skull',partial.context());assert.equal(cut.accepted,true);partial.state=cut.state;
  assert.equal(partial.state.operation.methodV281,undefined);assert.deepEqual(partial.state.operation.anatomyV282.excludedPartIds,['tooth']);
  finish(partial);assert.ok(restore(partial));assert.equal(returned(partial).ok,true);
  const synthetic=scene('weyland-synth');begin(synthetic,'head');delete synthetic.state.operation.anatomyV282;assert.equal(restore(synthetic),null);
});

test('dignity, protected status, kind, companion and prior ownership cannot be overridden by a new method',()=>{
  for(const flags of [{riteWorthyV282:false},{riteProtectedPreyV282:true},{riteCompanionV282:true}]){
    const f=scene('bad-blood-duelist','yautja',flags);
    assert.equal(api.startHuntRiteV77(f.state,'body','harvest-mandible',f.context(),{methodV281:'careful',confirmDishonor:true}).accepted,false);
    assert.equal(f.menu().parts.length,0);assert.equal(f.state.specimensV112.length,0);
  }
  const mismatched=scene('bad-blood-duelist','beast');assert.equal(mismatched.menu().parts.length,0);
  const claimed=scene();claimed.state.corpses[0].claimedBy='another-hunter';
  const context=claimed.context();context.prey[0].claimedBy='another-hunter';
  assert.equal(api.startHuntRiteV77(claimed.state,'body','harvest-hand',context,{methodV281:'quick'}).accepted,false);
  const live=scene();begin(live,'hand');live.actors[0].riteProtectedPreyV282=true;
  live.state=api.stepHuntRiteV77(live.state,.05,live.context()).state;assert.equal(live.state.operation,null);assert.deepEqual(uses(live),[]);
});

test('paused partial work persists a fixed footprint; lost contact or changed anatomy interrupts without reward',()=>{
  const f=scene();take(f,'finger');begin(f,'hand','careful');
  f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
  const frozen=structuredClone(f.state),paused=api.stepHuntRiteV77(f.state,.1,{...f.context(),suspended:true});assert.deepEqual(paused.state,frozen);
  f.state=restore(f);assert.deepEqual(f.state.operation.anatomyV282.excludedPartIds,['finger']);
  f.options.worksiteMethodReachableV281=()=>false;f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
  assert.equal(f.state.operation,null);assert.equal(f.state.specimensV112.length,1);assert.equal(uses(f).length,1);
  f.options.worksiteMethodReachableV281=()=>true;begin(f,'hand');f.state.specimensV112=[];f.state.completedEventIds=[];
  f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;assert.equal(f.state.operation,null);assert.equal(f.state.specimensV112.length,0);
});
