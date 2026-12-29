import {MISSION_BY_ID} from '../data';
import type {MissionId,TrophyQuality} from '../types';
import {evaluateMissionHonorRules} from '../honorRules';
import {huntPlanetCodeEventV1} from '../systems/huntPlanetCodeV1';
import {missionHonorRewardV166} from '../systems/honorProgressionV166';
import {killHonorV147} from '../systems/huntingHoundsV147';
import {hunter} from './trailPlan';
import {HZ,clamp,finished,type TrailBook,type TrailRecord} from './trailState';

const qualityValue={worthy:1,blooded:2,elite:3,flawless:4};
export const qualityName={worthy:'Digne',blooded:'Marqué',elite:'Élite',flawless:'Intact'};
export function trailQuality(t:TrailRecord):TrophyQuality{
  const time=(t.claim!-t.death!)/HZ,period=MISSION_BY_ID[t.mission].boss.trophyWindowSeconds;
  if(time<=period*.45&&t.condition>=.75&&!t.rescue)return 'flawless';
  return time<=period&&t.condition>=.5?'elite':t.condition>=.25?'blooded':'worthy';
}

/** Re-evaluate the proof instead of accepting a balance, score, trophy
 * quality or multiplier from a save. Only receipts returned to orbit reach
 * this function. V166 grants the improvement and quality bonuses once. */
export function trailReward(t:TrailRecord,bestScore=0,best=0){
  const m=MISSION_BY_ID[t.mission],base=m.baseRewards,first=t.visit===0;
  const rules=evaluateMissionHonorRules(m,{
    completedObjectiveIds:new Set(m.objectives.map(o=>o.id)),
    targetScannedBeforeStrike:t.study!==null&&t.study<=t.strike!,
    plasmaUsedOnRegularPrey:t.plasma,environmentalArmorBreaks:t.plates,duelViolated:t.duel,
    purgeStopped:t.consoles.length===3&&finished(t.consoles),secondWindUsed:t.rescue,
  });
  const challenge=huntPlanetCodeEventV1(m.id,!t.broken);
  const win=(close:boolean,boss:boolean)=>killHonorV147({enemyId:'',targetName:m.targetName,boss,
    source:close?'melee':'weapon'}).value;
  const values=[
    ...m.objectives.map(o=>o.honorBonus),...rules.map(r=>r.value),
    ...t.traces.map(()=>3),...t.relics.map(()=>5),
    ...t.kills.map(k=>win(k.close,false)),win(t.close,true),12,
    challenge?.value??0,t.study!==null&&!m.honorRules.some(r=>r.condition==='target-scanned-before-strike')?5:0,
  ];
  const credit=values.reduce((sum,n)=>sum+n,0);
  const eventHonor=clamp(values.reduce((sum,n)=>sum+clamp(Math.round(n),-50,50),0),-100,100);
  const merit=clamp((credit+base.honor*.4)/Math.max(1,base.honor*1.4),0,1);
  const score=Math.round(clamp(45+t.health*20+15*Math.min(1,m.parTimeSeconds/Math.max(1,t.ticks/HZ))+20*merit,0,100));
  const quality=trailQuality(t),value=qualityValue[quality],qualityBonus=10*value;
  const honor=missionHonorRewardV166({firstCompletion:first,baseHonor:base.honor,score,eventHonor,qualityBonus,
    replayQualityBonus:value>best?qualityBonus/2:0,scoreImprovement:Math.max(0,score-bestScore),
    rewardMultiplier:hunter.rewardMultiplier});
  const marks=Math.round((base.clanMarks+score*1.5)*hunter.rewardMultiplier*(first?1:.35));
  return {quality,value,marks,honor,rules,challenge,score,record:t,first};
}
export type TrailReward=ReturnType<typeof trailReward>;
export function trailTotals(book?:TrailBook){
  const completed=new Map<MissionId,{times:number;score:number;best:TrailReward}>();
  let honor=0,marks=0,last:TrailReward|undefined;
  for(const t of book?.log??[]){
    const previous=completed.get(t.mission);
    const r=trailReward(t,previous?.score,previous?.best.value);
    const best=previous&&r.value<=previous.best.value?previous.best:r;
    completed.set(t.mission,{times:t.visit+1,score:Math.max(previous?.score??0,r.score),best});
    honor+=r.honor;marks+=r.marks;last=r;
  }
  return {completed,honor,marks,last};
}

/** Receipts are append-only for a live expedition. Loading a save
 * replaces the records, so the very first HUD read recomputes the sum.
 * No external credit is persisted inside the wildlife journal. */
export function trailStanding(){
  let last:TrailRecord|undefined,credit=0;
  return (book?:TrailBook)=>{
    const record=book?.log.at(-1);
    if(last!==record){
      credit=record?trailTotals(book).honor:0;
      last=record;
    }
    return credit;
  };
}
