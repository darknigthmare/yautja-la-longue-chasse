import {wiresOf} from './overheadLines.ts';
import {cityIndexes,deckHeight,trackLevel,side,tracks,type CitySurvey} from './planetObstacles.ts';
import {fittings,type Fitting} from './osmStyles.ts';
import {tangent} from './planetGrid.ts';
import {townAt} from './streamedRegions.ts';

/** One piece of the street: `x`, `z` in metres from the middle of its survey, `yaw` turning its front (+z) to the street. */
export type Placed={kind:Fitting;x:number;z:number;yaw:number;draw:number};
const lit=new Set(['trunk','primary','secondary','tertiary','minor','street','residential','living_street','unclassified']);
/** Metres between two lamps of the same side, and how many squares a survey may keep. */
export const lampStep=30;
/** What the walker cannot cross, with its radius in metres. */
export const solid:Partial<Record<Fitting,number>>={toilets:1.65,phone:.55,post:.3,fountain:.36,recycling:1.5,statue:.75,lamp:.12,lantern:.12,board:.3,bollard:.12};
/** Pieces that belong across the way they are mapped on; everything else keeps to the pavement. */
const across=new Set<Fitting>(['bollard','barrier','gate','staggered','subway']);
const draws=(a:number,b:number)=>((Math.imul(Math.round(a*50),0x5f356495)^Math.imul(Math.round(b*50),0x6c078965)^Math.imul(Math.round(a*7+b*3),2654435761))>>>0)/4294967296;
const laid=new WeakMap<CitySurvey,Map<number,Placed[]>>();

/** Everything that stands in one square of a survey, always the same. */
export function streetPieces(data:CitySurvey,i:number,j:number):Placed[]{
  let squares=laid.get(data);if(!squares)laid.set(data,squares=new Map());
  const key=i+j*65536,known=squares.get(key);if(known)return known;
  const out:Placed[]=[],bin=data.square(i,j),mine=(x:number,z:number)=>Math.floor(x/side)===i&&Math.floor(z/side)===j;
  const chart=tangent(data.lat,data.lon),roads=bin?.roads??[];
  /** The nearest way: how far its middle is, its half width, and the direction from the piece to it. */
  const street=(x:number,z:number,most:number,wheels=false)=>{
    let best:{gap:number;far:number;half:number;nx:number;nz:number;dx:number;dz:number}|undefined;
    for(const {a,b,length,radius,width,deck,kind} of roads){
      if(deck||tracks.has(kind)||wheels&&width<4.5)continue;
      const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,t=Math.max(0,Math.min(length,(x-a.x)*dx+(z-a.z)*dz));
      const ox=a.x+dx*t-x,oz=a.z+dz*t-z,far=Math.hypot(ox,oz),gap=far-radius;
      if(gap<(best?.gap??most))best={gap,far,half:radius,dx,dz,nx:far>.05?ox/far:-dz,nz:far>.05?oz/far:dx};
    }
    return best;
  };
  const free=(x:number,z:number,room:number)=>data.roof(x,z,room)===null;
  for(const [k,lon,lat] of data.fittings){
    let {x,z}=data.locate(lat,lon);if(!mine(x,z))continue;
    let kind=fittings[k];const draw=draws(x,z);
    if(across.has(kind)){
      const way=street(x,z,6);
      // A gate in a wall, or a mouth of the underground within a building, is not in the open street.
      if(free(x,z,.05))out.push({kind,x,z,draw,yaw:way?Math.atan2(way.dx,way.dz):draw*Math.PI});
      continue;
    }
    const wide=kind==='toilets'||kind==='rental'||kind==='recycling'||kind==='play'?1.5:.35;
    const on=street(x,z,.3,true);
    if(on&&on.gap<.3){const out=on.half+.45+wide-on.far;x-=on.nx*out;z-=on.nz*out;}
    if(!free(x,z,Math.min(.9,wide)))continue;
    const way=street(x,z,14,true)??street(x,z,8);
    const yaw=way?Math.atan2(way.nx,way.nz):Math.round(draw*8)*Math.PI/4;
    // Larger streets give their stops a shelter, where the pavement leaves room for one.
    if(kind==='stop'&&way&&way.half>3.6&&free(x-way.nx,z-way.nz,1.9))kind='shelter';
    out.push({kind,x,z,yaw,draw});
  }
  // Lamps of the towns: nobody surveys them one by one, the streets that carry them are real.
  if(bin?.walls.length)for(const {a,b,length,offset,radius,kind,width,deck,left,right} of roads){
    const walk=kind==='pedestrian';if(deck||!walk&&!lit.has(kind))continue;
    const step=walk?22:lampStep,dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
    for(let n=Math.ceil((offset+.01)/step);n*step<offset+length;n++){
      const s=n*step-offset;
      for(const hand of width>=9?[-1,1]:[n%2?-1:1]){
        const t=s/length,off=(radius+(walk?.2:-.28))*hand,x=a.x+dx*s+(left.x+(right.x-left.x)*t)*off,z=a.z+dz*s+(left.z+(right.z-left.z)*t)*off;
        if(!mine(x,z)||roads.some(r=>{const l=r.length,ex=(r.b.x-r.a.x)/l,ez=(r.b.z-r.a.z)/l,u=Math.max(0,Math.min(l,(x-r.a.x)*ex+(z-r.a.z)*ez));return Math.hypot(r.a.x+ex*u-x,r.a.z+ez*u-z)<r.radius-.5;}))continue;
        if(!free(x,z,.25)||out.some(p=>Math.abs(p.x-x)<1.4&&Math.abs(p.z-z)<1.4))continue;
        const {lat,lon}=chart.foot(x,z);if((townAt(lat,lon)?.weight??0)<.3)continue;
        const nx=-(left.x+(right.x-left.x)*t)*hand,nz=-(left.z+(right.z-left.z)*t)*hand;
        out.push({kind:walk||width<6&&draws(n,offset)<.3?'lantern':'lamp',x,z,yaw:Math.atan2(nx,nz),draw:draws(x,z)});
      }
    }
  }
  if(squares.size>96)squares.clear();
  squares.set(key,out);return out;
}

/** The same support as the overhead geometry, including the viaduct level.
 * Search across square boundaries while remaining independent of camera culling. */
export function supportAt(p:{lat:number;lon:number},feet:number,radius=.34){
  const reach=radius+.43;
  for(const data of cityIndexes(p.lat,p.lon,reach)){
    if(!data.ready||!data.rails.length)continue;
    const {x,z}=data.locate(p.lat,p.lon);
    for(let i=Math.floor((x-reach)/side);i<=Math.floor((x+reach)/side);i++)
      for(let j=Math.floor((z-reach)/side);j<=Math.floor((z+reach)/side);j++)
        for(const support of wiresOf(data,i,j)){
          if(support.kind!=='mast'&&support.kind!=='pole')continue;
          const keep=(support.kind==='mast'?.4:.17)+radius;
          if(Math.hypot(support.x-x,support.z-z)>=keep)continue;
          const chart=tangent(data.lat,data.lon),{lat,lon,height}=chart.project(support.x,support.z);
          const piece=support.piece;
          let base=height+(piece?trackLevel(piece):.205);
          if(piece?.deck){
            data.refreshDeck(piece.deck);
            base=deckHeight(piece.deck,piece.offset+support.at!)+trackLevel(piece);
          }
          if(feet+2.35>base&&feet<base+(support.kind==='mast'?7.85:6.7))return {tree:{lat,lon},keep};
        }
  }
  return null;
}

/** The piece of street a walker is about to enter, and the distance to keep from its middle. Ready surveys only. */
export function fittingAt(p:{lat:number;lon:number},radius=.34):{tree:{lat:number;lon:number};keep:number}|null{
  for(const data of cityIndexes(p.lat,p.lon,0)){
    if(!data.ready||!data.streamed)continue;
    const {x,z}=data.locate(p.lat,p.lon);
    for(const piece of streetPieces(data,Math.floor(x/side),Math.floor(z/side))){
      const keep=(solid[piece.kind]??0)+radius;
      if(keep>radius&&Math.hypot(piece.x-x,piece.z-z)<keep){const {lat,lon}=tangent(data.lat,data.lon).foot(piece.x,piece.z);return {tree:{lat,lon},keep};}
    }
  }
  return null;
}
