import {polygonHit,type GroundPoint} from './osm.ts';
import {side,type CitySurvey,type PavedArea} from './planetObstacles.ts';

/** Someone who waits for a train: on a surveyed platform, facing the nearest track, behind the white line. */
export type Waiter={seed:number;x:number;z:number;heading:number;facing:number;hurry:number;area:PavedArea};
/** Metres kept from the edge, how far from the eye people wait, pace and distance of a fright. */
export const waiting={edge:1.05,reach:70,hurry:3.4,startle:13,apart:1.5} as const;
const random=(i:number)=>{let h=Math.imul(i^0x2c7d,2654435761);h=Math.imul(h^h>>>15,0x85ebca6b);return ((h^h>>>13)>>>0)/4294967296;};
const safe=(a:PavedArea,x:number,z:number)=>[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]].every(([u,v])=>polygonHit(a,x+u*waiting.edge,z+v*waiting.edge));

/** Direction of the nearest track, or nothing when none runs by. */
export function trackSide(data:Pick<CitySurvey,'square'>,x:number,z:number):number|undefined{
  let best=11,heading:number|undefined;const i=Math.floor(x/side),j=Math.floor(z/side);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const r of data.square(i+a,j+b)?.roads??[]){
    if(r.kind!=='rail'&&r.kind!=='metro')continue;
    const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=Math.max(0,Math.min(1,((x-r.a.x)*dx+(z-r.a.z)*dz)/(r.length*r.length))),px=r.a.x+dx*t-x,pz=r.a.z+dz*t-z,d=Math.hypot(px,pz);
    if(d<best){best=d;heading=Math.atan2(px,pz);}
  }
  return heading;
}

/** Keeps `want` people on the platforms around, and moves those an unveiled hunter frightens. */
export class PlatformCrowd{
  readonly people:Waiter[]=[];
  private areas:PavedArea[]=[];
  private data?:CitySurvey;
  private at='';
  private seed=0;
  clear(){this.people.length=0;this.areas=[];this.data=undefined;this.at='';}
  wait(data:CitySurvey,eye:GroundPoint,ship:GroundPoint|null,feared:boolean,want:number,dt:number){
    const i=Math.floor(eye.x/side),j=Math.floor(eye.z/side),at=i+','+j,{people}=this;let first=false;
    if(this.data!==data||this.at!==at){
      if(this.data!==data)people.length=0;
      // On arrival the station is already full; later on, people only appear at a distance.
      first=!people.length;
      this.data=data;this.at=at;const all=new Set<PavedArea>();
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const s of data.square(i+a,j+b)?.squares??[])if(s.kind==='platform')all.add(s);
      this.areas=[...all];
    }
    const far=(p:GroundPoint)=>Math.hypot(p.x-eye.x,p.z-eye.z);
    for(let k=people.length;k--;)if(far(people[k])>waiting.reach+12||people.length>want)people.splice(k,1);
    for(let tries=0;tries<(first?600:24)&&people.length<want&&this.areas.length;tries++){
      // Drawn around the eye rather than in the box of a platform: a slanted one hardly fills its own.
      const seed=++this.seed,x=eye.x+(random(seed*2)*2-1)*waiting.reach,z=eye.z+(random(seed*2+1)*2-1)*waiting.reach;
      const area=this.areas.find(p=>x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1&&polygonHit(p,x,z));if(!area)continue;
      const away=far({x,z});
      if(away>waiting.reach||away<(first?4:28)||!safe(area,x,z)||this.walled(data,x,z))continue;
      if(ship&&Math.hypot(x-ship.x,z-ship.z)<12||people.some(o=>Math.hypot(o.x-x,o.z-z)<waiting.apart))continue;
      const facing=trackSide(data,x,z);if(facing===undefined)continue;
      const turn=facing+(random(-seed)-.5)*1.1;people.push({seed,x,z,heading:turn,facing:turn,hurry:0,area});
    }
    if(dt>0)for(const w of people){
      if(feared&&far(w)<waiting.startle)w.hurry=4;
      w.hurry=Math.max(0,w.hurry-dt);
      let aim=w.facing;
      if(w.hurry){
        const flee=Math.atan2(w.x-eye.x,w.z-eye.z);
        // Away from the hunter, but never off the platform: the nearest free heading.
        for(const bend of [0,.5,-.5,1,-1,1.5,-1.5]){
          const a=flee+bend,x=w.x+Math.sin(a)*waiting.hurry*dt,z=w.z+Math.cos(a)*waiting.hurry*dt;
          if(!safe(w.area,x,z)||this.walled(data,x,z))continue;
          w.x=x;w.z=z;aim=a;w.facing=trackSide(data,x,z)??w.facing;break;
        }
      }
      let turn=aim-w.heading;turn-=Math.round(turn/(2*Math.PI))*2*Math.PI;w.heading+=turn*Math.min(1,dt*(w.hurry?7:2.5));
    }
  }
  /** A wall or a post stands there; the roof of the station does not count. */
  private walled(data:CitySurvey,x:number,z:number){let hit=false;data.volumes(x,z,.35,v=>{if(v.kind==='roof'&&v.base===-Infinity)hit=true;});return hit;}
}
