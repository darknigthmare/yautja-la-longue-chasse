import type {Survey} from './streamedRegions.ts';

type Point=[number,number];
/** An underground way as the tile draws it, in shares of the tile. */
export type Bore={line:Point[];width:number;rail:boolean;kind?:import('./tunnelSurvey.ts').Passage;layer?:number};
/** Depth of the block of masonry, its margin beside the way, and how far in the hill is measured. */
export const portal={deep:7,beside:1.5,high:6.4,sound:45} as const;

/** Raises a portal wherever a surveyed tunnel leaves a way of the surface. It stands for whoever walks, lands or shoots there;
 * where no hill rises behind it, `planetObstacles` leaves it out. */
export function openTunnels(survey:Survey,bores:readonly Bore[],openings:ReadonlySet<string>,geo:(p:Point)=>Point){
  const seen=new Set<string>();
  for(const {line,width,rail} of bores)for(const way of [line,line.toReversed()]){
    const [x,y]=way[0],id=x+':'+y;
    // The tile that owns the point raises it, once.
    if(x<0||y<0||x>=1||y>=1||!openings.has(id)||seen.has(id))continue;
    const [lon,lat]=geo(way[0]),kx=111320*Math.cos(lat*Math.PI/180),metres=(p:Point)=>{const [a,b]=geo(p);return [(a-lon)*kx,(b-lat)*111320];};
    let last=[0,0],left:number=portal.sound,far=last;
    for(const p of way.slice(1)){
      const q=metres(p),d=Math.hypot(q[0]-last[0],q[1]-last[1]);
      if(d>=left){const t=left/d;far=[last[0]+(q[0]-last[0])*t,last[1]+(q[1]-last[1])*t];left=0;break;}
      left-=d;last=far=q;
    }
    // A passage under a road or a railway is no tunnel through a hill.
    if(left>portal.sound*.45)continue;
    seen.add(id);
    const next=metres(way[1]),d=Math.hypot(next[0],next[1]);if(d<.5)continue;
    const [u,v]=[next[0]/d,next[1]/d],half=width/2+portal.beside,at=(side:number,deep:number):Point=>[lon+(u*deep+v*side)/kx,lat+(v*deep-u*side)/111320];
    survey.buildings.push({id:'tunnel/'+Math.round(lon*1e6)+'/'+Math.round(lat*1e6),ring:[at(-half,0),at(half,0),at(half,portal.deep),at(-half,portal.deep)],
      height:portal.high,closed:true,hidden:true,mouth:{inward:[lon+far[0]/kx,lat+far[1]/111320],beside:[at(-16,18),at(16,18)],width,rail}} as Survey['buildings'][number]);
  }
}
