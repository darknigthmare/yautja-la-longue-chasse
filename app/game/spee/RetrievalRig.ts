import * as T from 'three';
import {Panels} from './models';
import {WELL_Z,winchTravel,WINCH_ANCHOR,WINCH_LINE,WINCH_HOVER,type PlanetFrame} from './planetFrame';
import {gripOffset} from './PlanetScout';

const {smoothstep}=T.MathUtils;
const {sin,cos}=Math;
const DOWN=new T.Vector3(0,-1,0);

// Once the cable clears the rider's head the trolley carries its load aft,
// under the opening. The foot platform rises only after full retraction.
export function recoveryPath(r:NonNullable<PlanetFrame['recall']>) {
  const seat=r.seat??0;
  const slide=winchTravel(r.lift)/WELL_Z;
  const height=(1+WINCH_HOVER-WINCH_LINE)*smoothstep(seat,0,.32);
  return {slide,rail:WELL_Z*slide,height,seat,walk:T.MathUtils.clamp((seat-.41)/.59,0,1)};
}

// An independent belly winch follows the flight model. Its pivot slides
// within the circular fairlead so the vertical line clears the helmet.
export class RescueWinch {
  readonly root=new T.Group();
  private readonly cable:T.Group;
  private readonly hook:T.Group;
  private readonly jaws:T.Group[]=[];
  private readonly pulley:T.Group;
  private readonly offset=new T.Vector3();
  private readonly inverse=new T.Quaternion();

  private readonly delta=new T.Vector3();
  private readonly leaves:T.Object3D[];
  private readonly platform:T.Group;
  private readonly base:T.Group;
  private readonly guides:T.Group;

  constructor(ship:T.Group){
    this.leaves=[-1,1].map(s=>ship.getObjectByName('belly-door'+s)!);
    const step=new Panels(),guides=new Panels();
    step.box(0x243945,0,-.061,0,1.395,.122,1.713);
    for(const s of [-1,1]){
      guides.box(0x485c71,s*.729,-.5,.76,.072,1,.081);
      guides.box(0xdda15d,s*.728,-.5,.711,.024,1,.015);
      step.box(0x40525e,s*.71,.008,.743,.13,.139,.163);
      step.box(0xb17b53,s*.641,-.033,0,.063,.078,1.693);
      for(let j=0;j<7;j++){
        step.box(0x111e29,s*.275,.001,(j-3)*.214,.47,.008,.149);
        step.box(0x6febee,s*.544,.006,(j-3)*.214,.028,.011,.158,true);
      }
    }
    this.platform=step.build('retrieval-platform');
    this.platform.visible=false;
    this.guides=guides.build('retrieval-guides');
    this.guides.position.set(0,3.682,WELL_Z);
    this.guides.visible=false;
    ship.add(this.platform,this.guides);
    const base=new Panels(),line=new Panels(),clasp=new Panels();
    base.box(0x293f4c,0,-.011,.133,.441,.168,.132);
    for(const s of [-1,1]){
      base.box(0xc4935a,s*.154,-.065,.044,.061,.214,.23);
      base.box(0x72e7f2,s*.155,.004,.094,.068,.035,.206,true);
    }
    this.base=base.build('planet-winch-socket');
    line.add(new T.CylinderGeometry(.029,.029,1,8),0x2a3339,0,-.5,0);
    for(const s of [-1,1]){
      line.box(0xffbf55,s*.021,-.5,0,.019,1,.031,true);
      const jaw=new Panels();
      jaw.box(0x9c6633,0,-.071,0,.052,.149,.105);
      jaw.box(0x526776,-s*.039,-.135,0,.098,.039,.106);
      const arm=jaw.build('planet-winch-jaw'+s);
      arm.position.set(s*.109,.046,0);
      this.jaws.push(arm);
      clasp.box(0x75eddf,s*.092,.045,0,.071,.032,.114,true);
    }
    const roller=new Panels();
    roller.add(new T.CylinderGeometry(.113,.113,.22,12).rotateZ(Math.PI/2),0x526776,0,0,0);
    for(let i=0;i<6;i++){
      const angle=Math.PI*i/3;
      roller.box(0xb5804c,0,.107*sin(angle),.107*cos(angle),.212,.027,.027);
    }
    this.pulley=roller.build('planet-winch-roller');
    clasp.add(new T.CylinderGeometry(.057,.12,.166,8),0x536879,0,.054,0);
    clasp.add(new T.CylinderGeometry(.089,.087,.042,8),0xffbf55,0,.096,0,true);
    this.cable=line.build('planet-winch-cable');
    this.hook=clasp.build('planet-winch-hook');
    this.hook.add(...this.jaws);
    this.root.name='planet-winch';
    this.root.add(this.base,this.pulley,this.cable,this.hook);
    this.root.visible=false;
  }

  update(f:PlanetFrame,ship:T.Group,scout:T.Group) {
    const recall=f.onFoot?f.recall:undefined;
    this.root.visible=!!recall&&ship.visible&&(recall.cable>0||recall.lift>0||recall.phase==='hover');
    const path=recall&&recoveryPath(recall);
    const closed=smoothstep(path?.seat??0,.774,.973);
    const transit=!f.onFoot&&f.payload&&f.payload.kind!=='pod'?f.payload:undefined;
    const opening=transit?1-smoothstep(transit.gap,3.1,4.9):smoothstep(recall?.lift??0,9.3,12.85)*(1-closed);
    for(let i=0;i<2;i++){
      this.leaves[i].position.set((i?1:-1)*.84*opening,-.084*opening,0);
    }
    this.guides.visible=this.platform.visible=!!path&&path.slide>.995&&closed<1;
    if(transit?.kind==='drop'&&transit.gap<2.15){
      this.guides.visible=this.platform.visible=true;
      this.platform.position.set(0,1-smoothstep(transit.gap,0,1.26)-transit.gap-.006,WELL_Z);
      this.platform.scale.x=1-smoothstep(transit.gap,1.06,2.15);
      this.guides.scale.y=this.guides.position.y-this.platform.position.y;
    }
    if(!this.root.visible||!recall||!path)return;
    const release=smoothstep(path.seat,.32,.41);
    // Keep the car on the shaft while the pilot walks forward.
    const stow=smoothstep(path.seat,.69,.78);
    this.platform.position.set(0,recall.lift-WINCH_HOVER+path.height-.006-.531*stow,WELL_Z);
    this.guides.scale.y=this.guides.position.y-this.platform.position.y;
    this.platform.scale.x=smoothstep(recall.lift,13.48,13.95);
    const park=smoothstep(path.seat,.41,.62);
    this.root.position.set(0,WINCH_ANCHOR+path.height+1.183*park,path.rail+.43*release)
      .applyQuaternion(ship.quaternion).add(ship.position);
    this.root.quaternion.copy(ship.quaternion);
    const offset=this.offset.set(0,0,gripOffset).applyQuaternion(scout.quaternion)
      .applyQuaternion(this.inverse.copy(ship.quaternion).invert());
    this.base.position.copy(offset);
    this.pulley.position.copy(offset);
    this.pulley.position.y-=.159;
    this.pulley.rotation.x=recall.cable/.113;
    const spread=recall.lift>0?.66*release:.66*(1-smoothstep(recall.cable,WINCH_LINE-.28,WINCH_LINE));
    this.jaws[0].rotation.z=-spread;
    this.jaws[1].rotation.z=spread;
    this.cable.position.copy(offset);
    const delta=this.delta.set(recall.swayX??0,-(recall.drop??recall.cable),recall.swayZ??0)
      .applyQuaternion(this.inverse);
    this.cable.scale.y=recall.cable;
    this.cable.visible=recall.cable>.01;
    this.hook.visible=this.cable.visible||recall.lift>0;
    this.hook.position.copy(offset).add(delta);
    if(this.cable.visible)this.cable.quaternion.setFromUnitVectors(DOWN,delta.normalize());
    this.hook.quaternion.copy(this.inverse).multiply(scout.quaternion);
  }
}
