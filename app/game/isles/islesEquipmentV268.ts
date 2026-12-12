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
import { radialIslesGroundMaskV5, sweepIslesGroundMaskV5,
  type IslesGroundMaskContactV5, type IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";

/** Authored conversion, not a canonical measurement. 40 side-view pixels are one metre. */
export const ISLES_HUNT_PIXELS_PER_METRE_V268 = 40;
export interface IslesPointV268 { x: number; y: number; z: number }
export interface IslesArsenalTargetV268 extends IslesPointV268 { id: string; radius?: number; dead?: boolean; armed?: boolean; health?:number }
export interface IslesWeaponHitV268 { targetId: string; amount: number; weapon: WeaponId | "netgun" | "snare"; melee: boolean; restrain: number; pull: number; knockback?:number; verticalKnockback?:number; hitStun?:number; breaksGuard?:boolean; source?:"hunter"|"hound"|"companion" }
export interface IslesProjectileV268 extends IslesPointV268 {
  id: number; weapon: WeaponId; vx: number; vy: number; vz: number; travelled: number; remaining: number;
  attack: ResolvedHunterWeaponAttack; hit: string[]; returning: boolean; dropped: boolean;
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
}
export interface IslesEquipmentInputV268 {
  dt: number; actor: IslesPointV268 & {facing: number; grounded: boolean; running?: boolean}; loadout: Loadout;
  targets: readonly IslesArsenalTargetV268[]; clear: (a: IslesPointV268, b: IslesPointV268) => boolean;
  groundBiomaskV5?: IslesGroundMaskSurfaceV5 | null;
  melee?: boolean; firePressed?: boolean; fireHeld?: boolean; switchWeapon?: boolean; gear?: 0 | 1;
  heal?: boolean; parry?: boolean; dodge?: boolean; paused?: boolean; locked?: boolean; health: number; maxHealth: number;
  moving?: boolean; rangedLocked?: boolean; aimPoint?:IslesPointV268;
  plasma?: {plasmaHeat:number;plasmaCoolPerSecond:number;plasmaOverheat:number};
}
export interface IslesEquipmentStepV268 {
  hits: IslesWeaponHitV268[]; events: ("slash" | "plasma" | "netgun" | "snare" | "scan" | "weapon-switch" | "medicomp" | "hit" | "objective")[];
  groundBiomaskHitsV5: { amount: number; weapon: WeaponId; kind: "projectile" | "splash" | "melee"; sourceId: string; contact: IslesGroundMaskContactV5 }[];
  healed: number; noise: number; dodgeSpeed: number; fired: WeaponId[]; bounce:number;
}
const PX = ISLES_HUNT_PIXELS_PER_METRE_V268;
const distance = (a: IslesPointV268, b: IslesPointV268) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function createIslesEquipmentV268(loadout: Loadout,options:{upgrades?:Pick<PlayerInventory,"weaponUpgrades"|"armorUpgrades"|"gearUpgrades">;difficultyId?:DifficultyId}={}): IslesEquipmentV268 {
  const armor = effectiveArmorStats(loadout.armorId,options.upgrades?.armorUpgrades[loadout.armorId]??0);
  const weapons=Object.fromEntries(WEAPONS.map(w=>[w.id,effectiveWeaponStats(w.id,options.upgrades?.weaponUpgrades[w.id]??0)])) as Record<WeaponId,EffectiveWeaponStats>;
  const gearStats=Object.fromEntries((["netgun","snare","motion-sensor","audio-decoy"] as const).map(id=>[id,effectiveGearStats(id,options.upgrades?.gearUpgrades[id]??0,options.difficultyId??"hunter")])) as Record<GearId,EffectiveGearStats>;
  return {time:0,sequence:0,selected:0,stamina:armor.maxStamina,maxStamina:armor.maxStamina,energy:armor.maxEnergy,maxEnergy:armor.maxEnergy,
    cooldowns:{},ammo:Object.fromEntries(Object.values(weapons).filter(w=>w.ammo!==null).map(w=>[w.id,w.ammo!])),
    charges:Object.fromEntries(loadout.gearIds.map(id=>[id,gearStats[id].maxCharges])),medicomps:armor.medicompCharges,healRemaining:0,
    chargeSeconds:0,chargeWeapon:null,melee:createHuntMeleeState(),projectiles:[],gadgets:[],marks:{},restraints:{},message:"",heat:0,overheated:false,
    armor,weapons,gearStats,gearCooldowns:{}};
}
function attackFor(state:IslesEquipmentV268,weapon: WeaponId, seconds=0): ResolvedHunterWeaponAttack {
  return resolveHunterWeaponAttack(weapon,state.weapons[weapon],seconds);
}
function segmentSphereTime(p: IslesPointV268,a: IslesPointV268,b: IslesPointV268,radius:number):number|null {
  const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},v={x:a.x-p.x,y:a.y-p.y,z:a.z-p.z};
  const aa=d.x*d.x+d.y*d.y+d.z*d.z,bb=2*(v.x*d.x+v.y*d.y+v.z*d.z),cc=v.x*v.x+v.y*v.y+v.z*v.z-radius*radius;
  if(cc<=0)return 0;if(aa<=1e-12)return null;
  const discriminant=bb*bb-4*aa*cc;if(discriminant<0)return null;
  const t=(-bb-Math.sqrt(discriminant))/(2*aa);return t>=0&&t<=1?t:null;
}
export function suspendIslesEquipmentV268(state: IslesEquipmentV268): void {
  state.chargeSeconds=0;state.chargeWeapon=null;state.healRemaining=0;
  state.melee=cancelHuntMeleeAttack(state.melee);
}
/** An incoming real hit asks the common defense windows; no healing after a fatal hit. */
export function mitigateIslesHitV268(state: IslesEquipmentV268,amount:number,attackerId?:string): number {
  if (!(amount>0) || !Number.isFinite(amount)) return 0;
  state.healRemaining=0;
  if(isHuntMeleeDodgeInvulnerable(state.melee))return 0;
  if(canHuntMeleeParry(state.melee)){state.melee=consumeHuntMeleeParry(state.melee,attackerId);return amount*.15;}
  return amount;
}
/** Mutates only a live session. It neither reads nor writes campaign/profile storage. */
export function stepIslesEquipmentV268(state:IslesEquipmentV268,input:IslesEquipmentInputV268):IslesEquipmentStepV268 {
  const out:IslesEquipmentStepV268={hits:[],groundBiomaskHitsV5:[],events:[],healed:0,noise:0,dodgeSpeed:0,fired:[],bounce:0};
  if(input.paused)return out;
  const dt=Number.isFinite(input.dt)?Math.max(0,Math.min(.05,input.dt)):0;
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
    const id=hunterMeleeWeaponFor(weapon,state.ammo[weapon]??Infinity),attack=attackFor(state,id);
    const riposte=id==="wristblades"&&state.melee.riposte&&input.targets.some(t=>t.id===state.melee.riposte!.targetId&&!t.dead)?state.melee.riposte:null;
    const cost=state.weapons[id].staminaCost*(riposte?huntMeleeStaminaMultiplier("riposte"):1);
    const profile={weaponId:id,damage:attack.damage*state.armor.meleeDamageMultiplier,
      cooldownSeconds:attack.cooldownSeconds,reachPx:attack.meleeReachPx,maxTargetHits:attack.maxTargetHits,noiseLoudness:attack.noiseLoudness,noiseRadius:attack.noiseRadius};
    if(state.stamina>=cost){const r=riposte?requestHuntMeleeRiposte(state.melee,profile,1,riposte.targetId):requestHuntMeleeAttack(state.melee,profile,1);
      state.melee=r.state;if(r.accepted){state.stamina-=cost;out.events.push("slash");out.noise=Math.max(out.noise,attack.noiseRadius/PX);}}
    else state.message="Endurance insuffisante.";
  }
  state.melee=stepHuntMeleeCombat(state.melee,dt).state;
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
      const c=hunterWeaponImpactControl(id);
      out.hits.push({targetId:target.id,amount:swing.isExecution?Math.max(swing.damage,target.health??0):swing.damage,weapon:id,melee:true,restrain:Math.max(c.restrainSeconds,swing.hitStunSeconds),pull:c.pullSpeedPx/PX,knockback:swing.knockbackSpeed/PX,verticalKnockback:-swing.verticalKnockbackSpeed/PX,hitStun:swing.hitStunSeconds,breaksGuard:swing.breaksGuard});
    }
  }
  const chargeable=hunterWeaponChargeRatio(weapon,1)>0;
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
      if(a.projectileSpeedPx<=0){state.message="Cette arme se manie au corps à corps.";}
      else if(a.family==="energy"&&state.overheated){state.message="Le canon doit refroidir.";}
      else if(state.energy<a.energyCost||state.stamina<a.staminaCost||(state.ammo[weapon]??Infinity)<a.ammoCost){state.message="Énergie, endurance ou munitions insuffisantes.";}
      else{
        state.energy-=a.energyCost;state.stamina-=a.staminaCost;if(a.ammoCost)state.ammo[weapon]=(state.ammo[weapon]??0)-a.ammoCost;
        state.cooldowns[weapon]=a.cooldownSeconds;const speed=a.projectileSpeedPx/PX;
        const aim=input.aimPoint,aimDistance=aim?distance(origin,aim):0;
        const direction=aim&&aimDistance>.01?{x:(aim.x-origin.x)/aimDistance,y:(aim.y-origin.y)/aimDistance,z:(aim.z-origin.z)/aimDistance}:{x:fx,y:0,z:fz};
        state.projectiles.push({...origin,id:++state.sequence,weapon,vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,travelled:0,remaining:a.rangePx/a.projectileSpeedPx+2,
          attack:a,hit:[],returning:false,dropped:false});
        out.fired.push(weapon);out.events.push(a.family==="energy"?"plasma":"slash");
        if(a.family==="energy"){state.heat+=plasma.plasmaHeat*(1+a.chargeRatio*.5);state.overheated=state.heat>=plasma.plasmaOverheat;}
        out.noise=Math.max(out.noise,a.noiseRadius/PX);state.message=state.overheated?"Le canon plasma surchauffe.":"";
      }
    }
    state.chargeSeconds=0;state.chargeWeapon=null;
  }
  if(input.gear!==undefined&&!rangedBusy){
    const id=input.loadout.gearIds[input.gear],g=state.gearStats[id];
    if((state.charges[id]??0)<=0)state.message="Aucune charge disponible.";
    else if((state.gearCooldowns[id]??0)>0)state.message="Équipement en récupération.";
    else{
      state.charges[id]!--;state.gearCooldowns[id]=g.cooldownSeconds;
      if(id==="netgun"){
        const target=input.targets.filter(t=>!t.dead&&distance(origin,{...t,y:t.y+1})<=g.rangePx/PX&&input.clear(origin,{...t,y:t.y+1}))
          .filter(t=>{const d=Math.hypot(t.x-origin.x,t.z-origin.z);return d<.5||((t.x-origin.x)*fx+(t.z-origin.z)*fz)/d>.8;})
          .sort((a,b)=>distance(origin,a)-distance(origin,b))[0];
        if(target){state.restraints[target.id]=g.durationSeconds;out.hits.push({targetId:target.id,amount:0,weapon:id,melee:false,restrain:g.durationSeconds,pull:0});}
        out.events.push("netgun");
      }else{
        state.gadgets.push({...input.actor,id:++state.sequence,gear:id,remaining:g.durationSeconds,triggered:false});
        out.events.push(id==="snare"?"snare":id==="motion-sensor"?"scan":"objective");
      }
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
    const previous={x:p.x,y:p.y,z:p.z},next={x:p.x+p.vx*dt,y:p.y+p.vy*dt,z:p.z+p.vz*dt};
    const travelled=distance(previous,next),rangeLeft=Math.max(0,p.attack.rangePx/PX-p.travelled);
    const rangeTime=!p.returning&&travelled>0?Math.min(1,rangeLeft/travelled):1;
    const endpoint={x:previous.x+(next.x-previous.x)*rangeTime,y:previous.y+(next.y-previous.y)*rangeTime,z:previous.z+(next.z-previous.z)*rangeTime};
    const blocked=!p.returning&&!input.clear(previous,endpoint);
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
        const time=segmentSphereTime({...target,y:target.y+1},previous,endpoint,(target.radius??.55)+p.attack.projectileRadius/PX);
        if(time!==null)candidates.push({id:target.id,time,target});
      }
      const groundContact=groundKey&&!p.hit.includes(groundKey)?sweepIslesGroundMaskV5(previous,endpoint,p.attack.projectileRadius/PX,ground):null;
      if(groundContact&&groundKey)candidates.push({id:groundKey,time:groundContact.time,ground:groundContact});
      candidates.sort((a,b)=>Math.abs(a.time-b.time)>1e-9?a.time-b.time:Number(!!a.ground)-Number(!!b.ground));
      for(const candidate of candidates){
        if(p.hit.includes(candidate.id)||p.hit.length>=p.attack.maxTargetHits)continue;
        const impact={x:previous.x+(endpoint.x-previous.x)*candidate.time,y:previous.y+(endpoint.y-previous.y)*candidate.time,z:previous.z+(endpoint.z-previous.z)*candidate.time};
        // Terrain/cover owns the ray before the first candidate, even when the
        // end of this fixed step is past the obstacle. A body owns equal times.
        if(!input.clear(previous,impact))break;
        if(candidate.ground&&!input.clear(impact,candidate.ground.point))continue;
        p.hit.push(candidate.id);
        if(candidate.ground)out.groundBiomaskHitsV5.push({amount:p.attack.damage,weapon:p.weapon,kind:"projectile",sourceId:`arsenal:${p.id}`,contact:candidate.ground});
        else{const c=hunterWeaponImpactControl(p.weapon);
          out.hits.push({targetId:candidate.id,amount:p.attack.damage,weapon:p.weapon,melee:false,restrain:c.restrainSeconds,pull:c.pullSpeedPx/PX});}
        if(p.attack.splashRadius>0){
          const radius=p.attack.splashRadius/PX;
          for(const other of input.targets){const d=distance({...other,y:other.y+1},impact);
            if(other.dead||p.hit.includes(other.id)||d>=radius||!input.clear(impact,{...other,y:other.y+1}))continue;
            p.hit.push(other.id);out.hits.push({targetId:other.id,amount:p.attack.damage*.45*(1-d/radius),weapon:p.weapon,melee:false,restrain:0,pull:0});}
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
      else if(p.attack.recovery==="pickup"){p.dropped=true;p.y=Math.min(p.y,input.actor.y+.1);p.remaining=120;}
      else continue;
    }
    if(p.remaining>0)keep.push(p);
  }
  state.projectiles=keep;
  for(const hit of out.hits)if(hit.restrain>0)state.restraints[hit.targetId]=Math.max(state.restraints[hit.targetId]??0,hit.restrain);
  if(out.hits.some(hit=>hit.amount>0))out.events.push("hit");
  return out;
}
