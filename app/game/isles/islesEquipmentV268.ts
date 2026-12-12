/** Shared arsenal rules in metres. The Isles owns collision and honour, the main hunt owns weapon identities. */
import { WEAPONS } from "../data";
import type { DifficultyId, GearId, Loadout, PlayerInventory, WeaponId } from "../types";
import {effectiveArmorStats,effectiveWeaponStats,effectiveGearStats,type EffectiveArmorStats,type EffectiveWeaponStats,type EffectiveGearStats} from "../systems/arsenal";
import { hunterWeaponChargeRatio, hunterMeleeWeaponFor, hunterWeaponImpactControl, resolveHunterWeaponAttack, stepSmartDiscFlight,
  type ResolvedHunterWeaponAttack } from "../systems/huntSystems";
import { createHuntMeleeState, requestHuntMeleeAttack, requestHuntMeleeParry, requestHuntMeleeDodge,
  stepHuntMeleeCombat, currentHuntMeleeAttack, canHuntMeleeHitTarget, registerHuntMeleeTargetHit,
  canHuntMeleeParry, consumeHuntMeleeParry, isHuntMeleeDodgeInvulnerable, cancelHuntMeleeAttack, requestHuntMeleeRiposte, huntMeleeStaminaMultiplier,
  type HuntMeleeState } from "../systems/huntMeleeCombat";
import { createWeaponMechanicsState, selectWeaponMechanism, tickWeaponMechanics, interruptWeaponMechanics,
  requestWeaponMechanismFire, weaponMechanismMessage, weaponMeleeDeploymentSeconds, isWeaponMechanicsSnapshot,
  resolveWeaponModelGameplay, resolveWeaponModelAttack, weaponModelChargeRatio, weaponModelImpactControl,
  weaponModelAmmunitionCapacity, weaponModelMeleeWeaponFor, weaponSonicConeContains,
  applyWeaponBleed, tickWeaponBleed, resolveWeaponShieldBlock,
  type WeaponModelGameplay, type WeaponMechanicsState, type WeaponBleedState } from "../systems/weaponModelGameplay";
import type { IslesActorV1 } from "./islesMovementV1";

/** Authored conversion, not a canonical measurement. 40 side-view pixels are one metre. */
export const ISLES_HUNT_PIXELS_PER_METRE_V268 = 40;
export interface IslesPointV268 { x: number; y: number; z: number }
export interface IslesArsenalTargetV268 extends IslesPointV268 { id: string; radius?: number; dead?: boolean; active?:boolean; armed?: boolean; health?:number }
export interface IslesWeaponHitV268 { targetId: string; amount: number; weapon: WeaponId | "netgun" | "snare"; melee: boolean; restrain: number; pull: number; knockback?:number; verticalKnockback?:number; hitStun?:number; breaksGuard?:boolean; source?:"hunter"|"hound"|"companion";
  /** One-step receipt for a model-authored blade contact, never proof that damage was accepted. */
  bleedContactId?:number;
  /** Pulses re-enter the host's ordinary damage/death path and cannot apply another wound. */
  status?:"bleeding";
}
export interface IslesWeaponHitFeedbackV268 { accepted:boolean; healthBefore:number; healthAfter:number; active?:boolean; dead?:boolean }
interface IslesBleedContactV268 { targetId:string; weaponId:WeaponId; modelId:string }
export interface IslesProjectileV268 extends IslesPointV268 {
  id: number; weapon: WeaponId; vx: number; vy: number; vz: number; travelled: number; remaining: number;
  attack: ResolvedHunterWeaponAttack; hit: string[]; returning: boolean; dropped: boolean;
  modelId?: string;
}
export interface IslesGadgetV268 extends IslesPointV268 { id: number; gear: GearId; remaining: number; triggered: boolean }
export interface IslesEquipmentV268 {
  time: number; sequence: number; selected: 0 | 1; stamina: number; maxStamina: number; energy: number; maxEnergy: number;
  cooldowns: Partial<Record<WeaponId, number>>; ammo: Partial<Record<WeaponId, number>>; charges: Partial<Record<GearId, number>>;
  medicomps: number; healRemaining: number; chargeSeconds: number; chargeWeapon: WeaponId | null;
  melee: HuntMeleeState; projectiles: IslesProjectileV268[]; gadgets: IslesGadgetV268[];
  marks: Record<string, number>; restraints: Record<string, number>; message: string;
  heat: number; overheated: boolean;
  armor:EffectiveArmorStats; weapons:Record<WeaponId,EffectiveWeaponStats>; gearStats:Record<GearId,EffectiveGearStats>;
  gearCooldowns:Partial<Record<GearId,number>>;
  /** Present only for an explicitly model-aware live session; never a campaign sidecar. */
  modelProfiles?:Readonly<Record<WeaponId,WeaponModelGameplay>>;
  weaponMechanics?:WeaponMechanicsState;
  /** Live model-aware wounds only; no campaign persistence or secondary health simulation. */
  weaponBleeding?:Record<string,WeaponBleedState>;
  pendingBleedContacts?:Record<number,IslesBleedContactV268>;
}
export interface IslesEquipmentInputV268 {
  dt: number; actor: IslesPointV268 & {facing: number; grounded: boolean; running?: boolean}; loadout: Loadout;
  targets: readonly IslesArsenalTargetV268[]; clear: (a: IslesPointV268, b: IslesPointV268) => boolean;
  melee?: boolean; firePressed?: boolean; fireHeld?: boolean; switchWeapon?: boolean; gear?: 0 | 1;
  heal?: boolean; parry?: boolean; dodge?: boolean; paused?: boolean; locked?: boolean; health: number; maxHealth: number;
  moving?: boolean; rangedLocked?: boolean; aimPoint?:IslesPointV268;
  /** FPS ray receipt. Absence preserves the original facing-cone gear selection. */
  manualGearAim?:{point:IslesPointV268;targetId:string|null};
  plasma?: {plasmaHeat:number;plasmaCoolPerSecond:number;plasmaOverheat:number};
}
export interface IslesEquipmentStepV268 {
  hits: IslesWeaponHitV268[]; events: ("slash" | "plasma" | "netgun" | "snare" | "scan" | "weapon-switch" | "medicomp" | "hit" | "objective")[];
  healed: number; noise: number; dodgeSpeed: number; fired: WeaponId[]; bounce:number;
  /** Transient successful activations only; never written into legacy equipment state. */
  acceptedGear?:GearId[];
}
const PX = ISLES_HUNT_PIXELS_PER_METRE_V268;
const distance = (a: IslesPointV268, b: IslesPointV268) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const unit = (value: number) => Math.max(0, Math.min(1, value));
export interface IslesEquipmentOptionsV268 {
  upgrades?:Pick<PlayerInventory,"weaponUpgrades"|"armorUpgrades"|"gearUpgrades">;
  difficultyId?:DifficultyId;
  modelSelections?:Readonly<Partial<Record<WeaponId,string>>>;
}
export function createIslesEquipmentV268(loadout: Loadout,options:IslesEquipmentOptionsV268={}): IslesEquipmentV268 {
  const armor = effectiveArmorStats(loadout.armorId,options.upgrades?.armorUpgrades[loadout.armorId]??0);
  const weapons=Object.fromEntries(WEAPONS.map(w=>[w.id,effectiveWeaponStats(w.id,options.upgrades?.weaponUpgrades[w.id]??0)])) as Record<WeaponId,EffectiveWeaponStats>;
  const gearIds=[...new Set<GearId>(["netgun","snare","motion-sensor","audio-decoy",...loadout.gearIds])];
  const gearStats=Object.fromEntries(gearIds.map(id=>[id,effectiveGearStats(id,options.upgrades?.gearUpgrades[id]??0,options.difficultyId??"hunter")])) as Record<GearId,EffectiveGearStats>;
  const state:IslesEquipmentV268={time:0,sequence:0,selected:0,stamina:armor.maxStamina,maxStamina:armor.maxStamina,energy:armor.maxEnergy,maxEnergy:armor.maxEnergy,
    cooldowns:{},ammo:Object.fromEntries(Object.values(weapons).filter(w=>w.ammo!==null).map(w=>[w.id,w.ammo!])),
    charges:Object.fromEntries(loadout.gearIds.map(id=>[id,gearStats[id].maxCharges])),medicomps:armor.medicompCharges,healRemaining:0,
    chargeSeconds:0,chargeWeapon:null,melee:createHuntMeleeState(),projectiles:[],gadgets:[],marks:{},restraints:{},message:"",heat:0,overheated:false,
    armor,weapons,gearStats,gearCooldowns:{}};
  if(options.modelSelections!==undefined){
    const seen=new Set<string>();
    state.modelProfiles=Object.freeze(Object.fromEntries(WEAPONS.map(w=>{
      let profile=resolveWeaponModelGameplay(w.id,options.modelSelections?.[w.id]);
      // Wrong-family identities must not make the common mechanics decoder reset
      // heat/magazines every tick. Unknown shapes otherwise keep family balance.
      if(seen.has(profile.modelId)||!isWeaponMechanicsSnapshot(selectWeaponMechanism(createWeaponMechanicsState(),profile,state.ammo[w.id]??-1)))profile=resolveWeaponModelGameplay(w.id);
      seen.add(profile.modelId);
      const ammo=weaponModelAmmunitionCapacity(w.id,profile.modelId,weapons[w.id].ammo);
      if(ammo!==null)state.ammo[w.id]=ammo;
      return [w.id,profile];
    })) as Record<WeaponId,WeaponModelGameplay>);
    const weapon=loadout.weaponIds[0];
    state.weaponMechanics=selectWeaponMechanism(createWeaponMechanicsState(),state.modelProfiles[weapon],state.ammo[weapon]??-1);
    state.weaponBleeding={};state.pendingBleedContacts={};
  }
  return state;
}
/** Confirm after the host has applied this hit, including its guard/armour/death rules.
 * A geometric hit request, a blocked blow, a throw, or a duplicate receipt cannot start bleeding.
 */
export function confirmIslesWeaponHitV268(state:IslesEquipmentV268,hit:IslesWeaponHitV268,feedback:IslesWeaponHitFeedbackV268):boolean{
  if(state.weaponBleeding&&(feedback.dead||Number.isFinite(feedback.healthAfter)&&feedback.healthAfter<=0))delete state.weaponBleeding[hit.targetId];
  const id=hit.bleedContactId,contact=id===undefined?undefined:state.pendingBleedContacts?.[id];
  if(!state.modelProfiles||!state.weaponBleeding||!contact||contact.targetId!==hit.targetId||contact.weaponId!==hit.weapon||!hit.melee||hit.status)return false;
  delete state.pendingBleedContacts![id!];
  if(feedback.accepted!==true||feedback.active===false||feedback.dead||!Number.isFinite(feedback.healthBefore)||!Number.isFinite(feedback.healthAfter)||
    feedback.healthBefore<=0||feedback.healthAfter<=0||feedback.healthAfter>=feedback.healthBefore)return false;
  const bleeding=applyWeaponBleed(state.weaponBleeding[contact.targetId],contact.weaponId,contact.modelId);
  if(!bleeding)return false;
  state.weaponBleeding[contact.targetId]=bleeding;
  return true;
}
function stepModelBleeding(state:IslesEquipmentV268,input:IslesEquipmentInputV268,out:IslesEquipmentStepV268,dt:number):void{
  if(!state.modelProfiles||!state.weaponBleeding)return;
  // The host consumes contacts synchronously after each step; an unacknowledged request is not a wound.
  state.pendingBleedContacts={};
  const targets=new Map(input.targets.map(target=>[target.id,target]));
  for(const [id,wound]of Object.entries(state.weaponBleeding)){
    const target=targets.get(id);
    // Missing entities have left this live simulation; reusing their ID must not revive an old wound.
    if(!target||target.dead||target.health!==undefined&&target.health<=0){delete state.weaponBleeding[id];continue;}
    if(target.active===false||input.health<=0)continue;
    const result=tickWeaponBleed(wound,dt);
    if(result.state)state.weaponBleeding[id]=result.state;else delete state.weaponBleeding[id];
    if(result.damage>0)out.hits.push({targetId:id,amount:result.damage,weapon:wound.weaponId,melee:true,restrain:0,pull:0,status:"bleeding"});
  }
}
function attackFor(state:IslesEquipmentV268,weapon: WeaponId, seconds=0): ResolvedHunterWeaponAttack {
  if(state.modelProfiles)return resolveWeaponModelAttack(weapon,state.weapons[weapon],seconds,state.modelProfiles[weapon].modelId);
  return resolveHunterWeaponAttack(weapon,state.weapons[weapon],seconds);
}
function impactFor(state:IslesEquipmentV268,weapon:WeaponId,modelId=state.modelProfiles?.[weapon].modelId){
  return state.modelProfiles?weaponModelImpactControl(weapon,modelId):{...hunterWeaponImpactControl(weapon),pushSpeedPx:0};
}
function requestModel(state:IslesEquipmentV268,weapon:WeaponId,grounded:boolean,ratio=0,melee=false):boolean{
  if(!state.modelProfiles)return true;
  const result=requestWeaponMechanismFire(state.weaponMechanics,state.modelProfiles[weapon],state.ammo[weapon]??-1,ratio,melee,{grounded});
  state.weaponMechanics=result.state;
  if(!result.accepted)state.message=weaponMechanismMessage(result.reason);
  return result.accepted;
}
/** Rotate in the real 3D flight plane; rates/gravity are owned by the shared profile. */
function steerModelProjectile(p:IslesProjectileV268,profile:WeaponModelGameplay,dt:number,point?:IslesPointV268):void{
  const speed=Math.hypot(p.vx,p.vy,p.vz),to=point&&{x:point.x-p.x,y:point.y-p.y,z:point.z-p.z};
  if(to&&profile.projectileGuidanceTurnRate>0&&speed>0&&Math.hypot(to.x,to.y,to.z)>.05){
    const d=Math.hypot(to.x,to.y,to.z),u={x:p.vx/speed,y:p.vy/speed,z:p.vz/speed},v={x:to.x/d,y:to.y/d,z:to.z/d};
    const cosine=Math.max(-1,Math.min(1,u.x*v.x+u.y*v.y+u.z*v.z)),angle=Math.acos(cosine),turn=Math.min(angle,profile.projectileGuidanceTurnRate*dt);
    let axis={x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x},length=Math.hypot(axis.x,axis.y,axis.z);
    if(length<1e-8&&cosine<0){const up=Math.abs(u.y)<.9?{x:0,y:1,z:0}:{x:1,y:0,z:0};axis={x:u.y*up.z-u.z*up.y,y:u.z*up.x-u.x*up.z,z:u.x*up.y-u.y*up.x};length=Math.hypot(axis.x,axis.y,axis.z);}
    if(length>1e-8){const n={x:axis.x/length,y:axis.y/length,z:axis.z/length},cross={x:n.y*u.z-n.z*u.y,y:n.z*u.x-n.x*u.z,z:n.x*u.y-n.y*u.x};
      p.vx=(u.x*Math.cos(turn)+cross.x*Math.sin(turn))*speed;p.vy=(u.y*Math.cos(turn)+cross.y*Math.sin(turn))*speed;p.vz=(u.z*Math.cos(turn)+cross.z*Math.sin(turn))*speed;}
  }
  p.vy-=profile.projectileGravityPx/PX*dt;
}
function segmentDistance(p: IslesPointV268,a: IslesPointV268,b: IslesPointV268): number {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,den=dx*dx+dy*dy+dz*dz;
  const t=den>0?unit(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/den):0;
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t,p.z-a.z-dz*t);
}
function modelConeContains(origin:IslesPointV268,target:IslesPointV268,direction:IslesPointV268,range:number,halfAngle:number):boolean{
  const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z,along=dx*direction.x+dy*direction.y+dz*direction.z;
  // Express the real 3D angle in the common cone's forward/perpendicular plane.
  const perpendicular=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-along*along));
  return weaponSonicConeContains({x:0,y:0},{x:along,y:perpendicular},0,range,halfAngle);
}
export function suspendIslesEquipmentV268(state: IslesEquipmentV268): void {
  state.chargeSeconds=0;state.chargeWeapon=null;state.healRemaining=0;
  state.melee=cancelHuntMeleeAttack(state.melee);
  if(state.weaponMechanics)state.weaponMechanics=interruptWeaponMechanics(state.weaponMechanics);
}
interface IslesShieldImpactV268 {
  /** The live actor owns the energy reserve after movement and cloak drain. */
  actor: Pick<IslesActorV1, "x" | "z" | "facing" | "cloakEnergy" | "cloaked">;
  source: Pick<IslesPointV268, "x" | "z">;
  /** A boss can deal environmental damage on the same step as a direct hit. */
  directDamage?: number;
}
/** An incoming real hit asks the common defense windows; no healing after a fatal hit. */
export function mitigateIslesHitV268(state: IslesEquipmentV268,amount:number,attackerId?:string,impact?:IslesShieldImpactV268): number {
  if (!(amount>0) || !Number.isFinite(amount)) return 0;
  state.healRemaining=0;
  if(isHuntMeleeDodgeInvulnerable(state.melee))return 0;
  if(canHuntMeleeParry(state.melee)){state.melee=consumeHuntMeleeParry(state.melee,attackerId);return amount*.15;}
  if(impact && state.weaponMechanics?.shieldRemainingSeconds){
    const {actor,source,directDamage=amount}=impact;
    if(!(directDamage>0 && directDamage<=amount) || !Number.isFinite(actor.cloakEnergy))return amount;
    // Project the source onto the hunter's forward axis for the shared side-view rule.
    const along=(source.x-actor.x)*Math.sin(actor.facing)+(source.z-actor.z)*Math.cos(actor.facing);
    const block=resolveWeaponShieldBlock(state.weaponMechanics,directDamage,actor.cloakEnergy,0,1,along);
    if(block.blocked||block.overloaded){
      state.weaponMechanics=block.state;
      state.energy=block.energy;
      actor.cloakEnergy=block.energy;
      if(block.energy===0)actor.cloaked=false;
      if(block.overloaded)state.message="Bouclier surchargé. Garde rompue.";
      return amount-directDamage+block.damage;
    }
  }
  return amount;
}
/** Mutates only a live session. It neither reads nor writes campaign/profile storage. */
export function stepIslesEquipmentV268(state:IslesEquipmentV268,input:IslesEquipmentInputV268):IslesEquipmentStepV268 {
  const out:IslesEquipmentStepV268={hits:[],events:[],healed:0,noise:0,dodgeSpeed:0,fired:[],bounce:0};
  if(input.paused)return out;
  const dt=Number.isFinite(input.dt)?Math.max(0,Math.min(.05,input.dt)):0;
  stepModelBleeding(state,input,out,dt);
  state.time+=dt;
  const plasma=input.plasma??{plasmaHeat:34,plasmaCoolPerSecond:12,plasmaOverheat:100};
  if(state.modelProfiles){
    const totals=Object.fromEntries(Object.values(state.modelProfiles).map(p=>[p.modelId,state.ammo[p.weaponId]??-1]));
    state.weaponMechanics=tickWeaponMechanics(state.weaponMechanics,dt,totals);
  }else{state.heat=Math.max(0,state.heat-plasma.plasmaCoolPerSecond*dt);if(state.heat===0)state.overheated=false;}
  for(const id of Object.keys(state.cooldowns) as WeaponId[])state.cooldowns[id]=Math.max(0,(state.cooldowns[id]??0)-dt);
  for(const id of Object.keys(state.gearCooldowns) as GearId[])state.gearCooldowns[id]=Math.max(0,(state.gearCooldowns[id]??0)-dt);
  for(const id of Object.keys(state.marks))if((state.marks[id]-=dt)<=0)delete state.marks[id];
  for(const id of Object.keys(state.restraints))if((state.restraints[id]-=dt)<=0)delete state.restraints[id];
  const locked=input.locked||input.health<=0;
  if(locked)suspendIslesEquipmentV268(state);
  state.stamina=Math.min(state.maxStamina,Math.max(0,state.stamina+(input.actor.running&&!locked?-12:16)*dt));
  if(input.switchWeapon&&!locked){state.selected=state.selected===0?1:0;state.chargeWeapon=null;state.chargeSeconds=0;out.events.push("weapon-switch");}
  const weapon=input.loadout.weaponIds[state.selected],origin={x:input.actor.x,y:input.actor.y+1.35,z:input.actor.z};
  const model=state.modelProfiles?.[weapon];
  if(model&&!locked&&(input.switchWeapon||state.weaponMechanics?.shieldModelId&&state.weaponMechanics.shieldModelId!==model.modelId))
    state.weaponMechanics=selectWeaponMechanism(state.weaponMechanics,model,state.ammo[weapon]??-1);
  const fx=Math.sin(input.actor.facing),fz=Math.cos(input.actor.facing);
  if(input.heal&&!locked&&input.health<input.maxHealth&&state.medicomps>0&&state.healRemaining<=0){
    state.healRemaining=2;state.message="Médicomp en cours…";out.events.push("medicomp");
  }
  if(state.healRemaining>0){
    if(input.moving||input.actor.running||input.melee||input.firePressed||!input.actor.grounded){state.healRemaining=0;state.message="Soin interrompu.";}
    else{state.healRemaining=Math.max(0,state.healRemaining-dt);if(state.healRemaining===0){state.medicomps--;out.healed=Math.min(input.maxHealth-input.health,input.maxHealth*.45);state.message="Soin terminé.";}}
  }
  const busy=locked||state.healRemaining>0;
  if(input.parry&&!busy&&state.stamina>=8){const r=requestHuntMeleeParry(state.melee);state.melee=r.state;if(r.accepted)state.stamina-=8;}
  if(input.dodge&&!busy&&input.actor.grounded&&state.stamina>=10){const r=requestHuntMeleeDodge(state.melee,1);state.melee=r.state;if(r.accepted)state.stamina-=10;}
  if(state.melee.defensePhase==="dodge")out.dodgeSpeed=10;
  if(input.melee&&!busy){
    const id=model?weaponModelMeleeWeaponFor(weapon,state.ammo[weapon]??Infinity,model.modelId):hunterMeleeWeaponFor(weapon,state.ammo[weapon]??Infinity),attack=attackFor(state,id);
    const riposte=id==="wristblades"&&state.melee.riposte&&input.targets.some(t=>t.id===state.melee.riposte!.targetId&&!t.dead)?state.melee.riposte:null;
    const cost=state.weapons[id].staminaCost*(riposte?huntMeleeStaminaMultiplier("riposte"):1);
    const profile={weaponId:id,damage:attack.damage*state.armor.meleeDamageMultiplier,
      cooldownSeconds:attack.cooldownSeconds,reachPx:attack.meleeReachPx,maxTargetHits:attack.maxTargetHits,noiseLoudness:attack.noiseLoudness,noiseRadius:attack.noiseRadius,
      ...(state.modelProfiles?{modelId:state.modelProfiles[id].modelId,deploymentSeconds:weaponMeleeDeploymentSeconds(state.weaponMechanics,state.modelProfiles[id])}:{})};
    if(state.stamina>=cost){const r=riposte?requestHuntMeleeRiposte(state.melee,profile,1,riposte.targetId):requestHuntMeleeAttack(state.melee,profile,1);
      if(!r.accepted||requestModel(state,id,input.actor.grounded,0,true)){state.melee=r.state;if(r.accepted){state.stamina-=cost;out.events.push("slash");out.noise=Math.max(out.noise,attack.noiseRadius/PX);}}}
    else state.message="Endurance insuffisante.";
  }
  state.melee=stepHuntMeleeCombat(state.melee,dt).state;
  const swing=currentHuntMeleeAttack(state.melee);
  if(swing&&state.melee.phase==="active"&&!locked){
    const id=state.melee.profile!.weaponId as WeaponId;
    const targets=input.targets.filter(t=>!t.dead&&distance(origin,{...t,y:t.y+1})<=swing.reachPx/PX+.5)
      .sort((a,b)=>distance(origin,a)-distance(origin,b));
    for(const target of targets){const dx=target.x-origin.x,dz=target.z-origin.z,d=Math.hypot(dx,dz);
      if(d>.5&&(dx*fx+dz*fz)/d<.3||!input.clear(origin,{...target,y:target.y+1})||!canHuntMeleeHitTarget(state.melee,target.id))continue;
      if(swing.kind==="aerial")out.bounce=285/PX;
      state.melee=registerHuntMeleeTargetHit(state.melee,target.id);const c=impactFor(state,id,state.melee.profile?.modelId);
      const hit:IslesWeaponHitV268={targetId:target.id,amount:swing.isExecution?Math.max(swing.damage,target.health??0):swing.damage,weapon:id,melee:true,restrain:Math.max(c.restrainSeconds,swing.hitStunSeconds),pull:c.pullSpeedPx/PX,knockback:Math.max(swing.knockbackSpeed,c.pushSpeedPx)/PX,verticalKnockback:-swing.verticalKnockbackSpeed/PX,hitStun:swing.hitStunSeconds,breaksGuard:swing.breaksGuard};
      const modelId=state.melee.profile?.modelId;
      if(state.modelProfiles&&state.pendingBleedContacts&&!swing.isThrow&&modelId&&resolveWeaponModelGameplay(id,modelId).bleeding){
        hit.bleedContactId=++state.sequence;state.pendingBleedContacts[hit.bleedContactId]={targetId:target.id,weaponId:id,modelId};
      }
      out.hits.push(hit);
    }
  }
  const chargeable=model?weaponModelChargeRatio(weapon,1,model.modelId)>0:hunterWeaponChargeRatio(weapon,1)>0;
  const rangedBusy=busy||input.rangedLocked||state.melee.defensePhase!=="neutral";
  if(rangedBusy){state.chargeSeconds=0;state.chargeWeapon=null;}
  let fire=!rangedBusy&&input.firePressed&&!chargeable;
  if(!rangedBusy&&chargeable){
    if(input.firePressed&&(state.cooldowns[weapon]??0)<=0){state.chargeWeapon=weapon;state.chargeSeconds=0;}
    if(state.chargeWeapon===weapon){if(input.fireHeld)state.chargeSeconds+=dt;else{fire=true;}}
  }
  if(fire){
    const existing=state.projectiles.find(p=>p.weapon===weapon&&!p.dropped&&p.attack.recovery==="return");
    if(existing){existing.returning=true;state.message="Rappel de l’arme.";}
    else if((state.cooldowns[weapon]??0)<=0){
      const a=attackFor(state,weapon,state.chargeSeconds);
      const cone=model&&(model.mechanism==="sonic"||model.mechanism==="targeting");
      const shield=model?.mechanism==="shield", stabilizer=model?.mechanism==="stabilizer";
      if(stabilizer&&!input.loadout.weaponIds.includes("plasma-caster")){
        state.message="Équipe un canon d’épaule avec ce bras articulé.";
      }
      else if(a.projectileSpeedPx<=0&&!cone&&!shield&&!stabilizer){state.message="Cette arme se manie au corps à corps.";}
      else if(!model&&a.family==="energy"&&state.overheated){state.message="Le canon doit refroidir.";}
      else if(state.energy<a.energyCost||state.stamina<a.staminaCost||(state.ammo[weapon]??Infinity)<a.ammoCost){state.message="Énergie, endurance ou munitions insuffisantes.";}
      else if(!requestModel(state,weapon,input.actor.grounded,a.chargeRatio)){/* The common mechanism supplies the refusal message without spending resources. */}
      else{
        state.energy-=a.energyCost;state.stamina-=a.staminaCost;if(a.ammoCost)state.ammo[weapon]=(state.ammo[weapon]??0)-a.ammoCost;
        state.cooldowns[weapon]=a.cooldownSeconds;const speed=a.projectileSpeedPx/PX;
        const rawAim=input.aimPoint,aim=model&&rawAim&&![rawAim.x,rawAim.y,rawAim.z].every(Number.isFinite)?undefined:rawAim,aimDistance=aim?distance(origin,aim):0;
        const direction=aim&&aimDistance>.01?{x:(aim.x-origin.x)/aimDistance,y:(aim.y-origin.y)/aimDistance,z:(aim.z-origin.z)/aimDistance}:{x:fx,y:0,z:fz};
        if(stabilizer){
          state.weaponMechanics!.stabilizerModelId=model.modelId;
          state.weaponMechanics!.stabilizerRemainingSeconds=8;
        }else if(shield){
          // A press starts the same timed guard as the main hunt. Releasing
          // the button does not end it or spend a second activation cost.
          state.weaponMechanics!.shieldModelId=model.modelId;
          state.weaponMechanics!.shieldRemainingSeconds=1.4;
        }else if(cone){
          const targets=input.targets.filter(t=>!t.dead&&distance(origin,{...t,y:t.y+1})<=a.rangePx/PX&&input.clear(origin,{...t,y:t.y+1})&&
            modelConeContains(origin,{...t,y:t.y+1},direction,a.rangePx/PX,model.mechanism==="targeting"?Math.PI/3:Math.PI/5))
            .sort((left,right)=>distance(origin,left)-distance(origin,right)).slice(0,a.maxTargetHits);
          for(const target of targets){if(model.mechanism==="targeting")state.marks[target.id]=Math.max(state.marks[target.id]??0,3);
            else{const c=impactFor(state,weapon,model.modelId);out.hits.push({targetId:target.id,amount:a.damage,weapon,melee:false,restrain:c.restrainSeconds,pull:c.pullSpeedPx/PX,knockback:c.pushSpeedPx/PX,hitStun:c.restrainSeconds});}}
        }else state.projectiles.push({...origin,id:++state.sequence,weapon,vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,travelled:0,remaining:a.rangePx/a.projectileSpeedPx+2,
          attack:a,hit:[],returning:false,dropped:false,...(model?{modelId:model.modelId}:{})});
        out.fired.push(weapon);out.events.push(shield||stabilizer?"weapon-switch":cone?model.mechanism==="sonic"?"plasma":"scan":a.family==="energy"?"plasma":"slash");
        if(!model&&a.family==="energy"){state.heat+=plasma.plasmaHeat*(1+a.chargeRatio*.5);state.overheated=state.heat>=plasma.plasmaOverheat;}
        if(!shield&&!stabilizer)out.noise=Math.max(out.noise,a.noiseRadius/PX);
        state.message=stabilizer?"Bras stabilisé pendant huit secondes.":state.overheated?"Le canon plasma surchauffe.":"";
      }
    }
    state.chargeSeconds=0;state.chargeWeapon=null;
  }
  if(input.gear!==undefined&&!rangedBusy){
    const id=input.loadout.gearIds[input.gear],g=state.gearStats[id];
    if(id==="wolf-trace-syringe"||id==="wolf-cleaner")state.message="Cet outil de Wolf demande un prélèvement ou un traitement de traces ; son usage n’est pas encore disponible dans les Îles. Charge conservée.";
    else if((state.charges[id]??0)<=0)state.message="Aucune charge disponible.";
    else if((state.gearCooldowns[id]??0)>0)state.message="Équipement en récupération.";
    else{
      state.charges[id]!--;state.gearCooldowns[id]=g.cooldownSeconds;
      if(id==="netgun"){
        const manual=input.manualGearAim;
        const target=manual?input.targets.find(t=>{
          if(t.id!==manual.targetId||t.dead||t.active===false||![manual.point.x,manual.point.y,manual.point.z,t.x,t.y,t.z].every(Number.isFinite))return false;
          const center={...t,y:t.y+1},range=distance(origin,center),aimRange=distance(origin,manual.point);
          return range<=g.rangePx/PX&&aimRange>1e-8&&input.clear(origin,center)&&(range<.5||
            ((center.x-origin.x)*(manual.point.x-origin.x)+(center.y-origin.y)*(manual.point.y-origin.y)+(center.z-origin.z)*(manual.point.z-origin.z))/(range*aimRange)>.8);
        }):input.targets.filter(t=>!t.dead&&distance(origin,{...t,y:t.y+1})<=g.rangePx/PX&&input.clear(origin,{...t,y:t.y+1}))
          .filter(t=>{const d=Math.hypot(t.x-origin.x,t.z-origin.z);return d<.5||((t.x-origin.x)*fx+(t.z-origin.z)*fz)/d>.8;})
          .sort((a,b)=>distance(origin,a)-distance(origin,b))[0];
        if(target){state.restraints[target.id]=g.durationSeconds;out.hits.push({targetId:target.id,amount:0,weapon:id,melee:false,restrain:g.durationSeconds,pull:0});}
        out.events.push("netgun");
      }else{
        state.gadgets.push({...input.actor,id:++state.sequence,gear:id,remaining:g.durationSeconds,triggered:false});
        out.events.push(id==="snare"?"snare":id==="motion-sensor"?"scan":"objective");
      }
      (out.acceptedGear??=[]).push(id);
    }
  }
  for(const gadget of state.gadgets){gadget.remaining-=dt;const definition=state.gearStats[gadget.gear],range=definition.rangePx/PX;
    for(const t of input.targets){if(t.dead||distance(gadget,t)>range)continue;
      if(gadget.gear==="motion-sensor")state.marks[t.id]=Math.max(state.marks[t.id]??0,1.2);
      else if(gadget.gear==="snare"&&!gadget.triggered&&distance(gadget,t)<1.4){gadget.triggered=true;state.restraints[t.id]=definition.durationSeconds;
        out.hits.push({targetId:t.id,amount:0,weapon:"snare",melee:false,restrain:definition.durationSeconds,pull:0});out.events.push("snare");}
    }
  }
  state.gadgets=state.gadgets.filter(g=>g.remaining>0);
  const keep:IslesProjectileV268[]=[];
  for(const p of state.projectiles){
    p.remaining-=dt;
    if(p.dropped){if(distance(p,input.actor)<1.6){state.ammo[p.weapon]=(state.ammo[p.weapon]??0)+1;out.events.push("weapon-switch");}else if(p.remaining>0)keep.push(p);continue;}
    if(p.returning){const d=distance(p,origin);if(d<1.4+p.attack.projectileSpeedPx/PX*dt){state.ammo[p.weapon]=(state.ammo[p.weapon]??0)+p.attack.ammoCost;state.cooldowns[p.weapon]=0;out.events.push("weapon-switch");continue;}
      const v=p.attack.projectileSpeedPx/PX;p.vx=(origin.x-p.x)/d*v;p.vy=(origin.y-p.y)/d*v;p.vz=(origin.z-p.z)/d*v;}
    if(p.weapon==="smart-disc"&&!p.returning&&input.fireHeld){
      const guidance=stepSmartDiscFlight({x:p.x,y:p.z,velocityX:p.vx,velocityY:p.vz,outboundSeconds:10,returning:false},
        {deltaSeconds:dt,hunterPosition:{x:origin.x,y:origin.z},speedPxPerSecond:p.attack.projectileSpeedPx/PX,catchRadius:1.4,
          steeringAngle:Math.atan2(fz,fx)});
      p.vx=guidance.state.velocityX;p.vz=guidance.state.velocityY;
    }
    if(p.modelId&&state.modelProfiles&&!p.returning){const profile=state.modelProfiles[p.weapon],aim=input.aimPoint;
      const observable=aim&&[aim.x,aim.y,aim.z].every(Number.isFinite)&&input.clear(origin,aim)&&input.clear(p,aim);
      steerModelProjectile(p,profile,dt,observable?aim:undefined);}
    const previous={x:p.x,y:p.y,z:p.z},next={x:p.x+p.vx*dt,y:p.y+p.vy*dt,z:p.z+p.vz*dt};
    const blocked=!p.returning&&!input.clear(previous,next);
    p.travelled+=distance(previous,next);if(!blocked)Object.assign(p,next);
    if(!blocked&&!p.returning)for(const t of input.targets){
      if(t.dead||p.hit.includes(t.id)||segmentDistance({...t,y:t.y+1},previous,next)>(t.radius??.55)+p.attack.projectileRadius/PX)continue;
      p.hit.push(t.id);const c=impactFor(state,p.weapon,p.modelId);
      out.hits.push({targetId:t.id,amount:p.attack.damage,weapon:p.weapon,melee:false,restrain:c.restrainSeconds,pull:c.pullSpeedPx/PX,...(p.modelId&&c.pushSpeedPx>0?{knockback:c.pushSpeedPx/PX}:{})});
      if(p.attack.splashRadius>0)for(const other of input.targets){const d=distance({...other,y:other.y+1},p),radius=p.attack.splashRadius/PX;
        if(other.id===t.id||other.dead||p.hit.includes(other.id)||d>radius||!input.clear(p,{...other,y:other.y+1}))continue;
        p.hit.push(other.id);out.hits.push({targetId:other.id,amount:p.attack.damage*.45*(1-d/radius),weapon:p.weapon,melee:false,restrain:0,pull:0});}
      if(p.hit.length>=p.attack.maxTargetHits)break;
    }
    const ended=blocked||p.travelled>=p.attack.rangePx/PX||p.hit.length>=p.attack.maxTargetHits||p.remaining<=0;
    if(ended&&!p.returning){
      if(p.attack.recovery==="return"){p.returning=true;p.remaining=8;}
      else if(p.attack.recovery==="pickup"){p.dropped=true;p.y=Math.min(p.y,input.actor.y+.1);p.remaining=120;}
      else continue;
    }
    if(p.remaining>0)keep.push(p);
  }
  state.projectiles=keep;
  if(model){const mechanism=state.weaponMechanics?.models[model.modelId];state.heat=mechanism?.heat??0;state.overheated=mechanism?.overheated??false;}
  for(const hit of out.hits)if(hit.restrain>0)state.restraints[hit.targetId]=Math.max(state.restraints[hit.targetId]??0,hit.restrain);
  if(out.hits.some(hit=>hit.amount>0))out.events.push("hit");
  return out;
}
