import {defaultSave,exportSave,parseSaveImport} from '../../app/game/save.ts';
import {enemyV7ForId} from '../../app/game/enemyRosterV7.ts';
import {createRitesOfHuntV77,registerRitePreyV77,startHuntRiteV77,stepHuntRiteV77} from '../../app/game/systems/ritesOfHuntV77.ts';
import {riteRuntimeContextV77} from '../../app/game/systems/huntRitesRuntimeV77.ts';
import {carriedFieldSpecimensV112} from '../../app/game/systems/fieldStashV112.ts';
import {harvestInventoryForV112,tryCarrySpecimenV112,toolConditionAfterUsesV112,flayingToolWorkMultiplierV112,
  deliverHarvestV112,startConservationV112,workConservationV112,pauseConservationV112,resumeConservationV112,
  archiveMountedSpecimenV112,CONSERVATION_STEPS_V112} from '../../app/game/systems/harvestInventoryV112.ts';

/** Controlled defeated actors and starting marks only. Every specimen, missing
 * child, stage, receipt, debit and archive row below is made by production APIs. */
export const CONSERVATION_CASES_V285=Object.freeze([
  {id:'badblood-mandible',speciesId:'bad-blood-duelist',partId:'mandible'},
  {id:'drone-jaw',speciesId:'xeno-drone',partId:'jaw'},
  {id:'synth-optic',speciesId:'weyland-synth',partId:'eye'},
  {id:'synth-component',speciesId:'weyland-synth',partId:'component'},
  {id:'hound-jaw',speciesId:'hell-hound-stalker',partId:'jaw'},
  {id:'synth-head',speciesId:'weyland-synth',partId:'head'},
  {id:'badblood-partial-mandible',speciesId:'bad-blood-duelist',partId:'mandible',child:'tooth'},
]);
export const CONSERVATION_TEST_MISSION_V285='jungle-vey';
const dimensions={'bad-blood-duelist':[76,114],'xeno-drone':[82,108],'weyland-synth':[68,98],'hell-hound-stalker':[108,78]};
const assert=(condition,message)=>{if(!condition)throw Error(message);};
const copy=value=>JSON.parse(JSON.stringify(value));

export function createConservationScenarioV285(options={}){
  const cases=options.cases??CONSERVATION_CASES_V285;
  const missionId=CONSERVATION_TEST_MISSION_V285,run=0,runId=`${missionId}:${run}`;
  let save=defaultSave('2026-12-11T12:00:00.000Z');
  save.profile.clanMarks=200;save.inventory.fieldToolIds=['flaying-tool'];
  save.missionProgress[missionId].attempts=run;
  let rites=createRitesOfHuntV77(runId,missionId);
  const actor={x:100,y:524,width:72,height:100,health:100,grounded:true,climbing:false};
  const prey=[],events=[],deliveries=[];
  const receipts=()=>rites.completedEventIds.filter(id=>id.startsWith('flay:')||id.startsWith('harvest-'))
    .map(id=>runId+':'+id);
  const context=()=>{
    const condition=toolConditionAfterUsesV112(100,receipts().length);
    return riteRuntimeContextV77(rites,actor,prey,id=>id,false,{flayingToolOwned:true,toolCondition:condition,
      toolWorkMultiplier:flayingToolWorkMultiplierV112(condition),grounded:true,climbing:false,
      acceptSpecimen:item=>tryCarrySpecimenV112(carriedFieldSpecimensV112(rites),item,'hunter').ok});
  };
  const runAction=(corpseId,action)=>{
    const result=startHuntRiteV77(rites,corpseId,action,context(),{methodV281:'careful'});
    events.push({kind:'rite-start',corpseId,action,accepted:result.accepted,message:result.message});
    assert(result.accepted,`${corpseId}/${action}: ${result.message}`);rites=result.state;
    let ticks=0;
    while(rites.operation&&ticks<1000){rites=stepHuntRiteV77(rites,1/60,context()).state;ticks++;}
    assert(!rites.operation,'The admitted production rite must complete');
    events.push({kind:'rite-completed',corpseId,action,ticks,elapsed:rites.elapsed});
  };
  function harvest(){
    assert(prey.length===0,'The controlled encounter is created once');
    for(const entry of cases){
      const source=enemyV7ForId(entry.speciesId),[width,height]=dimensions[entry.speciesId];
      assert(source,'The donor must be a real authored roster identity');
      const corpseId='qa-v285-'+entry.id;
      prey.push({id:corpseId,archetype:entry.speciesId,kind:source.runtimeKind,x:150-width/2,y:624-height,
        width,height,health:0,maxHealth:100,alive:false,active:true,boss:false,riteDefeatedAt:0,riteIntegrityLossV112:8});
      const live=context(),proof=live.prey.find(item=>item.id===corpseId);
      const registered=registerRitePreyV77(rites,proof,live);
      assert(registered.accepted,registered.message);rites=registered.state;
      if(entry.child)runAction(corpseId,'harvest-'+entry.child);
      runAction(corpseId,'harvest-'+entry.partId);
    }
    return snapshot();
  }
  const deliveryPayload=()=>copy({items:carriedFieldSpecimensV112(rites),uses:receipts()});
  function deliver(payload=deliveryPayload()){
    const result=deliverHarvestV112(save,payload.items,payload.uses,true,missionId,run);
    if(result.ok)save={...save,inventory:result.inventory};
    deliveries.push({ok:result.ok,reason:result.reason,returnedRiteHonor:result.returnedRiteHonor??0});
    events.push({kind:'delivery',...deliveries.at(-1)});
    return result;
  }
  function act(action,id){
    const fn={start:startConservationV112,work:workConservationV112,pause:pauseConservationV112,
      resume:resumeConservationV112,archive:archiveMountedSpecimenV112}[action];
    assert(fn,'The fixture invokes only native conservation actions');
    const beforeMarks=save.profile.clanMarks,result=fn(save,id);save=result.save;
    events.push({kind:'conservation',action,id,ok:result.ok,message:result.message,beforeMarks,afterMarks:save.profile.clanMarks});
    return result;
  }
  function roundtrip(){
    const exported=exportSave(save),parsed=parseSaveImport(exported);
    assert(parsed.save,`Real save parser rejected the conservation state: ${parsed.failure}`);
    save=parsed.save;events.push({kind:'save-roundtrip',bytes:new TextEncoder().encode(exported).byteLength});
    return exported;
  }
  function restore(serialized){
    const parsed=parseSaveImport(serialized);assert(parsed.save,'The persisted campaign must pass its actual import validator');
    save=parsed.save;events.push({kind:'persisted-reload'});return snapshot();
  }
  function snapshot(){
    return copy({runId,missionId,ledger:harvestInventoryForV112(save.inventory),rites,marks:save.profile.clanMarks,
      honor:save.profile.honor,trophies:save.trophies,events,deliveries,cases:cases.map(entry=>({...entry,
        specimenId:`${runId}:qa-v285-${entry.id}:${entry.partId}`}))});
  }
  return {get save(){return save;},get rites(){return rites;},harvest,deliver,act,roundtrip,restore,snapshot,
    receipts,deliveryPayload,steps:CONSERVATION_STEPS_V112};
}
