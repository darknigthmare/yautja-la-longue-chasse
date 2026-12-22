import * as T from 'three';
import {Panels} from './models';
import {seedOf} from './starCatalog';
import {fleetShip,type FleetId} from './yautjaFleet';
import type {StarContact} from './starTraffic';

const bronze=0x9a6038,metal=0x67788b,dark=0x263645,ivory=0xc6c0ab,ice=0x68f9fc,amber=0xffa646;

// An axial berth, eight articulated freight booms and a rotating inhabited
// wheel. Frame, drum and lamps are separate draw batches. All sizes in metres.
export function portModel(id:string){
  const n=seedOf(id),b=new Panels(),drum=new Panels();
  const rim=[0x57f9eb,0xe29d55,0x829aff][n%3];
  b.shell(metal,[[-132,0,0,26,26],[-99,0,0,64,64],[-65,0,0,65,65],[-40,0,0,42,42],
    [54,0,0,42,42],[80,0,0,55,55],[114,0,0,48,48],[134,0,0,22,22]]);
  for(const z of [-96,-66,66,103,127]){
    b.add(new T.TorusGeometry(z>114?29:54,5,6,36),bronze,0,0,z);
    b.add(new T.TorusGeometry(z>114?28:56,1.8,5,36),ice,0,0,z+4,true);
  }
  for(const r of [157,179,196]){
    drum.add(new T.TorusGeometry(r,r===179?15:6,8,72),r===179?metal:bronze,0,0,0);
    drum.add(new T.TorusGeometry(r+1,1.4,5,72),rim,0,0,r===179?15:6,true);
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,x=Math.cos(a),y=Math.sin(a);
    const radial=(r:number,z:number):[number,number,number]=>[x*r,y*r,z];
    const pod=(p:Panels,r:number,z:number,l:number,w:number,d:number,color:number,lit=false)=>
      p.add(new T.BoxGeometry(l,w,d).rotateZ(a),color,...radial(r,z),lit);
    pod(drum,178,0,30,16,43,i%3?dark:ivory);
    for(let j=0;j<3;j++)pod(drum,170+j*7,22,3,13,1,i%5?rim:amber,true);
    if(i%4)continue;
    drum.beam(dark,radial(33,14),radial(165,0),12);
    drum.beam(metal,radial(42,-25),radial(165,-4),6);
    drum.beam(bronze,radial(66,13),radial(161,9),4);
    pod(drum,91,15,54,4,3,rim,true);
    pod(drum,134,0,24,17,32,ivory);
    if(i%8)continue;
    b.beam(steelTint(i),radial(34,-76),radial(213,-75),12);
    b.beam(bronze,radial(42,-52),radial(195,-78),5);
    pod(b,223,-72,32,30,70,dark);
    pod(b,225,-34,28,21,6,ivory);
    pod(b,223,-30,17,9,3,amber,true);
    for(const side of [-1,1]){
      const arm=a+side*.061;
      const panel=new T.BoxGeometry(51,19,4).rotateZ(arm);
      b.add(panel,0x203b5b,261*Math.cos(arm),261*Math.sin(arm),-77);
      for(let j=0;j<5;j++)b.add(new T.BoxGeometry(1,19,5).rotateZ(arm),metal,
        (239+j*10)*Math.cos(arm),(239+j*10)*Math.sin(arm),-77);
    }
    b.beam(metal,radial(42,72),radial(91,150),8);
    b.beam(bronze,radial(53,78),radial(113,131),5);
    pod(b,91,157,8,9,12,ice,true);
    pod(b,80,127,7,8,21,ivory);
  }
  const root=b.build(id),wheel=drum.build('orbital-drum');
  const lamps=new T.Mesh(new T.TorusGeometry(40,1.8,6,40),new T.MeshBasicMaterial({color:ice}));
  lamps.position.z=140;
  root.add(wheel,lamps);
  return {root,wheel,lamps};
}
function steelTint(i:number){return i%3?metal:ivory;}

const scouts=['conque','carene','reserve','argent','ecu'] as const;
/** The film ship behind each registered echo. A tug has no known model: it keeps its own. */
export const contactShip=(ship:Pick<StarContact,'id'|'role'>):FleetId|null=>
  ship.role==='tug'?null:ship.role==='carrier'?'mere':ship.role==='raider'?'harponneur':scouts[seedOf(ship.id)%scouts.length];
/** Metres per unit of a model: a scout is drawn at its own 33 m. */
export const fleetScale=(id:FleetId)=>id==='mere'?2.9:1;
/** Pods that a mother ship lets fall towards the world, one after the other. */
export const PODS=3;
export function contactModel(ship:StarContact):{root:T.Object3D;lamp:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>;pods?:T.Object3D[]}{
  const id=contactShip(ship);
  if(id){
    const {root}=fleetShip(id),lamp=new T.Mesh(new T.SphereGeometry(.42,8,5),new T.MeshBasicMaterial({color:ice}));
    root.scale.setScalar(fleetScale(id));
    lamp.position.y=new T.Box3().setFromObject(root,true).max.y/fleetScale(id)+.3;root.add(lamp);
    const pod=id==='mere'?fleetShip('capsule').root:undefined;
    return {root,lamp,pods:pod&&Array.from({length:PODS},(_,i)=>i?pod.clone():pod)};
  }
  const b=new Panels(),beam=ice;
  b.shell(bronze,[[-22,0,-1,1.1,.9],[-14,0,0,4.2,2],[-2,0,0,6,3.8],
    [9,0,0,5,3],[14,0,0,3.3,2]]);
  b.shell(dark,[[-15,0,1.7,1,.6],[-8,0,3,2.8,1.6],[3,0,3,3.4,1.8],[5,0,2,2,.7]]);
  b.beam(beam,[-1.85,3.6,-10],[1.85,3.6,-10],.7,true);
  for(const side of [-1,1]){
    const x=side*5;
    b.beam(bronze,[3*side,0,-9],[x,.6,6],2.5);
    b.beam(metal,[3*side,0,4],[x,.6,7],3.7);
    b.shell(dark,[[-8,x,.3,.4,.4],[4,x,.6,2.4,2.2],[11,x,1,1.8,1.7]]);
    b.box(beam,x,1,11,2.8,1.8,1,true);
    b.beam(beam,[3*side,0,-12],[4.4*side,.6,-5],.45,true);
    b.box(ivory,side*5,-3,.5,4,4,13);
  }
  const root=b.build(ship.id);
  root.scale.setScalar(.64);
  const lamp=new T.Mesh(new T.SphereGeometry(.9,8,5),new T.MeshBasicMaterial({color:ice}));
  lamp.position.set(0,5,1);
  root.add(lamp);
  return {root,lamp};
}
