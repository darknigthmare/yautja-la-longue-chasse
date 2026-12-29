import * as T from 'three';
import {Panels,block,type PilotLamp} from './Panels';
import {hold} from './yautjaHunter';

/** Modeles_50 #6, Yautja_Mobilite_Gameplay_20261108. The 200 × 80
 * frame of the V34 profile includes margins and is shared by other bikes.
 * Preserve its curves in drawing space and register them once in metres.
 * The skeleton, cargo and thrust vectors all use the unscaled root. */
export const speederSize={length:4.8,height:1,width:1.7} as const;
const sx=speederSize.width/1.62,sy=speederSize.height/1.84,sz=speederSize.length/4.6;
export const sockets={
  hip:{y:1.255*sy+.087,z:.316*sz},
  grip:{x:.438,y:.921,z:-.882},
  boot:{x:.687,y:.475,z:.693},
  lift:{x:.367*sx,front:-1.144*sz,back:1.119*sz},
  thrust:{x:.329*sx,y:.532*sy,z:2.137*sz},
} as const;
type Point=[number,number,number];
const sides=[-1,1] as const;
const {sin,cos,PI}=Math;
const iron=0x594f47,unlit=0x171719,hide=0x362b25,plate=0x796f63,deep=0x393435,
  trim=0xc6a270,bronze=0x8c6942,green=0xc8ff8b;
const front=-2.3,tail=-front;
const saddle=.316,leather=1.255;
const drawing=({x,y,z}:T.Vector3Like)=>({x:x/sx,y:y/sy,z:z/sz});
const bar=drawing(sockets.grip),peg=drawing(sockets.boot);
type Profile=[z:number,y:number,width:number,depth:number];
function bladder(p:Panels,color:number,x:number,n:number,form:Profile[]){
  p.loft(color,form.map(([z,y,r,h])=>Array.from({length:n},(_,i):Point=>{
    const a=2*PI*i/n;
    return [x+r*cos(a),y+h*sin(a),z];
  })));
}
function lip(p:Panels,color:number,line:Point[],w:number){
  for(let i=1;i<line.length;i++)p.beam(color,line[i-1],line[i],w);
}
function shield(p:Panels,side:number,color:number,rows:[number,number,number,number,number][],w=.025){
  // Separate folded, edged panels whose ridges catch a low sun.
  const seq=rows.map(([z,l,h,x,o]):Point[]=>{
    const mid=.5*(l+h),x0=side*x,x1=side*o;
    const ring:Point[]=[[x0,l,z],[x1,mid,z],[x0,h,z],[x0-side*.073,mid,z]];
    return side===1?ring:ring.reverse();
  });
  p.loft(color,seq);
  for(const i of [1,2])lip(p,i===1?bronze:trim,rows.map(([z,l,h,x]):Point=>[x*side,i===1?l:h,z]),w);
}
export function speederBody(){
  const p=new Panels(),level=new T.Vector4();
  const lamp=(index:number):PilotLamp=>({level,index});
  bladder(p,deep,0,12,[[-2.15,.398,.073,.06],[-1.72,.57,.45,.28],[-1.12,.66,.566,.41],
    [-.39,.675,.47,.51],[.9,.61,.41,.42],[1.68,.64,.572,.38],[2.074,.44,.319,.142]]);
  // Vented belly, dorsal housing, padded saddle and its raised buttress.
  bladder(p,iron,0,12,[[-1.3,.27,.39,.18],[-.7,.215,.49,.178],[.78,.238,.48,.21],[1.36,.32,.475,.17]]);
  bladder(p,plate,0,16,[[front,.351,.015,.022],[-2.012,.714,.343,.285],[-1.73,.938,.485,.36],
    [-1.22,1.05,.505,.435],[-.827,1.068,.495,.39],[-.45,1.148,.374,.26],[-.166,1.17,.23,.087]]);
  bladder(p,bronze,0,10,[[-.56,1.18,.18,.1],[-.28,1.145,.314,.087],[.62,1.114,.315,.12],
    [1.104,1.26,.509,.182],[1.64,1.105,.438,.116],[1.89,.996,.194,.082]]);
  bladder(p,hide,0,16,[[-.3,1.236,.21,.062],[-.147,1.248,.242,.112],[.055,1.18,.255,.077],
    [saddle,1.145,.285,leather-1.145],[.617,1.177,.29,.118],[.792,1.282,.343,.158],
    [.922,1.405,.349,.116],[1.096,1.363,.33,.079]]);
  bladder(p,unlit,0,12,[[-1.7,1.229,.21,.055],[-1.248,1.466,.285,.062],[-.82,1.434,.225,.043]]);
  p.beam(bronze,[0,1.24,-.807],[0,bar.y,bar.z],.14);
  p.beam(iron,[-.551,bar.y,bar.z],[.551,bar.y,bar.z],.062);
  p.add(block(.42,.232,.117).rotateX(-.63),unlit,0,1.626,bar.z-.028);
  for(let i=0;i<9;i++){
    const dx=(i-4)*.036;
    p.add(new T.BoxGeometry(.02,.042+(4-Math.abs(i-4))*.012,.013).rotateX(-.52),
      i<6?green:0xff9f42,dx,1.701,bar.z+.047,lamp(i<6?0:1));
  }
  for(const s of sides){
    // Gilt visor, cowl ridge and three open throat slots.
    lip(p,trim,[[s*.012,.371,-2.277],[s*.23,.865,-2.05],[s*.34,1.224,-1.769],
      [s*.309,1.402,-1.452],[s*.22,1.488,-1.194],[s*.181,1.461,-.826]],.034);
    shield(p,s,plate,[
      [-2.235,.369,.412,.092,.102],[-1.956,.564,.901,.344,.377],
      [-1.664,.715,1.215,.415,.527],[-1.48,.736,1.336,.43,.564],
      [-1.183,.819,1.407,.436,.58],[-.745,1.056,1.35,.431,.512],[-.579,1.184,1.269,.43,.468],
    ],.033);
    for(let i=0;i<3;i++){
      const y=1.056+i*.096;
      p.beam(unlit,[s*.445,y,-.747],[s*.376,y+.043,-.313],.052);
      p.beam(bronze,[s*.46,y-.033,-.754],[s*.378,y+.005,-.322],.019);
    }
    // Pointed lower guard and the long aft fairing with a recessed latch.
    shield(p,s,iron,[
      [-2.11,.303,.374,.28,.32],[-1.84,.266,.542,.519,.567],[-1.12,.375,.764,.62,.709],
      [-.73,.404,.835,.66,.738],[-.489,.425,.756,.537,.58],[-.318,.492,.567,.345,.39],
    ],.029);
    shield(p,s,plate,[
      [.057,.536,.584,.369,.44],[.45,.435,.668,.431,.476],[.816,.42,.699,.46,.5],[1.062,.422,.941,.675,.798],
      [1.42,.406,.963,.685,.803],[1.889,.366,.841,.607,.733],[tail-.01,.294,.343,.564,.632],
    ],.032);
    // Brass catches in the inset of the rear plate. The fasteners
    // are flush, preserving the width the rider needs on the viaduct.
    p.box(bronze,s*.794,.68,1.334,.028,.222,.474);
    p.box(unlit,s*.806,.68,1.334,.007,.13,.286);
    p.box(deep,s*.807,.682,1.334,.006,.078,.152);
    for(const bolt of [-.187,.187])for(const y of [.612,.748])
      p.add(new T.CylinderGeometry(.018,.018,.015,6).rotateZ(PI/2),unlit,s*.802,y,1.334+bolt);
    for(const z of [-.651]){
      const x=s*.713;
      p.add(new T.CylinderGeometry(.102,.102,.031,16).rotateZ(PI/2),trim,x,.63,z);
      p.add(new T.CylinderGeometry(.072,.072,.036,10).rotateZ(PI/2),unlit,x+s*.009,.63,z);
      p.add(new T.CylinderGeometry(.039,.039,.037,6).rotateZ(PI/2),bronze,x+s*.015,.63,z);
    }
    // Swept fins carry the bounding edge of the port and starboard plates.
    shield(p,s,iron,[[1.097,.882,.991,.448,.514],[1.387,.928,1.201,.484,.544],
      [1.723,1.11,1.458,.504,.575],[1.786,1.207,1.463,.543,.594],[2.01,1.423,1.462,.548,.563]],.042);
    for(let i=0;i<3;i++){
      p.add(block(.085,.163,.044).rotateX(.45),unlit,s*.457,.203,.096+i*.13);
      p.add(block(.167,.051,.041).rotateY(-s*.23),trim,s*.319,1.431-i*.056,1.122+i*.119);
    }
    p.add(new T.CylinderGeometry(.046,.046,.262,12).rotateZ(PI/2),hide,s*bar.x,bar.y,bar.z);
    for(const x of [.25,.545])p.add(new T.CylinderGeometry(.06,.06,.033,12).rotateZ(PI/2),trim,s*x,bar.y,bar.z);
    p.beam(bronze,[s*.186,1.329,-.693],[s*.248,bar.y,bar.z],.052);
    p.beam(trim,[s*.255,bar.y-.042,bar.z-.056],[s*.465,bar.y-.081,bar.z-.074],.023);
    p.beam(bronze,[s*.422,.592,.674],[s*peg.x,peg.y-.183,peg.z],.096);
    p.box(deep,s*peg.x,peg.y-.181,peg.z-.076,.24,.069,.43);
    for(let i=0;i<5;i++)p.add(new T.BoxGeometry(.188,.014,.025),bronze,s*peg.x,peg.y-.14,peg.z+.066-i*.07);
    // Four matched induction assemblies. Inactive inserts are dark glass.
    for(const z of [-1.144,1.119]){
      const x=s*.367;
      p.add(new T.CylinderGeometry(.359,.317,.227,16),deep,x,.294,z);
      for(let i=0;i<2;i++){
        const radius=.32-i*.062,y=.185-i*.095;
        p.add(new T.CylinderGeometry(radius,radius-.019,.048,16,1,true),green,x,y,z,lamp(0));
        p.add(new T.CylinderGeometry(radius+.004,radius-.051,.059,16),bronze,x,y-.051,z);
      }
      p.add(new T.CylinderGeometry(.205,.198,.018,16),green,x,.009,z,lamp(0));
    }
    // Paired aft ports and amber decelerators, independent circuits.
    p.add(new T.CylinderGeometry(.154,.187,.21,14).rotateX(PI/2),deep,s*.329,.532,2.025);
    p.add(new T.CylinderGeometry(.111,.126,.062,16).rotateX(PI/2),green,s*.329,.532,2.105,lamp(1));
    p.add(block(.198,.049,.048),0xff6138,s*.526,.625,1.995,lamp(2));
    p.add(block(.146,.037,.048),0xfbffd8,s*.314,.69,-1.998,lamp(0));
    // Recessed red tracking lenses under the forward brass edge.
    for(const z of [-1.905,-1.783]){
      const x=s*(z< -1.8?.366:.438),y=z< -1.8?.878:1.032;
      p.add(new T.CylinderGeometry(.062,.062,.047,12).rotateX(1.1).rotateY(-s*.44),unlit,x,y,z);
      p.add(new T.SphereGeometry(.041,8,5),0xf32916,x+s*.016,y+.016,z-.019,lamp(0));
    }
    p.add(new T.CylinderGeometry(.06,.06,.091,10),trim,s*.225,1.84-.0455,bar.z);
  }
  p.box(bronze,0,.865,1.974,.69,.085,.372);
  const root=p.build('Hunter Speeder · V34',{metalness:.43,roughness:.48});
  for(const m of root.children as T.Mesh[])m.geometry.scale(sx,sy,sz);
  // Pair of folding gravity arms. Their entire sweep remains inside the
  // 1.70 m envelope, including the pilot's maximum offset on the bridge.
  const arms=sides.map(side=>{
    const f=new Panels();
    f.add(new T.CylinderGeometry(.101,.096,.128,10),bronze,0,0,0);
    f.add(new T.CylinderGeometry(.056,.056,.145,8),deep,0,0,0);
    f.shell(iron,[[-.844,0,.026,.008,.008],[-.733,0,0,.063,.052],[-.356,0,0,.082,.084],
      [-.085,0,0,.077,.068],[.028,0,0,.047,.049]]);
    f.beam(trim,[side*.063,.027,-.719],[side*.068,.031,-.072],.024);
    f.add(new T.BoxGeometry(.047,.021,.394),green,0,-.069,-.378);
    const m=f.build('bras').children[0] as T.Mesh;
    m.name='gravity-arm'+side;m.position.set(side*.564,.286,-1.352);
    root.add(m);
    return m;
  });
  const deploy=(v:number)=>{
    const ratio=T.MathUtils.clamp(v,0,1);
    for(let i=0;i<2;i++)arms[i].rotation.set(-.018-.052*ratio,sides[i]*(.264-.529*ratio),0,'YXZ');
  };
  deploy(0);
  return {root,level,deploy};
}

export function cargoCase(kind:'sensor'|'record'){
  const p=new Panels(),light=kind==='sensor'?0xbdf9dc:0xf8c17a;
  p.box(deep,0,.219,0,.684,.438,.419);
  for(const x of [-.26,.26])p.box(bronze,x,.22,0,.061,.461,.447);
  for(const y of [.04,.399])p.box(iron,0,y,0,.721,.055,.451);
  p.box(trim,0,.218,.221,.199,.128,.021);
  p.box(light,0,.217,.234,.118,.049,.012,true);
  if(kind==='sensor'){
    for(let i=0;i<3;i++)p.add(new T.CylinderGeometry(.068,.068,.135,12),bronze,(i-1)*.157,.458,0);
  }else{
    p.box(hide,0,.451,0,.328,.085,.234);
    p.beam(light,[-.16,.104,.227],[.16,.336,.227],.018,true);
  }
  const g=p.build(kind==='sensor'?'Capteur de crue':'Relevé scellé');
  g.position.set(0,.9075*sy,1.96*sz);return g;
}

const down=new T.Vector3(0,-1,0),target=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3(),
  second=new T.Vector3(),hinge=new T.Vector3(),invBody=new T.Quaternion(),offset=new T.Vector3();
/** Two rigid segments. Project the requested bend away from the segment
 * axis. Even on the smallest silhouette the handle cannot stretch a bone. */
function reach(a:T.Object3D,b:T.Object3D,length:number,to:T.Vector3,bend:T.Vector3){
  axis.copy(to).sub(a.position);
  const u=b.position.length(),d=T.MathUtils.clamp(axis.length(),Math.abs(length-u)+1e-5,u+length-1e-5);
  axis.normalize();
  const along=(u*u+d*d-length*length)/(2*d);
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  hinge.copy(axis).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-along*along)));
  second.copy(axis).multiplyScalar(d).sub(hinge).normalize();
  a.quaternion.setFromUnitVectors(down,hinge.normalize());
  b.quaternion.copy(a.quaternion).invert().multiply(offsetRotation.setFromUnitVectors(down,second));
}
const offsetRotation=new T.Quaternion();
/** Extra chassis share the same two-bone solver and physical hunter. */
export type DriverPose={
  hip:{y:number;z:number};grip:T.Vector3Like;boot:T.Vector3Like;
  tilt:number;eye:{y:number;z:number};follow:number;
};
export type HoverSeat={body:T.Group;power:number;braking:boolean;turn:number;pose?:DriverPose};
export function leanOnBars(hunter:T.Group,seat:HoverSeat){
  const body=hunter.children[0],scale=hunter.scale.y,rig=seat.body;
  body.position.set(0,.965,0);
  const tilt=(seat.pose?.tilt??1.112)+.112*seat.power-(seat.braking?.071:0);
  const {hip:{y:poseHeight,z:saddle},grip:bar,boot:peg}=seat.pose??sockets;
  body.rotation.set(-tilt,0,-.073*seat.turn);
  hunter.quaternion.copy(rig.quaternion);
  hunter.position.copy(rig.position).add(offset.set(0,poseHeight-.965*scale,saddle).applyQuaternion(rig.quaternion));
  invBody.copy(body.quaternion).invert();
  for(const s of sides){
    const arm=body.getObjectByName('shoulder'+s)!,fore=body.getObjectByName('elbow'+s)!;
    target.set(s*bar.x,bar.y-poseHeight,bar.z-saddle).multiplyScalar(1/scale).applyQuaternion(invBody);
    reach(arm,fore,.411,target,pole.set(s*1.35,-.67,.43).applyQuaternion(invBody));
    hold(hunter,s,true);
    const hip=body.getObjectByName('hip'+s)!,knee=body.getObjectByName('knee'+s)!,foot=body.getObjectByName('ankle'+s)!;
    target.set(s*peg.x,peg.y-poseHeight,peg.z-saddle).multiplyScalar(1/scale).applyQuaternion(invBody);
    reach(hip,knee,.44,target,pole.set(s*.93,-.62,-1.48).applyQuaternion(invBody));
    foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(invBody);
  }
  for(const n of ['planet-neck','planet-visor']){
    const q=body.getObjectByName(n);
    if(q)q.rotation.set(tilt*.907,0,0);
  }
}
/** Preserve every on-foot animation, even those which only key the X
 * component of the elbows and knees. Run once before handing back control. */
export function releaseBars(hunter:T.Group){
  for(const n of ['planet-neck','planet-visor'])hunter.children[0].getObjectByName(n)?.rotation.set(0,0,0);
  for(const s of sides){
    hold(hunter,s,false);
    for(const n of ['hip','knee','ankle','shoulder','elbow'])
      hunter.children[0].getObjectByName(n+s)!.rotation.set(0,0,0,'XYZ');
  }
}

/** First-person pilots see their own bracers, replacement hands and
 * claws on the bars. Do not copy meshes or mutate the outfit registry. */
export function gripsOnly(hunter:T.Group,seat:HoverSeat){
  leanOnBars(hunter,seat);
  const hidden:T.Object3D[]=[];
  const keep=(node:T.Object3D,names:string[])=>{
    for(const n of node.children)if(n.visible&&!names.includes(n.name)){hidden.push(n);n.visible=false;}
  };
  keep(hunter,['scout']);
  keep(hunter.children[0],['shoulder-1','shoulder1']);
  for(const s of sides)keep(hunter.getObjectByName('shoulder'+s)!,['elbow'+s]);
  hunter.visible=true;
  return ()=>{
    hunter.visible=false;
    for(const n of hidden)n.visible=true;
  };
}
