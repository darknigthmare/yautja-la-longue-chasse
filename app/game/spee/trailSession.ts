import type {SpeeState} from './simulation';
import type {FieldInput} from './fieldActors';
import {blowIn} from './exoHunt';
import type {ExoHuntSession} from './exoHuntSession';
import {activeTrail,fieldParty,standDown,tickTrail,trailGesture} from './trailHost';
import {firstContact} from './trailBlows';
import {fieldEye} from './fieldSurvey';
import {saluting} from './trailExtract';

/** The surrounding wildlife and the patrol share one line of fire.
 * Resolve only on an actual weapon query. No idle raycast per unit. */
export function trailAim(s:SpeeState,high=0):ExoHuntSession['intercept']{
  const c=fieldParty(s);
  if(!c||c.t.ritual||saluting(c.t))return;
  const {p,t,e}=c,eye=fieldEye(p.site,e,high);
  if(!p.site.inside(eye.x,eye.z))return;
  return (reachM,arc,ranged)=>firstContact({p,t,eye},{reachM,arc,weapon:ranged?'plasma':'blade',struck:false})?.distance??Infinity;
}
/** Debit the same pool as the equipped mask. A missed scan falls
 * through to the ordinary field scanner and cannot pay twice. */
export function trailHand(s:SpeeState,h:ExoHuntSession,action:'scan'|'interact',input:FieldInput){
  const read=trailGesture(s,action,input,h.hunt.save.charge);
  if(!read)return;
  if('cost' in read&&read.cost){
    h.gain({charge:-read.cost});
    h.hunt.rechargeAt=Math.max(h.hunt.rechargeAt,h.hunt.save.tick+40);
  }
  if('unveil' in read&&read.unveil)h.breakVeil();
  return read.text;
}
export function lockedHands(s:SpeeState){
  const c=fieldParty(s);
  return c&&(c.t.ritual||saluting(c.t))?c.t:undefined;
}
/** Called once per fixed update, after the ordinary hunter has accepted
 * or refused the real weapon action, stamina, wound or rescue. */
export function trailTurn(s:SpeeState,h:ExoHuntSession,input:FieldInput){
  const c=activeTrail(s);
  if(!c||s.space?.exo?.body!==c.p.site.body)return;
  if(h.turn.some(v=>v.type==='defeat')){
    const end=standDown(s,c.t.run,true);
    h.tell(end.message,false);return {save:true,lost:true,harm:[]};
  }
  const shot=h.turn.find(e=>e.type==='plasma'||e.type==='launch'||e.type==='throw'||
    e.type==='blade'&&e.phase==='active');
  const weapon=shot?.type==='blade'?shot.arm:shot&&'by' in shot?shot.by??shot.type:shot?.type;
  const energy=shot?.type==='plasma'||!!weapon&&/plasma|energy/.test(weapon);
  const decoy=h.hunt.decoy;
  const turn=tickTrail(s,{...input,blow:blowIn(h.turn),weapon,ranged:!!shot&&shot.type!=='blade',energy,
    lure:decoy?{id:'beacon-'+decoy.from,...c.p.site.local(decoy)}:undefined});
  if(!turn)return;
  h.suffer(turn.harm);
  if(turn.alert)h.breakVeil();
  if(turn.charge)h.gain({charge:-Math.min(turn.charge,h.hunt.save.charge)});
  if(turn.strain)h.spend(Math.min(turn.strain,h.hunt.save.stamina),20);
  if(turn.message)h.tell(turn.message,!turn.lost);
  return turn;
}
