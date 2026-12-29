import * as T from 'three';
import {alignFrame,localChart,type ExoChart} from './ExoGround';
import {Panels} from './Panels';
import {beacons,charge,metres,postAt,shuttles,toWorld,yard,type TimeTrial,type TrackPoint} from './mountedRace';

const tau=Math.PI*2;
const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1);
type At=(p:TrackPoint)=>T.Vector3;
type MatrixList={matrix:T.Matrix4;color:T.Color}[];

/** Static light marks share one box buffer per course. A batch has one
 * tint uniform for the change of sector, not a draw call per marker. */
function strokes(){
  const lines:MatrixList=[];
  const span=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),mid=new T.Vector3(),size=new T.Vector3();
  function line(a:T.Vector3,b:T.Vector3,color:number,width:number,thick=width){
    span.subVectors(b,a);
    size.set(width,thick,span.length());
    q.setFromUnitVectors(axis,span.normalize());
    m.compose(mid.lerpVectors(a,b,.5),q,size);
    lines.push({matrix:m.clone(),color:new T.Color(color)});
  }
  function build(name:string,geo:T.BoxGeometry){
    const material=new T.MeshBasicMaterial({toneMapped:false});
    const mesh=new T.InstancedMesh(geo,material,lines.length);
    mesh.name=name;
    for(const [i,l] of lines.entries()){
      mesh.setMatrixAt(i,l.matrix);
      mesh.setColorAt(i,l.color);
    }
    mesh.computeBoundingSphere();
    return mesh;
  }
  return {line,build};
}
function rail(at:At,light:ReturnType<typeof strokes>,a:TrackPoint,b:TrackPoint,wall:boolean){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*metres/3.5);
  let prev=at(a).addScaledVector(up,.77);
  for(let i=0;i<=n;i++){
    const p=at({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n});
    const tip=p.clone().addScaledVector(up,wall?1.54:.77);
    light.line(p,tip,i%2?0xa05e4a:0xfeb365,.079);
    if(i>0){
      light.line(prev,tip,wall?0xff9653:0xff7d49,wall?.065:.042);
      if(wall)light.line(prev.clone().addScaledVector(up,-.85),tip.clone().addScaledVector(up,-.85),0xa85439,.055);
    }
    prev=tip;
  }
}
function ring(at:At,light:ReturnType<typeof strokes>,p:TrackPoint,r:number){
  for(let j=0;j<36;j++){
    const edge=(t:number)=>at({x:p.x+r*Math.cos(t),y:p.y+r*Math.sin(t)}).addScaledVector(up,.2);
    light.line(edge(tau*j/36),edge(tau*(j+.66)/36),0xffffff,.17,.09);
  }
}
function posts(at:At,geo:T.BoxGeometry){
  const course=strokes();
  // Place light fences on the actual limits of the centre of the rider.
  const pad=yard.radius;
  for(const [x,y,w,h] of [[pad,pad,yard.width-2*pad,yard.height-2*pad],...yard.obstacles.map(b=>[b.x-pad,b.y-pad,b.w+2*pad,b.h+2*pad])]){
    const v=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
    for(let i=0;i<4;i++)rail(at,course,v[i],v[(i+1)%4],x!==pad);
  }
  const gates=beacons.map((goal,i)=>{
    const l=strokes();
    const [a,b]=[-1,1].map(side=>at(postAt(i,side)));
    const roof=Math.max(a.y,b.y,at(goal).y)+7.75;
    for(const pos of [a,b]){
      const tip=pos.clone().setY(roof);
      const dir=pos.clone().sub(pos===a?b:a).setY(0).normalize();
      course.line(pos,tip,0x927c5e,.27);
      for(const s of [-1,1]){
        const to=tip.clone().addScaledVector(dir,s*.47);
        l.line(pos.clone().addScaledVector(dir,.4*s),to,0xfffffb,.145);
        l.line(to,to.clone().addScaledVector(dir,s*.63).addScaledVector(up,.97),0xffffff,.22);
      }
      ring(at,l,pos===a?postAt(i,-1):postAt(i,1),8.5);
      l.line(tip.clone().addScaledVector(dir,.88),tip.clone().addScaledVector(dir,-.88),0xffffff,.27);
    }
    ring(at,l,goal,i===3?yard.depot.radius:55);
    const top=a.clone().lerp(b,.5).setY(roof+.38),run=a.clone().sub(b).setY(0).normalize();
    // Parallel crests also give the number when the colours are hard to read.
    for(let j=0;j<=i;j++){
      const centre=top.clone().addScaledVector(run,(j-i*.5)*1.44);
      for(const s of [-1,1])l.line(centre,centre.clone().addScaledVector(run,s*.65).addScaledVector(up,.98),0xffffff,.22);
    }
    for(const s of [-1,1])l.line(top.clone().addScaledVector(run,s*(1.15+.72*i)),top.clone().addScaledVector(run,s*6.86),0xf1fffd,.11);
    // A dotted line with arrowheads, outside the centre of the riding lane.
    const from=beacons.at(i-1)!,dx=goal.x-from.x,dy=goal.y-from.y,len=Math.hypot(dx,dy);
    for(let d=88;d<len-65;d+=43){
      for(const side of [-1,1]){
        const get=(u:number,v:number)=>at({x:from.x+(dx*u-dy*v*side)/len,y:from.y+(dy*u+dx*v*side)/len}).addScaledVector(up,.28);
        l.line(get(d-6,29),get(d,25),0xb3c7c3,.14,.08);
      }
    }
    return l.build('Balise '+(i+1),geo);
  });
  return {barriers:course.build('Lisière de course',geo),gates};
}
function cart(){
  const t=new Panels();
  t.shell(0x454451,[[-3.14,0,.99,.7,.25],[-2,0,1.14,1.51,.64],[2,0,1.14,1.48,.63],[2.57,0,1,1.2,.36]]);
  t.shell(0x7d6953,[[-2.65,0,1.33,.75,.19],[-1.28,0,1.81,1.25,1.03],[-.55,0,1.9,1.05,.78]]);
  t.shell(0x1e3442,[[-2.48,0,1.61,.78,.09],[-1.32,0,2.25,1.11,.48],[-.94,0,2.33,.9,.36]]);
  for(let i=0;i<3;i++){
    const z=.03+i*.9;
    t.box(0x80563c,0,1.92,z,2.38,1.23,.84);
    t.box(0xd2a171,0,2.5,z,2.5,.1,.23);
    t.box(0x403746,0,2.29,z,.18,.7,.91);
  }
  for(const s of [-1,1]){
    t.shell(0xb66e46,[[-2.5,s*1.6,1.11,.16,.18],[-1,s*1.67,.88,.61,.56],[1.84,s*1.6,.88,.61,.61],[2.6,s*1.6,1,.46,.39]]);
    t.box(0x99dbff,1.66*s,.4,.32,.49,.15,3.8,true);
    t.box(0xffffb1,.56*s,1.1,-3.15,.42,.18,.08,true);
    t.box(0xff7238,1.6*s,.98,2.63,.69,.18,.1,true);
    t.beam(0xf0af6c,[s*2,.94,-1.7],[s*2,.94,1.84],.095,true);
  }
  return t.build('Porteur du convoi');
}
function make(g:TimeTrial,terrain:ExoChart['terrain']){
  const frame=localChart(g.start,terrain);
  const at:At=p=>frame.position(toWorld(g.start,p,terrain.radius));
  const box=new T.BoxGeometry();
  const {gates,barriers}=posts(at,box);
  const model=cart(),ringMarks=strokes();
  ring(p=>new T.Vector3(p.x*metres,0,p.y*metres),ringMarks,{x:0,y:0},36);
  const carts=shuttles(g).map((_,i)=>({body:i?model.clone():model,aura:ringMarks.build('Zone du porteur',box)}));
  return {gates,carts,barriers,at,start:g.start};
}

/** The gates are measured on the planet in the tangent frame of the
 * departure. Recentring the floating origin never resamples the road. */
export class RaceView {
  readonly root=new T.Group();
  private field?:ReturnType<typeof make>;
  constructor(){
    this.root.name='Tournoi des Bêtes';
    this.root.matrixAutoUpdate=false;
    this.root.visible=false;
  }
  update(g:TimeTrial|null|undefined,chart:ExoChart,time:number){
    if(!g){this.dispose();return;}
    if(this.field?.start!==g.start){
      this.dispose();
      const f=this.field=make(g,chart.terrain);
      this.root.add(f.barriers,...f.gates,...f.carts.flatMap(c=>[c.body,c.aura]));
    }
    this.root.visible=true;
    alignFrame(g.start,chart,this.root.matrix);
    this.root.matrixWorldNeedsUpdate=true;
    const {gates,carts,at}=this.field;
    const idx=g.times.length;
    for(const [i,v] of gates.entries()){
      v.material.color.setHex(i===idx?i===charge&&!g.practice?0xffd076:0x58ffdd:i<idx?0x33564c:0x57616d);
      if(i===idx)v.material.color.multiplyScalar(.94+.06*Math.cos(time*4));
    }
    shuttles(g).forEach((p,i)=>{
      const {body,aura}=carts[i],pos=at(p),dir=at({x:p.x+Math.cos(p.heading),y:p.y+Math.sin(p.heading)}).sub(pos);
      body.position.copy(pos).addScaledVector(up,.5+.11*Math.sin(time*2.7+i));
      body.rotation.y=Math.atan2(-dir.x,-dir.z);
      aura.position.copy(pos).addScaledVector(up,.68);
      aura.material.color.setHex(p.state==='moving'?0xeb9f56:0xff733e);
    });
  }
  dispose(){
    if(!this.field)return;
    const resources=new Set<{dispose():void}>();
    this.root.traverse(v=>{
      if(v instanceof T.Mesh){
        resources.add(v.geometry);resources.add(v.material);
        if(v instanceof T.InstancedMesh)resources.add(v);
      }
    });
    resources.forEach(v=>v.dispose());
    this.root.clear();
    this.root.visible=false;
    this.field=undefined;
  }
}
