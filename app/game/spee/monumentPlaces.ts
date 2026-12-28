import type {Survey} from './streamedRegions.ts';
import places from './data/earthMonuments.json' with {type:'json'};

export type Monument={id:string;name:string;lat:number;lon:number;
  /** Compass heading of its front, in degrees. */ front:number;
  height:number;
  /** What was surveyed within this distance is the monument itself: the model takes its place. */ clear:number;
  /** Its outlying parts: where each stands from the centre, and how far it reaches. */ also?:readonly (readonly [number,number,number])[];
  /** Blocks that stop and carry whoever comes: half width, half depth, foot, top, and where they stand from the centre. */
  solid:readonly (readonly number[])[]};
export const monuments=places.monuments as unknown as readonly Monument[];
const DEGREE=111320;
/** The tile gives up its boxes where a model stands, and keeps plain blocks for whoever walks, lands or shoots there. */
export function raiseMonuments(survey:Survey){
  const [w,s,e,n]=survey.bounds;
  const within=(boxes:number[][],mark:(b:Survey['buildings'][number])=>void)=>{
    for(const [west,south,east,north] of boxes)if(e>west&&w<east&&n>south&&s<north)for(const b of survey.buildings){
      const [lon,lat]=b.ring[0];if(lon>=west&&lon<=east&&lat>=south&&lat<=north)mark(b);
    }
  };
  within(places.ruins,b=>{Object.assign(b,{ruin:true,closed:true,material:'stone',wallColor:'#c2a877',roofColor:'#b59b6c',height:Math.min(b.height,6)});delete b.sacred;});
  // White marble churches surveyed in many parts, of which one alone is marked.
  within(places.churches,b=>Object.assign(b,{sacred:true,material:'stone',wallColor:'#ded8c8'}));
  for(const t of monuments){
    if(t.lon<w-.003||t.lon>e+.003||t.lat<s-.003||t.lat>n+.003)continue;
    const kx=DEGREE*Math.cos(t.lat*Math.PI/180),a=t.front*Math.PI/180;
    const spots=[[0,0,t.clear],...t.also??[]].map(([x,z,r])=>[z*Math.sin(a)-x*Math.cos(a),z*Math.cos(a)+x*Math.sin(a),r]);
    survey.buildings=survey.buildings.filter(b=>{
      let x=0,y=0;for(const [lon,lat] of b.ring){x+=lon;y+=lat;}
      x=(x/b.ring.length-t.lon)*kx;y=(y/b.ring.length-t.lat)*DEGREE;return !spots.some(([east,north,r])=>Math.hypot(x-east,y-north)<r);
    });
    if(t.lon<w||t.lon>=e||t.lat<s||t.lat>=n)continue;
    t.solid.forEach(([hx,hz,foot,top,x=0,z=0],i)=>{
      const ring=[[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]].map(([u,v]):[number,number]=>{const p=x+u,q=z+v,east=q*Math.sin(a)-p*Math.cos(a),north=q*Math.cos(a)+p*Math.sin(a);return [t.lon+east/kx,t.lat+north/DEGREE];});
      survey.buildings.push({id:'monument/'+t.id+'/'+i,ring,height:top,...foot?{minHeight:foot}:{},closed:true,hidden:true} as Survey['buildings'][number]);
    });
  }
}
