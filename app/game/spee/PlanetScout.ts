import * as T from 'three';
import {createHunter, Panels} from './models';
import type {mounting} from './PilotSeat';
import {WINCH_GRIP, WINCH_LINE, type PlanetFrame} from './planetFrame';

const {smoothstep,clamp,damp}=T.MathUtils;
const {sin,cos}=Math;
const iron=0x30414d,slate=0x18272e,black=0x07121b,copper=0xaf7447,brass=0xc4915a,silver=0x849498;
const down=new T.Vector3(0,-1,0);
const screenX=-.164,screenY=-.15;
const fingertip=.512;
export const gripOffset=.401;

// Detail is batched into the existing per-joint geometry at construction.
function fieldKit(side:number,hand:Panels,shin:Panels,boot:Panels) {
  for(const z of [-.128,.02,.116]){
    boot.box(iron,0,-.063,z,.209,.024,.048);
    for(const s of [-1,1]) boot.box(brass,s*.101,-.024,z,.013,.046,.026);
  }
  for(const y of [-.085,-.136,-.187]){
    shin.beam(iron,[side*.083,y,.069],[side*.025,y-.034,.112],.023);
    shin.beam(silver,[side*.05,y,.103],[side*.025,y-.014,.113],.008);
  }
  for(const y of [-.037,-.264]){
    hand.add(new T.CylinderGeometry(.13,.129,.026,14),slate,0,y,0);
    hand.add(new T.CylinderGeometry(.132,.132,.007,14),brass,0,y+.004,0);
  }
  // Armoured knuckles, index finger and thumb.
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.043;
    hand.add(new T.DodecahedronGeometry(.025),iron,side*.074,-.39,z);
    hand.box(i===2?copper:slate,side*.07,-.35,z,.046,.046,.03);
  }
  hand.box(iron,0,-.457,0,.052,.082,.043);
  hand.add(new T.DodecahedronGeometry(.026),brass,0,-.486,0);
  hand.beam(iron,[-.052*side,-.326,-.053],[-side*.066,-.381,-.1],.047);
  if(side>0){
    for(let i=-1;i<=1;i++){
      hand.box(iron,.113,-.16,i*.045,.046,.18,.036);
      hand.box(copper,.139,-.161,i*.045,.011,.133,.012);
    }
    return;
  }
  hand.box(iron,-.098,screenY,0,.081,.235,.181);
  hand.box(slate,-.139,screenY,0,.038,.224,.151);
  hand.box(black,-.157,screenY,0,.012,.196,.126);
  for(const s of [-1,1]){
    hand.box(copper,-.132,screenY,s*.078,.071,.182,.014);
    hand.box(brass,-.166,screenY,s*.081,.007,.155,.007);
    hand.box(silver,-.16,screenY+s*.098,0,.016,.009,.138);
    for(const a of [-1,1]){
      hand.add(new T.CylinderGeometry(.009,.009,.021,8).rotateZ(Math.PI/2),iron,-.165,screenY+.093*a,s*.07);
      hand.box(brass,-.176,screenY+.093*a,s*.07,.003,.003,.01);
    }
  }
}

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

function harness(body:Panels){
  // The lifting eye sits behind the helmet and remains part of the suit.
  body.add(new T.TorusGeometry(.074,.022,6,12),brass,0,WINCH_GRIP-.965,gripOffset);
  for(const s of [-1,1]){
    body.beam(iron,[s*.18,.28,.293],[s*.036,.5,.386],.05);
    body.beam(brass,[s*.19,.68,.181],[s*.036,.5,.373],.028);
    body.beam(black,[s*.145,.465,-.275],[s*.205,.539,-.275],.047);
    body.beam(brass,[s*.145,.465,-.306],[s*.205,.539,-.306],.018);
  }
  body.box(iron,0,.209,-.215,.264,.196,.037);
  body.box(black,0,.206,-.242,.185,.092,.032);
  for(let i=0;i<3;i++)body.box(silver,0,.179+.028*i,-.26,.152,.014,.006);
  for(const s of [-1,1]){
    body.beam(iron,[s*.034,.366,-.229],[s*.288,.63,-.176],.089);
    body.beam(brass,[s*.043,.398,-.275],[s*.25,.611,-.228],.012);
    body.beam(silver,[s*.029,.345,-.272],[s*.256,.571,-.228],.008);
    for(let i=0;i<3;i++){
      body.beam(slate,[s*.071,.596+i*.039,-.224],[s*.151,.607+i*.039,-.19],.026);
    }
    body.box(copper,s*.241,.175,-.124,.082,.081,.072);
    body.box(iron,s*.255,.106,-.197,.113,.154,.09);
    body.box(brass,s*.254,.151,-.245,.082,.022,.011);
    body.box(black,s*.25,.081,-.245,.022,.089,.009);
  }
  body.add(new T.CylinderGeometry(.091,.091,.042,10).rotateX(Math.PI/2),copper,0,.392,-.283);
  body.add(new T.CylinderGeometry(.066,.066,.049,10).rotateX(Math.PI/2),black,0,.392,-.287);
  body.add(new T.CylinderGeometry(.033,.033,.052,6).rotateX(Math.PI/2),0x6edbd5,0,.392,-.292,true);
}

/** Full field suit: helmet, visor, harness, gauntlets and wrist display. */
export function fieldScout(){
  const head=new Panels(),visor=new Panels();
  const scout=createHunter(false,{head,visor,fit:fieldKit,harness});
  const body=scout.children[0];
  // Fixed inner face shield remains sealed when the sensor plate lifts.
  head.add(new T.SphereGeometry(1,18,8).scale(.19,.132,.102),black,0,.982,-.151);
  head.box(slate,0,.866,-.18,.134,.093,.092);
  for(let i=-2;i<=2;i++)head.box(silver,i*.022,.861,-.228,.008,.047,.009);
  for(const s of [-1,1]){
    head.add(new T.CylinderGeometry(.077,.077,.063,12).rotateZ(Math.PI/2),iron,s*.214,.999,0);
    head.add(new T.CylinderGeometry(.041,.041,.067,12).rotateZ(Math.PI/2),copper,s*.22,.999,0);
    visor.beam(iron,[s*.015,1.005,-.267],[s*.119,1.053,-.219],.041);
    visor.beam(0x9af6f2,[s*.025,.978,-.263],[s*.128,1.013,-.225],.016,true);
    for(let i=0;i<3;i++)visor.box(slate,.033*s,.849+i*.025,-.286,.052,.011,.012);
    visor.beam(brass,[.079*s,.852,-.278],[.149*s,.917,-.19],.017);
  }
  const neck=new T.Group(),hinge=new T.Group();
  neck.name='planet-neck';
  hinge.name='planet-visor';
  const helmet=head.build('planet-inner-shield'),mask=visor.build('planet-faceplate');
  neck.position.y=.831;
  helmet.position.y=-.831;
  mask.position.y=-1;
  hinge.position.y=1-.831;
  hinge.add(mask);
  neck.add(helmet,hinge);
  body.add(neck);
  const display=wristDisplay();
  body.getObjectByName('elbow-1')!.add(display);
  return {scout,neck,hinge,display};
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
const visorPole=new T.Vector3(1,-.38,-.1).normalize();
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

export class PlanetScout {
  private kit=fieldScout();
  readonly scout=this.kit.scout;
  readonly view=new T.Group();
  private left=this.scout.getObjectByName('shoulder-1')!;
  private wrist=this.scout.getObjectByName('elbow-1')!;
  private right=this.scout.getObjectByName('shoulder1')!;
  private glove=this.scout.getObjectByName('elbow1')!;
  // Duplicate transforms only. Geometry, finish and display belong to the
  // full body. Remove these borrowers before traversing the rig for disposal.
  private arm=this.wrist.clone(true);
  private index=this.glove.clone(true);
  private mask=true;
  private lift=0;
  private startLift=0;
  private release=Infinity;
  private scanTime=0;
  private active=false;
  private read=0;
  private gaze=0;
  constructor(){
    this.view.name='planet-hands';
    this.arm.name='planet-reader';
    this.index.name='planet-pointer';
    this.view.add(this.arm,this.index);
    this.view.visible=false;
  }

  update(f:PlanetFrame,camera:T.PerspectiveCamera,dt:number,reset:boolean,phase:number,turn:number) {
    const {hinge,neck,display}=this.kit;
    const mask=f.mask!==false;
    if(reset){
      this.release=Infinity;
      this.lift=mask?0:1;
      this.active=false;
      this.read=this.gaze=0;
    }else if(this.mask!==mask){
      this.release=0;
      this.startLift=this.lift;
    }
    this.mask=mask;
    this.release+=dt;
    const visor=smoothstep(this.release,.16,.47);
    this.lift=T.MathUtils.lerp(this.startLift,mask?0:1,visor);
    hinge.rotation.x=2.74*this.lift;
    hinge.position.y=.169+.074*this.lift;
    hinge.position.z=-.048*sin(Math.PI*this.lift);
    const hand=smoothstep(this.release,0,.16)*(1-smoothstep(this.release,.47,.74));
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
    if(read>.001){
      this.left.quaternion.slerp(readShoulder,read);
      this.wrist.quaternion.slerp(readShoulder.clone().invert().multiply(readForearm),read);
      touch(this.right,this.glove,displayCentre.clone().addScaledVector(tap,.126*(1-tapDown)),tapPole,reach);
    }
    if(hand>0)touch(this.right,this.glove,new T.Vector3(.261,1,-.038),visorPole,hand);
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
        const eye=new T.Vector3(0,WINCH_GRIP-.965,gripOffset);
        body.position.set(0,WINCH_GRIP,gripOffset).sub(eye.applyQuaternion(body.quaternion));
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
    this.index.quaternion.copy(subjectiveTouch);
    this.index.position.addScaledVector(subjectiveTip,-fingertip);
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
