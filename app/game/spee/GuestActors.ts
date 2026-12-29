import * as T from 'three';
import {bend,combatPose,poses,type BannedFrame,type Pose} from './ExoBannedView';
import {human} from './humanPrey';
import {dressHuman,wearPose,type HumanSkin} from './humanSkin';
import {animateHunter} from './models';
import {guestIds,guestLessons,guestPlace,person,released,smooth,thaw,transportPad,type GuestId,type Visit} from './guestPath';
import {GuestFerry} from './GuestFerry';
import {EightArms} from './EightArms';
import {Panels} from './Panels';
import type {ArenaScene} from './exoArenaSession';
import type {BannedFoe} from './exoBanned';
import {POD} from './captiveBodies';

const asleep:Pose={...poses.rest,lean:0,head:-.1,rx:.04,rz:.1,re:.12,lx:.04,lz:-.1,le:.12,hr:0,kr:0,hl:0,kl:0};
const metal=0x9aaca9,wood=0x815338,grip=0x172327,ring=0xb87845;
function baton(id:GuestId){
  const b=new Panels(),arm=guestLessons[id].arm;
  const length=arm==='gaff'?1.65:arm==='axe'?1.12:arm==='guard'?.76:.51;
  b.beam(wood,[0,-.28,0],[0,length,0],.053);
  for(let i=0;i<8;i++)b.add(new T.CylinderGeometry(.036,.036,.027,10),i%4?grip:ring,0,i*.029-.09,0);
  b.add(new T.SphereGeometry(.044,10,7),ring,0,-.28,0);
  if(arm==='gaff'){
    b.add(new T.ConeGeometry(.055,.32,9),metal,0,length+.12,0);
    for(const s of [-1,1])b.beam(ring,[0,length+.03,0],[.07*s,length-.17,0],.025);
  }else if(arm==='axe'){
    b.box(grip,0,length-.11,0,.112,.23,.22);
    b.beam(metal,[0,length,0],[0,length-.08,-.29],.11);
    b.box(metal,0,length-.2,-.25,.069,.29,.15);
    b.beam(ring,[0,length-.36,-.18],[0,length-.48,-.08],.064);
  }else{
    b.box(wood,0,.15,0,.082,.065,.285);
    b.box(metal,0,(length+.21)/2,0,.054,length-.14,.083);
    b.box(grip,0,(length+.13)/2,.05,.058,length-.21,.017);
    b.add(new T.SphereGeometry(.051,10,8),ring,0,length,0);
  }
  return b.build('arme-d-exercice');
}
class GuestModel{
  readonly body:T.Group;
  private readonly weapon:T.Group;
  private posture={...asleep};
  private gait=0;
  private active=false;
  constructor(parent:T.Group,id:GuestId){
    const who=person(id),g=this.body=human(id==='amari'?'marine':'raider',who.tall);
    g.name='invite-'+id;parent.add(g);
    (g.userData.gun as T.Object3D).visible=false;
    const tool=this.weapon=baton(id);
    g.getObjectByName('elbow-1')!.add(tool);tool.position.set(0,-.41,0);
    tool.rotation.x=-1.38;
    void dressHuman(g,id,skin=>{
      (g.userData.gun as T.Object3D).visible=false;
      skin.rig.joints.handR.add(tool);tool.position.set(0,-.09,.03);tool.rotation.x=1.38;
    },{body:who.body!,weapon:'court',skin:who.skin!,coat:who.coat!,legs:who.legs!,hair:who.hair!});
  }
  pose(v:BannedFrame,gap:number,still:boolean,pace:number,phase:Visit|undefined,foe:BannedFoe|undefined){
    const dt=Math.max(.001,Math.min(.1,v.dt)),t=still?0:v.time;
    const standby=phase?.stage==='gate'||phase?.stage==='after',active=!!foe||standby;
    this.gait+=pace*.32*dt;
    const walk=pace>.1,goal=foe?combatPose(foe):standby?poses.guard:!phase||phase.stage==='open'&&phase.time<1.8?asleep:poses.rest;
    const gain=1-Math.exp(-dt*(foe?.mode==='strike'?38:13));
    for(const key of Object.keys(goal) as (keyof Pose)[])this.posture[key]+=(goal[key]-this.posture[key])*gain;
    const body=this.body,trunk=body.children[0];
    if(active!==this.active){this.active=active;body.userData.cloaked=undefined;}
    this.weapon.visible=active;
    animateHunter(body,walk?this.gait:t,walk,false,pace);
    if(walk&&!foe){
      trunk.rotation.z=0;trunk.getObjectByName('planet-neck')!.rotation.set(0,0,0);
    }else bend(trunk,this.posture,walk?Math.sin(this.gait*10)*.36:0,t);
    wearPose(body,gap,false,0,0,t);
  }
  dispose(){
    const skin=this.body.userData.skin as HumanSkin|undefined;
    this.body.traverse(o=>{
      if(o instanceof T.SkinnedMesh)o.skeleton.dispose();
      if(o instanceof T.Mesh&&!o.userData.shared){o.geometry.dispose();o.material.dispose();}
    });
    for(const material of skin?.mats??[])material.dispose();
    this.body.removeFromParent();
  }
}

/** One actor owns the sleeper, walking and duel poses. No substitute
 * hunter under the skin, no second actor at the pod or the ring gate. */
export class GuestActors{
  readonly root=new T.Group();
  private readonly people=new Map<GuestId,GuestModel>();
  private readonly animal=new EightArms();
  private readonly tender=new GuestFerry();
  constructor(){
    this.root.add(this.animal.root,this.tender.root);
  }
  update(s:ArenaScene,v:BannedFrame,still:boolean){
    const k=s.country,visit=s.guests?.active;
    this.tender.update(visit,k,v);
    for(const id of guestIds){
      const guest=visit?.id===id?visit:undefined,beast=id==='bete';
      const foe=s.bout?.order.kind==='guest'&&s.bout.order.id===id?s.bout.foes[0]:undefined;
      const rested=person(id),stand=guest&&guestPlace(guest);
      const at=foe?.at??(stand?k.point(stand.x,stand.z):beast?k.point(-206.65,52):k.point(rested.at[0],rested.at[1]));
      const foot=v.at(at),distance=foot.distanceTo(v.camera.position);
      let human=this.people.get(id);
      const show=(!s.guests||!released(s.guests,id))&&distance<(guest?138:beast?84:46);
      if(!show){
        if(beast)this.animal.root.visible=false;else if(human)human.body.visible=false;
        v.places.delete(id);continue;
      }
      if(!beast&&!human){human=new GuestModel(this.root,id);this.people.set(id,human);}
      const root=beast?this.animal.root:human!.body;
      root.visible=true;
      const y=foe?0:stand?stand.y:beast?1.67:POD.floor;
      const yaw=-v.yaw(at,foe?.heading??stand?.heading??rested.turn*Math.PI/180);
      // The service doors sit above the world height field. Use the
      // aisle's floor under the actors until both feet have cleared them.
      if(!guest||guest.stage==='open'||guest.stage==='ask'){
        const [x,z]=rested.at;
        foot.y=v.at(k.point(beast?-199.8:x,beast?49:z+(rested.turn?2.32:-2.32))).y;
      }
      if(guest?.stage==='aboard')foot.y=v.at(k.point(transportPad.x,transportPad.z)).y;
      const near=root.position.distanceTo(foot)<4.5;
      root.position.copy(foot);root.position.y+=y;
      root.rotation.y=near?root.rotation.y+Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))*
        (1-Math.exp(-15*v.dt)):yaw;
      const pace=foe?.pace??(!guest||guest.paused?0:guest.stage==='road'||guest.stage==='leave'?guestLessons[id].walk:
        guest.stage==='open'&&guest.time>thaw*.42?1.4:guest.stage==='aboard'&&guest.time<5.13?2.6:0);
      if(beast)this.animal.update(still?0:v.time,Math.max(.001,Math.min(v.dt,.1)),distance,guest?guest.stage==='open'?smooth(guest.time/3.2):1:0,pace,foe);
      else human!.pose(v,distance,still,pace,guest,foe);
      if(foe)v.places.set(id,foot);
      else v.places.delete(id);
    }
  }
  dispose(){
    for(const g of this.people.values())g.dispose();
    this.people.clear();this.animal.dispose();this.tender.dispose();this.root.removeFromParent();
  }
}
