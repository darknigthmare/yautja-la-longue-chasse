/** Shared arsenal rules in metres. The Isles owns collision and honour, the main hunt owns weapon identities. */
import { WEAPONS } from "../data";
import wolfToolsJson from "../data/islesWolfToolsV1.json";
import type {IslesWolfInputV1, IslesWolfReceiptV1, IslesWolfRulesV1} from "./islesWolfToolsV1";
import type { DifficultyId, GearId, Loadout, PlayerInventory, WeaponId } from "../types";
import {effectiveArmorStats,effectiveWeaponStats,effectiveGearStats,type EffectiveArmorStats,type EffectiveWeaponStats,type EffectiveGearStats} from "../systems/arsenal";
import { hunterWeaponChargeRatio, hunterMeleeWeaponFor, hunterWeaponImpactControl, resolveHunterWeaponAttack, stepSmartDiscFlight,
  type ResolvedHunterWeaponAttack } from "../systems/huntSystems";
import { createHuntMeleeState, requestHuntMeleeAttack, requestHuntMeleeParry, requestHuntMeleeDodge,
  stepHuntMeleeCombat, currentHuntMeleeAttack, canHuntMeleeHitTarget, registerHuntMeleeTargetHit,
  canHuntMeleeParry, consumeHuntMeleeParry, isHuntMeleeDodgeInvulnerable, cancelHuntMeleeAttack, requestHuntMeleeRiposte, huntMeleeStaminaMultiplier,
  huntMeleeLungeVelocityV275, type HuntMeleeState } from "../systems/huntMeleeCombat";
import { createWeaponMechanicsState, interruptWeaponMechanics, resolveWeaponModelAttack,
  resolveWeaponModelGameplay, requestWeaponMechanismFire, selectWeaponMechanism, tickWeaponMechanics,
  weaponMechanismMessage, weaponMeleeDeploymentSeconds, weaponModelAmmunitionCapacity,
  weaponModelChargeRatio, weaponModelImpactControl, weaponModelMeleeWeaponFor, isWeaponMechanicsSnapshot,
  applyWeaponBleed, tickWeaponBleed, type WeaponBleedState, type WeaponModelGameplay, type WeaponMechanicsState } from "../systems/weaponModelGameplay";
import {activateIslesWeaponV284,isIslesWeaponActivationV284,mitigateIslesShieldHitV284,stepIslesWeaponActivationsV284,
  type IslesIncomingHitV284,type IslesReconCommandV284,type IslesWeaponActivationStateV284,type IslesWeaponActivationV284} from "./islesWeaponActivationsV284";
export {damageIslesReconV284,islesObservedTargetsV284,islesReconStateV284,islesWeaponAssistanceV284} from "./islesWeaponActivationsV284";
import { radialIslesGroundMaskV5, sweepIslesGroundMaskV5,
  type IslesGroundMaskContactV5, type IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";

/** Authored conversion, not a canonical measurement. 40 side-view pixels are one metre. */
export const ISLES_HUNT_PIXELS_PER_METRE_V268 = 40;
export interface IslesPointV268 { x: number; y: number; z: number }
export interface IslesArsenalTargetV268 extends IslesPointV268 { id: string; radius?: number; dead?: boolean; active?:boolean; armed?: boolean; health?:number; boss?:boolean }
export interface IslesWeaponHitV268 { targetId: string; amount: number; weapon: WeaponId | "netgun" | "snare"; melee: boolean; restrain: number; pull: number; knockback?:number; verticalKnockback?:number; hitStun?:number; breaksGuard?:boolean; source?:"hunter"|"hound"|"companion";
  weaponModelId?:string;contact?:"blade"|"projectile"|"throw"|"status";identity?:string;
  /** One-step geometric receipt; only the damage owner can confirm a wound. */
  bleedContactId?:number;
  /** Pulses re-enter ordinary damage/death handling and never create another wound. */
  status?:"bleeding"|"bleed"|"burn";
  statusPulse?:boolean;
}
export interface IslesWeaponHitFeedbackV268 { accepted:boolean; healthBefore:number; healthAfter:number; active?:boolean; dead?:boolean }
interface IslesBleedContactV268 { targetId:string; weaponId:WeaponId; modelId:string }
export interface IslesProjectileV268 extends IslesPointV268 {
  id: number; weapon: WeaponId; vx: number; vy: number; vz: number; travelled: number; remaining: number;
  attack: ResolvedHunterWeaponAttack; hit: string[]; returning: boolean; dropped: boolean;
  /** Launch identity: changing the selected weapon never changes a projectile in flight. */
  weaponModelId?: string;
  /** Compatibility view of the same frozen launch identity for FPS consumers. */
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
  /** A copy of the caller's validated worn models. Absent for the historical family-only adapter. */
  modelIds?: Readonly<Partial<Record<WeaponId,string>>>;
  weaponMechanics?: WeaponMechanicsState;
  activationsV284?:IslesWeaponActivationStateV284;
  /** Frozen model profiles share the normalized identities above. */
  modelProfiles?:Readonly<Record<WeaponId,WeaponModelGameplay>>;
  /** The scene can own both burn and bleed, including actor incarnations. */
  weaponStatusOwner?:"scene";
  weaponBleeding?:Record<string,WeaponBleedState>;
  pendingBleedContacts?:Record<number,IslesBleedContactV268>;
}
export interface IslesEquipmentInputV268 {
  dt: number; actor: IslesPointV268 & {facing: number; grounded: boolean; running?: boolean}; loadout: Loadout;
  targets: readonly IslesArsenalTargetV268[]; clear: (a: IslesPointV268, b: IslesPointV268) => boolean;
  groundBiomaskV5?: IslesGroundMaskSurfaceV5 | null;
  melee?: boolean; firePressed?: boolean; fireHeld?: boolean; switchWeapon?: boolean; gear?: 0 | 1;
  heal?: boolean; parry?: boolean; dodge?: boolean; paused?: boolean; locked?: boolean; health: number; maxHealth: number;
  moving?: boolean; rangedLocked?: boolean; aimPoint?:IslesPointV268;
  /** Scene permission: living hunter, worn working mask and active aim. */
  guidanceEnabled?: boolean;
  /** Optional native terrain height for physical pickups; no campaign geometry is fabricated here. */
  groundHeight?: (x: number, z: number) => number;
  /** Observability can be stricter than physical projectile clearance. */
  visible?: (a:IslesPointV268,b:IslesPointV268)=>boolean;
  maskWorn?:boolean;jammed?:boolean;reconCommand?:IslesReconCommandV284;
  /** FPS ray receipt. Absence preserves the facing-cone gear selection. */
  manualGearAim?:{point:IslesPointV268;targetId:string|null};
  plasma?: {plasmaHeat:number;plasmaCoolPerSecond:number;plasmaOverheat:number};
  /** Lot AD: what Wolf's tools would act on at contact (islesWolfToolsV1). Absent: the tools stay unavailable in this scene. */
  wolf?: IslesWolfInputV1;
}
export interface IslesEquipmentStepV268 {
  hits: IslesWeaponHitV268[]; events: ("slash" | "plasma" | "netgun" | "snare" | "scan" | "weapon-switch" | "medicomp" | "hit" | "objective")[];
  groundBiomaskHitsV5: { amount: number; weapon: WeaponId; kind: "projectile" | "splash" | "melee"; sourceId: string; contact: IslesGroundMaskContactV5 }[];
  healed: number; noise: number; dodgeSpeed: number; lungeSpeed: number; fired: WeaponId[]; bounce:number;
  activations:IslesWeaponActivationV284[];
  /** Successful gear uses in this step only; no extra persistent inventory. */
  acceptedGear?:GearId[];
  /** Lot AD: what one of Wolf's tools did this step (a track sampled, a body dissolved). */
  wolf?: IslesWolfReceiptV1;
}
const PX = ISLES_HUNT_PIXELS_PER_METRE_V268;
const WOLF = wolfToolsJson as IslesWolfRulesV1;
const distance = (a: IslesPointV268, b: IslesPointV268) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const unit = (value: number) => Math.max(0, Math.min(1, value));
export interface IslesEquipmentOptionsV268 {
  upgrades?:Pick<PlayerInventory,"weaponUpgrades"|"armorUpgrades"|"gearUpgrades">;
  difficultyId?:DifficultyId;
  modelIds?:Readonly<Partial<Record<WeaponId,string>>>;
  /** Alternate caller vocabulary for the same normalized model selection. */
  modelSelections?:Readonly<Partial<Record<WeaponId,string>>>;
  /** The scene owns status clocks; this adapter still consumes contact receipts. */
  weaponStatusOwner?:"scene";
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
  const requested=options.modelIds??options.modelSelections;
  if(requested!==undefined){
    const seen=new Set<string>(),modelIds:Partial<Record<WeaponId,string>>={};
    state.modelProfiles=Object.freeze(Object.fromEntries(WEAPONS.map(w=>{
      const raw=requested[w.id],valid=typeof raw==="string"&&/^[a-z0-9][a-z0-9-]{0,159}$/.test(raw);
      let profile=resolveWeaponModelGameplay(w.id,valid?raw:undefined);
      // Reject a wrong-family identity before it can reset shared magazines or heat.
      if(seen.has(profile.modelId)||!isWeaponMechanicsSnapshot(selectWeaponMechanism(createWeaponMechanicsState(),profile,state.ammo[w.id]??-1)))profile=resolveWeaponModelGameplay(w.id);
      seen.add(profile.modelId);
      if(valid)modelIds[w.id]=profile.modelId;
      const ammo=weaponModelAmmunitionCapacity(w.id,profile.modelId,weapons[w.id].ammo);
      if(ammo!==null)state.ammo[w.id]=ammo;
      return [w.id,profile];
    })) as Record<WeaponId,WeaponModelGameplay>);
    state.modelIds=Object.freeze(modelIds);
    const weapon=loadout.weaponIds[0];
    state.weaponMechanics=selectWeaponMechanism(createWeaponMechanicsState(),state.modelProfiles[weapon],state.ammo[weapon]??-1);
    state.weaponBleeding={};state.pendingBleedContacts={};
    if(options.weaponStatusOwner==="scene")state.weaponStatusOwner="scene";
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
  if(state.weaponStatusOwner==="scene")return false;
  const bleeding=applyWeaponBleed(state.weaponBleeding[contact.targetId],contact.weaponId,contact.modelId);
  if(!bleeding)return false;
  state.weaponBleeding[contact.targetId]=bleeding;
  return true;
}
function stepModelBleeding(state:IslesEquipmentV268,input:IslesEquipmentInputV268,out:IslesEquipmentStepV268,dt:number):void{
  if(!state.modelProfiles||!state.weaponBleeding)return;
  // The host consumes contacts synchronously after each step; an unacknowledged request is not a wound.
  state.pendingBleedContacts={};
  if(state.weaponStatusOwner==="scene")return;
  const targets=new Map(input.targets.map(target=>[target.id,target]));
  for(const [id,wound]of Object.entries(state.weaponBleeding)){
    const target=targets.get(id);
    // Missing entities have left this live simulation; reusing their ID must not revive an old wound.
    if(!target||target.dead||target.health!==undefined&&target.health<=0){delete state.weaponBleeding[id];continue;}
    if(target.active===false||input.health<=0)continue;
    const result=tickWeaponBleed(wound,dt);
    if(result.state)state.weaponBleeding[id]=result.state;else delete state.weaponBleeding[id];
    if(result.damage>0)out.hits.push({targetId:id,amount:result.damage,weapon:wound.weaponId,weaponModelId:wound.modelId,contact:"status",melee:true,restrain:0,pull:0,status:"bleeding"});
  }
}
export function islesWeaponModelIdV283(state:IslesEquipmentV268, weapon:WeaponId):string|undefined {
  return state.modelIds?.[weapon]??state.modelProfiles?.[weapon].modelId;
}
export function islesMeleeWeaponForV283(state:IslesEquipmentV268, weapon:WeaponId):WeaponId {
  const model=islesWeaponModelIdV283(state,weapon),ammo=state.ammo[weapon]??Infinity;
  return model?weaponModelMeleeWeaponFor(weapon,ammo,model):hunterMeleeWeaponFor(weapon,ammo);
}
/** Model heat uses the common 0–100 scale. Legacy sessions keep their own plasma tuning. */
export function islesWeaponHeatV283(state:IslesEquipmentV268,weapon:WeaponId):{heat:number;overheated:boolean} {
  const model=islesWeaponModelIdV283(state,weapon);
  if(!model)return {heat:state.heat,overheated:state.overheated};
  const mechanism=state.weaponMechanics?.models[resolveWeaponModelGameplay(weapon,model).modelId];
  return {heat:mechanism?.heat??0,overheated:mechanism?.overheated??false};
}
export function resolveIslesWeaponAttackV283(state:IslesEquipmentV268,weapon: WeaponId, seconds=0): ResolvedHunterWeaponAttack {
  const model = islesWeaponModelIdV283(state, weapon);
  return model ? resolveWeaponModelAttack(weapon,state.weapons[weapon],seconds,model)
    : resolveHunterWeaponAttack(weapon,state.weapons[weapon],seconds);
}
/** A visual can be ready only when the actual selected model's chamber is ready. */
export function islesWeaponLoadedV283(state:IslesEquipmentV268, weapon:WeaponId):boolean {
  const ammo = state.ammo[weapon];
  if (ammo !== undefined && (!Number.isFinite(ammo) || ammo <= 0)) return false;
  if ((state.cooldowns[weapon] ?? 0) > 0) return false;
  const model = islesWeaponModelIdV283(state, weapon);
  if (!model) return true;
  const profile = resolveWeaponModelGameplay(weapon,model), mechanism = state.weaponMechanics?.models[profile.modelId];
  return (mechanism?.reloadRemainingSeconds ?? 0) <= 0 && !mechanism?.overheated &&
    (profile.magazineCapacity <= 0 || (mechanism?.magazineRemaining ??
      (profile.magazineUsesReserve ? Math.min(profile.magazineCapacity,ammo ?? 0) : profile.magazineCapacity)) > 0);
}
/** Entry fraction of the swept segment a→b into the sphere (p, radius), or null: the contact test of every projectile step
 * (no tunnelling, whatever the speed). Exported for the hit-geometry tests. */
export function segmentEntryV283(p: IslesPointV268,a: IslesPointV268,b: IslesPointV268,radius:number):number|null {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,den=dx*dx+dy*dy+dz*dz;
  const px=p.x-a.x,py=p.y-a.y,pz=p.z-a.z;
  if(den<=1e-12)return Math.hypot(px,py,pz)<=radius?0:null;
  const center=(px*dx+py*dy+pz*dz)/den;
  const perpendicular=Math.max(0,px*px+py*py+pz*pz-center*center*den);
  if(perpendicular>radius*radius)return null;
  const spread=Math.sqrt((radius*radius-perpendicular)/den);
  return center+spread<0||center-spread>1?null:unit(center-spread);
}
const finitePoint = (p:IslesPointV268) => [p.x,p.y,p.z].every(Number.isFinite);
/** Rotate the frozen launch velocity in world metres. The ordinary segment
 * collision below still owns every hit; guidance cannot reveal a hidden target. */
function stepModelFlightV283(p:IslesProjectileV268,dt:number,origin:IslesPointV268,input:IslesEquipmentInputV268,state:IslesEquipmentV268):void {
  if(!p.weaponModelId||p.returning||p.dropped||dt<=0)return;
  const profile=resolveWeaponModelGameplay(p.weapon,p.weaponModelId),speed=Math.hypot(p.vx,p.vy,p.vz);
  const aim=input.aimPoint;
  const activeWeapon=input.loadout.weaponIds[state.selected];
  if(profile.projectileGuidanceTurnRate>0&&input.guidanceEnabled===true&&!input.locked&&!input.rangedLocked&&input.health>0&&
    p.weapon===activeWeapon&&p.weaponModelId===islesWeaponModelIdV283(state,activeWeapon)&&
    aim&&finitePoint(aim)&&speed>0&&input.clear(origin,aim)&&input.clear(p,aim)){
    const dx=aim.x-p.x,dy=aim.y-p.y,dz=aim.z-p.z,range=Math.hypot(dx,dy,dz);
    if(range>2/PX){
      const direction=[p.vx/speed,p.vy/speed,p.vz/speed],target=[dx/range,dy/range,dz/range];
      const dot=Math.max(-1,Math.min(1,direction.reduce((sum,value,index)=>sum+value*target[index],0)));
      const angle=Math.acos(dot),turn=Math.min(angle,profile.projectileGuidanceTurnRate*dt);
      if(angle<=turn){[p.vx,p.vy,p.vz]=target.map(value=>value*speed);}
      else if(angle>1e-10){
        // The opposite direction has no unique arc. Use a stable perpendicular
        // axis without exceeding the same total angular-speed bound.
        let tangent=target.map((value,index)=>value-direction[index]*dot),length=Math.hypot(...tangent);
        if(length<1e-8){
          tangent=Math.abs(direction[1])<.9?[-direction[2],0,direction[0]]:[0,-direction[2],direction[1]];
          length=Math.hypot(...tangent);
        }
        const turned=direction.map((value,index)=>(value*Math.cos(turn)+tangent[index]/length*Math.sin(turn))*speed);
        [p.vx,p.vy,p.vz]=turned;
      }
    }
  }
  // Canvas Y points down; the Isles world Y points up. Gravity is converted once.
  p.vy-=profile.projectileGravityPx/PX*dt;
}
export function suspendIslesEquipmentV268(state: IslesEquipmentV268): void {
  state.chargeSeconds=0;state.chargeWeapon=null;state.healRemaining=0;
  state.melee=cancelHuntMeleeAttack(state.melee);
  if(state.weaponMechanics)state.weaponMechanics=interruptWeaponMechanics(state.weaponMechanics);
}
/** An incoming real hit asks the common defense windows; no healing after a fatal hit. */
export function mitigateIslesHitV268(state: IslesEquipmentV268,amount:number,attackerId?:string,context?:IslesIncomingHitV284): number {
  if (!(amount>0) || !Number.isFinite(amount)) return 0;
  state.healRemaining=0;
  if(isHuntMeleeDodgeInvulnerable(state.melee))return 0;
  if(canHuntMeleeParry(state.melee)){state.melee=consumeHuntMeleeParry(state.melee,attackerId);return amount*.15;}
  return mitigateIslesShieldHitV284(state,amount,context);
}
/** Mutates only a live session. It neither reads nor writes campaign/profile storage. */
export function stepIslesEquipmentV268(state:IslesEquipmentV268,input:IslesEquipmentInputV268):IslesEquipmentStepV268 {
  const out:IslesEquipmentStepV268={hits:[],groundBiomaskHitsV5:[],events:[],healed:0,noise:0,dodgeSpeed:0,lungeSpeed:0,fired:[],bounce:0,activations:[]};
  if(input.paused)return out;
  const dt=Number.isFinite(input.dt)?Math.max(0,Math.min(.05,input.dt)):0;
  stepModelBleeding(state,input,out,dt);
  state.time+=dt;
  const plasma=input.plasma??{plasmaHeat:34,plasmaCoolPerSecond:12,plasmaOverheat:100};
  state.heat=Math.max(0,state.heat-plasma.plasmaCoolPerSecond*dt);
  if(state.heat===0)state.overheated=false;
  for(const id of Object.keys(state.cooldowns) as WeaponId[])state.cooldowns[id]=Math.max(0,(state.cooldowns[id]??0)-dt);
  for(const id of Object.keys(state.gearCooldowns) as GearId[])state.gearCooldowns[id]=Math.max(0,(state.gearCooldowns[id]??0)-dt);
  for(const id of Object.keys(state.marks))if((state.marks[id]-=dt)<=0)delete state.marks[id];
  for(const id of Object.keys(state.restraints))if((state.restraints[id]-=dt)<=0)delete state.restraints[id];
  const locked=input.locked||input.health<=0;
  if(locked)suspendIslesEquipmentV268(state);
  state.stamina=Math.min(state.maxStamina,Math.max(0,state.stamina+(input.actor.running&&!locked?-12:16)*dt));
  if(input.switchWeapon&&!locked){state.selected=state.selected===0?1:0;state.chargeWeapon=null;state.chargeSeconds=0;out.events.push("weapon-switch");}
  const weapon=input.loadout.weaponIds[state.selected],origin={x:input.actor.x,y:input.actor.y+1.35,z:input.actor.z};
  const modelId=islesWeaponModelIdV283(state,weapon);
  if(state.weaponMechanics){
    if(input.switchWeapon&&!locked)state.weaponMechanics=interruptWeaponMechanics(state.weaponMechanics);
    const meleeProfile=state.melee.phase!=="idle"?state.melee.profile:null;
    const activeId=(meleeProfile?.weaponId as WeaponId|undefined)??weapon;
    const activeModel=meleeProfile?.modelId??islesWeaponModelIdV283(state,activeId);
    const totals=Object.fromEntries(Object.values(state.weaponMechanics.models).map(model=>
      [model.modelId,state.ammo[model.weaponId]??-1]));
    state.weaponMechanics=tickWeaponMechanics(selectWeaponMechanism(state.weaponMechanics,
      resolveWeaponModelGameplay(activeId,activeModel),state.ammo[activeId]??-1),dt,totals);
  }
  const ground=input.groundBiomaskV5;
  const groundKey=ground?`biomask-ground:${ground.world}:${ground.maskId}:${ground.ground.x}:${ground.ground.y}:${ground.ground.z}`:null;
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
    const id=islesMeleeWeaponForV283(state,weapon),attack=resolveIslesWeaponAttackV283(state,id);
    const meleeModel=islesWeaponModelIdV283(state,id);
    const riposte=id==="wristblades"&&state.melee.riposte&&input.targets.some(t=>t.id===state.melee.riposte!.targetId&&!t.dead)?state.melee.riposte:null;
    const cost=attack.staminaCost*(riposte?huntMeleeStaminaMultiplier("riposte"):1);
    const profile={weaponId:id,damage:attack.damage*state.armor.meleeDamageMultiplier,
      cooldownSeconds:attack.cooldownSeconds,reachPx:attack.meleeReachPx,maxTargetHits:attack.maxTargetHits,noiseLoudness:attack.noiseLoudness,noiseRadius:attack.noiseRadius,
      ...(meleeModel?{modelId:meleeModel,deploymentSeconds:weaponMeleeDeploymentSeconds(state.weaponMechanics,resolveWeaponModelGameplay(id,meleeModel))}:{})};
    if(state.stamina>=cost){const r=riposte?requestHuntMeleeRiposte(state.melee,profile,1,riposte.targetId):requestHuntMeleeAttack(state.melee,profile,1);
      let accepted=r.accepted;
      if(accepted&&meleeModel){const mechanism=requestWeaponMechanismFire(state.weaponMechanics,
        resolveWeaponModelGameplay(id,meleeModel),-1,0,true,{grounded:input.actor.grounded});
        state.weaponMechanics=mechanism.state;accepted=mechanism.accepted;
        if(!accepted)state.message=weaponMechanismMessage(mechanism.reason);}
      if(accepted){state.melee=r.state;state.stamina-=cost;out.events.push("slash");out.noise=Math.max(out.noise,attack.noiseRadius/PX);}}
    else state.message="Endurance insuffisante.";
  }
  state.melee=stepHuntMeleeCombat(state.melee,dt).state;
  out.lungeSpeed=busy?0:Math.abs(huntMeleeLungeVelocityV275(state.melee))/PX;
  const swing=currentHuntMeleeAttack(state.melee);
  if(swing&&state.melee.phase==="active"&&!locked){
    const id=state.melee.profile!.weaponId as WeaponId;
    const candidates:{id:string;point:IslesPointV268;distance:number;target?:IslesArsenalTargetV268;ground?:IslesGroundMaskContactV5}[]=
      input.targets.filter(t=>!t.dead&&distance(origin,{...t,y:t.y+1})<=swing.reachPx/PX+.5)
        .map(t=>({id:t.id,point:{...t,y:t.y+1},distance:distance(origin,{...t,y:t.y+1}),target:t}));
    const groundContact=groundKey?radialIslesGroundMaskV5(origin,swing.reachPx/PX,ground):null;
    if(groundContact&&groundKey)candidates.push({id:groundKey,point:groundContact.point,distance:groundContact.distance,ground:groundContact});
    // Earlier bodies consume the actual swing budget before a piece behind them.
    candidates.sort((a,b)=>a.distance-b.distance||Number(!!a.ground)-Number(!!b.ground));
    for(const candidate of candidates){const dx=candidate.point.x-origin.x,dz=candidate.point.z-origin.z,d=Math.hypot(dx,dz);
      if(d>.5&&(dx*fx+dz*fz)/d<.3||!input.clear(origin,candidate.point)||!canHuntMeleeHitTarget(state.melee,candidate.id))continue;
      state.melee=registerHuntMeleeTargetHit(state.melee,candidate.id);
      if(candidate.ground){out.groundBiomaskHitsV5.push({amount:swing.damage,weapon:id,kind:"melee",sourceId:`hunter:${id}`,contact:candidate.ground});continue;}
      const target=candidate.target!;
      if(swing.kind==="aerial")out.bounce=285/PX;
      const impactModel=state.melee.profile?.modelId;
      const c=impactModel?weaponModelImpactControl(id,impactModel):hunterWeaponImpactControl(id);
      const hit:IslesWeaponHitV268={targetId:target.id,amount:swing.isExecution?Math.max(swing.damage,target.health??0):swing.damage,weapon:id,weaponModelId:impactModel,
        contact:swing.kind==="throw"?"throw":"blade",melee:true,restrain:Math.max(c.restrainSeconds,swing.hitStunSeconds),pull:c.pullSpeedPx/PX,knockback:Math.max(swing.knockbackSpeed,impactModel?weaponModelImpactControl(id,impactModel).pushSpeedPx:0)/PX,verticalKnockback:-swing.verticalKnockbackSpeed/PX,hitStun:swing.hitStunSeconds,breaksGuard:swing.breaksGuard};
      if(state.modelProfiles&&state.pendingBleedContacts&&!swing.isThrow&&impactModel&&resolveWeaponModelGameplay(id,impactModel).bleeding){
        hit.bleedContactId=++state.sequence;state.pendingBleedContacts[hit.bleedContactId]={targetId:target.id,weaponId:id,modelId:impactModel};
      }
      out.hits.push(hit);
    }
  }
  const chargeable=(modelId?weaponModelChargeRatio(weapon,1,modelId):hunterWeaponChargeRatio(weapon,1))>0;
  const rangedBusy=busy||input.rangedLocked||state.melee.defensePhase!=="neutral";
  stepIslesWeaponActivationsV284(state,input,dt,out,!rangedBusy&&state.melee.phase==="idle");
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
      const a=resolveIslesWeaponAttackV283(state,weapon,state.chargeSeconds);
      const activationProfile=resolveWeaponModelGameplay(weapon,modelId);
      if(isIslesWeaponActivationV284(activationProfile)){
        const before=out.activations.length;
        activateIslesWeaponV284(state,input,activationProfile,a,out);
        if(out.activations.length>before&&(activationProfile.mechanism==="sonic"||activationProfile.mechanism==="targeting"))out.fired.push(weapon);
      }
      else if(a.projectileSpeedPx<=0){state.message="Cette arme se manie au corps à corps.";}
      else if(!modelId&&a.family==="energy"&&state.overheated){state.message="Le canon doit refroidir.";}
      else if(state.energy<a.energyCost||state.stamina<a.staminaCost||(state.ammo[weapon]??Infinity)<a.ammoCost){state.message="Énergie, endurance ou munitions insuffisantes.";}
      else{
        const mechanism=modelId?requestWeaponMechanismFire(state.weaponMechanics,resolveWeaponModelGameplay(weapon,modelId),
          state.ammo[weapon]??-1,a.chargeRatio,false,{grounded:input.actor.grounded}):null;
        if(mechanism)state.weaponMechanics=mechanism.state;
        if(mechanism&&!mechanism.accepted){state.message=weaponMechanismMessage(mechanism.reason);}
        else{
        state.energy-=a.energyCost;state.stamina-=a.staminaCost;if(a.ammoCost)state.ammo[weapon]=(state.ammo[weapon]??0)-a.ammoCost;
        state.cooldowns[weapon]=a.cooldownSeconds;const speed=a.projectileSpeedPx/PX;
        const aim=input.aimPoint&&finitePoint(input.aimPoint)&&input.clear(origin,input.aimPoint)?input.aimPoint:undefined,aimDistance=aim?distance(origin,aim):0;
        const direction=aim&&aimDistance>.01?{x:(aim.x-origin.x)/aimDistance,y:(aim.y-origin.y)/aimDistance,z:(aim.z-origin.z)/aimDistance}:{x:fx,y:0,z:fz};
        state.projectiles.push({...origin,id:++state.sequence,weapon,vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,travelled:0,remaining:a.rangePx/a.projectileSpeedPx+2,
          attack:a,hit:[],returning:false,dropped:false,...(modelId?{weaponModelId:modelId,modelId}:{})});
        out.fired.push(weapon);out.events.push(a.family==="energy"?"plasma":"slash");
        if(!modelId&&a.family==="energy"){state.heat+=plasma.plasmaHeat*(1+a.chargeRatio*.5);state.overheated=state.heat>=plasma.plasmaOverheat;}
        out.noise=Math.max(out.noise,a.noiseRadius/PX);state.message=!modelId&&state.overheated?"Le canon plasma surchauffe.":"";
        }
      }
    }
    state.chargeSeconds=0;state.chargeWeapon=null;
  }
  if(input.gear!==undefined&&!rangedBusy){
    const id=input.loadout.gearIds[input.gear],g=state.gearStats[id];
    const wolfTool=id==="wolf-trace-syringe"||id==="wolf-cleaner";
    // Lot AD: Wolf's tools act on what the scene found at contact (islesWolfToolsV1). A scene that says nothing of tracks and
    // bodies (`wolf` absent) keeps the former answer, and the charge.
    if(wolfTool&&!input.wolf)state.message="Cet outil de Wolf demande un prélèvement ou un traitement de traces ; son usage n’est pas encore disponible dans les Îles. Charge conservée.";
    else if((state.charges[id]??0)<=0)state.message="Aucune charge disponible.";
    else if((state.gearCooldowns[id]??0)>0)state.message="Équipement en récupération.";
    else if(wolfTool){
      const wolf=input.wolf!,sample=id==="wolf-trace-syringe"?wolf.sample:null,clean=id==="wolf-cleaner"?wolf.clean:null;
      if(id==="wolf-trace-syringe"&&!sample)state.message=WOLF.text.noTrace;
      else if(id==="wolf-cleaner"&&(!clean||"blocked" in clean))state.message=clean?WOLF.text.trophyFirst:WOLF.text.noBody;
      else{
        state.charges[id]!--;state.gearCooldowns[id]=g.cooldownSeconds;
        out.wolf=sample?{sampled:sample}:{cleaned:clean as {id:string}};
        out.noise=Math.max(out.noise,sample?WOLF.sample.noiseMeters:WOLF.clean.noiseMeters);
        out.events.push(sample?"scan":"objective");state.message="";
        (out.acceptedGear??=[]).push(id);
      }
    }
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
        if(target){state.restraints[target.id]=g.durationSeconds;out.hits.push({targetId:target.id,amount:0,weapon:id,contact:"projectile",melee:false,restrain:g.durationSeconds,pull:0});}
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
        out.hits.push({targetId:t.id,amount:0,weapon:"snare",contact:"status",melee:false,restrain:definition.durationSeconds,pull:0});out.events.push("snare");}
    }
  }
  state.gadgets=state.gadgets.filter(g=>g.remaining>0);
  const keep:IslesProjectileV268[]=[];
  const drop=(p:IslesProjectileV268)=>{
    const ground=input.groundHeight?.(p.x,p.z);
    p.dropped=true;p.returning=false;p.vx=0;p.vy=0;p.vz=0;
    p.y=ground!==undefined&&Number.isFinite(ground)?ground+.1:Math.min(p.y,input.actor.y+.1);p.remaining=120;
  };
  const recover=(p:IslesProjectileV268)=>{
    const capacity=p.weaponModelId?weaponModelAmmunitionCapacity(p.weapon,p.weaponModelId,state.weapons[p.weapon].ammo)
      :state.weapons[p.weapon].ammo;
    if(capacity!==null&&p.attack.ammoCost>0){
      state.ammo[p.weapon]=Math.min(capacity,(state.ammo[p.weapon]??0)+p.attack.ammoCost);
      out.events.push("weapon-switch");
    }
  };
  for(const p of state.projectiles){
    p.remaining-=dt;
    if(p.dropped){
      if(p.remaining<=0)continue;
      if(!locked&&distance(p,input.actor)<1.6&&input.clear({...p,y:p.y+.25},origin))recover(p);
      else keep.push(p);
      continue;
    }
    if(p.remaining<=0){
      if(p.attack.recovery==="return"&&!p.returning){p.returning=true;p.remaining=8;keep.push(p);}
      else if(p.attack.recovery!=="none"){drop(p);keep.push(p);}
      continue;
    }
    if(p.returning){const d=distance(p,origin);if(d<1.4+p.attack.projectileSpeedPx/PX*dt){
      if(!locked&&input.clear(p,origin)){recover(p);state.cooldowns[p.weapon]=0;}
      else{drop(p);keep.push(p);}continue;}
      const v=p.attack.projectileSpeedPx/PX;p.vx=(origin.x-p.x)/d*v;p.vy=(origin.y-p.y)/d*v;p.vz=(origin.z-p.z)/d*v;}
    if(p.weapon==="smart-disc"&&!p.returning&&input.fireHeld){
      const guidance=stepSmartDiscFlight({x:p.x,y:p.z,velocityX:p.vx,velocityY:p.vz,outboundSeconds:10,returning:false},
        {deltaSeconds:dt,hunterPosition:{x:origin.x,y:origin.z},speedPxPerSecond:p.attack.projectileSpeedPx/PX,catchRadius:1.4,
          steeringAngle:Math.atan2(fz,fx)});
      p.vx=guidance.state.velocityX;p.vz=guidance.state.velocityY;
    }
    stepModelFlightV283(p,dt,origin,input,state);
    const previous={x:p.x,y:p.y,z:p.z},next={x:p.x+p.vx*dt,y:p.y+p.vy*dt,z:p.z+p.vz*dt};
    const travelled=distance(previous,next),rangeLeft=Math.max(0,p.attack.rangePx/PX-p.travelled);
    const rangeTime=!p.returning&&travelled>0?Math.min(1,rangeLeft/travelled):1;
    const endpoint={x:previous.x+(next.x-previous.x)*rangeTime,y:previous.y+(next.y-previous.y)*rangeTime,z:previous.z+(next.z-previous.z)*rangeTime};
    const blocked=!input.clear(previous,endpoint);
    if(p.returning&&blocked){drop(p);keep.push(p);continue;}
    let stoppedAt=endpoint;
    if(blocked){
      // clear(from,prefix) is monotone for the host's whole-column terrain ray.
      // Preserve the last traversable point, not the start of the physics step,
      // when a penetrating/recoverable weapon hits a mask before a later wall.
      let clearTime=0,solidTime=1;
      for(let i=0;i<20;i++){const t=(clearTime+solidTime)/2,point={x:previous.x+(endpoint.x-previous.x)*t,y:previous.y+(endpoint.y-previous.y)*t,z:previous.z+(endpoint.z-previous.z)*t};
        if(input.clear(previous,point))clearTime=t;else solidTime=t;}
      stoppedAt={x:previous.x+(endpoint.x-previous.x)*clearTime,y:previous.y+(endpoint.y-previous.y)*clearTime,z:previous.z+(endpoint.z-previous.z)*clearTime};
    }
    p.travelled+=distance(previous,stoppedAt);Object.assign(p,stoppedAt);
    if(!p.returning){
      const candidates:{id:string;time:number;target?:IslesArsenalTargetV268;ground?:IslesGroundMaskContactV5}[]=[];
      for(const target of input.targets){
        if(target.dead||p.hit.includes(target.id))continue;
        const time=segmentEntryV283({...target,y:target.y+1},previous,endpoint,(target.radius??.55)+p.attack.projectileRadius/PX);
        if(time!==null)candidates.push({id:target.id,time,target});
      }
      const groundContact=groundKey&&!p.hit.includes(groundKey)?sweepIslesGroundMaskV5(previous,endpoint,p.attack.projectileRadius/PX,ground):null;
      if(groundContact&&groundKey)candidates.push({id:groundKey,time:groundContact.time,ground:groundContact});
      candidates.sort((a,b)=>Math.abs(a.time-b.time)>1e-9?a.time-b.time:Number(!!a.ground)-Number(!!b.ground)||a.id.localeCompare(b.id));
      for(const candidate of candidates){
        if(p.hit.includes(candidate.id)||p.hit.length>=p.attack.maxTargetHits)continue;
        const impact={x:previous.x+(endpoint.x-previous.x)*candidate.time,y:previous.y+(endpoint.y-previous.y)*candidate.time,z:previous.z+(endpoint.z-previous.z)*candidate.time};
        // Terrain/cover owns the ray before the first candidate, even when the
        // end of this fixed step is past the obstacle. A body owns equal times.
        if(!input.clear(previous,impact))break;
        if(candidate.ground&&!input.clear(impact,candidate.ground.point))continue;
        p.hit.push(candidate.id);
        if(candidate.ground)out.groundBiomaskHitsV5.push({amount:p.attack.damage,weapon:p.weapon,kind:"projectile",sourceId:`arsenal:${p.id}`,contact:candidate.ground});
        else{const c=p.weaponModelId?weaponModelImpactControl(p.weapon,p.weaponModelId):hunterWeaponImpactControl(p.weapon);
          out.hits.push({targetId:candidate.id,amount:p.attack.damage,weapon:p.weapon,weaponModelId:p.weaponModelId,
            contact:p.attack.family==="thrown"?"throw":"projectile",melee:false,restrain:c.restrainSeconds,pull:c.pullSpeedPx/PX,
            ...(p.weaponModelId?{knockback:weaponModelImpactControl(p.weapon,p.weaponModelId).pushSpeedPx/PX}:{})});}
        if(p.attack.splashRadius>0){
          const radius=p.attack.splashRadius/PX;
          for(const other of input.targets){const d=distance({...other,y:other.y+1},impact);
            if(other.dead||p.hit.includes(other.id)||d>=radius||!input.clear(impact,{...other,y:other.y+1}))continue;
            p.hit.push(other.id);out.hits.push({targetId:other.id,amount:p.attack.damage*.45*(1-d/radius),weapon:p.weapon,weaponModelId:p.weaponModelId,
              contact:p.attack.family==="thrown"?"throw":"projectile",melee:false,restrain:0,pull:0});}
          const blast=groundKey&&!p.hit.includes(groundKey)?radialIslesGroundMaskV5(impact,radius,ground):null;
          if(blast&&groundKey&&blast.distance<radius&&input.clear(impact,blast.point)){
            p.hit.push(groundKey);out.groundBiomaskHitsV5.push({amount:p.attack.damage*.45*(1-blast.distance/radius),weapon:p.weapon,kind:"splash",sourceId:`arsenal:${p.id}`,contact:blast});}
        }
        if(p.hit.length>=p.attack.maxTargetHits){Object.assign(p,impact);break;}
      }
    }
    const ended=blocked||p.travelled>=p.attack.rangePx/PX||p.hit.length>=p.attack.maxTargetHits||p.remaining<=0;
    if(ended&&!p.returning){
      if(p.attack.recovery==="return"){p.returning=true;p.remaining=8;}
      else if(p.attack.recovery==="pickup"){drop(p);}
      else continue;
    }
    if(p.remaining>0)keep.push(p);
  }
  state.projectiles=keep;
  for(const hit of out.hits)if(hit.restrain>0)state.restraints[hit.targetId]=Math.max(state.restraints[hit.targetId]??0,hit.restrain);
  if(out.hits.some(hit=>hit.amount>0))out.events.push("hit");
  return out;
}
