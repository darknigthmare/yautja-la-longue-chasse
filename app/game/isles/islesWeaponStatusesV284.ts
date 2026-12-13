import type {WeaponId} from "../types";
import {applyWeaponBurnV275, isWeaponBurnSnapshotV275, tickWeaponBurnV275,
  type WeaponBurnStateV275} from "../systems/phgWeaponBurnV275";
import {applyWeaponBleed, isWeaponBleedSnapshot, tickWeaponBleed,
  type WeaponBleedState} from "../systems/weaponModelGameplay";

export interface IslesWeaponStatusTargetV284 {
  id:string;
  health:number;
  dead?:boolean;
  active?:boolean;
  /** Scene-owned actual immersion/extinguishing; a water tile alone is insufficient. */
  immersed?:boolean;
  /** Optional incarnation key for scene IDs reused by another actor (for example a boss). */
  identity?:string;
}
export interface IslesWeaponStatusContactV284 {
  targetId:string;
  weaponId:WeaponId;
  modelId?:string|null;
  contact:"blade"|"projectile"|"throw"|"status";
  /** Health read immediately before and after the authoritative damage owner. */
  healthBefore:number;
  healthAfter:number;
  source?:"hunter"|"hound"|"companion";
  statusPulse?:boolean;
  immersed?:boolean;
  identity?:string;
}
interface IslesWeaponStatusEntryV284 {
  identity?:string;
  burn?:WeaponBurnStateV275;
  bleed?:WeaponBleedState;
}
/** Live expedition state only. It is never attached to a campaign save or profile. */
export interface IslesWeaponStatusesV284 {targets:Map<string,IslesWeaponStatusEntryV284>}
export interface IslesWeaponStatusPulseV284 {
  targetId:string;
  identity?:string;
  amount:number;
  weapon:WeaponId;
  weaponModelId:string;
  melee:boolean;
  source:"hunter";
  restrain:0;
  pull:0;
  status:"burn"|"bleed";
  statusPulse:true;
  contact:"status";
  /** Count supplied by the native ticker; coarse steps remain duration-bounded. */
  pulses:number;
}
export interface IslesWeaponStatusViewV284 {
  targetId:string;
  burn?:Readonly<WeaponBurnStateV275>;
  bleed?:Readonly<WeaponBleedState>;
}

export function createIslesWeaponStatusesV284():IslesWeaponStatusesV284 {return {targets:new Map()};}
const alive=(target:IslesWeaponStatusTargetV284)=>!target.dead&&Number.isFinite(target.health)&&target.health>0;
const matching=(entry:IslesWeaponStatusEntryV284,target:{identity?:string})=>entry.identity===target.identity;
const burnCopy=(raw:unknown)=>isWeaponBurnSnapshotV275(raw)?{...raw}:undefined;
const bleedCopy=(raw:unknown)=>isWeaponBleedSnapshot(raw)?{...raw}:undefined;

/** Call once after a real direct contact has reduced a surviving target's health.
 * An immune/blocked hit, throw, support attack or status pulse cannot install or
 * refresh a weapon effect. The native helpers own every profile, stack and clock. */
export function confirmIslesWeaponStatusContactV284(state:IslesWeaponStatusesV284,
  contact:IslesWeaponStatusContactV284):boolean {
  if(typeof contact.targetId!=="string"||!contact.targetId)return false;
  const previous=state.targets.get(contact.targetId);
  if(Number.isFinite(contact.healthAfter)&&contact.healthAfter<=0){
    if(!previous||matching(previous,contact))state.targets.delete(contact.targetId);
    return false;
  }
  if(contact.statusPulse||contact.contact==="status"||contact.contact==="throw"||
    contact.source!==undefined&&contact.source!=="hunter"||
    !Number.isFinite(contact.healthBefore)||!Number.isFinite(contact.healthAfter)||
    contact.healthBefore<=0||contact.healthAfter<=0||contact.healthAfter>=contact.healthBefore)return false;
  const existing=previous&&matching(previous,contact)?previous:undefined;
  const burn=burnCopy(existing?.burn),bleed=bleedCopy(existing?.bleed);
  const entry:IslesWeaponStatusEntryV284={...(contact.identity!==undefined?{identity:contact.identity}:{}),
    ...(burn?{burn}:{}),...(bleed?{bleed}:{})};
  const blade=contact.contact==="blade";
  const burnContact=blade||contact.contact==="projectile";
  // Probe through the real profile helper: no second catalogue or duplicated balance.
  const addsBurn=burnContact&&!contact.immersed&&
    applyWeaponBurnV275(null,contact.weaponId,contact.modelId,blade?"blade":"projectile")!==null;
  const addsBleed=blade&&applyWeaponBleed(null,contact.weaponId,contact.modelId)!==null;
  if(contact.immersed)entry.burn=tickWeaponBurnV275(entry.burn,0,true).state??undefined;
  if(addsBurn)entry.burn=applyWeaponBurnV275(entry.burn,contact.weaponId,contact.modelId,blade?"blade":"projectile")??undefined;
  if(addsBleed)entry.bleed=applyWeaponBleed(entry.bleed,contact.weaponId,contact.modelId)??undefined;
  if(entry.burn||entry.bleed)state.targets.set(contact.targetId,entry);
  else state.targets.delete(contact.targetId);
  return addsBurn||addsBleed;
}

/** Produces damage intents for the scene's existing owner. That owner retains
 * current immunities, duel rules, anatomical damage, honor, death and trophies.
 * Reconciliation removes absent/dead/replaced targets and extinguishes immersion
 * even at dt=0. Paused/stopped/inactive actors accumulate no elapsed damage. */
export function stepIslesWeaponStatusesV284(state:IslesWeaponStatusesV284,input:{
  dt:number;paused?:boolean;stopped?:boolean;targets:readonly IslesWeaponStatusTargetV284[];
}):IslesWeaponStatusPulseV284[] {
  const targets=new Map(input.targets.map(target=>[target.id,target]));
  const dt=!input.paused&&!input.stopped&&Number.isFinite(input.dt)?Math.max(0,input.dt):0;
  const out:IslesWeaponStatusPulseV284[]=[];
  for(const [targetId,previous] of state.targets){
    const target=targets.get(targetId);
    if(!target||!alive(target)||!matching(previous,target)){state.targets.delete(targetId);continue;}
    const burn=burnCopy(previous.burn),bleed=bleedCopy(previous.bleed);
    const entry:IslesWeaponStatusEntryV284={...(previous.identity!==undefined?{identity:previous.identity}:{}),
      ...(burn?{burn}:{}),...(bleed?{bleed}:{})};
    if(target.immersed)entry.burn=tickWeaponBurnV275(entry.burn,0,true).state??undefined;
    if(dt>0&&target.active!==false){
      // The Hunt owner processes open wounds before burns. Keep that ordering
      // when two effects can reach the same target in the same scene step.
      if(entry.bleed){
        const source=entry.bleed,pulse=tickWeaponBleed(source,dt);
        entry.bleed=pulse.state??undefined;
        if(pulse.damage>0)out.push({targetId,...(entry.identity!==undefined?{identity:entry.identity}:{}),amount:pulse.damage,weapon:source.weaponId,weaponModelId:source.modelId,
          melee:true,source:"hunter",restrain:0,pull:0,status:"bleed",statusPulse:true,contact:"status",pulses:pulse.pulses});
      }
      if(entry.burn){
        const source=entry.burn,pulse=tickWeaponBurnV275(source,dt);
        entry.burn=pulse.state??undefined;
        if(pulse.damage>0)out.push({targetId,...(entry.identity!==undefined?{identity:entry.identity}:{}),amount:pulse.damage,weapon:source.weaponId,weaponModelId:source.modelId,
          melee:source.weaponId==="sword",source:"hunter",restrain:0,pull:0,status:"burn",statusPulse:true,contact:"status",pulses:pulse.pulses});
      }
    }
    if(entry.burn||entry.bleed)state.targets.set(targetId,entry);
    else state.targets.delete(targetId);
  }
  return out;
}

/** Independent snapshots for visible effects and thermal presentation. Reading
 * never advances a timer or marks a pulse consumed. The optional target list
 * filters hidden/dead/removed actors immediately without mutating simulation. */
export function islesWeaponStatusViewsV284(state:IslesWeaponStatusesV284,
  currentTargets?:readonly IslesWeaponStatusTargetV284[]):IslesWeaponStatusViewV284[] {
  const targets=currentTargets?new Map(currentTargets.map(target=>[target.id,target])):null;
  const out:IslesWeaponStatusViewV284[]=[];
  for(const [targetId,entry] of state.targets){
    const target=targets?.get(targetId);
    if(targets&&(!target||!alive(target)||target.active===false||!matching(entry,target)))continue;
    const burn=target?.immersed?undefined:burnCopy(entry.burn),bleed=bleedCopy(entry.bleed);
    if(burn||bleed)out.push({targetId,...(burn?{burn}:{}),...(bleed?{bleed}:{})});
  }
  return out;
}

export function clearIslesWeaponStatusesV284(state:IslesWeaponStatusesV284):void {state.targets.clear();}
