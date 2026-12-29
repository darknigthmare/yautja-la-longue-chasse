import type {ShipPart} from './starDamage';
import type {ShipLife} from './shipLife';

type Point=[number,number,number];
type Panel={part:ShipPart;name:string;site:Point;axis:Point};
/** Attachment points and local normals of the service panels measured
 * on the carrier's own triangles in the frame of the dorsal winch. */
export const panels:readonly Panel[]=[
  {part:'keel',name:'Quille · poussée centrale',site:[0,-139.4,19],axis:[0,-1,0]},
  {part:'shield',name:'Poupe · bouclier',site:[0,-30.726,80.642],axis:[0,.95448,.29828]},
  {part:'eyes',name:'Proue · optique',site:[-.005,-57.041,-129.659],axis:[.00397,-.29881,-.9543]},
  {part:'gunPort',name:'Aile bâbord · canon',site:[-164.284,-60.458,-74.78],axis:[.23657,.95423,-.18296]},
  {part:'gunStarboard',name:'Aile tribord · canon',site:[164.284,-60.458,-74.78],axis:[-.23657,.95423,-.18296]},
  {part:'port',name:'Nacelle bâbord · poussée',site:[-246,-110.29,-31],axis:[0,-1,0]},
  {part:'starboard',name:'Nacelle tribord · poussée',site:[246,-110.29,-31],axis:[0,-1,0]},
];
export const panelChecked=(h:ShipLife,i:number)=>!!((h.panels??0)&(1<<i));
