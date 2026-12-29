import {
  PLAYER_BODY_LABELS_V1, PLAYER_BODY_SLOTS_V1, PLAYER_PROSTHESIS_MODELS_V1, emptyPlayerProstheticsV1,
  inspectPlayerProstheticsV1, playerProsthesisFitsV1, playerLimbNeedsCareV1, playerProstheticsEffectsV1,
  recordPlayerSevereInjuryV1, transactPlayerProstheticsV1, type PlayerBodySlotV1,
  type PlayerInjuryModeV1, type PlayerProstheticsStateV1, type PlayerWorkshopPresenceV1,
} from '../systems/playerProstheticsV1';
import {validBody,newBody,type BodyRegister,type BodySlot} from './exoBody';
import {validGearRegister,newGearRegister,type GearRegister} from './exoGear';
import {maskKit,validMaskKit,type MaskKit} from './visor';
import {validFit,type Fitting} from './tailor';
import {FIRST_HUNTER,hunterLook,HUNTERS} from './yautjaRoster';

// The workshop service and V180 art use different spellings. Sides are
// anatomical in both contracts, regardless of the preview camera.
export const sockets={
  leftArm:'left-arm',rightArm:'right-arm',leftLeg:'left-leg',rightLeg:'right-leg',
  leftEye:'left-eye',rightEye:'right-eye',
} as const satisfies Record<string,PlayerBodySlotV1>;
export type Socket=keyof typeof sockets;
export const socketList=Object.keys(sockets) as Socket[];
export type RecordSite=Socket|'torso';
export const toSite=(p:RecordSite)=>p==='torso'?'torso':sockets[p];
export const siteWord=(slot:RecordSite)=>PLAYER_BODY_LABELS_V1[toSite(slot)];
export const eyeSlot=(s:Socket)=>s==='leftEye'||s==='rightEye';
export const finishes={
  'none':'Naturel','clan-forged':'Forge du clan','bionic-hunter':'Assemblage bionique','field-repair':'Réparation de terrain',
  relic:'Relique','optic-replacement':'Relais optique','clan-sensor':'Capteur du clan',
} as const;
export type Finish=keyof typeof finishes;
type Inlays=Partial<Record<Socket,Exclude<Finish,'none'>>>;
export const skinsAt=(k:Socket):Finish[]=>eyeSlot(k)?['none','optic-replacement','clan-sensor']:
  ['none','clan-forged','bionic-hunter','field-repair','relic'];
export type Survivor={
  version:1;revision:number;hunter:string;mask:MaskKit;body:BodyRegister;gear:GearRegister;
  care:PlayerProstheticsStateV1;appearance:Inlays;dress?:Fitting;
};
export type Workshop='ship-medbay'|'clan-lodge'|'forge'|'field';
export type MedicalOrder=
  |{type:'finish';target:Socket;finish:Finish;revision:number}
  |{type:'install';target:RecordSite;revision:number;confirmed:true}
  |{type:'restore'|'stabilize';target:RecordSite;revision:number}
  |{type:'mode';mode:PlayerInjuryModeV1;revision:number};
export const clinicStamp=(jd:number)=>new Date((jd-2440587.5)*86400000).toISOString();
export const survivor=(since:string,hunter=FIRST_HUNTER):Survivor=>({
  version:1,revision:0,hunter,mask:maskKit(hunter),body:newBody(),gear:newGearRegister(),
  care:emptyPlayerProstheticsV1(since),appearance:{},
});
export function finishOf(p:Survivor,k:Socket):Finish{
  return p.appearance[k]??(p.care.limbs[sockets[k]].prosthesis?(eyeSlot(k)?'optic-replacement':'clan-forged'):'none');
}
const record=(p:unknown)=>!!p&&typeof p==='object'&&!Array.isArray(p);
const exact=(v:unknown,n:number)=>record(v)&&Object.keys(v as object).length===n;

export function validSurvivor(p:Survivor){
  if(!exact(p,8+Number(p?.dress!==undefined))||p.version!==1||!Number.isSafeInteger(p.revision)||p.revision<0||
    !HUNTERS.some(h=>h.id===p.hunter)||p.dress!==undefined&&!validFit(p.dress,hunterLook(p.hunter))||!validMaskKit(p.mask,p.dress?.plate||p.hunter)||!validBody(p.body)||!validGearRegister(p.gear)||
    !record(p.appearance)||Object.entries(p.appearance).some(([k,v])=>!Object.hasOwn(sockets,k)||
      !skinsAt(k as Socket).slice(1).includes(v)))return false;
  const c=p.care;
  if(!exact(c,9)||!exact(c.limbs,PLAYER_BODY_SLOTS_V1.length)||c.revision>p.revision||
    inspectPlayerProstheticsV1(c,c.ownerCreatedAt).status!=='ready')return false;
  // This expedition never infers an amputation, spends the campaign's
  // currency, or alters the hunter's standing.
  if(c.electiveSlots.length||c.traditionalistStanding||c.revision!==c.receipts.length+c.traumas.length||
    c.traumas.some(t=>!exact(t,7)||t.severity!=='serious')||
    c.receipts.some(t=>!exact(t,11)||t.standingDelta||t.cost||t.reason==='elective'||t.id!=='spee/soin/'+t.revision))return false;
  // Receipts carry their revision. Empty revisions are the injury events,
  // in order. Verify the clinical timeline in one pass so importing an old
  // or hand-edited file cannot silently heal a limb or invent a prosthesis.
  let note=0,hit=0;
  const history=emptyPlayerProstheticsV1(c.ownerCreatedAt);
  for(let n=1;n<=c.revision;n++){
    const r=c.receipts[note];
    if(r?.revision!==n){
      const t=c.traumas[hit++];
      if(!t||t.id!==t.sessionId||!t.id.startsWith('spee/'+t.missionId+'/'))return false;
      const slot=history.limbs[t.slot];
      if(!slot.stabilized)return false;
      if(slot.prosthesis)slot.prosthesis.damaged=true;
      else slot.condition='disabled';
      slot.stabilized=false;continue;
    }
    note++;
    if(r.action==='set-mode'){
      if(!r.mode||history.mode===r.mode)return false;
      history.mode=r.mode;continue;
    }
    if(!r.slot)return false;
    const slot=history.limbs[r.slot];
    if(!playerLimbNeedsCareV1(slot))return false;
    if(r.action==='install'){
      if(slot.prosthesis||!r.modelId||r.reason!=='medical'||slot.condition!=='disabled')return false;
      slot.condition='missing';
      slot.prosthesis={modelId:r.modelId,reason:'medical',installedAt:r.at,damaged:false};
    }else if(r.action==='stabilize'){
      if(slot.stabilized||r.modelId||r.reason)return false;
    }else if(slot.prosthesis){
      if(r.modelId!==slot.prosthesis.modelId||r.reason!==slot.prosthesis.reason)return false;
      slot.prosthesis.damaged=false;
    }else{
      if(r.modelId||r.reason)return false;
      slot.condition='sound';
    }
    slot.stabilized=true;
  }
  return PLAYER_BODY_SLOTS_V1.every(k=>{
    const v=c.limbs[k],ref=history.limbs[k];
    if(!exact(v,4)||ref.condition!==v.condition||ref.stabilized!==v.stabilized)return false;
    const a=ref.prosthesis,b=v.prosthesis;
    return a?!!b&&exact(b,4)&&b.reason==='medical'&&a.modelId===b.modelId&&a.installedAt===b.installedAt&&
      a.damaged===b.damaged:!b;
  });
}
export function recoverRate(p:Survivor){
  return playerProstheticsEffectsV1(p.care).moveSpeedMultiplier;
}
export function pendingCare(p:Survivor){
  return PLAYER_BODY_SLOTS_V1.filter(k=>playerLimbNeedsCareV1(p.care.limbs[k]));
}
const place=(at:Workshop):PlayerWorkshopPresenceV1=>at==='clan-lodge'?
  {kind:'homeworld-interior',buildingId:'clan-lodge',pointId:'medbay-service',inInteractionRange:true}:
  at==='ship-medbay'?{kind:'ship',roomId:'medbay',atTreatmentStation:true}:{kind:'remote'};
const accept=(text:string)=>({ok:true,text});
const no=(text:string)=>({ok:false,text});
export function intervene(p:Survivor,a:MedicalOrder,at:Workshop,now:string){
  if(p.revision!==a.revision||p.revision>=Number.MAX_SAFE_INTEGER)return no('Dossier mis à jour · relisez le diagnostic');
  if(a.type==='finish'){
    if(at==='field')return no('Retrouvez la forge ou l’infirmerie');
    if(!Object.hasOwn(sockets,a.target)||!skinsAt(a.target).includes(a.finish))return no('Habillage incompatible');
    if(a.finish==='none'){
      if(!p.appearance[a.target])return no('Aucun habillage à retirer');
      delete p.appearance[a.target];
    }else{
      if(p.appearance[a.target]===a.finish)return no('Habillage déjà installé');
      p.appearance[a.target]=a.finish;
    }
    p.revision++;
    return accept(siteWord(a.target)+' · '+(a.finish==='none'?'Habillage retiré':finishes[a.finish]));
  }
  if(at!=='ship-medbay'&&at!=='clan-lodge')return no('Rejoignez le soigneur ou l’infirmerie du bord');
  const c=p.care,slot=a.type==='mode'?undefined:toSite(a.target);
  const model=slot&&PLAYER_PROSTHESIS_MODELS_V1.find(v=>playerProsthesisFitsV1(v,slot));
  if(a.type==='install'&&a.confirmed!==true)return no('Confirmez votre choix de reconstruction définitive');
  if(a.type==='install'&&(!slot||!model||c.limbs[slot].condition!=='disabled'||c.limbs[slot].prosthesis)){
    return no('Reconstruction réservée à une fonction perdue · habillages libres');
  }
  const op=transactPlayerProstheticsV1(c,{ownerCreatedAt:c.ownerCreatedAt,clanMarks:0,isBadBlood:false,
    presence:place(at),now},{
    id:'spee/soin/'+(c.revision+1),expectedRevision:c.revision,
    ...(a.type==='mode'?{action:'set-mode',mode:a.mode}:{action:a.type,slot,modelId:a.type==='install'?model?.id:undefined}),
  });
  if(!op.ok||!op.state||op.alreadyApplied)return no(op.message);
  p.care=op.state;p.revision++;
  if(slot&&a.type!=='mode'&&a.type!=='stabilize'&&!a.target.endsWith('Eye')){
    const limb=a.target as BodySlot;
    if(p.body.wounds.some(v=>v.slot===limb)){
      const scars={...p.body.scars,[limb]:Math.min(3,p.body.scars[limb]+1)};
      p.body={...p.body,scars,wounds:p.body.wounds.filter(v=>v.slot!==limb)};
    }
  }
  return accept(op.message);
}

export type SevereHit={target:RecordSite;id:string;world:string;at:string;damage:number;health:number;
  tick:number;protected:boolean};
/** Serious injury needs a measured blow or an incapacitation, never an old
 * scar or a change of costume. Subsequent knocks do not grow the log until
 * the injury is stabilised or treated. No irreversible anatomy change. */
export function trauma(p:Survivor,h:SevereHit){
  if(h.protected||!Number.isFinite(h.damage)||h.damage<=0||!Number.isSafeInteger(h.tick)||h.tick<0)return false;
  const c=p.care,slot=toSite(h.target),limb=c.limbs[slot];
  const severe=h.health<=0||h.damage>=(c.mode==='severe'?27:38);
  if(!severe||!limb.stabilized&&playerLimbNeedsCareV1(limb))return false;
  const id='spee/'+h.world+'/'+h.tick+'/'+h.id;
  const claim=recordPlayerSevereInjuryV1(c,c.ownerCreatedAt,{slot,id,sessionId:id,missionId:h.world,
    severity:'serious',source:h.health<=0?'severe-incapacitation':'severe-hazard',at:h.at},
    {confirmedSevere:severe,protectedEncounter:h.protected});
  if(!claim.ok||!claim.state||claim.reason!=='recorded')return false;
  p.care=claim.state;p.revision++;
  return true;
}
