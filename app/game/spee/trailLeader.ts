import type {BossAttackDefinition} from '../types';
import {stepBossMechanics,type BossDecision,type BossEffect} from '../systems/huntSystems';
import {registerExpansionBossAttackV1,stepExpansionBossSignatureV1} from '../systems/expansionBossSignaturesV1';
import {isHuntCourseMissionV1} from '../systems/huntCourseV1';
import {disabledHydraAttacks} from '../systems/hydraHeads';
import {fieldX,FIELD_SCALE as U} from './fieldAtlas';
import {courseX} from './fieldLanes';
import {breach} from './trailBreach';
import {distance,lineClear,towards} from './fieldActors';
import {advance,aim,fire,hurt,type TrailFrame} from './trailFight';
import {clamp,deployed,dt,HZ} from './trailState';
import {dangers,phaseNumber,trailWeather,type Footing} from './trailGround';
import {hunter,intersectsDeck} from './trailPlan';

function impact(f:TrailFrame,e:BossEffect,line:boolean,vertical:number,feet:Footing){
  const {t,eye,out,p}=f,sign=eye.x>=t.boss.x?1:-1;
  switch(e.kind){
    case 'spawn-support':
      t.support??=t.ticks;out.message='Renforts dans l’arène';break;
    case 'armor-plate-broken':
      if(e.value>0){t.plates++;out.message='Plaque brisée · '+t.plates+' / 3';out.save=true;}
      break;
    case 'reveal-cloak':out.alert=true;out.message='Fusée de Vey · Camouflage révélé';break;
    case 'burrow-warning':out.message='La glace cède sous vos pas';break;
    case 'falling-ice':
      if(eye.x>=fieldX(p.arena.x)&&eye.x<=fieldX(p.arena.x+p.arena.width)&&feet.player.grounded)
        hurt(f,e.kind,8*hunter.enemyDamageMultiplier,false);
      break;
    case 'energy-lock':out.message='Impulsion du sanctuaire · Énergie bloquée';break;
    case 'duel-violation':t.duel=true;out.message='Le duel a été rompu';break;
    case 'purge-started':out.message='Purge dans 45 s · Coupez les trois consoles';out.save=true;break;
    case 'purge-cancelled':out.message='Purge interrompue · Trophée préservé';out.save=true;break;
    case 'purge-detonated':out.lost=true;out.message='Le sanctuaire a explosé';out.save=true;break;
    case 'hydra-tidal-surge':
      if(vertical<205*U&&line&&!f.input.safe){
        out.strain=e.value;out.push=sign*430*U;out.alert=true;out.message='Ressac de l’Hydre · Appui perdu';
      }
      break;
    case 'leviathan-rogue-wave':
      if(vertical<225*U&&line&&!f.input.safe){
        hurt(f,e.kind,e.value*hunter.enemyDamageMultiplier,false);
        out.push=sign*560*U;out.alert=true;out.message='La vague du Léviathan balaie le récif';
      }
      break;
    case 'hivemind-spore-pulse':
      out.charge=e.value;out.alert=true;out.message='Les spores épuisent la réserve du masque';break;
    case 'guardian-adaptive-warning':out.message='Rompez la ligne de vue du Gardien';break;
    case 'guardian-adaptive-evaded':out.message='Signal rompu · Champ évité';break;
    case 'guardian-adaptive-field':out.message='Brouillage actif · Passez aux lames';break;
    case 'mud-camouflage':out.message='La boue efface la trace thermique de Vey';break;
    case 'audio-decoy-pursuit':out.message='La cible suit le leurre';break;
  }
}
function release(f:TrailFrame,move:BossAttackDefinition,line:boolean,vertical:number){
  const {t,p,eye,out}=f,b=t.boss,r=distance(b,eye),m=b.memory;
  const power=b.power;
  const phaseIndex=phaseNumber(f);
  if('signature' in m&&m.signature){
    const shot=registerExpansionBossAttackV1(m.signature,{id:move.id,phaseIndex,
      targetX:courseX(b.aim.x),targetY:p.w.floorY-b.aim.y/U+58,floorY:p.w.floorY,
      metal:p.w.platforms.filter(a=>a.material==='metal')});
    if(m.missionId==='swamp-hydra'&&shot.state!==m.signature){
      b.pools=[...b.pools,b.aim.z].slice(-shot.state.zones.length);
    }
    m.signature=shot.state;
    if(shot.events[0])out.message=shot.events[0].text;
  }
  switch(move.behavior){
    case 'melee':
      if(line&&r<165*U&&vertical<135*U&&Math.cos(b.face-towards(b,eye))>.05)hurt(f,move.id,power);
      break;
    case 'charge':
      b.dash=Math.max(1,Math.round(move.rangePx*HZ/760));b.contact=false;
      return;
    case 'area':
      if(line&&r<move.rangePx*U&&vertical<clamp(move.rangePx*.45,155,270)*U)
        hurt(f,move.id,power,false);
      break;
    case 'burst':
      for(let i=-1;i<=1;i++)fire(f,b,move.id,p.boss.height*.64,620*U,power*.6,i*38*U);
      break;
    default:fire(f,b,move.id,p.boss.height*.64,(move.behavior==='disc'?720:650)*U,power);
  }
  b.move=null;
}
function rush(f:TrailFrame,vertical:number){
  const {p,t,eye}=f,b=t.boss,w=p.boss.width;
  const x=b.x+Math.cos(b.face)*760*U*dt,z=b.z+Math.sin(b.face)*760*U*dt;
  const barrier=advance(p.site,b,w,clamp(x,p.boss.lo,p.boss.hi),clamp(z,-14,14),760*U*dt,false,p.boss.height,0,p.boss);
  const stop=barrier||x<p.boss.lo||x>p.boss.hi||Math.abs(z)>14;
  if(barrier&&t.mission==='ice-cryostalker'){
    const pier=p.pillars.find(g=>!b.impact.includes(g.id)&&Math.abs(g.x-x)<g.w*.5+w*.36&&Math.abs(g.z-z)<g.d*.5+w*.36);
    if(pier){b.impact.push(pier.id);b.pillar=true;}
  }
  if(!b.contact&&distance(b,eye)<.6+w*.5&&vertical<150*U&&
    lineClear(p.site,b,p.boss.height*.6,eye,eye.high+.96)){
    hurt(f,b.move!,b.power);b.contact=true;
  }
  b.dash=stop?0:b.dash-1;
  if(!b.dash)b.move=null;
}
function position(f:TrailFrame,d:BossDecision,x:number,z:number){
  const {p,t}=f,b=t.boss;
  b.face=towards(b,{x,z});
  const v=dt*p.boss.speed*d.speedMultiplier;
  const r=distance(b,{x,z});
  const sign=b.memory.sequence%2?1:-1;
  const turn=d.movement==='retreat'?Math.PI:d.movement==='flank'?sign*(r>6?.57:1.04):0;
  if(d.movement==='hold'||(r<1.6&&!turn&&d.movement!=='burrow'))return;
  const speed=d.movement==='burrow'?v*2.7:d.movement==='charge'?v*1.35:v;
  advance(p.site,b,p.boss.width,clamp(b.x+Math.cos(turn+b.face),p.boss.lo,p.boss.hi),
    clamp(b.z+Math.sin(turn+b.face),-14,14),speed,true,p.boss.height,0,p.boss);
}

/** Return the damage multiplier for a blow reaching the leader this step.
 * Keep a running purge alive even if the body was struck down. */
export function leader(f:TrailFrame,feet:Footing){
  const {p,t,eye,input,out}=f,b=t.boss,site=p.site;
  const before=b.memory;
  if(t.entry===null||t.death!==null&&
    (before.missionId!=='volcano-bad-blood'||before.purgeSeconds===null||before.purgeResolved))return 1;
  b.hit=Math.max(0,b.hit-1);
  const target=aim(site,eye),r=distance(b,eye);
  const vertical=Math.abs(site.height(b.x,b.z)-site.origin.level+p.boss.height*.5+b.lift-target.y);
  const line=r<16&&lineClear(site,b,p.boss.height*.69+b.lift,eye,eye.high+.96);
  const visible=line&&r<900*U&&(!input.hidden||r<1.6);
  const signal=visible||r<2.8&&line;
  const pinned=before.missionId==='ruins-ancient-guardian'||before.missionId==='volcano-bad-blood';
  const lure=input.lure;
  const hears=lure&&distance(lure,b)<22&&p.site.inside(lure.x,lure.z);
  const step=stepBossMechanics(before,{
    heardAudioDecoys:hears?[{deviceId:lure.id,x:courseX(lure.x),y:lure.z/U,strength:1-distance(lure,b)/22}]:undefined,
    deltaSeconds:dt,elapsedSeconds:t.ticks*dt,healthRatio:b.hp/p.boss.max,
    distanceToPlayer:Math.hypot(r,vertical)/U,lineOfSight:visible,guardianHasSignal:signal,
    disabledHydraAttacks:b.heads?disabledHydraAttacks(b.heads):undefined,
    playerCloaked:input.hidden,playerOnHighGround:target.y>(70+58)*U,
    playerUsedEnergyWeapon:!!input.energy,playerUsedRangedWeapon:!!input.ranged,
    bossHitPillar:b.pillar,disabledConsoleId:t.pending,
    activeSupportCount:p.force.filter((c,i)=>t.party[i].hp>0&&deployed(p,t,c)).length,
    signature:isHuntCourseMissionV1(t.mission)?{step:stepExpansionBossSignatureV1,facts:{
      floorY:p.w.floorY,arena:p.arena,boss:{x:courseX(b.x)-p.boss.width*.5/U,width:p.boss.width/U},
      player:feet.player,playerInWater:feet.onWater,playerOnSand:feet.support==='sand',lineOfSight:visible,
      support:feet.deck??(feet.player.grounded?'floor':null),busy:!!b.move,immobilized:false,
    }}:undefined,
  });
  const d=step.decision,s=step.signature;
  b.pillar=false;t.pending=null;
  b.memory=step.state;b.thermal=d.thermalVisibility;b.locked=d.energyWeaponsLocked&&b.hp>0;
  b.buried=step.state.missionId==='ice-cryostalker'&&step.state.burrowed;b.lift=0;
  if(s){
    const previous='signature' in before?before.signature?.action:null;
    const action='signature' in step.state?step.state.signature?.action:null;
    if(action&&(!previous||previous.kind!==action.kind&&previous.kind!=='ridge'))b.depth=clamp(eye.z,-14,14);
    if(b.pools.length&&'signature' in step.state){
      const size=step.state.signature?.zones.length??0;
      if(size<b.pools.length)b.pools.splice(0,b.pools.length-size);
    }
    if(s.events[0])out.message=s.events[0].text;
    trailWeather(t)!.veil=s.veil;
    dangers(f,s,d.damageMultiplier);
  }
  for(const e of step.effects)impact(f,e,line,vertical,feet);
  if(!b.hp||out.lost)return 0;
  if(s?.takesAttack){
    b.move=null;b.dash=b.warn=0;
    if(s.body){
      const x=clamp(fieldX(s.body.x),p.boss.lo,p.boss.hi),z=breach(b)?.z??b.depth;
      if(Math.abs(x-b.x)>.01)b.face=towards(b,{x,z});
      // Under sand and in a leap the body may cross low scenery. At
      // emergence retain the last valid footprint if the centre is solid.
      if(!site.solid(x,z,p.boss.width*.36)&&!intersectsDeck(site,x,z,p.boss.width*.36,p.boss.height)){b.x=x;b.z=z;}
      b.lift=s.body.lift*U;b.buried=s.body.buried;
    }
  }else if(d.decoyTarget){
    b.move=null;b.dash=b.warn=0;
    position(f,d,fieldX(d.decoyTarget.x),d.decoyTarget.y*U);
  }else if(pinned&&!signal){
    b.move=null;b.dash=b.warn=0;
    if(before.sequence&&distance(b,b.aim)>.2)
      advance(site,b,p.boss.width,clamp(b.aim.x,p.boss.lo,p.boss.hi),clamp(b.aim.z,-14,14),p.boss.speed*.58*dt,true,p.boss.height,0,p.boss);
  }else if(b.dash)rush(f,vertical);
  else if(b.warn){
    if(!--b.warn){
      const move=p.mission.boss.attacks.find(a=>a.id===b.move)!;
      release(f,move,line,vertical);
    }
  }else{
    const move=p.mission.boss.attacks.find(a=>a.id===d.attackId);
    const x=s?.aimX!=null?fieldX(s.aimX):eye.x;
    if(move&&r<17){
      b.aim={x,z:eye.z,y:target.y};b.face=towards(b,b.aim);
      b.move=move.id;b.warn=Math.round(Math.max(.12,move.telegraphMs/1000)*HZ);
      b.power=move.damage*d.damageMultiplier*hunter.enemyDamageMultiplier;
    }else if(r<21)position(f,d,x,eye.z);
  }
  return d.vulnerabilityMultiplier;
}
