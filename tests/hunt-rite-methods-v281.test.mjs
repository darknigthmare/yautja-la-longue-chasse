import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const compiled=await build({stdin:{contents:`
  export * from './app/game/systems/huntRiteMethodsV281';
  export * from './app/game/systems/anatomyHarvestV112';
  export * from './app/game/systems/ritesOfHuntV77';
  export * from './app/game/systems/huntRitesRuntimeV77';
  export * from './app/game/systems/harvestInventoryV112';
  export * from './app/game/systems/fieldStashV112';
  export {defaultSave,normalizeSave} from './app/game/save';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const mission='jungle-vey';
function scene(species='colonial-marine',kind='human') {
  const player={x:100,y:540,width:40,height:60,health:100,grounded:true,climbing:false};
  const actors=[{id:'body',archetype:species,kind,x:110,y:540,width:40,height:60,health:0,maxHealth:100,
    alive:false,active:true,boss:false,riteDefeatedAt:1,riteIntegrityLossV112:0}];
  const options={flayingToolOwned:true,acceptSpecimen:()=>true,toolWorkMultiplier:1};
  let state=api.createRitesOfHuntV77(mission+':0',mission);
  const context=()=>api.riteRuntimeContextV77(state,player,actors,id=>id,false,options);
  const ctx=context(),registered=api.registerRitePreyV77(state,ctx.prey[0],ctx);
  assert.equal(registered.accepted,true,registered.message);state=registered.state;
  return {get state(){return state},set state(next){state=next},player,actors,options,context,
    menu:()=>api.huntRiteMenuSnapshotV77(state,context().actor,'body',true,options)};
}
function begin(f,action,methodV281) {
  const result=api.startHuntRiteV77(f.state,'body',action,f.context(),methodV281===undefined?{}:{methodV281});
  assert.equal(result.accepted,true,result.message);f.state=result.state;return f.state.operation;
}
function finish(f) {
  let ticks=0,result;
  while(f.state.operation&&ticks++<600) {result=api.stepHuntRiteV77(f.state,.05,f.context());f.state=result.state;}
  assert.equal(f.state.operation,null);assert.equal(result?.accepted,true,result?.message);
  return ticks*.05;
}
function act(f,action,method) {begin(f,action,method);return finish(f);}
function restored(f,raw=JSON.parse(JSON.stringify(f.state))) {
  return api.restoreRitesRuntimeV77(raw,f.state.runId,f.state.missionId,f.actors,f.state.elapsed,id=>id,f.options);
}
const campaign=()=>{const save=api.defaultSave('2026-12-09T00:00:00.000Z');save.profile.clanMarks=100;
  save.inventory.fieldToolIds=['flaying-tool'];return save;};
const uses=f=>f.state.completedEventIds.filter(id=>id.startsWith('flay:')||id.startsWith('harvest-')).map(id=>f.state.runId+':'+id);
function returned(f) {
  const save=campaign(),result=api.deliverHarvestV112(save,api.carriedFieldSpecimensV112(f.state),uses(f),true,mission,0);
  assert.equal(result.ok,true,result.reason);return {...save,inventory:result.inventory};
}

test('historical calls and checkpoints preserve their exact base time, shape, raw stage and quality',()=>{
  const f=scene(),op=begin(f,'harvest-skull');
  assert.equal(op.methodV281,undefined);assert.equal(op.techniqueV281,undefined);
  assert.equal(api.riteOperationSecondsV77('harvest-skull','colonial-marine'),4.2);
  f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
  assert.equal(f.state.operation.elapsed,.05);assert.deepEqual(restored(f),f.state);
  finish(f);const item=f.state.specimensV112[0];
  assert.equal(item.quality,88);assert.equal(item.stage,'raw');assert.equal(item.methodV281,undefined);
  assert.deepEqual(restored(f),f.state);
});

test('all work families expose two stable alternatives for each of the two admitted methods',()=>{
  for(const action of ['flay','harvest-hide','harvest-tissue','harvest-bone','harvest-skull','harvest-head','harvest-spine','harvest-limb']) {
    for(const method of ['quick','careful']) {
      const observed=new Set();
      for(let corpse=0;corpse<40;corpse++) {
        const source='jungle-vey:0:body-'+corpse,technique=api.selectHuntRiteTechniqueV281(source,action,method);
        assert.equal(api.selectHuntRiteTechniqueV281(source,action,method),technique);
        const index=api.huntRiteTechniqueIndexV281(action,method,technique);observed.add(index);
        assert.equal(api.validHuntRiteMethodRecordV281(source,action,method,technique),true);
        assert.equal(api.validHuntRiteMethodRecordV281(source,action,method,technique.replace(/-[01]$/, '-'+(1-index))),false);
      }
      assert.deepEqual([...observed].sort(),[0,1],action+'/'+method);
    }
  }
  assert.equal(api.validHuntRiteMethodRecordV281('s','analyze','quick',null),false);
});

test('quick and careful admission, preview and live worn-tool clock agree without changing elapsed units',()=>{
  for(const method of ['quick','careful']) {
    const f=scene();f.options.toolWorkMultiplier=1.65;
    const preview=f.menu().parts.find(part=>part.action==='harvest-skull').methodsV281.find(p=>p.method===method);
    assert.equal(preview.available,true);
    const op=begin(f,'harvest-skull',method);assert.equal(op.techniqueV281,preview.technique);
    const snap=f.menu().operation;
    assert.equal(snap.secondsTotal,preview.seconds);assert.equal(snap.quality,preview.quality);assert.equal(snap.methodV281,method);
    f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
    assert.ok(Math.abs(f.state.operation.elapsed-.05/(1.65*(method==='quick'?.62:1.7)))<1e-12);
    assert.ok(Math.abs(f.menu().operation.secondsRemaining-(preview.seconds-.05))<1e-10);
    const elapsed=.05+finish(f);assert.ok(elapsed>=preview.seconds&&elapsed<preview.seconds+.050001);
    assert.equal(f.state.specimensV112[0].quality,preview.quality);
    assert.equal(f.state.specimensV112[0].techniqueV281,preview.technique);assert.ok(restored(f));
  }
});

test('all harvest families complete either method as one finite specimen with one matching receipt',()=>{
  for(const [species,kind,action] of [
    ['hell-hound-stalker','beast','harvest-hide'],['hell-hound-stalker','beast','harvest-tissue'],
    ['xeno-drone','beast','harvest-bone'],['colonial-marine','human','harvest-skull'],
    ['colonial-marine','human','harvest-head'],['colonial-marine','human','harvest-spine'],['colonial-marine','human','harvest-limb'],
  ])for(const method of ['quick','careful']) {
    const f=scene(species,kind);if(action==='harvest-hide')act(f,'flay');
    const preview=f.menu().parts.find(part=>part.action===action).methodsV281.find(p=>p.method===method);
    const duration=act(f,action,method),item=f.state.specimensV112[0];
    assert.ok(duration>=preview.seconds&&duration<preview.seconds+.050001);
    assert.equal(item.quality,preview.quality);assert.equal(item.methodV281,method);assert.equal(item.techniqueV281,preview.technique);
    assert.equal(f.state.completedEventIds.filter(id=>id===action+':body').length,1);assert.ok(restored(f));
    assert.ok(api.normalizeFieldSpecimenV112(item));
    assert.equal(api.startHuntRiteV77(f.state,'body',action,f.context(),{methodV281:method==='quick'?'careful':'quick'}).accepted,false);
  }
});

test('care preserves more of the available quality, never repairs battle damage and never grants workshop stages',()=>{
  const part=api.anatomyPartV112('colonial-marine','harvest-skull');
  for(const integrity of [0,1,25,60,99,100])for(const analyzed of [false,true]) {
    const quick=api.specimenQualityV112(integrity,part,analyzed,'quick');
    const careful=api.specimenQualityV112(integrity,part,analyzed,'careful');
    const ceiling=Math.round(100-(100-integrity)*part.fragility);
    assert.ok(Number.isInteger(quick)&&quick>=0&&quick<=100);assert.ok(careful>=quick&&careful<=ceiling);
  }
  const quick=scene(),careful=scene();act(quick,'harvest-head','quick');act(careful,'harvest-head','careful');
  assert.ok(careful.state.specimensV112[0].quality>quick.state.specimensV112[0].quality);
  assert.equal(quick.state.specimensV112[0].stage,'raw');assert.equal(careful.state.specimensV112[0].stage,'raw');
  assert.ok(api.anatomyPartV112('colonial-marine','harvest-head').massKg>part.massKg);
});

test('V281 takes retain explicit anatomy and worthy, unprotected live proof when V282 adds other head profiles',()=>{
  for(const action of ['harvest-head','harvest-spine','harvest-limb']) {
    const invalid=[['unknown-human','human'],['colonial-marine','beast'],...(action==='harvest-head'?[]:[['weyland-synth','human'],['xeno-drone','beast']])];
    for(const [species,kind] of invalid) {
      const f=scene(species,kind);
      assert.equal(api.startHuntRiteV77(f.state,'body',action,f.context(),{methodV281:'quick'}).accepted,false);
      assert.equal(f.menu().parts.some(p=>p.action===action),false);
    }
    for(const change of [{worthy:false},{protectedPrey:true},{sourceEnemyId:'weyland-synth'},{active:false}]) {
      const f=scene(),ctx=f.context();Object.assign(ctx.prey[0],change);
      assert.equal(api.startHuntRiteV77(f.state,'body',action,ctx,{methodV281:'careful',confirmDishonor:true}).accepted,false);
    }
    const valid=scene();const op=begin(valid,action);assert.equal(op.methodV281,'quick');assert.ok(restored(valid));
  }
});

test('head plus separate spine and one forearm stay finite, while combined skull consumes both head and spine',()=>{
  const split=scene();act(split,'harvest-head','quick');act(split,'harvest-spine','careful');act(split,'harvest-limb','quick');
  assert.equal(split.state.specimensV112.length,3);assert.ok(restored(split));
  assert.equal(api.startHuntRiteV77(split.state,'body','harvest-skull',split.context(),{methodV281:'careful'}).accepted,false);
  assert.equal(split.menu().parts.find(p=>p.action==='harvest-skull').available,false);assert.equal(split.menu().stock.remaining,0);
  for(const action of ['harvest-head','harvest-spine','harvest-limb'])
    assert.equal(api.startHuntRiteV77(split.state,'body',action,split.context(),{methodV281:'careful'}).accepted,false);
  const together=scene();act(together,'harvest-skull','careful');
  for(const action of ['harvest-head','harvest-spine']) {
    assert.equal(api.startHuntRiteV77(together.state,'body',action,together.context()).accepted,false);
    assert.equal(together.menu().parts.find(p=>p.action===action).methodsV281.every(p=>!p.available),true);
  }
  act(together,'harvest-limb','quick');assert.equal(together.state.specimensV112.length,2);assert.ok(restored(together));
});

test('depositing and recovering a raw head preserves its quality, gesture and consumed stock',()=>{
  const f=scene();act(f,'harvest-head','quick');const item=structuredClone(f.state.specimensV112[0]);
  const world={width:1000,floorY:600,platforms:[]},options={suspended:false,operationActive:false};
  const drop=api.moveFieldSpecimenV112(f.state,'drop',item.id,f.player,world,'hunter',options);
  assert.equal(drop.accepted,true);f.state=drop.state;assert.equal(api.carriedFieldSpecimensV112(f.state).length,0);
  assert.equal(api.startHuntRiteV77(f.state,'body','harvest-skull',f.context(),{methodV281:'careful'}).accepted,false);
  assert.ok(restored(f));
  const take=api.moveFieldSpecimenV112(f.state,'take',item.id,f.player,world,'hunter',options);
  assert.equal(take.accepted,true);f.state=take.state;
  assert.deepEqual(api.carriedFieldSpecimensV112(f.state),[item]);assert.deepEqual(f.state.completedEventIds,['harvest-head:body']);
});

test('pause/reload freezes a chosen gesture; injury interrupts it without stock or wear and retry is stable',()=>{
  const f=scene(),op=begin(f,'harvest-spine','careful');
  f.state=api.stepHuntRiteV77(f.state,.1,f.context()).state;const frozen=structuredClone(f.state);
  const paused=api.stepHuntRiteV77(f.state,.1,{...f.context(),suspended:true});assert.deepEqual(paused.state,frozen);
  f.state=restored(f);assert.ok(f.state);assert.equal(f.state.operation.techniqueV281,op.techniqueV281);
  const injury=api.stepHuntRiteV77(f.state,.05,{...f.context(),health:99});f.state=injury.state;
  assert.equal(f.state.operation,null);assert.deepEqual(f.state.specimensV112,[]);assert.deepEqual(uses(f),[]);
  assert.equal(begin(f,'harvest-spine','careful').techniqueV281,op.techniqueV281);finish(f);
  const ledger=returned(f).inventory.harvestV112;assert.equal(ledger.toolCondition,95);assert.equal(ledger.specimens.length,1);
});

test('changed capacity, ownership, anatomy or physical contact cancels both methods without completion',()=>{
  for(const method of ['quick','careful'])for(const change of ['capacity','protected','owner','footing','reach']) {
    const f=scene();begin(f,'harvest-limb',method);const ctx=f.context();
    if(change==='capacity') {f.options.acceptSpecimen=()=>false;}
    if(change==='protected')ctx.prey[0].protectedPrey=true;
    if(change==='owner')ctx.prey[0].claimedBy='companion';
    if(change==='footing')ctx.grounded=false;
    if(change==='reach')ctx.worksiteReachable=()=>false;
    for(let i=0;i<200&&f.state.operation;i++)f.state=api.stepHuntRiteV77(f.state,.05,change==='capacity'?f.context():ctx).state;
    assert.equal(f.state.operation,null,method+'/'+change);assert.equal(f.state.specimensV112.length,0);assert.deepEqual(uses(f),[]);
  }
});

test('invalid methods and cross-action or missing technique metadata are refused without migrating legacy gestures',()=>{
  const f=scene();
  for(const [action,method] of [['harvest-head','invented'],['analyze','quick'],['hang','careful']])
    assert.equal(api.startHuntRiteV77(f.state,'body',action,f.context(),{methodV281:method}).accepted,false);
  begin(f,'harvest-head','careful');
  for(const mutate of [s=>delete s.operation.techniqueV281,s=>delete s.operation.methodV281,
    s=>{s.operation.methodV281='invented'},s=>{s.operation.techniqueV281='spine-careful-0'},
    s=>{s.operation.elapsed=api.riteOperationSecondsV77('harvest-head','colonial-marine')}]) {
    const invalid=structuredClone(f.state);mutate(invalid);assert.equal(restored(f,invalid),null);
  }
  finish(f);
  for(const mutate of [s=>delete s.specimensV112[0].methodV281,s=>delete s.specimensV112[0].techniqueV281,
    s=>{s.specimensV112[0].quality=100},s=>{s.specimensV112[0].flayMethodV281='careful'},
    s=>{s.specimensV112[0].speciesId='weyland-synth'}]) {
    const invalid=structuredClone(f.state);mutate(invalid);assert.equal(restored(f,invalid),null);
  }
});

test('quick flaying records its skin damage ceiling and later careful extraction cannot reverse it',()=>{
  const quick=scene('hell-hound-stalker','beast'),careful=scene('hell-hound-stalker','beast');
  for(const [f,method] of [[quick,'quick'],[careful,'careful']]) {
    act(f,'analyze');const preview=f.menu().flayMethodsV281.find(p=>p.method===method);
    const op=begin(f,'flay',method);assert.equal(preview.technique,op.techniqueV281);finish(f);
    assert.equal(f.state.corpses[0].flayMethodV281,method);assert.ok(restored(f));
    act(f,'harvest-hide','careful');assert.equal(f.state.specimensV112[0].flayMethodV281,method);assert.ok(restored(f));
  }
  assert.equal(quick.state.specimensV112[0].quality,90);assert.equal(careful.state.specimensV112[0].quality,100);
  const invalid=structuredClone(quick.state);delete invalid.corpses[0].flayMethodV281;assert.equal(restored(quick,invalid),null);
});

test('returning several real parts of one prey earns one existing return bonus and consumes only completed tool uses',()=>{
  const f=scene();act(f,'harvest-head','quick');act(f,'harvest-spine','careful');act(f,'harvest-limb','quick');
  const save=campaign(),result=api.deliverHarvestV112(save,f.state.specimensV112,uses(f),true,mission,0);
  assert.equal(result.ok,true);assert.equal(result.returnedRiteHonor,3);assert.equal(result.inventory.harvestV112.toolCondition,85);
  assert.equal(result.inventory.harvestV112.specimens.length,3);
  const next={...save,inventory:result.inventory},repeat=api.deliverHarvestV112(next,f.state.specimensV112,uses(f),true,mission,0);
  assert.equal(repeat.ok,true);assert.equal(repeat.inventory,next.inventory);assert.equal(repeat.returnedRiteHonor,undefined);
  const failed=api.deliverHarvestV112(save,f.state.specimensV112,uses(f),false,mission,0);
  assert.equal(failed.ok,true);assert.equal(failed.inventory.harvestV112.toolCondition,85);assert.equal(failed.inventory.harvestV112.specimens.length,0);
});

test('a new raw take uses every existing paid conservation step, preserves its method and quality, then archives once',()=>{
  for(const action of ['harvest-head','harvest-spine','harvest-limb'])for(const method of ['quick','careful']) {
    const f=scene();act(f,action,method);let save=returned(f);
    const original=structuredClone(save.inventory.harvestV112.specimens[0]);
    for(const step of api.CONSERVATION_STEPS_V112) {
      const before=save.profile.clanMarks,start=api.startConservationV112(save,original.id);
      assert.equal(start.ok,true,start.message);save=start.save;assert.equal(save.profile.clanMarks,before-step.cost);
      assert.equal(api.startConservationV112(save,original.id).ok,false);
      const job=save.inventory.harvestV112.jobs.find(j=>j.specimenId===original.id&&j.toStage===step.to);
      for(let unit=0;unit<step.units;unit++) {
        const worked=api.workConservationV112(save,job.id);assert.equal(worked.ok,true);save=api.normalizeSave(JSON.parse(JSON.stringify(worked.save)));
        const item=save.inventory.harvestV112.specimens[0];assert.equal(item.quality,original.quality);
        assert.equal(item.methodV281,method);assert.equal(item.techniqueV281,original.techniqueV281);
      }
      assert.equal(save.inventory.harvestV112.specimens[0].stage,step.to);assert.equal(api.workConservationV112(save,job.id).ok,false);
    }
    const archived=api.archiveMountedSpecimenV112(save,original.id);assert.equal(archived.ok,true);
    assert.equal(archived.save.inventory.harvestV112.archive[0].qualityTotal,original.quality);
    assert.equal(api.archiveMountedSpecimenV112(archived.save,original.id).ok,false);
  }
});

test('invented anatomy, incompatible claims and missing receipt cannot be imported, carried, returned or conserved',()=>{
  const f=scene();act(f,'harvest-head','quick');const head=f.state.specimensV112[0];
  const skull=api.makeAnatomySpecimenV112(f.state.runId,'body','colonial-marine','harvest-skull',100,false,'careful');
  assert.equal(api.tryCarrySpecimenV112([head],skull,'hunter').ok,false);
  const inventory=api.emptyHarvestInventoryV112();inventory.specimens=[head,skull];assert.equal(api.normalizeHarvestInventoryV112(inventory),null);
  const invalid=structuredClone(f.state);invalid.specimensV112.push(skull);invalid.completedEventIds.push('harvest-skull:body');assert.equal(restored(f,invalid),null);
  assert.equal(api.deliverHarvestV112(campaign(),[head],[],true,mission,0).ok,false);
  assert.equal(api.deliverHarvestV112(campaign(),[head,skull],[...uses(f),f.state.runId+':harvest-skull:body'],true,mission,0).ok,false);
  for(const change of [{speciesId:'weyland-synth'},{speciesId:'unknown-human'},{massKg:1},{techniqueV281:'skull-quick-0'}]) {
    const forged={...head,...change};assert.equal(api.normalizeFieldSpecimenV112(forged),null);
    assert.equal(api.deliverHarvestV112(campaign(),[forged],uses(f),true,mission,0).ok,false);
  }
  const save=returned(f);save.inventory.harvestV112.specimens[0].stage='cleaned';
  assert.equal(api.normalizeHarvestInventoryV112(save.inventory.harvestV112),null);
});

test('method-specific reach owns preview, admission and every live tick instead of the legacy contact point',()=>{
  const f=scene(),calls=[];
  f.options.worksiteReachable=()=>false;
  f.options.worksiteMethodReachableV281=(corpse,action,method,technique)=>{
    calls.push({corpseId:corpse.id,action,method,technique});
    return (action==='harvest-head'||action==='flay')&&method==='careful';
  };
  assert.equal(f.context().worksiteMethodReachableV281,f.options.worksiteMethodReachableV281);
  const menu=f.menu(),head=menu.parts.find(part=>part.action==='harvest-head');
  assert.equal(menu.canFlay,false,'legacy preview retains its original contact contract');
  assert.equal(menu.flayMethodsV281.find(p=>p.method==='quick').available,false);
  assert.equal(menu.flayMethodsV281.find(p=>p.method==='careful').available,true);
  assert.equal(head.methodsV281.find(p=>p.method==='quick').available,false);
  const careful=head.methodsV281.find(p=>p.method==='careful');assert.equal(careful.available,true);assert.equal(careful.reason,'');
  const denied=api.startHuntRiteV77(f.state,'body','harvest-head',f.context(),{methodV281:'quick'});
  assert.equal(denied.accepted,false);assert.equal(denied.state,f.state);
  assert.equal(denied.message,'Rapproche-toi de la prise : le geste doit atteindre la partie réelle.');
  const op=begin(f,'harvest-head','careful');assert.equal(op.techniqueV281,careful.technique);
  assert.ok(calls.some(call=>call.action==='harvest-head'&&call.method==='careful'&&call.technique===op.techniqueV281));
  f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;assert.ok(f.state.operation.elapsed>0);
  f.options.worksiteMethodReachableV281=()=>false;
  const lost=api.stepHuntRiteV77(f.state,.05,f.context());f.state=lost.state;
  assert.equal(f.state.operation,null);assert.match(lost.message,/Rapproche-toi de la prise/);
  assert.deepEqual(f.state.specimensV112,[]);assert.deepEqual(uses(f),[]);
  f.options.worksiteMethodReachableV281=()=>true;
  begin(f,'flay','careful');finish(f);assert.equal(f.state.corpses[0].flayed,true);
});

test('a method reach callback cannot bypass walls, footing or occupied hands and never changes absent-method legacy work',()=>{
  for(const barrier of ['wall','footing','hands']) {
    const f=scene();f.options.worksiteMethodReachableV281=()=>true;
    if(barrier==='wall')f.options.worksiteBlocked=()=>true;
    if(barrier==='footing'){f.player.grounded=false;f.options.grounded=false;}
    if(barrier==='hands')f.state=api.startHuntRiteV77(f.state,'body','carry',f.context()).state;
    const preview=f.menu().parts.find(part=>part.action==='harvest-head');
    assert.equal(preview.methodsV281.every(choice=>!choice.available),true,barrier);
    assert.equal(api.startHuntRiteV77(f.state,'body','harvest-head',f.context(),{methodV281:'careful'}).accepted,false,barrier);
  }
  const legacy=scene();let calls=0;
  legacy.options.worksiteReachable=()=>true;
  legacy.options.worksiteMethodReachableV281=()=>{calls++;return false;};
  begin(legacy,'flay');finish(legacy);
  assert.equal(calls,0);assert.equal(legacy.state.corpses[0].flayMethodV281,undefined);
});

test('an intact corpse can be carried, suspended and then carefully flayed once through valid save round trips',()=>{
  const f=scene('hell-hound-stalker','beast');
  f.options.supports=[{id:'raw-hook',x:130,y:450,suitable:true,maximumMass:170}];
  f.options.flayingToolOwned=false;
  assert.equal(f.menu().canCarry,true);
  const carried=api.startHuntRiteV77(f.state,'body','carry',f.context());assert.equal(carried.accepted,true);f.state=carried.state;
  assert.equal(f.state.corpses[0].flayed,false);assert.deepEqual(uses(f),[]);assert.deepEqual(restored(f),f.state);
  assert.equal(f.menu().carrying,true);assert.equal(f.menu().canHang,true);
  const hung=api.startHuntRiteV77(f.state,'body','hang',f.context(),{supportId:'raw-hook'});
  assert.equal(hung.accepted,true,hung.message);f.state=hung.state;finish(f);
  assert.equal(f.state.corpses[0].flayed,false);assert.equal(f.state.corpses[0].supportId,'raw-hook');assert.equal(f.state.carryingCorpseId,null);
  assert.equal(f.state.corpses.length,1);assert.deepEqual(uses(f),[]);assert.equal(f.state.honorDelta,0);
  f.actors[0].x=f.state.corpses[0].x-f.actors[0].width/2;f.actors[0].y=f.state.corpses[0].y-f.actors[0].height;
  assert.ok(restored(f));
  assert.equal(api.startHuntRiteV77(f.state,'body','carry',f.context()).accepted,false,'attached body cannot become another carried instance');
  f.options.flayingToolOwned=true;f.options.worksiteMethodReachableV281=()=>true;
  assert.equal(f.menu().flayMethodsV281.find(p=>p.method==='careful').available,true);
  begin(f,'flay','careful');f.state=api.stepHuntRiteV77(f.state,.05,f.context()).state;
  f.state=restored(f);assert.ok(f.state);finish(f);
  assert.equal(f.state.corpses[0].supportId,'raw-hook');assert.equal(f.state.corpses[0].flayed,true);
  assert.equal(f.state.corpses[0].flayMethodV281,'careful');assert.equal(f.state.corpses.length,1);
  assert.deepEqual(f.state.completedEventIds,['hang:body','flay:body']);assert.deepEqual(uses(f),[f.state.runId+':flay:body']);
  assert.equal(f.state.specimensV112.length,0);assert.equal(returned(f).inventory.harvestV112.toolCondition,95);
  assert.equal(api.startHuntRiteV77(f.state,'body','flay',f.context(),{methodV281:'careful'}).accepted,false);
  assert.ok(restored(f));
});

test('raw transport preserves mass and ownership restrictions, and raw suspension still needs explicit dishonor confirmation',()=>{
  const tooHeavy=scene();tooHeavy.state.corpses[0].massKg=171;
  assert.equal(tooHeavy.menu().canCarry,false);assert.equal(api.startHuntRiteV77(tooHeavy.state,'body','carry',tooHeavy.context()).accepted,false);
  const claimed=scene();claimed.state.corpses[0].claimedBy='companion';const ctx=claimed.context();ctx.prey[0].claimedBy='companion';
  assert.equal(claimed.menu().canCarry,false);assert.equal(api.startHuntRiteV77(claimed.state,'body','carry',ctx).accepted,false);
  const f=scene();f.options.supports=[{id:'hook',x:130,y:450,suitable:true,maximumMass:170}];
  f.actors[0].maxHealth=0;f.state.corpses[0].worthy=false;
  const carry=api.startHuntRiteV77(f.state,'body','carry',f.context());assert.equal(carry.accepted,true);f.state=carry.state;
  assert.equal(f.menu().canHang,false);assert.match(f.menu().hangReason,/Code protège/);
  assert.equal(api.startHuntRiteV77(f.state,'body','hang',f.context(),{supportId:'hook'}).accepted,false);
  const accepted=api.startHuntRiteV77(f.state,'body','hang',f.context(),{supportId:'hook',confirmDishonor:true});
  assert.equal(accepted.accepted,true);f.state=accepted.state;
  const unconfirmed=structuredClone(f.state);unconfirmed.operation.confirmedDishonor=false;
  assert.equal(api.normalizeRitesOfHuntV77(unconfirmed,f.state.runId,f.state.missionId),null);
  assert.equal(api.stepHuntRiteV77(unconfirmed,.05,f.context()).state.operation,null);
  finish(f);assert.equal(f.state.honorDelta,-15);assert.equal(f.state.corpses[0].flayed,false);assert.deepEqual(uses(f),[]);
});
