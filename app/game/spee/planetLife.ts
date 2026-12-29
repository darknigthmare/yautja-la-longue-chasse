import {mammals,type RegionalKind} from './regionalSpecies.ts';
import type { Site } from './geo.ts';
import type { EarthSpecies } from './planetEcology.ts';

const DAY=86400,year=365.2422,TAU=Math.PI*2;
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const utc=(y:number,m:number,d:number)=>(Date.UTC(y,m,d)-946728000000)/1000;
const birthMonth={deer:4,reindeer:4,boar:3,ibex:5,gazelle:4};
const gestation={deer:230,reindeer:225,boar:116,ibex:168,gazelle:165};
type Population=Site & {
  species:Exclude<EarthSpecies,'wolf'>;size:number;clock:number;wolf?:boolean;kind?:RegionalKind;
  route?:{calving:boolean};
};

export type Pressure={id:string;at:number;level:number};
export const pressureLimit=48;
const recovery=14*DAY;

// Disturbance is shared only inside the same herd. A single encounter
// produces a short alarm. Repeated flights leave a longer memory. Records
// remain date-addressed so a jump across a breeding window is reproducible.
export function disturb(history:Pressure[],id:string,t:number){
  const prev=history.findLast(p=>p.id===id&&p.at<=t);
  if(prev&&t-prev.at<68)return;
  const level=prev&&t-prev.at<recovery?Math.min(3,prev.level+1):1;
  while(history.length&&history.at(-1)!.at>t)history.pop();
  if(history.length>=pressureLimit)history.shift();
  history.push({id,at:t,level});
}
export function pressureAt(history:Pressure[],id:string,t:number){
  const p=history.findLast(p=>p.id===id&&p.at<=t);
  return p?p.level/3*clamp(1-(t-p.at)/recovery):0;
}

// A normalized daily biomass budget. Only the consumed part of the patch
// enters the herd. Moving away under pressure leaves shoots to regenerate.
// Samples are absolute in solar time, so repeating a frame cannot eat twice.
export function foodWeb(b:Population,t:number,stress=0,dependents=0,carrionDays=Infinity,trampled=0) {
  const d=t/DAY,daylight=Math.cos(TAU*(d+b.lon/360));
  const summer=Math.sin(TAU*(d-79)/year)*Math.sin(Math.PI*b.lat/180);
  const growth=clamp(.66+.29*summer+.14*(b.clock-.5)-(b.biome==='desert'?.22:0));
  const remains=clamp(1-carrionDays/8);
  const recycled=.08*(1-remains)*clamp(1-carrionDays/32);
  const flowers=clamp((growth-.32)*2.5)*clamp(.6+summer)*(1-trampled);
  const pollination=flowers*clamp(.5+.5*daylight);
  const available=clamp(growth+recycled+.025*pollination)*(1-trampled);
  const appetite=(b.size+1+.38*dependents)*.025*(1+(b.species==='boar'?-1:1)*daylight);
  const consumed=Math.min(available,appetite*(1-.82*stress));
  const forage=available-consumed;
  const bloom=clamp((forage-.32)*2.5)*clamp(.6+summer);
  return {available,consumed,forage,remains,recycled,bloom,pollination,stress,trampled};
}
export function pasture(b:Population,t:number){return foodWeb(b,t).forage;}

export const wolfSlot=8,youngSlot=9,yearlingSlot=10;
export type Rescue={id:string;at:number};
export function lifeCycle(b:Population,t:number,rescues:Rescue[],history:Pressure[]=[]) {
  const alaska=b.route?.calving&&b.species==='reindeer';
  const date=new Date(946728000000+t*1000);
  let y=date.getUTCFullYear();
  // Authored migrations retain their precise calving dates. The previous
  // northern calendar shifted southern births into the following year when
  // the month crossed December. Always address a real month in the birth year.
  const profile=!b.route&&b.kind?mammals[b.kind]:undefined;
  const peak=profile?(profile.peak||1+Math.floor(b.clock*12))-1:birthMonth[b.species];
  const month=(peak+(b.lat<0?6:0))%12;
  const days=profile?.days??gestation[b.species];
  const interval=profile?.interval??1;
  const due=alaska?25:5+Math.floor(b.clock*21);
  if(t<utc(y,month,due))y--;
  y-=(y+Math.floor(b.clock*interval))%interval;
  const first=alaska?3600:DAY*(.75-b.lon/360+.06*b.clock);
  const retain=interval>1||b.route?.calving||!b.route&&b.lat>0&&b.size===3&&b.clock>.55;
  // A cohort has one identity from birth to departure. Productive bands
  // keep it for a second summer, so two cohorts can coexist briefly.
  function cohort(year:number){
    const birth=utc(year,month,due),mating=birth-days*DAY;
    const id=b.id+'-'+youngSlot+'-'+year;
    // The dry-steppe herd can also use its nocturnal reserve. Sampling
    // just the UTC midday grazing pulse would rule out every birth there.
    const matingFood=b.route&&b.species==='gazelle'?pasture(b,mating-DAY*b.lon/360):pasture(b,mating);
    const born=(!b.route||b.route.calving)&&b.size>=3&&matingFood>.17&&pasture(b,birth)>.2&&
      pressureAt(history,b.id,mating)<.6&&pressureAt(history,b.id,birth)<.6;
    let end=born?birth+(retain?496:242)*DAY:birth;
    let ambush=Infinity,interruption=Infinity;
    if(b.wolf&&born){
      const winter=alaska?utc(year+1,2,20):birth+202*DAY;
      const attempt=winter+((first-winter)%DAY+DAY)%DAY+30;
      if(pasture(b,attempt)<.58+.1*pressureAt(history,b.id,attempt)&&attempt<end){
        ambush=attempt;
        const rescue=rescues.find(r=>r.id===id&&r.at<=t&&r.at>=ambush-68&&r.at<ambush+6);
        if(rescue)interruption=rescue.at;
        else end=ambush+6;
      }
    }
    const killed=Number.isFinite(ambush)&&t>=end&&end===ambush+6;
    return {birth,end,id,ambush,interruption,born,killed};
  }
  const current=cohort(y);
  const {birth,end,id,ambush,interruption}=current;
  const previous=retain&&interval===1?cohort(y-1):null;
  const yearling=previous&&t<previous.end+180&&previous.born?previous:null;
  const stamp=history.findLast(p=>p.id===b.id&&p.at<=t);
  const stress=pressureAt(history,b.id,t);
  // Trampling flattens the local cover. Shoots recover over 18 hours and
  // survivors avoid the patch for several days after the last disturbance.
  const trampled=stamp?.level?stamp.level*.18*clamp(1-(t-stamp.at)/(18*3600))**2:0;
  const death=current.killed?end:previous?.killed?previous.end:-Infinity;
  const dependents=Number(t<end)+Number(!!yearling&&t<yearling.end);
  const web=foodWeb(b,t,stress,dependents,(t-death)/DAY,trampled);
  const rut=utc(y+interval,month,due)-days*DAY;
  const forage=web.forage;
  const display=Math.abs(t-rut)<12*DAY&&forage>.16&&stress<.6;
  let chase=Infinity,kill=false,aborted=Infinity;
  if(b.wolf){
    const base=first+DAY*Math.floor((t-first+120)/DAY);
    chase=(t>=base+9*3600-120?base+9*3600:base)+30;
    if(Math.abs(chase-ambush)<.01){
      kill=true;
      aborted=interruption;
    }
  }
  const juvenile=t<end+180&&end>birth;
  const target=chase>=birth&&chase<end?id:b.id+'-0';
  return {birth,end,display,forage,juvenile,id,kill,aborted,target,chase,web,yearling,death,
    scale:.51+.38*clamp((t-birth)/(245*DAY))+.08*clamp((t-birth-245*DAY)/(120*DAY))};
}
export type LifeCycle=ReturnType<typeof lifeCycle>;
