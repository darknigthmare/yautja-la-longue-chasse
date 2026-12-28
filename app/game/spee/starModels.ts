import * as T from 'three';
import {seedOf} from './starCatalog';
export {portModel} from './stationPort';
import {fleetShip,tugShip,type FleetId} from './yautjaFleet';
import type {StarContact} from './starTraffic';

const ice=0x68f9fc;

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
  const root=tugShip();
  const lamp=new T.Mesh(new T.SphereGeometry(.42,8,5),new T.MeshBasicMaterial({color:ice}));
  lamp.position.set(0,4.7,1);
  root.add(lamp);
  return {root,lamp};
}
