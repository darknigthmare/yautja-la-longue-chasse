import type {Crossing} from './osmStyles.ts';
import type {Survey} from './streamedRegions.ts';

type Road=Survey['roads'][number];
type Side={road:Road;index:number;a:readonly [number,number];b:readonly [number,number]};
const cell=40,DEGREE=111320;
/** Weight of a street at a junction; the others are not marked on the ground. */
const ranks:Record<string,number>={trunk:2,primary:2,secondary:2,tertiary:2,minor:1,residential:1,unclassified:1};

/**
 * The tiles hold no crossings, but they hold the footways: wherever one runs over a carriageway at grade, people cross.
 * Each such place becomes a point of the street, with lights near a junction of main streets.
 */
export function* markCrossings(survey:Survey){
  const [lon0,lat0]=survey.origin,sx=DEGREE*Math.cos(lat0*Math.PI/180),metres=([lon,lat]:number[])=>[(lon-lon0)*sx,(lat-lat0)*DEGREE] as const;
  const near=(a:readonly number[],b:readonly number[],visit:(key:string)=>void)=>{
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(cell/2))||1;let last='';
    for(let k=0;k<=n;k++){const key=Math.floor((a[0]+(b[0]-a[0])*k/n)/cell)+':'+Math.floor((a[1]+(b[1]-a[1])*k/n)/cell);if(key!==last)visit(last=key);}
  };
  const grid=new Map<string,Side[]>(),arms=new Map<string,number>();
  for(const road of survey.roads){
    const rank=ranks[road.kind];if(!rank||road.bridge)continue;
    road.line.forEach((p,i)=>{if(rank>1)arms.set(p.join(),(arms.get(p.join())??0)+(i&&i<road.line.length-1?2:1));});
    for(let i=1;i<road.line.length;i++){
      const side:Side={road,index:i,a:metres(road.line[i-1]),b:metres(road.line[i])};
      near(side.a,side.b,key=>{const list=grid.get(key);if(list)list.push(side);else grid.set(key,[side]);});
    }
  }
  yield;
  const main=new Set<string>(),around=(x:number,y:number)=>Math.floor(x/30)+':'+Math.floor(y/30);
  for(const [p,n] of arms)if(n>=3){const [x,y]=metres(p.split(',').map(Number));main.add(around(x,y));}
  const cuts=new Map<Road,{at:number;index:number;t:number;kind:Crossing}[]>();
  let walked=0;
  for(const path of survey.roads){
    if(path.kind!=='path'||path.bridge)continue;
    if(++walked%512===0)yield;
    for(let i=1;i<path.line.length;i++){
      const a=metres(path.line[i-1]),b=metres(path.line[i]),dx=b[0]-a[0],dy=b[1]-a[1],seen=new Set<Side>();
      near(a,b,key=>{for(const side of grid.get(key)??[]){
        if(seen.has(side))continue;seen.add(side);
        const {road,index,a:c,b:d}=side,ex=d[0]-c[0],ey=d[1]-c[1],long=Math.hypot(ex,ey),cross=dx*ey-dy*ex;
        // A footway that runs along the street does not cross it.
        if(Math.abs(cross)<.55*long*Math.hypot(dx,dy)||long<1)continue;
        const u=((c[0]-a[0])*ey-(c[1]-a[1])*ex)/cross,t=((c[0]-a[0])*dy-(c[1]-a[1])*dx)/cross;
        if(u<0||u>1||t<0||t>1)continue;
        const x=a[0]+dx*u,y=a[1]+dy*u;let lit=false;
        for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++)lit||=main.has(around(x+p*30,y+q*30));
        const list=cuts.get(road)??[];if(!list.length)cuts.set(road,list);
        list.push({at:index-1+t,index,t:Math.max(.02,Math.min(.98,t)),kind:lit?'lights':'marked'});
      }});
    }
  }
  yield;
  const taken=new Map<string,(readonly number[])[]>();
  for(const [road,list] of cuts){
    const line:number[][]=[],marks:[number,Crossing][]=[];let k=0,last:readonly number[]|undefined;
    list.sort((a,b)=>a.at-b.at);
    road.line.forEach((p,i)=>{
      for(;k<list.length&&list[k].index===i;k++){
        const {t,kind}=list[k],from=road.line[i-1],at=[from[0]+(p[0]-from[0])*t,from[1]+(p[1]-from[1])*t],here=metres(at);
        // Two footways side by side share one crossing.
        if(last&&Math.hypot(here[0]-last[0],here[1]-last[1])<9)continue;
        // So do two streets that part a few steps away.
        const bin=(q:number,r:number)=>Math.floor(here[0]/4+q)+':'+Math.floor(here[1]/4+r);let held=false;
        for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++)held||=!!taken.get(bin(q,r))?.some(o=>Math.hypot(o[0]-here[0],o[1]-here[1])<4);
        if(held)continue;
        const kept=taken.get(bin(0,0));if(kept)kept.push(here);else taken.set(bin(0,0),[here]);
        last=here;marks.push([line.length,kind]);line.push(at);
      }
      line.push(p);
    });
    if(marks.length){road.line=line;road.crossings=marks;}
  }
}
