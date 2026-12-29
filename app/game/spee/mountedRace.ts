import {M} from './convoyPad';
import {MOBILITY_YARD as yard,mobilityYardNpcs,courseCollision} from '../systems/mobility/course';
import {MOUNT_TOURNAMENT_BOND_V156 as requiredBond,MOUNT_TOURNAMENT_MAX_TICKS_V156 as deadline,
  MOUNT_TOURNAMENT_MAX_IMPACTS_V156 as allowed,MOUNT_TOURNAMENT_CHARGE_GATE_V156 as charge,
  mountTournamentScoreV156} from '../systems/mobility/mountTournamentV156';
import {STEED,activeMount,mountStats,amend,type Carry} from './exoMounts';
import {exoHuntBody,sameExoWorld,type ExoWorld} from './exoBestiary';
import {makeTerrain,rangeTo,travel,wrap,surfaceFrame,type ExoPoint} from './exoTerrain';
import {ruinsNear,RUIN_RADIUS} from './exoRuins';
import {mul} from './starCatalog';
import type {SpeeState} from './simulation';

export {yard,charge,requiredBond,allowed,deadline};
const Hz=60,turn=Math.PI*2;
const steppe=mountStats(STEED)!;
/** Convert the V156 course with its own speed calibration. 107 yard
 * units per second at full gallop equals the existing steed's 17.5 m/s.
 * Keep metres in the world and course units in the rules and traffic. */
export const metres=M;
export const beacons=[...yard.checkpoints,yard.depot];
export const sectorLength=beacons.map((g,i)=>{
  const p=beacons.at(i-1)!;
  return metres*Math.hypot(g.x-p.x,g.y-p.y);
});
export const raceLength=sectorLength.reduce((a,b)=>a+b,0);
export type Origin=ExoWorld&ExoPoint&{heading:number;side:1|-1};
export type TrackPoint={x:number;y:number};
export function toWorld(o:Origin,p:TrackPoint,r:number){
  const u=p.x-yard.depot.x,v=(p.y-yard.depot.y)*o.side;
  const {lat,lon}=travel(o,o.heading+Math.atan2(v,u),Math.hypot(u,v)*metres,r);
  return {lat,lon};
}
export function fromWorld(o:Origin,p:ExoPoint,r:number){
  const {distance:d,bearing}=rangeTo(o,p,r),u=bearing-o.heading;
  return {x:yard.depot.x+Math.cos(u)*d/metres,y:yard.depot.y+Math.sin(u)*d*o.side/metres};
}
const turnRadius=55;
const maxAdvance=.55;
const apart=(a:TrackPoint,b:TrackPoint)=>Math.hypot(a.x-b.x,a.y-b.y);

export type TimeTrial={start:Origin;id:string;practice:boolean;ticks:number;impacts:number;cool:number;
  times:number[];meters:number;traffic:[number,number];seat:Carry;offset:TrackPoint;countdown:number};
export type Cause='finish'|'withdraw'|'elapsed'|'impacts'|'ejected'|'interrupted';
export type Receipt={id:string;name:string;kind:string;start:Origin;practice:boolean;ticks:number;
  times:number[];impacts:number;meters:number;cause:Cause;first:boolean};
export type Trophy={id:string;name:string;place:Origin;ticks:number;impacts:number};
export type Racing={version:1;run:TimeTrial|null;started:number;finished:number;winners:Trophy[];recent:Receipt[]};
export type RaceOrder='practice'|'enter'|'leave';
export type RaceNote={ok:boolean;text:string};
const no=(text:string)=>({ok:false,text});
const yes=(text:string)=>({ok:true,text});
export const races=():Racing=>({version:1,run:null,started:0,finished:0,winners:[],recent:[]});
export const entered=(s:SpeeState)=>s.racing?.run;
export const champion=(s:SpeeState,id:string)=>s.racing?.winners.some(win=>win.id===id)??false;
export const timeText=(ticks:number)=>(ticks/Hz).toFixed(2).replace('.',',')+' s';
export const maxTicks=(r:Pick<TimeTrial,'practice'>)=>r.practice?deadline*3:deadline;
const cloneSeat=(c:Carry):Carry=>({...c,at:{lat:c.at.lat,lon:c.at.lon},stride:c.stride%turn});

export function refusal(s:SpeeState,seat:Carry|undefined,elite:boolean,practice:boolean){
  if(entered(s))return 'Épreuve déjà ouverte';
  const m=s.stable&&activeMount(s.stable),e=s.space?.exo;
  if(!m||!seat||!m.at||!e?.onFoot||s.phase!=='space')return 'Montez d’abord votre animal à la surface';
  if(e.underground||s.space?.interstellar?.systemId!==m.at.system||m.at.body!==e.body)return 'Retrouvez un terrain dégagé';
  if(m.down||m.health<mountStats(m.kind)!.health*.7||seat.breath<55)return 'Soins ou repos nécessaires';
  if(seat.pace>=6*metres)return 'Arrêtez la monture au départ';
  if(!practice){
    if(m.kind!==STEED)return 'Le tournoi est réservé aux destriers des clans';
    if(m.bond<requiredBond)return 'Lien requis · '+requiredBond+' %';
    if(!elite)return 'Rang Elite sans sanction requis';
  }
  return '';
}

/** A temporary light course, on the actual planet with no flattening. Test
 * both hands, then rotate. Avoid the shuttle, excavations, steep grades,
 * settlements and the arena grounds. Only invoked when the player signs up. */
export function findStart(s:SpeeState,heading:number,slope:number){
  const log=s.space!,e=log.exo!;
  const w={system:log.interstellar!.systemId,body:e.body},body=exoHuntBody(w)!;
  const t=makeTerrain(body,log.exoDigs,w.system,log.exoGalleries),r=body.radius;
  const ruins=ruinsNear(w,e,165,t);
  const clear=(q:ExoPoint)=>{
    if(ruins.some(({site})=>rangeTo(q,site,r).distance<RUIN_RADIUS+4))return false;
    if(e.ship&&rangeTo(q,e.ship,r).distance<8||t.builtOver(q,3))return false;
    const p=mul(surfaceFrame(q).up,r);
    if(t.cut(p.x,p.y,p.z)>0||t.opening(p.x,p.y,p.z))return false;
    const country=t.country;
    return !country||country.local(p.x,p.y,p.z).far>country.edge+5;
  };
  if(!clear(e))return;
  function usable(start:Origin){
    for(let i=0;i<beacons.length;i++){
      const a=beacons.at(i-1)!,b=beacons[i],n=Math.ceil(sectorLength[i]/1.25);
      let h=0;
      for(let j=0;j<=n;j++){
        const p=toWorld(start,{x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n},r);
        if(!clear(p))return false;
        const height=t.footing(p);
        if(j&&Math.abs(height-h)>slope*.84*sectorLength[i]/n)return false;
        h=height;
      }
    }
    return true;
  }
  for(const off of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6])for(const side of [1,-1] as const){
    const from:Origin={...w,lat:e.lat,lon:e.lon,heading:wrap(heading+off*turn/12),side};
    if(usable(from))return from;
  }
}
export function startRace(s:SpeeState,seat:Carry|undefined,elite:boolean,practice:boolean):RaceNote{
  const blocked=refusal(s,seat,elite,practice);
  if(blocked)return no(blocked);
  const m=activeMount(s.stable!)!,start=findStart(s,s.space!.exo!.heading,mountStats(m.kind)!.slope);
  if(!start)return no('Pas de boucle praticable · cherchez une étendue plus dégagée');
  const book=s.racing??=races();
  book.started++;
  book.run={start,id:m.id,practice,ticks:0,impacts:0,cool:0,times:[],meters:0,traffic:[0,0],seat:cloneSeat(seat!),
    offset:{x:yard.depot.x,y:yard.depot.y},countdown:3*Hz};
  return yes(practice?'Balises d’exercice allumées':'Tournoi des Bêtes · au départ');
}
export const resultName:Record<Cause,string>={
  finish:'Sas atteint',withdraw:'Retrait',impacts:'Deux chocs',elapsed:'Hors temps',
  ejected:'Chute ou descente',interrupted:'Parcours interrompu',
};
export function endRace(s:SpeeState,reason:Cause):RaceNote{
  const b=s.racing,g=b?.run;
  if(!g||!b)return no('Aucune course en cours');
  const m=s.stable?.mounts.find(n=>n.id===g.id);
  const passed=reason==='finish'&&m&&!m.down&&m.id===s.stable?.active&&g.times.length===3&&g.ticks>=600&&
    timeline(g)&&g.meters>=minPath(4)&&
    g.ticks<=maxTicks(g)&&(g.practice||mountTournamentScoreV156(g.ticks,g.impacts))&&
    apart(g.offset,yard.depot)<=yard.depot.radius&&g.seat.pace<6*metres;
  const first=!!passed&&!g.practice&&!champion(s,m.id);
  const cause=reason==='finish'&&!passed?'interrupted':reason;
  b.run=null;
  const entry:Receipt={start:g.start,id:g.id,name:m?.name??'Monture',kind:m?.kind??STEED,practice:g.practice,
    ticks:g.ticks,times:g.times,impacts:g.impacts,meters:g.meters,cause,first};
  b.recent.unshift(entry);
  if(b.recent.length>16)b.recent.length=16;
  if(!passed)return no(resultName[cause]+' · '+g.times.length+' / 3 balises');
  b.finished++;
  if(!g.practice){
    const rank=b.winners.findIndex(n=>n.id===g.id);
    const stamp={id:g.id,name:m.name,place:g.start,ticks:g.ticks,impacts:g.impacts};
    if(rank<0)b.winners.push(stamp);
    else if(g.ticks<b.winners[rank].ticks||g.ticks===b.winners[rank].ticks&&g.impacts<b.winners[rank].impacts)b.winners[rank]=stamp;
    b.winners.sort((a,b)=>a.ticks-b.ticks||a.impacts-b.impacts);
  }
  if(first)s.stable=amend(s.stable!,g.id,{bond:Math.min(100,m.bond+5)});
  return yes(m.name+' · '+timeText(g.ticks)+(first?' · Barde de champion gagnée':g.practice?' · Exercice réussi':' · Tournoi réussi'));
}

export const shuttles=(g:TimeTrial)=>mobilityYardNpcs(g.traffic,g.offset);
export function postAt(i:number,side:number){
  const v=beacons[i];
  // A checkpoint is also a turn. A bar normal only to the incoming
  // segment would put its inner foot right on the outgoing lane.
  const d=side*66*Math.SQRT1_2;
  return {x:v.x+d,y:v.y+d*(i%2?-1:1)};
}
function closeContact(p:TrackPoint,convoys:readonly TrackPoint[]){
  return courseCollision(p.x,p.y)||convoys.some(v=>apart(p,v)<36)||
    beacons.some((_,i)=>[-1,1].some(side=>apart(p,postAt(i,side))<8.5));
}

/** The only driver is the normal mounted controller. Called once per physics
 * tick, after the world moved and before it charges actual travel to the mount. */
export function raceStep(s:SpeeState,c:Carry|undefined,sprint:boolean,airborne=false):RaceNote|undefined{
  const g=entered(s);
  if(!g)return;
  const e=s.space?.exo,m=s.stable&&activeMount(s.stable);
  if(!e?.onFoot||!c||m?.id!==g.id||m.down)return endRace(s,'ejected');
  if(e.underground||s.space?.interstellar?.systemId!==g.start.system||e.body!==g.start.body)return endRace(s,'interrupted');
  const body=exoHuntBody(g.start)!,r=body.radius,p=fromWorld(g.start,e,r),w=shuttles(g);
  if(g.countdown){
    g.countdown--;g.seat=cloneSeat(c);
    if(!g.countdown)return yes('Départ · première balise');
    return;
  }
  g.ticks++;
  if(g.ticks>maxTicks(g))return endRace(s,'elapsed');
  if(g.cool)g.cool--;
  for(const [i,cart] of w.entries())if(cart.state==='moving')g.traffic[i]++;
  const change=apart(g.offset,p)*metres;
  if(change>maxAdvance)return endRace(s,'interrupted');
  if(closeContact(p,w)||c.pace>3&&!e.motion&&!airborne){
    const was=toWorld(g.start,g.offset,r);
    if(change>1e-6){
      const d=rangeTo(was,e,r);
      e.heading=wrap(e.heading-travel(was,d.bearing,d.distance,r).turn);
    }
    e.lat=was.lat;e.lon=was.lon;e.motion=0;
    e.floor=makeTerrain(body,s.space.exoDigs,g.start.system,s.space.exoGalleries).footing(e);
    c.pace=0;g.seat=cloneSeat(c);
    if(g.cool)return;
    g.cool=42;g.impacts++;
    c.breath=Math.max(0,c.breath-9);g.seat.breath=c.breath;
    if(g.impacts>allowed&&!g.practice)return endRace(s,'impacts');
    return no('Choc · '+g.impacts+(g.practice?'':' / '+allowed));
  }
  g.meters+=change;g.offset=p;g.seat=cloneSeat(c);g.seat.at={lat:e.lat,lon:e.lon};
  const i=g.times.length;
  if(i<yard.checkpoints.length&&apart(p,beacons[i])<turnRadius){
    if(i===charge&&!g.practice&&(!sprint||c.winded||Math.min(c.pace,e.motion)<mountStats(m.kind)!.gallop*.75))return;
    g.times.push(g.ticks);
    return yes('Balise '+(i+1)+' · '+timeText(g.ticks)+(i===0&&!g.practice?' · Charge à la suivante':i===2?' · Arrêt au sas':''));
  }
  if(i===3&&!airborne&&apart(p,yard.depot)<=yard.depot.radius&&c.pace<6*metres&&g.ticks>=600)return endRace(s,'finish');
}

export function previewRace(s:SpeeState){
  const g=entered(s),e=s.space?.exo;
  if(!g||!e)return;
  const i=g.times.length,p=beacons[i],r=exoHuntBody(g.start)!.radius;
  const d=rangeTo(e,toWorld(g.start,p,r),r);
  const target=i===3?'Arrêt au sas':i===charge&&!g.practice?'Charge · Maj':'Balise '+(i+1)+' / 3';
  const needed=i===charge&&!g.practice?Math.ceil(steppe.gallop*.75*3.6):0;
  const t=(maxTicks(g)-g.ticks)/Hz;
  const front=fromWorld(g.start,travel(e,g.seat.heading,1,r),r);
  const nose=Math.atan2(front.y-g.offset.y,front.x-g.offset.x)*180/Math.PI;
  return {target,needed,nose,pace:e.motion,time:t,practice:g.practice,count:Math.ceil(g.countdown/Hz),times:g.times.slice(),
    impacts:g.impacts,gap:d.distance,off:wrap(d.bearing-e.heading),close:!!g.cool};
}

const fields=(v:unknown,n:number)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===n;
const bound=(n:number,lo:number,hi:number)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const tick=(n:number,max=1e11)=>Number.isSafeInteger(n)&&bound(n,0,max);
const id=(s:string)=>typeof s==='string'&&s.length>0&&s.length<=96;
const geo=(p:ExoPoint)=>bound(p.lat,-90,90)&&bound(p.lon,-180,180);
function origin(o:Origin){
  return fields(o,6)&&geo(o)&&id(o.system)&&id(o.body)&&!!exoHuntBody(o)&&
    (o.side===1||o.side===-1)&&bound(o.heading,-Math.PI,Math.PI);
}
// Lower bounds allow cutting each corner at either edge of a gate.
function minSector(i:number){
  const cut=(i?turnRadius:0)+(i<3?turnRadius:yard.depot.radius);
  return sectorLength[i]-cut*metres-.02;
}
function minPath(n:number){
  let d=0;
  for(let i=0;i<n;i++)d+=minSector(i);
  return d;
}
const timeline=(t:TimeTrial|Receipt)=>id(t.id)&&typeof t.practice==='boolean'&&origin(t.start)&&
  tick(t.ticks,maxTicks(t)+1)&&tick(t.impacts,t.ticks)&&bound(t.meters,0,t.ticks*.56)&&
  Array.isArray(t.times)&&t.times.length<=3&&t.meters>=minPath(t.times.length)&&
  t.times.every((n,i)=>tick(n,t.ticks)&&(n-(t.times[i-1]??0))*maxAdvance>=minSector(i));
function validSeat(c:Carry){
  return fields(c,6)&&fields(c.at,2)&&geo(c.at)&&bound(c.heading,-Math.PI,Math.PI)&&bound(c.pace,0,24)&&
    bound(c.breath,0,100)&&bound(c.stride,0,turn)&&typeof c.winded==='boolean';
}
function validWinner(t:Trophy){
  return fields(t,5)&&id(t.id)&&id(t.name)&&origin(t.place)&&mountTournamentScoreV156(t.ticks,t.impacts);
}
export function validRacing(s:SpeeState,b:Racing){
  if(!fields(b,6)||b.version!==1||!tick(b.started)||!tick(b.finished,b.started-Number(b.run!==null))||
    !Array.isArray(b.winners)||b.winners.length>b.finished||!b.winners.every(validWinner)||
    new Set(b.winners.map(n=>n.id)).size!==b.winners.length||!Array.isArray(b.recent)||
    b.recent.length!==Math.min(16,b.started-Number(b.run!==null)))return false;
  let finishes=0;
  for(const v of b.recent){
    if(!fields(v,11)||!timeline(v)||!id(v.name)||!id(v.kind)||!mountStats(v.kind)||
      typeof v.first!=='boolean'||typeof v.cause!=='string'||!Object.hasOwn(resultName,v.cause))return false;
    if(v.first&&(v.cause!=='finish'||v.practice))return false;
    if(v.cause==='finish'){
      if(v.times.length!==3||v.ticks<600||v.ticks>maxTicks(v)||v.meters<minPath(4)||
        (v.ticks-v.times[2])*maxAdvance<minSector(3))return false;
      if(!v.practice){
        const best=b.winners.find(w=>w.id===v.id);
        if(!best||v.kind!==STEED||best.ticks>v.ticks||!mountTournamentScoreV156(v.ticks,v.impacts))return false;
      }
      finishes++;
    }
  }
  const older=b.started-b.recent.length-Number(b.run!==null);
  if(b.finished<finishes||b.finished>finishes+older)return false;
  const g=b.run;
  if(g===null)return true;
  const m=s.stable&&activeMount(s.stable),e=s.space?.exo;
  if(!fields(g,12)||!timeline(g)||!validSeat(g.seat)||s.phase!=='space'||!e?.onFoot||e.underground||
    !m?.at||m.down||m.id!==g.id||s.space?.interstellar?.systemId!==g.start.system||e.body!==g.start.body||
    !sameExoWorld(m.at,g.start)||!g.practice&&(m.kind!==STEED||m.bond<requiredBond||g.impacts>allowed)||
    g.ticks>maxTicks(g)||!tick(g.cool,42)||!tick(g.countdown,180)||g.countdown&&g.ticks||
    g.seat.pace>mountStats(m.kind)!.gallop+.01||
    !fields(g.offset,2)||!bound(g.offset.x,0,yard.width)||!bound(g.offset.y,0,yard.height)||
    courseCollision(g.offset.x,g.offset.y)||!Array.isArray(g.traffic)||
    g.traffic.length!==2||!g.traffic.every(n=>tick(n,g.ticks)))return false;
  const last=g.times.length?beacons[g.times.length-1]:yard.depot;
  const spare=g.times.length?turnRadius:0;
  const distance=Math.max(0,apart(g.offset,last)-spare)*metres;
  if(distance>maxAdvance*(g.ticks-(g.times.at(-1)??0))+.02||g.meters+.02<minPath(g.times.length)+distance)return false;
  const r=exoHuntBody(g.start)!.radius;
  return apart(g.offset,fromWorld(g.start,e,r))*metres<.02&&rangeTo(e,g.seat.at,r).distance<.02;
}
