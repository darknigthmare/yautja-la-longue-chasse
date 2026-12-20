/** One truthful view of the existing Isles populations for equipment, field work and partners. */
import {heightAtV1,tileAtV1,type IslesMapV1} from "./islesMapV1";
import type {FreeHuntStateV1,FreeHuntRulesV1} from "./islesFreeHuntV1";
import type {ReverseHuntStateV1,ReverseHuntRulesV1} from "./islesReverseHuntV1";
import type {IslesPeopleStateV1,IslesPeopleRulesV1} from "./islesPeopleV1";
import type {IslesFaunaStateV1} from "./islesFaunaV1";
import type {IslesBossStateV1,IslesBossesRulesV1} from "./islesBossV1";
import type {IslesFieldSubjectV268} from "./islesFieldcraftV268";
import type {IslesSupportTargetV268} from "./islesHunterSupportV268";

export type IslesSessionSubjectV268 = IslesFieldSubjectV268 & IslesSupportTargetV268 & {modelId?:string};
export function collectIslesSubjectsV268(input:{map:IslesMapV1;match?:ReverseHuntStateV1|null;reverseRules:ReverseHuntRulesV1;
  free?:FreeHuntStateV1|null;freeRules:FreeHuntRulesV1;people?:IslesPeopleStateV1;peopleRules?:IslesPeopleRulesV1;
  fauna?:IslesFaunaStateV1;faunaModels?:Readonly<Record<string,string>>;boss?:IslesBossStateV1|null;bossRules?:IslesBossesRulesV1}):IslesSessionSubjectV268[] {
  const out:IslesSessionSubjectV268[]=[],floor=(p:{x:number;z:number})=>heightAtV1(input.map,...tileAtV1(input.map,p.x,p.z));
  if(input.match){const s=input.match;
    for(const h of s.humans){if(h.status==="escaped"||h.status==="trophy"||h.fieldErasedV268)continue;
      out.push({...h,y:floor(h),speciesId:"human",label:h.name,kind:"human",maxHealth:input.reverseRules.humanHealth,
        defeated:h.status==="dead",dead:h.status==="dead",active:true,worthy:h.armed,protectedPrey:!h.armed,
        moving:h.path.length>0,threatening:h.armed&&s.time-h.seenAt<2,telegraphing:h.armed&&h.fireTimer<.25,damage:input.reverseRules.roles[h.role].damage});}
    for(const a of s.wildlife)out.push({...a,modelId:"jaguar",y:floor(a),speciesId:"jaguar",label:"Jaguar",kind:"beast",maxHealth:input.reverseRules.wildlife.health,
      defeated:a.health<=0,dead:a.health<=0,active:true,worthy:true,protectedPrey:false,moving:a.health>0,
      threatening:a.health>0&&Math.hypot(a.x-s.yautja.actor.x,a.z-s.yautja.actor.z)<input.reverseRules.wildlife.aggroRange,
      telegraphing:a.attackTimer<.25,damage:input.reverseRules.wildlife.damage});
  } else if(input.free){
    for(const n of input.free.npcs){if(n.role==="helicopter"||n.state==="dead"&&n.trophyTaken&&n.role==="animal")continue;
      const def=n.role==="animal"?input.freeRules.animals[n.type]:input.freeRules.humans[n.type];
      out.push({...n,modelId:def?.model,y:floor(n),speciesId:n.role==="animal"?n.type:"human",label:n.name??def?.label??n.type,
        kind:n.role==="animal"?"beast":"human",defeated:n.state==="dead",dead:n.state==="dead",active:true,
        worthy:n.role==="animal"||n.armed,protectedPrey:n.role==="human"&&!n.armed,
        threatening:n.state==="combat",telegraphing:n.state==="combat"&&n.fireTimer<.25,damage:def?.damage??0});}
  } else {
    for(const p of input.people?.people??[]){const def=input.peopleRules?.types[p.type],dog=!!def?.dog;
      // Minors and children are never subjects: no aim, no lock, no weapon contact can reach them.
      if(def?.minor||def?.child)continue;
      out.push({...p,id:"person:"+p.id,modelId:p.model,speciesId:dog?p.type:"human",kind:dog?"beast":"human",defeated:p.dead,active:true,
        worthy:!dog&&p.armed&&(p.provoked!=="struck"||(input.peopleRules?.code.provokedStruckHonor??0)>0),protectedPrey:!dog&&!p.armed,moving:["walk","search","flee"].includes(p.state),facing:p.yaw,
        threatening:p.state==="combat"&&p.seeing,telegraphing:p.state==="combat"&&p.fireTimer<.25,damage:def?.damage??0});}
    for(const a of input.fauna?.animals??[])out.push({...a,id:"animal:"+a.id,modelId:input.faunaModels?.[a.species],speciesId:a.species,kind:"beast",defeated:a.dead,active:true,
      worthy:a.honor>0,protectedPrey:false,moving:!["dead","rest","idle"].includes(a.state),facing:a.yaw,
      threatening:a.state==="hunt"||a.state==="charge",telegraphing:a.attackTimer<.25});
    const b=input.boss;
    if(b&&b.status!=="resolved"){const def=input.bossRules?.bosses[b.boss];
      out.push({...b,id:"boss",speciesId:"human",label:def?.label??b.boss,kind:"human",maxHealth:def?.health??b.health,
        ...(def?.hitRadius!==undefined&&def.hitRadius>0?{radius:def.hitRadius}:{}),
        defeated:b.status==="defeated",dead:b.status==="defeated",active:true,worthy:true,protectedPrey:b.status==="awaitingChoice",
        boss:true,threatening:b.status==="fighting"&&b.sees,telegraphing:false,damage:0});}
  }
  return out;
}
