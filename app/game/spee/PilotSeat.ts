import * as T from 'three';
import {Panels} from './models';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {pilotEye} from './hull';
import {cabinFrame} from './cabinFrame';

const {clamp,smoothstep,lerp}=T.MathUtils;
const blue=0x76f3fa,amber=0xf5ae58,iron=0x192a34,steel=0x5b7480,brass=0xb47c48;

// Normalised time runs in either direction. The same seat is reached from
// the hangar aisle and from the retrieval well. All points are craft-local.
const referenceEye={x:0,y:2.67,z:0};
export function mounting(progress:number,x:number,z:number,eye:T.Vector3Like=referenceEye){
  const approach=smoothstep(progress,0,.68);
  const step=smoothstep(progress,.19,.56);
  const sit=smoothstep(progress,.55,.88);
  const grab=smoothstep(progress,.66,.99);
  const bob=.045*Math.sin(progress*Math.PI*6)*(1-step);
  return {
    x:lerp(x,eye.x,approach),z:lerp(z,eye.z-.145,approach),step,sit,grab,
    foot:1.021+(.17+eye.y-referenceEye.y)*sit,
    eye:lerp(2.881,eye.y,sit)+bob,
    rest:smoothstep(progress,.7,.98),
  };
}

function stick(s:number){
  const b=new Panels();
  b.add(new T.CylinderGeometry(.036,.054,.361,10),iron,0,.184,0);
  b.add(new T.CylinderGeometry(.059,.047,.145,10),steel,0,.263,0);
  for(let i=0;i<5;i++)b.add(new T.CylinderGeometry(.057,.057,.009,10),iron,0,.202+i*.027,0);
  b.box(steel,0,.357,-.008,.111,.077,.128);
  b.box(s===1?amber:blue,0,.402,.004,.064,.013,.067,true);
  b.box(brass,-s*.058,.347,.009,.021,.054,.086);
  return b.build('seat-stick'+s);
}

function glove(s:number){
  const b=new Panels();
  // Curled fingers and a separate thumb wrap the hand grip.
  b.add(new T.DodecahedronGeometry(1).scale(.093,.113,.103),steel,s*.043,0,.055);
  for(let i=0;i<4;i++){
    const y=-.058+i*.041;
    b.box(iron,-s*.04,y,-.021,.067,.036,.106);
    b.box(i===2?brass:steel,-s*.037,y,-.067,.05,.024,.021);
  }
  b.beam(iron,[s*.036,.046,.054],[-s*.044,.09,.019],.051);
  b.beam(steel,[s*.025,-.014,.077],[-s*.078,-.23,.444],.151);
  b.beam(brass,[s*.046,.021,.096],[-s*.033,-.124,.339],.133);
  for(let i=0;i<4;i++) {
    b.beam(iron,[-s*.052,-.014-i*.024,.125+i*.039],[s*.078,-.013-i*.024,.127+i*.039],.036);
    b.box(i===2?amber:blue,s*.001,-.004-i*.024,.142+i*.039,.071,.013,.017,true);
  }
  return b.build('seat-glove'+s);
}

// Mechanical controls are visible from the aisle. Only the subjective
// view borrows the closed-hand meshes. External arms use their own IK.
export class PilotSeat {
  readonly root=new T.Group();
  private readonly rest:T.Object3D;
  private readonly cushion:T.Object3D;
  private readonly hood?:T.Object3D;
  private readonly controls=[-1,1].map(s=>({s,stick:stick(s),hand:glove(s)}));
  private readonly frame?:T.Group;
  private readonly exterior:T.Object3D[];
  private readonly base=new T.Vector3(0,1,0);
  readonly eye=new T.Vector3().copy(referenceEye);
  constructor(ship:T.Group,spec?:FlagshipHullSpec){
    this.root.name='pilot-grips';
    this.exterior=spec?ship.children.filter(node=>node.userData.exterior):[];
    if(spec){
      this.eye.copy(pilotEye(spec));
      this.base.copy(spec.anchors.pilotSeat);
      this.base.y+=spec.dimensions.height/2;
      this.root.position.copy(this.eye).sub(referenceEye);
      this.frame=cabinFrame(spec);
      this.frame.position.y=referenceEye.y;
      this.frame.visible=false;
      this.root.add(this.frame);
    }
    this.rest=ship.getObjectByName('pilot-backrest')!;
    this.cushion=ship.getObjectByName('pilot-cushion')!;
    this.hood=ship.getObjectByName('boarding-hood');
    const b=new Panels();
    for(const {s,stick,hand} of this.controls){
      b.add(new T.CylinderGeometry(.094,.106,.066,14),steel,s*.551,2.053,-.681);
      b.add(new T.CylinderGeometry(.077,.086,.02,14),brass,s*.551,2.089,-.681);
      stick.position.set(s*.551,2.095,-.681);
      this.root.add(stick,hand);
    }
    b.box(iron,0,1.065,-.79,.941,.105,.431);
    for(const s of [-1,1]){
      b.box(steel,s*.16,1.136,-.739,.224,.077,.354);
      for(let j=0;j<4;j++)b.box(iron,s*.16,1.179,-.842+j*.066,.168,.02,.034);
    }
    this.root.add(b.build('pedal-box'));
    ship.add(this.root);
  }

  update(visible:boolean,subjective:boolean,aspect:number,power:number,roll:number,brake:number,
    grip=1,rest=1,scan=false){
    // Telescoping back clears the low seat before the pilot crosses the sill.
    const seated=visible&&subjective;
    // Le fauteuil de commandement se range en avant de l'allée libre.
    const z=this.base.z>0&&!seated?0:this.base.z;
    const base=lerp(1,this.base.y,rest);
    this.rest.scale.y=.126+.874*rest;
    this.rest.position.set(this.base.x,base-1+1.42*(1-this.rest.scale.y),z);
    this.cushion.scale.y=.035+.965*smoothstep(rest,0,.60);
    this.cushion.position.set(this.base.x,base-this.cushion.scale.y,z);
    for(const skin of this.exterior)skin.visible=!seated;
    // Optional telescopic roof on low craft. Clear the headroom on approach
    // from the aisle or through the well, not just because the ramp is down.
    if(this.hood){
      const open=visible&&!subjective?1:1-smoothstep(rest,.75,1);
      for(const cap of this.hood.children){
        const {x,y,z,width,depth}=cap.userData.folded;
        cap.position.set(x*open,y*open,z*open);
        cap.scale.set(lerp(1,width,open),1,lerp(1,depth,open));
      }
    }
    this.root.visible=visible;
    if(!visible)return;
    const compact=subjective?smoothstep(aspect,.4,1.28):1;
    this.root.scale.x=lerp(.415,1,compact);
    if(this.frame){
      this.frame.visible=seated;
      // Jamais plus étroit que le poste commun : les accoudoirs
      // masqueraient l'altitude et la vitesse sur un écran vertical.
      this.root.scale.x=seated?Math.max(this.root.scale.x,clamp(aspect*.74,.24,1)):1;
      this.frame.scale.x=aspect/(1.78*this.root.scale.x);
    }
    for(const {s,stick,hand} of this.controls){
      const lock=smoothstep(grip,s<0?0:.18,s<0?.82:1);
      const fore=s<0?-clamp(power,-1,1)*.233:.27*brake;
      stick.rotation.set(lock*fore,0,-clamp(roll,-.46,.46)*lock*.63);
      hand.visible=subjective&&grip>.002;
      if(!hand.visible)continue;
      hand.quaternion.copy(stick.quaternion);
      hand.rotateX(.46*(1-lock)+(scan&&s>0?-.19:0));
      hand.position.set(0,.248,0).applyQuaternion(stick.quaternion).add(stick.position);
      hand.position.x-=s*.29*(1-lock);
      hand.position.y-=.53*(1-lock);
      hand.position.z+=.366*(1-lock);
    }
  }
}
