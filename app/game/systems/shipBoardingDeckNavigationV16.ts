import type { BoardingReturnBodyV7, BoardingReturnClimbableV7,
  BoardingReturnWorldV7 } from "./shipBoardingReturnPhysicsV7";
import { resolvePlatformMotion } from "./platformCollision";
import type { WorldPlatform } from "./worldBlueprints";

type DeckWorldV16 = Pick<BoardingReturnWorldV7,
  "width" | "floorY" | "platforms" | "climbables"> & { minY?: number };
interface DeckV16 { left:number; right:number; feetY:number }
interface StopV16 { deck:number; x:number; ladder:BoardingReturnClimbableV7 }
interface TopologyV16 {
  decks:DeckV16[];
  stops:StopV16[];
  distance:number[][];
  next:number[][];
}
export interface BoardingDeckGoalV16 {
  centerX:number;
  feetY:number;
  /** The leader's support, when its trailing position lies beyond a deck edge. */
  supportX?:number;
}
export type BoardingDeckIntentV16 =
  | { kind:"walk"; centerX:number; feetY:number }
  | { kind:"ladder"; ladder:BoardingReturnClimbableV7;
      fromFeetY:number; feetY:number; exitX:number };
export interface BoardingDeckMotionProfileV16 {
  speed:number; upSpeed:number; downSpeed:number; alignSpeed:number;
  gravity:number; maxFallSpeed:number;
}

const EPS=.00001;
const SUPPORT_INSET=1;
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const overlaps=(lo:number,hi:number,otherLo:number,otherHi:number)=>
  hi>otherLo+EPS&&lo<otherHi-EPS;
const contains=(deck:DeckV16,x:number)=>x>=deck.left-EPS&&x<=deck.right+EPS;
const climbCost=(dy:number)=>Math.abs(dy)*1.25;
const byId=(a:{id:string},b:{id:string})=>a.id<b.id?-1:a.id>b.id?1:0;

/** A cache of geometry only. Restored actors need no path, waypoint or new
 * save field. In-place changes to a wall or ladder invalidate the topology. */
const topologyCache=new WeakMap<DeckWorldV16["platforms"],Map<string,{
  signature:string; topology:TopologyV16;
}>>();

function climbIsClearV16(
  world:DeckWorldV16,x:number,fromFeet:number,toFeet:number,
  width:number,height:number,
):boolean {
  const top=Math.min(fromFeet,toFeet)-height,bottom=Math.max(fromFeet,toFeet);
  return top>=(world.minY??0)-EPS&&!world.platforms.some(p=>
    p.collision==="solid"&&overlaps(x-width/2,x+width/2,p.x,p.x+p.width)&&
    overlaps(top,bottom,p.y,p.y+p.height));
}

function buildTopologyV16(world:DeckWorldV16,width:number,height:number):TopologyV16 {
  const half=width/2;
  const rows=new Map<number,Array<readonly [number,number]>>();
  rows.set(world.floorY,[[half,world.width-half]]);
  for(const p of world.platforms){
    if(p.y<(world.minY??0)+height||p.y>world.floorY)continue;
    const left=Math.max(half,p.x-half+SUPPORT_INSET);
    const right=Math.min(world.width-half,p.x+p.width+half-SUPPORT_INSET);
    if(left>right)continue;
    const row=rows.get(p.y)??[];
    row.push([left,right]);rows.set(p.y,row);
  }
  const decks:DeckV16[]=[];
  for(const [feetY,spans] of [...rows].sort(([a],[b])=>a-b)){
    const merged:Array<[number,number]>=[];
    for(const [left,right] of spans.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
      const last=merged[merged.length-1];
      if(last&&left<=last[1]+EPS)last[1]=Math.max(last[1],right);
      else merged.push([left,right]);
    }
    let open=merged;
    for(const wall of world.platforms.filter(p=>p.collision==="solid"&&
        overlaps(feetY-height,feetY,p.y,p.y+p.height))){
      // Exact native wall contact is a valid standing position. Excluding a
      // safety pixel here would strand an actor after a blocked route reopens.
      const left=wall.x-half;
      const right=wall.x+wall.width+half;
      open=open.flatMap(([lo,hi])=>{
        if(right<=lo||left>=hi)return [[lo,hi]];
        const parts:Array<[number,number]>=[];
        if(left>lo)parts.push([lo,left]);
        if(right<hi)parts.push([right,hi]);
        return parts;
      });
    }
    for(const [left,right] of open)if(right-left>EPS)
      decks.push({left,right,feetY});
  }
  const stops:StopV16[]=[];
  for(const ladder of [...world.climbables].sort((a,b)=>
      a.x-b.x||a.y-b.y||byId(a,b))){
    const x=ladder.x+ladder.width/2;
    for(const [deck,support] of decks.entries())if(contains(support,x)&&
        support.feetY>=ladder.y-EPS&&
        support.feetY<=ladder.y+ladder.height+EPS)
      stops.push({deck,x,ladder});
  }
  const distance=stops.map((_,i)=>stops.map((_,j)=>i===j?0:Infinity));
  const next=stops.map((_,i)=>stops.map((_,j)=>i===j?i:-1));
  for(let i=0;i<stops.length;i++)for(let j=i+1;j<stops.length;j++){
    const a=stops[i],b=stops[j];
    let cost=Infinity;
    if(a.deck===b.deck)cost=Math.abs(a.x-b.x);
    else if(a.ladder===b.ladder&&climbIsClearV16(world,a.x,
      decks[a.deck].feetY,decks[b.deck].feetY,width,height))
      cost=climbCost(decks[a.deck].feetY-decks[b.deck].feetY);
    if(Number.isFinite(cost)){
      distance[i][j]=distance[j][i]=Math.max(.001,cost);
      next[i][j]=j;next[j][i]=i;
    }
  }
  // Small authored hull graph; compute once, then each follower only compares
  // the existing entry/exit costs. Equal costs keep the authored stable order.
  for(let k=0;k<stops.length;k++)for(let i=0;i<stops.length;i++)
    for(let j=0;j<stops.length;j++)if(distance[i][k]+distance[k][j]<distance[i][j]-EPS){
      distance[i][j]=distance[i][k]+distance[k][j];next[i][j]=next[i][k];
    }
  return {decks,stops,distance,next};
}

function topologyV16(world:DeckWorldV16,width:number,height:number):TopologyV16 {
  const signature=JSON.stringify([world.width,world.floorY,world.minY??0,
    world.platforms.map(p=>[p.id,p.x,p.y,p.width,p.height,p.collision]),
    world.climbables.map(z=>[z.id,z.kind,z.x,z.y,z.width,z.height])]);
  let sizes=topologyCache.get(world.platforms);
  if(!sizes){sizes=new Map();topologyCache.set(world.platforms,sizes);}
  const key=`${width}:${height}`,cached=sizes.get(key);
  if(cached?.signature===signature)return cached.topology;
  const topology=buildTopologyV16(world,width,height);
  if(sizes.size>=4&&!sizes.has(key))sizes.clear();
  sizes.set(key,{signature,topology});
  return topology;
}

/** A native captive has no serialized `climbing` field. Its actual commanded
 * ladder velocity and reach recover that grip after reload; ordinary falling
 * or jumping keeps using the existing ballistic movement. */
export function boardingDeckClimbingV16(
  body:Omit<BoardingReturnBodyV7,"climbing">,world:DeckWorldV16,
  upSpeed:number,downSpeed:number,
):boolean {
  if(body.grounded||Math.abs(body.velocityY+upSpeed)>EPS&&
      Math.abs(body.velocityY-downSpeed)>EPS)return false;
  const x=body.x+body.width/2,feet=body.y+body.height;
  return world.climbables.some(z=>Math.abs(x-(z.x+z.width/2))<=
    Math.max(28,body.width/2+2,z.width/2+8)&&feet>=z.y-EPS&&
    feet<=z.y+z.height+EPS);
}

/** Deterministic next transition on observed static supports. This function
 * only supplies intent: it never changes a body or promises safety from live
 * hazards/hostiles. Unsupported leaps and impossible paths remain local AI.
 * Distinct catwalks at the same height are distinct decks, joined only by real
 * support and ladder/chain edges (including a descent followed by an ascent).
 */
export function planBoardingDeckNavigationV16(
  body:BoardingReturnBodyV7,goal:BoardingDeckGoalV16,world:DeckWorldV16,
):BoardingDeckIntentV16|null {
  const x=body.x+body.width/2,feet=body.y+body.height;
  const {decks,stops,distance,next}=topologyV16(world,body.width,body.height);
  const goalDeck=decks.findIndex(d=>d.feetY>=goal.feetY-2&&
    contains(d,clamp(goal.supportX??goal.centerX,body.width/2,world.width-body.width/2)));
  if(goalDeck<0)return null;
  const destination=decks[goalDeck];
  const goalX=clamp(goal.centerX,destination.left,destination.right);
  const fromDeck=(body.grounded||body.climbing)?decks.findIndex(d=>
    Math.abs(d.feetY-feet)<=EPS&&contains(d,x)):-1;
  if(fromDeck===goalDeck)return {kind:"walk",centerX:goalX,feetY:destination.feetY};
  let onLadder:BoardingReturnClimbableV7|undefined;
  if(fromDeck<0&&body.climbing)onLadder=[...world.climbables].filter(z=>
    Math.abs(x-(z.x+z.width/2))<=Math.max(28,body.width/2+2,z.width/2+8)&&
    feet>=z.y-EPS&&feet<=z.y+z.height+EPS)
    .sort((a,b)=>Math.abs(x-a.x-a.width/2)-Math.abs(x-b.x-b.width/2)||
      byId(a,b))[0];
  if(fromDeck<0&&!onLadder)return null;
  let best=Infinity,first=-1,last=-1;
  for(const [i,entry] of stops.entries()){
    const entryY=decks[entry.deck].feetY;
    const entryCost=fromDeck>=0?
      (entry.deck===fromDeck?Math.abs(entry.x-x):Infinity):
      entry.ladder.id===onLadder?.id&&climbIsClearV16(world,entry.x,feet,entryY,body.width,body.height)
        ?climbCost(entryY-feet)+Math.abs(entry.x-x):Infinity;
    if(!Number.isFinite(entryCost))continue;
    for(const [j,exit] of stops.entries())if(exit.deck===goalDeck){
      const cost=entryCost+distance[i][j]+Math.abs(exit.x-goalX);
      if(cost<best-EPS){best=cost;first=i;last=j;}
    }
  }
  if(first<0)return null;
  const path=[first];
  while(path[path.length-1]!==last&&path.length<=stops.length){
    const hop=next[path[path.length-1]][last];
    if(hop<0)return null;
    path.push(hop);
  }
  if(path[path.length-1]!==last)return null;
  const exitX=(at:number)=>at+1<path.length?stops[path[at+1]].x:goalX;
  if(onLadder&&Math.abs(decks[stops[first].deck].feetY-feet)>EPS)
    return {kind:"ladder",ladder:onLadder,fromFeetY:feet,
      feetY:decks[stops[first].deck].feetY,exitX:exitX(0)};
  for(let at=0;at+1<path.length;at++){
    const a=stops[path[at]],b=stops[path[at+1]];
    if(a.deck!==b.deck)return {kind:"ladder",ladder:a.ladder,
      fromFeetY:decks[a.deck].feetY,feetY:decks[b.deck].feetY,exitX:exitX(at+1)};
  }
  return null;
}

/** Execute an observed transition with the native swept platform solver.
 * Callers retain their own walking/climbing speeds, gravity, health, orders,
 * combat and hazard processing. Reaching a deck only releases the ladder;
 * support is established by the solver with one-way collisions restored.
 */
export function stepBoardingDeckIntentV16(
  body:BoardingReturnBodyV7,world:DeckWorldV16,dt:number,
  intent:BoardingDeckIntentV16,profile:BoardingDeckMotionProfileV16,
):{body:BoardingReturnBodyV7;hitWall:boolean} {
  if(!(dt>0)||!Number.isFinite(dt))return {body,hitWall:false};
  dt=Math.min(.15,dt);
  const platforms=world.platforms.map(p=>({...p,material:"metal" as const,
    routeId:"ground" as const,noiseMultiplier:1,trackPersistence:0}));
  const solve=(from:BoardingReturnBodyV7,vx:number,vy:number,seconds:number,
    climbing:boolean,solids:readonly WorldPlatform[])=>{
    const motion=resolvePlatformMotion({...from,velocityX:vx,velocityY:vy},{
      x:clamp(from.x+vx*seconds,0,world.width-from.width),
      y:clamp(from.y+vy*seconds,world.minY??0,world.floorY-from.height),
    },solids,world.floorY);
    return {body:{...from,x:motion.x,y:motion.y,
      velocityX:motion.velocityX,velocityY:motion.velocityY,
      grounded:motion.grounded,climbing:climbing&&
        motion.y+from.height<world.floorY-EPS},hitWall:motion.hitWall};
  };
  const walk=(from:BoardingReturnBodyV7,target:number,seconds:number,release:boolean)=>
    solve(from,clamp((target-from.x-from.width/2)*3,-profile.speed,profile.speed),
      Math.min(profile.maxFallSpeed,(release?0:from.velocityY)+profile.gravity*seconds),
      seconds,false,platforms);
  if(intent.kind==="walk")return walk(body,intent.centerX,dt,body.climbing);
  const center=body.x+body.width/2,ladderX=intent.ladder.x+intent.ladder.width/2;
  if(Math.abs(center-ladderX)>Math.max(28,body.width/2+2,intent.ladder.width/2+8))
    return walk(body,ladderX,dt,false);
  const vertical=intent.feetY-body.y-body.height;
  if(Math.abs(vertical)<=EPS)return walk(body,intent.exitX,dt,true);
  const vy=vertical<0?-profile.upSpeed:profile.downSpeed;
  const climbTime=Math.min(dt,Math.abs(vertical/vy));
  const first=solve(body,clamp((ladderX-center)*3,-profile.alignSpeed,profile.alignSpeed),
    vy,climbTime,true,platforms.filter(p=>p.collision==="solid"));
  const remaining=dt-climbTime;
  if(remaining<=EPS||Math.abs(first.body.y+body.height-intent.feetY)>EPS)return first;
  const last=walk(first.body,intent.exitX,remaining,true);
  return {body:last.body,hitWall:first.hitWall||last.hitWall};
}
