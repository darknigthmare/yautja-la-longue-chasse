import type { Site } from './geo.ts';
import type { EarthSpecies } from './planetEcology.ts';

const DAY=86400,year=365.2422,TAU=Math.PI*2;
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const utc=(y:number,m:number,d:number)=>(Date.UTC(y,m,d)-946728000000)/1000;
const birthMonth={deer:4,reindeer:4,boar:3,ibex:5,gazelle:4};
const gestation={deer:230,reindeer:225,boar:116,ibex:168,gazelle:165};
type Population=Site & {
  species:Exclude<EarthSpecies,'wolf'>;size:number;clock:number;wolf?:boolean;
  route?:{calving:boolean};
};

// Carrying capacity varies with latitude, cover, growing season and local
// productivity. A daily feeding pulse consumes vegetation on the preferred
// patch. The rest of the cycle represents access to fresher patches.
export function pasture(b:Population,t:number) {
  const d=t/DAY,daylight=Math.cos(TAU*(d+b.lon/360));
  const summer=Math.sin(TAU*(d-79)/year)*Math.sin(Math.PI*b.lat/180);
  const growth=.66+.29*summer+.14*(b.clock-.5)-(b.biome==='desert'?.22:0);
  const consumed=(b.size+1)*.025*(1+(b.species==='boar'?-1:1)*daylight);
  return clamp(growth-consumed);
}

export const wolfSlot=8,youngSlot=9;
export type Rescue={id:string;at:number};
export function lifeCycle(b:Population,t:number,rescues:Rescue[]) {
  const alaska=b.route?.calving;
  const date=new Date(946728000000+t*1000);
  let y=date.getUTCFullYear();
  const month=birthMonth[b.species]+(b.lat<0?6:0);
  const due=alaska?25:5+Math.floor(b.clock*21);
  if(t<utc(y,month,due))y--;
  const birth=utc(y,month,due);
  const next=utc(y+1,month,due);
  const rut=next-gestation[b.species]*DAY;
  const forage=pasture(b,t);
  const display=Math.abs(t-rut)<12*DAY&&forage>.16;
  const id=b.id+'-'+youngSlot+'-'+y;
  // A calf leaves its mother's band in its first year. A poor breeding
  // season or low forage at birth prevents that year's recruitment.
  const born=(!b.route||b.route.calving)&&b.size>=3&&
    pasture(b,birth-gestation[b.species]*DAY)>.17&&pasture(b,birth)>.2;
  let end=born?birth+(alaska?326:242)*DAY:birth;
  let chase=Infinity,kill=false,aborted=Infinity;
  if(b.wolf){
    const first=alaska?3600:DAY*(.75-b.lon/360+.06*b.clock); // seconds after J2000 noon
    const base=first+DAY*Math.floor((t-first+120)/DAY);
    // Two hunting bouts, with the second shifted nine hours from the first.
    chase=(t>=base+9*3600-120?base+9*3600:base)+30;
    // At most one vulnerable encounter per cohort. Other pursuits end in
    // escape. An observer can break contact and change the outcome.
    const winter=alaska?utc(y+1,2,20):birth+202*DAY;
    const ambush=winter+((first-winter)%DAY+DAY)%DAY+30;
    const weak=pasture(b,ambush)<.58;
    if(weak&&ambush<end){
      const rescue=rescues.find(r=>r.id===id&&r.at<=t&&r.at>=ambush-68&&r.at<ambush+6);
      if(!rescue)end=ambush+6;
      if(Math.abs(chase-ambush)<.01){
        kill=true;
        aborted=rescue?.at??Infinity;
      }
    }
  }
  const juvenile=t<end+180&&end>birth;
  // During re-entry a track can predate the disappearance of its maker.
  // Choose the prey at take-off even when that cohort has already left.
  const target=chase>=birth&&chase<end?id:b.id+'-0';
  return {birth,end,display,forage,juvenile,id,kill,aborted,target,chase,
    scale:.51+.38*clamp((t-birth)/(245*DAY))};
}
export type LifeCycle=ReturnType<typeof lifeCycle>;
