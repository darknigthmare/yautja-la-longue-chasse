import { WGS84, MONACO, OSM_SITES, wrapLongitude } from './geo.ts';
import { localRegions, osmRegion, polygonHit, type City, type GroundPoint } from './osm.ts';
import { hasPlanetDEM, planetDemRevision } from './planetDEM.ts';
import {scansActive,scanTop} from './planetScanContacts.ts';
import { legacyCoast,surfaceHeight } from './planetSurface.ts';

export type Survey=NonNullable<ReturnType<typeof osmRegion>>;
export const streamedRegions=new Map<string,Survey>();
type Outline=Survey['buildings'][number];
type Road=Survey['roads'][number];
type Bounds={x0:number;x1:number;z0:number;z1:number};
type Feature=Bounds & {record:Outline; revision?:number; projected?:City['buildings'][number]};
export type RoadPiece={a:GroundPoint;b:GroundPoint;left:GroundPoint;right:GroundPoint;kind:string;
  width:number;radius:number;offset:number;length:number};
const paths=new Set(['footway','pedestrian','steps','path','track','cycleway']);
export type CityCell=Bounds & {buildings:Feature[];roads:RoadPiece[]};
const districts=OSM_SITES.map(site=>osmRegion(site)!);
// The larger single survey contains the three coastal districts. Merging
// the clipped extracts into it would duplicate walls along their borders.
const riviera=osmRegion({...MONACO,id:'riviera'})!;
const surveys=[riviera,...districts.filter(d=>!['cap-d-ail','monaco','roquebrune'].includes(d.id))];
const side=224;
const key=(x:number,z:number)=>Math.floor(x/side)+Math.floor(z/side)*65536;
const surveysByData=new WeakMap<Survey,CitySurvey>();

function near(data:Survey,lat:number,lon:number,margin:number) {
  const [w,s,e,n]=data.bounds;
  const dy=margin/110000;
  if(lat<s-dy||lat>n+dy)return false;
  if(lon>=w&&lon<=e)return true;
  if(!margin)return false;
  const dx=margin/(110000*Math.cos(Math.max(Math.abs(s),Math.abs(n))*Math.PI/180));
  return Math.abs(wrapLongitude(lon-(w+e)/2))<=(e-w)/2+dx;
}

function permanentDistrict(lat:number,lon:number) {
  for(const d of localRegions.values())if(near(d,lat,lon,0))return d.name;
  return osmRegion({lat,lon})?.name??(near(riviera,lat,lon,0)?riviera.name:null);
}
export function cityDistrict(lat:number,lon:number):string|null {
  lon=wrapLongitude(lon);
  const known=permanentDistrict(lat,lon);
  if(known)return known;
  for(const d of streamedRegions.values())if(near(d,lat,lon,0))return d.name;
  return null;
}

function at(data:Survey,streamed=false){
  const found=surveysByData.get(data);
  if(found&&(!streamed||found.installed===localRegions.size))return found;
  const next=prepare(data,streamed);
  surveysByData.set(data,next);
  return next;
}

// Rendering can prepare a survey over many frames. Physics may ask for
// walls immediately, without forcing any road or graphics work.
export function cityIndexes(lat:number,lon:number,margin:number) {
  lon=wrapLongitude(lon);
  const hits:CitySurvey[]=[];
  for(const d of localRegions.values())if(near(d,lat,lon,margin))hits.push(at(d));
  for(const d of surveys)if(near(d,lat,lon,margin))hits.push(at(d));
  for(const d of streamedRegions.values())if(near(d,lat,lon,margin))hits.push(at(d,true));
  return hits;
}

export function citySurveys(lat:number,lon:number,margin:number) {
  const hits=cityIndexes(lat,lon,margin);
  for(const survey of hits)while(!survey.ready)survey.advance();
  return hits;
}

function prepare(data:Survey,streamed:boolean) {
  const [w,s,e,n]=data.bounds;
  const lat=(s+n)/2,lon=(w+e)/2;
  // WGS84 ECEF to ENU with the origin longitude rotated to zero. Avoid
  // allocating two additional points per source vertex on a cold approach.
  const rad=Math.PI/180,cp=Math.cos(lat*rad),sp=Math.sin(lat*rad);
  const {a,e2}=WGS84;
  const offset=a*e2*sp*cp/Math.sqrt(1-e2*sp*sp);
  function locate(latitude:number,longitude:number) {
    const delta=(longitude-lon)*rad,sin=Math.sin(latitude*rad);
    const radius=a/Math.sqrt(1-e2*sin*sin),rho=radius*Math.cos(latitude*rad);
    return {x:rho*Math.sin(delta),z:sp*rho*Math.cos(delta)-cp*radius*(1-e2)*sin-offset};
  }
  const project=([lon,lat]:number[])=>locate(lat,lon);
  function polygon(ring:number[][]) {
    const points=ring.map(project);
    if(points.length>1&&points.at(-1)!.x===points[0].x&&points.at(-1)!.z===points[0].z)points.pop();
    return points;
  }
  const cells=new Map<number,CityCell>();
  // Render each outline or road segment exactly once. Neighbouring cells
  // also reference the same feature for the CPU collision broad phase.
  const bins=new Map<number,{walls:Feature[];roads:RoadPiece[]}>();
  function assign(bounds:Bounds,wall?:Feature,road?:RoadPiece) {
    const {x0,x1,z0,z1}=bounds;
    const k=key((x0+x1)/2,(z0+z1)/2);
    let cell=cells.get(k);
    if(!cell){
      cell={x0,x1,z0,z1,buildings:[],roads:[]};
      cells.set(k,cell);
    }
    cell.x0=Math.min(cell.x0,x0);cell.x1=Math.max(cell.x1,x1);
    cell.z0=Math.min(cell.z0,z0);cell.z1=Math.max(cell.z1,z1);
    if(wall)cell.buildings.push(wall);
    if(road)cell.roads.push(road);
    for(let i=Math.floor(x0/side);i<=Math.floor(x1/side);i++) {
      for(let j=Math.floor(z0/side);j<=Math.floor(z1/side);j++) {
        const k=i+j*65536;
        let bin=bins.get(k);
        if(!bin){bin={walls:[],roads:[]};bins.set(k,bin);}
        if(wall)bin.walls.push(wall);
        if(road)bin.roads.push(road);
      }
    }
  }
  function outline(record:Outline) {
    if(record.ring.length<3||record.height<=0)return;
    const feature:Feature={x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,record};
    for(const point of record.ring){
      const {x,z}=project(point);
      feature.x0=Math.min(feature.x0,x);feature.x1=Math.max(feature.x1,x);
      feature.z0=Math.min(feature.z0,z);feature.z1=Math.max(feature.z1,z);
    }
    if(streamed){
      let lat=0,lon=0;
      for(const point of record.ring){lat+=point[1];lon+=point[0];}
      if(permanentDistrict(lat/record.ring.length,lon/record.ring.length))return;
    }
    return feature;
  }
  // An immediate arrival may precede the rendering queue. Narrow the raw
  // survey to a generous window, then use the exact same projected walls
  // and courtyard tests as the completed index. The 256 m overlap covers
  // a 96 m centre shift, a 32 m probe and projection drift on small charts.
  let probe:{x:number;z:number;walls:Feature[]}|undefined;
  function nearbyWalls(x:number,z:number,latitude:number,longitude:number){
    if(probe&&Math.hypot(probe.x-x,probe.z-z)<=96)return probe.walls;
    const dy=256/110000,dx=dy/Math.cos((Math.max(Math.abs(s),Math.abs(n))+dy)*rad);
    const lng=lon+wrapLongitude(longitude-lon);
    const walls:Feature[]=[];
    for(const record of data.buildings){
      let west=true,east=true,south=true,north=true;
      for(let i=0;i<record.ring.length;i++){
        const point=record.ring[i];
        if(point[0]>=lng-dx)west=false;
        if(point[0]<=lng+dx)east=false;
        if(point[1]>=latitude-dy)south=false;
        if(point[1]<=latitude+dy)north=false;
        if(!(west||east||south||north))break;
      }
      if(west||east||south||north)continue;
      const feature=outline(record);
      if(feature)walls.push(feature);
    }
    probe={x,z,walls};
    return walls;
  }
  type Garden=Bounds & {shape:ReturnType<typeof garden>};
  const parks=new Map<number,Garden[]>();
  function garden(record:Survey['parks'][number]){
    return {cover:record.cover??'park',id:record.id,ring:polygon(record.ring),holes:(record.holes??[]).map(polygon)};
  }
  function greenAt(x:number,z:number){
    const areas=parks.get(key(x,z));
    if(!areas)return;
    let fallback;
    for(const p of areas){
      if(x<p.x0||x>p.x1||z<p.z0||z>p.z1||!polygonHit(p.shape,x,z))continue;
      // A general recreation area can contain an explicit orchard or pitch.
      if(p.shape.cover!=='park')return p.shape.cover;
      fallback=p.shape.cover;
    }
    return fallback;
  }
  const park=(x:number,z:number)=>!!greenAt(x,z);
  // Share the survey's tangent grid with tree queries, so loading a
  // 55 m sector never walks the full regional inventory.
  const groves=new Map<number,Survey['trees']>();
  function* treesAt(latitude:number,longitude:number){
    const {x,z}=locate(latitude,longitude);
    for(let i=Math.floor((x-42)/side);i<=Math.floor((x+42)/side);i++){
      for(let j=Math.floor((z-42)/side);j<=Math.floor((z+42)/side);j++){
        const grove=groves.get(i+j*65536);
        if(grove)yield* grove;
      }
    }
  }
  let wallsReady=false,ready=false;
  function* index() {
    let count=0;
    for(const record of data.buildings){
      if(++count===96){yield;count=0;}
      const feature=outline(record);
      if(!feature)continue;
      assign(feature,feature);
    }
    wallsReady=true;probe=undefined;
    for(const record of data.roads)yield* street(record);
    for(const tree of data.trees){
      const p=project(tree),k=key(p.x,p.z);
      let group=groves.get(k);
      if(!group)groves.set(k,group=[]);
      group.push(tree);
      if(++count>=256){yield;count=0;}
    }
    for(const record of data.parks){
      const shape=garden(record);
      const bounds={shape,x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity};
      for(const {x,z} of shape.ring){
        bounds.x0=Math.min(x,bounds.x0);bounds.x1=Math.max(x,bounds.x1);
        bounds.z0=Math.min(z,bounds.z0);bounds.z1=Math.max(z,bounds.z1);
      }
      for(let i=Math.floor(bounds.x0/side);i<=Math.floor(bounds.x1/side);i++){
        for(let j=Math.floor(bounds.z0/side);j<=Math.floor(bounds.z1/side);j++){
          const k=i+j*65536;
          let list=parks.get(k);
          if(!list)parks.set(k,list=[]);
          list.push(bounds);
        }
      }
      if(++count>=16){yield;count=0;}
    }
    ready=true;
  }
  const task=index();
  function advance(){task.next();}
  let segments=0;
  function* street({width,kind,line}:Road) {
    if(line.length<2||width<=0)return;
    let a=project(line[0]),offset=0;
    let previous:RoadPiece|undefined;
    const radius=width*.5+(paths.has(kind)?0:Math.min(.95,width*.15));
    for(let i=1;i<line.length;i++){
      if(++segments===128){yield;segments=0;}
      const b=project(line[i]),length=Math.hypot(b.x-a.x,b.z-a.z);
      if(length<.01)continue;
      if(streamed&&permanentDistrict((line[i-1][1]+line[i][1])/2,(line[i-1][0]+line[i][0])/2)){
        offset+=length;a=b;previous=undefined;continue;
      }
      const r=radius+.7;
      const normal={x:(a.z-b.z)/length,z:(b.x-a.x)/length};
      const piece:RoadPiece={a,b,width,kind,length,offset,radius,left:normal,right:normal};
      if(previous){
        // Share the miter at a bend. A bounded join keeps hairpins from
        // producing long triangular spikes outside the mapped street.
        const n=previous.right;
        const den=1+n.x*normal.x+n.z*normal.z;
        if(den>.5)previous.right=piece.left={x:(n.x+normal.x)/den,z:(n.z+normal.z)/den};
      }
      assign({x0:Math.min(a.x,b.x)-r,x1:Math.max(a.x,b.x)+r,
        z0:Math.min(a.z,b.z)-r,z1:Math.max(a.z,b.z)+r},undefined,piece);
      offset+=length;a=b;previous=piece;
    }
  }
  function building(f:Feature) {
    const revision=legacyCoast()?-2:hasPlanetDEM()?planetDemRevision():-1;
    if(f.projected&&f.revision===revision)return f.projected;
    const {height,ring,holes}=f.record;
    let base=Infinity,top=-Infinity;
    for(const [lon,lat] of ring) {
      const h=surfaceHeight(lat,lon);
      base=Math.min(h,base);top=Math.max(h,top);
    }
    f.revision=revision;
    return f.projected={...f.record,base,roof:top+height,ring:polygon(ring),holes:holes?.map(polygon)??[]};
  }
  function roof(x:number,z:number,radius:number,latitude?:number,longitude?:number,ceiling=Infinity):number|null {
    let high:number|null=null;
    function inspect(walls:Feature[]){
      for(const f of walls){
        if(x+radius<f.x0||x-radius>f.x1||z+radius<f.z0||z-radius>f.z1)continue;
        const b=building(f);
        if(b.minHeight&&b.roof-b.height+b.minHeight>ceiling)continue;
        if((high===null||b.roof>high)&&polygonHit(b,x,z,radius))high=b.roof;
      }
    }
    if(!wallsReady&&radius<=32&&e-w<.25&&n-s<.25&&latitude!==undefined&&longitude!==undefined&&Math.abs(latitude)<84){
      inspect(nearbyWalls(x,z,latitude,longitude));
      return high;
    }
    while(!wallsReady)advance();
    if(radius>side*2){
      for(const cell of cells.values())inspect(cell.buildings);
      return high;
    }
    for(let i=Math.floor((x-radius)/side);i<=Math.floor((x+radius)/side);i++) {
      for(let j=Math.floor((z-radius)/side);j<=Math.floor((z+radius)/side);j++) {
        const bin=bins.get(i+j*65536);
        if(bin)inspect(bin.walls);
      }
    }
    return high;
  }
  function paved(x:number,z:number) {
    while(!ready)advance();
    const bin=bins.get(key(x,z));
    if(!bin)return false;
    for(const {a,b,length,radius} of bin.roads) {
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(length*length)));
      if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<=(radius+.65)**2)return true;
    }
    return roof(x,z,.65)!==null;
  }
  const result={id:data.id,lat,lon,locate,building,cells,roof,paved,installed:localRegions.size,
    trees:data.trees,treesAt,hasParks:data.parks.length>0,hasOrchards:data.parks.some(p=>p.cover==='orchard'),
    park,greenAt,streamed,contains:(y:number,x:number,margin=0)=>near(data,y,x,margin),
    advance,get ready(){return ready;},
    release:()=>{if(surveysByData.get(data)===result)surveysByData.delete(data);}};
  return result;
}

export type CitySurvey=ReturnType<typeof prepare>;

/** Highest occupied level in a horizontal disk, measured above sea level.
 * This query is independent of 3D uploads and the distance culling budget. */
export function cityRoof(lat:number,lon:number,radius=0,ceiling=Infinity):number|null {
  if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(radius)||radius<0)throw new RangeError('Sonde urbaine invalide');
  let high:number|null=null;
  for(const d of cityIndexes(lat,lon,radius+1)){
    const {x,z}=d.locate(lat,lon);
    const roof=d.roof(x,z,radius,lat,lon,ceiling);
    if(roof!==null&&(high===null||high<roof))high=roof;
  }
  return high;
}

// The scanner is transient, so keep its obstacles out of permanent base and
// campaign validation. Walking can pass below an overhang. A landing, recall
// or vertical cable must instead clear the whole column above the ground.
export function flightRoof(lat:number,lon:number,radius:number,head=Infinity){
  const scans=scansActive();
  const altitude=head!==Infinity||scans?surfaceHeight(lat,lon):0;
  const city=cityRoof(lat,lon,radius,altitude+head);
  if(!scans)return city;
  const scan=scanTop({lat,lon,altitude},radius,.28,head);
  return scan===null?city:city===null?scan:Math.max(city,scan);
}

export function cityPaving(lat:number,lon:number,nearby=citySurveys(lat,lon,24)) {
  for(const d of nearby){
    const {x,z}=d.locate(lat,lon);
    if(d.paved(x,z))return true;
  }
  return false;
}
