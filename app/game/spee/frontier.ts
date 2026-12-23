import {AU} from './solar';
import type {StarSystem,StarNode} from './starCatalog';

// SPEE procedural space v1. The public 48-bit address encodes three
// 16-bit cells. Never derive the persistent ID from a generated label.
export const FRONTIER_SIZE=2**48;
export const LIGHT_YEAR=299792458*31557600;
export const EXAMPLE_ADDRESS='C0DE-2A7B-104F';
export const FRONTIER_VERSION='frontier-v1';
const SYSTEM=/^sys-[0-9a-f]{12}$/;
const BODY=/^(sys-[0-9a-f]{12})-b([0-9]{2})$/;
export function isFrontier(id:unknown):boolean{
  return typeof id==='string'&&id.length===16&&SYSTEM.test(id);
}
export function frontierOwner(id:unknown){
  if(typeof id!=='string'||id.length!==20)return;
  return BODY.exec(id)?.[1];
}
export function frontierId(text:string){
  if(typeof text!=='string'||text.length>32)return null;
  const raw=text.trim().toLowerCase();
  if(isFrontier(raw))return raw;
  if(!/^(?:[0-9a-f]{12}|[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4})$/.test(raw))return null;
  return 'sys-'+raw.replaceAll('-','');
}
export function frontierAddress(text:string){
  const id=frontierId(text);
  return id?[id.slice(4,8),id.slice(8,12),id.slice(12)].join('-').toUpperCase():null;
}
export function nextAddress(text:string){
  const n=Number.parseInt((frontierId(text)??frontierId(EXAMPLE_ADDRESS)!).slice(4),16);
  // Odd stride, full 2^48 cycle. Inputs and sums fit exactly in a JS number.
  return frontierAddress(((n+0x9e3779b97f4b)%FRONTIER_SIZE).toString(16).padStart(12,'0'))!;
}
function generator(id:string){
  const hi=Number.parseInt(id.slice(4,10),16),lo=Number.parseInt(id.slice(10),16);
  const mix=(value:number)=>{
    value=Math.imul(value^(value>>>16),0x7feb352d);
    value=Math.imul(value^(value>>>15),0x846ca68b);
    return (value^(value>>>16))>>>0;
  };
  // Independent samples per field. Reordering, viewing and adding a
  // decorative property never redraw the orbits of neighbouring bodies.
  return (key:string)=>{
    let n=0x465231;
    for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
    return mix(mix(n^hi)^mix(Math.imul(n,31)^lo))/4294967296;
  };
}
const turn=2*Math.PI,G=6.67430e-11,solarMass=1.98847e30;
const photospheres=[
  ['M','Naine rouge',.42,0xff9662,'#efaa75'],
  ['K','Naine orange',.74,0xffc478,'#ffb964'],
  ['G','Naine jaune',.98,0xffe6bc,'#ffda82'],
  ['F','Étoile jaune-blanc',1.22,0xfff6eb,'#ccf6ff'],
  ['A','Étoile blanche',1.75,0xb5dcff,'#7ecaff'],
] as const;
const skies={
  jungle:['Canopées humides','Pluies soutenues','#75d884'],
  ice:['Banquise et crêtes','Froid intense','#b7edff'],
  volcano:['Champs volcaniques','Éjections de cendres','#ff9576'],
  swamp:['Bassins inondés','Sol instable','#a6c970'],
  desert:['Plateaux arides','Sable en suspension','#f6c477'],
  ocean:['Archipels océaniques','Vagues et embruns','#47d6ed'],
  fungal:['Forêts fongiques','Visibilité réduite','#cc9aff'],
  ruins:['Formations minérales en gradins','Éboulis','#d0bfa1'],
} as const;
function habitat(temp:number,roll:number):keyof typeof skies{
  if(temp<198)return 'ice';
  if(temp>435)return 'volcano';
  if(temp>342)return roll<.84?'desert':'volcano';
  if(temp<238)return roll<.46?'ice':'ruins';
  return (['ocean','swamp','fungal','jungle','desert','ruins'] as const)[Math.floor(roll*6)];
}
function title(sample:(key:string)=>number){
  const syllables=[['A','Bé','Cor','Da','E','Fé','Gi','Ha','Il','Jo','Ki','Lu','Mé','Na','Or','Pa','Ri','So','Tha','Ve'],
    ['ra','na','le','vi','to','ri','cé','ni','lo','za','ke','mo','di','cha','sa','ve'],
    ['n','s','a','is','us','e','os','on','as','um','or','ia','ys','el','an','ar']];
  return syllables.map((list,i)=>list[Math.floor(sample('name'+i)*list.length)]).join('');
}
/** Edge of one cell of the galaxy: one system lives in each. */
export const CELL_M=8*LIGHT_YEAR;
export const cellCentre=(n:number)=>(n-32767.5)*CELL_M;
/** What a star shows from afar: its place, its name and its light. The whole system costs far more to draw up. */
export function glimpse(id:string){
  const address=frontierAddress(id)!,sample=generator(id);
  const [x,y,z]=address.split('-').map(t=>Number.parseInt(t,16));
  const at=(n:number,key:string)=>cellCentre(n)+(sample('pos'+key)*.4-.2)*CELL_M;
  const type=Math.floor(photospheres.length*sample('spectrum')),[,category,scale,light]=photospheres[type];
  return {cell:[x,y,z] as const,centreM:Object.freeze({x:at(x,'x'),y:at(y,'y'),z:at(z,'z')}),
    get starName(){return title(sample)+' '+address.slice(-4);},type,category,scale,light,binary:sample('binary')<.15};
}
export function generateFrontier(id:string):StarSystem|undefined{
  if(!isFrontier(id))return;
  const address=frontierAddress(id)!,sample=generator(id),seen=glimpse(id);
  const {cell:[x,y,z],centreM,starName,type,binary}=seen;
  const [letter,category,scale,light,accent]=photospheres[type];
  const spectral=letter+Math.floor(sample('subtype')*10)+'V';
  const suns=Object.freeze(Array.from({length:binary?2:1},(_,i)=>{
    const m=i?scale*(.52+.36*sample('companion')):scale*(.94+.12*sample('primary'));
    return Object.freeze({id:id+'-star-'+i,name:starName+(binary?i?' B':' A':''),
      mass:solarMass*m,radius:695700000*m**.8,color:i?0xffbe87:light});
  }));
  const luminosity=suns.reduce((a,b)=>a+(b.mass/solarMass)**3.7,0);
  const total=suns.reduce((a,b)=>a+b.mass,0);
  const port=sample('port')>.19||address===EXAMPLE_ADDRESS;
  const count=3+Math.floor(sample('count')*4);
  const bodies:StarNode[]=[];
  const spin=(axis:number,mass:number)=>turn*Math.sqrt(axis**3/(G*mass));
  const at=(i:number)=>id+'-b'+String(i).padStart(2,'0');
  // Ordinals 00–05 planets, 10–15 satellites, 20 port, 30 minor body.
  const append=(i:number,kind:StarNode['kind'],name:string,axis:number,temp:number,host?:StarNode)=>{
    const key=(tag:string)=>sample(i+'-'+tag);
    const moon=kind==='moon',gas=kind==='gas-giant',station=kind==='station';
    const radius=station?302:gas?2.8e7+key('r')*3.4e7:moon?420000+key('r')*1.05e6:
      kind==='planet'?3.45e6+key('r')*4.8e6:kind==='asteroid-belt'?65000:8000;
    const density=gas?850+key('rho')*960:station?95:moon?1700+key('rho')*1800:3500+key('rho')*2200;
    const mass=4/3*Math.PI*radius**3*density;
    const biome=habitat(temp,key('region'));
    const [ground,danger,hue]=skies[biome];
    const environment=station?'Quai orbital':gas?'Nuages en bandes':kind==='anomaly'?'Signal périodique':
      kind==='asteroid-belt'?'Fragments de roche et de glace':ground;
    const hazard=station?'Trafic près du quai':gas?'Pas de surface accessible':
      kind==='anomaly'||kind==='asteroid-belt'?'Observation à distance':danger;
    const period=spin(axis,(host?.mass??total)+mass);
    const signal=station?'Guidage d’amarrage':key('signal')>.61?'Pulsations radio':'Spectre thermique';
    const note=station?'Approche à moins de 35 m/s.':gas?'Survol orbital.':
      kind==='planet'||moon?'Température d’équilibre estimée à '+Math.round(temp)+' K.':'Relevé possible depuis la coque.';
    const node=Object.freeze({id:at(i),kind,name,parentId:host?.id??null,axis,period:moon&&key('retro')<.11?-period:period,
      radius,mass,phase:key('phase')*turn,inclination:(key('tilt')-.5)*(host?.35:.18),
      eccentricity:key('ecc')*(station?.004:.037),tilt:station?0:key('oblique')*.64,
      spin:moon?period:(9+key('day')*44)*3600,biome,environment,hazard,signal,
      temperatureK:Math.round(temp),accent:station?accent:hue,summary:environment+'. '+note});
    bodies.push(node);
    return node;
  };
  const names=['I','II','III','IV','V','VI'];
  const first=(.4+.12*sample('first')+.06*type)*AU;
  for(let i=0;i<count;i++){
    const axis=first*1.66**i;
    const gas=i>1&&sample('giant'+i)<.35;
    const temp=278.3*luminosity**.25/Math.sqrt(axis/AU);
    append(i,gas?'gas-giant':'planet',starName+' '+names[i],axis,temp);
  }
  for(const [i,host] of [...bodies].entries()){
    if(i!==1&&sample('moon'+i)<.55)continue;
    const hill=host.axis*(1-host.eccentricity)*Math.cbrt(host.mass/(3*total));
    const axis=Math.min(.28*hill,host.radius*(11+sample('moonLane'+i)*11));
    if(axis<host.radius*6.5)continue;
    const temp=host.temperatureK!*(.97+.1*sample('tide'+i));
    append(10+i,'moon',host.name+' a',axis,temp,host);
  }
  if(sample('minor')>.49){
    const type=sample('kind')<.7?'asteroid-belt':'anomaly';
    append(30,type,(type==='anomaly'?'Écho ':'Ceinture ')+starName,first*1.29,bodies[0].temperatureK!);
  }
  const station=port&&append(20,'station','Relais '+starName,bodies[0].radius*3.52,bodies[0].temperatureK!,bodies[0]);
  const pilots:StarSystem['pilots'][number][]=[];
  function ship(role:string,label:string){pilots.push(Object.freeze({id:id+'-'+role,role,label}));}
  ship('patrol','Patrouille locale');
  if(sample('carrier')<.44)ship('carrier','Transport en transit');
  if(sample('scout')<.28)ship('scout','Éclaireur indépendant');
  if(station){ship('tug','Remorqueur de quai');ship('tender','Navette de relève');}
  const sector='Secteur '+[x,y,z].map(n=>(n>>>8).toString(16).toUpperCase().padStart(2,'0')).join('·');
  const starClass=(binary?'Binaire · ':'')+category+' '+spectral;
  return Object.freeze({id,address,centreM,generator:FRONTIER_VERSION,sector,name:'Système '+starName,
    starName,starClass,accent,bodies:Object.freeze(bodies),suns,pilots:Object.freeze(pilots),
    entry:station?station.id:bodies[0].id,
    summary:'Exploration procédurale · '+address+'. '+count+' planètes. '+
      (station?'Arrivée au relais orbital.':'Aucune station, arrivée en orbite planétaire.')});
}
