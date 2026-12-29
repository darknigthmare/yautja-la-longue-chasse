import * as T from 'three';
import {yautja} from './yautjaHunter';
import {fieldHunterLOD} from './FieldHunterLOD';
import {figures} from './FigureStream';
import {animateHunter} from './models';
import {stand} from './ExoMountView';
import {bend,poses,type Pose} from './ExoBannedView';
import {human,bear} from './humanPrey';
import {dressHuman,wearPose,type Who,type HumanSkin} from './humanSkin';
import {wanderer} from './FieldWander';
import {distance,type Contact,type ContactPlan} from './fieldActors';
import type {surveyStatus} from './fieldSurvey';
import type {FieldXY} from './fieldAtlas';

type Reading=NonNullable<ReturnType<typeof surveyStatus>>;
const exiled='common--bad-blood-scout';
const suit='exile';
const {damp,lerp}=T.MathUtils;
const captured=(g:T.Group)=>{
  const materials=new Set<T.Material>(),rest=new Set<T.Skeleton>();
  g.traverse(o=>{
    if(o instanceof T.Mesh){
      for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    }
    if(o instanceof T.SkinnedMesh)rest.add(o.skeleton);
  });
  return ()=>{
    for(const skeleton of rest)skeleton.dispose();
    for(const material of materials)material.dispose();
  };
};
type FigurePlan=Pick<ContactPlan,'id'|'name'|'height'|'width'|'ranged'|'speed'|'kind'>;
type Attire={look?:string;who?:Who};
type Posture={unarmed?:boolean;low?:boolean};
const uniform=(p:FigurePlan):Who=>p.kind==='common--colonial-patrol'?
  {body:'proie-milicien',weapon:'lourd',skin:'#9a7850',coat:'#47513d',legs:'#455039',hair:'#48371e'}:
  {body:'proie-mercenaire',weapon:'court',skin:'#ccaf75',coat:'#d6c6a9',legs:'#b5b39a',hair:'#cfae7c'};

/** Model-space extrema of the rest skin. Include the helmet and hair
 * of the visible first LOD, never the rifle or a transient pose. */
export function fitContact(body:T.Group,skin:HumanSkin,height:number){
  const bounds=new T.Box3();
  for(const m of [...skin.rig.levels[0],...skin.rig.hair[0]??[]]){
    const g=m.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    if(g.boundingBox)bounds.union(g.boundingBox);
  }
  const span=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(span)||span<=0)return 0;
  body.scale.setScalar(height/(skin.k*span));
  return -height*bounds.min.y/span;
}
export function makeFigure(parent:T.Group,p:FigurePlan,attire?:Attire){
  const root=new T.Group();
  root.name=p.name;parent.add(root);
  const foe=p.kind===exiled,person=p.ranged||foe||!!attire?.who;
  const beast=person?undefined:wanderer(p.kind,p.height,p.width);
  const outfit=attire?.look??suit,outline=foe?fieldHunterLOD(outfit):undefined;
  const personBody=!person||foe?undefined:human(attire?.who?.weapon==='precision'?'sniper':'marine',p.height);
  let body=outline?.body??personBody,full:T.Group|undefined;
  let release:undefined|(()=>void),sole=0;
  const plate=new T.Mesh(new T.RingGeometry(.91,1,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffae5c,transparent:true,opacity:.76,depthWrite:false,toneMapped:false}));
  root.add(plate);plate.position.y=.069;
  if(beast)root.add(beast.mesh);
  if(body){
    root.add(body);body.rotation.y=-Math.PI*.5;
    if(foe)body.scale.setScalar(p.height/2.2);
    if(personBody){
      release=captured(personBody);
      void dressHuman(personBody,p.id,skin=>{
        release?.();release=captured(personBody);
        sole=fitContact(personBody,skin,p.height);
      },attire?.who??uniform(p));
    }
  }
  const beam=p.ranged&&!attire?new T.Mesh(new T.CylinderGeometry(.012,.026,1,6).rotateX(Math.PI*.5),
    new T.MeshBasicMaterial({color:0xffb76e,toneMapped:false,transparent:true,opacity:.83,depthWrite:false})):null;
  if(beam)parent.add(beam);
  let mode:Contact['state']='patrol',gait=0,motion=0,laid=0,previous:FieldXY|undefined;
  const now={...poses.rest};
  function show(a:Contact,pilot:FieldXY,visible:boolean,ground:(x:number,z:number)=>number,time:number,dt:number,posture?:Posture){
    const d=distance(pilot,a),past=previous;
    root.visible=visible&&d<125;
    if(beam)beam.visible=false;
    if(!root.visible){previous=undefined;return;}
    if(outline){
      if(!full&&d<44&&figures.request({look:outfit},d*d)){
        full=yautja(outfit);full.scale.setScalar(p.height/2.2);
        release=captured(full);root.add(full);
      }
      const close=!!full&&d<(body===full?41:33);
      outline.body.visible=!close;
      if(full)full.visible=close;
      body=close?full:outline.body;
    }
    const foot=ground(a.x,a.z);
    const stride=past?Math.min(.4,distance(past,a)):0;
    previous={x:a.x,z:a.z};
    motion=damp(motion,Number(stride>.001&&!!a.hp),15,dt);
    laid=past?damp(laid,Number(!a.hp),9,dt):Number(!a.hp);
    const action=a.state==='warn',spent=a.state==='recover';
    const windup=action?1-a.timer/(p.ranged?49:37):0;
    const strike=spent?Math.max(0,1-((p.ranged?95:72)-a.timer)/14):0;
    const hit=a.hit/23,yaw=-a.face;
    root.rotation.y=past?root.rotation.y+Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))*(1-Math.exp(-18*dt)):yaw;
    root.position.set(a.x,foot,a.z);
    gait+=stride*5.7/p.height;
    if(beast)beast.pose(time,gait,motion,windup,strike,laid,hit);
    if(body){
      const moving=motion>.26;
      animateHunter(body,moving?gait*.105:time,moving,false,p.speed);
      if(foe)stand(body);
      const pose:Pose=a.hit?poses.reel:action?foe?poses.back1:poses.aim:spent?strike>.18&&foe?poses.cut1:poses.spent:poses.rest;
      for(const key of Object.keys(pose) as (keyof Pose)[])now[key]=lerp(now[key],pose[key],1-Math.exp(-dt*(strike?27:13)));
      const trunk=body.children[0];
      if(!moving)bend(trunk,now,0,time);
      if(!foe){
        const aim=action?.53+windup*.47:strike;
        body.userData.gun.visible=!!a.hp&&!posture?.unarmed;
        if(!body.userData.skin)bear(body,aim,1-motion,strike);
        if(aim>.48)trunk.rotation.y=0;
        wearPose(body,d,!!a.hp&&!posture?.unarmed,aim,strike,time);
      }
      body.rotation.set(0,-Math.PI/2,0);
      body.rotateX(laid*1.52);body.position.y=sole+.142*laid;
      if(posture?.low&&a.hp){
        // Flex both joints so that the shortened leg still reaches the ground.
        const lean=foe?.67:.47;
        body.position.y-=p.height*.4*(1-Math.cos(lean));
        trunk.rotation.x-=.21;
        for(const s of [-1,1]){
          const hip=trunk.getObjectByName('hip'+s),knee=trunk.getObjectByName('knee'+s);
          if(hip&&knee){hip.rotation.x=lean;knee.rotation.x=-lean*2;}
        }
        if(!foe)wearPose(body,d,!posture.unarmed,.15,0,time);
      }
    }
    plate.visible=action||a.scanned!==null&&mode!==a.state&&!!a.hp;
    plate.scale.setScalar(Math.max(.43,p.width*.51)*(action?1.52-windup*.52:1));
    plate.material.color.setHex(action?windup>.73?0xff5843:0xffaf65:0x5effee);
    if(beam&&strike>.44){
      const at=new T.Vector3(a.x,foot+p.height*.71,a.z);
      const to=new T.Vector3(a.target.x,ground(a.target.x,a.target.z)+1.2,a.target.z);
      beam.visible=true;
      beam.position.lerpVectors(at,to,.5);
      beam.scale.z=to.distanceTo(at);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.sub(at).normalize());
    }
    mode=a.state;
  }
  function dispose(){
    root.removeFromParent();body?.removeFromParent();
    if(beast){beast.mesh.geometry.dispose();beast.mesh.material.dispose();beast.mesh.skeleton.dispose();}
    if(outline){outline.mesh.geometry.dispose();outline.mesh.skeleton.dispose();outline.mesh.material.dispose();}
    release?.();plate.geometry.dispose();plate.material.dispose();
    if(beam){beam.removeFromParent();beam.geometry.dispose();beam.material.dispose();}
  }
  return {show,dispose,root,get body(){return body;}};
}
export class FieldFigures{
  readonly root=new T.Group();
  private group=new Map<string,ReturnType<typeof makeFigure>>();
  private run='';
  update(q:Reading|undefined,ground:(x:number,z:number)=>number,time:number,dt:number){
    this.root.visible=!!q;
    if(!q||this.run!==q.w.run)this.dispose();
    if(!q)return;
    const {w,plan,pilot}=q;
    this.run=w.run;
    for(const [i,p] of plan.contacts.entries()){
      const a=w.contacts[i],close=distance(pilot,a)<125;
      let body=this.group.get(p.id);
      if(!body&&close&&w.stamps.length+2>=p.enabled){
        if(p.kind===exiled)figures.request({look:suit},distance(pilot,a)**2);
        body=makeFigure(this.root,p);
        this.group.set(p.id,body);
      }
      body?.show(a,pilot,w.stamps.length>=p.enabled,ground,time,dt);
    }
  }
  dispose(){
    if(!this.run)return;
    this.run='';
    for(const body of this.group.values())body.dispose();
    this.group.clear();
  }
}
