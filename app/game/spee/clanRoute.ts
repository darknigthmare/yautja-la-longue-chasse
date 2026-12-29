import type {Controls,SpeeState} from './simulation';
import {stops,type Stop} from './clanWatch';
import {hangarBlocked} from './Hangar';
import {expeditionHull} from './hull';

type P={x:number;z:number};
const width=281,depth=309;
const cell=(p:P)=>Math.round(p.x*2)+86+width*(Math.round(p.z*2)+24);
const point=(i:number)=>({x:(i%width-86)/2,z:(Math.floor(i/width)-24)/2});
const distance=(a:P,b:P)=>Math.hypot(a.x-b.x,a.z-b.z);
const turn=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

// Only run on an explicit request. Trace through the same spaces as walk(),
// and shorten the path without cutting through pillars, bays or seats.
export function deckPath(s:SpeeState,stop:Stop):P[]{
  if(s.phase!=='hangar'||s.hullWalk||s.player.y>.1&&s.player.z>20||!Object.hasOwn(stops,stop))return [];
  const hull=expeditionHull(s),start=s.player,goal=stops[stop];
  const blocked=(x:number,z:number)=>hangarBlocked(x,z,hull,s.shipLife,!!s.underway);
  if(blocked(goal.x,goal.z))return [];
  function clear(a:P,b:P){
    const steps=Math.ceil(distance(a,b)*6);
    for(let i=1;i<=steps;i++)
      if(blocked(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;
    return true;
  }
  if(clear(start,goal))return [goal];
  const parent=new Int32Array(width*depth),queue=new Int32Array(parent.length);
  const target=cell(goal);
  let length=0,head=0;
  // A save can start against a wall whose nearest grid point is solid.
  for(const off of [0,1,-1,width,-width,width+1,width-1,1-width,-1-width]){
    const id=cell(start)+off;
    if(id>0&&id<parent.length&&clear(start,point(id))){parent[id]=-1;queue[length++]=id;}
  }
  while(head<length&&!parent[target]){
    const id=queue[head++],p=point(id);
    for(const n of [id-1,id+1,id-width,id+width]){
      if(n<=0||n>=parent.length||parent[n])continue;
      const b=point(n);
      if(blocked(b.x,b.z)||!clear(p,b))continue;
      parent[n]=id;queue[length++]=n;
    }
  }
  if(!parent[target])return [];
  const chain=[goal];
  for(let id=target;id!==-1;id=parent[id])chain.push(point(id));
  const result:P[]=[];
  let p:P=start;
  for(let i=chain.length-1;i>=0;){
    let j=i;
    while(j>0&&clear(p,chain[j-1]))j--;
    result.push(p=chain[j]);i=j-1;
  }
  return result;
}

export class DeckGuide{
  private path:P[]=[];
  goal:Stop|null=null;
  private since=0;
  start(s:SpeeState,stop:Stop){
    this.path=deckPath(s,stop);
    this.goal=this.path.length?stop:null;
    this.since=s.time;
    return !!this.goal;
  }
  stop(){this.goal=null;this.path=[];}
  drive(s:SpeeState,c:Controls){
    if(!this.goal)return c;
    if(s.phase!=='hangar'||s.time-this.since>60||c.forward||c.right||c.yaw||c.pitch||c.lift){
      this.stop();return c;
    }
    const p=s.player;
    while(this.path.length&&distance(p,this.path[0])<.055)this.path.shift();
    const next=this.path[0];
    const facing=next?Math.atan2(next.x-p.x,p.z-next.z):
      this.goal==='circle'?Math.PI:this.goal==='bridge'?-Math.PI/2:this.goal==='vivarium'?Math.PI/2:0;
    const delta=turn(facing-s.yaw);
    if(!next&&Math.abs(delta)<.035){this.stop();return c;}
    const yaw=Math.max(-4.5,Math.min(4.5,delta*60));
    const pitch=Math.max(-2,Math.min(2,(-.1-s.pitch)*60));
    // Keep feet on the path through tight doorways, independently of camera smoothing.
    const scale=next&&Math.abs(delta)<.55?Math.min(1,distance(p,next)*60/7.2):0;
    return {...c,sprint:true,yaw,pitch,forward:scale*Math.cos(delta-yaw/60),right:scale*Math.sin(delta-yaw/60)};
  }
}
