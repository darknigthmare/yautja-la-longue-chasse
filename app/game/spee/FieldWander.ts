import * as T from 'three';
import {FieldSculpt,type Point,type Hinge} from './FieldSculpt';
import type {ContactPlan} from './fieldActors';

const {sin,cos,PI}=Math;
const ivory=0xd4bf88,ochre=0xc38530;
type Drive={pivot:Hinge;phase:number;bend:number;seed:number};
type Bones={thigh:Hinge;shin:Hinge;foot:Hinge;phase:number};
export function wanderer(type:ContactPlan['kind'],height:number,length:number){
  const tick=type==='common--spore-tick',drone=type==='common--wandering-xeno-drone';
  const skin=tick?0x5c3c28:drone?0x272838:0x493a4b;
  const crest=tick?0x996028:drone?0x3e4659:0xba9780;
  const joint=tick?0x35231d:0x171b26,claw=drone?0x949695:ivory;
  const s=new FieldSculpt();
  const centre:Point=tick?[0,.438,0]:[-.06,.493,0];
  const base=s.hinge(centre,s.root);
  const neck=s.hinge(tick?[.21,.43,0]:[.157,.774,0],base);
  const jaw=s.hinge(tick?[.455,.421,0]:[.289,.778,0],neck);
  const drives:Drive[]=[],pairs:Bones[]=[];
  if(tick){
    s.ball(base,skin,[-.096,.496,0],[.475,.376,.33],0,18);
    for(let i=0;i<6;i++){
      const n=i/5,v=sin(.62+n*2.15),x=.21-n*.71;
      const r=.179*v;
      for(let j=0;j<7;j++){
        const a=PI*(j-3)*.153;
        const h=.433+.4*v*cos(a),z=.315*v*sin(a);
        s.ball(base,i%2?crest:ochre,[x,h,z],[.122,r*.55,r*.57],.31,9);
        if((i+j)%3===1)s.ball(base,ivory,[x+.029,h+.065*cos(a),z+.063*sin(a)],[.034,.03,.032],0,6);
      }
    }
    s.ball(neck,skin,[.302,.48,0],[.276,.276,.281],0,16);
    for(let j=0;j<3;j++)s.band(neck,j===2?crest:joint,[.399+j*.067,.442,0],.226-j*.031,.035);
    s.ball(jaw,joint,[.532,.442,0],[.039,.176,.175]);
    for(let k=0;k<16;k++){
      const a=k*PI/8;
      s.rod(k<8?neck:jaw,ivory,[.543,.442+.142*sin(a),.142*cos(a)],
        [.605,.442+.085*sin(a),.085*cos(a)],.023,.002);
    }
    for(const z of [-1,1])for(let i=0;i<4;i++){
      const x=.221-i*.17;
      const hip=s.hinge([x,.394,z*.244],base);
      const shin=s.hinge([x+.029,.29,z*.413],hip);
      const foot=s.hinge([x+.101,.083,z*.466],shin);
      s.rod(hip,skin,hip.at,shin.at,.094,.069);
      s.ball(hip,crest,shin.at,[.084,.089,.092]);
      s.rod(shin,skin,shin.at,foot.at,.08,.063);
      s.ball(foot,skin,foot.at,[.112,.062,.083]);
      for(let toe=-1;toe<=1;toe++)
        s.rod(foot,ivory,[x+.16,.074,z*.46+toe*.043],[x+.233,.007,z*.48+toe*.064],.026,.004);
      pairs.push({thigh:hip,shin,foot,phase:i*2.17+(z<0?PI:0)});
    }
  }else{
    s.ball(base,skin,centre,[.185,.144,.184],0,14);
    s.ball(base,joint,[.066,.654,0],[.133,.239,.147],-.65,15);
    const mid:Point=[.109,.709,0];
    s.ball(base,skin,mid,[.211,.159,.18],-.213,14);
    for(let i=0;i<8;i++){
      const x=.202-i*.029,y=.722-i*.017,r=.149-i*.006;
      s.band(base,i%2?skin:joint,[x,y,0],r,.021);
    }
    for(const m of [-1,1]){
      const arm=s.hinge([.151,.734,m*.141],base),elbow=s.hinge([.233,.562,m*.227],arm);
      const palm:Point=[.378,.524,m*.183];
      s.ball(arm,skin,arm.at,[.103,.097,.083]);
      s.rod(arm,skin,arm.at,elbow.at,.081,.047);
      s.ball(arm,joint,elbow.at,[.055,.052,.054]);
      s.rod(elbow,skin,elbow.at,palm,.072,.036);
      s.ball(elbow,skin,palm,[.068,.046,.048]);
      for(let i=-1;i<3;i++){
        const j:Point=[.436,.49-i*.014,m*(.15+i*.023)];
        s.rod(elbow,skin,palm,j,.019,.016);
        s.rod(elbow,claw,j,[.421,.419-i*.012,j[2]],.016,.002);
      }
      drives.push({pivot:arm,phase:m*1.57,bend:1,seed:0},{pivot:elbow,phase:m*1.57,bend:-.53,seed:0});
      const hip=s.hinge([-.045,.51,m*.103],base);
      const knee=s.hinge([.065,.322,m*.161],hip);
      const toe=s.hinge([-.036,.087,m*.196],knee);
      s.ball(hip,skin,hip.at,[.147,.117,.11]);
      s.rod(hip,skin,hip.at,knee.at,.131,.068);
      s.ball(hip,joint,knee.at,[.08,.079,.066]);
      s.rod(knee,skin,knee.at,toe.at,.074,.04);
      s.ball(knee,skin,[.01,.223,m*.179],[.081,.115,.066],-.301);
      s.ball(toe,skin,[.032,.073,m*.202],[.123,.067,.08]);
      for(let i=-1;i<2;i++){
        s.rod(toe,claw,[.121,.056,m*.201+i*.036],[.208,.005,m*.202+i*.065],.029,.001);
        s.rod(knee,joint,[.06,.296+i*.036,m*.155],[-.061,.308+i*.04,m*.196],.034,.009);
      }
      pairs.push({thigh:hip,shin:knee,foot:toe,phase:m===1?0:PI});
      if(drone){
        for(let i=0;i<3;i++){
          const t:Point=[-.132-i*.063,.912-i*.054,m*.151];
          s.rod(base,skin,[.097,.726-i*.034,m*.08],t,.045,.032);
          s.ball(base,joint,t,[.04,.034,.036]);
        }
      }
    }
    s.rod(base,skin,[.12,.756,0],[.268,.816,0],.117,.094);
    s.ball(neck,skin,[.298,.829,0],[.146,.147,.116],-.12,16);
    s.ball(jaw,joint,[.356,.763,0],[.115,.051,.094],-.044);
    s.ball(neck,crest,[.157,.947,0],drone?[.349,.113,.139]:[.258,.106,.157],-.19,20);
    s.rod(neck,crest,[.36,.922,0],[.513,.848,0],.085,.019);
    for(const m of [-1,1]){
      for(let i=0;i<6;i++){
        const x=.342+i*.021;
        s.rod(neck,claw,[x,.818,m*.062],[x+.016,.779,m*.063],.01,.002);
        s.rod(jaw,claw,[x,.77,m*.061],[x+.012,.804,m*.061],.01,.002);
      }
      if(!drone){
        for(let i=0;i<5;i++){
          const a:Point=[.292-i*.057,.96+i*.013,.10*m];
          const b:Point=[.17-i*.082,.85+i*.031,.202*m];
          s.rod(neck,crest,a,b,.059,.006);
        }
        s.ball(neck,0x68d4bf,[.34,.863,m*.109],[.062,.018,.012],-.21,9);
      }
    }
    let previous=base;
    for(let i=0;i<12;i++){
      const point=(k:number):Point=>[-.169-.052*k,.476-.297*sin(k*.211),.144*sin(k*.32)];
      const root=point(i),tip=point(i+1),tail=s.hinge(root,previous);
      const r=.061-i*.0038;
      s.rod(tail,skin,root,tip,r,r-.004);
      s.ball(tail,joint,tip,[r,r,r]);
      s.rod(tail,drone?crest:skin,root,[tip[0]-.043,tip[1]+.069,tip[2]],r*.74,.001);
      if(i===11)s.rod(tail,claw,tip,[tip[0]-.083,tip[1]+.156,tip[2]],.038,.002);
      previous=tail;drives.push({pivot:tail,phase:-i*.377,bend:0,seed:i+1});
    }
  }
  const mesh=s.finish(type,drone?.32:.12);
  mesh.geometry.computeBoundingBox();
  const box=mesh.geometry.boundingBox!,span=box.getSize(new T.Vector3());
  mesh.scale.set(length/span.x,height/span.y,Math.min(height/span.y,.68*length/span.z));
  const lift=-box.min.y*mesh.scale.y;
  function pose(clock:number,gait:number,power:number,windup:number,lunge:number,laid:number,shock:number){
    const focus=1-laid,phase=sin(clock*2.62);
    base.bone.position.y=centre[1]+focus*(.007*phase+.019*power*Math.abs(sin(gait)))-laid*(tick?.25:.26);
    base.bone.rotation.z=focus*(.16*windup-.29*lunge+.15*shock);
    neck.bone.rotation.set(.033*phase*focus,.07*sin(clock*1.44)*focus,focus*(.03*phase-.24*windup+.061*lunge));
    jaw.bone.rotation.z=-.022-focus*(.43*windup+.06*(1+sin(clock*3.1))+.15*lunge);
    for(const d of drives){
      if(d.seed)d.pivot.bone.rotation.y=.15*sin(clock*3.17+d.phase)*focus;
      else d.pivot.bone.rotation.z=d.bend*(.29*power*sin(gait+d.phase)+.63*windup+.32*lunge)*focus;
    }
    for(const p of pairs){
      const theta=gait+p.phase,stroke=power*focus*sin(theta);
      p.thigh.bone.rotation.z=(tick?.39:.51)*stroke+laid*.44;
      p.shin.bone.rotation.z=-.74*focus*power*Math.max(0,cos(theta))-laid*.66;
      p.foot.bone.rotation.z=-p.thigh.bone.rotation.z-p.shin.bone.rotation.z;
    }
    mesh.position.y=lift+laid*(tick?.11:.13);
    mesh.rotation.x=laid*1.22;
    mesh.material.emissive.setRGB(shock*.61,shock*.064,.01);
  }
  return {mesh,pose};
}
