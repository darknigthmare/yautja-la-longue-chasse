import {
  BIOMASK_RECOVERY_RANGE_V1,biomaskLifecycleProfileV1,biomaskOnlineV1,commandBiomaskV1,createBiomaskLifecycleV1,
  damageBiomaskV1,damageGroundBiomaskV4,interruptBiomaskV1,normalizeBiomaskLifecycleV1,stepBiomaskV1,
  type BiomaskCommandV1,type BiomaskContextV1,type BiomaskEventV1,type BiomaskLifecycleV1,
  type BiomaskReasonV1,type BiomaskResultV1,
} from '../systems/biomaskLifecycleV1';
import {VERDANT} from './geo';
import {HUNTERS} from './yautjaRoster';
import {exoHuntBody,type ExoWorld} from './exoBestiary';
import type {ExoPoint} from './exoTerrain';
import type {Survivor,Workshop} from './exoClinic';

export type MaskSite=ExoPoint&ExoWorld&{below:boolean;height:number;heading:number;deck?:true;practice?:true};
type Issued={id:string;condition:number};
/** One physical mask per outfit. Off duty, every other shell stays in the
 * locker with its own wear. The native 2D origin (0,0) is the world anchor. */
export type MaskKit={unit:BiomaskLifecycleV1|null;anchor:MaskSite|null;locker:Issued[];repairs:number};
export type MaskOrder=BiomaskCommandV1['type'];
export type MaskEnv={point:MaskSite;grounded:boolean;alive:boolean;busy:boolean;climbing?:boolean;
  nearby?:{distance:number;off:number;blocked:boolean};drop?:MaskSite};
export const maskReach=1.95;
const words:Record<BiomaskReasonV1,string>={
  busy:'Immobilisez-vous, les mains libres',moving:'Le masque n’est pas encore immobile',
  unavailable:'Appui nécessaire',airborne:'Retrouvez le sol',climbing:'Reprenez pied',
  obstructed:'Un obstacle sépare la main du masque','too-far':'Rejoignez le masque à moins de 1,95 m',
  'not-on-ground':'Le masque n’est pas au sol','not-carried':'Récupérez d’abord le masque',
  'already-worn':'Masque déjà en place','already-stowed':'Masque déjà rangé',
  'broken':'Coque en panne · réparation requise','not-worn':'Visage nu','not-head-hit':'Hors du masque',
  'invalid-damage':'Choc inconnu','invalid-clock':'Horloge du masque indisponible','invalid-position':'Pas de surface accessible',
};
const contour=(id:string)=>HUNTERS.find(h=>h.id===id)?.mask;
export const maskId=(id:string)=>!contour(id)?null:id==='plains'?'feral':id;
const available=new Set(HUNTERS.map(h=>maskId(h.id)).filter((id):id is string=>!!id));
const issue=(id:string)=>createBiomaskLifecycleV1(maskId(id));
export const maskKit=(hunter:string):MaskKit=>({unit:issue(hunter),anchor:null,locker:[],repairs:0});
export function exchangeMask(kit:MaskKit,hunter:string){
  const u=kit.unit;
  if(u?.operation||u?.location==='ground'||!HUNTERS.some(v=>v.id===hunter))return false;
  if((u?.maskId??null)===maskId(hunter))return true;
  if(u)kit.locker.push({id:u.maskId,condition:u.condition});
  const next=issue(hunter);
  if(next){
    const i=kit.locker.findIndex(r=>r.id===next.maskId);
    if(i>=0)next.condition=kit.locker.splice(i,1)[0].condition;
    if(next.condition<=0)next.location='stowed';
  }
  kit.unit=next;kit.anchor=null;
  return true;
}
export const isOnline=(kit:MaskKit)=>biomaskOnlineV1(kit.unit);
const bounded=(n:number,lo:number,hi:number)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const fields=(v:unknown,n:number)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===n;
function validSite(p:MaskSite){
  return fields(p,7+Number(p?.deck===true)+Number(p?.practice===true))&&
    (!('practice' in p)||p.practice===true&&p.system==='sol'&&!p.deck&&Math.abs(p.lat-VERDANT.lat)<1&&Math.abs(p.lon-VERDANT.lon)<1)&&
    (!('deck' in p)||p.deck===true&&p.system==='sol')&&bounded(p.lat,-90,90)&&bounded(p.lon,-180,180)&&bounded(p.height,-1e6,1e6)&&
    bounded(p.heading,-Math.PI,Math.PI)&&typeof p.below==='boolean'&&typeof p.system==='string'&&
    typeof p.body==='string'&&(p.system==='sol'?p.body==='earth'&&!p.below:!!exoHuntBody(p));
}
const anchored=(u:BiomaskLifecycleV1)=>u.location==='ground'||!!u.operation?.ground;
export function validMaskKit(k:MaskKit,hunter:string){
  if(!fields(k,4)||!Number.isSafeInteger(k.repairs)||k.repairs<0||
    !Array.isArray(k.locker)||k.locker.length>available.size||
    !k.locker.every(t=>fields(t,2)&&available.has(t.id)&&bounded(t.condition,0,100))||
    new Set(k.locker.map(t=>t.id)).size!==k.locker.length)return false;
  const id=maskId(hunter),u=k.unit;
  if(!id)return u===null&&k.anchor===null;
  if(!u||!fields(u,6)||!normalizeBiomaskLifecycleV1(u,id)||k.locker.some(t=>t.id===id))return false;
  const op=u.operation;
  if(op&&(op.groundAngleV6!==undefined||op.ground&&(op.ground.x!==0||op.ground.y!==0||!fields(op.ground,2))||
    !fields(op,4+Number(!!op.fromStowed)+Number(!!op.ground))||
    op.forced&&op.kind!=='remove'||(op.destination==='ground'||op.kind==='recover')!==!!op.ground))return false;
  if(u.ground&&(!fields(u.ground,2)||u.ground.x!==0||u.ground.y!==0))return false;
  if(u.location==='worn'&&u.condition===0&&!op?.forced)return false;
  return anchored(u)?!!k.anchor&&validSite(k.anchor):k.anchor===null;
}
function context(env:MaskEnv):BiomaskContextV1{
  const {grounded,alive,busy,climbing,nearby}=env;
  const gap=nearby?.distance??1e5;
  return {x:Math.min(1e6,gap*BIOMASK_RECOVERY_RANGE_V1/maskReach),y:0,
    alive,grounded,busy,climbing,obstructed:nearby?.blocked,dropPosition:{x:0,y:0}};
}
function apply(k:MaskKit,env:MaskEnv,result:BiomaskResultV1){
  const u=result.state;
  // The native pickup rechecks the hand at contact. A refused grab can
  // carry an interruption that has to remove the pending operation.
  if(result.accepted||result.events.some(e=>e.type==='interrupted')){
    k.unit=u;
    if(anchored(u))k.anchor??=env.drop??env.point;
    else k.anchor=null;
  }
  return result;
}
export const maskReason=(r?:BiomaskReasonV1)=>r?words[r]:'Aucun masque sur cette tenue';
export function operate(k:MaskKit,env:MaskEnv,type:MaskOrder){
  if(!k.unit)return;
  return apply(k,env,commandBiomaskV1(k.unit,{type},context(env)));
}
export function advanceMask(k:MaskKit,env:MaskEnv,dt:number){
  if(!k.unit?.operation)return;
  return apply(k,env,stepBiomaskV1(k.unit,dt,context(env)));
}
export function stopMask(k:MaskKit,env:MaskEnv){
  if(!k.unit?.operation)return;
  return apply(k,env,interruptBiomaskV1(k.unit,context(env)));
}
export function maskImpact(k:MaskKit,env:MaskEnv,amount:number){
  if(!k.unit||amount<=0)return;
  return apply(k,env,damageBiomaskV1(k.unit,{hit:'head',amount},context(env)));
}
export function crushed(k:MaskKit,env:MaskEnv,amount:number){
  // 'nearby' here is the distance from the impact, not from the wearer.
  if(k.unit?.location!=='ground'||!env.nearby||env.nearby.blocked||env.nearby.distance>1.3||amount<=0)return;
  return apply(k,env,damageGroundBiomaskV4(k.unit,{amount,maskId:k.unit.maskId,ground:{x:0,y:0}}));
}
export function repairMask(p:Survivor,revision:number,where:Workshop){
  const k=p.mask,u=k.unit,bag=p.gear.bag;
  const refuse=(text:string)=>({ok:false,text});
  if(revision!==p.revision||revision>=Number.MAX_SAFE_INTEGER)return refuse('Coque déjà examinée');
  if(where!=='clan-lodge'&&where!=='forge')return refuse('Rejoignez une forge du clan');
  if(!u||u.location==='ground'||u.operation)return refuse('Rapportez le masque à la forge');
  if(u.condition>=100)return refuse('Masque intact');
  if(bag.metal<1||bag.crystal<1)return refuse('Il faut un métal et un cristal');
  p.gear={...p.gear,bag:{...bag,metal:bag.metal-1,crystal:bag.crystal-1}};
  u.condition=100;k.repairs++;p.revision++;
  return {ok:true,text:'Coque redressée · optiques étalonnées'};
}

export function beginGesture(k:MaskKit,env:MaskEnv,drop:boolean){
  if(drop&&!env.drop)return {ok:false,text:maskReason('invalid-position')};
  const r=operate(k,env,drop?'drop':'toggle');
  return r?.accepted?{ok:true,text:faceInfo(k).where}:{ok:false,text:maskReason(r?.reason)};
}
const lerp=(a:number,b:number,k:number)=>a+(b-a)*Math.max(0,Math.min(1,k));
/** Scalar on the existing hand and hose rig. Electronic availability
 * follows the native contacts, never a guess from this visual curve. */
export function maskGesture(k:MaskKit){
  const u=k.unit,op=u?.operation,ground=u?.location==='ground';
  const online=isOnline(k),leaving=op?op.kind==='remove':u?.location!=='worn';
  let off=u?.location==='worn'?0:1,fall=ground?1:0;
  if(u&&op){
    const {remove,equip,recover}=biomaskLifecycleProfileV1(u.maskId),t=op.elapsed;
    if(op.kind==='remove'){
      off=op.fromStowed?1:t<remove.disconnect?lerp(0,.27,t/remove.disconnect):
        t<remove.detach?lerp(.27,.53,(t-remove.disconnect)/(remove.detach-remove.disconnect)):
        lerp(.53,1,(t-remove.detach)/(remove.release-remove.detach));
      if(op.destination==='ground')fall=lerp(0,1,(t-remove.detach)/(remove.release-remove.detach))**2;
    }else if(op.kind==='equip')off=t<equip.seat?lerp(1,.24,t/equip.seat):lerp(.24,0,(t-equip.seat)/(equip.connect-equip.seat));
    else fall=1-lerp(0,1,(t-recover.pickup)/(recover.duration-recover.pickup));
  }
  return {off,fall,leaving,online,ground};
}
export function maskNotice(events:BiomaskEventV1[]){
  const words:Partial<Record<BiomaskEventV1['type'],string>>={
    interrupted:'Geste interrompu','ground-impact':'Masque au sol · M pour le récupérer',failure:'Rupture du masque',
    'ground-failure':'Coque brisée au sol',pickup:'Masque repris · M pour le mettre',
    boot:'Masque connecté',stow:'Masque à la ceinture',impact:'Choc sur le masque','air-release':'Conduits débranchés',
  };
  return events.map(e=>words[e.type]).filter(Boolean).at(-1);
}
export function faceInfo(k:MaskKit,env?:MaskEnv){
  const u=k.unit,op=u?.operation,p=k.anchor;
  const where=!u?'Visage nu':op?.kind==='equip'?'Ajustement':op?.kind==='recover'?'Ramassage':op?.kind==='remove'?'Retrait':
    u.location==='ground'?'Au sol':u.condition<=0?'En panne':u.location==='stowed'?'À la ceinture':'Masque porté';
  return {where,id:u?.maskId,online:isOnline(k),condition:u?.condition,location:u?.location,
    operation:op?.kind,repair:k.repairs,anchor:p,near:env?.nearby,
    world:p?p.practice?'Archipel libre':p.system==='sol'?'Terre':exoHuntBody(p)?.name??p.body:undefined};
}
export type MaskInfo=ReturnType<typeof faceInfo>;
