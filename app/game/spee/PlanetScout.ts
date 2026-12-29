import * as T from 'three';
import {createHunter, Panels} from './models';
import {maskGesture} from './visor';
import {become, lifted as plateAt, maskAt, masks, unmask} from './yautjaHunter';
import {pull} from './yautjaHoses';
import presence from './data/exoPresence.json' with {type:'json'};
import type {mounting} from './PilotSeat';
import {WINCH_GRIP, WINCH_LINE} from './planetFrame';

const {smoothstep,clamp,damp}=T.MathUtils;
const {sin,cos}=Math;
const iron=0x30363a,slate=0x1d1f20,black=0x0c0d0e,copper=0x7b5a37,brass=0x9a7838;
const down=new T.Vector3(0,-1,0);
const screenX=-.128,screenY=-.15;
const fingertip=.512;
export const gripOffset=.401;

function wristDisplay(){
  const glass=new T.ShaderMaterial({
    uniforms:{clock:{value:0},energy:{value:1},reading:{value:0},lineTravel:{value:-1},latched:{value:false},swing:{value:0},load:{value:0},alarm:{value:false},heat:{value:false},enabled:{value:true}},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=(uv-.5)*vec2(3.2,2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float clock,energy,reading;
      uniform bool heat,enabled,latched,alarm;
      uniform float lineTravel,swing,load;
      float line(float d,float w){return 1.-smoothstep(w,w+max(.012,fwidth(d)),abs(d));}
      void main(){
        vec3 aqua=heat?vec3(1.,.51,.069):vec3(.21,.98,.78);
        vec3 amber=vec3(1.,.34,.04);
        vec3 ink=vec3(.004,.012,.019);
        if(enabled){
          vec2 q=p+vec2(.55,0.);
          float r=length(q);
          float theta=atan(q.y,q.x);
          float tick=step(.49,fract(theta*4.45634));
          float sweep=fract(theta*.159155-clock*(.16+reading*.45));
          ink+=aqua*(.5*line(r-.81,.018)+(.15+.65*tick)*line(r-.708,.027));
          if(lineTravel>=0.){
            vec3 state=alarm?vec3(1.,.092,.035):latched?aqua:amber;
            float hook=.371-.73*lineTravel;
            ink+=aqua*line(q.y-.45,.027)*step(abs(q.x),.34);
            vec2 tip=vec2(.31*swing,hook);
            vec2 v=tip-vec2(0.,.43);
            float along=clamp(dot(q-vec2(0.,.43),v)/max(.0001,dot(v,v)),0.,1.);
            ink+=state*(line(length(q-vec2(0.,.43)-along*v),.018)
              +line(length(q-tip)-.091,.031));
            ink+=state*line(r-.616,.018)*step(fract(theta*.159155+.75),load);
            ink+=state*line(q.y+.5,.039)*step(abs(q.x),latched?.285:.137);
            for(int i=0;i<2;i++){
              float chevron=abs(q.x)-.316;
              ink+=state*line(q.y+abs(chevron)*.74-.017+.17*float(i),.023)*step(abs(chevron),.098);
            }
          }else{
            ink+=aqua*line(r-.44,.009)*.31;
            ink+=(.17+reading)*aqua*pow(1.-sweep,3.)*step(r,.677);
            ink+=amber*(line(r-.127,.023)+line(r-.258,.055)*step(.813,cos(theta*3.)));
          }
          if(p.x>.522&&p.x<1.375){
            float bar=clamp((p.y+.78)/1.56,0.,1.);
            ink+=mix(aqua,amber,1.-step(.25,energy))*step(abs(p.y),.78)*
              step(.19,fract(bar*10.))*mix(.08,.82,step(bar,energy));
          }
        }
        gl_FragColor=vec4(ink,1.);
        #include <colorspace_fragment>
      }`,
  });
  const panel=new T.Mesh(new T.PlaneGeometry(.178,.111),glass);
  panel.name='planet-wrist-display';
  // The long edge points to the fingers. Local -X is the back of the left hand.
  panel.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(down,new T.Vector3(0,0,1),new T.Vector3(-1,0,0)));
  panel.position.set(screenX,screenY,0);
  return panel;
}

/** Bracket of the read-out: it straps over any gauntlet, and stays when the hunter changes. */
function bracket(){
  const p=new Panels();
  p.box(iron,screenX+.017,screenY,0,.03,.2,.128);
  p.box(black,screenX+.006,screenY,0,.016,.184,.117);
  for(const y of [-.072,.072]){
    p.box(copper,screenX+.004,screenY+y*1.28,0,.018,.012,.122);
    p.add(new T.TorusGeometry(.088,.0085,6,22).rotateX(Math.PI/2).scale(1,1,.96),slate,-.012,screenY+y,0);
  }
  return p.build('planet-bracket');
}
/** The lifting harness, worn only while the ship sends its line down. */
function harness(){
  const p=new Panels(),eye=WINCH_GRIP-.965;
  p.add(new T.TorusGeometry(.074,.022,8,20),brass,0,eye,gripOffset);
  p.box(iron,0,eye-.1,gripOffset-.06,.15,.12,.07);
  for(const s of [-1,1]){
    p.beam(iron,[s*.06,eye-.12,gripOffset-.08],[s*.16,.26,.2],.034);
    p.beam(slate,[s*.05,eye-.05,gripOffset-.06],[s*.2,.74,.12],.034);
    p.beam(slate,[s*.2,.74,.12],[s*.2,.72,-.13],.03);
    p.beam(slate,[s*.2,.72,-.13],[s*.07,.42,-.2],.03);
    p.box(brass,s*.2,.755,0,.05,.022,.05);
  }
  p.box(copper,0,.4,-.205,.12,.07,.03);
  const g=p.build('planet-harness');g.visible=false;return g;
}

/** The hunter in the field: the chosen body, a wrist read-out and the lifting harness. */
export function fieldScout(id?:string){
  const scout=createHunter(false,id),body=scout.children[0],display=wristDisplay(),gear=harness();
  body.getObjectByName('elbow-1')!.add(bracket(),display);
  body.add(gear);
  return {scout,neck:body.getObjectByName('planet-neck')!,display,harness:gear};
}

// Align -Y to the fingers, preserving the dorsal plane of the gauntlet.
function aimHand(axis:T.Vector3,back:T.Vector3) {
  const z=new T.Vector3().crossVectors(back,axis).normalize();
  const x=new T.Vector3().crossVectors(z,axis);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis.clone().negate(),z));
}

const readElbow=new T.Vector3(.035,-.173,-.36).normalize();
const readHand=new T.Vector3(.818,.162,-.475).normalize();
const readBack=new T.Vector3(0,.82,.57);
const readShoulder=new T.Quaternion().setFromUnitVectors(down,readElbow);
const readForearm=aimHand(readHand,readBack);
const displayCentre=new T.Vector3(screenX,screenY,0).applyQuaternion(readForearm)
  .addScaledVector(readElbow,.37).add(new T.Vector3(-.35,.641,0));
const tap=new T.Vector3(-1,0,0).applyQuaternion(readForearm);
const tapPole=new T.Vector3(.8,.33,-1).normalize();
const visorPole=new T.Vector3(1,-.38,-.1).normalize(),hosePole=new T.Vector3(-1,-.38,-.1).normalize();
const subjectiveAim=new T.Vector3(.86,.248,-.44).normalize();
const subjectiveRotation=aimHand(subjectiveAim,new T.Vector3(.14,.47,1));
const subjectiveTip=new T.Vector3(-.80,.345,-.495).normalize();
const subjectiveTouch=aimHand(subjectiveTip,new T.Vector3(-.22,-.8,-1));

// Solve the right elbow using link lengths from the shared model. The pole
// selects the outward elbow, never the alternative solution inside the chest.
function touch(upper:T.Object3D,forearm:T.Object3D,target:T.Vector3,pole:T.Vector3,weight:number) {
  const line=target.sub(upper.position),span=clamp(line.length(),fingertip-.37+.001,fingertip+.37-.001);
  line.normalize();
  const axial=(.37**2-fingertip**2+span**2)/(2*span);
  const elbow=pole.clone().addScaledVector(line,-pole.dot(line)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0,.37**2-axial**2))).addScaledVector(line,axial);
  const finger=line.multiplyScalar(span).sub(elbow).normalize();
  const joint=new T.Quaternion().setFromUnitVectors(down,elbow.normalize());
  upper.quaternion.slerp(joint,weight);
  forearm.quaternion.slerp(joint.invert().multiply(aimHand(finger,pole)),weight);
}

/** The visible blades slide out along the forearm. The first-person pair
 * shares its geometry with the one attached to the full right arm. */
function fieldBlades(){
  const p=new Panels();
  for(const z of [-.04,.04]){
    const rings:[number,number,number][][]=[];
    for(const [y,x,w] of [[-.31,.091,.022],[-.48,.104,.021],[-.69,.105,.017],[-.82,.095,.011],[-.896,.053,.001]]){
      rings.push([[x-w,y,z],[x,y,z-.007],[x+w,y,z],[x,y,z+.007]]);
    }
    p.loft(0xb7c7c5,rings);
    p.beam(0x455860,[.098,-.345,z],[.105,-.631,z],.007);
  }
  return p.build('Lames de chasse',{roughness:.27,metalness:.65});
}

export class PlanetScout {
  private readonly kit:ReturnType<typeof fieldScout>;
  readonly scout:T.Group;
  readonly view=new T.Group();
  private readonly left:T.Object3D;
  private readonly wrist:T.Object3D;
  private readonly right:T.Object3D;
  private readonly glove:T.Object3D;
  // Duplicate transforms only. Geometry, finish and display belong to the
  // full body. Remove these borrowers before traversing the rig for disposal.
  private arm!:T.Object3D;
  private index!:T.Object3D;
  private readonly palm=new T.Vector3();
  private blades=fieldBlades();
  private lift=0;
  private scanTime=0;
  private active=false;
  private read=0;
  private gaze=0;
  constructor(id?:string){
    this.kit=fieldScout(id);this.scout=this.kit.scout;
    const part=(n:string)=>this.scout.getObjectByName(n)!;
    this.left=part('shoulder-1');this.wrist=part('elbow-1');this.right=part('shoulder1');this.glove=part('elbow1');
    this.blades.visible=false;
    this.glove.add(this.blades);
    this.view.name='planet-hands';
    this.lend();
    this.view.visible=false;
  }
  private lend(){
    this.view.clear();
    this.arm=this.wrist.clone(true);this.index=this.glove.clone(true);
    this.arm.name='planet-reader';this.index.name='planet-pointer';
    this.view.add(this.arm,this.index);
  }
  /** Another hunter takes the place, instruments kept. */
  wear(id?:string,view?:import('./yautjaFittings').DressView){if(!become(this.scout,id,view))return false;this.lend();return true;}

  update(f:import('./ShuttleView').ShuttleFrame,camera:T.PerspectiveCamera,dt:number,reset:boolean,phase:number,turn:number) {
    const {neck,display,harness}=this.kit;
    const mask=f.mask!==false;
    if(reset){
      this.lift=mask?0:1;
      this.active=false;
      this.read=this.gaze=0;
    }else this.lift=clamp(this.lift+(mask?-dt:dt)/presence.maskSeconds,0,1);
    if(f.visor)this.lift=maskGesture(f.visor).off;
    // One clock both ways: the hoses first, then the plate. Turned back halfway, it simply runs the other way.
    const worn=masks(this.scout);
    const hand=worn?smoothstep(this.lift,.2,.32)*(1-smoothstep(plateAt(this.lift),.93,1)):0;
    const recovery=f.recall;
    const lifted=recovery?.lift??0;
    const line=recovery?clamp(recovery.cable/WINCH_LINE,0,1):-1;
    const locked=lifted>0||line>=.999&&!recovery?.emergency;
    const brace=lifted>0?1:smoothstep(line,.79,1);
    const command=recovery&&recovery.phase!=='relocate'&&recovery.phase!=='park';
    const scanning=(!!f.scan||!!command)&&mask;
    this.scanTime=scanning&&!this.active?0:this.scanTime+dt;
    this.active=scanning;
    this.read=damp(this.read,scanning?1:0,scanning?16:10,dt);
    const read=this.read*(1-hand)*(1-brace);
    const reach=read*smoothstep(this.scanTime,.055,.31)*(1-smoothstep(this.scanTime,.54,.88));
    const tapDown=smoothstep(this.scanTime,.23,.39)*(1-smoothstep(this.scanTime,.46,.74));
    const motion=smoothstep(f.speed,0,4.2),run=smoothstep(f.speed,4.2,7.2);
    const step=sin(phase)*motion;
    const breath=sin(f.time*2.7);
    this.gaze=damp(this.gaze,clamp(-turn*.07,-.25,.25),9,dt);
    neck.rotation.set(clamp(f.pitch*.39,-.32,.41)-.24*read+.016*breath,
      this.gaze-.12*step+.07*read-.57*this.scout.children[0].rotation.y,.032*step-.06*read,'YXZ');
    for(const [shoulder,elbow,s] of [[this.left,this.wrist,-1],[this.right,this.glove,1]] as const) {
      shoulder.rotation.x+=.018*breath-.142*run*s*step-.29*run;
      elbow.rotation.set(elbow.rotation.x+.46*run+.083*motion*cos(phase)*s,0,0);
    }
    const stance=f.pursuit,action=stance?.action,beat=stance?.beat??0;
    const slash=(action==='finish'||action==='strike'||action==='pursue'?beat:0);
    const parry=action==='parry'?beat:0,feint=action==='feint'?beat:0;
    const dodge=action==='dodge'?beat:0;
    const ready=(stance?.guard??0)*(1-hand)*(1-brace)*(1-read);
    const held=!!stance?.bound;
    if(held||ready>.002){
      const body=this.scout.children[0];
      body.rotation.y+=ready*(.16+.5*slash-.42*feint);
      body.rotation.x-=ready*(.11+.26*slash+.23*dodge);
      body.rotation.z+=ready*(.44*dodge-.14*parry);
      for(const [shoulder,elbow,s] of [[this.left,this.wrist,-1],[this.right,this.glove,1]] as const){
        const attack=s>0?slash:feint;
        const aim=held?.29:.48+.9*attack+.5*parry+.26*feint;
        const strength=held?1:ready;
        shoulder.rotation.x=T.MathUtils.lerp(shoulder.rotation.x,aim,strength);
        shoulder.rotation.z=T.MathUtils.lerp(shoulder.rotation.z,s*(held?-.32:.39+.43*attack-.3*parry),strength);
        shoulder.rotation.y=T.MathUtils.lerp(shoulder.rotation.y,s*(held?.14:.18+.39*parry),strength);
        elbow.rotation.x=T.MathUtils.lerp(elbow.rotation.x,held?1.08:.95-.65*attack+.57*parry,strength);
      }
    }
    this.blades.visible=ready>.05;
    this.blades.scale.y=Math.max(.001,ready);
    this.blades.position.y=-.31*(1-ready);
    if(read>.001){
      this.left.quaternion.slerp(readShoulder,read);
      this.wrist.quaternion.slerp(readShoulder.clone().invert().multiply(readForearm),read);
      touch(this.right,this.glove,displayCentre.clone().addScaledVector(tap,.126*(1-tapDown)),tapPole,reach);
    }
    unmask(this.scout,this.lift);
    const tug=worn&&this.scout.getObjectByName('mask-hoses')?pull(this.lift,this.palm):0;
    if(tug>.01)touch(this.left,this.wrist,this.palm.applyQuaternion(neck.quaternion).add(neck.position),hosePole,tug);
    // The hand goes with the mask, from the face to the hip.
    if(hand>0)touch(this.right,this.glove,maskAt(this.scout,this.palm).add(new T.Vector3(.1,-.01,-.03)),visorPole,hand);
    harness.visible=!!command||brace>0;
    if(brace>0){
      const body=this.scout.children[0];
      const rise=smoothstep(lifted,0,.68);
      body.rotation.x*=1-brace;
      if(recovery&&rise>0){
        // Resolve east/south drift in the pilot's axes. Rotate the load
        // about the lifting eye so it stays on the jaws throughout a swing.
        const lateral=(recovery.swayX??0)+.28*(recovery.swayVX??0);
        const aft=(recovery.swayZ??0)+.28*(recovery.swayVZ??0);
        const tilt=new T.Vector3(lateral,0,aft).applyQuaternion(this.scout.quaternion.clone().invert());
        const response=rise/Math.max(1.3,recovery.drop??recovery.cable);
        body.rotation.set(-clamp(tilt.z*response,-.22,.22),0,clamp(tilt.x*response,-.22,.22));
        const k=this.scout.scale.x,eye=new T.Vector3(0,WINCH_GRIP-.965,gripOffset);
        body.position.set(0,WINCH_GRIP,gripOffset).divideScalar(k).sub(eye.applyQuaternion(body.quaternion));
      }
      neck.rotation.x+=.295*brace;
      for(const [shoulder,elbow,s] of [[this.left,this.wrist,-1],[this.right,this.glove,1]] as const) {
        touch(shoulder,elbow,new T.Vector3(s*.179,.51,-.326),new T.Vector3(s*.52,-1,-.23),brace);
        if(!rise)continue;
        // The leg chains hang freely from the load-bearing harness.
        const sway=.062*sin(3.2*f.time+.83*s);
        body.getObjectByName('hip'+s)!.rotation.set(rise*(.286+.094*s+sway),0,s*.088*rise);
        body.getObjectByName('knee'+s)!.rotation.x=-rise*(.615+.1*s+sway);
        body.getObjectByName('ankle'+s)!.rotation.set(rise*(.13+.036*s),0,0);
      }
    }

    const u=display.material.uniforms;
    u.energy.value=clamp((f.charge??100)/100,0,1);
    u.enabled.value=mask;
    u.lineTravel.value=command?line:-1;
    u.latched.value=locked;
    u.swing.value=recovery?clamp(((recovery.swayX??0)*cos(f.heading)+(recovery.swayZ??0)*sin(f.heading))/.6,-1,1):0;
    u.load.value=clamp((recovery?.tension??0)/2500,0,1);
    u.alarm.value=!!recovery?.emergency;
    u.heat.value=f.thermal;
    u.reading.value=read;
    u.clock.value=f.time%1000;
    this.view.visible=!this.scout.visible;
    // Keep an active display readable to its owner. No visible screen remains
    // hanging in the air behind a cloaked scout.
    display.visible=!f.cloak;
    if(!this.view.visible)return;
    const scale=Math.min(1,.34+camera.aspect*.82);
    this.view.position.copy(camera.position);
    this.view.quaternion.copy(camera.quaternion);
    this.view.scale.setScalar(scale);
    const swing=.019*step+.004*breath;
    const width=Math.min(1,camera.aspect);
    const centre=new T.Vector3(-width*(.32-.15*read)-.016*step,
      -.39+.246*read+swing,-(.468+.099*read)/scale);
    centre.lerp(new T.Vector3(-.263*width,-.238,-.565/scale),brace);
    this.arm.quaternion.copy(subjectiveRotation);
    this.arm.rotateY(.024*breath+.094*step*(1-read));
    this.arm.position.set(screenX,screenY,0).applyQuaternion(this.arm.quaternion).negate().add(centre);
    const tip=this.index.position;
    tip.set(.35*width,-.424-swing,-.502/scale)
      .lerp(centre.addScaledVector(new T.Vector3(-1,0,0).applyQuaternion(this.arm.quaternion),.053*(1-tapDown)),reach)
      .lerp(new T.Vector3(.153*width,.077,-.224),hand)
      .lerp(new T.Vector3(.142*width,-.226,-.47/scale),brace);
    const pair=this.index.getObjectByName('Lames de chasse');
    if(pair){
      pair.visible=this.blades.visible;
      pair.scale.copy(this.blades.scale);pair.position.copy(this.blades.position);
    }
    this.index.quaternion.copy(subjectiveTouch);
    if(ready>.01){
      const direction=new T.Vector3(-.24-.48*slash,.294+.39*parry-.37*slash,-1).normalize();
      const hold=new T.Quaternion().setFromUnitVectors(down,direction);
      this.index.quaternion.slerp(hold,ready);
      tip.lerp(new T.Vector3((.324-.194*slash)*width,-.262+.11*(parry+slash)+.12*swing,-(.546+.27*slash)/scale),ready);
    }
    this.index.position.addScaledVector(ready>.01?down.clone().applyQuaternion(this.index.quaternion):subjectiveTip,-fingertip);
  }

  board(progress:number,mount:ReturnType<typeof mounting>,seat:number){
    const body=this.scout.children[0];
    const settle=smoothstep(progress,0,.19);
    const landing=smoothstep(seat,0,.32);
    const cycle=progress*Math.PI*4;
    this.kit.neck.rotation.x-=.36*settle;
    this.kit.neck.rotation.y*=1-settle;
    const angle=1.465*mount.sit;
    body.position.y-=.45*(1-cos(angle));
    for(const [shoulder,elbow,s] of [[this.left,this.wrist,-1],[this.right,this.glove,1]] as const) {
      const hip=body.getObjectByName('hip'+s)!;
      const knee=body.getObjectByName('knee'+s)!;
      const ankle=body.getObjectByName('ankle'+s)!;
      const stride=Math.sin(cycle)*s*(1-mount.step);
      const bend=Math.max(0,cos(cycle)*s)*.76*(1-mount.step);
      hip.rotation.x=T.MathUtils.lerp(hip.rotation.x,angle+.418*stride+.5*bend,landing);
      hip.rotation.z*=1-landing;
      knee.rotation.x=T.MathUtils.lerp(knee.rotation.x,-angle-bend,landing);
      ankle.rotation.x=T.MathUtils.lerp(ankle.rotation.x,-.418*stride+.5*bend,landing);
      const hand=new T.Vector3(s*.485,.288,-.532);
      hand.lerp(new T.Vector3(s*.551,.590,-.536),mount.grab);
      touch(shoulder,elbow,hand,new T.Vector3(s*.86,-.71,.14),settle);
    }
    // The closed gauntlets on the sticks take over as the wrists drop.
    this.view.position.add(new T.Vector3(0,-.55*smoothstep(progress,.22,.59),0)
      .applyQuaternion(this.view.quaternion));
    if(progress>.62)this.view.visible=false;
  }
}
