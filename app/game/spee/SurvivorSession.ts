import type {SpeeState} from './simulation';
import type {ExoGearSession} from './exoGearSession';
import type {ExoHuntSession} from './exoHuntSession';
import type {HunterSession} from './exoHunter';
import type {SpaceLog} from './space';
import {advanceMask,beginGesture,crushed,isOnline,maskImpact,maskNotice,maskReason,stopMask} from './visor';
import {fieldOf,type Hands} from './visorField';
import {syncSortie} from './sortieVisor';
import {struck} from './exoBody';
import {hunterLook} from './yautjaRoster';
import {clinicStamp,intervene,recoverRate,siteWord,survivor,trauma,type MedicalOrder,
  type RecordSite,type Survivor,type Workshop} from './exoClinic';

export function bindSurvivor(s:SpeeState,h:ExoHuntSession,bag:ExoGearSession,choice:HunterSession,local=false){
  if(!s.survivor){
    const p=s.survivor=survivor(clinicStamp(s.epoch),local?choice.legacyChoice:undefined);
    // Migrate old browser records once, when resuming an existing local
    // slot. An import or a fresh expedition has no link to them.
    if(local){
      p.gear=bag.legacyCopy()??p.gear;
      p.body=h.body.legacyCopy()??p.body;
    }
    if(!s.mask&&s.location==='earth'&&p.mask.unit)p.mask.unit.location='stowed';
  }
  syncSortie(s);
  const p=s.survivor;
  bag.bind(p);choice.bind(p);h.body.bind(p);
  h.presence.kit=p.mask;h.updateMask();
  h.stature=hunterLook(choice.id).height;
  h.recoveryRate=recoverRate(p);
  return p;
}
export function attend(p:Survivor,h:ExoHuntSession,a:MedicalOrder,at:Workshop,jd:number){
  const out=intervene(p,a,at,clinicStamp(jd));
  if(out.ok)h.recoveryRate=recoverRate(p);
  return out;
}
export function gesture(p:Survivor,h:ExoHuntSession,log:SpaceLog,hands:Hands,drop:boolean){
  if(!p.mask.unit)return {ok:false,text:'Ce chasseur va à visage nu'};
  const env=fieldOf(log,p.mask,hands,drop,true);
  if(!env)return {ok:false,text:'Aucun appui'};
  const r=beginGesture(p.mask,env,drop);
  if(r.ok){h.hands.free();h.presence.reset();}
  return r;
}

/** The oath takes the shell down through the same clips, seal and belt
 * as a voluntary removal. A visor left in the field stays where it fell. */
export function swearBare(p:Survivor,h:ExoHuntSession,log:SpaceLog,hands:Hands){
  const u=p.mask.unit;
  if(u?.operation)return {ok:false,text:'Terminez le geste du masque avant le défi'};
  if(u?.location==='worn'){
    const r=gesture(p,h,log,hands,false);
    if(!r.ok)return r;
  }
  h.hands.free();
  h.lowerSight();
  return {ok:true,text:'Masques bas'};
}
export function raisedUnderOath(p?:Survivor){
  const u=p?.mask.unit;
  return u?.operation?.kind==='equip'||u?.location==='worn'&&u.operation?.kind!=='remove';
}

/** Smaller cuts are still for the Medicomp. A protected bout is never
 * medical evidence. A contact with the mask cannot also injure the eye. */
export function assess(p:Survivor,h:ExoHuntSession,log:SpaceLog,hands:Hands,jd:number,protectedBout:boolean){
  const entry=p.revision,k=p.mask,was=isOnline(k),active=!!k.unit?.operation;
  if(!active&&!h.turn.length)return false;
  const world=log.exo!.body;
  let changed=false,stop=!hands.alive||!hands.grounded||hands.busy;
  const tell=(r:ReturnType<typeof advanceMask>)=>{
    if(!r)return;
    const text=r.reason?maskReason(r.reason):maskNotice(r.events);
    if(text)h.tell(text,!r.reason&&!r.events.some(e=>['impact','failure','ground-failure','interrupted'].includes(e.type)));
  };
  for(const event of h.turn){
    if(event.type==='burst'&&k.unit?.location==='ground'&&!protectedBout){
      const env=fieldOf(log,k,hands,false,true,event.at);
      const hit=env&&crushed(k,env,event.kind==='destruct'?100:event.kind==='mine'?54:19);
      if(hit?.accepted){tell(hit);changed=true;}
    }
    if(event.type!=='hurt'||event.damage<=0)continue;
    stop=true;
    const target:RecordSite=event.contact??struck(event.id,event.tick);
    if((target==='leftEye'||target==='rightEye')&&k.unit?.location==='worn'){
      const env=!protectedBout&&fieldOf(log,k,hands,true);
      if(env){
        const hit=maskImpact(k,env,Math.max(1,Math.round(event.damage*1.6)));
        tell(hit);changed||=!!hit?.accepted;
        // A broken seal finishes the forced release from the same cursor.
        if(k.unit.operation?.forced)stop=false;
      }
      continue;
    }
    if(trauma(p,{target,id:event.id,world,at:clinicStamp(jd),health:event.health,damage:event.damage,
      tick:event.tick,protected:protectedBout})){
      h.recoveryRate=recoverRate(p);
      h.tell(siteWord(target)+' · Blessure grave · Consultez l’infirmerie',false);
      changed=true;
    }
  }
  if(k.unit?.operation){
    const env=fieldOf(log,k,hands,false,true);
    if(env)tell(stop?stopMask(k,env):advanceMask(k,env,1/60));
    changed||=!k.unit.operation;
  }
  if(changed&&p.revision===entry)p.revision++;
  h.updateMask(was);
  return changed;
}
