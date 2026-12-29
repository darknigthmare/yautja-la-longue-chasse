// Strictly geometric attributes shared by MVT, local XML and persisted
// extracts. No free text, URLs, names or arbitrary OSM tags are retained.
export type BuildingStyle={
  clipped?:true;
  /** Height estimated from the surrounding density in a vector tile. */
  estimated?:true;
  /** A place of worship: bare stone and high pointed windows. */
  sacred?:true;
  /** A plain block under a monument modelled apart: it stops and carries, and is never drawn. */
  hidden?:true;
  /** No hill there: it is not raised. */
  flat?:boolean;
  /** A portal: where the way leads underground, some 45 m further in, the two flanks of its hill, its width, and whether it carries rails. */
  mouth?:{inward:[number,number];beside:[number,number][];width:number;rail:boolean};
  /** A bare volume without windows or doors: tomb, temple, ruin, canopy of a station. */
  ruin?:true;
  // A vertex index, never an address. Only explicitly public nodes qualify.
  publicDoor?:number;
  closed?:true;
  levels?:number;minHeight?:number;roofHeight?:number;
  roofShape?:'gabled'|'hipped'|'pyramidal'|'flat';
  material?:'brick'|'glass'|'concrete'|'plaster'|'stone'|'wood';
  wallColor?:string;roofColor?:string;
};
export type Cover='forest'|'orchard'|'grass'|'scrub'|'park';

/** Bare or farmed land: no wood grows there, and the ground shows what it is. */
export type Land='rock'|'ice'|'sand'|'field'|'vineyard'|'wetland';
/** What stands in the streets, each at its surveyed place; `lamp` and `lantern` are ours, laid along the surveyed streets. */
export const fittings=['lamp','lantern','bollard','bin','post','stop','shelter','racks','rental','fountain','phone','toilets','board','guidepost','recycling','barrier','gate','play','scooters','statue','subway','picnic','staggered'] as const;
export type Fitting=typeof fittings[number];
export function fittingKind(kind:unknown,sub:unknown):Fitting|undefined{
  switch(sub){
    case 'bollard':return 'bollard';
    case 'waste_basket':return 'bin';
    case 'post_box':return 'post';
    case 'bus_stop':case 'tram_stop':return 'stop';
    case 'shelter':return 'shelter';
    case 'bicycle_parking':return 'racks';
    case 'bicycle_rental':return 'rental';
    case 'drinking_water':return 'fountain';
    case 'telephone':return 'phone';
    case 'toilets':return 'toilets';
    case 'board':case 'map':return 'board';
    case 'guidepost':return 'guidepost';
    case 'recycling':return 'recycling';
    case 'lift_gate':return 'barrier';
    case 'gate':return 'gate';
    case 'playground':return 'play';
    case 'motorcycle_parking':return 'scooters';
    case 'artwork':case 'monument':case 'statue':case 'memorial':return 'statue';
    case 'subway_entrance':return 'subway';
    case 'picnic_site':case 'picnic_table':return 'picnic';
    case 'cycle_barrier':return 'staggered';
  }
}
export function landKind(value:unknown):Land|undefined{
  switch(value){
    case 'rock':case 'bare_rock':case 'scree':return 'rock';
    case 'ice':case 'glacier':case 'ice_shelf':return 'ice';
    case 'sand':case 'beach':case 'dune':return 'sand';
    case 'farmland':case 'farm':case 'plant_nursery':case 'allotments':return 'field';
    case 'vineyard':return 'vineyard';
    case 'wetland':return 'wetland';
  }
}
export function coverKind(value:unknown):Cover|undefined{
  switch(value){
    case 'forest':case 'wood':return 'forest';
    case 'orchard':return 'orchard';
    case 'grass':case 'grassland':case 'meadow':case 'pitch':return 'grass';
    case 'scrub':case 'heath':return 'scrub';
    case 'park':case 'garden':case 'common':case 'recreation_ground':return 'park';
  }
}

function metric(value:unknown){
  if(typeof value==='number')return value;
  const m=typeof value==='string'&&/^(\d{1,4}(?:\.\d+)?)\s*m?$/.exec(value);
  return m?Number(m[1]):NaN;
}
export function restrictedBuilding(get:(key:string)=>unknown){
  const access=get('access');
  return access!==undefined&&access!=='public'&&access!=='yes'||
    /^(?:private|apartments|house|residential|detached|semidetached_house|terrace|bungalow|dormitory|military|prison|barracks|garage|garages|hut|cabin|farm|farmhouse)$/.test(String(get('building')??get('subclass')));
}
export function publicDoor(get:(key:string)=>unknown){
  const entrance=get('entrance'),access=get('access');
  return (entrance==='main'||entrance==='yes')&&(access==='yes'||access==='public');
}
export type Crossing='marked'|'lights'|'signal'|'stop';
export const zebra=(kind?:Crossing)=>kind==='lights'||kind==='marked';
export function crossingType(get:(key:string)=>unknown):Crossing|undefined{
  const kind=get('highway')??get('subclass')??get('class'),crossing=get('crossing');
  if(kind==='stop')return 'stop';
  if(kind==='traffic_signals'&&!crossing)return 'signal';
  if(kind==='traffic_signals'||crossing==='traffic_signals'||get('crossing:signals')==='yes')return 'lights';
  if(kind==='crossing'&&crossing!=='unmarked'&&crossing!=='no'&&get('crossing:markings')!=='no')return 'marked';
}

// The names mappers use most, as the web defines them.
const names:Record<string,string>={white:'ffffff',black:'000000',grey:'808080',gray:'808080',silver:'c0c0c0',lightgrey:'d3d3d3',lightgray:'d3d3d3',
  darkgrey:'a9a9a9',darkgray:'a9a9a9',dimgray:'696969',dimgrey:'696969',beige:'f5f5dc',ivory:'fffff0',cream:'fffdd0',tan:'d2b48c',wheat:'f5deb3',linen:'faf0e6',
  yellow:'ffff00',lightyellow:'ffffe0',gold:'ffd700',orange:'ffa500',red:'ff0000',darkred:'8b0000',maroon:'800000',brown:'a52a2a',sandybrown:'f4a460',
  pink:'ffc0cb',salmon:'fa8072',green:'008000',darkgreen:'006400',lightgreen:'90ee90',olive:'808000',teal:'008080',blue:'0000ff',lightblue:'add8e6',
  darkblue:'00008b',navy:'000080',purple:'800080',khaki:'f0e68c',peachpuff:'ffdab9',burlywood:'deb887',chocolate:'d2691e',sienna:'a0522d',firebrick:'b22222'};
/** A mapped colour as #rrggbb. Paint in the sun is never as vivid as a screen: pure tones are toned down to masonry. */
function shade(value:unknown){
  if(typeof value!=='string')return;
  const v=value.trim().toLowerCase(),short=v.match(/^#([a-f\d])([a-f\d])([a-f\d])$/);
  const hex=/^#[a-f\d]{6}$/.test(v)?v.slice(1):short?short.slice(1).map(c=>c+c).join(''):names[v.replace(/[\s_-]/g,'')];
  if(!hex)return;
  if(v[0]==='#')return '#'+hex;
  const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)),mean=(rgb[0]+rgb[1]+rgb[2])/3;
  return '#'+rgb.map(c=>Math.round(Math.min(238,Math.max(38,mean+(c-mean)*.55))).toString(16).padStart(2,'0')).join('');
}
export function buildingStyle(get:(key:string)=>unknown,height:number):BuildingStyle{
  const result:BuildingStyle={};
  if(get('closed')===true||restrictedBuilding(get))result.closed=true;
  const levels=metric(get('building:levels')??get('levels'));
  const bottom=metric(get('render_min_height')??get('min_height')??get('minHeight'));
  const rise=metric(get('roof:height')??get('roof_height')??get('roofHeight'));
  const shape=get('roof:shape')??get('roof_shape')??get('roofShape');
  const material=get('building:material')??get('material');
  const wall=shade(get('building:colour')??get('building:color')??get('colour')??get('wallColor'));
  const roof=shade(get('roof:colour')??get('roof:color')??get('roofColor'));
  if(Number.isInteger(levels)&&levels>=1&&levels<=250)result.levels=levels;
  if(bottom>0&&bottom<=height-1)result.minHeight=bottom;
  if(shape==='gabled'||shape==='hipped'||shape==='pyramidal'||shape==='flat')result.roofShape=shape;
  if(rise>0&&rise<=Math.min(50,height-(result.minHeight??0)-1))result.roofHeight=rise;
  if(material==='brick'||material==='glass'||material==='concrete'||material==='plaster'||
    material==='stone'||material==='wood')result.material=material;
  if(wall)result.wallColor=wall;
  if(roof)result.roofColor=roof;
  return result;
}
export function vectorBuilding(tags:Map<string,string|number>){
  const h=metric(tags.get('render_height')??tags.get('height'));
  const floors=metric(tags.get('building:levels')??tags.get('levels'));
  const fallback=Number.isInteger(floors)&&floors>=1&&floors<=250?3*floors:9;
  const height=Number.isFinite(h)?Math.min(850,Math.max(2,h)):fallback;
  return {height,...buildingStyle(k=>tags.get(k),height)};
}

// Preserve only the physical dimensions of the span and driving direction.
// A posted maxheight is a regulatory limit, not a deck elevation.
export type StreetStyle={elevation?:number;clearance?:number;oneway?:1|-1;
  speedKmh?:number;crossings?:[index:number,type:Crossing][]};
export function streetStyle(get:(key:string)=>unknown,bridge:boolean):StreetStyle{
  const result:StreetStyle={},way=get('oneway');
  if(way===1||way==='1'||way==='yes'||way==='true')result.oneway=1;
  else if(way===-1||way==='-1')result.oneway=-1;
  const limit=String(get('maxspeed')??get('speedKmh')??'').match(/^(\d{1,3})(?:\s*(mph|km\/h|kph))?$/i);
  if(limit){
    const speed=Math.round(Number(limit[1])*(limit[2]?.toLowerCase()==='mph'?1.609344:1));
    if(speed>=5&&speed<=160)result.speedKmh=speed;
  }
  if(bridge){
    const elevation=metric(get('ele')??get('elevation'));
    const clearance=metric(get('bridge:clearance')??get('clearance'));
    if(elevation>=0&&elevation<=9000)result.elevation=elevation;
    if(clearance>0&&clearance<=300)result.clearance=clearance;
  }
  return result;
}
