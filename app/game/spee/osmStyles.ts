// Strictly geometric attributes shared by MVT, local XML and persisted
// extracts. No free text, URLs, names or arbitrary OSM tags are retained.
export type BuildingStyle={
  clipped?:true;
  levels?:number;minHeight?:number;roofHeight?:number;
  roofShape?:'gabled'|'hipped'|'pyramidal'|'flat';
  material?:'brick'|'glass'|'concrete'|'plaster'|'stone'|'wood';
  wallColor?:string;roofColor?:string;
};
export type Cover='forest'|'orchard'|'grass'|'scrub'|'park';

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
export function buildingStyle(get:(key:string)=>unknown,height:number):BuildingStyle{
  const result:BuildingStyle={};
  const levels=metric(get('building:levels')??get('levels'));
  const bottom=metric(get('render_min_height')??get('min_height')??get('minHeight'));
  const rise=metric(get('roof:height')??get('roof_height')??get('roofHeight'));
  const shape=get('roof:shape')??get('roof_shape')??get('roofShape');
  const material=get('building:material')??get('material');
  const wall=get('building:colour')??get('building:color')??get('wallColor');
  const roof=get('roof:colour')??get('roof:color')??get('roofColor');
  if(Number.isInteger(levels)&&levels>=1&&levels<=250)result.levels=levels;
  if(bottom>0&&bottom<=height-1)result.minHeight=bottom;
  if(shape==='gabled'||shape==='hipped'||shape==='pyramidal'||shape==='flat')result.roofShape=shape;
  if(rise>0&&rise<=Math.min(50,height-(result.minHeight??0)-1))result.roofHeight=rise;
  if(material==='brick'||material==='glass'||material==='concrete'||material==='plaster'||
    material==='stone'||material==='wood')result.material=material;
  if(typeof wall==='string'&&/^#[a-f\d]{6}$/i.test(wall))result.wallColor=wall;
  if(typeof roof==='string'&&/^#[a-f\d]{6}$/i.test(roof))result.roofColor=roof;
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
export type StreetStyle={elevation?:number;clearance?:number;oneway?:1|-1};
export function streetStyle(get:(key:string)=>unknown,bridge:boolean):StreetStyle{
  const result:StreetStyle={},way=get('oneway');
  if(way===1||way==='1'||way==='yes'||way==='true')result.oneway=1;
  else if(way===-1||way==='-1')result.oneway=-1;
  if(bridge){
    const elevation=metric(get('ele')??get('elevation'));
    const clearance=metric(get('bridge:clearance')??get('clearance'));
    if(elevation>=0&&elevation<=9000)result.elevation=elevation;
    if(clearance>0&&clearance<=300)result.clearance=clearance;
  }
  return result;
}
