/** Session-local support actions. Shared models own costs, heat and durations;
 * Isles owns three-dimensional flight, contacts and observed positions. */
import type {WeaponId} from "../types";
import type {ResolvedHunterWeaponAttack} from "../systems/huntSystems";
import {requestWeaponMechanismFire,resolveWeaponShieldBlock,weaponMechanismMessage,weaponSonicConeContains,
  type WeaponModelGameplay} from "../systems/weaponModelGameplay";
import {createHuntScoutV1,HUNT_SCOUT_PROFILES_V1,isHuntScoutKindV1,
  type HuntScoutKindV1,type HuntScoutPhaseV1} from "../systems/huntScoutV1";
import type {IslesEquipmentV268,IslesEquipmentInputV268,IslesEquipmentStepV268,IslesPointV268} from "./islesEquipmentV268";

const PX=40;
export const ISLES_WEAPON_ACTIVATIONS_V284=Object.freeze({targetingObservationSeconds:4,maximumObservations:32,
  shieldSeconds:1.4,stabilizerSeconds:8,maximumStepSeconds:.05});
export type IslesWeaponActivationKindV284="sonic"|"targeting"|"shield"|"stabilizer"|"recon";
export interface IslesWeaponActivationV284 {
  kind:IslesWeaponActivationKindV284; weapon:WeaponId; modelId:string; origin:IslesPointV268;
  radius:number; targetIds:string[]; duration:number;
  action:"activate"|"pulse"|"recall"|"returned"|"landed"|"spent"|"damaged";
}
export interface IslesObservedTargetV284 extends IslesPointV268 {
  targetId:string; modelId:string; kind:"targeting"|"recon"; remaining:number;
}
export interface IslesReconStateV284 extends IslesPointV268 {
  modelId:HuntScoutKindV1; phase:HuntScoutPhaseV1; resource:number; health:number; charges:number;
  deploymentSerial:number; cloaked:boolean; velocity:IslesPointV268; goal:IslesPointV268;
  patrolCenter:IslesPointV268|null; patrolSide:-1|1; pulseRemainingSeconds:number; pulseVisualSeconds:number;
  linkLostSeconds:number; blockedSeconds:number;
}
export type IslesReconCommandV284="recall"|"hold"|"follow"|"recover"
  |{type:"scout"|"patrol";point:IslesPointV268};
export interface IslesWeaponActivationStateV284 {
  observations:Record<string,IslesObservedTargetV284>;
  drones:Partial<Record<HuntScoutKindV1,IslesReconStateV284>>;
  /** Immediate impact receipt. A caller may present it once by its sequence. */
  shieldImpact?:{sequence:number;origin:IslesPointV268;absorbed:number;overloaded:boolean};
}
export interface IslesIncomingHitV284 {actor:IslesPointV268&{facing:number};attacker:IslesPointV268}
const point=(p:IslesPointV268):IslesPointV268=>({x:p.x,y:p.y,z:p.z});
const finitePoint=(p:IslesPointV268)=>[p.x,p.y,p.z].every(value=>Number.isFinite(value)&&Math.abs(value)<=1e7/PX);
const distance=(a:IslesPointV268,b:IslesPointV268)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const owner=(input:IslesEquipmentInputV268):IslesPointV268=>({x:input.actor.x,y:input.actor.y+1.35,z:input.actor.z});
const livePhase=(phase:HuntScoutPhaseV1)=>["deploying","following","holding","scouting","patrolling","returning"].includes(phase);
const readableId=(id:string)=>typeof id==="string"&&id.length>0&&id.length<=160&&!/[\u0000-\u001f]/.test(id)&&!["__proto__","constructor","prototype"].includes(id);
const stateFor=(state:IslesEquipmentV268)=>state.activationsV284??(state.activationsV284={observations:{},drones:{}});
const visible=(input:IslesEquipmentInputV268,a:IslesPointV268,b:IslesPointV268)=>input.clear(a,b)&&(!input.visible||input.visible(a,b));

export function isIslesWeaponActivationV284(profile:WeaponModelGameplay):boolean {
  return ["sonic","targeting","shield","stabilizer","recon"].includes(profile.mechanism);
}
/** Returned objects are copies; rendering never receives a live target pointer. */
export function islesObservedTargetsV284(state:IslesEquipmentV268):ReadonlyArray<Readonly<IslesObservedTargetV284>> {
  return Object.values(state.activationsV284?.observations??{}).map(mark=>({...mark}));
}
export function islesReconStateV284(state:IslesEquipmentV268):Readonly<IslesReconStateV284>|null {
  const model=state.modelIds?.["recon-drone"],drone=model&&isHuntScoutKindV1(model)?state.activationsV284?.drones[model]:undefined;
  return drone?{...drone,velocity:point(drone.velocity),goal:point(drone.goal),patrolCenter:drone.patrolCenter?point(drone.patrolCenter):null}:null;
}
export function islesWeaponAssistanceV284(state:IslesEquipmentV268):{acquisitionMultiplier:number;recoilMultiplier:number;remainingSeconds:number} {
  const remaining=state.weaponMechanics?.stabilizerRemainingSeconds??0;
  return {acquisitionMultiplier:remaining>0?1.4:1,recoilMultiplier:remaining>0?.5:1,remainingSeconds:remaining};
}
function pulse(out:IslesEquipmentStepV268,kind:IslesWeaponActivationKindV284,modelId:string,origin:IslesPointV268,
  radius:number,targetIds:string[]=[],duration=.3,action:IslesWeaponActivationV284["action"]="activate"):void {
  const weapon:WeaponId=kind==="shield"?"wrist-shield":kind==="stabilizer"?"articulated-arm":kind==="recon"?"recon-drone":"wrist-gauntlet";
  out.activations.push({kind,weapon,modelId,origin:point(origin),radius,targetIds:[...targetIds],duration,action});
}
function observe(state:IslesEquipmentV268,modelId:string,kind:"targeting"|"recon",targetId:string,position:IslesPointV268,remaining:number):void {
  if(!readableId(targetId)||!finitePoint(position))return;
  const observations=stateFor(state).observations;
  // Several real observers can mark the same target. Keep a last-observed
  // position for the longest surviving mark, rather than letting an expired
  // shorter observation fall back to a live, hidden actor coordinate.
  const lifetime=Math.max(state.marks[targetId]??0,remaining);
  observations[targetId]={...point(position),targetId,modelId,kind,remaining:lifetime};
  state.marks[targetId]=lifetime;
  const ordered=Object.values(observations).sort((a,b)=>b.remaining-a.remaining||a.targetId.localeCompare(b.targetId));
  for(const old of ordered.slice(ISLES_WEAPON_ACTIVATIONS_V284.maximumObservations)){
    delete observations[old.targetId];delete state.marks[old.targetId];
  }
}
function forwardGoal(input:IslesEquipmentInputV268):IslesPointV268 {
  const anchor=owner(input);
  return {x:anchor.x+Math.sin(input.actor.facing)*125/PX,y:anchor.y+72/PX,z:anchor.z+Math.cos(input.actor.facing)*125/PX};
}
/** A radius is checked against the real 3D segment callback. No synthetic
 * top-down floor or empty pathfinding world can let a scout cross a column. */
function clearFlight(input:IslesEquipmentInputV268,from:IslesPointV268,to:IslesPointV268,radius:number):boolean {
  if(!finitePoint(from)||!finitePoint(to))return false;
  const offsets=[{x:0,y:0,z:0},{x:radius,y:0,z:0},{x:-radius,y:0,z:0},{x:0,y:radius,z:0},
    {x:0,y:-radius,z:0},{x:0,y:0,z:radius},{x:0,y:0,z:-radius}];
  return offsets.every(offset=>input.clear({x:from.x+offset.x,y:from.y+offset.y,z:from.z+offset.z},
    {x:to.x+offset.x,y:to.y+offset.y,z:to.z+offset.z}));
}
function newScout(model:HuntScoutKindV1,input:IslesEquipmentInputV268):IslesReconStateV284 {
  const anchor=owner(input),native=createHuntScoutV1(model,{x:anchor.x*PX,y:anchor.z*PX,facing:1});
  return {...anchor,modelId:model,phase:native.phase,resource:native.resource,health:native.health,charges:native.charges,
    deploymentSerial:0,cloaked:false,velocity:{x:0,y:0,z:0},goal:point(anchor),patrolCenter:null,patrolSide:1,
    pulseRemainingSeconds:0,pulseVisualSeconds:0,linkLostSeconds:0,blockedSeconds:0};
}
function linked(drone:IslesReconStateV284,input:IslesEquipmentInputV268):boolean {
  const profile=HUNT_SCOUT_PROFILES_V1[drone.modelId];
  return input.health>0&&!input.locked&&(!profile.technology||input.maskWorn===true&&!input.jammed)&&
    distance(drone,owner(input))<=profile.linkRange/PX;
}
function setPhase(drone:IslesReconStateV284,phase:HuntScoutPhaseV1):void {
  if(drone.phase!==phase){drone.phase=phase;drone.blockedSeconds=0;}
  if(!livePhase(phase)||phase==="deploying")drone.cloaked=false;
}
function reject(state:IslesEquipmentV268,message:string):void {state.message=message;}

/** Called before any debit. Accepted activations use the same common mechanism
 * request as the native hunt; support families never become zero-speed bullets. */
export function activateIslesWeaponV284(state:IslesEquipmentV268,input:IslesEquipmentInputV268,
  profile:WeaponModelGameplay,attack:ResolvedHunterWeaponAttack,out:IslesEquipmentStepV268):void {
  const kind=profile.mechanism as IslesWeaponActivationKindV284,anchor=owner(input);
  if(!isIslesWeaponActivationV284(profile)||input.paused||input.locked||input.rangedLocked||input.health<=0||
    state.melee.phase!=="idle"||state.melee.defensePhase!=="neutral"||!finitePoint(anchor)||!Number.isFinite(input.actor.facing))return;
  if(profile.requiresGrounded&&!input.actor.grounded){reject(state,weaponMechanismMessage("grounded-required"));return;}
  if(input.jammed&&attack.energyCost>0){reject(state,"Équipement énergétique brouillé.");return;}
  if(kind==="targeting"&&input.maskWorn!==true){reject(state,"Remets le masque pour lire le repérage ciblé.");return;}
  if(kind==="stabilizer"&&!input.loadout.weaponIds.includes("plasma-caster")){reject(state,"Équipe un canon d’épaule avec ce bras articulé.");return;}
  if(state.energy<attack.energyCost||state.stamina<attack.staminaCost||(state.cooldowns[profile.weaponId]??0)>0){reject(state,"Énergie, endurance ou récupération insuffisante.");return;}
  let scout:IslesReconStateV284|undefined;
  if(kind==="recon"){
    if(!isHuntScoutKindV1(profile.modelId)){reject(state,"Aucun éclaireur de cette identité n’est préparé.");return;}
    const tuning=HUNT_SCOUT_PROFILES_V1[profile.modelId];
    scout=state.activationsV284?.drones[profile.modelId]??newScout(profile.modelId,input);
    if(scout.phase!=="docked"&&!(scout.phase==="spent"&&!tuning.reusable)){reject(state,"Cet éclaireur est déjà déployé.");return;}
    if(tuning.technology&&(input.jammed||input.maskWorn!==true)){reject(state,"Liaison de reconnaissance indisponible.");return;}
    if(!tuning.reusable&&scout.charges<=0){reject(state,"Aucun drone jetable en réserve.");return;}
    if(tuning.reusable&&(scout.health<=0||scout.resource<tuning.returnThreshold+.1)){reject(state,"Réparation ou réserve nécessaire avant ce départ.");return;}
    if(!clearFlight(input,anchor,forwardGoal(input),tuning.radius/PX)){reject(state,"Déploiement bloqué par le terrain.");return;}
  }
  const mechanism=requestWeaponMechanismFire(state.weaponMechanics,profile,state.ammo[profile.weaponId]??-1,
    attack.chargeRatio,false,{grounded:input.actor.grounded});
  state.weaponMechanics=mechanism.state;
  if(!mechanism.accepted){reject(state,weaponMechanismMessage(mechanism.reason));return;}
  state.energy=Math.max(0,state.energy-attack.energyCost);state.stamina=Math.max(0,state.stamina-attack.staminaCost);
  state.cooldowns[profile.weaponId]=attack.cooldownSeconds;
  if(kind==="shield"){
    state.weaponMechanics.shieldModelId=profile.modelId;state.weaponMechanics.shieldRemainingSeconds=ISLES_WEAPON_ACTIVATIONS_V284.shieldSeconds;
    pulse(out,kind,profile.modelId,anchor,0,[],ISLES_WEAPON_ACTIVATIONS_V284.shieldSeconds);
    state.message="Bouclier déployé : garde frontale contre énergie.";
  }else if(kind==="stabilizer"){
    state.weaponMechanics.stabilizerModelId=profile.modelId;state.weaponMechanics.stabilizerRemainingSeconds=ISLES_WEAPON_ACTIVATIONS_V284.stabilizerSeconds;
    pulse(out,kind,profile.modelId,anchor,0,[],ISLES_WEAPON_ACTIVATIONS_V284.stabilizerSeconds);
    state.message="Bras stabilisé pendant huit secondes : sélectionne le plasmacaster.";
  }else if(kind==="recon"&&scout){
    const tuning=HUNT_SCOUT_PROFILES_V1[scout.modelId];
    if(!tuning.reusable){scout.charges--;scout.resource=1;scout.health=tuning.maxHealth;}
    Object.assign(scout,anchor);scout.goal=forwardGoal(input);scout.velocity={x:0,y:0,z:0};scout.patrolCenter=null;
    scout.deploymentSerial++;scout.linkLostSeconds=0;scout.pulseRemainingSeconds=.35;setPhase(scout,"deploying");
    stateFor(state).drones[scout.modelId]=scout;
    pulse(out,kind,profile.modelId,anchor,tuning.sensorRange/PX,[],.4);
    state.message=tuning.label+" déployé. Les relevés expirent après perte de vue.";
  }else if(kind==="sonic"||kind==="targeting"){
    const aim=input.aimPoint&&finitePoint(input.aimPoint)&&visible(input,anchor,input.aimPoint)?input.aimPoint:null;
    const range=aim?distance(anchor,aim):0,direction=aim&&range>.001
      ?{x:(aim.x-anchor.x)/range,y:(aim.y-anchor.y)/range,z:(aim.z-anchor.z)/range}
      :{x:Math.sin(input.actor.facing),y:0,z:Math.cos(input.actor.facing)};
    const seen=new Set<string>();
    const targets=input.targets.filter(target=>{
      if(target.dead||target.health!==undefined&&target.health<=0||!readableId(target.id)||seen.has(target.id)||!finitePoint(target))return false;
      seen.add(target.id);const center={...point(target),y:target.y+1},d=distance(anchor,center);
      const along=(center.x-anchor.x)*direction.x+(center.y-anchor.y)*direction.y+(center.z-anchor.z)*direction.z;
      return weaponSonicConeContains({x:0,y:0},{x:along,y:Math.sqrt(Math.max(0,d*d-along*along))},0,attack.rangePx/PX,
        kind==="targeting"?Math.PI/3:Math.PI/5)&&visible(input,anchor,center);
    }).sort((a,b)=>distance(anchor,{...a,y:a.y+1})-distance(anchor,{...b,y:b.y+1})||a.id.localeCompare(b.id)).slice(0,attack.maxTargetHits);
    for(const target of targets){
      if(kind==="targeting")observe(state,profile.modelId,"targeting",target.id,target,ISLES_WEAPON_ACTIVATIONS_V284.targetingObservationSeconds);
      else{const scale=target.boss?.48:1;
        out.hits.push({targetId:target.id,amount:attack.damage,weapon:profile.weaponId,weaponModelId:state.modelIds?.[profile.weaponId],
          contact:"projectile",melee:false,restrain:profile.restrainSeconds*scale,pull:0,knockback:profile.pushSpeedPx/PX*scale,
          hitStun:profile.restrainSeconds*scale,source:"hunter"});}
    }
    pulse(out,kind,profile.modelId,anchor,attack.rangePx/PX,targets.map(target=>target.id),kind==="sonic"?.35:.55);
    out.noise=Math.max(out.noise,attack.noiseRadius/PX);
    state.message=kind==="sonic"?`Onde sonique : ${targets.length} cible(s) touchée(s).`:`Repérage : ${targets.length} signature(s) relevée(s).`;
  }
  out.events.push(kind==="sonic"?"plasma":kind==="targeting"?"scan":"weapon-switch");
}

export function mitigateIslesShieldHitV284(state:IslesEquipmentV268,amount:number,context?:IslesIncomingHitV284):number {
  if(!state.weaponMechanics?.shieldModelId||state.weaponMechanics.shieldRemainingSeconds<=0||
    !context||!finitePoint(context.actor)||!finitePoint(context.attacker)||!Number.isFinite(context.actor.facing))return amount;
  const dx=context.attacker.x-context.actor.x,dz=context.attacker.z-context.actor.z;
  if(Math.hypot(dx,dz)<=1e-8)return amount;
  const projection=dx*Math.sin(context.actor.facing)+dz*Math.cos(context.actor.facing);
  const result=resolveWeaponShieldBlock(state.weaponMechanics,amount,state.energy,0,1,projection);
  state.weaponMechanics=result.state;state.energy=result.energy;
  if(result.blocked){stateFor(state).shieldImpact={sequence:++state.sequence,origin:point(context.actor),absorbed:amount-result.damage,overloaded:result.overloaded};
    if(result.overloaded)state.message="Bouclier surchargé : garde rompue.";}
  return result.damage;
}

function commandScout(state:IslesEquipmentV268,input:IslesEquipmentInputV268,drone:IslesReconStateV284,command:IslesReconCommandV284,out:IslesEquipmentStepV268):void {
  const tuning=HUNT_SCOUT_PROFILES_V1[drone.modelId],type=typeof command==="string"?command:command.type,anchor=owner(input);
  if(type==="recover"){
    if(!["landed","damaged"].includes(drone.phase)||distance(drone,anchor)>52/PX||!clearFlight(input,drone,anchor,tuning.radius/PX)){
      reject(state,"Approche de l’éclaireur par un passage dégagé pour le récupérer.");return;}
    setPhase(drone,tuning.reusable?"docked":"spent");drone.velocity={x:0,y:0,z:0};
    if(tuning.reusable)Object.assign(drone,anchor);
    pulse(out,"recon",drone.modelId,drone,0,[],.3,tuning.reusable?"returned":"spent");return;
  }
  if(!livePhase(drone.phase)){reject(state,"Cet éclaireur n’est pas déployé.");return;}
  if(!linked(drone,input)){reject(state,"Liaison de reconnaissance perdue.");return;}
  if(type==="recall"){
    setPhase(drone,tuning.reusable?"returning":"spent");drone.goal=anchor;
    if(!tuning.reusable)drone.velocity={x:0,y:0,z:0};
    pulse(out,"recon",drone.modelId,drone,0,[],.3,tuning.reusable?"recall":"spent");return;
  }
  if(drone.phase==="deploying"){reject(state,"Déploiement en cours.");return;}
  if(drone.resource<=tuning.returnThreshold){reject(state,"Réserve insuffisante pour cet ordre.");return;}
  if(type==="hold"){setPhase(drone,"holding");drone.goal=point(drone);drone.patrolCenter=null;drone.velocity={x:0,y:0,z:0};return;}
  const goal=type==="follow"?forwardGoal(input):typeof command==="object"?command.point:null;
  const stops=goal?[point(goal),...(type==="patrol"?[{...goal,x:goal.x-70/PX},{...goal,x:goal.x+70/PX}]:[])]:[];
  if(!goal||stops.some((stop,index)=>!finitePoint(stop)||distance(stop,anchor)>(tuning.linkRange-40)/PX||
    !clearFlight(input,index===0?drone:stops[index-1],stop,tuning.radius/PX))){
    reject(state,"Destination de reconnaissance hors liaison ou bloquée.");return;}
  const outward=stops.reduce((total,stop,index)=>total+distance(index===0?drone:stops[index-1],stop)/(tuning.speed/PX),0);
  const back=tuning.reusable?Math.max(...stops.map(stop=>distance(stop,anchor)/(tuning.speed/PX))):0;
  if(drone.resource*tuning.enduranceSeconds<=outward+back+1.2+2*tuning.speed/tuning.acceleration){reject(state,"Réserve insuffisante pour cet ordre et son retour.");return;}
  setPhase(drone,type==="follow"?"following":type==="patrol"?"patrolling":"scouting");drone.goal=point(goal);
  drone.patrolCenter=type==="patrol"?point(goal):null;drone.patrolSide=1;
}
function fallScout(drone:IslesReconStateV284,input:IslesEquipmentInputV268,dt:number):void {
  const radius=HUNT_SCOUT_PROFILES_V1[drone.modelId].radius/PX;
  const observedGround=input.groundHeight?.(drone.x,drone.z),floor=Number.isFinite(observedGround)?observedGround!:input.actor.y;
  drone.velocity={x:0,y:Math.max(-350/PX,drone.velocity.y-680/PX*dt),z:0};
  const next={x:drone.x,y:Math.min(drone.y,Math.max(floor+radius,drone.y+drone.velocity.y*dt)),z:drone.z};
  if(clearFlight(input,drone,next,radius))Object.assign(drone,next);else drone.velocity.y=0;
  if(drone.y<=floor+radius)drone.velocity.y=0;
}
function moveScout(drone:IslesReconStateV284,input:IslesEquipmentInputV268,dt:number):boolean {
  const tuning=HUNT_SCOUT_PROFILES_V1[drone.modelId],length=distance(drone,drone.goal),speed=Math.min(tuning.speed/PX,Math.sqrt(2*tuning.acceleration/PX*length));
  const wanted=length>1e-8?{x:(drone.goal.x-drone.x)/length*speed,y:(drone.goal.y-drone.y)/length*speed,z:(drone.goal.z-drone.z)/length*speed}:{x:0,y:0,z:0};
  const difference=distance(wanted,drone.velocity),blend=difference>1e-8?Math.min(1,tuning.acceleration/PX*dt/difference):1;
  const velocity={x:drone.velocity.x+(wanted.x-drone.velocity.x)*blend,y:drone.velocity.y+(wanted.y-drone.velocity.y)*blend,z:drone.velocity.z+(wanted.z-drone.velocity.z)*blend};
  const travel=Math.hypot(velocity.x,velocity.y,velocity.z)*dt,factor=travel>length&&travel>0?length/travel:1;
  const next={x:drone.x+velocity.x*dt*factor,y:drone.y+velocity.y*dt*factor,z:drone.z+velocity.z*dt*factor};
  if(!clearFlight(input,drone,next,tuning.radius/PX)){drone.velocity={x:0,y:0,z:0};drone.blockedSeconds=Math.min(10,drone.blockedSeconds+dt);return false;}
  Object.assign(drone,next);drone.velocity=velocity;drone.blockedSeconds=0;return distance(drone,drone.goal)<=5/PX;
}

/** A real hostile collision may damage the selected scout. This cannot create
 * a new scout or refund a consumed Witch unit. Scene collision owns the call. */
export function damageIslesReconV284(state:IslesEquipmentV268,amount:number):boolean {
  const model=state.modelIds?.["recon-drone"],drone=model&&isHuntScoutKindV1(model)?state.activationsV284?.drones[model]:undefined;
  if(!drone||!Number.isFinite(amount)||amount<=0||["docked","damaged","spent"].includes(drone.phase))return false;
  drone.health=Math.max(0,drone.health-amount);
  if(drone.health===0){setPhase(drone,"damaged");drone.velocity={x:0,y:0,z:0};}return true;
}
export function stepIslesWeaponActivationsV284(state:IslesEquipmentV268,input:IslesEquipmentInputV268,dt:number,out:IslesEquipmentStepV268,canCommand:boolean):void {
  if(input.health<=0||input.locked){if(state.weaponMechanics){state.weaponMechanics.shieldModelId=null;state.weaponMechanics.shieldRemainingSeconds=0;
    state.weaponMechanics.stabilizerModelId=null;state.weaponMechanics.stabilizerRemainingSeconds=0;}}
  const local=state.activationsV284;if(!local||dt<=0||!finitePoint(input.actor)||!Number.isFinite(input.actor.facing))return;
  for(const [id,mark] of Object.entries(local.observations))if((mark.remaining-=dt)<=0){
    delete local.observations[id];delete state.marks[id];
  }
  const selectedModel=state.modelIds?.["recon-drone"],anchor=owner(input);
  for(const drone of Object.values(local.drones)){
    if(!drone)continue;
    const tuning=HUNT_SCOUT_PROFILES_V1[drone.modelId],equipped=input.loadout.weaponIds.includes("recon-drone")&&drone.modelId===selectedModel;
    if(input.reconCommand&&canCommand&&equipped)commandScout(state,input,drone,input.reconCommand,out);
    drone.pulseRemainingSeconds=Math.max(0,drone.pulseRemainingSeconds-dt);drone.pulseVisualSeconds=Math.max(0,drone.pulseVisualSeconds-dt);
    if(drone.phase==="docked"){
      Object.assign(drone,anchor);drone.goal=point(anchor);drone.velocity={x:0,y:0,z:0};
      if(!tuning.technology&&drone.health>0)drone.resource=Math.min(1,drone.resource+dt/18);continue;
    }
    if(drone.phase==="landed"||drone.phase==="damaged"){fallScout(drone,input,dt);continue;}
    if(drone.phase==="spent")continue;
    if(input.health<=0){setPhase(drone,"landed");drone.velocity={x:0,y:0,z:0};pulse(out,"recon",drone.modelId,drone,0,[],.3,"landed");continue;}
    drone.resource=Math.max(0,drone.resource-dt/tuning.enduranceSeconds);
    if(drone.resource<=1e-8){setPhase(drone,tuning.reusable?"landed":"spent");drone.velocity={x:0,y:0,z:0};pulse(out,"recon",drone.modelId,drone,0,[],.3,tuning.reusable?"landed":"spent");continue;}
    const hasLink=equipped&&linked(drone,input);drone.linkLostSeconds=hasLink?0:drone.linkLostSeconds+dt;
    if(!tuning.reusable&&(!equipped||drone.linkLostSeconds>=2)){setPhase(drone,"spent");drone.velocity={x:0,y:0,z:0};pulse(out,"recon",drone.modelId,drone,0,[],.3,"spent");continue;}
    if(tuning.reusable&&(!equipped||drone.resource<=tuning.returnThreshold||drone.linkLostSeconds>=.75||
      drone.resource*tuning.enduranceSeconds<=distance(drone,anchor)/(tuning.speed/PX)+1.2))setPhase(drone,"returning");
    if(drone.phase==="following")drone.goal=forwardGoal(input);
    if(drone.phase==="returning")drone.goal=point(anchor);
    const reached=moveScout(drone,input,dt);
    if(drone.phase==="deploying"&&reached){setPhase(drone,tuning.reusable?"following":"holding");drone.cloaked=!tuning.reusable;}
    else if(drone.phase==="returning"&&distance(drone,anchor)<14/PX&&clearFlight(input,drone,anchor,tuning.radius/PX)){
      setPhase(drone,"docked");Object.assign(drone,anchor);drone.velocity={x:0,y:0,z:0};pulse(out,"recon",drone.modelId,drone,0,[],.3,"returned");continue;
    }else if(drone.phase==="scouting"&&reached)setPhase(drone,"holding");
    else if(drone.phase==="patrolling"&&reached&&drone.patrolCenter){
      drone.patrolSide=drone.patrolSide===1?-1:1;drone.goal={...drone.patrolCenter,x:drone.patrolCenter.x+drone.patrolSide*70/PX};
    }
    if(drone.blockedSeconds>=3&&drone.phase!=="returning")setPhase(drone,tuning.reusable?"returning":"landed");
    else if(drone.blockedSeconds>=6&&drone.phase==="returning")setPhase(drone,"landed");
    if(!hasLink||["deploying","returning"].includes(drone.phase)||!livePhase(drone.phase)||drone.pulseRemainingSeconds>1e-8)continue;
    drone.pulseRemainingSeconds=tuning.pulseInterval;drone.pulseVisualSeconds=.3;
    const seen=new Set<string>(),targets=input.targets.filter(target=>{
      if(target.dead||target.health!==undefined&&target.health<=0||!readableId(target.id)||seen.has(target.id)||!finitePoint(target))return false;
      seen.add(target.id);const center={...point(target),y:target.y+1};
      return distance(drone,center)<=tuning.sensorRange/PX&&visible(input,drone,center);
    }).sort((a,b)=>distance(drone,{...a,y:a.y+1})-distance(drone,{...b,y:b.y+1})||a.id.localeCompare(b.id)).slice(0,tuning.maxObservations);
    for(const target of targets)observe(state,drone.modelId,"recon",target.id,target,tuning.observationLifetime);
    pulse(out,"recon",drone.modelId,drone,tuning.sensorRange/PX,targets.map(target=>target.id),.3,"pulse");out.events.push("scan");
  }
}
