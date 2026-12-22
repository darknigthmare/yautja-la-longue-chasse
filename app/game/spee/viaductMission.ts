import type { BridgeStop } from './bridge';
import type { SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';

type Bridge=NonNullable<TerrainModel['bridge']>;
type Position=SpeeState['player'];

export function bridgeObjective(s:SpeeState):BridgeStop {
  if(s.phase!=='foot') return 'ramp';
  return s.observed?'exit':s.verified?'beacon':'deck';
}

export function crossingPath(s:SpeeState,b:Bridge) {
  if(s.observed) return b.route('beacon','exit');
  return s.verified?b.route('deck','beacon'):b.route('ramp','deck');
}

// Project onto the route in three dimensions. At the crossing, a ground
// projection alone would put a player on the wrong side of the slab.
export function joinCrossing(path:readonly Position[],p:Position) {
  let closest=Infinity,index=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
    const length2=x*x+y*y+z*z;
    if(!length2) continue;
    const u=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/length2));
    const d=Math.hypot(p.x-a.x-x*u,p.y-a.y-y*u,p.z-a.z-z*u);
    if(d<closest){
      closest=d;
      index=u===0&&d>.1?i-1:i;
    }
  }
  return index;
}

export function crossingDistance(path:readonly Position[],from:number,p:Position) {
  let length=0;
  for(let i=from;i<path.length;i++){
    const next=path[i];
    length+=Math.hypot(next.x-p.x,next.z-p.z,next.y-p.y);
    p=next;
  }
  return length;
}

export function atSurveyPoint(s:SpeeState,m:TerrainModel) {
  const b=m.bridge;
  if(!b||s.phase!=='foot'||s.observed||s.vertical) return false;
  const p=s.player,upper=s.verified===0;
  const target=upper?b.deck:b.beacon;
  if(b.onDeck(p.x,p.z,p.y)!==upper||Math.abs(p.y-target.y)>1.2) return false;
  return Math.hypot(p.x-target.x,p.z-target.z)<=2.5&&
    m.visiblePoint({...p,y:p.y+1.6},{...target,y:target.y+1});
}
