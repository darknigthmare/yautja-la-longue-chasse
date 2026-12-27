import source from './data/earthCrops.json' with {type:'json'};
import {fieldAt} from './streamedRegions.ts';

export type CropForm='blade'|'maize'|'sunflower'|'rape'|'bush'|'tulip'|'vine';
/** Height in metres, share of the ground covered, leaf colour and share of the flowers open. */
export type Growth={form:CropForm;tall:number;cover:number;tint:number;bloom:number};
/** A cultivated parcel. `turn`: angle of its rows from the east, anticlockwise; `origin`: a point all rows are counted from. */
export type Parcel={key:string;crop:string;turn:number;origin:[number,number];petal:number;age:number;days:readonly Day[];form:CropForm};
type Day=readonly [number,number,number,string,number?];
type Plan={form:CropForm;days:readonly Day[]};
const plans=source as unknown as {soil:string;north:Record<string,Plan>;always:Record<string,Plan>;petals:string[];
  lands:{name:string;box:number[];field:[number,number];grow:Record<string,number>}[]};
export const soil=parseInt(plans.soil.slice(1),16);
const DEGREE=111320,RAD=Math.PI/180,year=365.2422,cycle=183;
const roll=(text:string)=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return (h>>>0)/4294967296;};
const code=(hex:string)=>parseInt(hex.slice(1),16);
const blend=(a:number,b:number,t:number)=>[16,8,0].reduce((n,s)=>n|Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s,0);

type Frame={turn:number;hectares:number;origin:[number,number]};
const frames=new WeakMap<object,Frame>();
/** Direction of the longest side of a parcel, leaving out the cuts made at the edge of a tile. */
function frameOf(area:{ring:number[][]},[w,s,e,n]:readonly number[]):Frame{
  let frame=frames.get(area);if(frame)return frame;
  const {ring}=area,sx=DEGREE*Math.cos(ring[0][1]*RAD),turns=new Map<number,number>(),edge=1e-7;
  let twice=0;
  for(let i=0;i<ring.length;i++){
    const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];twice+=a*d-c*b-ring[0][0]*(d-b)+ring[0][1]*(c-a);
    if([w,e].some(x=>Math.abs(a-x)<edge&&Math.abs(c-x)<edge)||[s,n].some(y=>Math.abs(b-y)<edge&&Math.abs(d-y)<edge))continue;
    const x=(c-a)*sx,y=(d-b)*DEGREE,turn=Math.round(((Math.atan2(y,x)/RAD%180)+180)%180/3)*3%180;
    turns.set(turn,(turns.get(turn)??0)+Math.hypot(x,y));
  }
  let turn=0,most=0;for(const [t,length] of turns)if(length>most){most=length;turn=t;}
  frame={turn:turn*RAD,hectares:Math.abs(twice)/2*sx*DEGREE/1e4,origin:[ring[0][0],ring[0][1]]};
  frames.set(area,frame);return frame;
}
const known=new Map<string,Parcel>();
/** The parcel at a place, where the tiles map fields: its limits and vines are surveyed, its crop is drawn for the region. */
export function parcelAt(lat:number,lon:number):Parcel|undefined{
  const found=fieldAt(lat,lon);
  if(!found)return;
  const {area,bounds,index}=found,frame=frameOf(area,bounds),land=plans.lands.find(({box:[w,s,e,n]})=>lon>=w&&lon<e&&lat>=s&&lat<n)!;
  let key=index+'';
  // A single outline often holds a whole plain: it is worked in strips.
  if(area.kind==='field'&&frame.hectares>land.field[0]*land.field[1]/5000){
    const x=(lon-frame.origin[0])*DEGREE*Math.cos(frame.origin[1]*RAD),y=(lat-frame.origin[1])*DEGREE,c=Math.cos(frame.turn),s=Math.sin(frame.turn);
    const strip=Math.floor((y*c-x*s)/land.field[0]);key+=':'+strip+':'+Math.floor((x*c+y*s)/land.field[1]+roll(key+strip));
  }
  key=bounds[0].toFixed(3)+','+bounds[1].toFixed(3)+'/'+key;
  let parcel=known.get(key);if(parcel)return parcel;
  let crop='vine',plan=plans.north.vine;
  if(area.kind==='field'){
    const entries=Object.entries(land.grow);let at=roll(key)*entries.reduce((n,[,w])=>n+w,0);
    crop=entries.find(([,w])=>(at-=w)<0)?.[0]??entries[0][0];plan=(Math.abs(lat)<23.5?plans.always[crop]:undefined)??plans.north[crop]??plans.always[crop];
  }
  if(known.size>4000)known.clear();
  known.set(key,parcel={key,crop,turn:frame.turn,origin:frame.origin,petal:code(plans.petals[Math.floor(roll(key+'p')*plans.petals.length)]),
    age:roll(key+'a'),days:plan.days,form:plan.form});
  return parcel;
}
/** How a parcel stands on a day: sown, green, in flower, ripe or ploughed. South of the equator the year is turned round. */
export function growthOf(parcel:Parcel,lat:number,jd:number):Growth{
  const {days,form,age}=parcel,span=days.at(-1)![0]>200?year:cycle;
  const day=(((jd-2461041.5)+(span===year?(lat<0?year/2:0)+(age-.5)*9:age*cycle))%span+span)%span;
  let i=1;while(i<days.length-1&&days[i][0]<=day)i++;
  const a=days[i-1],b=days[i],t=Math.max(0,Math.min(1,(day-a[0])/(b[0]-a[0]))),mix=(k:1|2|4)=>(a[k]??0)*(1-t)+(b[k]??0)*t;
  return {form,tall:mix(1),cover:mix(2),tint:blend(code(a[3]),code(b[3]),t),bloom:mix(4)};
}
let today=2461120,standing=false;
/** Date read by the ground when it is laid. */
export const farmDay=(jd:number)=>{today=jd;};
/** Whether plants are drawn around the eye: the earth then shows between them. */
export const farmPlants=(drawn:boolean)=>{if(drawn===standing)return false;standing=drawn;return true;};
/** Colour of the ground of a parcel: bare earth under the plants close by (`cell`: metres between two posts of the ground), then, from afar, the plants and their flowers. */
export function parcelTint(parcel:Parcel,lat:number,cell=16){
  const g=growthOf(parcel,lat,today),shade=.93+.14*roll(parcel.key+'s');
  const under=!standing||cell>2?.82:g.tall<.6?.26:.16;
  const tint=blend(blend(soil,blend(g.tint,0x7c7c50,.3),(g.form==='vine'?.12+.45*g.cover:g.cover)*under),parcel.form==='tulip'?parcel.petal:0xd9a91f,g.bloom*under*(parcel.form==='tulip'?.8:.4));
  return [16,8,0].reduce((n,s)=>n|Math.min(255,Math.round(((tint>>s)&255)*shade))<<s,0);
}
