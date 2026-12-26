import type {Vec3} from './solar';
import {CELL_M,LIGHT_YEAR,cellCentre,glimpse} from './frontier';
import {STAR_SYSTEMS,norm,starSystem,sub} from './starCatalog';
import data from './data/starfield.json' with {type:'json'};

/** A point of the sky that is a real system: what is seen there can be named, aimed at and reached. */
export type FarStar=Readonly<{id:string;centreM:Readonly<Vec3>;color:number;light:number;category:string;name:string}>;
export const HOME_STAR='sol';
const HOME=[32768,32768,32768] as const;
export const homeCentre:Vec3={x:cellCentre(HOME[0]),y:cellCentre(HOME[1]),z:cellCentre(HOME[2])};
/** The clans keep their hunting grounds off every chart. Their sky is that of a place nobody names. */
const unnamed:Vec3={x:cellCentre(32791),y:cellCentre(32775),z:cellCentre(32742)};
/** Where a system lies. Without one, the ship is around the home sun. */
export const placeOf=(systemId?:string):Readonly<Vec3>=>systemId?starSystem(systemId)?.centreM??unnamed:homeCentre;
const cellOf=(p:Readonly<Vec3>)=>[p.x,p.y,p.z].map(v=>Math.round(v/CELL_M+32767.5)) as [number,number,number];
const inside=(c:readonly number[])=>c.every(n=>n>=0&&n<65536);
export const systemAt=(c:readonly number[])=>'sys-'+c.map(n=>n.toString(16).padStart(4,'0')).join('');
const taken=new Set([HOME,...STAR_SYSTEMS.map(s=>cellOf(s.centreM!))].map(systemAt));

function hash(level:number,x:number,y:number,z:number){
  let n=Math.imul(level+17,0x9e3779b1);
  for(const v of [x,y,z]){n=Math.imul(n^v,0x7feb352d);n^=n>>>15;}
  n=Math.imul(n^(n>>>16),0x846ca68b);
  return (n^(n>>>13))>>>0;
}
/** One cell stands for a whole block: the one that stands for one of its eight-by-eight-by-eight parts.
 * Coming nearer splits the block and always keeps the star that was already seen. */
export function standing(level:number,x:number,y:number,z:number):[number,number,number]{
  for(let l=level;l>0;l--){
    const n=hash(l,x,y,z);
    x=x*8+(n&7);y=y*8+(n>>>3&7);z=z*8+(n>>>6&7);
  }
  return [x,y,z];
}
const brightness=(scale:number,cells:number,reach:number,roll:number)=>
  Math.min(1,Math.max(.12,data.base+data.slope*(3.4*Math.log10(scale)-2*Math.log10(cells/reach))+data.lucky*roll**6));

/** Every star seen from a place, from its neighbours to the far arms. */
function chart(from:Readonly<Vec3>,here:string):FarStar[]{
  const at=cellOf(from),out:FarStar[]=[];
  let near=0;
  for(let level=0,size=1;level<data.levels;level++,size*=8){
    const far=data.reach*size,span=Math.ceil(data.reach),b=at.map(n=>Math.floor(n/size));
    for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++)for(let k=-span;k<=span;k++){
      const block=[b[0]+i,b[1]+j,b[2]+k];
      if(block.some(n=>n<0||n>=65536/size))continue;
      const c=standing(level,block[0],block[1],block[2]),d=Math.hypot(c[0]-at[0],c[1]-at[1],c[2]-at[2]);
      if(d>far||d<=near||!inside(c))continue;
      const id=systemAt(c);
      if(id===here||taken.has(id))continue;
      const g=glimpse(id);
      out.push({id,centreM:g.centreM,color:g.light,category:g.category,get name(){return g.starName;},
        light:brightness(g.scale,d,far,hash(9,...c)/4294967296)});
    }
    near=far;
  }
  return out;
}
const charted=():FarStar[]=>STAR_SYSTEMS.map(s=>({id:s.id,centreM:s.centreM!,color:s.suns[0].color,category:s.starClass,name:s.starName,light:.92}));
export const HOME_POINT:FarStar={id:HOME_STAR,centreM:homeCentre,color:0xffe6bc,category:'Naine jaune',name:'Soleil',light:.9};
let last:{id:string;stars:FarStar[]}|undefined;
/** The sky of a system. Kept until the ship is somewhere else. */
export function skyOf(systemId:string):FarStar[]{
  if(last?.id===systemId)return last.stars;
  const stars=[HOME_POINT,...charted().filter(s=>s.id!==systemId),...chart(placeOf(systemId),systemId)];
  last={id:systemId,stars};
  return stars;
}

/** Around the home sun the sky is the measured one. Each of its stars leads to the system that lies
 * in its direction; the fainter it looks, the farther it is. */
export function homeSky(directions:ArrayLike<number>,magnitudes:ArrayLike<number>):FarStar[]{
  const out=charted();
  for(let i=0;i<magnitudes.length;i++){
    const cells=data.homeNear+data.homeStep*Math.max(0,magnitudes[i]+1.5)**2;
    const c=[0,1,2].map(k=>HOME[k]+Math.round(directions[3*i+k]*cells)),id=systemAt(c);
    if(taken.has(id))continue;
    const g=glimpse(id),d=norm(sub(g.centreM,homeCentre));
    // It is aimed at where it shines, not at the middle of its cell.
    const seen={x:homeCentre.x+directions[3*i]*d,y:homeCentre.y+directions[3*i+1]*d,z:homeCentre.z+directions[3*i+2]*d};
    out.push({id,centreM:seen,color:g.light,category:g.category,get name(){return g.starName;},light:Math.max(.12,(7.7-magnitudes[i])*.165)});
  }
  return out;
}
let measured:FarStar[]=[];
/** The measured catalogue arrives once, after the first images. */
export const learnHomeSky=(directions:ArrayLike<number>,magnitudes:ArrayLike<number>)=>{measured=homeSky(directions,magnitudes);};
export const knownHomeSky=()=>measured.length?measured:charted();

export type FarSight={star:FarStar;offset:Vec3;lightYears:number;off:number};
const sight=(star:FarStar,from:Readonly<Vec3>,off:number):FarSight=>{
  const offset=sub(star.centreM,from);
  return {star,offset,lightYears:norm(offset)/LIGHT_YEAR,off};
};
/** The star under the nose. Among close ones the brighter wins. */
export function starUnder(forward:Readonly<Vec3>,from:Readonly<Vec3>,stars:readonly FarStar[]):FarSight|null{
  const most=data.aimDeg*Math.PI/180;
  let best:FarStar|null=null,score=Infinity,angle=0;
  for(const s of stars){
    const o=sub(s.centreM,from),cos=(o.x*forward.x+o.y*forward.y+o.z*forward.z)/(norm(o)||1);
    if(cos<Math.cos(most))continue;
    const off=Math.acos(Math.min(1,cos)),k=off+most*.35*(1-s.light);
    if(k<score){score=k;best=s;angle=off;}
  }
  return best&&sight(best,from,angle);
}
/** The closest ones, named by a scan. */
export function nearestStars(from:Readonly<Vec3>,stars:readonly FarStar[],count=data.named):FarSight[]{
  return stars.map(s=>sight(s,from,0)).sort((a,b)=>a.lightYears-b.lightYears).slice(0,count);
}
export const lightYears=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:n<100?1:0})+' al';
