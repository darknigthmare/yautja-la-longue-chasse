import * as T from 'three';
import { Panels } from './models';
import {signedDrive,chamberLevel,engineLamps} from './Propulsion';
import type { TrimPorts } from './flagshipShip';

type Point = Pick<T.Vector3, 'x' | 'y' | 'z'>;
// Thrust is a signed fraction of the available acceleration. Negative values
// command the upper ports for a powered descent on low-gravity worlds.
type Drive = { thrust: number; velocity?: Point };
type Rig = Drive & { model: T.Group };
type Pose = 'fall' | 'brake' | 'lift' | 'walk';
export interface DeploymentFrame {
  time: number;
  pod?: Drive & { position: Point; open: number; yaw?:number; clearance?:number };
  hunter?: Rig & { pose: Pose };
  spear?:Rig;
  ship?: Rig & { cruise?:number; brake?:number; side?:number };
  beacon?: Point;
  hook?: Point;
  dust?: Point;
  latched?: number;
  landing?: { ground:Point; height:(x:number,z:number)=>number; size:number; clearance:number; active:boolean };
  environment?: { vacuum: boolean; gravity: number; density: number; ground: string|number };
}

const { sin, cos, PI } = Math;
const steel = 0x798c97, brass = 0xc98d56, iron = 0x2d4556, black = 0x101f2a;
const ice = 0x8cfcff, amber = 0xffac55;
const sides = [-1, 1];
const up = new T.Vector3(0, 1, 0);
const unit = (v: number) => T.MathUtils.clamp(v, 0, 1);

// Revolved cross sections include the inner lining. The +Z opening extends from
// the sill to the pressure collar. Each leaf slides around a concentric track.
const gap = PI * .31;
function shell(b: Panels, colour: number, profile: [number, number][], arc = PI * 2, start = 0, lit = false) {
  const shape = profile.map(([r, y]) => new T.Vector2(r, y));
  b.add(new T.LatheGeometry(shape, Math.ceil(arc * 6), start, arc), colour, 0, 0, 0, lit);
}

function podBody() {
  const b = new Panels();
  shell(b, iron, [[0, .03], [1.01, .03], [1.26, .12], [1.28, .2], [1.19, .23], [0, .23]]);
  shell(b, steel, [[1.24, .21], [1.34, .58], [1.29, 1.68], [.98, 2.98], [.84, 3.13],
    [.76, 3.13], [.89, 2.98], [1.16, 1.68], [1.18, .58], [1.13, .21], [1.24, .21]], 2*PI - 2*gap, gap);
  shell(b, iron, [[0, 2.98], [1.06, 2.98], [.99, 3.26], [.81, 3.5], [.52, 3.68], [.18, 3.75], [0, 3.75]]);
  shell(b, brass, [[1.03, 2.95], [1.1, 2.99], [1.09, 3.1], [1.03, 3.16]]);
  shell(b, ice, [[1.04, 3.15], [1.03, 3.2]], 2*PI, 0, true);
  shell(b, brass, [[.61, 3.62], [.53, 3.69], [.34, 3.74]]);
  shell(b, ice, [[.29, 3.73], [.15, 3.755]], 2*PI, 0, true);
  for(let i=0;i<16;i++){
    const theta=i*PI/8;
    shell(b, i%2?steel:brass, [[1.016,3.257],[.832,3.524],[.565,3.669]],.285,theta);
    shell(b, black, [[.912,3.419],[.868,3.487]],.192,theta+.04);
    if(i%2===0) shell(b, amber, [[.914,3.419],[.871,3.487]],.074,theta+.095,true);
  }
  // Split heat shield. Keep the two concentric tracks free of the armour
  // where the leaves park. The chord of each stave follows the taper.
  const rear=Math.PI-.99;
  for(let i=0;i<7;i++){
    const a=rear+i*.283,span=.26;
    shell(b,black,[[1.355,.5],[1.381,.65],[1.336,1.68],[1.06,2.93]],span,a);
    shell(b,i%2?0x52636c:iron,[[1.391,.55],[1.415,.66],[1.368,1.52],
      [1.341,1.68],[1.094,2.82],[1.064,2.86],[1.04,2.9]],span-.027,a+.0135);
    shell(b,brass,[[1.414,.68],[1.415,.715]],span-.035,a+.0175);
    shell(b,steel,[[1.39,1.068],[1.369,1.466]],span-.064,a+.032);
    for(let j=0;j<(i===3?5:3);j++){
      const y=1.81+j*.141,r=1.354-(y-1.68)*.22;
      shell(b,black,[[r,y],[r-.022,y+.101]],.19,a+.035);
      shell(b,i===3?ice:brass,[[r+.003,y+.024],[r-.006,y+.068]],.152,a+.054,i===3);
    }
    const rib=a+.018,x=sin(rib),z=cos(rib);
    b.beam(iron,[x*1.41,.7,z*1.41],[x*1.357,1.635,z*1.357],.069);
    b.beam(steel,[x*1.357,1.635,z*1.357],[x*1.07,2.88,z*1.07],.058);
    for(const [r,h] of [[1.429,.78],[1.393,1.57],[1.151,2.622]]){
      b.add(new T.CylinderGeometry(.047,.06,.053,6).rotateX(PI/2).rotateY(rib),
        brass,x*r,h,z*r);
    }
  }
  for(const s of sides){
    const phi=PI+s*.36,x=sin(phi),z=cos(phi);
    const reach=(r:number,h:number):[number,number,number]=>[x*r,h,z*r];
    b.beam(black,reach(1.47,.45),reach(1.42,1.71),.156);
    b.beam(brass,reach(1.49,.72),reach(1.44,1.61),.148);
    b.beam(black,reach(1.42,1.71),reach(1.105,2.925),.13);
    b.beam(steel,reach(1.434,1.79),reach(1.171,2.81),.115);
    b.beam(amber,reach(1.571,.87),reach(1.552,1.33),.036,true);
    for(const t of sides){
      // Exhaust sockets for the four upper retrorockets.
      b.add(new T.CylinderGeometry(.19,.254,.26,10),black,.92*s,2.36,.58*t);
      b.add(new T.CylinderGeometry(.197,.205,.048,10),brass,.92*s,2.46,.58*t);
      b.add(new T.CylinderGeometry(.134,.132,.02,10),iron,.92*s,2.48,.58*t);
    }
  }
  const feet=new Panels();
  // Padded rear bulkhead and twin instrument rails leave the centre aisle clear.
  b.box(black, 0, 1.4, -.81, .94, 2.28, .32);
  for (let i = 0; i < 7; i++) b.box(iron, 0, .65 + i*.27, -.61, .8, .21, .16);
  for (const s of sides) {
    b.beam(brass, [s*.59, .25, -.59], [s*.59, 2.55, -.59], .11);
    b.beam(ice, [s*.588, .59, -.53], [s*.588, 2.26, -.53], .036, true);
    b.box(black, s*.78, 1.1, -.23, .22, .39, .87);
    for (let i = -2; i <= 2; i++) b.box(i ? ice : amber, s*.77, 1.3, -.23 + .135*i, .14, .03, .07, true);
    b.beam(black, [s*1.35, .39, 0], [s*1.25, 1.96, 0], .22);
    b.beam(brass, [s*1.25, 1.96, 0], [s*.91, 3.19, 0], .21);
    for (const t of sides) {
      const x = s*1.13, z = t*.67;
      b.add(new T.CylinderGeometry(.13, .245, .67, 10), iron, x, .58, z);
      b.add(new T.CylinderGeometry(.26, .25, .16, 10), brass, x, .31, z);
      b.add(new T.CylinderGeometry(.189, .189, .02, 10), ice, x, .224, z, true);
      b.beam(iron,[s*1.04,.87,t*.52],[s*.83,.49,t*1.11],.178);
      feet.add(new T.CylinderGeometry(.062,.064,.47,8),steel,s*.83,.313,t*1.11);
      feet.add(new T.CylinderGeometry(.115,.145,.1,8),brass,s*.83,.143,t*1.11);
      feet.box(black, s*.83, .048, t*1.11, .38, .096, .34);
    }
  }
  const pod=b.build('drop-pod');
  pod.add(feet.build('pod-feet'));
  return pod;
}

function door(side: number) {
  const b = new Panels(), start = side < 0 ? -gap : 0;
  // Pressure glazing travels with each leaf. Keep it pickable on both
  // faces so a closed door remains a continuous barrier for the ray tests.
  shell(b, iron, [[1.33, .219], [1.44, .6], [1.39, 1.32], [1.29, 1.32],
    [1.36, .6], [1.24, .219], [1.33, .219]], gap, start);
  shell(b, iron, [[1.16, 2.61], [1.08, 2.97], [.97, 2.97], [1.05, 2.61], [1.16, 2.61]], gap, start);
  shell(b, ice, [[1.27,1.30],[1.27,1.33]],gap*.87,start+gap*.065,true);
  shell(b, brass, [[1.06,2.59],[1.12,2.67]],gap,start);
  shell(b, brass, [[1.445, .49], [1.47, .59], [1.455, .72]], gap, start);
  shell(b, steel, [[1.43, .76], [1.408, 1.34]], gap*.87, start + gap*.07);
  for(let i=0;i<8;i++){
    const a=side*(.14+i*.089);
    b.box(i%3?ice:amber,1.20*sin(a),1.2,1.20*cos(a),.045,.04,.05,true);
  }
  for (let i = 0; i < 4; i++) {
    shell(b, i ? black : amber, [[1.44, .84 + i*.115], [1.44, .89 + i*.115]], .28, start + .35, !i);
  }
  for (const angle of [side*.044, side*(gap - .044)]) {
    const x = sin(angle), z = cos(angle);
    b.beam(brass, [1.38*x,.23,1.38*z], [1.44*x,1.69,1.44*z], .093);
    b.beam(brass, [1.44*x,1.69,1.44*z], [1.115*x,2.95,1.115*z], .093);
    b.beam(ice, [1.43*x,2,1.43*z], [1.26*x,2.68,1.26*z], .036, true);
  }
  const leaf=b.build('pod-door-' + side);
  const glass=new T.Mesh(new T.CylinderGeometry(1.11,1.35,1.33,12,1,true,start,gap),
    new T.MeshBasicMaterial({color:0x51bfce,opacity:.115,transparent:true,side:T.DoubleSide,depthWrite:false}));
  glass.name='pod-viewport';glass.position.y=1.96;leaf.add(glass);
  return leaf;
}

function pack() {
  const b = new Panels();
  b.box(iron, 0, .41, .32, .56, .53, .14);
  b.add(new T.TorusGeometry(.068, .025, 6, 12), brass, 0, .625, .395);
  for (const s of sides) {
    b.beam(brass, [s*.2, .09, -.12], [s*.22, .69, -.13], .073);
    b.beam(brass, [s*.22, .69, -.13], [s*.22, .69, .26], .074);
    b.beam(steel, [s*.24, .35, .4], [s*.029, .58, .4], .063);
    b.add(new T.CylinderGeometry(.089, .108, .43, 10), black, s*.295, .46, .36);
    b.add(new T.CylinderGeometry(.096, .085, .087, 10), brass, s*.295, .64, .36);
    b.add(new T.CylinderGeometry(.078, .116, .14, 10), steel, s*.295, .24, .36);
    b.add(new T.CylinderGeometry(.109, .11, .023, 10), ice, s*.295, .16, .36, true);
  }
  return b.build('descent-harness');
}

function poseHunter(body: T.Object3D, pose: Pose, time: number, power: number) {
  if (pose === 'walk') return;
  const fall = pose === 'fall' ? 1 - power : 0;
  const suspended = pose === 'lift';
  body.rotation.set(suspended ? .025 : -.055 - 1.11*fall, .046*fall*sin(time * 4), 0);
  for (const s of sides) {
    const gust = s*fall*.08*sin(time*5);
    body.getObjectByName('hip' + s)!.rotation.set(.4 - .54*fall + gust, 0, s*(.11 + .32*fall));
    body.getObjectByName('knee' + s)!.rotation.x = -.72 - .58*fall + gust;
    body.getObjectByName('ankle' + s)!.rotation.x = .33;
    body.getObjectByName('shoulder' + s)!.rotation.set(.2 + gust, 0, s*(suspended ? .24 : .54 + .87*fall));
    body.getObjectByName('elbow' + s)!.rotation.x = suspended ? .91 : .48 - .21*fall;
  }
}

function beacon() {
  const b = new Panels();
  b.add(new T.CylinderGeometry(.051, .095, .85, 8), steel, 0, .46, 0);
  b.add(new T.CylinderGeometry(.117, .12, .18, 8), amber, 0, .93, 0, true);
  b.add(new T.CylinderGeometry(.071, .139, .095, 8), brass, 0, 1.06, 0);
  for (let i = 0; i < 3; i++) {
    const x = sin(i*PI*2/3), z = cos(i*PI*2/3);
    b.beam(iron, [x*.3, .04, z*.3], [0, .46, 0], .076);
    b.beam(brass, [x*.08, .68, z*.08], [x*.21, 1.16, z*.21], .047);
  }
  return b.build('recall-beacon');
}

function hoist() {
  const b = new Panels();
  b.box(iron, 0, .08, -.34, .57, .22, 1.25);
  for (const s of sides) b.box(brass, s*.24, 0, 0, .083, .39, .53);
  const frame=b.build('winch');
  const reel=new Panels();
  reel.add(new T.CylinderGeometry(.186, .186, .43, 16).rotateZ(PI/2), steel, 0, 0, 0);
  for(let i=0;i<6;i++) {
    const a=PI*i/3;
    reel.beam(i%2?black:amber,[-.195,.186*cos(a),.186*sin(a)],[.195,.186*cos(a),.186*sin(a)],.032);
  }
  frame.add(reel.build('winch-reel'));
  return frame;
}

function clampHead() {
  const b = new Panels();
  b.add(new T.CylinderGeometry(.047, .102, .26, 8), brass, 0, .15, 0);
  b.add(new T.CylinderGeometry(.072, .077, .037, 8), ice, 0, .22, 0, true);
  b.add(new T.TorusGeometry(.071, .023, 6, 11), steel, 0, 0, 0);
  const head=b.build('winch-hook');
  for(const s of sides) {
    const jaw=new Panels();
    jaw.beam(brass,[0,0,0],[.076*s,-.133,0],.06);
    jaw.beam(steel,[.076*s,-.133,0],[.014*s,-.212,0],.057);
    const part=jaw.build('claw'+s);
    part.position.set(s*.054,.14,0);
    head.add(part);
  }
  return head;
}

// One surface-conforming mesh for the contact shadow and the projected
// approach markings. No scene depth copy, render target or shadow map.
function touchdown() {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    uniforms:{fade:{value:0},proximity:{value:0},heat:{value:0}},
    vertexShader:`
      varying vec2 local;
      void main(){
        local=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 local;
      uniform float fade,proximity,heat;
      void main(){
        float r=length(local);
        float pixel=max(.004,fwidth(r));
        float shadow=(1.-smoothstep(.15,.83,r))*.68*proximity;
        float angle=atan(local.y,local.x);
        float stripe=smoothstep(.04,.31,cos(4.*angle));
        float lamp=1.-smoothstep(.012,.012+pixel,abs(r-.87));
        float chevrons=smoothstep(.965,.989,cos(angle*8.))*(1.-smoothstep(.048,.048+pixel,abs(r-.87)));
        float marking=fade*max(chevrons,lamp*(.13+.87*stripe));
        float spill=heat*exp(-16.*abs(r-.53));
        vec3 tone=mix(vec3(.002,.006,.011),vec3(.11,.88,1.),min(1.,marking*2.+spill));
        gl_FragColor=vec4(tone,max(shadow,max(marking,.55*spill)));
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2,16,16).rotateX(-PI/2),material);
  mesh.name='landing-projection';
  return mesh;
}

// One instanced draw for tapering exhaust cores and condensation streaks.
// Alpha falls to zero before the tip so the trail has no hard end cap.
function streams() {
  const mesh = new T.CylinderGeometry(.025, 1, 1, 12, 4, true).translate(0, .5, 0);
  const position = mesh.getAttribute('position');
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i);
    colours.push(1, 1, 1, (1 - t)**1.4);
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(colours, 4));
  const result = new T.InstancedMesh(mesh, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  // Up to 30 vertical streams (pod, skiff, harness), six longitudinal
  // streams and four lateral streams in the same instanced draw.
  }), 40);
  result.frustumCulled = false;
  result.instanceMatrix.setUsage(T.DynamicDrawUsage);
  result.name = 'exhaust';
  return result;
}

// The same seed and simulation time always produce the same blast pattern,
// including immediately after loading a suspended descent.
function dustCloud() {
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.BufferAttribute(new Float32Array(126 * 3), 3).setUsage(T.DynamicDrawUsage));
  shape.setAttribute('age', new T.BufferAttribute(new Float32Array(126), 1).setUsage(T.DynamicDrawUsage));
  const result = new T.Points(shape, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { force: { value: 0 }, grains: { value: 0 }, tint: { value: new T.Color() } },
    vertexShader: `
      attribute float age;
      varying float density;
      uniform float force, grains;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        float size = clamp((120.+550.*age)*force/max(.1,-p.z),1.,112.);
        gl_PointSize = mix(size, clamp(12./max(.1,-p.z),1.,3.5), grains);
        density = mix((1.-age)*force*.39, sqrt(force)*.97, grains);
      }`,
    fragmentShader: `
      varying float density;
      uniform vec3 tint;
      void main() {
        float r = length(gl_PointCoord-.5);
        gl_FragColor = vec4(tint, density*(1.-smoothstep(.07,.5,r)));
        #include <colorspace_fragment>
      }`,
  }));
  result.frustumCulled = false;
  result.name = 'surface-dust';
  return result;
}

class Motion {
  private last = new T.Vector3();
  private previous = -Infinity;
  readonly velocity = new T.Vector3();

  sample(position: Point, time: number, explicit?: Point) {
    const dt = time - this.previous;
    if (explicit) this.velocity.copy(explicit);
    else if (dt > 0 && dt < .35) this.velocity.copy(position).sub(this.last).divideScalar(dt);
    else this.velocity.set(0,0,0);
    this.previous = time;
    this.last.copy(position);
    return this.velocity;
  }

  reset() { this.previous = -Infinity; }
}

/** World-space effects owned by the expedition. No actor, vessel or save state
 * is allocated here. Call after animateHunter and after positioning the ship. */
export class Deployment {
  private readonly root = new T.Group();
  private readonly pod = podBody();
  private readonly feet=this.pod.getObjectByName('pod-feet')!;
  private readonly doors = sides.map(door);
  private readonly harness = pack();
  private readonly transmitter = beacon();
  private readonly pulse = new T.Mesh(new T.RingGeometry(.93, 1, 32).rotateX(-PI/2),
    new T.MeshBasicMaterial({ color: amber, transparent: true, depthWrite: false, side: T.DoubleSide }));
  private readonly drum = hoist();
  private readonly reel=this.drum.getObjectByName('winch-reel')!;
  private readonly hook = clampHead();
  private readonly jaws=sides.map(s=>this.hook.getObjectByName('claw'+s)!);
  private readonly cable = new T.Mesh(new T.CylinderGeometry(.027,.027,1,8),
    new T.ShaderMaterial({
      uniforms:{paidOut:{value:0},lock:{value:0}},
      vertexShader:`
        varying vec2 winding;
        uniform float paidOut;
        void main(){
          winding=vec2(uv.x,uv.y*paidOut);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        varying vec2 winding;
        uniform float lock;
        void main(){
          vec3 tone=mix(vec3(.006,.026,.04),vec3(.18,.24,.31),.5+.5*cos(winding.x*6.283));
          float band=step(.73,fract(winding.y*2.));
          vec3 signal=mix(vec3(1.,.52,.083),vec3(.18,1.,.82),lock);
          gl_FragColor=vec4(mix(tone,signal,band),1.);
          #include <colorspace_fragment>
        }
      `,
    }));
  private readonly mark=touchdown();
  private previousGround?:DeploymentFrame['landing'];
  private readonly jets = streams();
  private readonly cloud = dustCloud();
  private readonly podMotion = new Motion();
  private readonly shipMotion = new Motion();
  private readonly hunterMotion = new Motion();
  private readonly axis = new T.Vector3();
  private readonly temp = new T.Object3D();
  private readonly tint = new T.Color();
  private readonly origin = new T.Vector3();
  // At high bank and pitch all eight active ship ports can hit the ground
  // together with the four pod jets and both suit nozzles.
  private readonly impacts = Array.from({length: 14}, () => new T.Vector3());
  private impactCount = 0;
  private blast = 0;
  private wake = 1;

  constructor(scene: T.Scene) {
    this.root.name = 'deployment';
    this.cable.name = 'winch-cable';
    this.pulse.position.y = .16;
    this.transmitter.add(this.pulse);
    this.pod.add(...this.doors);
    this.root.add(this.pod,this.harness,this.drum,this.hook,this.cable,this.transmitter,this.jets,this.cloud,this.mark);
    this.hide();
    scene.add(this.root);
  }

  private streak(radius: number, length: number, colour: number, light: number) {
    const i = this.jets.count++;
    this.temp.position.copy(this.origin);
    this.temp.quaternion.setFromUnitVectors(up, this.axis);
    this.temp.scale.set(radius, length, radius);
    this.temp.updateMatrix();
    this.jets.setMatrixAt(i, this.temp.matrix);
    this.jets.setColorAt(i, this.tint.setHex(colour).multiplyScalar(light));
  }

  private readonly lights:T.PointLight[]=[];

  // Les rotors sont construits directement sur anchors.thrusters. Leur +Z
  // suit le cardan de Feral et pointe vers le sol sur les anneaux de Kwei.
  private exhaust(ship:NonNullable<DeploymentFrame['ship']>,velocity:T.Vector3,time:number,ground?:Point) {
    const {model,cruise=0,brake=0,side=0,thrust}=ship;
    const fans=model.getObjectByName('in-flight')!;
    const ports:TrimPorts|undefined=fans.userData.ports;
    const axial=signedDrive(cruise,brake);
    if(!ports){
      // Legacy survey hull: four independent, bidirectional lift outlets.
      for(const s of sides) for(const z of [.3,3.3])
        this.jet(model,s*3.35,thrust<0?3.18:1.14,z,.34,ship,velocity,time,ground);
      if(axial>0)for(const s of sides)
        this.trim(model,s*3.35,2,5,0,0,1,.53,axial,0x3da9ff,time,ground,true);
    }
    const fore=ports?.fore??[2.71,2,-2.88];
    if(axial<0)for(const s of sides)
      this.trim(model,s*fore[0],fore[1],fore[2],0,0,-1,ports?.13:.34,-axial,0xff9632,time,ground,true);
    if(ports&&thrust<0){
      const [x,y,z]=ports.roof;
      for(const s of sides)this.trim(model,s*x,y,z,0,1,0,.13,-thrust,ice,time,ground);
    }
    if(side){
      const sign=-Math.sign(side);
      if(ports)for(const [x,y,z] of ports.side)
        this.trim(model,x*sign,y,z,sign,0,0,.13,Math.abs(side),ice,time,ground);
      else for(const z of [.58,2.58])
        this.trim(model,4.5*sign,2.25,z,sign,0,0,.225,Math.abs(side),ice,time,ground);
    }
    if(!ports)return;
    const lamps=engineLamps(fans);
    for(const [i,fan] of fans.children.entries()){
      if(!fan.visible){lamps.setComponent(i,0);continue;}
      const {radius,thruster,lift}=fan.userData;
      const drive=lift?0:Math.max(0,axial);
      const vertical=lift||!fans.userData.liftRings?Math.max(0,thrust):0;
      // A damaged drive coughs, a dead one is dark.
      const power=chamberLevel(Math.hypot(drive,vertical),fan.userData.loss,time,i);
      lamps.setComponent(i,power);
      this.origin.copy(fan.position).applyQuaternion(model.quaternion).add(model.position);
      const lamp=this.lights[i]??=new T.PointLight();
      if(!lamp.parent){lamp.name='engine-light-'+i;this.root.add(lamp);}
      lamp.position.copy(this.origin);
      lamp.distance=4+radius;
      lamp.color.setHex(thruster);
      lamp.intensity=power*radius*9;
      // Fixed engines vector their exhaust. Near the pad, focus the jet
      // below the hull so the contact stays within its footprint.
      this.axis.set(0,0,1).applyQuaternion(fan.quaternion);
      if(!fans.userData.vectoring&&!lift&&vertical>0)
        this.axis.set(0,-vertical*(ground?3:1),drive).normalize();
      this.axis.applyQuaternion(model.quaternion);
      this.plume(radius*.6,power,velocity,time,ground,thruster,false,drive);
    }
  }

  private trim(model:T.Group,x:number,y:number,z:number,nx:number,ny:number,nz:number,
    radius:number,command:number,colour:number,time:number,ground?:Point,axial=false){
    if(command<.016)return;
    this.origin.set(x,y,z).applyQuaternion(model.quaternion).add(model.position);
    this.axis.set(nx,ny,nz).applyQuaternion(model.quaternion);
    this.plume(radius,unit(command),undefined,time,ground,colour,nz<0,axial?command:0);
  }

  private project(landing:DeploymentFrame['landing']) {
    const mark=this.mark;
    mark.visible=!!landing&&landing.clearance<80;
    if(!landing||!mark.visible){this.previousGround=undefined;return;}
    const {size,ground,height,clearance,active}=landing,prev=this.previousGround;
    if(!prev||height!==prev.height||size!==prev.size||ground.x!==prev.ground.x||ground.z!==prev.ground.z){
      mark.position.set(ground.x,ground.y+.028,ground.z);
      mark.scale.set(size,1,size);
      const positions=mark.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        const x=ground.x+size*positions.getX(i),z=ground.z+size*positions.getZ(i);
        const sample=height(x,z);
        // Keep the fringe finite if it extends beyond a raised platform.
        positions.setY(i,Number.isFinite(sample)?sample-ground.y:0);
      }
      positions.needsUpdate=true;
      mark.geometry.computeBoundingSphere();
      this.previousGround=landing;
    }
    const u=mark.material.uniforms;
    u.proximity.value=1-T.MathUtils.smoothstep(clearance,0,23);
    u.fade.value=active?(1-T.MathUtils.smoothstep(clearance,38,80))*T.MathUtils.smoothstep(clearance,0,.7):0;
    u.heat.value=active?this.blast:0;
  }

  private jet(host: T.Object3D, x: number, y: number, z: number, radius: number, drive: Drive,
    velocity: T.Vector3, time: number, ground?: Point) {
    this.origin.set(x, y, z).applyQuaternion(host.quaternion).add(host.position);
    this.axis.set(0,drive.thrust < 0 ? 1 : -1,0).applyQuaternion(host.quaternion);
    this.plume(radius,unit(Math.abs(drive.thrust)),velocity,time,ground,0x47caff);
  }

  private plume(radius:number,power:number,velocity:T.Vector3|undefined,time:number,ground:Point|undefined,
    colour:number,reverse=false,drive=0) {
    if (power > 0) {
      const pulse=.9+.1*sin(37*time+4*this.origin.x+this.origin.z);
      const height = ground ? Math.max(0, this.origin.y - ground.y) : Infinity;
      const impact = this.axis.y < -.15 ? height / -this.axis.y : Infinity;
      const length = Math.min(impact,(drive>0?(reverse?2.2:4.3)*Math.sqrt(power):radius*17*power)*pulse);
      if (length > .02) {
        this.streak(radius, length, reverse?0xff9632:colour, .78*power);
        this.streak(radius*.62, length*.65, 0xe7fbff, power);
        if(drive>0)this.streak(radius*1.52,length*.36,colour,.24*power);
      }
      const strength = power * unit(1 - impact/(radius*45));
      if (ground && strength > .025) {
        this.impacts[this.impactCount++].copy(this.origin).addScaledVector(this.axis, impact).sub(ground);
        this.blast = Math.max(this.blast, strength);
      }
    }
    const speed = velocity?.length()??0;
    if (velocity && speed > 24 && this.wake > 0) {
      this.axis.copy(velocity).normalize().negate();
      this.streak(radius*.18, Math.min(20, speed*.14), 0xcfedff, .27*this.wake*unit((speed-24)/73));
    }
  }

  private dust(time: number, ground?: Point, environment?: DeploymentFrame['environment']) {
    const cloud = this.cloud;
    cloud.visible = !!ground && this.blast > .025;
    if (!ground || !cloud.visible) return;
    cloud.position.copy(ground);
    const { force, grains, tint } = cloud.material.uniforms;
    force.value = this.blast;
    grains.value = 1-this.wake;
    if (environment) tint.value.set(environment.ground).multiplyScalar(1.35).addScalar(.065);
    else tint.value.setRGB(.47,.37,.24);
    const g = Math.max(.001,environment?.gravity ?? 9.81);
    const impulse = Math.sqrt(this.blast);
    const { position, age } = cloud.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const duration = .47 + .22*(1 + cos(i*87.7));
      // Ballistic grains without atmospheric suspension. Limit launch speeds
      // on tiny moons so the simulated local spray stays within 4 m by 18 m.
      const speed = Math.min(4.905*duration*impulse, Math.sqrt(8*g));
      const life = environment ? 2*speed/g : duration;
      const t = (time + i*.713) % life;
      const angle = 2.4*i + .29*t*this.wake;
      const r = .52*impulse + t*Math.min(18/life, (4 + 2.2*sin(i*44))*impulse);
      const source = this.impacts[i % this.impactCount];
      const height = .5*g*t*(life-t)*(environment ? 1 : this.blast);
      position.setXYZ(i, source.x + r*cos(angle), .03 + height, source.z + r*sin(angle));
      age.setX(i, t/life);
    }
    position.needsUpdate = age.needsUpdate = true;
  }

  update({time,pod,ship,hunter,spear,beacon,hook,dust,environment,landing,latched=1}:DeploymentFrame) {
    this.root.visible = true;
    this.jets.count = 0;
    this.impactCount = 0;
    this.blast = 0;
    this.wake = environment ? (environment.vacuum ? 0 : unit(Math.sqrt(environment.density))) : 1;
    this.pod.visible = !!pod;
    if (pod) {
      this.pod.position.copy(pod.position);
      this.pod.rotation.y=pod.yaw??0;
      this.feet.position.y=.34*T.MathUtils.smoothstep(pod.clearance??landing?.clearance??(hook?26:0),4,26);
      const angle = T.MathUtils.smoothstep(pod.open, 0, 1)*1.13;
      this.doors.forEach((leaf,i) => { leaf.rotation.y = sides[i]*angle; });
      const v = this.podMotion.sample(pod.position, time, pod.velocity);
      for (const s of sides) for (const t of sides) {
        if (pod.thrust < 0) this.jet(this.pod, .92*s, 2.49, .58*t, .17, pod, v, time);
        else this.jet(this.pod, 1.13*s, .21, .67*t, .19, pod, v, time, dust);
      }
    }else if(spear?.model.visible){
      const v=this.podMotion.sample(spear.model.position,time,spear.velocity);
      const aft=spear.thrust<0;
      // Three micro-plasma outlets on the lobes of the pressure collar.
      for(let i=0;i<3;i++){
        const a=i*PI*2/3,r=.336;
        this.jet(spear.model,r*sin(a),aft?2.75:.142,r*cos(a),.083,spear,v,time,aft?undefined:dust);
      }
    }else this.podMotion.reset();
    this.harness.visible = !!hunter?.model.visible && !hunter.model.userData.cloaked;
    if (hunter) {
      const body = hunter.model.children[0];
      // Low gravity may need very little thrust near touchdown. Deploy the
      // legs based on remaining clearance as well as engine power there.
      const trim = environment && dust && hunter.pose === 'fall'
        ? 1-T.MathUtils.smoothstep(hunter.model.position.y-dust.y, 1, 24) : 0;
      poseHunter(body, hunter.pose, time, Math.max(trim, unit(Math.abs(hunter.thrust))));
      this.harness.position.copy(body.position).applyQuaternion(hunter.model.quaternion).add(hunter.model.position);
      this.harness.quaternion.multiplyQuaternions(hunter.model.quaternion, body.quaternion);
      const v = this.hunterMotion.sample(hunter.model.position, time, hunter.velocity);
      if (this.harness.visible) {
        for (const s of sides) this.jet(this.harness, .295*s, hunter.thrust < 0 ? .68 : .15, .36, .11, hunter, v, time, dust);
      }
    } else this.hunterMotion.reset();
    for(const lamp of this.lights)lamp.intensity=0;
    if (ship) {
      const v = this.shipMotion.sample(ship.model.position, time, ship.velocity);
      if(ship.model.visible)this.exhaust(ship,v,time,dust);
    } else this.shipMotion.reset();

    this.transmitter.visible = !!beacon;
    if (beacon) {
      this.transmitter.position.copy(beacon);
      // The pole retracts under the pilot at touchdown and during pickup.
      // Keep the signal ring just above the ground throughout the lift.
      const clearance = hunter ? hunter.model.position.distanceTo(this.transmitter.position) : 2;
      this.transmitter.scale.y = .055 + .945*T.MathUtils.smoothstep(clearance, .46, 1.16);
      this.pulse.position.y = .16/this.transmitter.scale.y;
      const cycle = time*.75 % 1;
      this.pulse.scale.setScalar(.23 + cycle*1.25);
      this.pulse.material.opacity = .94*(1-cycle);
    }
    this.drum.visible = this.hook.visible = this.cable.visible = !!(ship && hook);
    if (ship && hook) {
      this.drum.position.set(0,1,4.45).applyQuaternion(ship.model.quaternion).add(ship.model.position);
      this.drum.quaternion.copy(ship.model.quaternion);
      this.hook.position.copy(hook);
      this.axis.copy(this.drum.position).sub(hook);
      const length = this.axis.length();
      this.reel.rotation.x=length/.186;
      this.jaws.forEach((jaw,i)=>{jaw.rotation.z=sides[i]*(1-latched)*.74;});
      this.cable.material.uniforms.paidOut.value=length;
      this.cable.material.uniforms.lock.value=latched;
      this.cable.visible = length > .03;
      this.cable.scale.y = length;
      this.cable.position.copy(this.drum.position).lerp(this.hook.position, .5);
      this.cable.quaternion.setFromUnitVectors(up, this.axis.normalize());
      this.hook.quaternion.copy(this.cable.quaternion);
    }
    this.jets.visible = this.jets.count > 0;
    this.jets.instanceMatrix.needsUpdate = true;
    if (this.jets.instanceColor) this.jets.instanceColor.needsUpdate = true;
    this.dust(time, dust, environment);
    this.project(landing);
  }

  hide() {
    this.previousGround=undefined;
    this.root.visible = false;
    this.podMotion.reset();
    this.shipMotion.reset();
    this.hunterMotion.reset();
  }

  dispose() {
    this.root.removeFromParent();
    this.root.traverse(object => {
      if (object instanceof T.InstancedMesh || object instanceof T.PointLight) object.dispose();
      if (object instanceof T.Mesh || object instanceof T.Points) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.root.clear();
  }
}
