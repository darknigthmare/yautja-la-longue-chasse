import * as T from 'three';
import {Panels} from './Panels';
import type {Beacon,TrailPlan} from './trailPlan';
import {apron,purge} from './trailExtract';
import {finished,type Trail} from './trailState';
import {disposePrize} from './TrailPrizes';

const {PI,sin,cos}=Math;
const shell=0x30414d,alloy=0x83684b,brim=0xdea95f,silt=0x514433;
const glow=0x66ffcb,rose=0xff4b37;
const ring=(b:Panels,r:number,y:number,color:number,n=16,thick=.013)=>
  b.add(new T.TorusGeometry(r,thick,5,n).rotateX(-PI*.5),color,0,y,0,true);
function transmitter(b:Panels,high:number,color:number){
  b.add(new T.CylinderGeometry(.104,.251,.211,8),shell,0,.104,0);
  b.add(new T.CylinderGeometry(.038,.106,high,7),alloy,0,high*.5,0);
  for(let i=0;i<3;i++){
    const a=PI*2*i/3;
    b.beam(shell,[.37*cos(a),0,.37*sin(a)],[0,high*.71,0],.052);
    b.box(color,.139*cos(a),high*.47,.139*sin(a),.04,.063,.04,true);
  }
  ring(b,.192,.086,color);
  b.add(new T.OctahedronGeometry(.081),color,0,high,0,true);
}
function marker(p:TrailPlan,q:Beacon){
  const b=new Panels(),m=p.mission.id;
  const source=q.id.startsWith('trace-'),exit=q.id==='exit',console=q.id.startsWith('purge-');
  const color=exit?0x9beaff:console?rose:source?glow:0xffbd63;
  if(exit){
    transmitter(b,.93,color);
    ring(b,115/60,.045,color,48,.025);
  }else if(console){
    b.box(shell,0,.432,0,.482,.843,.474);
    b.add(new T.CylinderGeometry(.411,.37,.277,6),alloy,0,.915,0);
    for(const z of [-1,1]){
      b.box(0x161b22,0,.928,.346*z,.394,.207,.04);
      for(let i=-1;i<=1;i++)b.box(color,i*.104,.926,.376*z,.04,.074+.05*i,.024,true);
    }
    ring(b,.267,1.08,color,6);
  }else if(source){
    // Samples high in the branches are fixed to a vertical probe. Each
    // luminous group is at the exact elevation used by the scanner.
    if(q.y>1.45){
      b.add(new T.CylinderGeometry(.021,.048,q.y-.089,7),shell,0,(q.y-.089)*.5,0);
      b.add(new T.CylinderGeometry(.14,.28,.135,6),alloy,0,.074,0);
    }
    const y=q.y;
    if(m==='ice-cryostalker'||m==='swamp-hydra'){
      for(let i=0;i<3;i++){
        const a=i-.9;
        b.add(new T.SphereGeometry(1,8,4).scale(.128,.032,.048).rotateY(a*.3),
          color,.02,.055,.121*a,true);
      }
    }
    b.add(new T.OctahedronGeometry(.123),color,0,y,0,true);
    b.add(new T.TorusGeometry(.181,.021,5,6).rotateY(-PI/2),alloy,0,y,0);
    for(const k of [-1,1]){
      b.beam(brim,[0,y-.205,k*.088],[0,y-.087,k*.18],.035);
      b.beam(brim,[0,y+.205,k*.088],[0,y+.087,k*.18],.035);
    }
  }else if(m==='swamp-hydra'||m==='fungal-hivemind'){
    const marsh=m==='swamp-hydra';
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      b.add(new T.SphereGeometry(1,9,5).scale(.31,.142,.156).rotateY(PI/2-a),silt,.32*cos(a),.091,.32*sin(a));
    }
    b.add(new T.SphereGeometry(1,16,12).scale(.212,.356,.216),marsh?0x6a9372:0xb76586,0,.341,0);
    for(let i=0;i<13;i++){
      const a=i*2.503;
      b.add(new T.SphereGeometry(.024,6,5),marsh?glow:0xff98c3,.2*cos(a),.277+i*.019,.2*sin(a),true);
    }
    ring(b,.26,.153,color,13);
  }else if(m==='ocean-leviathan'){
    b.add(new T.CylinderGeometry(.037,.049,1.219,9),alloy,0,.62,0);
    b.add(new T.ConeGeometry(.139,.4,3),0xb8c9bf,0,1.384,0);
    for(const k of [-1,1])b.beam(brim,[0,1.365,0],[.083*k,1.104,.094*k],.053);
    for(let i=0;i<4;i++)ring(b,.059,.632+i*.079,color,8);
  }else if(m==='ruins-ancient-guardian'){
    b.add(new T.CylinderGeometry(.211,.36,.33,6),alloy,0,.18,0);
    b.add(new T.OctahedronGeometry(.119).scale(1,2.4,1),color,0,.578,0,true);
    ring(b,.155,.352,color,6);
  }else if(m==='volcano-bad-blood'){
    b.add(new T.CylinderGeometry(.23,.41,.243,8),shell,0,.141,0);
    for(let i=0;i<7;i++){
      const a=i*2*PI/7;
      b.add(new T.ConeGeometry(.067,.37,4).rotateX(.577).rotateY(-a),brim,.185*cos(a),.322,.185*sin(a));
    }
    ring(b,.227,.28,rose,8);
  }else transmitter(b,.573,color);
  const object=b.build(q.id);
  object.position.set(q.x,p.site.height(q.x,q.z)-p.site.origin.level,q.z);
  const g=new T.Mesh(new T.RingGeometry(.931,1,39,1,0,1.612*PI).rotateX(-PI/2),
    new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}));
  g.position.y=source?q.y:.069;
  object.add(g);
  return {object,g,q,source,console,exit};
}

export class TrailMarkers{
  readonly root=new T.Group();
  private nodes:ReturnType<typeof marker>[];
  private berth:T.Group;
  constructor(p:TrailPlan){
    this.nodes=[...p.traces,...p.relics,...p.consoles,p.extraction].map(q=>marker(p,q));
    for(const n of this.nodes)this.root.add(n.object);
    const spot=apron(p),b=new Panels();
    for(const k of [-1,1]){
      b.box(shell,0,.03,7.88*k,15,.058,.65);
      b.box(0x6dcfee,0,.082,7.88*k,14.4,.048,.095,true);
      for(let i=0;i<6;i++)b.box(brim,-6.8+2.7*i,.067,7.878*k,.23,.063,1.061);
      for(const v of [-1,1]){
        b.box(alloy,7.61*v,.37,7.88*k,.394,.74,.34);
        b.box(glow,7.61*v,.732,7.88*k,.283,.132,.284,true);
      }
    }
    ring(b,8.85,.074,0x78bddd,40,.023);
    this.berth=b.build('Aire de rappel');
    this.berth.position.set(spot.x,p.site.height(spot.x,spot.z)-p.site.origin.level,spot.z);
    this.root.add(this.berth);
  }
  update(p:TrailPlan,t:Trail,clock:number){
    const recovery=finished(t.traces),rush=purge(t)!==null;
    for(const {q,object,source,console,exit,g} of this.nodes){
      object.visible=source?t.traces[p.traces.indexOf(q)]===null:console?
        rush&&t.consoles[p.consoles.indexOf(q)]===null:exit?t.call!==null:
        recovery&&t.relics[p.relics.indexOf(q)]===null;
      if(!object.visible)continue;
      g.visible=!exit||t.signal===null;
      g.rotation.y=clock*(console?3.5:1.04)+q.x;
      g.scale.setScalar((exit?1.289:source?.415:.72)+.058*sin(clock*4.44));
    }
    this.berth.visible=t.call!==null;
  }
  dispose(){disposePrize(this.root);}
}
