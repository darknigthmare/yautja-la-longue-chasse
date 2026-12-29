import type {Survey} from './planetObstacles.ts';
import type {Place} from './planetNames.ts';

import {markCrossings} from './streetCrossings.ts';
import {openTunnels,type Bore} from './tunnelPlaces.ts';
import {traceTunnels} from './tunnelSurvey.ts';
import {estimateHeights} from './storeys.ts';
import {stationYards} from './stationYards.ts';
import {raiseMonuments} from './monumentPlaces.ts';
import {fittingKind,fittings,publicDoor,crossingType,type Crossing,coverKind,landKind,vectorBuilding,streetStyle} from './osmStyles.ts';

// MVT 2.1 / OpenMapTiles. Buildings, roads and vegetation. All coordinates
// stay in tile space until clipping, so adjacent edges share the same posts.
const decoder=new TextDecoder();
type Tile={x:number;y:number;z?:number};
type Point=[number,number];
/** Points of interest whose walls are of stone. */
const stately=new Set(['place_of_worship','castle','museum','town_hall','monument','courthouse']);
const settlements=new Map<unknown,Place['kind']>(Object.entries({city:'city',town:'town',village:'village',hamlet:'village',suburb:'quarter',quarter:'quarter',neighbourhood:'quarter'}));
const landmarks=new Set<unknown>(['museum','castle','monument','stadium','place_of_worship','town_hall','attraction','theatre','zoo']);
/** French first, then Latin letters. A name is text from outside: one line, of a bounded length. */
function nameOf(props:Map<string,string|number>){
  const raw=props.get('name:fr')??props.get('name:latin')??props.get('name');
  if(typeof raw!=='string')return;
  const name=raw.replace(/[\p{C}\s]+/gu,' ').trim();
  return name&&name.length<=60?name[0].toLocaleUpperCase('fr')+name.slice(1):undefined;
}
const level=(z:number)=>Number.isInteger(z)&&z>=14&&z<=17;
export const vectorLimit=4*1024*1024;
// A tile of the centre of Paris holds some 50,000 corners of buildings: below that a real city shows holes.
const full={corners:80000,buildings:16000,streets:20000,greens:2000,leaves:32000,trees:4096,fittings:6000,names:3000};
/** For small machines and slow lines. */
const lean={corners:12000,buildings:2000,streets:2000,greens:256,leaves:4096,trees:512,fittings:800,names:600};
const invalid=()=>new RangeError('Tuile vectorielle invalide ou trop dense.');

export function vectorCell(lat:number,lon:number,z=14):Tile|null{
  if(!level(z))return null;
  const size=2**z;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85.05112877)return null;
  const x=((lon+180)%360+360)%360/360;
  const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;
  return {x:x*size,y:y*size,z};
}
export function vectorTileName(x:number,y:number,z=14){return z+'/'+x+'/'+y;}
function geo(p:Tile,u:number,v:number):Point{
  const size=2**(p.z??14);
  return [(p.x+u)/size*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(p.y+v)/size)))*180/Math.PI];
}

class Wire {
  readonly data:Uint8Array;
  pos=0;
  constructor(bytes:Uint8Array){this.data=bytes;}
  read(){
    let n=0,factor=1;
    for(let i=0;i<10;i++){
      if(this.pos>=this.data.length)throw invalid();
      const b=this.data[this.pos++];
      n+=factor*(b&127);
      if(b<128)return n;
      factor*=128;
    }
    throw invalid();
  }
  bytes(n:number){
    const from=this.pos;
    this.pos+=n;
    if(this.pos>this.data.length)throw invalid();
    return this.data.subarray(from,this.pos);
  }
  fields(visit:(key:number,value:number|Uint8Array,type:number)=>void,count=Infinity){
    while(this.pos<this.data.length&&count-->0){
      const tag=this.read(),type=tag%8,key=Math.floor(tag/8);
      if(type===0)visit(key,this.read(),type);
      else if(type===2)visit(key,this.bytes(this.read()),type);
      else if(type===1||type===5)visit(key,this.bytes(type===1?8:4),type);
      else throw invalid();
    }
  }
}

function attribute(data:Uint8Array){
  let out:string|number='';
  new Wire(data).fields((k,v,t)=>{
    if(typeof v==='number')out=k===6?unzig(v):v;
    else if(k===1&&v.length<=256)out=decoder.decode(v);
    else if(k===2&&t===5)out=new DataView(v.buffer,v.byteOffset,v.byteLength).getFloat32(0,true);
    else if(k===3&&t===1)out=new DataView(v.buffer,v.byteOffset,v.byteLength).getFloat64(0,true);
  });
  return out;
}
const unzig=(n:number)=>n%2?-(n+1)/2:n/2;
function paths(raw:Uint8Array,extent:number) {
  const input=new Wire(raw),lines:Point[][]=[];
  let x=0,y=0;
  while(input.pos<raw.length){
    const cmd=input.read(),id=cmd%8,count=Math.floor(cmd/8);
    if(!count||count>16384)throw invalid();
    if(id===7)continue; // Legacy tiles also use repeated ClosePath.
    if(id!==1&&id!==2)throw invalid();
    for(let j=0;j<count;j++){
      if(id===1)lines.push([]);
      if(!lines.length)throw invalid();
      x+=unzig(input.read());y+=unzig(input.read());
      if(Math.abs(x)>extent*3||Math.abs(y)>extent*3)throw invalid();
      lines[lines.length-1].push([x/extent,y/extent]);
    }
  }
  return lines;
}
function area(points:Point[]){
  let a=0,prev=points[points.length-1];
  for(const p of points){a+=prev[0]*p[1]-p[0]*prev[1];prev=p;}
  return a;
}
function clipped(ring:Point[]){
  for(const axis of [0,1] as const)for(const edge of [0,1]){
    if(!ring.length)return ring;
    const out:Point[]=[];
    const inside=(p:Point)=>edge?p[axis]<=1:p[axis]>=0;
    let a=ring[ring.length-1];
    for(const b of ring){
      if(inside(a)!==inside(b)){
        const t=(edge-a[axis])/(b[axis]-a[axis]);
        const cross:Point=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        cross[axis]=edge;out.push(cross);
      }
      if(inside(b))out.push(b);
      a=b;
    }
    ring=out;
  }
  return ring;
}
function segment(a:Point,b:Point):[Point,Point]|null{
  let lo=0,hi=1;
  for(const i of [0,1]){
    const d=b[i]-a[i];
    if(!d){if(a[i]<0||a[i]>1)return null;continue;}
    const u=-a[i]/d,v=(1-a[i])/d;
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  }
  const at=(t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return hi>lo?[at(lo),at(hi)]:null;
}
const widths=new Map(Object.entries({motorway:14,trunk:12,primary:10,secondary:8,tertiary:7,minor:5,
  street:5,residential:5,service:4,track:3,path:2,pedestrian:4,footway:2,cycleway:2,steps:2,rail:3.4,siding:3.4,metro:3.4,tram:2.7}));
/** Tracks: a siding keeps its trains at rest, a tram runs in the street. */
const trackOf=(kind:string,get:(key:string)=>unknown)=>{
  if(kind==='rail')return get('service')?'siding':'rail';
  return get('subclass')==='tram'?'tram':'metro';
};
function* decodeTile(p:Tile,bytes:Uint8Array,most=full,buildingsOnly=false):Generator<void,Survey>{
  const z=p.z??14;
  if(!level(z))throw invalid();
  const size=2**z;
  if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||Math.min(p.x,p.y)<0||Math.max(p.x,p.y)>=size||bytes.length>vectorLimit)throw invalid();
  const id=vectorTileName(p.x,p.y,z);
  const explicit=new WeakSet<Survey['buildings'][number]>();
  const survey:Survey={id:'mvt-'+id,name:'OSM · '+id,date:'inconnue',bounds:[...geo(p,0,1),...geo(p,1,0)],
    origin:geo(p,.5,.5),buildings:[],parks:[],water:[],roads:[],trees:[]};
  const point=([x,y]:Point)=>geo(p,x,y);
  let vertices=0,streets=0,features=0;
  let leaves=0,shores=0,grounds=0,lettered=0,paving=0;
  const trees=new Set<string>();
  const outlines:{shell:Survey['buildings'][number];size:number}[]=[],monuments:(Point&{sacred?:boolean})[]=[];
  const bores:Bore[]=[],openings=new Set<string>();
  const doors=new Map<string,boolean>(),crossings=new Map<string,Crossing>();
  // Join only equal vertices in this survey. No nearest-building guess
  // across a street, no arbitrary names, addresses or external identifiers.
  const key=(point:number[])=>point[0]+':'+point[1];
  const layers:Uint8Array[]=[];
  const root=new Wire(bytes);
  while(root.pos<bytes.length){
    root.fields((key,layer)=>{
      if(key===3&&typeof layer!=='number')layers.push(layer);
      if(layers.length>256)throw invalid();
    },256);
    yield;
  }
  for(const layer of layers){
    const wire=new Wire(layer);
    let name='',extent=4096;
    const keys:string[]=[],values:(string|number)[]=[],items:Uint8Array[]=[];
    const field=(k:number,v:Uint8Array|number)=>{
      if(k===5&&typeof v==='number')extent=v;
      if(typeof v==='number')return;
      if((k===1||k===3)&&v.length>1024)throw invalid();
      if(k===4&&v.length>65536)throw invalid();
      if(k===1)name=decoder.decode(v);
      if(k===2)items.push(v);
      if(k===3)keys.push(decoder.decode(v));
      if(k===4)values.push(attribute(v));
      if(items.length>50000||keys.length>4096||values.length>65536)throw invalid();
    };
    while(wire.pos<layer.length){
      wire.fields(field,256);
      yield;
    }
    const blocks=name==='building'||buildingsOnly&&name==='building_part';
    if(buildingsOnly&&!blocks)continue;
    const water=name==='water'||name==='ocean'||name==='water_polygons';
    const green=name==='landcover'||name==='landuse'||name==='park'||name==='natural'||name==='poi'||name==='tree';
    const marks=name==='entrance'||name==='crossing'||name==='transportation_point';
    const named=name==='place'||name==='mountain_peak'||name==='transportation_name';
    if(!marks&&!blocks&&!green&&!water&&!named&&name!=='transportation'&&name!=='road')continue;
    if(extent<256||extent>1048576)throw invalid();
    let batch=0;
    for(const item of items){
      if(++batch%32===0)yield;
      // Hanoi, Marrakech: one feature alone may hold every house of a town that has the same height.
      if(item.byteLength>131072&&!blocks){if(water)shores=Infinity;continue;}
      if(!marks&&!green&&!water&&!named&&(blocks?(vertices>=most.corners||survey.buildings.length>=most.buildings):streets>=most.streets))break;
      const props=new Map<string,string|number>();
      let geom:Uint8Array|undefined,type=0;
      new Wire(item).fields((k,v)=>{
        if(k===3&&typeof v==='number')type=v;
        if(typeof v==='number')return;
        if(k===4)geom=v;
        if(k===2){
          const tags=new Wire(v);
          while(tags.pos<v.length) {
            const a=tags.read(),b=tags.read();
            if(a>=keys.length||b>=values.length)throw invalid();
            props.set(keys[a],values[b]);
          }
        }
      });
      if(!geom||geom.length>65536&&!blocks){if(water&&geom)shores=Infinity;continue;}
      if(name==='transportation_name'){
        const text=type===2&&nameOf(props);
        if(text)for(const line of paths(geom,extent)){
          if(line.length<2||(lettered+=line.length)>most.names*4)break;
          (survey.streets??=[]).push({name:text,line:line.map(point)});
        }
        continue;
      }
      if(type===1){
        const place=name==='place'?settlements.get(props.get('class')):name==='mountain_peak'?'peak':
          name==='poi'&&(landmarks.has(props.get('class'))||props.get('class')==='railway'&&props.get('subclass')==='station')?'landmark':undefined;
        const text=place&&nameOf(props);
        if(text&&(survey.places?.length??0)<most.names){
          let fame=0;for(const key of props.keys())if(key.startsWith('name:'))fame++;
          for(const [p] of paths(geom,extent))if(p&&p[0]>=0&&p[1]>=0&&p[0]<1&&p[1]<1){
            const [lon,lat]=point(p);(survey.places??=[]).push({kind:place,name:text,lon,lat,fame});
          }
        }
        if(named)continue;
        const get=(k:string)=>props.get(k);
        const entrance=props.has('entrance'),crossing=crossingType(get);
        if(entrance||crossing){
          for(const [p] of paths(geom,extent)){
            if(!p||p[0]<0||p[1]<0||p[0]>1||p[1]>1)continue;
            const id=key(point(p));
            if(entrance&&doors.size<512)doors.set(id,doors.get(id)!==false&&publicDoor(get));
            if(crossing&&crossings.size<512)crossings.set(id,crossing);
          }
          continue;
        }
      }
      if(marks||named)continue;
      if(type===1&&name==='poi'&&stately.has(String(props.get('class')))&&monuments.length<512){
        for(const [p] of paths(geom,extent))if(p&&p[0]>=0&&p[1]>=0&&p[0]<=1&&p[1]<=1)monuments.push(Object.assign(point(p),{sacred:props.get('class')==='place_of_worship'}));
        continue;
      }
      const fitting=type===1&&name==='poi'?fittingKind(props.get('class'),props.get('subclass')):undefined;
      if(fitting){
        // What is under the street or inside a building does not stand in the street.
        if(props.get('indoor')===1||Number(props.get('layer')??0)<0||fitting!=='subway'&&Number(props.get('level')??0)!==0)continue;
        // Half-open edges, as for the trees: one tile owns each piece.
        for(const [p] of paths(geom,extent))if(p&&p[0]>=0&&p[1]>=0&&p[0]<1&&p[1]<1&&(survey.fittings??=[]).length<most.fittings){
          const [lon,lat]=point(p);survey.fittings!.push([fittings.indexOf(fitting),lon,lat]);
        }
        continue;
      }
      if(green){
        const kind=props.get('subclass')??props.get('natural')??props.get('class')??name;
        if(type===1&&(kind==='tree'||name==='tree')&&trees.size<most.trees){
          // Half-open tile edges ensure one owner per trunk, even in buffers.
          for(const [p] of paths(geom,extent)){
            if(trees.size>=most.trees)break;
            if(!p||p[0]<0||p[1]<0||p[0]>=1||p[1]>=1)continue;
            const key=p.join(',');
            if(!trees.has(key)){trees.add(key);survey.trees.push(point(p));}
          }
          continue;
        }
        const cover=coverKind(kind)??coverKind(props.get('class'));
        const land=cover?undefined:landKind(kind)??landKind(props.get('class'));
        if(land&&type===3&&grounds<most.leaves){
          let whole:NonNullable<Survey['lands']>[number]|undefined;
          for(const raw of paths(geom,extent)){
            const hole=area(raw)<0,ring=clipped(raw);
            if(!hole)whole=undefined;
            if(ring.length<3||Math.abs(area(ring))<1e-10)continue;
            grounds+=ring.length;
            if(hole){if(whole)(whole.holes??=[]).push(ring.map(point));}
            else (survey.lands??=[]).push(whole={kind:land,ring:ring.map(point)});
          }
        }
        if(!cover||type!==3||survey.parks.length>=most.greens||leaves>=most.leaves)continue;
        let outer:Survey['parks'][number]|undefined;
        let turn=0;
        for(const raw of paths(geom,extent)){
          if(++turn%64===0)yield;
          const hole=area(raw)<0;
          if(!hole)outer=undefined;
          const ring=clipped(raw);
          if(ring.length<3||Math.abs(area(ring))<1e-10)continue;
          if(leaves+ring.length>most.leaves||(!hole&&survey.parks.length>=most.greens))break;
          leaves+=ring.length;
          if(hole){if(outer)(outer.holes??=[]).push(ring.map(point));}
          else{
            outer={id:id+'-g'+survey.parks.length,cover,ring:ring.map(point)};
            survey.parks.push(outer);
          }
        }
        continue;
      }
      if(water){
        // The class says at which level it lies. Pools and dry beds stay ground.
        const kind=name==='ocean'?'ocean':String(props.get('class')??props.get('kind')??'lake');
        if(type!==3||kind==='swimming_pool'||props.get('intermittent')===1||props.get('brunnel')==='tunnel')continue;
        const level=kind==='ocean'?'ocean':kind==='river'||kind==='canal'||kind==='stream'?'river':'lake';
        let outer:Survey['water'][number]|undefined;
        for(const raw of paths(geom,extent)){
          const hole=area(raw)<0;
          if(!hole)outer=undefined;
          const ring=clipped(raw);
          if(ring.length<3||Math.abs(area(ring))<1e-10)continue;
          shores+=ring.length;
          if(shores>24000)break;
          if(hole){if(outer)(outer.holes??=[]).push(ring.map(point));}
          else survey.water.push(outer={id:id+'-e'+survey.water.length,kind:level,ring:ring.map(point)});
        }
        continue;
      }
      if(type===3&&name==='transportation'){
        const sub=props.get('subclass'),tie=props.get('brunnel')??props.get('structure');
        if(props.get('class')!=='path'||sub!=='pedestrian'&&sub!=='footway'&&sub!=='platform'||tie==='tunnel'||tie==='bridge'||
          props.get('indoor')===1||Number(props.get('layer')??0)!==0)continue;
        let outer:NonNullable<Survey['squares']>[number]|undefined;
        for(const raw of paths(geom,extent)){
          const hole=area(raw)<0,ring=clipped(raw);
          if(!hole)outer=undefined;
          if(ring.length<3||Math.abs(area(ring))<1e-10)continue;
          if((paving+=ring.length)>most.leaves)break;
          if(hole){if(outer)(outer.holes??=[]).push(ring.map(point));}
          else (survey.squares??=[]).push(outer={kind:sub==='platform'?'platform':'square',ring:ring.map(point)});
        }
        continue;
      }
      if(type!==(blocks?3:2))continue;
      if(blocks){
        const surveyed=props.has('height')||props.has('num_floors')||props.has('building:levels')||props.has('levels');
        if(buildingsOnly){
          if(props.get('is_underground')===1||Number(props.get('level')??0)<0)continue;
          for(const [attr,tag] of [['facade_color','wallColor'],['roof_color','roofColor'],
            ['facade_material','material'],['num_floors','levels'],['subtype','building']]){
            const value=props.get(attr);
            if(value!==undefined)props.set(tag,value);
          }
          if(!props.has('height')&&!props.has('levels'))props.set('height',5);
        }
        const style=vectorBuilding(props);
        // The outline of a building surveyed part by part would swallow its towers and naves.
        const hidden=props.get('hide_3d')===1||buildingsOnly&&props.get('has_parts')===1;
        let outer:Survey['buildings'][number]|undefined;
        for(const raw of paths(geom,extent)){
          const hole=area(raw)<0;
          if(!hole)outer=undefined;
          const ring=clipped(raw);
          if(ring.length<3||Math.abs(area(ring))<1e-10)continue;
          if(vertices+ring.length>most.corners||survey.buildings.length>=most.buildings)break;
          if(hidden){
            const size=Math.abs(area(ring)),last=outlines.at(-1);
            if(!hole){if(outlines.length>=4096)break;outlines.push({shell:outer={id:id+'-o'+outlines.length,...style,clipped:true,ring:ring.map(point)},size});}
            else if(outer&&last){last.size-=size;(outer.holes??=[]).push(ring.map(point));}
            if(surveyed&&outer)explicit.add(outer);
            continue;
          }
          vertices+=ring.length;
          if(hole){if(outer)(outer.holes??=[]).push(ring.map(point));}
          else{
            outer={id:id+'-'+features++,...style,ring:ring.map(point)};
            // A buffer cut is not a real gable end. Preserve the footprint
            // and height but never build a second ridge along the tile seam.
            if(raw.some(([x,y])=>x<0||y<0||x>1||y>1)){
              delete outer.roofShape;outer.clipped=true;
            }
            survey.buildings.push(outer);
            if(surveyed)explicit.add(outer);
          }
        }
      } else {
        let kind=String(props.get('class')??'minor');
        const tunnel=props.get('brunnel')==='tunnel'||props.get('structure')==='tunnel';
        const layer=Number(props.get('layer')??(tunnel?-1:0));
        if(kind==='rail'||kind==='transit'){
          if(props.get('indoor')===1||!tunnel&&layer<0)continue;
          kind=trackOf(kind,k=>props.get(k));
        }
        const width=widths.get(kind);
        if(!width)continue;
        if(tunnel){
          const rail=['rail','siding','metro','tram'].includes(kind);
          const mode=kind==='metro'||kind==='tram'?kind:rail?'rail':
            ['path','pedestrian','footway','steps','cycleway'].includes(kind)?'walk':'road';
          if(bores.length<256&&Number.isInteger(layer))for(const line of paths(geom,extent)){
            if(bores.length>=256)break;
            if(line.length>1)bores.push({line,width:rail?4.4:Math.max(2.4,width),rail,kind:mode,layer});
          }
          continue;
        }
        const bridge=props.get('brunnel')==='bridge'||props.get('structure')==='bridge'||props.get('bridge')==='yes';
        for(const line of paths(geom,extent)){
          if(line.length>1)for(const p of [line[0],line.at(-1)!])openings.add(key(p));
          // Preserve the full continuous centreline so intermediate nodes
          // do not send the bridge back down to water level.
          let span:Survey['roads'][number]|undefined;
          for(let j=1;j<line.length&&streets<most.streets;j++){
            const ends=segment(line[j-1],line[j]);
            if(!ends){span=undefined;continue;}
            const [a,b]=ends.map(point),last=span?.line.at(-1);
            if(span&&last&&last[0]===a[0]&&last[1]===a[1])span.line.push(b);
            else{
              const road={id:id+'-'+features++,line:[a,b],kind,width,...streetStyle(k=>props.get(k),bridge),...(bridge?{bridge:true}:{})};
              survey.roads.push(road);
              if(bridge)span=road;
            }
            streets++;
          }
        }
      }
    }
  }
  // Half a coastline would drown the land: too dense a tile keeps the world survey.
  if(shores>24000){survey.water=[];survey.hydro=false;}else if(shores)survey.hydro=true;
  // Churches, castles and museums are of stone, with all the parts of the same building.
  const within=([x,y]:readonly number[],ring:number[][])=>{
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside;}
    return inside;
  };
  // Some palaces are only surveyed in part: their outline then stays, and the parts rise out of it.
  const cell=survey.bounds;
  const heartOf=(ring:number[][])=>[ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length];
  for(const {shell,size} of outlines){
    yield;
    let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity,covered=0;
    for(const [x,y] of shell.ring){west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y);}
    for(const b of survey.buildings){
      const [x,y]=b.ring[0];
      if(b===shell||x<west||x>east||y<south||y>north||!within(heartOf(b.ring),shell.ring))continue;
      covered+=Math.abs(area(b.ring.map(([u,v]):Point=>[(u-cell[0])/(cell[2]-cell[0]),(v-cell[1])/(cell[3]-cell[1])])));
    }
    if(covered<size*.7&&vertices+shell.ring.length<=most.corners&&survey.buildings.length<most.buildings){vertices+=shell.ring.length;survey.buildings.push(shell);}
  }
  const shells=monuments.length?outlines.map(o=>({ring:o.shell.ring,of:monuments.filter(p=>within(p,o.shell.ring))})).filter(s=>s.of.length):[];
  for(let i=0;monuments.length&&i<survey.buildings.length;i++){
    if(i%64===0)yield;
    const b=survey.buildings[i],heart=heartOf(b.ring);
    const mine=monuments.filter(p=>Math.abs(p[0]-heart[0])<.004&&Math.abs(p[1]-heart[1])<.003&&within(p,b.ring))
      .concat(shells.filter(s=>within(heart,s.ring)).flatMap(s=>s.of));
    if(!mine.length)continue;
    b.material??='stone';
    if(mine.some(p=>p.sacred))b.sacred=true;
  }
  if(doors.size)for(const b of survey.buildings){
    if(b.clipped||b.closed)continue;
    const i=b.ring.findIndex(p=>doors.get(key(p)));
    if(i>=0)b.publicDoor=i;
    else if(b.ring.some(p=>doors.has(key(p))))b.closed=true;
  }
  if(crossings.size)for(const road of survey.roads){
    road.line.forEach((p,i)=>{
      const kind=crossings.get(key(p));
      if(kind)(road.crossings??=[]).push([i,kind]);
    });
  }else yield* markCrossings(survey);
  yield* estimateHeights(survey,explicit);
  if(!buildingsOnly){
    yield* stationYards(survey);
    raiseMonuments(survey);
  }
  traceTunnels(survey,bores,openings,point,segment);
  openTunnels(survey,bores.filter(b=>b.rail||b.width>=5),openings,point);
  return survey;
}

// Synchronous reader for imports and tooling. The flight loop uses short,
// cancellable slices so an entire city tile never owns the next frame.
export function readVectorTile(p:Tile,bytes:Uint8Array):Survey{
  const steps=decodeTile(p,bytes);
  for(;;){
    const step=steps.next();
    if(step.done)return step.value;
  }
}

async function yieldToGame(){
  const scheduler=(globalThis as typeof globalThis & {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  if(scheduler?.yield)await scheduler.yield();
  else await new Promise<void>(resolve=>setTimeout(resolve,0));
}

export async function streamVectorTile(p:Tile,bytes:Uint8Array,signal:AbortSignal,
  pause:()=>Promise<void>=yieldToGame,clock=()=>performance.now(),small=false,buildingsOnly=false){
  const steps=decodeTile(p,bytes,small?lean:full,buildingsOnly);
  for(;;){
    signal.throwIfAborted();
    const until=clock()+1.6;
    do{
      const step=steps.next();
      if(step.done)return step.value;
    }while(clock()<until);
    await pause();
  }
}
