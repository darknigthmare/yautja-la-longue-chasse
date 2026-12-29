import * as T from 'three';
import {FieldOutline} from './FieldOutline';
import type {Hinge,Point} from './FieldSculpt';
import {joints,JOINT} from './yautjaBody';
import {hunterLook} from './yautjaRoster';

/** Single draw for a distant opponent or a cold resume. The full
 * costume replaces it on the same named joints, at the same scale. */
export function fieldHunterLOD(id:string){
  const look=hunterLook(id),{bulk,belly}=look.build,{suit,locks}=look;
  const color=(s:string)=>new T.Color(s).getHex();
  const metal=color(suit.metal[0]),strap=color(suit.leather[0]),trim=color(suit.trim[0]);
  const hide=color(look.skin.mid),jaw=color(look.skin.pale);
  const body=new T.Group(),trunk=new T.Group(),pieces=new FieldOutline();
  const bones=joints(trunk);
  const extra=(parent:T.Bone,name:string,y:number)=>{
    const b=new T.Bone();b.position.y=y;b.name=name;parent.add(b);bones.push(b);
    return b;
  };
  const n=extra(bones[0],'planet-neck',JOINT.neck);
  for(const s of [-1,1])extra(bones[s<0?4:8],'elbow'+s,JOINT.elbow);
  body.name='field-hunter';body.add(trunk);body.updateMatrixWorld(true);
  const joint=(bone:T.Bone):Hinge=>({bone,index:bones.indexOf(bone),at:bone.getWorldPosition(new T.Vector3()).toArray()});
  const chest=joint(bones[0]),neck=joint(n);
  const oval=(part:Hinge,c:number,p:Point,r:Point)=>pieces.oval(part,c,p,r,0);
  oval(chest,hide,[0,.228,0],[.212*belly,.315,.153*belly]);
  oval(chest,strap,[0,.046,0],[.277*bulk,.149,.158]);
  oval(chest,suit.cuirass?metal:hide,[0,.492,0],[.33*bulk,.262,.186*bulk]);
  pieces.rod(chest,hide,[0,.62,0],[0,.884,0],.139,.093);
  pieces.rod(chest,strap,[-.242,.681,-.125],[.206,.197,-.148],.04,.046);
  oval(neck,hide,[0,.996,.029],[.184,.203,.184]);
  oval(neck,look.mask?metal:jaw,[0,.942,-.112],[.144,.15,.1]);
  const count=locks.from==='none'?0:Math.min(14,locks.count??12);
  for(let i=0;i<count;i++){
    const a=4.18*(i/(count-1||1)-.5),x=Math.sin(a),z=Math.cos(a);
    const u:Point=[x*.141,1.086,.039+z*.146],v:Point=[x*.211,.898,.06+z*.192];
    const end:Point=[x*.234,1-(locks.long??.42)*(.82+.16*Math.cos(i*2.7)),.203+z*.129];
    pieces.lock(neck,color(locks.color),u,v,end);
  }
  for(const s of [-1,1]){
    const i=s<0?1:5,hip=joint(bones[i]),knee=joint(bones[i+1]),ankle=joint(bones[i+2]);
    const shoulder=joint(bones[i+3]),elbow=joint(bones[s<0?10:11]);
    pieces.rod(hip,hide,hip.at,knee.at,.151*bulk,.087);
    oval(hip,strap,[s*.172,-.114,-.08],[.137,.191,.064]);
    pieces.rod(knee,suit.shin?metal:hide,knee.at,ankle.at,.121*bulk,.062);
    oval(knee,metal,knee.at,[.104,.126,.118]);
    oval(ankle,strap,[ankle.at[0],ankle.at[1]+.005,-.06],[.102,.08,.19]);
    oval(shoulder,suit.pauldron?metal:hide,shoulder.at,[.172,.163,.166]);
    pieces.rod(shoulder,hide,shoulder.at,elbow.at,.132*bulk,.076);
    const x=elbow.at[0],wrist:Point=[x,-.078,0];
    pieces.rod(elbow,metal,elbow.at,wrist,.114,.069);
    oval(elbow,hide,wrist,[.074,.12,.064]);
    if(s===1)for(const d of [-1,1])pieces.rod(elbow,trim,[x+.07,.04,d*.031],[x+.09,-.347,d*.029],.024,.002);
    if(!look.mask)pieces.rod(neck,jaw,[.11*s,.91,-.142],[.054*s,.867,-.254],.05,.006);
    oval(neck,color(look.eyes),[.062*s,.993,-.201],[.035,.015,.013]);
  }
  const geo=pieces.finish(),mesh=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.19}));
  body.add(mesh);mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),1.83);
  return {body,mesh};
}
