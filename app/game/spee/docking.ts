import { CATCH_Z,type BayMode,type Capture } from './bayPilot.ts';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import { BAY_CLEARANCE, SILL_Z, bayEase as ease, crossing } from './launch.ts';
import { CLASSIC_HULL } from './hull.ts';

/** Metres and seconds in the moving carrier frame. The berth is at (0,0,0).
 * A positive Z velocity enters the aperture. +Y is the deck normal. */
export const DOCK_SECONDS=20;
export const DOCK_FAST=8;
const GRIP=10.6, ALIGN=6, FINAL=9.5, STOP=13.5, TURN=16.9, TOUCHDOWN=18.7;

type Point={x:number;y:number;z:number};
type DockState={
  space?:{berth?:BayMode};
  ship:Point;origin:Point;progress:number;abort:boolean;fast:boolean;thrust:number;
};

export function capture(s:Pick<DockState,'space'>){
  const mode=s.space?.berth;
  return typeof mode==='object'?mode:undefined;
}
export function dockStart(s:Pick<DockState,'space'>){return capture(s)?GRIP/DOCK_SECONDS:0;}

function seconds(progress:number) {
  return Math.max(0,Math.min(1,progress))*DOCK_SECONDS;
}

// The free-flight pilot stops at the alignment point. A cubic Hermite
// segment takes it from rest to the first brake gate at 55 m/s. The next
// two legs keep the same velocity at contact and brake at 12 and 3.25 m/s².
function inbound(t:number) {
  if(t<ALIGN){
    const u=t/ALIGN;
    return {z:-850+u*u*(1785-1080*u),velocity:u*(595-540*u)};
  }
  if(t<FINAL){
    const u=t-ALIGN;
    return {z:-145+u*(55-6*u),velocity:55-12*u};
  }
  const remaining=Math.max(0,STOP-t);
  return {z:remaining?-1.625*remaining*remaining:0,velocity:3.25*remaining};
}

export function dockingPose(progress:number,catchAt?:Capture) {
  const t=seconds(progress),{z,velocity}=inbound(t);
  const u=Math.min(1,t/ALIGN),v=Math.max(0,Math.min(1,(t-TURN)/(TOUCHDOWN-TURN)));
  const alignment=1-u*u*u*(10+u*(6*u-15)),lift=1-ease(t,TURN,TOUCHDOWN);
  const x=36*alignment,y=BAY_CLEARANCE*lift+(28-BAY_CLEARANCE)*alignment;
  const slope=5*u*u*(1-u)*(1-u);
  const vx=-36*slope,vy=-(28-BAY_CLEARANCE)*slope-6*BAY_CLEARANCE*v*(1-v)/(TOUCHDOWN-TURN);
  // Align the bow with the velocity vector. Turn about the vertical only
  // once the whole hull has passed the sill and stopped over the turntable.
  const turn=ease(t,STOP,TURN);
  const yaw=Math.PI*(1-turn)+(t<ALIGN?Math.atan2(vx,velocity):0);
  const pitch=t<ALIGN?Math.atan2(vy,Math.hypot(vx,velocity)):0;
  const roll=.078*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u);
  const clear=catchAt?0:ease(-z,26,145);
  const power=(.57-.29*clear)*(1-ease(t,18.05,18.85));
  const cruise=.83*(1-ease(t,2.4,3.31));
  const brake=(.36+.44*clear)*ease(t,3.31,4.2)*(1-ease(t,11.3,STOP));
  const pose={x,y,z,yaw,pitch,roll,vx,vy,velocity,clear,turn,power,brake,cruise,
    gear:ease(t,12.25,14.3),clamps:ease(t,TOUCHDOWN,19.12),
    door:ease(t,19.12,19.73),ramp:ease(t,19.12,DOCK_SECONDS),
    shadow:(1-lift*.64)*(1-ease(-z,6,12.5))};
  if(catchAt&&t<STOP){
    // Cubic Hermite contact keeps the exact position and approach velocity
    // of the three skids. The turntable only starts once all axes are at rest.
    const span=STOP-GRIP,a=Math.max(0,(t-GRIP)/span),b=1-a;
    const value=(p:number,v:number)=>b*b*((1+2*a)*p+a*span*v);
    const derivative=(p:number,v:number)=>-6*a*b*p/span+b*(1-3*a)*v;
    const tilt=b*b*(1+2*a);
    const q=catchAt,dy=q.y-BAY_CLEARANCE;
    Object.assign(pose,{x:value(q.x,q.vx),y:BAY_CLEARANCE+value(dy,q.vy),z:value(CATCH_Z,q.vz),
      vx:derivative(q.x,q.vx),vy:derivative(dy,q.vy),velocity:derivative(CATCH_Z,q.vz),
      yaw:Math.PI-q.yaw*tilt,pitch:q.pitch*tilt,roll:-q.roll*tilt,shadow:1-lift*.64});
  }
  return pose;
}

/** The boom stays behind the moving shuttle. During the half-turn it
 * shortens laterally to clear the gantries. Lens compensation prevents the
 * transition to the shorter radius from clipping a wing in portrait mode. */
export function dockingCamera(progress:number,aspect:number,contact?:Capture,spec?:FlagshipHullSpec) {
  const p=dockingPose(progress,contact);
  const side=Math.sin(Math.PI*p.turn),aft=Math.cos(Math.PI*p.turn);
  const portrait=Math.max(0,1/Math.max(.32,aspect)-1);
  const length=17.6+p.clear*(7+8*portrait);
  const landing=ease(seconds(progress),TURN,DOCK_SECONDS);
  const x=p.x+8.45*side*(.8+.2*side*side)+(p.turn===0?length*Math.sin(p.yaw):0);
  const z=p.z-length*aft;
  const y=p.y+4.85+3.1*p.clear+1.32*side*side+.45*landing;
  const lookX=p.x,lookY=p.y+2.03+1.4*p.clear,lookZ=p.z;
  const radius=Math.hypot(x-lookX,z-lookZ,y-lookY);
  // Kwei's stern passes very close to the boom at mid-turn. Fit the lens
  // to the projected section corners, not to a fixed five-metre skiff.
  let field=(7.7+1.9*side*side)/(Math.max(.32,aspect)*radius);
  if(spec){
    const reach=Math.hypot(x-lookX,z-lookZ),tilt=(y-lookY)/radius,forward=reach/radius;
    const angle=p.yaw-Math.atan2(x-lookX,z-lookZ),sin=Math.sin(angle),cos=Math.cos(angle);
    for(const section of spec.silhouette.sections){
      for(const sign of [-1,1]){
        const lateral=sign*section.halfWidth;
        const along=section.z*cos-lateral*sin;
        const width=Math.abs(lateral*cos+section.z*sin)/Math.max(.32,aspect);
        for(const edge of [section.top,section.bottom]){
          const up=p.y+spec.dimensions.height/2+edge-lookY;
          const depth=radius-along*forward-up*tilt;
          const half=Math.max(width,Math.abs(up*forward-along*tilt));
          field=Math.max(field,1.11*half/Math.max(.1,depth));
        }
      }
    }
  }
  const fov=Math.max(64+14*side*side,Math.min(163,2*Math.atan(field)*180/Math.PI));
  return {x,y,z,lookX,lookY,lookZ,fov};
}

export function dockingInstruction(progress:number,abort=false,contact?:Capture,spec:FlagshipHullSpec=CLASSIC_HULL) {
  if(abort)return contact?'Dégagement du berceau':'Dégagement vers l’orbite';
  const p=dockingPose(progress,contact);
  if(contact&&p.velocity>0)return 'Prise mécanique du berceau';
  if(p.clear>.01)return 'Alignement sur le vaisseau-mère';
  const stage=crossing(SILL_Z-p.z,spec);
  if(stage==='before')return 'Freinage devant le sas';
  if(stage==='inside')return 'Franchissement du sas';
  if(p.velocity>0)return 'Centrage sur le berceau';
  if(p.turn<1)return 'Demi-tour sur le berceau';
  if(p.y>0)return 'Pose sur les patins';
  if(p.clamps<1)return 'Verrouillage des patins';
  return 'Ouverture de la rampe';
}

function place(s:DockState) {
  const p=dockingPose(s.progress,capture(s));
  s.ship={x:p.x,y:p.y,z:p.z};
  s.thrust=p.power*14;
}

export function beginDocking(s:DockState){
  s.origin={...s.ship};
  s.abort=false;
  s.progress=dockStart(s);
  place(s);
}

/** Only the existing flight fields are changed here. The caller advances
 * mission clocks and owns the transition to the next scene. */
export function stepDocking(s:DockState,dt:number):'docking'|'orbit'|'hangar' {
  const distance=dt*(s.fast?DOCK_FAST:1)/DOCK_SECONDS;
  const next=s.progress+(s.abort?-distance:distance);
  if(s.abort&&next<dockStart(s)+1e-9){
    s.progress=0;s.abort=false;s.thrust=0;
    s.ship={...s.origin};
    return 'orbit';
  }
  s.progress=next>1-1e-9?1:Math.max(0,next);
  place(s);
  return s.progress===1?'hangar':'docking';
}

export function isDockingState(s:DockState&{elapsed:number}) {
  if(!s.ship||!s.origin||!(s.progress>=dockStart(s)&&s.progress<1&&s.elapsed*DOCK_FAST+.0001>=(s.progress-dockStart(s))*DOCK_SECONDS))return false;
  const p=dockingPose(s.progress,capture(s));
  return Math.hypot(s.ship.x-p.x,s.ship.y-p.y,s.ship.z-p.z)<.0001&&Math.abs(s.thrust-p.power*14)<.0001;
}
