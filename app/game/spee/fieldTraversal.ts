import type {WorldClimbable} from '../systems/worldBlueprints';
import {attachCanopySwingV112,canopySupportReachableV112,isCanopySwingSnapshotV112,
  releaseCanopySwingV112,stepCanopySwingV112,type CanopySwingV112} from '../systems/canopyTraversalV112';
import {FIELD_SCALE as U,fieldX} from './fieldLayout';
import {deckBelow,courseX,insideLane,type Deck,type Handhold} from './fieldLanes';
import {fieldAtlas,type FieldPosition,type FieldSite} from './fieldAtlas';
import type {ExoSurface} from './exoSurface';
import type {Controls} from './simulation';
import type {ExoPoint} from './bodyFrame';
import {clamp,type StarNode} from './starCatalog';
import {gravityOf} from './exoLeap';

/** Only the local support is an addition to the save. The absolute
 * floor is still the planet, including the bottom of a channel. */
export type Perch={
  mode:'climb'|'swing'|'deck'|'drop'|'swim';lift:number;v:number;
  support:string|null;swing:CanopySwingV112|null;
};
type Way=FieldPosition&{site:FieldSite&{lanes:NonNullable<FieldSite['lanes']>}};
function position(e:ExoSurface,b:StarNode){
  if(!e.onFoot||e.underground)return;
  const q=fieldAtlas(b)?.locate(e,1);
  if(q?.site.lanes)return q as Way;
}
export function clinging(e:ExoSurface){
  return e.perch?.mode==='swing'||e.perch?.mode==='climb';
}
const here=(q:Way,e:ExoSurface)=>e.floor-q.site.origin.level+(e.perch?.lift??0);
const on=(e:ExoSurface,q:Way,top:number)=>Math.max(0,top+q.site.origin.level-e.floor);
function actor(q:Way,e:ExoSurface){
  return {x:courseX(q.x)-36,y:q.site.lanes.floor-here(q,e)/U-116,width:72,height:116,
    velocityX:Math.cos(e.heading-q.site.origin.heading)*e.motion/U,velocityY:0};
}
function atGrip(q:Way,e:ExoSurface,s:WorldClimbable){
  const a=actor(q,e);
  return canopySupportReachableV112(a,s,[]);
}
function nearest(q:Way,e:ExoSurface){
  let best:Handhold|undefined,near=Infinity;
  for(const g of q.site.lanes.grips){
    const d=Math.hypot(q.x-g.x,q.z-g.z);
    if(d<near&&insideLane(g,q.x,q.z,.34)&&atGrip(q,e,g.source)){
      best=g;near=d;
    }
  }
  return best;
}
export function findGrip(e:ExoSurface,b:StarNode){
  const q=position(e,b);
  if(!q||e.perch?.mode==='drop')return;
  if(clinging(e))return q.site.lanes.grips.find(g=>g.source.id===e.perch!.support);
  return nearest(q,e);
}
function perch(mode:Perch['mode'],lift:number,support:string|null=null,v=0,swing:Perch['swing']=null):Perch{
  return {mode,lift,v,support,swing};
}
function stepOnto(e:ExoSurface,q:Way,deck:Deck){
  e.perch=perch('deck',on(e,q,deck.y),deck.source.id);
}
function put(e:ExoSurface,q:Way,x:number,z:number){
  if(q.site.blocked(q,{x,z}))return false;
  const at=q.site.point(x,z);
  e.lat=at.lat;e.lon=at.lon;e.floor=q.site.height(x,z);
  q.x=x;q.z=z;
  return true;
}

/** Grasp/release is deliberate. Walking past a line never takes the
 * movement controls. A climb costs effort from the normal stamina pool. */
export function grasp(e:ExoSurface,b:StarNode){
  const q=position(e,b);
  if(!q||e.perch?.mode==='drop')return;
  if(clinging(e)){
    const d=deckBelow(q.site.lanes,q.x,q.z,here(q,e)+.31);
    if(d&&d.y>=here(q,e)-.29)stepOnto(e,q,d);
    else e.perch=perch('drop',e.perch!.lift);
    return 'Prise relâchée';
  }
  const g=nearest(q,e);
  if(!g)return;
  const from=here(q,e);
  if(!put(e,q,q.x,g.z))return;
  e.perch=perch('climb',on(e,q,from),g.source.id);
  // Take the slack up. An idle grasp from a deck must not be read as
  // a new landing by the first 120 Hz pendulum substep.
  const body=actor(q,e);
  const swing=attachCanopySwingV112({...body,y:body.y-6},g.source);
  e.motion=0;
  e.perch=perch(swing?'swing':'climb',on(e,q,from)+(swing?6*U:0),g.source.id,0,swing);
  return swing?'Ligne saisie · Avancer pour monter, gauche ou droite pour se balancer':'Prise saisie · Avancer pour monter, reculer pour descendre';
}

function onLine(e:ExoSurface,q:Way,p:Perch,c:Controls,dt:number){
  const l=q.site.lanes,g=l.grips.find(v=>v.source.id===p.support);
  if(!g){e.perch=perch('drop',p.lift);return;}
  const intent=clamp(c.forward,-1,1);
  if(p.swing){
    const platforms=l.decks.filter(d=>Math.abs(g.z-d.z)<=d.d*.5+.17).map(d=>d.source);
    const step=stepCanopySwingV112(p.swing,actor(q,e),g.source,{moveAxis:c.right,climbAxis:-intent},
      dt,platforms,l.floor);
    const {x,y,width,height}=step.body;
    if(!put(e,q,fieldX(x+width/2),g.z)){e.perch=perch('drop',p.lift);return;}
    p.swing=step.swing;p.lift=on(e,q,(l.floor-y-height)*U);
    if(step.detached){
      const deck=deckBelow(l,q.x,q.z,here(q,e)+.0001);
      if(deck&&deck.y>=here(q,e)-.04)stepOnto(e,q,deck);
      else if(step.grounded||p.lift<=.001)delete e.perch;
      else e.perch=perch('drop',p.lift);
    }
    return;
  }
  const next=clamp(here(q,e)+intent*dt*2.88*g.source.climbSpeedMultiplier,
    Math.max(0,g.y-g.h-1.42),Math.max(0,g.y-.48));
  if(intent<0&&next<=Math.max(0,g.y-g.h-1.42)+.001){e.perch=perch('drop',on(e,q,next));return;}
  if(intent>0&&!c.sprint){
    const d=deckBelow(l,q.x,q.z,next);
    if(d&&d.y>here(q,e)+.0001){stepOnto(e,q,d);return;}
  }
  p.lift=on(e,q,next);
  // A stride at the top reaches the end of the adjacent bough.
  if(intent>0&&next>=g.y-.481){
    const deck=deckBelow(l,q.x,q.z,g.y+.58);
    if(deck&&deck.y>=next-.53)stepOnto(e,q,deck);
  }
}

/** Call after the normal horizontal sweep. Stepping off a limb
 * continues with the gravity of that body, including over water. */
export function settleFeet(e:ExoSurface,b:StarNode,c:Controls,dt:number,previousFloor:number){
  const q=position(e,b),p=e.perch;
  if(!q||c.airborne||c.ride){
    if(p)delete e.perch;
    return;
  }
  if(p&&clinging(e)){onLine(e,q,p,c,dt);return;}
  const depth=q.site.origin.level-e.floor;
  let y=(p?.lift??0)+previousFloor-q.site.origin.level;
  if(p&&(p.mode==='drop'||p.mode==='deck')){
    const v=p.v-gravityOf(b)*dt,next=y+v*dt;
    const d=deckBelow(q.site.lanes,q.x,q.z,y+.02);
    if(d&&d.y>=next-.002&&d.y> -depth+.001){stepOnto(e,q,d);return;}
    if(next>Math.max(-depth,-.95)+.002){
      e.perch=perch('drop',next+depth,null,v);
      return;
    }
    y=next;
  }
  if(depth>1.18){
    // Swimming is driven by the direction of the gaze. Resting lets
    // the body rise; the mask does not set the swimming direction.
    const pitch=Math.sin(e.pitch)*c.forward;
    const dive=Math.abs(pitch)>.1?pitch*2.75:c.sprint&&c.forward?.08:.72;
    const rise=clamp(y+depth+dt*dive,0,depth-1.18);
    e.perch=perch('swim',rise);
  }else if(p)delete e.perch;
}
export function gripEffort(e:ExoSurface,b:StarNode,c:Controls){
  if(!clinging(e))return 0;
  const grip=findGrip(e,b);
  if(!grip)return 0;
  const k=e.perch?.swing?Math.abs(c.right)*3+Math.abs(c.forward)*4:0;
  return (grip.source.staminaPerSecond+k)/60;
}
export function letGo(e:ExoSurface){
  if(clinging(e))e.perch=perch('drop',e.perch!.lift);
}
export function releaseVelocity(e:ExoSurface){
  const swing=e.perch?.swing;
  if(!swing)return;
  const v=releaseCanopySwingV112(swing);
  return {x:v.velocityX*U,y:-v.velocityY*U};
}

/** One-way decks accept descending feet only. */
export function landingDeck(b:StarNode,p:ExoPoint,top:number){
  const q=fieldAtlas(b)?.locate(p);
  if(!q?.site.lanes)return;
  const d=deckBelow(q.site.lanes,q.x,q.z,top-q.site.origin.level);
  if(d)return {deck:d,height:q.site.origin.level+d.y};
}
export function restOnDeck(b:StarNode,e:ExoSurface,top:number){
  const q=position(e,b),at=landingDeck(b,e,top);
  if(q&&at&&at.height>e.floor+.001)stepOnto(e,q,at.deck);
}

export function validPerch(e:ExoSurface,b:StarNode){
  const p=e.perch,q=position(e,b);
  if(!p||!q||Object.keys(p).sort().join()!=='lift,mode,support,swing,v'||
    !Number.isFinite(p.lift)||p.lift<0||p.lift>30||!Number.isFinite(p.v)||p.v>0||p.v< -100)return false;
  const l=q.site.lanes;
  if(p.mode==='drop')return p.swing===null&&p.support===null&&here(q,e)<=15;
  if(p.v!==0)return false;
  if(p.mode==='swim')return p.swing===null&&p.support===null&&here(q,e)<=-1.18+1e-5;
  if(p.mode==='deck')return p.swing===null&&l.decks.some(d=>
    p.support===d.source.id&&insideLane(d,q.x,q.z,.1701)&&Math.abs(d.y-here(q,e))<.001);
  const g=l.grips.find(a=>a.source.id===p.support);
  if(!g||Math.abs(q.z-g.z)>.002)return false;
  if(p.mode==='climb')return p.swing===null&&insideLane(g,q.x,q.z,.341)&&
    here(q,e)>=g.y-g.h-1.43&&here(q,e)<=g.y+.02;
  return p.mode==='swing'&&!!p.swing&&Object.keys(p.swing).sort().join()==='angle,angularVelocity,length,supportId'&&
    isCanopySwingSnapshotV112(p.swing)&&canopySupportReachableV112(actor(q,e),g.source,[],p.swing);
}
