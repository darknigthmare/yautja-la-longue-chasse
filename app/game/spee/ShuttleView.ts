import * as T from 'three';
import {chaseArm} from './launch';
import {SKIFF_LIMIT,type PlanetFrame} from './planetFrame';
import {orthometric} from './earthDatum';
import {surfaceHeight} from './planetSurface';
import type {SpeeState} from './simulation';
import type {Helm} from './space';
import type {Jets,Stick} from './Propulsion';

const {clamp,smoothstep,lerp}=T.MathUtils;
const {sin,cos,hypot}=Math;
const RIGHT=new T.Vector3(1,0,0);

// These optional fields are only a view of the current helm. Neither the
// rendering clock nor the physical flight history is reset at the air limit.
export type ShuttleFrame=PlanetFrame & {
  visor?:import('./visor').MaskKit;
  pursuit?:{low:number;guard:number;bound:boolean;action?:string;beat:number};
  outfit?:import('./yautjaFittings').DressView;
  stick?:Stick & {braking:boolean};
  orbital?:{helm:Helm;jets?:Jets;brake:number;pulse:number};
};

export function orbitalFrame(s:SpeeState,dt:number,jets?:Jets):ShuttleFrame {
  const log=s.space!;
  const h=log.skiff!;
  const {lat,lon,heading,pitch,east,north,up}=h;
  // The orbital log owns h. PlanetView and all of its actors share H.
  const {altitude}=orthometric(h);
  const speed=hypot(east,north);
  const brake=Number(log.order==='brake');
  const pulse=log.pulse?smoothstep(h.altitude,130000,180000):0;
  return {
    lat,lon,altitude,heading,pitch,roll:h.roll??0,course:speed>.01?Math.atan2(east,north):heading,
    agl:Math.max(0,altitude-surfaceHeight(lat,lon)),speed,vertical:up,
    manual:true,thermal:false,cloak:false,third:s.third,ship:null,onFoot:false,
    jd:s.epoch+s.physical/86400,time:s.time,dt,mask:true,charge:s.charge,entryHeat:0,
    orbital:{helm:h,jets,brake,pulse},
  };
}

// A single camera and airframe throughout the transfer. Above 110 km its
// local axes, arm and lens exactly match the skiff in carrier space.
// The distant survey camera still needs enough room to see the whole disc.
export function flightCamera(f:ShuttleFrame,c:T.PerspectiveCamera,craft:T.Group,bank:number,eye:T.Vector3Like){
  const high=smoothstep(f.altitude,16_000,110_000)*(1-smoothstep(f.altitude,420_000,1_600_000));
  const free=f.manual?smoothstep(f.agl,3,36):0;
  const follow=Math.max(free,high);
  const speed=hypot(f.speed,f.vertical??0);
  const fast=smoothstep(speed,45,SKIFF_LIMIT);
  const dynamic=smoothstep(speed,35,1350);
  const pulse=f.orbital?.pulse??0;
  const heat=clamp(f.entryHeat??0,0,1);
  const orbitLens=64+fast*(f.third?9:4)+pulse*(f.third?7:4);
  const airLens=(c.aspect<1?72:64)+dynamic*(f.third?6:2)+heat*(f.third?2.2:1.2);
  c.fov=lerp(airLens,orbitLens,high);
  c.updateProjectionMatrix();
  if(!follow)return;
  // Positive roll means right wing down. Local forward is negative Z.
  const roll=-(f.roll??0);
  const induced=f.roll===undefined?bank*(1-high):0;
  const aim=new T.Quaternion().setFromEuler(new T.Euler(f.pitch,-f.heading,roll+induced,'YXZ'));
  const lens=aim.clone();
  const arm=new T.Vector3();
  if(f.third){
    craft.quaternion.slerp(aim,follow);
    // Keep some horizon reference under aerodynamic load. In vacuum
    // both the chase camera and the ship use the full commanded roll.
    lens.setFromEuler(new T.Euler(f.pitch,-f.heading,roll*(.56+.44*high)+.23*induced,'YXZ'));
    const chase=chaseArm(c.aspect,1,f.altitude,f.altitude,0);
    const back=chase.length*cos(chase.elevation);
    const rise=2+chase.length*sin(chase.elevation);
    arm.set(0,rise,back).applyQuaternion(lens);
    lens.multiply(new T.Quaternion().setFromAxisAngle(RIGHT,-Math.atan2(rise-2-chase.aim,back)));
  }else{
    arm.copy(eye).applyQuaternion(aim);
    lens.multiply(new T.Quaternion().setFromAxisAngle(RIGHT,-.075));
    craft.quaternion.slerp(aim,follow);
    craft.position.lerp(new T.Vector3(0,f.altitude,0),follow);
  }
  arm.y+=f.altitude;
  c.position.lerp(arm,follow);
  c.quaternion.slerp(lens,follow);
  // A steep climb can push the pursuit arm underground. Re-aim at the
  // craft when the low-altitude ground constraint shortens the elevation.
  const minimum=f.altitude-f.agl+.54;
  if(f.third&&c.position.y<minimum){
    c.position.y=minimum;
    c.lookAt(0,f.altitude+2.35,0);
  }
}
