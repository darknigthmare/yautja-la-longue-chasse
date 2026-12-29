import type {SpeeState} from './simulation';
import {surfaceFrame,type ExoPoint} from './exoTerrain';
import {exoHuntBody,exoNiche,sameExoWorld} from './exoBestiary';
import {REGION_SIZE} from './habitatCells';
import {adult,bornTraits,climates,cribCount,fitError,floorCapacity,foodFor,kindAt,
  manifest,maxFood,nurserySeconds,petId,properName,quarantine,rescueWindow,stockPeriod,type Line,type Bay,type Pet} from './wildCargo';
import {validTrial} from './trialCircle';

const shape=(v:unknown,keys:string)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
  Object.keys(v).sort().join(' ')===keys.split(' ').sort().join(' ');
const range=(n:number,cap:number,min=0)=>Number.isFinite(n)&&n>=min&&n<=cap;
const count=(n:number,max=1e11)=>Number.isSafeInteger(n)&&range(n,max);
const coord=(p:ExoPoint)=>shape(p,'lat lon')&&range(p.lat,90,-90)&&range(p.lon,180,-180);
const identity=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<320;
const measurements='colour signs pace nerve';

function validLine(line:Line|null,key:string,generation:number){
  if(generation===0)return line===null;
  if(!line||!shape(line,'names parents elders')||!Array.isArray(line.names)||line.names.length!==2||
    !line.names.every(properName)||!Array.isArray(line.parents)||line.parents.length!==2||
    !Array.isArray(line.elders)||line.elders.length>4)return false;
  const ids=[...line.parents,...line.elders],world=key.split('/').slice(0,-2).join('/')+'/';
  return new Set([...ids,key]).size===ids.length+1&&ids.every(id=>{
    if(!identity(id)||!id.startsWith(world))return false;
    const seed=id.split('/').at(-1);
    return !!seed&&range(Number(seed),1)&&Number(seed)<1&&seed===String(Number(seed));
  });
}
function validPet(m:Pet,clock:number){
  if(!shape(m,'id name from niche kind seed generation line traits since bed stall age incubation mode quarantine '+
    'food health fatigue bond lessons outings healed fed rests wins losses rest cooldown nestRest strain rescue')||
    !range(m.strain,100)||!range(m.rescue,rescueWindow)||m.rescue>0&&m.bed!=='escort'||
    !properName(m.name)||!identity(m.id)||!count(m.generation,99)||!count(m.lessons,6)||
    !shape(m.from,'cell home site system body')||!coord(m.from.home)||!coord(m.from.site)||!shape(m.from.cell,'x y z')||
    !range(m.seed,1)||m.seed===1||!range(m.since,clock)||!Object.hasOwn(climates,m.mode)||typeof m.mode!=='string'||
    !count(m.stall,floorCapacity-1)||!['pen','egg','cradle','transport','escort'].includes(m.bed)||
    !range(m.age,adult)||!range(m.quarantine,quarantine)||!range(m.health,100,1)||
    ![m.food,m.bond,m.fatigue].every(n=>range(n,100))||!range(m.rest,24)||!range(m.cooldown,12)||!range(m.nestRest,180)||
    ![m.outings,m.healed,m.fed,m.rests,m.wins,m.losses].every(n=>count(n))||!shape(m.traits,measurements))return false;
  const {from,line}=m,{cell:c}=from,body=exoHuntBody(from);
  if(!body||![c.x,c.y,c.z].every(Number.isSafeInteger)||!identity(from.body)||!identity(from.system)||
    petId(from,m.seed)!==m.id||m.niche!==exoNiche(from,{seed:m.seed,hunter:foodFor(m)==='meat'}))return false;
  const centre=[c.x,c.y,c.z].map(k=>(k+.5)*REGION_SIZE);
  if(Math.abs(Math.hypot(...centre)-body.radius)>REGION_SIZE*Math.sqrt(3)/2+10)return false;
  for(const p of [from.home,from.site]){
    const {x,y,z}=surfaceFrame(p).up,r=body.radius;
    if(Math.hypot(x*r-centre[0],y*r-centre[1],z*r-centre[2])>=REGION_SIZE*2)return false;
  }
  const l=kindAt(from,m.niche),coat=bornTraits(m.seed);
  if(!l||l.id!==m.kind||Object.entries(coat).some(([k,v])=>m.traits[k as keyof typeof coat]!==v))return false;
  if(!validLine(line,m.id,m.generation)||m.generation===0&&m.age!==adult||m.generation>0&&l.kin)return false;
  if(m.bed==='egg'){
    if(m.age!==0||m.incubation<=0||!range(m.incubation,nurserySeconds(m))||m.quarantine)return false;
  }else if(m.incubation!==0)return false;
  if(m.bed==='escort'&&(!m.lessons||!m.outings||m.quarantine))return false;
  return m.bed==='pen'||m.bed==='egg'||(m.age===adult&&!m.rest);
}

/** A slot owns both ends of a transfer. Never restore an orphaned carrier
 * marker, a swapped world, a forged coat or an already-paid round. */
export function validBay(b:Bay,s:SpeeState){
  if(!shape(b,'version clock serial residents caravan stock garden records returns lost adoptions trial score best wins played')||
    b.version!==1||!range(b.clock,1e11)||!range(b.garden,stockPeriod)||!b.garden||
    !shape(b.stock,'fronds meat care')||!count(b.stock.fronds,maxFood)||!count(b.stock.meat,maxFood)||!count(b.stock.care,8)||
    ![b.serial,b.returns,b.lost,b.adoptions,b.score,b.best,b.wins,b.played].every(n=>count(n))||
    b.wins>b.played||b.best>115||b.score<b.best||b.score>b.played*b.best||
    !Array.isArray(b.records)||b.records.length!==b.returns+b.lost+b.adoptions||
    !b.records.every((n,i)=>shape(n,'id name kind generation line end time')&&identity(n.id)&&properName(n.name)&&identity(n.kind)&&
      count(n.generation,99)&&validLine(n.line,n.id,n.generation)&&['returned','lost','given'].includes(n.end)&&
      range(n.time,i?b.records[i-1].time:b.clock))||
    !Array.isArray(b.residents)||b.residents.length>floorCapacity||b.serial!==b.residents.length+b.returns+b.lost+b.adoptions||
    !b.residents.every(m=>validPet(m,b.clock)))return false;
  const unavailable=new Set<string>();
  let lost=0,given=0;
  for(let i=b.records.length-1;i>=0;i--){
    const r=b.records[i];
    if(unavailable.has(r.id))return false;
    if(r.end!=='returned'){unavailable.add(r.id);if(r.end==='lost')lost++;else given++;}
  }
  if(lost!==b.lost||given!==b.adoptions||b.residents.some(m=>unavailable.has(m.id)))return false;
  if(cribCount(b)>3||(['stall','name','id'] as const).some(k=>new Set(b.residents.map(m=>m[k])).size!==b.residents.length)||
    manifest(b).some(m=>fitError(s,b,m)))return false;
  const active=b.residents.filter(m=>m.bed==='cradle'||m.bed==='escort'),a=b.caravan;
  if(a===null){
    if(active.length)return false;
  }else{
    if(!shape(a,'id where at heading wait order')||!shape(a.where,'system body')||!exoHuntBody(a.where)||
      active.length!==1||active[0].id!==a.id||s.phase!=='space'||!s.space?.exo?.onFoot||
      s.space.interstellar?.systemId!==a.where.system||s.space.exo.body!==a.where.body||!coord(a.at)||
      !range(a.heading,Math.PI,-Math.PI)||a.wait!==(a.order==='stand')||!['follow','trail','stand'].includes(a.order)||
      a.order==='trail'&&active[0].lessons<3||a.order==='stand'&&active[0].lessons<2||
      active[0].bed==='cradle'&&(!active[0].outings&&!sameExoWorld(active[0].from,a.where)||a.order!=='follow'))return false;
  }
  return validTrial(b);
}
