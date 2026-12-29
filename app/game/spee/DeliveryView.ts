import * as T from 'three';
import {POD_EXIT} from './planetInsertion';
import {WELL_Z} from './planetFrame';
import {occupiedAt} from './planetWalk';
import {advanceGeo} from './planetGeodesy';
import {tangent} from './planetGrid';
import {geoToENU} from './geo';
import {surfaceHeight} from './planetSurface';
import type {ShuttleFrame} from './ShuttleView';

const {clamp,smoothstep,lerp}=T.MathUtils;
const UP=new T.Vector3(0,1,0);

/** The pod is upright in the same east/up/south basis as the nearby terrain.
 * Its windows face local +Z, while the ship and the hunter face local -Z.
 * Camera distances are in metres, including the short shoulder arm at the door. */
export class DeliveryView {
  private focus=new T.Vector3();
  private look=new T.Vector3();
  private last=new T.Vector3();
  private eye=new T.Vector3();
  private wall=new T.Ray();
  private shroud=new T.Sphere(new T.Vector3(),1.77);
  private direction=new T.Vector3();
  readonly position=new T.Vector3();

  /** Resolve the walk through the hatch while the centre of the payload
   * stays fixed. The entrance path starts at the actual boarding point. */
  pose(f:ShuttleFrame,actor:T.Group,camera:T.PerspectiveCamera){
    const d=f.payload!,pod=d.kind!=='drop',spear=d.kind==='spear',h=f.altitude;
    const deck=spear?.47:.235;
    const glazed=d.kind==='pod'&&d.open<.97;
    const sn=Math.sin(d.heading),cs=Math.cos(d.heading);
    this.position.set(0,h,0);
    actor.rotation.set(0,-d.heading,0);
    actor.position.set(0,h,0);
    if(!pod){
      // The harness comes out of the retracting well behind the pilot's seat.
      // Centre the load only after the helmet clears the sill.
      const rail=WELL_Z*(1-smoothstep(d.gap,2.1,4.7));
      actor.position.set(-sn*rail,h+1-smoothstep(d.gap,0,1.26),cs*rail);
    }else if(d.walk>0){
      if(d.from)actor.rotation.y+=Math.PI*smoothstep(d.walk,.03,.35);
      const blend=smoothstep(d.walk,.65,1);
      const entry=d.from?geoToENU({...d.from,altitude:surfaceHeight(d.from.lat,d.from.lon)},
        {lat:f.lat,lon:f.lon,altitude:0}):null;
      const x=sn*POD_EXIT*d.walk,z=-cs*POD_EXIT*d.walk;
      actor.position.set(entry?lerp(x,entry.east,blend):x,h,entry?lerp(z,-entry.north,blend):z);
      const floor=tangent(f.lat,f.lon).project(actor.position.x,actor.position.z).y;
      actor.position.y=lerp(h+deck,floor,smoothstep(d.walk,.35,.76));
    }else actor.position.y+=deck;
    actor.visible=f.third&&(!pod||d.open>.3);
    const focus=this.focus.copy(actor.position);
    focus.y+=pod?lerp(1.47,1.31,d.walk):1.1;

    if(!f.third){
      // Stay behind the pressure glazing. A pilot in a harness has a
      // freely orientable view throughout the descent.
      const shift=pod?(spear?-.65:.14)*(1-d.walk):0;
      // The central latch sits on the seam of both panes.
      const offset=glazed?.195*(1-d.walk):0;
      camera.position.copy(actor.position).add(this.eye.set(cs*offset-sn*shift,pod?1.725:1.75,sn*offset+cs*shift));
      camera.rotation.set(glazed?clamp(f.pitch,-.43,.38):f.pitch,-f.heading,0,'YXZ');
      return;
    }
    const narrows=1/Math.min(1,Math.max(.63,camera.aspect));
    const arm=(spear?6.55+2.6*d.open:pod?9.5:6.9)*narrows;
    const pitch=clamp(f.pitch-.11,-1.34,.82);
    const stage=d.phase==='opening'||d.phase==='closing';
    // During separation and capture keep the hull and the load in view.
    const escort=1-smoothstep(d.gap,pod?5:3.5,15);
    const tilt=lerp(pitch,-.075,escort);
    const distance=lerp(arm,17.4*narrows,escort);
    const aft=distance*Math.cos(tilt);
    const side=lerp(.31*arm,7,escort);
    camera.position.set(-Math.sin(f.heading)*aft+Math.cos(f.heading)*side,
      -distance*Math.sin(tilt),Math.cos(f.heading)*aft+Math.sin(f.heading)*side).add(focus);
    focus.y+=escort*(d.gap*.31+1.9);
    focus.y-=.46*(1-escort);
    if(stage){
      // Watch both leaves from the hinge side, then follow the pilot.
      const t=smoothstep(d.open,0,.85);
      // Orbit on a constant-radius arm. Interpolating the two points in a
      // straight line would put the lens through the pressure hull.
      const angle=Math.atan(.31)+1.88*t;
      this.look.set(Math.sin(angle)*arm,2.15,Math.cos(angle)*arm).applyAxisAngle(UP,-d.heading).add(focus);
      camera.position.lerp(this.look,t);
      focus.lerp(this.position,.37*d.walk);
      focus.y+=.36*d.walk;
    }
    if(f.agl<60){
      const floor=tangent(f.lat,f.lon).project(camera.position.x,camera.position.z).y;
      camera.position.y=Math.max(camera.position.y,floor+.55);
    }
    camera.lookAt(focus);
    // Ease toward the landing point while retaining visible sky at horizon.
    if(!stage)camera.rotateX(-.015*(1-escort));
  }

  /** Keep a walking view out of the closed back of the parked capsule. */
  avoid(f:ShuttleFrame,base:T.Vector3,camera:T.PerspectiveCamera,actor:T.Group){
    this.position.copy(base);
    if(!f.third||f.passenger||f.passage||Math.hypot(base.x,base.z)>8)return;
    const at=this.eye.set(0,f.altitude+1.86,0);
    const distance=this.direction.copy(camera.position).sub(at).length();
    if(distance<=.01)return;
    this.wall.set(at,this.direction.normalize());
    this.shroud.center.set(base.x,clamp(f.altitude+1.6,base.y+.95,base.y+2.42),base.z);
    const hit=this.wall.intersectSphere(this.shroud,this.last);
    if(!hit)return;
    const reach=at.distanceTo(hit)-.14;
    if(reach>distance)return;
    if(reach<2.8){
      // A wall directly behind the player would otherwise fill the screen
      // with their head. Find a clear shoulder, including in narrow alleys.
      const {project}=tangent(f.lat,f.lon),height=f.altitude+1.6;
      for(const sign of [1,-1]){
        const a=f.heading+sign*1.35+Math.PI,x=Math.sin(a)*3.35,z=-Math.cos(a)*3.35;
        const eye=this.look.set(x,Math.max(height+.59,project(x,z).y+.45),z);
        this.wall.set(at,this.direction.copy(eye).sub(at).normalize());
        const block=this.wall.intersectSphere(this.shroud,this.last);
        if(block&&at.distanceToSquared(block)<at.distanceToSquared(eye))continue;
        let clear=true;
        for(let i=1;i<=5;i++){
          const p=advanceGeo(f,a,i*.67);
          if(occupiedAt(p,height-.2,eye.y+.2,.23)){clear=false;break;}
        }
        if(!clear)continue;
        camera.position.copy(eye);
        camera.lookAt(Math.sin(f.heading)*.95,height-.5,-Math.cos(f.heading)*.95);
        return;
      }
      actor.visible=false;camera.position.copy(at);
      camera.rotation.set(f.pitch,-f.heading,0,'YXZ');
    }else{
      camera.position.copy(at).addScaledVector(this.direction,reach);
      camera.lookAt(0,f.altitude+1.46,0);
    }
  }
}
