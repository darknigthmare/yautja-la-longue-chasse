import type {BeastRig,Build} from './TrailAnatomy';
import {hydra} from './TrailHydra';
import {shell} from './TrailShell';
import {guardian} from './TrailGuardian';
import {hive} from './TrailHive';
import {swimmer,surveyDrone} from './TrailSwimmers';

const ray=(b:Build)=>swimmer(b,b.name);
const patterns=new Map<string,(b:Build)=>BeastRig>([
  ['swamp-hydra',hydra],['desert-sandmaw',b=>shell(b,false)],['ocean-leviathan',b=>shell(b,true)],
  ['fungal-hivemind',hive],['ruins-ancient-guardian',guardian],
  ['deep-lantern',ray],['storm-eel',ray],['wavefin',ray],['hunter-manta',ray],['razor-shark',ray],
  ['jungle-smuggler-drone',surveyDrone],['excavation-drone',surveyDrone],['sentinel-drone',surveyDrone]
]);
export const hasForm=(id:string)=>patterns.has(id);
export function distinctForm(id:string,build:Build){
  const rig=patterns.get(id)?.({...build,name:id});
  if(rig)rig.mesh.name=build.name;
  return rig;
}
/** Only immutable mesh buffers cross the worker boundary. The fresh
 * joint graph is cheap to fit and belongs to a single live animal. */
export function skinFor(id:string,detail:number){
  const rig=distinctForm(id,{name:id,w:1,h:1,detail});
  if(!rig)return [];
  const {mesh}=rig;
  mesh.skeleton.dispose();mesh.material.dispose();
  return [mesh.geometry];
}
