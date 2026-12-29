import * as T from 'three';
import {Panels} from './Panels';
import {hunterLook} from './yautjaRoster';
import {suitForce} from './hullDive';
import type {HullWalk} from './hullWalk';

const charcoal=0x17232b,black=0x0d1822,light=0x95fbf1;
const up=new T.Vector3(0,1,0);
const iridium=0xa79c80;
const sides=[-1,1] as const;
const {PI,sin,cos}=Math;

/** Original vacuum overplate for the maintenance rig. Its metal and
 * binding follow the active hunter. Tubes run outside the neck seal. */
function finish(actor:T.Group,metal:number,trim:number){
  const pale=new T.Color(0xd8ded9),safety=new T.Color(0xff8440),panel=new T.Color(metal),
    lip=new T.Color(trim),c=new T.Color();
  actor.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||!mesh.geometry.getAttribute('color'))return;
    const attr=mesh.geometry.getAttribute('color');
    for(let i=0;i<attr.count;i++){
      c.fromBufferAttribute(attr,i);
      if(Math.abs(c.r-pale.r)+Math.abs(c.g-pale.g)+Math.abs(c.b-pale.b)<.00001)c.copy(panel).multiplyScalar(.7);
      else if(Math.abs(c.r-safety.r)+Math.abs(c.g-safety.g)+Math.abs(c.b-safety.b)<.00001)c.copy(lip);
      else continue;
      attr.setXYZ(i,c.r,c.g,c.b);
    }
  });
}
function flex(b:Panels,points:number[][],width:number,tint:number){
  const c=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  b.add(new T.TubeGeometry(c,16,width,7,false),tint,0,0,0);
  return c;
}
function curveBand(b:Panels,c:T.CatmullRomCurve3,t:number,r:number,tint:number){
  const at=c.getPoint(t),q=new T.Quaternion().setFromUnitVectors(up,c.getTangent(t));
  b.add(new T.CylinderGeometry(r,r,.034,8).applyQuaternion(q),tint,at.x,at.y,at.z);
}

function fittings(b:Panels,actor:T.Group,metal:number,trim:number){
  // Stepped brow and overlapping, sealed temple plates.
  b.add(new T.SphereGeometry(1,32,14,0,2*PI,0,1.31).scale(.292,.316,.311),metal,0,1,-.024);
  b.add(new T.TorusGeometry(.284,.012,6,36).rotateX(PI/2).scale(1,1,1.055),trim,0,1.092,-.025);
  for(const s of sides){
    for(let i=0;i<4;i++){
      const a=s*(.11+i*.18),points=[];
      for(let j=0;j<=8;j++){
        const w=-.68+j*.246;
        points.push([.299*sin(a)*cos(.6*w),1+.314*cos(w)*cos(a),-.023+.316*sin(w)]);
      }
      flex(b,points,.009,i===3?trim:charcoal);
    }
    for(let i=0;i<5;i++){
      const a=.12+.266*i,x=sin(a)*s,z=cos(a);
      const c=flex(b,[[x*.229,1.071,z*.225],[x*.293,.971,z*.277],[x*.308,.83,z*.287+.044],
        [x*.319,.752,z*.205+.14],[s*(.14+i*.032),.595,.341-i*.018]],.019+(i%2)*.003,black);
      for(const t of [.29,.36,.73])curveBand(b,c,t,.0235,t===.36?iridium:trim);
    }
    flex(b,[[s*.212,1.101,-.219],[s*.14,1.117,-.301],[s*.022,1.078,-.337]],.022,metal);
    flex(b,[[s*.201,1.066,-.228],[s*.101,1.047,-.306],[s*.042,1.017,-.327]],.012,light);
    flex(b,[[s*.223,1.031,-.195],[s*.181,.927,-.237],[s*.117,.824,-.222],[s*.098,.744,-.14]],.04,trim);
    for(let j=0;j<4;j++)b.beam(charcoal,[s*.115,.866+j*.034,-.247-j*.016],[s*.062,.846+j*.034,-.261-j*.016],.018);
    const arm=actor.getObjectByName('shoulder'+s)!;
    const clasp=new Panels();
    for(let j=0;j<3;j++){
      const turn=-s*(.15-j*.07);
      clasp.add(new T.SphereGeometry(1,16,6,0,2*PI,0,1.56)
        .scale(.247-.015*j,.148,.258-j*.014).rotateZ(turn),j===1?trim:metal,s*.026,-.028-.066*j,0);
      clasp.add(new T.TorusGeometry(.23-j*.014,.012,5,20).rotateX(PI/2).scale(1,1,1.06).rotateZ(turn),black,s*.026,-.029-.066*j,0);
    }
    arm.add(clasp.build('Lamelles d’épaule'));
    for(let j=0;j<4;j++){
      const top=.29+j*.084;
      b.beam(j===3?iridium:trim,[s*.056,top,-.27],[s*(.243+j*.031),top+.09,-.166],.038);
    }
    const pad=new Panels();
    for(let i=0;i<3;i++){
      pad.add(new T.CylinderGeometry(.151-i*.009,.143-i*.009,.087,10),i===1?trim:metal,0,-.116-i*.069,0);
      pad.box(charcoal,s*.088,-.106-i*.069,-.101,.083,.061,.071);
    }
    actor.getObjectByName('elbow'+s)!.add(pad.build('Manchon étanche'));
    const sole=new Panels();
    for(let i=-1;i<2;i++){
      sole.box(charcoal,0,-.074,i*.101-.038,.213,.045,.069);
      sole.box(light,s*.109,-.067,i*.101-.038,.012,.014,.032,true);
    }
    actor.getObjectByName('ankle'+s)!.add(sole.build('Semelle aimantée'));
    b.add(new T.CylinderGeometry(.071,.077,.54,12),charcoal,s*.205,.421,.354);
    for(const y of [.205,.356,.586])b.add(new T.CylinderGeometry(.082,.083,.045,12),trim,s*.205,y,.354);
    b.box(light,s*.205,.494,.428,.016,.15,.014,true);
    flex(b,[[s*.281,.158,.301],[s*.29,.029,.234],[s*.257,-.031,.153],[s*.232,-.014,.042]],.031,black);
  }
  b.box(charcoal,0,.423,.361,.289,.461,.068);
  for(let i=0;i<7;i++){
    const y=.277+i*.049;
    b.add(new T.BoxGeometry(.222,.025,.05).rotateX(.32),i===6?trim:metal,0,y,.399);
  }
  // The golden D-ring is the actual suit end of the lifeline.
  b.add(new T.TorusGeometry(.068,.015,8,20),0xe6a24d,.164,.292,.467);
}

export class SuitHarness{
  private readonly jets:{point:T.Vector3;axis:T.Vector3;turn:T.Quaternion}[]=[];
  private readonly nozzles=new T.InstancedMesh(
    new T.CylinderGeometry(.012,.049,1,12,4,true).translate(0,.5,0),
    new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec2 jet;
        void main(){
          jet=vec2(uv.x,position.y);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 jet;
        void main(){
          float t=clamp(jet.y,0.,1.);
          float f=pow(1.-t,1.35)*(.87+.13*cos(jet.x*37.7+t*16.));
          gl_FragColor=vec4(mix(vec3(.74,1.,.98),vec3(.11,.56,.98),sqrt(t)),f*.8);
        }`}),10);
  private readonly piece=new T.Object3D();
  constructor(private actor:T.Group,id?:string){
    const {suit}=hunterLook(id);
    const metal=new T.Color(suit.metal[0]).getHex(),trim=new T.Color(suit.trim[0]).lerp(new T.Color(0xc49357),.22).getHex();
    finish(actor,metal,trim);
    const p=new Panels();
    fittings(p,actor,metal,trim);
    const port=(x:number,y:number,z:number,u:number,v:number,w:number)=>{
      const axis=new T.Vector3(u,v,w).normalize(),turn=new T.Quaternion().setFromUnitVectors(up,axis);
      const point=new T.Vector3(x,y,z);
      this.jets.push({point,axis,turn});
      p.add(new T.CylinderGeometry(.06,.046,.09,10).translate(0,-.045,0).applyQuaternion(turn),trim,x,y,z);
      p.add(new T.CylinderGeometry(.047,.05,.01,10).applyQuaternion(turn),black,x,y,z);
      p.add(new T.TorusGeometry(.044,.004,4,10).rotateX(PI/2).applyQuaternion(turn),light,x,y,z,true);
    };
    for(const s of sides){
      port(s*.23,.188,.345,0,-1,0);
      port(s*.236,.747,.364,0,1,0);
      port(s*.234,.253,.478,0,0,1);
      port(s*.187,.287,-.269,0,0,-1);
      port(s*.353,.186,.318,s,0,0);
    }
    this.nozzles.count=0;this.nozzles.frustumCulled=false;
    this.nozzles.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.nozzles.name='Jets de combinaison';
    actor.children[0].add(p.build('Harnais de coque'),this.nozzles);
  }
  update(p:HullWalk,time:number){
    const body=this.actor.children[0],jets=this.nozzles;
    jets.count=0;
    if(!p.boots){
      for(const side of sides){
        body.getObjectByName('hip'+side)!.rotation.x=.29+side*.12+.04*sin(.8*time);
        body.getObjectByName('knee'+side)!.rotation.x=-.53-side*.22;
        body.getObjectByName('shoulder'+side)!.rotation.z=side*(.35+.06*sin(time));
        body.getObjectByName('elbow'+side)!.rotation.x=.63;
      }
    }else if(p.check!==null){
      body.rotation.x=-.36;
      body.getObjectByName('shoulder1')!.rotation.x=1.09;
      body.getObjectByName('elbow1')!.rotation.x=.96+.11*sin(time*6);
    }
    const v=suitForce(p);
    if(!v||v.lengthSq()<.001)return;
    const force=v.clone().applyQuaternion(this.actor.quaternion.clone().multiply(body.quaternion).invert());
    for(const {point,axis,turn} of this.jets){
      const amount=-force.dot(axis);
      if(amount<=.01)continue;
      // Lateral nozzles work singly. Fore/aft and vertical ports fire
      // in matching pairs, each supplying half of the requested impulse.
      this.piece.scale.set(1,(axis.x?.55:.275)*amount*(1+.07*sin(time*31)),1);
      this.piece.position.copy(point);this.piece.quaternion.copy(turn);
      this.piece.updateMatrix();
      jets.setMatrixAt(jets.count++,this.piece.matrix);
    }
    jets.instanceMatrix.needsUpdate=true;
  }
}
