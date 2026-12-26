import * as T from 'three';
import {Panels} from './models';
import {seedOf} from './starCatalog';
export {portModel} from './stationPort';
import {fleetShip,type FleetId} from './yautjaFleet';
import type {StarContact} from './starTraffic';

const bronze=0x9a6038,metal=0x67788b,dark=0x263645,ivory=0xc6c0ab,ice=0x68f9fc;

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
