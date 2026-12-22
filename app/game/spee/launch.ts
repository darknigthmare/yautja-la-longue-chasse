import type { FlagshipHullSpec } from '../systems/flagshipHulls';
import { CLASSIC_HULL } from './hull.ts';

/** Metres in carrier space. The aperture is centred at z=-12.55, sill y=.89.
 * A symmetric profile also permits recalling a departure before separation.
 * Only simulation time drives the clamps, skids, shadows and camera. */
export const LAUNCH_SECONDS=7.5;
export const SILL_Z=-12.55;
export const BAY_CLEARANCE=2.28;
export const bayEase=(t:number,a:number,b:number)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
};

export function bayPose(progress:number){
  const t=progress*LAUNCH_SECONDS;
  const lift=bayEase(t,.96,2.85);
  // Zero speed on the pad and no horizontal motion until clear of the sill.
  // The straight part of the track keeps the hull level under the upper braces.
  const forward=Math.max(t-2.52,0),z=forward?-3.65*forward*forward:0;
  const clear=bayEase(-z,29,76);
  const y=BAY_CLEARANCE*lift;
  return {x:0,y,z,clear,clamps:1-bayEase(t,.21,.9),velocity:7.3*forward,gear:1-bayEase(t,1.9,3.54),
    ramp:1-bayEase(t,0,.92),door:1-bayEase(t,.22,1.16),power:bayEase(t,.65,2.65),
    pitch:-.045*bayEase(t,2.66,3.6)*(1-clear),shadow:(1-lift*.64)*(1-bayEase(-z,6,12.5))};
}

// La trajectoire est commune. C'est le passage du nez puis de la poupe,
// et non celui de l'origine du modèle, qui détermine le dégagement du sas.
export function crossing(z:number,spec:FlagshipHullSpec) {
  const sections=spec.silhouette.sections;
  return z+sections[0].z>0?'before':z+sections[sections.length-1].z>0?'inside':'clear';
}

export function bayInstruction(progress:number,abort:boolean,spec:FlagshipHullSpec=CLASSIC_HULL){
  if(abort)return 'Retour au berceau';
  const p=bayPose(progress);
  if(p.door>0)return 'Fermeture de la rampe';
  if(p.velocity===0)return 'Sustentation';
  const stage=crossing(p.z-SILL_Z,spec);
  if(stage==='before')return 'Avance vers le sas';
  if(stage==='inside')return 'Franchissement du sas';
  return 'Dégagement du vaisseau-mère';
}

/** Keep the aft nozzles below the horizon. Converge to free flight at
 * the terminal hover and maintain the same framing on either side of LOD. */
export function chaseArm(aspect:number,clear:number,height:number,orbit:number,release:number) {
  const approach=1-bayEase(height,Math.min(orbit*.2,40000),orbit);
  const close=1-bayEase(height-release,0,Math.min(3500,orbit*.18));
  const elevation=.17+clear*(.115+.80*approach-.545*close);
  const length=18+clear*(Math.max(0,1/Math.max(.32,aspect)-1)*8);
  return {elevation,length,aim:1.75*clear*(1-close)};
}

type Fix={lat:number;lon:number};
/** Heading of the great circle at the ship, not the constant bearing of
 * the runway. Near the pole the final east tangent is the stable fallback. */
export function arcHeading(current:Fix,target:Fix,reverse=false){
  const rad=Math.PI/180,lon=(target.lon-current.lon)*rad,phi=target.lat*rad,lat=current.lat*rad;
  const x=Math.sin(lon)*Math.cos(phi);
  const y=Math.cos(lat)*Math.sin(phi)-Math.sin(lat)*Math.cos(phi)*Math.cos(lon);
  if(Math.abs(x)+Math.abs(y)<1e-10)return Math.PI/2;
  return Math.atan2(reverse?-x:x,reverse?-y:y);
}
