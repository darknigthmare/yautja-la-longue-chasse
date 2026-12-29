import * as T from 'three';
import {Panels} from './Panels';
import {METRE} from './civicDoors';
import {roomLayout} from './civicFixtures';
import {furnitureHeight} from './civicStone';
import type {HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';
import type {tableFor} from './civicHospitality';
import type {Chamber} from './civicWalk';

const smooth=(a:number,b:number,t:number)=>{
  const f=Math.min(1,Math.max(0,(t-a)/(b-a)));return f*f*(3-2*f);
};
const edge=(v:number,a:number,b:number)=>Math.max(a+.124,Math.min(v,b-.124));
type Table=NonNullable<ReturnType<typeof tableFor>>;

/** The anchor in V77 is the front support of a real table. Draw the vessel
 * on the nearest free corner, always on the upper surface. */
export function setting(room:Room,p:Chamber,site:Table){
  const desk=roomLayout(room).objects.find(v=>v.id===site.host.tableId)!;
  const x=edge(p.x,desk.left*METRE,desk.right*METRE),z=edge(p.z,desk.top*METRE,desk.bottom*METRE);
  const height=furnitureHeight(desk.kind);
  return {x,z,height,angle:Math.atan2(x-p.x,p.z-z),range:Math.hypot(x-p.x,z-p.z)};
}
type Setting=ReturnType<typeof setting>;
const grip=.159;
const bronze=0x9e5431,gold=0xd6ac60,dark=0x513524;
function chalice(){
  const m=new Panels();
  const rings=[
    [.059,0],[.061,.012],[.051,.019],[.049,.135],[.065,.169],[.069,.191],
    [.061,.191],[.059,.17],[.04,.133],[.04,.018],[.0001,.018],
  ];
  m.add(new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),24),bronze,0,0,0);
  for(const [r,y] of [[.06,.007],[.055,.019],[.052,.131],[.064,.178],[.066,.19]]){
    m.add(new T.TorusGeometry(r,.0038,6,36).rotateX(-Math.PI/2),gold,0,y,0);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
    m.beam(dark,[.05*x,.027,.05*z],[.05*x,.124,.05*z],.007);
    m.add(new T.OctahedronGeometry(.009),gold,x*.054,.073,z*.054);
  }
  for(const [y,d] of [[.011,.019],[.162,.166]])m.beam(bronze,[.05,d,0],[grip,y,0],.017);
  m.add(new T.CylinderGeometry(.015,.014,.161,12),dark,grip,.086,0);
  m.box(gold,grip,.16,0,.03,.021,.03);
  return m.build('Coupe de relève',{roughness:.43,metalness:.48});
}
/** Reuse the hunter's own grasp, including a reconstructed right arm.
 * The height of the palm is fixed to the handle through the entire turn. */
export function raiseCup(hunter:T.Group){
  const cup=chalice();
  const hand=hunter.getObjectByName('elbow1')!.getObjectByName('hand-grip')!.clone();
  const k=hunter.scale.x;
  hand.visible=true;hand.rotation.x=Math.PI*.5;hand.scale.setScalar(k);
  hand.position.set(grip+.039*k,.074,.40*k);
  const drink=new T.Mesh(new T.CylinderGeometry(.053,.046,.006,28),
    new T.MeshStandardMaterial({color:0x962d0f,emissive:0x441604,roughness:.14}));
  drink.position.y=.158;
  cup.add(hand,drink);
  const start=new T.Vector3(),mouth=new T.Vector3();
  return {cup,hand,pose(place:Setting,p:Chamber,rise:number,ms?:number){
    const t=(ms??0)/3000,lift=smooth(.03,.47,t)-smooth(.69,.975,t);
    const sip=smooth(.4,.55,t)-smooth(.62,.717,t);
    hand.visible=ms!==undefined;
    // The wrist appears from below as the camera reaches the table.
    const away=1-smooth(.03,.16,t)+smooth(.90,.99,t);
    hand.position.y=.074-.24*away;
    hand.position.z=.40*k+.29*away;
    drink.visible=t<.57;
    const dx=Math.sin(place.angle),dz=-Math.cos(place.angle);
    start.set(place.x,place.height+.005,place.z);
    const reach=.335-.108*sip;
    mouth.set(p.x+dx*reach-dz*.008,rise-.19+.042*sip,p.z+dz*reach+dx*.008);
    cup.position.copy(start).lerp(mouth,lift);cup.position.y+=.112*Math.sin(Math.PI*lift);
    cup.rotation.set(.74*sip,-place.angle,-.047*lift,'YXZ');
    // Keep the liquid horizontal before the rim reaches the mouth.
    drink.rotation.x=-.58*sip;drink.position.y=.158-.045*sip;
  }};
}
