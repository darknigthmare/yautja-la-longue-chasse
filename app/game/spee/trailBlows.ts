import {hydraHeadLeftWoundedV1} from '../systems/huntPlanetCodeV1';
import {HYDRA_HEADS,strikeHydraHead} from '../systems/hydraHeads';
import {expansionBossResistanceV1,registerExpansionBossHitV1} from '../systems/expansionBossSignaturesV1';
import {distance,inReach,delta} from './fieldActors';
import {deployed} from './trailState';
import type {TrailFrame} from './trailFight';
import {promise} from './trailGround';

function head(f:TrailFrame){
  const {p,t,eye}=f,b=t.boss,v=b.heads!;
  // Aim horizontally across the span of the three necks. A missing
  // head no longer intercepts a hit or starts its associated attack.
  const side=Math.sin(delta(eye,b))*distance(eye,b)/(p.boss.width*.34);
  const preferred=side<-.42?2:side>.42?1:0;
  const target=HYDRA_HEADS[preferred];
  return v[target]>0?target:v.target;
}
function strike(f:TrailFrame,vulnerability:number){
  const {p,t,input,out}=f,b=t.boss,m=b.memory,blow=input.blow!;
  const weapon=input.weapon??blow.weapon;
  let amount=blow.damage*vulnerability;
  if('signature' in m&&m.signature){
    amount*=expansionBossResistanceV1(m.signature,weapon);
    const change=registerExpansionBossHitV1(m.signature,weapon);
    m.signature=change.state;
    if(change.events.length)out.message=change.events[0].text;
  }
  if(b.heads){
    const target=head(f);
    promise(f,{headLeftWounded:hydraHeadLeftWoundedV1(b.heads,target,p.boss.max)});
    b.heads=strikeHydraHead({...b.heads,target},amount);
    b.hp=HYDRA_HEADS.reduce((n,id)=>n+b.heads![id],0);
  }else b.hp=Math.max(0,b.hp-amount);
  t.strike??=t.ticks;
  if(input.ranged)promise(f,{bossStruckFromRange:true});
  b.hit=14;
  if(!b.hp){
    t.proof.push({id:'target',at:t.ticks,x:b.x,z:b.z,y:p.site.height(b.x,b.z)-p.site.origin.level+52/60});
    t.death=t.ticks;t.close=!input.ranged;
    b.locked=false;b.move=null;b.dash=b.warn=0;b.lift=0;
    out.save=true;
    out.message=p.mission.targetName+' · Rejoignez la prise';
  }
}
/** Compare the first surface of each body. A suspended target starts at
 * its real altitude. Empty air under a wing cannot intercept a shot. */
export function firstContact({p,t,eye}:Pick<TrailFrame,'p'|'t'|'eye'>,blow:Parameters<typeof inReach>[5]){
  const {site}=p,b=t.boss;
  let slot=-1,best=Infinity;
  for(let i=0;i<t.party.length;i++){
    const a=t.party[i],c=p.force[i];
    if(!a.hp||!deployed(p,t,c)||!inReach(site,eye,a,c.height,c.width,blow,c.y))continue;
    const d=Math.max(0,distance(eye,a)-c.width*.5);
    if(d<best){best=d;slot=i;}
  }
  if(t.entry!==null&&b.hp&&!b.buried){
    const d=Math.max(0,distance(eye,b)-p.boss.width*.5);
    if(d<best&&inReach(site,eye,b,p.boss.height,p.boss.width,blow,b.lift))
      return {slot:-1,distance:d};
  }
  if(slot!==-1)return {slot,distance:best};
}
/** A single active swing or real shot may be spent only once across
 * the ambient ecosystem, the V34 force and the boss. */
export function blows(f:TrailFrame,vulnerability:number){
  const {p,t,input,out}=f,b=t.boss,blow=input.blow;
  if(!blow||blow.struck||t.ritual)return;
  if(b.locked&&input.energy){out.message='Énergie bloquée · Armes cinétiques';return;}
  const hit=firstContact(f,blow);
  if(!hit)return;
  const {slot}=hit;
  if(slot===-1){strike(f,vulnerability);return;}
  if(input.energy)t.plasma=true;
  const a=t.party[slot];
  a.hit=23;a.hp=Math.max(0,a.hp-blow.damage);
  const g=p.force[slot];
  if(!a.hp){
    t.kills.push({index:slot,at:t.ticks,close:!input.ranged});
    if(t.kills.length===p.hunt)out.save=true;
    out.message=g.name+' · Neutralisé';
  }
}
