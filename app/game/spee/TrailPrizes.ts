import * as T from 'three';
import {Panels} from './Panels';
import {MISSION_BY_ID} from '../data';
import type {TrailBook,TrailRecord} from './trailState';

type Mission=TrailRecord['mission'];
const sides=[-1,1],bone=0xe0cea4,root=0xa39373,dark=0x291e24,gold=0xd19751,coal=0x1d282c;
const {sin,cos,PI}=Math;
export function prize(id:Mission){
  const b=new Panels();
  const globe=(color:number,x:number,y:number,z:number,r:number,h=r,d=r,lit=false)=>
    b.add(new T.SphereGeometry(1,13,9).scale(r,h,d),color,x,y,z,lit);
  const blade=(color:number,x:number,y:number,z:number,r:number,h:number,angle:number)=>
    b.add(new T.ConeGeometry(r,h,8).rotateZ(angle),color,x,y,z);
  if(id==='jungle-vey'){
    b.add(new T.CylinderGeometry(.131,.12,.028,5).rotateX(-1.571),gold,0,0,0);
    b.add(new T.CylinderGeometry(.106,.098,.031,5).rotateX(-1.571),coal,0,0,-.013);
    for(const k of sides)for(let i=0;i<3;i++)
      b.beam(i===1?0xff6548:gold,[k*.064,.069-i*.034,-.037],[0,.034-i*.034,-.037],.014,i===1);
    b.add(new T.TorusGeometry(.026,.005,6,16),gold,0,.131,0);
  }else if(id==='volcano-bad-blood'||id==='ruins-ancient-guardian'){
    const older=id==='ruins-ancient-guardian',a=older?0xc0ad7b:0x847b71;
    globe(coal,0,.01,0,.149,.171,.089);
    b.add(new T.CylinderGeometry(.148,.095,.2,6).scale(1,1,.75),a,0,.013,-.012);
    globe(dark,0,.035,-.099,.129,.036,.027);
    for(const k of sides){
      blade(a,k*.102,.138,0,.046,.169,-k*(older?1.07:.65));
      b.beam(a,[k*.013,.078,-.12],[k*.173,.04,-.089],.046);
      b.beam(older?0xffbe47:0xf05131,[k*.018,.022,-.122],[k*.099,.041,-.115],.012,true);
      b.beam(a,[k*.129,-.009,-.071],[k*.033,-.156,-.099],.058);
      for(let i=0;i<3;i++)b.box(coal,k*(.044+i*.018),-.045-.012*i,-.107,.011,.036,.036);
    }
    b.add(new T.OctahedronGeometry(.098).scale(.53,1,.4),older?gold:coal,0,-.066,-.139);
  }else if(id==='desert-sandmaw'){
    globe(0x825244,0,.104,0,.204,.062,.063);
    for(const k of sides){
      globe(0xc49366,k*.156,.054,0,.087,.124,.082);
      b.beam(root,[k*.171,.024,0],[k*.143,-.115,-.009],.078);
      blade(bone,k*.095,-.154,-.018,.047,.16,PI-k*.93);
      for(let i=0;i<5;i++)blade(bone,k*(.093+i*.01),.076-i*.033,-.035,.023,.106,k*1.17);
    }
  }else if(id==='fungal-hivemind'){
    globe(0x952750,0,0,0,.136,.174,.098);
    for(let i=0;i<24;i++){
      const a=i*2.399,r=.071+.064*sin(i*1.089)**2;
      globe(i%5?0xc77e87:0x58273f,r*cos(a),r*sin(a),-.061,.036,.048,.03);
    }
    globe(0xffb5c3,0,0,-.099,.047,.052,.025,true);
    for(let i=0;i<7;i++)blade(0x763043,.083*sin(3.21*i),-.157,-.04,.02,.162,PI+cos(i)*.241);
  }else if(id==='ocean-leviathan'){
    for(let i=-5;i<=5;i++){
      const r=1-.089*Math.abs(i);
      blade(i%2?0x2d4465:0x1f2941,.043*i,.089*r,0,.052*r,.293*r,-.152*i);
      globe(0x63dafa,.027*i,.021*r,-.041,.014,.017,.011,true);
    }
    globe(0x47566e,0,-.047,0,.181,.044,.048);
  }else{
    const ice=id==='ice-cryostalker';
    for(let i=0;i<7;i++){
      const r=.052-i*.003;
      globe(i%2?bone:root,.019*sin(i),-.059-i*.035,.02,r,.028,r);
    }
    for(const k of ice?[0]:[-1,0,1]){
      const x=k*.146,y=k?.026:.113,r=ice?.157:.083;
      b.beam(root,[0,-.087,.022],[x,y,.039],.041);
      globe(bone,x,y,0,r,.76*r,r*.83);
      globe(root,x,y-r*.29,-.56*r,.66*r,r*.45,r*.69);
      for(const z of sides){
        globe(dark,x+z*r*.4,y+r*.168,-r*.69,r*.239,.2*r,.141*r);
        blade(ice?0x8dbfe2:root,x+z*r*.66,y+.71*r,0,.226*r,1.08*r,-z*.66);
        blade(bone,x+z*r*.41,y-.786*r,-r*.88,.123*r,(ice?1.26:.73)*r,PI-.18*z);
      }
    }
  }
  return b.build(MISSION_BY_ID[id].trophy.name,{metalness:.26,roughness:.48});
}
export function disposePrize(q?:T.Object3D){
  if(!q)return;
  q.removeFromParent();
  q.traverse(o=>{if(o instanceof T.Mesh){o.material.dispose();o.geometry.dispose();}});
}
/** Between the return stations and the ship's ribs, outside every
 * existing shelf and clear of the 3.2 m passage. One display per hunt. */
export class TrailPrizes{
  private key='';
  private group?:T.Group;
  update(parent:T.Group,book?:TrailBook){
    const first=book?.log.filter(t=>!t.visit)??[];
    const key=first.map(t=>t.mission).join('/');
    if(this.key===key)return;
    this.dispose();
    if(!first.length)return;
    const frame=new Panels(),root=new T.Group();
    for(const [i,t] of first.entries()){
      const x=i%2?2.668:-2.668,y=1.99+Math.floor(i/2)*1.03,z=20.362;
      frame.add(new T.CylinderGeometry(.396,.41,.068,8).rotateX(PI/2),coal,x,y,z);
      frame.add(new T.TorusGeometry(.37,.021,5,8),gold,x,y,z-.05);
      frame.box(t.broken?0xff8a49:0x85e5d0,x,y-.365,z-.061,.35,.024,.016,true);
      const m=prize(t.mission);
      m.scale.setScalar(t.mission==='jungle-vey'?2.17:1.291);
      m.position.set(x,y,z-.162);
      root.add(m);
    }
    root.add(frame.build('Prises des huit réserves'));
    parent.add(root);this.group=root;this.key=key;
  }
  dispose(){disposePrize(this.group);this.group=undefined;this.key='';}
}
