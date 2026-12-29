import type {EarthFieldContract,EarthFieldGoal,EarthFieldPoint} from '../systems/earthFieldContracts';
import type {FieldScene} from './earthCast';
import type {DutyRecord} from './earthLedger';
import {facility} from './earthPath';
import {dutyPoint,type Chart} from './earthTraverse';
import {inverseGeo,type LatLon} from './planetGeodesy';

const atlas={
  cable:'rope corde harnais treuil echelle pont abattage',
  supply:'crates chargement objets appat maintenance machine composant warehouse city-supply',
  floatplane:'seaplane surrender',
  skiff:'boat-one boat-two boat-three boat fishermen poissons gate-water pecheurs',
  lorry:'tete escorte exploitation truck passagers',
  shelter:'hut toits roofs reserve camp surveillance cale coque abri bivouac refuge tour village passerelle',
  camera:'cameras camera veille watch rondes-privees orientation ronde ecoute',
  relay:'relay relais radios-a relais-ouest signal',
  monitor:'robots serveur server relais-est radios-b ecoute devis relais-dome autonomie coupure deverrouillage',
  fieldbook:'dossier report patient invitation journal preuve-du-fjord copies trace-strand gage',
  hive:'resine reine oeufs cocons nettoyage',
  embers:'feu ignition chaleur chaleur-appat chaleur-machine warmth vapeur suie',
  stone:'marque gravures baobab prise-arrete declaration cartographie visiere',
  trap:'pieges fosses piege garde-manger galeries',
  pool:'water circle roll eddy fitzroy ripples caimans caiman-wake mise-en-eau courant air passage-noye gue',
  stand:'proteger porte tournee tourelle emplacement lair lodge falaise',
  brush:'tracks pride challenge trace arbres ombre pattes chasse-observee empreintes seuil-empreintes appui branche branch griffes',
  trace:'approche trace-feuilles piste contre-piste souffle sable trace-renegat neige flanc-ouest flanc-est',
  drone:'drones trouee-scan camouflage',
};
export type CampProp=keyof typeof atlas|'bars'|'locker'|'table'|'door'|'glass'|'cache'|'bones'|'standpipe'|'straps';
const byId=new Map<string,CampProp>();
for(const [k,text] of Object.entries(atlas))for(const id of text.split(' '))byId.set(id,k as CampProp);
export type ObjectSite={id:string;kind:CampProp;at:LatLon;heading:number;tag:string;keep:number};
type Sites=ObjectSite[];
const first:Record<string,CampProp>={
  '01A':'lorry','01C':'drone','02B':'skiff','03C':'supply','04A':'cable','04C':'camera',
  '05A':'shelter','05B':'pool','05C':'camera','06A':'trap','06C':'shelter','07A':'relay','07C':'monitor',
  '08A':'cable','08C':'trap','09A':'cable','09B':'embers','10A':'shelter','10C':'fieldbook',
  '11A':'shelter','11C':'supply','12A':'lorry','12B':'lorry','12C':'drone','13A':'shelter','13C':'camera',
  '14A':'cable','14B':'supply','14C':'relay','15A':'shelter','15C':'pool','16A':'relay','16C':'monitor',
  '17A':'trap','17C':'fieldbook','18A':'embers','18B':'trap','18C':'supply',
};
export function motif(c:EarthFieldContract,g:EarthFieldGoal):CampProp{
  if(g.heatSource==='brasero')return 'embers';
  if(g.id==='trail')return first[c.hunt!.sourceId.slice(-3)]??'trace';
  if(g.id==='engage'&&c.hunt?.sourceId==='T-CT-04A')return 'floatplane';
  if(g.id==='fallen')return 'bones';
  if(g.id==='trophees')return 'standpipe';
  return byId.get(g.id)??(g.contact?'trace':c.hunt||c.id.endsWith('B')?'brush':'cache');
}
/** A pair of slender clearances, one on either side of the travelled line.
 * Long articles are set parallel to the trail, on the outside of its lanes. */
function place(g:Chart,point:EarthFieldPoint,i:number,kind:CampProp,tag:string):ObjectSite{
  const side=point.lane===0?-1:point.lane===2?1:i%2?-1:1;
  let right=1.46,along=-1.07,keep=.78;
  if(['floatplane','skiff','shelter','lorry','stand'].includes(kind)){
    right=(side===1?2-point.lane:point.lane)*5+(kind==='floatplane'?5.72:2.60);
    keep=kind==='floatplane'?1.09:1.41;
    along=1.37;
  }else if(['brush','trace','trap','pool','drone','bones','standpipe'].includes(kind)){
    keep=0;right=.67;along=.38;
  }else if(['cable','camera','relay'].includes(kind))keep=.56;
  return {id:i+'/'+tag,kind,tag,at:dutyPoint(g,point,along,right*side),heading:g.heading+(side<0?Math.PI:0),keep};
}
export function equipment(site:FieldScene,r:DutyRecord){
  const list:Sites=[];
  const {c,g,op}=site;
  if(op){
    const mount=(id:string,kind:CampProp,room:Parameters<typeof facility>[2],x:number,z:number,turn:number,keep=.78)=>{
      list.push({id,kind,tag:id,at:facility(g,r,room,x,z),heading:g.heading+turn,keep});
    };
    mount('glass','glass','cell',-2,0,Math.PI);
    mount('cuffs','straps','cell',-.67,-1.34,.1,.42);
    mount('guard','camera','passage',-1.6,-1.67,.88);
    for(const [i,name] of ['mask','gauntlet','arsenal'].entries())mount(name,'locker','lockers',-1.96,(i-1)*1.02,0);
    for(const s of [-1,1])mount(s<0?'fauna':'hunter','bars','lab',1.45,s*1.52,Math.PI,1.19);
    mount('switch','monitor','control',.21,1.61,Math.PI/2);
    mount('lock','door','roof',-2,0,0,0);
    mount('roof','standpipe','roof',1.3,1.3,Math.PI,0);
    return list;
  }
  c.goals.forEach((goal,i)=>{
    const kind=motif(c,goal);
    if(goal.id==='surrender')return; // Carver has just put down his rifle at the same plane.
    list.push(place(g,goal.at,i,kind,goal.id));
  });
  return list;
}
export function fieldClearance(items:Sites,p:LatLon){
  for(const item of items){
    if(item.keep&&inverseGeo(item.at,p).metres<item.keep)return {tree:item.at,keep:item.keep};
  }
}
