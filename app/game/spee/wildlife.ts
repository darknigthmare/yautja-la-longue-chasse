import { VERDANT } from './geo.ts';
import type { SpeeState } from './simulation';
import { hash, type TerrainModel } from './terrainModel.ts';
import { weather } from './weather.ts';
import { craftBlocks, isHerdMemory, restoreHerd, stepHerd, type HerdMemory } from './herd.ts';
export { createHerd, herdStats, isHerdMemory, rememberHerd, type HerdMemory } from './herd.ts';

type Point={x:number;y:number;z:number};
type Individual=0|1;
type Soil='mud'|'stems'|'stone';
export type Animal=Point & {
  id:Individual; yaw:number; flee:number; escape:number;
  travel:number; count:number; stage:number;
};
export type Track=Point & {
  id:number; animal:Individual; yaw:number; time:number; soil:Soil; quality:number;
};
type Evidence=Track & {readAt:number; ambiguous:boolean};
export type Wildlife={
  time:number; animals:Animal[]; tracks:Track[]; evidence:Evidence[];
  herd:HerdMemory;
  retired:number[]; observed:Individual|null; lastContact:number|null;
};
export type WildlifeCue={
  action:'read'|'observe'|null; label:string; detail:string;
  bearing:number|null; spread:number; count:number; contact:boolean;
};

const names=['Flanc clair','Dos rayé'];
const substrate={mud:'Boue',stems:'Tiges couchées',stone:'Gravier'};
const directions=['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'];
export const MAX_TRACKS=96;
const MAX_EVIDENCE=128;
const STRIDE=1.65;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const azimuth=(from:Point,to:Point)=>Math.atan2(to.x-from.x,from.z-to.z);
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const quadrant=(p:Point)=>Number(p.x>=0)+2*Number(p.z>=32);

function soilAt(m:TerrainModel,x:number,z:number):Soil {
  const cover=m.kindAt(x,z);
  if(cover==='rock'||hash(Math.floor(x/4),Math.floor(z/4),m.seed+91)>.85&&z>22) return 'stone';
  return cover==='grass'&&(z<15.5||x>-4)?'mud':'stems';
}

function retire(w:Wildlife,t:Track) {
  w.retired[t.animal*4+quadrant(t)]++;
}

// Each parity belongs to one individual. The monotone step count survives
// retirement, so an old reading cannot attach to a new footprint.
function deposit(w:Wildlife,m:TerrainModel,a:Animal) {
  if(w.tracks.length===MAX_TRACKS) retire(w,w.tracks.shift()!);
  const id=2*a.count+a.id;
  a.count++;
  w.tracks.push({id,animal:a.id,x:a.x,y:a.y,z:a.z,yaw:a.yaw,time:w.time,
    soil:soilAt(m,a.x,a.z),quality:1});
}

export function createWildlife(m:TerrainModel,previous?:HerdMemory|null,s?:SpeeState):Wildlife {
  if(m.site.id!==VERDANT.id) throw new RangeError('Piste vivante réservée à Verdant');
  const w:Wildlife={time:0,animals:[],tracks:[],evidence:[],retired:Array(8).fill(0),observed:null,lastContact:null,
    herd:restoreHerd(m,previous,s)};
  function spawn(id:Individual,x:number,z:number,yaw:number) {
    const a={id,x,z,y:m.height(x,z),yaw,flee:0,escape:yaw,travel:0,count:0,stage:id};
    if(s&&(craftBlocks(s,x,z)||id===1&&distance(w.animals[0],a)<2.45)) clearLanding(s,m,a,w.animals[0]);
    w.animals.push(a);
    deposit(w,m,a);
  }
  spawn(0,-1.05,14.1,-2.36);
  spawn(1,-5.05,16.5,Math.PI);
  return w;
}

function eye(s:SpeeState) {return {...s.player,y:s.player.y+1.86};}

// Grazing patches are steering goals, not recorded paths. After crossing
// the log's western end both animals can choose among the same clearings.
function forage(a:Animal,m:TerrainModel) {
  if(a.stage===0) return {x:-5.15,y:0,z:18.3};
  if(a.stage===1) return {x:-5.1,y:0,z:24.6};
  const angle=hash(a.stage,a.id,m.seed+17)*2*Math.PI;
  return {x:Math.cos(angle)*5.8,y:0,z:44+Math.sin(angle)*5};
}

function safeStep(s:SpeeState,m:TerrainModel,a:Animal,other:Animal|undefined,p:Point) {
  if(p.x < -14||p.x>15||p.z<12||p.z>60||p.y<m.seaLevel||Math.abs(p.y-a.y)>.25) return false;
  if(other&&distance(p,other)<2.45&&distance(p,other)<distance(a,other)) return false;
  if(distance(p,s.player)<1.5&&distance(p,s.player)<distance(a,s.player)) return false;
  if(craftBlocks(s,p.x,p.z)) return false;
  for(const [x,z] of [[p.x,p.z],[p.x+.85,p.z],[p.x-.85,p.z],[p.x,p.z+.85],[p.x,p.z-.85]]) {
    const y=m.height(x,z);
    if(y<m.seaLevel||Math.abs(y-p.y)>.3||m.blocked(x,z,y)||m.floor(x,z)!==y) return false;
  }
  return true;
}

// An offset touchdown, including one in a v5 archive, can cover a first
// contact. Find the closest unoccupied footing before resuming the walk.
function clearLanding(s:SpeeState,m:TerrainModel,a:Animal,other?:Animal) {
  let best=Infinity,point:Point|undefined;
  for(let x=-14;x<=15;x++) for(let z=12;z<=60;z++) {
    const p={x,y:m.height(x,z),z},d=distance(a,p);
    if(d>=best||other&&distance(p,other)<2.45||distance(p,s.player)<1.5) continue;
    if(safeStep(s,m,a,other,p)) {point=p;best=d;}
  }
  if(point) Object.assign(a,point);
}

function move(s:SpeeState,m:TerrainModel,w:Wildlife,a:Animal,dt:number) {
  const other=w.animals[1-a.id];
  if(craftBlocks(s,a.x,a.z)) clearLanding(s,m,a,other);
  const range=distance(a,s.player);
  a.flee=Math.max(0,a.flee-dt);
  const history=w.herd.pair[a.id];
  const caution=a.stage>=2&&w.herd.visits?Math.min(history.flights,4)*.5:0;
  if(range<(s.cloak?2.5:6+caution)&&m.visiblePoint({...a,y:a.y+1.1},eye(s))) {
    if(!a.flee) {history.flights++;w.herd.flights++;}
    a.flee=3.8;
    a.escape=azimuth(s.player,a);
    if(a.stage<2&&a.z>22) a.stage=2;
  }
  let goal=forage(a,m);
  if(!a.flee&&distance(a,goal)<.9) {
    a.stage++;
    goal=forage(a,m);
  }
  const desired=a.flee?a.escape:azimuth(a,goal);
  const turn=(a.flee?4.8:2.6)*dt;
  const heading=a.yaw+Math.max(-turn,Math.min(turn,wrap(desired-a.yaw)));
  const stride=dt*(a.flee?4.8:a.id?1.13:1.28);
  for(const offset of [0,.38,-.38,.8,-.8,1.3,-1.3,1.9,-1.9,2.6,-2.6,Math.PI]) {
    const yaw=wrap(heading+offset);
    const x=a.x+Math.sin(yaw)*stride,z=a.z-Math.cos(yaw)*stride;
    const p={x,y:m.height(x,z),z};
    if(!safeStep(s,m,a,other,p)) continue;
    Object.assign(a,p,{yaw});
    a.travel+=stride;
    if(a.travel>=STRIDE*a.count) deposit(w,m,a);
    return;
  }
}

function sight(s:SpeeState,m:TerrainModel,confirm:boolean) {
  const from=eye(s);
  let focus:Animal|undefined, best=Infinity;
  for(const a of s.wildlife!.animals) {
    const d=distance(from,a),angle=Math.abs(wrap(azimuth(from,a)-s.yaw));
    const y=a.y+.94;
    const pitch=Math.abs(Math.atan2(y-from.y,d)-s.pitch);
    if(d>=(confirm?23:34)||angle>(confirm?.43:.88)||pitch>(confirm?.44:.64)) continue;
    const score=angle+pitch*.45+d*.005;
    if(score<best&&m.visiblePoint(from,{...a,y})) {focus=a;best=score;}
  }
  return focus;
}

export function stepWildlife(s:SpeeState,m:TerrainModel,dt:number) {
  const w=s.wildlife;
  if(!w||s.phase!=='foot'||!(dt>0)||!Number.isFinite(dt)) return;
  const rain=weather(m.site,s.epoch+s.physical/86400).precipitation;
  const decay={mud:(1+rain*4)/105,stems:(1+.55*rain)/135,stone:(1+rain)/55};
  const n=Math.ceil(dt*60), tick=dt/n;
  for(let i=0;i<n;i++) {
    w.time+=tick;
    let live=0;
    for(const t of w.tracks) {
      t.quality-=decay[t.soil]*tick;
      if(t.quality>0) w.tracks[live++]=t;
      else retire(w,t);
    }
    w.tracks.length=live;
    for(const a of w.animals) move(s,m,w,a,tick);
    stepHerd(s,m,w,tick);
  }
  if(sight(s,m,false)) w.lastContact=w.time;
}

export function wildMark(s:SpeeState,m:TerrainModel) {
  const w=s.wildlife;
  if(!w||s.phase!=='foot'||s.observed||!s.tracker||!s.mask||!s.charge||s.thermal) return;
  const from=eye(s);
  let result:{track:Track;ready:boolean}|undefined, best=Infinity;
  for(const t of w.tracks) {
    const d=distance(from,t),dy=t.y+.07-from.y;
    if(d>7+10*t.quality) continue;
    const angle=Math.abs(wrap(azimuth(from,t)-s.yaw));
    const pitch=Math.abs(Math.atan2(dy,d)-s.pitch);
    if(angle>1.08||pitch>.95||w.evidence.some(e=>e.id===t.id)) continue;
    const ready=!s.vertical&&Math.hypot(d,dy)<7&&angle<.55&&pitch<.42;
    const score=(ready?0:4)+angle+pitch+d*.09;
    if(score<best&&m.visiblePoint(from,{...t,y:t.y+.07})) {result={track:t,ready};best=score;}
  }
  return result;
}

function crossing(w:Wildlife,t:Track) {
  return w.tracks.some(b=>t.animal!==b.animal&&distance(b,t)<2.4&&b.quality>.18);
}
function sector(t:Track) {return Math.round(t.yaw*4/Math.PI);}
function direction(t:Track) {return directions[(sector(t)+8)%8];}
function clueText(t:Track,ambiguous:boolean) {
  if(t.quality<.24) return 'Contours effacés · direction perdue';
  if(ambiguous) return 'Deux passages · direction incertaine';
  return (t.quality>.72?'Passage récent':'Contour diffus')+' · '+direction(t)+' probable';
}

export function wildlifeNotes(w:Wildlife):string[] {
  const notes:string[]=[];
  const seen=new Set<number>();
  let reliable=false;
  for(let i=w.evidence.length-1;i>=0;i--) {
    const t=w.evidence[i];
    if(!seen.has(t.animal)) {
      const id=w.observed===t.animal?names[t.animal]:substrate[t.soil];
      notes.push('Lecture '+(i+1)+' · '+Math.floor(t.readAt)+' s · '+id+' · '+clueText(t,t.ambiguous));
      seen.add(t.animal);
    }
    if(!reliable&&!t.ambiguous&&t.quality>=.24) {
      reliable=true;
      if(i<w.evidence.length-1) notes.push('Dernier cap exploitable à '+Math.floor(t.readAt)+' s · '+direction(t));
    }
  }
  return notes;
}

export function wildlifeCue(s:SpeeState,m:TerrainModel):WildlifeCue {
  const w=s.wildlife;
  const cue:WildlifeCue={action:null,label:'Cherche dans la clairière',detail:'',bearing:null,spread:0,
    count:w?.evidence.length??0,contact:false};
  if(!w||s.phase!=='foot') return cue;
  cue.contact=!!sight(s,m,false);
  if(w.observed!==null) {
    cue.label='Individu observé · '+names[w.observed];
    cue.detail='Retour possible';
    return cue;
  }
  const last=w.evidence[w.evidence.length-1];
  if(last&&!last.ambiguous&&last.quality>=.24) {
    cue.bearing=sector(last)*Math.PI/4;
    cue.spread=Math.min(Math.PI/2,.45+.6*(1-last.quality)+(w.time-last.readAt)/90);
  }
  if(s.tracker) {
    const mark=wildMark(s,m);
    cue.label='Cherche des traces au sol';
    cue.detail=last?clueText(last,last.ambiguous):'Inspecte le sentier au sud de l’aire de pose.';
    if(mark) {
      cue.label=mark.ready?'Examiner la trace':'Approche et regarde le sol';
      cue.detail=substrate[mark.track.soil]+' · '+(crossing(w,mark.track)?'Deux passages':'Marque visible');
      if(mark.ready) cue.action='read';
    }
  } else if(!s.vertical&&sight(s,m,true)) {
    cue.action='observe';
    cue.label='Confirmer l’observation';
    cue.detail='Individu en vue';
  } else if(cue.contact) {
    cue.label='Vise le brouteur à moins de 23 m';
  } else if(w.lastContact!==null) {
    cue.label='Contact perdu';
    cue.detail='Dernier contact il y a '+Math.floor(w.time-w.lastContact)+' s';
  }
  return cue;
}

export function inspectWildlife(s:SpeeState,m:TerrainModel):WildlifeCue['action'] {
  const w=s.wildlife;
  if(!w||s.phase!=='foot'||s.vertical||s.observed||w.observed!==null) return null;
  if(s.tracker) {
    const mark=wildMark(s,m);
    if(!mark?.ready) return null;
    if(w.evidence.length===MAX_EVIDENCE) {
      // Always preserve the latest evidence per animal and every live
      // reading. The log holds more entries than the entire physical pool.
      const active=new Set(w.tracks.map(t=>t.id));
      const old=w.evidence.findIndex((e,i)=>!active.has(e.id)
        &&w.evidence.some((later,j)=>j>i&&later.animal===e.animal));
      w.evidence.splice(old,1);
    }
    w.evidence.push({...mark.track,readAt:w.time,ambiguous:crossing(w,mark.track)});
    return 'read';
  }
  const animal=sight(s,m,true);
  if(!animal) return null;
  w.observed=animal.id;
  w.lastContact=w.time;
  return 'observe';
}

const finite=(n:number,min:number,max:number)=>Number.isFinite(n)&&n>=min&&n<=max;
const counter=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const angle=(n:number)=>finite(n,-Math.PI,Math.PI);
export function isWildlife(value:unknown,m?:TerrainModel):value is Wildlife {
  if(!value||typeof value!=='object'||m&&m.site.id!==VERDANT.id) return false;
  const w=value as Wildlife;
  if(!isHerdMemory(w.herd,m)||!finite(w.time,0,1e10)||w.lastContact!==null&&!finite(w.lastContact,0,w.time)
    ||w.observed!==null&&w.observed!==0&&w.observed!==1
    ||!Array.isArray(w.animals)||w.animals.length!==2
    ||!Array.isArray(w.tracks)||w.tracks.length>MAX_TRACKS
    ||!Array.isArray(w.evidence)||w.evidence.length>MAX_EVIDENCE
    ||!Array.isArray(w.retired)||w.retired.length!==8||!w.retired.every(counter)) return false;
  function positioned(p:Point) {
    return finite(p.x,-14,15)&&finite(p.z,12,60)&&finite(p.y,-10,50)
      &&(!m||m.height(p.x,p.z)===p.y&&!m.blocked(p.x,p.z,p.y));
  }
  for(let i=0;i<2;i++) {
    const a=w.animals[i];
    if(!a||a.id!==i||!positioned(a)||!angle(a.yaw)||!angle(a.escape)
      ||!finite(a.flee,0,3.8)||!counter(a.stage)||!counter(a.count)||!a.count
      ||!finite(a.travel,0,4.81*w.time+.001)||Math.floor(a.travel/STRIDE)+1!==a.count) return false;
  }
  if(distance(w.animals[0],w.animals[1])<2.44) return false;
  const live=new Map<number,Track>();
  const tally=[0,0];
  const valid=(t:Track)=>t&&positioned(t)&&counter(t.id)&&angle(t.yaw)
    &&t.animal===t.id%2&&t.id<2*w.animals[t.animal].count
    &&finite(t.time,0,w.time)&&finite(t.quality,0,1)&&t.quality>0
    &&['mud','stems','stone'].includes(t.soil)&&(!m||soilAt(m,t.x,t.z)===t.soil);
  let time=0;
  for(const t of w.tracks) {
    if(!valid(t)||live.has(t.id)||t.time<time) return false;
    live.set(t.id,t);
    tally[t.animal]++;
    time=t.time;
  }
  for(let i=0;i<2;i++) {
    if(tally[i]+w.retired.slice(4*i,4*i+4).reduce((a,b)=>a+b)!==w.animals[i].count) return false;
  }
  const read=new Set<number>();
  time=0;
  for(const e of w.evidence) {
    if(!valid(e)||read.has(e.id)||!finite(e.readAt,Math.max(e.time,time),w.time)
      ||typeof e.ambiguous!=='boolean') return false;
    const t=live.get(e.id);
    if(t&&(t.x!==e.x||t.y!==e.y||t.z!==e.z||t.yaw!==e.yaw||t.time!==e.time||t.quality>e.quality)) return false;
    read.add(e.id);
    time=e.readAt;
  }
  return true;
}
