import {
  OPEN_WORLD_V231 as atlas,TERRAIN_SPRITES_V231 as artwork,terrainDetailsInCellV231,
} from '../systems/homeworldTerrainV231';
import {apron} from './convoyPad';
import {MILE_ZERO,nearRoads,onEstate,openPoint,outerM,towns,U,type RegionId,type XZ} from './regionalLand';
import {nearStation,stations} from './regionalStations';
import {pavedAt} from './regionalRelief';
import type {ReserveCountry} from './exoReserve';

/** Height relative to the projected width of the V231 sprite. Crevasses
 * and fissures are on the horizontal plane. The second value is depth. */
export const naturalSize={
  'ancient-hunt-obelisk':[1,.62],'ash-lava-fissure':[.048,.333],
  'bioluminescent-fungi':[.667,.74],'ceremonial-waystone':[.914,.63],
  'coast-tidal-rock':[.4,.667],'glass-spire-cluster':[.914,.61],
  'ice-crevasse':[.097,1],'jungle-canopy-crown':[.667,.87],
  'jungle-pillar-tree':[1.094,.63],'marsh-root-island':[.5,.58],
  'reserve-stone-arch':[1,.42],'storm-basalt-ridge':[.799,.49],
  'talus-slope':[.24,.667],'thermal-vent':[.39,.667],
} as const;
export type FloraId=keyof typeof naturalSize;
export type VistaId='mesa'|'aqueduc'|'éperon'|'vitrail'|'grotte'|'canopée'|'fanons'|'sérac'|'rempart'|'beffroi';
const vistas:Record<RegionId,VistaId>={
  'ash-marches':'mesa','glass-desert':'vitrail','pillar-jungle':'canopée',
  'luminous-marshes':'aqueduc','thermal-caves':'grotte','cold-crown':'sérac',
  'leviathan-coast':'fanons','forbidden-reserve':'rempart',
  'storm-chain':'éperon','first-city-ruins':'beffroi',
};
export type Scenery={
  id:string;art:FloraId|VistaId;region:RegionId;x:number;z:number;
  width:number;height:number;depth:number;turn:number;variant:number;grand:boolean;
};
/** Wind and age affect relief, never plan-view width or identity. */
export function wear(art:FloraId,variant:number){
  if(art==='reserve-stone-arch')return variant<.36?2:variant<.78?1:0;
  if(art==='ancient-hunt-obelisk'||art==='ceremonial-waystone')return variant<.65?1:0;
  return 0;
}
function relief(art:FloraId,n:number){
  switch(art){
    case 'coast-tidal-rock':return .22+.66*n*n;
    case 'ice-crevasse':return .135+.36*n;
    case 'ash-lava-fissure':return .37+.46*n;
    case 'jungle-pillar-tree':return .74+.88*n;
    case 'marsh-root-island':return .38+.74*n;
    case 'thermal-vent':return .45+.52*n;
    case 'reserve-stone-arch':return .6+.62*n;
    case 'glass-spire-cluster':return .34+.94*n;
    default:return .54+.59*n;
  }
}
export const pitch=atlas.cell*U;
const walkable=new Set<FloraId>(['ash-lava-fissure','ice-crevasse','talus-slope','jungle-canopy-crown']);
const hash=(x:number,z:number,n:number)=>{
  let v=Math.imul(x,1911520717)^Math.imul(z,782833241)^Math.imul(n,118301621);
  v=Math.imul(v^v>>>14,1281138791);
  return ((v^v>>>15)>>>0)/4294967296;
};
function clear(x:number,z:number,half:number,k:ReserveCountry){
  const r=x*x+z*z;
  if(r>outerM*outerM||r<243*243||apron(x,z)<half+5||onEstate(x,z,half+1.6)||nearStation(x,z,half+6))return false;
  if(r<(k.reach+7)**2){
    // Retain every entrance, staircase and civic place. Decorative
    // clusters may grow on the verges around the eight inner sites.
    if(!stations.some(s=>(x-s.at.x)**2+(z-s.at.z)**2<72*72))return false;
    if(k.calm(x,z)>.035||k.near(x,z,half+1.3)||Math.abs(k.stream(x,z))<1.3)return false;
  }
  if(pavedAt(x,z)>.025)return false;
  for(const t of nearRoads(x,z)){
    const u=t.axis(x,z);
    if(u< -12||u>t.length)continue;
    const v=t.side(x,z);
    if(Math.abs(v)<half+5.25||t.bridges.some(b=>u>b.from-3&&u<b.to+3&&Math.abs(v-b.side)<half+10))return false;
    for(let i=1;i<t.route.length;i++){
      const a=t.route[i-1],b=t.route[i];
      if(u<a.u-half-4||u>b.u+half+4)continue;
      if(Math.abs(v-a.v-(b.v-a.v)*Math.min(1,Math.max(0,(u-a.u)/(b.u-a.u))))<half+5.4)return false;
    }
  }
  const m=half+.31;
  return !pavedAt(x+m,z)&&!pavedAt(x-m,z)&&!pavedAt(x,z-m)&&!pavedAt(x,z+m);
}
const tx=MILE_ZERO.x-U*atlas.capital.x,tz=MILE_ZERO.z-U*atlas.capital.y;
export const cellX=(x:number)=>Math.floor((x-tx)/pitch);
export const cellZ=(z:number)=>Math.floor((z-tz)/pitch);
export const cellCode=(i:number,j:number)=>i*1024+j;
const cells=new Map<number,Scenery[]>();
const blank:Scenery[]=[];
/** V231 and V68 have a common 2.30 m adult scale. No resampling or
 * rotation in V231. Extend the cover beyond the sheet along V68 trails. */
export function sceneryCell(k:ReserveCountry,i:number,j:number){
  const code=cellCode(i,j),seen=cells.get(code);
  if(seen)return seen;
  const list:Scenery[]=[];
  const put=(n:number,id:string,art:FloraId,region:RegionId,x:number,z:number,width:number)=>{
    if(!clear(x,z,width*.5,k))return;
    const [rise,depth]=naturalSize[art];
    const turn=(hash(i,j,n+178)*2-1)*Math.PI,erosion=hash(i,j,n+141);
    list.push({id,region,art,x,z,width,height:width*rise*relief(art,erosion),depth:width*depth*(.72+.35*hash(i,j,n+117)),turn,variant:hash(i,j,n+27),grand:false});
  };
  if(i>=0&&j>=0&&i*atlas.cell<atlas.width&&j*atlas.cell<atlas.height){
    const details=terrainDetailsInCellV231(i,j);
    for(let n=0;n<details.length;n++){
      const d=details[n],p=openPoint(d);
      if(d.spriteId in naturalSize)put(n,d.id,d.spriteId as FloraId,d.region,p.x,p.z,Math.max(65,d.radius*3.2)*d.scale*U);
    }
  }else{
    const x=tx+(i+.5)*pitch,z=tz+(j+.5)*pitch;
    const t=nearRoads(x,z).find(t=>t.axis(x,z)>=0&&Math.abs(t.side(x,z))<133);
    if(t)for(let n=0;n<3;n++){
      const px=tx+pitch*(i+.1+.8*hash(i,j,n)),pz=tz+pitch*(j+.1+.8*hash(i,j,n+3));
      const radius=22+36*hash(i,j,n+6);
      put(n,'hauteurs-'+code+'-'+n,artwork[t.id] as FloraId,t.id,px,pz,3.2*radius*(.8+radius/80)*U);
    }
  }
  if(cells.size>=1792)cells.delete(cells.keys().next().value!);
  const result=list.length?list:blank;
  cells.set(code,result);
  return result;
}

const landmarkForms:Record<VistaId,[number,number,number]>={
  // Regional relief beyond the terraces. These spans are original to SPEE.
  mesa:[58,27,45],aqueduc:[73,16,6],éperon:[38,62,32],vitrail:[43,35,12],
  grotte:[58,35,27],canopée:[57,41,23],fanons:[52,28,8],
  sérac:[36,58,27],rempart:[69,24,7],beffroi:[21,46,16],
};
export const vistaId=(id:RegionId)=>vistas[id];
export type Support={x:number;z:number;r:number};
const bases:Partial<Record<VistaId|FloraId,number[]>>={
  vitrail:[-.398,.398],canopée:[-.325,.325],aqueduc:[-.46,-.23,0,.23,.46],
  grotte:[-.405,.405],rempart:[-.422,0,.422],fanons:[-.443,-.305,-.153,0,.149,.303,.44],
  'reserve-stone-arch':[-.383,.383],
};
const radial:Partial<Record<VistaId|FloraId,number>>={
  mesa:.392,éperon:.281,sérac:.305,beffroi:.3,rempart:.055,aqueduc:.038,canopée:.066,
  fanons:.032,grotte:.107,vitrail:.096,'reserve-stone-arch':.108,'jungle-pillar-tree':.083,
};
export function supports(s:Scenery):Support[]{
  if(!s.grand&&(s.height<.295||walkable.has(s.art as FloraId)))return [];
  const a=Math.cos(s.turn),b=Math.sin(s.turn),r=(radial[s.art]??.154)*s.width;
  return (bases[s.art]??[0]).map(u=>({x:s.x+a*u*s.width,z:s.z+b*u*s.width,r}));
}
type Landmark={s:Scenery;feet:Support[]};
let heights:Landmark[]|undefined;
const distance=(a:XZ,b:XZ)=>(a.x-b.x)**2+(a.z-b.z)**2;
/** Shelter, span and skyline are made from the same shapes at every
 * distance. No billboard moves with the player's camera. */
export function highlands(k:ReserveCountry){
  if(heights)return heights;
  const out:Landmark[]=[];
  for(const [index,t] of towns.entries()){
    const region=t.id,art=vistas[region],[width,height,depth]=landmarkForms[art];
    const signed=index%2?1:-1;
    const targets:[number,number][]=[
      [t.length+244,-38],[t.length+11,87],[t.length+80,-119],
      ...t.bridges.map((b,i)=>[(b.from+b.to)*.5,b.side+signed*(i%2?-1:1)*56] as [number,number]),
    ];
    for(const [n,[u,v]] of targets.entries()){
      for(let j=0;j<18;j++){
        const variant=hash(index,n,j+5),amount=(n===0?1.12:n===1?.71:n===2?.46:n===4?.65:.96)+.25*variant;
        const p=t.local(u+(j?hash(index,n,j)*88-44:0),(j>9?-v:v)+(j?hash(index,n,18+j)*34-17:0));
        if(out.some(q=>distance(q.s,p)<(.51*(q.s.width+width*amount))**2))continue;
        const turn=t.angle+(n===0?Math.PI*.5:0)+(n===0?.37:n===3?.57:1.75)*(variant-.5);
        const s:Scenery={id:'crête-'+region+'-'+n,region,art,...p,turn,
          width:width*amount,depth:depth*amount,height:height*amount*(n===1||n===4?.72:n===2?.55:1),grand:true,variant};
        const feet=supports(s);
        if(!feet.every(f=>clear(f.x,f.z,f.r,k)&&stations.every(q=>distance(q.at,f)>(f.r+14)**2)))continue;
        out.push({s,feet});
        break;
      }
    }
  }
  heights=out;
  return out;
}
/** Move away from a support when spawning on its inside. Check the
 * swept segment as well as the end for fast movement between frames. */
function hits(f:Support,a:XZ,b:XZ,extra:number){
  const u=b.x-a.x,v=b.z-a.z,l=u*u+v*v;
  if(l<1e-14)return false;
  const t=((f.x-a.x)*u+(f.z-a.z)*v)/l;
  if(t<=0)return false;
  const x=a.x+Math.min(1,t)*u-f.x,z=a.z+Math.min(1,t)*v-f.z;
  return x*x+z*z<(f.r+extra)**2;
}
export function sceneryContact(k:ReserveCountry,from:XZ,to:XZ,body=.325){
  if(from.x**2+from.z**2<222**2)return false;
  for(const {s,feet} of highlands(k)){
    if(distance(from,s)>(s.width+14)**2)continue;
    for(const f of feet)if(hits(f,from,to,body))return true;
  }
  const pad=body+3.3;
  for(let i=cellX(Math.min(from.x,to.x)-pad);i<=cellX(Math.max(from.x,to.x)+pad);i++){
    for(let j=cellZ(Math.min(from.z,to.z)-pad);j<=cellZ(Math.max(from.z,to.z)+pad);j++){
      for(const s of sceneryCell(k,i,j)){
        if(distance(from,s)>(s.width*.66+body+Math.hypot(to.x-from.x,to.z-from.z))**2)continue;
        for(const f of supports(s))if(hits(f,from,to,body))return true;
      }
    }
  }
  return false;
}
