import * as T from 'three';
import {Panels,block,type PilotLamp} from './Panels';
import {hold} from './yautjaHunter';
import {U} from './regionalLand';

/** The two V34 side elevations share a 200 x 80 world-unit envelope.
 * +Z points astern. The width, unseen top and underbody are adaptations
 * to fit the 4.385 m deck even at the 56-unit edge of the lane. */
export const speederSize={length:200*U,height:80*U,width:1.62};
type Point=[number,number,number];
const sides=[-1,1] as const;
const {sin,cos,PI}=Math;
const iron=0x594f47,unlit=0x171719,hide=0x362b25,plate=0x796f63,deep=0x393435,
  trim=0xc6a270,bronze=0x8c6942,green=0xc8ff8b;
const front=-speederSize.length/2,tail=-front;
const saddle=.316,leather=1.255,bar={x:.41,y:1.66,z:-.595},peg={x:.562,y:.665,z:-.012};
const poseHeight=leather+.078;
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
  p.add(block(.42,.151,.117).rotateX(-.52),unlit,0,1.557,-.677);
  for(let i=0;i<9;i++){
    const dx=(i-4)*.036;
    p.add(new T.BoxGeometry(.02,.042+(4-Math.abs(i-4))*.012,.013).rotateX(-.52),
      i<6?green:0xff9f42,dx,1.588,-.617,lamp(i<6?0:1));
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
      [.057,.536,.584,.369,.44],[.45,.435,.813,.6,.709],[.739,.42,.965,.689,.798],
      [1.42,.406,.963,.685,.803],[1.889,.366,.841,.607,.733],[tail-.01,.294,.343,.564,.632],
    ],.032);
    // Brass catches in the inset of the rear plate. The fasteners
    // are flush, preserving the width the rider needs on the viaduct.
    p.box(bronze,s*.794,.68,1.022,.028,.222,.474);
    p.box(unlit,s*.806,.68,1.022,.007,.13,.286);
    p.box(deep,s*.807,.682,1.022,.006,.078,.152);
    for(const bolt of [-.187,.187])for(const y of [.612,.748])
      p.add(new T.CylinderGeometry(.018,.018,.015,8).rotateZ(PI/2),unlit,s*.802,y,1.022+bolt);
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
    p.beam(bronze,[s*.186,1.329,-.547],[s*.248,bar.y,bar.z],.052);
    p.beam(trim,[s*.255,bar.y-.042,bar.z-.056],[s*.465,bar.y-.081,bar.z-.074],.023);
    p.box(deep,s*peg.x,peg.y-.127,peg.z-.076,.24,.055,.43);
    for(let i=0;i<5;i++)p.box(bronze,s*peg.x,peg.y-.097,peg.z+.066-i*.07,.188,.014,.025);
    // Four matched induction assemblies. Inactive inserts are dark glass.
    for(const z of [-1.144,1.119]){
      const x=s*.367;
      p.add(new T.CylinderGeometry(.359,.317,.227,20),deep,x,.294,z);
      for(let i=0;i<2;i++){
        const radius=.32-i*.062,y=.185-i*.095;
        p.add(new T.CylinderGeometry(radius,radius-.019,.048,20),green,x,y,z,lamp(0));
        p.add(new T.CylinderGeometry(radius+.004,radius-.051,.059,20),bronze,x,y-.051,z);
      }
      p.add(new T.CylinderGeometry(.205,.198,.018,20),green,x,.009,z,lamp(0));
    }
    // Paired aft ports and amber decelerators, independent circuits.
    p.add(new T.CylinderGeometry(.154,.187,.21,14).rotateX(PI/2),deep,s*.329,.532,2.025);
    p.add(new T.CylinderGeometry(.111,.126,.062,16).rotateX(PI/2),green,s*.329,.532,2.105,lamp(1));
    p.add(block(.198,.049,.048),0xff6138,s*.526,.625,1.995,lamp(2));
    p.add(block(.146,.037,.048),0xfbffd8,s*.314,.69,-1.998,lamp(0));
    p.add(new T.CylinderGeometry(.06,.06,.091,10),trim,s*.225,speederSize.height-.0455,bar.z);
  }
  p.box(bronze,0,.865,1.974,.69,.085,.372);
  const root=p.build('Hunter Speeder · V34',{metalness:.43,roughness:.48});
  return {root,level};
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
  g.position.set(0,.92,1.923);return g;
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
export type HoverSeat={body:T.Group;power:number;braking:boolean;turn:number};
export function leanOnBars(hunter:T.Group,seat:HoverSeat){
  const body=hunter.children[0],scale=hunter.scale.y,rig=seat.body;
  body.position.set(0,.965,0);
  const tilt=.49+.135*seat.power-(seat.braking?.063:0);
  body.rotation.set(-tilt,0,-.073*seat.turn);
  hunter.quaternion.copy(rig.quaternion);
  hunter.position.copy(rig.position).add(offset.set(0,poseHeight-.965*scale,saddle).applyQuaternion(rig.quaternion));
  invBody.copy(body.quaternion).invert();
  for(const s of sides){
    const arm=body.getObjectByName('shoulder'+s)!,fore=body.getObjectByName('elbow'+s)!;
    target.set(s*bar.x,bar.y-poseHeight,bar.z-saddle).multiplyScalar(1/scale).applyQuaternion(invBody);
    reach(arm,fore,.411,target,pole.set(s*.8,-1,.3));
    hold(hunter,s,true);
    const hip=body.getObjectByName('hip'+s)!,knee=body.getObjectByName('knee'+s)!,foot=body.getObjectByName('ankle'+s)!;
    target.set(s*peg.x,peg.y-poseHeight,peg.z-saddle).multiplyScalar(1/scale).applyQuaternion(invBody);
    reach(hip,knee,.44,target,pole.set(s*.77,.27,-1));
    foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(invBody);
  }
  for(const n of ['planet-neck','planet-visor']){
    const q=body.getObjectByName(n);
    if(q)q.rotation.set(tilt*.83,0,0);
  }
}
/** Preserve every on-foot animation, even those which only key the X
 * component of the elbows and knees. Run once before handing back control. */
export function releaseBars(hunter:T.Group){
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
