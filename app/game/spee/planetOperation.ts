import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfacePoint} from './planetSurface.ts';
import {flightRoof} from './planetObstacles.ts';
import type {PlanetFlight} from './planetFlight.ts';

type Observation=LatLon & {altitude:number;jd:number};
export type FlightOperation=
  | {phase:'approach'|'descent'}
  | {phase:'walk'|'survey';post:LatLon}
  | {phase:'return'|'ascent'|'complete';observation:Observation};
export const SCAN_COST=5;
export const SCAN_RADIUS=5;
export const MAX_GRADE=Math.tan(35*Math.PI/180);
export const ORBIT=408000;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

// Qualitative heating cue for the powered craft. The dynamic envelope
// combines aerodynamic speed with a smooth, altitude-dependent air column.
export function entryHeat(s:PlanetFlight){
  if(s.onFoot||s.altitude>120000)return 0;
  const density=clamp((120000-s.altitude)/75000);
  const speed=clamp((Math.hypot(s.vertical,s.speed)-250)/1850);
  return speed*speed*density*(2-density);
}

/** Test a whole walking corridor from the ramp, using the same sample spacing
 * as the pilot. Only outward rays are considered, so none cross the hull. */
export function surveyPost(ship:NonNullable<PlanetFlight['ship']>):LatLon|null {
  const exit=advanceGeo(ship,ship.heading+Math.PI,9);
  const start=surfacePoint(exit.lat,exit.lon);
  if(start.wet||flightRoof(exit.lat,exit.lon,.42,2.4)!==null)return null;
  let best:LatLon|null=null,range=10,clear=false;
  for(const offset of [0,30,-30,60,-60,90,-90]){
    const heading=exit.heading+offset*Math.PI/180;
    let height=start.height;
    for(let i=1;i<=80;i++){
      const d=i*.4,p=advanceGeo(exit,heading,d);
      const sample=surfacePoint(p.lat,p.lon);
      if(sample.wet||Math.abs(height-sample.height)>.4*MAX_GRADE+1e-6||flightRoof(p.lat,p.lon,.42,2.4)!==null)break;
      height=sample.height;
      if(d<=10)continue;
      // Prefer a dry winch column, retaining ordinary walking posts if no
      // full-width area can be reached from this ramp.
      const open=sample.shore>=3&&flightRoof(p.lat,p.lon,9)===null;
      if(open&&!clear||open===clear&&d>range){
        best={lat:p.lat,lon:p.lon};
        range=d;clear=open;
        if(i===80&&open)return best;
      }
    }
  }
  return best;
}

type Phase='idle'|'approach'|'entry'|'braking'|'landing'|'walk'|'survey'|'return'|'ascent'|'complete';

export function operationInfo(s:PlanetFlight,block:string|null) {
  const op=s.operation;
  const post=op&&'post' in op?op.post:null;
  const observation=op&&'observation' in op?op.observation:null;
  const dest=post??s.ship??(s.auto?s.target:null);
  const path=dest&&inverseGeo(s,dest);
  const distance=path?.metres??null;
  const bearing=path?angle(path.heading-s.heading):null;
  const heat=entryHeat(s);
  function show(phase:Phase,label:string,hint:string,enabled=true){
    return {phase,label,hint,enabled,active:phase!=='idle'&&phase!=='complete',
      post,observation,distance,bearing,heat};
  }
  if(op?.phase==='approach')return show('approach','Interrompre','Insertion à l’arrivée');
  if(op?.phase==='descent'){
    if(s.landing)return show('landing','Interrompre','Patins en approche');
    if(s.agl<=12000)return show('braking','Interrompre','Freinage · contrôle des appuis');
    return show('entry','Interrompre',s.altitude>120000?'Descente orbitale':'Entrée atmosphérique');
  }
  if(op?.phase==='walk')return show('walk','Arrêter la marche','Vers le poste de relevé');
  if(op?.phase==='survey'){
    if(distance!==null&&distance>SCAN_RADIUS)return show('survey','Rejoindre le poste','Relevé à pied');
    const ready=s.mask&&s.charge>=SCAN_COST;
    return show('survey','Faire le relevé',ready?'Relevé puis extraction':s.mask?'Recharge du masque':'Remets le masque',ready);
  }
  if(op?.phase==='return')return show('return',s.auto?'Arrêter le retour':'Extraire',s.auto?'Retour à la coque':'Relevé conservé');
  if(op?.phase==='ascent')return show('ascent','Interrompre','Extraction · orbite à 408 km');
  if(s.onFoot)return show('idle','Reconnaissance',s.refusal??'Trouver un poste de relevé');
  const error=s.refusal??block;
  if(op?.phase==='complete')return show('complete','Nouvelle insertion','Relevé rapporté en orbite',!block);
  return show('idle',s.auto?'Poser à l’arrivée':'Insertion',error??'Pose et reconnaissance',!block);
}
