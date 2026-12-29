/** Terrain survey for a proposed field course, before the first footprint.
 * A generator lets the flight run it in slices on approach. Terrain and
 * buildings remain authoritative, including a structure built by the player. */
import type {EarthFieldContract} from '../systems/earthFieldContracts';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {dutyPoint,fieldPace,groundChart,neighbour,openCells} from './earthTraverse';
import {landingPad} from './planetFlight';
import {surfacePoint} from './planetSurface';
import {footing} from './planetWalk';
import {fieldKit} from './fieldKit';
import {planetDemRevision} from './planetDEM';
import {coverRevision} from './earthPaving';
import {scanRevision} from './planetScanContacts';
import {waterRevision} from './streamedRegions';
import {maxGroundAnchors} from './earthLedger';
import {baseBlocks} from './fieldHabitat';
import {fittingAt,supportAt} from './streetLayout';
import {earthHabitats} from './earthEcoregions';
import {trunkAt} from './earthForest';
import {ARGOS_ROOMS,EARTH_ARGOS_CONTRACT_ID} from '../systems/earthArgosEscape';
import {roomOffsets,roomIds} from './earthPath';
import type {LatLon} from './planetGeodesy';

export function* checkTraverse(c:EarthFieldContract,anchor:number,hull?:FlagshipHullSpec){
  const g=groundChart(c,anchor),pad=landingPad({...g.pad,heading:g.heading+Math.PI},false,hull);
  if(!pad||pad.block)return 'pad';
  const kit=fieldKit().snapshot();
  function sample(p:LatLon,previous?:number,step=0,clear=false){
    const terrain=surfacePoint(p.lat,p.lon);
    if(terrain.wet||baseBlocks(kit,p)||!footing(p,previous??terrain.height,step,false,terrain))return;
    if(clear&&(trunkAt(p,g.pad,kit.sites,.52)||fittingAt(p,.52)||supportAt(p,terrain.height,.52)))return;
    return terrain.height;
  }
  const points=openCells(c);
  const h=new Map<number,number>();
  for(const p of points){
    const y=sample(dutyPoint(g,p),undefined,0,true);
    if(y===undefined)return 'point';
    h.set(p.x*3+p.lane,y);
    yield 1;
  }
  let y:number|undefined;
  for(let n=0;n<=40;n++){
    y=sample(dutyPoint(g,c.start,(n-40)*.4),y,.4);
    if(y===undefined)return 'ramp';
    yield 1;
  }
  const count=Math.ceil(fieldPace/.4),step=fieldPace/count;
  for(const p of points)for(const d of ['right','down'] as const){
    const q=neighbour(c,p,d);
    if(!q)continue;
    y=h.get(p.x*3+p.lane);
    for(let i=1;i<=count;i++){
      const n=i*step;
      y=sample(dutyPoint(g,p,d==='right'?n:0,d==='down'?n:0),y,step);
      if(y===undefined)return 'edge';
      yield 1;
    }
  }
  if(c.id===EARTH_ARGOS_CONTRACT_ID){
    // A patrol as well as the final duel can bring the hunter down. The cell
    // must be at that very position and the six rooms reachable from it.
    const origins=[...c.hazards?.flatMap(h=>h.argosDamage?h.cells:[])??[],c.goals.at(-1)!.at];
    for(const point of origins)for(const id of roomIds){
      const [x,z]=roomOffsets[id];
      y=sample(dutyPoint(g,point,x,z),undefined,0,true);
      if(y===undefined)return 'station';
      for(const to of ARGOS_ROOMS[id].links){
        if(to<id)continue;
        const [u,v]=roomOffsets[to],len=Math.hypot(u-x,v-z),n=Math.ceil(len/.4);
        let last:number|undefined=y;
        for(let i=1;i<=n;i++){
          last=sample(dutyPoint(g,point,x+(u-x)*i/n,z+(v-z)*i/n),last,len/n);
          if(last===undefined)return 'gallery';
          yield 1;
        }
      }
    }
  }
  return 'clear';
}

/** Bounded work even if a high-resolution tile changes a whole mountainside.
 * Keep a completed bearing until something that affects collision changes.
 * A new arrival never moves an already visited camp. */
export class GroundSearch{
  private candidate:number;
  private revision='';
  private tested=0;
  private probe?:ReturnType<typeof checkTraverse>;
  clear=false;
  get exhausted(){return this.tested>=maxGroundAnchors;}
  constructor(readonly route:EarthFieldContract,first:number){this.candidate=first;}
  step(hull?:FlagshipHullSpec,budget=1.1){
    const revision=[planetDemRevision(),scanRevision(),coverRevision(),earthHabitats.revision(),waterRevision(),fieldKit().snapshot().revision,hull?.id].join('|');
    if(revision!==this.revision){
      this.revision=revision;this.tested=0;this.probe=undefined;this.clear=false;
    }
    const end=performance.now()+budget;
    for(let i=0;i<384&&!this.clear&&!this.exhausted;i++){
      const p=(this.probe??=checkTraverse(this.route,this.candidate,hull)).next();
      if(p.done){
        this.probe=undefined;
        if(p.value==='clear')this.clear=true;
        else{
          this.tested++;
          this.candidate=(this.candidate+1)%maxGroundAnchors;
        }
      }
      if(i%4===0&&performance.now()>=end)break;
    }
    return this.clear?this.candidate:null;
  }
}
