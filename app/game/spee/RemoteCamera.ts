import * as T from 'three';
import { chaseArm } from './launch';
import { expeditionHull,pilotEye } from './hull';
import { SKIFF_LIMIT } from './planetFrame';
import type { SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';

const {smoothstep}=T.MathUtils;

// At the local interface this is the orbital camera expressed relative to
// the terrain origin. The lower limit keeps both the seat and wings clear.
export function remoteCamera(s:SpeeState,m:TerrainModel,c:T.PerspectiveCamera,craft:T.Group){
  const a=s.ship,agl=a.y-m.height(a.x,a.z);
  const control=smoothstep(agl,1,29);
  const pitch=s.pitch*control,bank=(s.space!.skiff!.roll??0)*control;
  const speed=Math.hypot(s.vx,s.vz,s.vertical);
  const fast=smoothstep(speed,45,SKIFF_LIMIT);
  craft.rotation.set(pitch,-s.yaw,-bank,'YXZ');
  c.quaternion.copy(craft.quaternion);
  c.fov=64+fast*(s.third?9:4);
  if(s.third){
    const arm=chaseArm(c.aspect,1,650,650,0);
    const back=arm.length*Math.cos(arm.elevation),rise=2+arm.length*Math.sin(arm.elevation);
    c.position.set(0,rise,back).applyQuaternion(craft.quaternion).add(craft.position);
    c.rotateX(-Math.atan2(rise-2-arm.aim,back));
    const minimum=m.height(c.position.x,c.position.z)+.68;
    if(c.position.y<minimum){
      c.position.y=minimum;
      c.lookAt(a.x,a.y+2+arm.aim,a.z);
    }
  }else{
    c.position.copy(pilotEye(expeditionHull(s))).applyQuaternion(craft.quaternion).add(craft.position);
    c.rotateX(-.075);
  }
  c.updateProjectionMatrix();
}
