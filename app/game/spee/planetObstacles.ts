import type {Crossing,StreetStyle} from './osmStyles.ts';
import signs from './data/osm-traffic.json' with {type:'json'};
import { WGS84, MONACO, OSM_SITES, wrapLongitude } from './geo.ts';
import { localRegions, osmRegion, polygonHit, type City, type GroundPoint } from './osm.ts';
import {planInterior,roomOf,roomVolumes} from './planetRooms.ts';
import {roofContact} from './roofServices.ts';
import {roofSurface} from './planetRoofs.ts';
import { hasPlanetDEM, planetDemRevision } from './planetDEM.ts';
import {scansActive,scanTop} from './planetScanContacts.ts';
import { legacyCoast,surfaceHeight } from './planetSurface.ts';
import {estimatedRegions,streamedRegions,waterRevision,type Survey} from './streamedRegions.ts';

export {streamedRegions,type Survey};
type Outline=Survey['buildings'][number];
type Road=Survey['roads'][number];
type Bounds={x0:number;x1:number;z0:number;z1:number};
type Feature=Bounds & {record:Outline; revision?:number; projected?:City['buildings'][number]};
export type RoadPiece={a:GroundPoint;b:GroundPoint;left:GroundPoint;right:GroundPoint;kind:string;
  width:number;radius:number;offset:number;length:number;deck?:BridgeDeck;oneway?:1|-1;speedKmh?:number;startMark?:Crossing;endMark?:Crossing};
type BridgeDeck={length:number;start:number;end:number;rise:number;crest?:number;source?:'ele'|'clearance'};
export const slabThickness=.36,parapetHeight=.92,parapetWidth=.12,pierRadius=.46;
// Place supports away from both landings and leave the middle span open.
// The interval is shared by rendering and the collision broad phase.
export function pierSpacing(deck:BridgeDeck){
  return deck.length/(2*Math.floor(deck.length/54)+1);
}
// The same grade breaks drive the road mesh, tyres and foot contacts.
export const approachRun=(deck:BridgeDeck)=>deck.crest===undefined?deck.rise/.28:
  Math.min(deck.length*.45,Math.max(1,(deck.crest-Math.min(deck.start,deck.end))/.28));
export function deckHeight(deck:BridgeDeck,distance:number){
  const {start,end,length,rise}=deck;
  if(deck.crest!==undefined){
    const run=approachRun(deck);
    if(distance<run)return start+.075+(deck.crest-start-.075)*distance/run;
    if(length-distance<run)return end+.075+(deck.crest-end-.075)*(length-distance)/run;
    return deck.crest;
  }
  return start+(end-start)*distance/length+.075+Math.min(rise,.28*distance,.28*(length-distance));
}
export type Volume={kind:'bridge'|'roof'|'inside'|'steps'|'quay';base:number;top:number;inside:boolean;grade:number;peak?:number};
/** Kinds of way that carry rails: no wheel, no walker, no lamp. */
export const tracks=new Set(['rail','siding','metro','tram']);
/** Metres above terrain or deck. Tram rail heads lie flush in the paved groove. */
export function trackLevel(piece:RoadPiece){
  return piece.kind==='tram'?(piece.deck?0:.055+.024):(piece.deck?0:.055)+.15;
}
const paths=new Set([...tracks,'footway','pedestrian','steps','path','track','cycleway']);
/** A surveyed square or platform, in the plane of its survey. */
export type PavedArea=Bounds & {kind:'square'|'platform';ring:GroundPoint[];holes:GroundPoint[][]};
/** How far a station platform stands over its track. */
export const platformHeight=.55;
/** One climbs onto a platform in three strides: metres around it, and height reached. */
const strides=[[1.3,.19],[.65,.37],[0,platformHeight]] as const;
export type CityCell=Bounds & {buildings:Feature[];roads:RoadPiece[];squares:PavedArea[]};
const districts=OSM_SITES.map(site=>osmRegion(site)!);
// The larger single survey contains the three coastal districts. Merging
// the clipped extracts into it would duplicate walls along their borders.
const riviera=osmRegion({...MONACO,id:'riviera'})!;
const surveys=[riviera,...districts.filter(d=>!['cap-d-ail','monaco','roquebrune'].includes(d.id))];
/** Side of a square of the survey, in metres. */
export const side=224;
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

export function mappedDistrict(lat:number,lon:number,margin:number){
  for(const d of localRegions.values())if(near(d,lat,lon,margin))return true;
  return surveys.some(d=>near(d,lat,lon,margin));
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
  for(const d of estimatedRegions.values())if(near(d,lat,lon,margin))hits.push(at(d,true));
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
  const rails:RoadPiece[]=[],platforms:PavedArea[]=[];
  // Render each outline or road segment exactly once. Neighbouring cells
  // also reference the same feature for the CPU collision broad phase.
  const bins=new Map<number,{walls:Feature[];roads:RoadPiece[];squares:PavedArea[]}>();
  function assign(bounds:Bounds,wall?:Feature,road?:RoadPiece,square?:PavedArea) {
    const {x0,x1,z0,z1}=bounds;
    const k=key((x0+x1)/2,(z0+z1)/2);
    let cell=cells.get(k);
    if(!cell){
      cell={x0,x1,z0,z1,buildings:[],roads:[],squares:[]};
      cells.set(k,cell);
    }
    cell.x0=Math.min(cell.x0,x0);cell.x1=Math.max(cell.x1,x1);
    cell.z0=Math.min(cell.z0,z0);cell.z1=Math.max(cell.z1,z1);
    if(wall)cell.buildings.push(wall);
    if(road)cell.roads.push(road);
    if(square)cell.squares.push(square);
    for(let i=Math.floor(x0/side);i<=Math.floor(x1/side);i++) {
      for(let j=Math.floor(z0/side);j<=Math.floor(z1/side);j++) {
        const k=i+j*65536;
        let bin=bins.get(k);
        if(!bin){bin={walls:[],roads:[],squares:[]};bins.set(k,bin);}
        if(wall)bin.walls.push(wall);
        if(road)bin.roads.push(road);
        if(square)bin.squares.push(square);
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
  const rows=new Map<number,[number,number][]>();
  /** Rows of trees along the larger streets of a town whose trees nobody surveyed: an evocation, the street itself is real. */
  function avenue({line,kind,width,bridge}:Road){
    const share=kind==='primary'||kind==='secondary'?.62:kind==='tertiary'?.34:0;
    if(!share||bridge||line.length<2||permanentDistrict(line[0][1],line[0][0]))return;
    const draw=(a:number,b:number)=>((Math.imul(Math.round(a*1e5),0x5f356495)^Math.imul(Math.round(b*1e5),0x6c078965))>>>0)/4294967296;
    if(draw(line[0][0]*.02,line[0][1]*.02)>share)return;
    let left=4.5;
    for(let i=1;i<line.length;i++){
      const [x0,y0]=line[i-1],[x1,y1]=line[i],kx=111320*Math.cos(y0*rad),dx=(x1-x0)*kx,dy=(y1-y0)*110574,length=Math.hypot(dx,dy);
      for(;left<length;left+=9){
        const t=left/length,off=width*.5+Math.min(.95,width*.15)+.9;
        for(const side of [-1,1]){
          const lon=x0+(x1-x0)*t-side*dy/length*off/kx,lat=y0+(y1-y0)*t+side*dx/length*off/110574;
          if(draw(lon,lat)>.86)continue;
          const p=project([lon,lat]),k=key(p.x,p.z);let group=rows.get(k);
          if(!group)rows.set(k,group=[]);
          group.push([lon,lat]);
        }
      }
      left-=length;
    }
  }
  function* rowsAt(latitude:number,longitude:number){
    const {x,z}=locate(latitude,longitude);
    for(let i=Math.floor((x-42)/side);i<=Math.floor((x+42)/side);i++)for(let j=Math.floor((z-42)/side);j<=Math.floor((z+42)/side);j++){
      const row=rows.get(i+j*65536);if(row)yield* row;
    }
  }
  function* treesAt(latitude:number,longitude:number){
    const {x,z}=locate(latitude,longitude);
    for(let i=Math.floor((x-42)/side);i<=Math.floor((x+42)/side);i++){
      for(let j=Math.floor((z-42)/side);j<=Math.floor((z+42)/side);j++){
        const grove=groves.get(i+j*65536);
        if(grove)yield* grove;
      }
    }
  }
  let wallsReady=false,ready=false,hasPlatforms=false;
  // Index the handful of marked bridges independently. A cold landing
  // probe must not project all the unrelated streets, parks and trees.
  const bridges=data.roads.filter(r=>r.bridge);
  const hasBridges=!!bridges.length;
  let spansReady=!hasBridges;
  function* indexBridges(){
    for(const record of bridges)yield* street(record);
    spansReady=true;
  }
  const spans=indexBridges();
  function* index() {
    let count=0;
    for(const record of data.buildings){
      if(++count===96){yield;count=0;}
      const feature=outline(record);
      if(!feature)continue;
      assign(feature,feature);
    }
    wallsReady=true;probe=undefined;
    while(!spansReady){spans.next();if(!spansReady)yield;}
    for(const record of data.roads)if(!record.bridge)yield* street(record);
    if(streamed&&data.trees.length<40)for(const record of data.roads){avenue(record);if(++count>=256){yield;count=0;}}
    for(const {kind,ring,holes} of data.squares??[]){
      if(streamed&&permanentDistrict(ring[0][1],ring[0][0]))continue;
      const area:PavedArea={kind,ring:polygon(ring),holes:(holes??[]).map(polygon),x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity};
      for(const {x,z} of area.ring){area.x0=Math.min(area.x0,x);area.x1=Math.max(area.x1,x);area.z0=Math.min(area.z0,z);area.z1=Math.max(area.z1,z);}
      if(kind==='platform'){hasPlatforms=true;platforms.push(area);}
      assign(area,undefined,undefined,area);
      if(++count>=32){yield;count=0;}
    }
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
  const updates=new WeakMap<BridgeDeck,()=>void>();
  let segments=0;
  // Immutable district extracts retain their original manifests. The
  // companion table is generated from the same five verified PBF sources.
  const closed=new Set<Outline>();
  if(surveys.includes(data))for(const i of (signs.closed as Record<string,number[]>)[data.id]??[]){
    closed.add(data.buildings[i]);
  }
  const signals=surveys.includes(data)?(signs.districts as unknown as Record<string,Record<string,StreetStyle>>)[data.id]:undefined;
  function* street(road:Road) {
    const {width,kind,line,bridge,elevation,clearance}=road;
    const {oneway,speedKmh,crossings}=signals?.[road.id]??road;
    if(line.length<2||width<=0)return;
    let a=project(line[0]),offset=0;
    let previous:RoadPiece|undefined;
    const marks=crossings&&new Map(crossings);
    const deck:BridgeDeck|undefined=bridge?{start:0,end:0,length:0,rise:0}:undefined;
    if(deck){
      let revision=-Infinity;
      const banks=()=>{
        const current=hasPlanetDEM()?planetDemRevision():-3-waterRevision();
        if(current!==revision){
          revision=current;
          const [x,y]=line[0],[u,v]=line.at(-1)!;
          deck.start=surfaceHeight(y,x);deck.end=surfaceHeight(v,u);
          delete deck.crest;delete deck.source;
          const high=Math.max(deck.start,deck.end);
          // Ignore elevations inconsistent with both banks or obviously
          // authored in a different datum. Clearance references the underside.
          if(elevation!==undefined&&elevation>high+.075&&elevation-high<=300){
            deck.crest=elevation;deck.source='ele';
          }else if(clearance!==undefined&&clearance>0&&clearance<=300){
            const mid=Math.floor((line.length-1)/2),a=line[mid],b=line[mid+1];
            const t=line.length%2?0:.5;
            const h=surfaceHeight(a[1]+(b[1]-a[1])*t,a[0]+(b[0]-a[0])*t);
            if(h+clearance+slabThickness>high+.075){
              deck.crest=h+clearance+slabThickness;deck.source='clearance';
            }
          }
        }
      };
      updates.set(deck,banks);banks();
    }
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
      const piece:RoadPiece={a,b,width,kind,length,offset,radius,left:normal,right:normal,deck,oneway,speedKmh,startMark:marks?.get(i-1),endMark:marks?.get(i)};
      if(tracks.has(kind))rails.push(piece);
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
    if(deck){deck.length=offset;deck.rise=Math.min(5.2,.10*offset);}
  }
  function building(f:Feature) {
    const revision=legacyCoast()?-2:hasPlanetDEM()?planetDemRevision():-3-waterRevision();
    if(f.projected&&f.revision===revision)return f.projected;
    const {height,ring,holes}=f.record;
    let base=Infinity,top=-Infinity;
    for(const [lon,lat] of ring) {
      const h=surfaceHeight(lat,lon);
      base=Math.min(h,base);top=Math.max(h,top);
    }
    f.revision=revision;
    // Under a street of the plain a tunnel has no hill to enter: nothing stands there.
    // The hill may rise ahead, or on one side of a way that runs along a valley.
    const {mouth}=f.record,rises=(lon:number,lat:number)=>surfaceHeight(lat,lon)-base>=5;
    const flat=!!mouth&&![mouth.inward,...mouth.beside].some(p=>rises(p[0],p[1]));
    const shape={...f.record,flat,base,roof:top+height,ring:polygon(ring),holes:holes?.map(polygon)??[]};
    if(!closed.has(f.record))planInterior(shape,ring);
    return f.projected=shape;
  }
  function roof(x:number,z:number,radius:number,latitude?:number,longitude?:number,ceiling=Infinity):number|null {
    let high:number|null=null;
    function inspect(walls:Feature[]){
      for(const f of walls){
        if(x+radius<f.x0||x-radius>f.x1||z+radius<f.z0||z-radius>f.z1)continue;
        const b=building(f);
        if(b.flat)continue;
        if(b.minHeight&&b.roof-b.height+b.minHeight>ceiling)continue;
        if((high===null||b.roof+2.32>high)&&polygonHit(b,x,z,radius)){
          const roof=b.roof+roofContact(b,x,z,radius);
          if(high===null||roof>high)high=roof;
        }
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
  function volumes(x:number,z:number,radius:number,visit:(v:Volume)=>void,onlyBridges=false,point?:{lat:number;lon:number}){
    if(onlyBridges&&!hasBridges)return;
    while(!spansReady)spans.next();
    function walls(features:Feature[]){
      for(const f of features){
        if(x+radius<f.x0||x-radius>f.x1||z+radius<f.z0||z-radius>f.z1)continue;
        const b=building(f);
        if(b.flat)continue;
        const inside=polygonHit(b,x,z);
        if(!inside&&!polygonHit(b,x,z,radius))continue;
        const surface=roofSurface(b,x,z);
        const room=roomOf(b);
        const rise=roofContact(b,x,z,radius,false);
        if(rise)visit({kind:'roof',base:b.roof,top:b.roof+rise,inside:false,grade:Infinity});
        if(room){
          roomVolumes(room,x,z,radius,inside,surface.height,surface.grade,visit);
          continue;
        }
        visit({kind:'roof',base:b.minHeight?b.roof-b.height+b.minHeight:-Infinity,top:surface.height,
          inside,grade:surface.grade});
      }
    }
    const local=!onlyBridges&&!wallsReady&&point&&radius<=32&&e-w<.25&&n-s<.25&&Math.abs(point.lat)<84;
    if(local)walls(nearbyWalls(x,z,point.lat,point.lon));
    else if(!onlyBridges)while(!wallsReady)advance();
    for(let i=Math.floor((x-radius)/side);i<=Math.floor((x+radius)/side);i++){
      for(let j=Math.floor((z-radius)/side);j<=Math.floor((z+radius)/side);j++){
        const bin=bins.get(i+j*65536);
        if(!bin)continue;
        if(!onlyBridges&&!local)walls(bin.walls);
        if(!onlyBridges&&hasPlatforms&&point)for(const area of bin.squares){
          const wide=radius+strides[0][0];
          if(area.kind!=='platform'||x+wide<area.x0||x-wide>area.x1||z+wide<area.z0||z-wide>area.z1)continue;
          const ground=surfaceHeight(point.lat,point.lon);
          for(const [around,height] of strides)if(polygonHit(area,x,z,radius+around))visit({kind:'quay',base:-Infinity,top:ground+height,inside:polygonHit(area,x,z,around),grade:0});
        }
        if(!hasBridges)continue;
        for(const piece of bin.roads){
          const {deck,a,b,length,offset}=piece;
          if(!deck||!deck.length)continue;
          const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
          const u=(x-a.x)*dx+(z-a.z)*dz;
          const across=Math.abs((z-a.z)*dx-(x-a.x)*dz);
          const gap=Math.max(0,across-piece.radius);
          if(gap>radius)continue;
          const reach=Math.sqrt(radius*radius-gap*gap);
          if(u< -reach||u>length+reach)continue;
          updates.get(deck)!();
          const d=offset+Math.max(0,Math.min(length,u));
          const top=deckHeight(deck,d),slope=(deck.end-deck.start)/deck.length;
          const k=approachRun(deck);
          const grade=deck.crest===undefined?Math.abs(slope+(d<k?.28:deck.length-d<k?-.28:0)):
            d<k?(deck.crest-deck.start-.075)/k:deck.length-d<k?(deck.crest-deck.end-.075)/k:0;
          // The pilot samples the centre. The hull and the ceiling test use
          // both extrema of the swept interval, including slope changes.
          const left=offset+Math.max(0,u-reach),right=offset+Math.min(length,u+reach);
          const a0=deckHeight(deck,left),a1=deckHeight(deck,right);
          let peak=Math.max(a0,a1);
          if(k>left&&k<right)peak=Math.max(peak,deckHeight(deck,k));
          if(deck.length-k>left&&deck.length-k<right)peak=Math.max(peak,deckHeight(deck,deck.length-k));
          visit({kind:'bridge',base:Math.min(a0,a1)-slabThickness,top,peak,
            inside:gap===0&&u>=-1e-6&&u<=length+1e-6,grade});
          if(piece.radius>=.9&&across+radius>=piece.radius-parapetWidth){
            visit({kind:'bridge',base:top,top:top+parapetHeight,peak:peak+parapetHeight,
              inside:false,grade:Infinity});
          }
          if(across<=radius+pierRadius&&deck.length>=54){
            const interval=pierSpacing(deck);
            for(let k=Math.max(1,Math.ceil((left-pierRadius)/interval));k*interval<=right+pierRadius;k++){
              const d=k*interval;
              if(d>=deck.length-.001||d<offset||d>=offset+length||
                Math.hypot(across,u+offset-d)>radius+pierRadius)continue;
              visit({kind:'bridge',base:-Infinity,top:deckHeight(deck,d)-slabThickness,inside:false,grade:Infinity});
            }
          }
        }
      }
    }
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
    if(bin.squares.some(a=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1&&polygonHit(a,x,z)))return true;
    return roof(x,z,.65)!==null;
  }
  function entrance(x:number,z:number,altitude:number,onLevel:boolean){
    if(!ready)return;
    const radius=60;
    let found:{distance:number;text:string}|undefined;
    for(let i=Math.floor((x-radius)/side);i<=Math.floor((x+radius)/side);i++){
      for(let j=Math.floor((z-radius)/side);j<=Math.floor((z+radius)/side);j++){
        const bin=bins.get(i+j*65536);
        if(!bin)continue;
        for(const f of bin.walls){
          if(x+radius<f.x0||x-radius>f.x1||z+radius<f.z0||z-radius>f.z1)continue;
          const house=building(f),room=roomOf(house);
          if(!room)continue;
          if(onLevel){
            if(!polygonHit(house,x,z))continue;
            const floor=1+Math.floor((altitude-room.base+.02)/room.floor);
            return {distance:0,text:'Intérieur simulé · niveau '+Math.min(room.levels,Math.max(1,floor))+'/'+room.levels+(room.terrace===undefined?'':' · escalier vers le toit')};
          }
          const dx=room.front.x-x,dz=room.front.z-z,distance=Math.hypot(dx,dz);
          if(distance>(found?.distance??radius))continue;
          const bearing=(Math.round(Math.atan2(dx,-dz)*180/Math.PI)+360)%360;
          found={distance,text:(room.publicDoor!==undefined?'Entrée publique OSM · ':'Entrée simulée · ')+Math.round(distance)+' m · cap '+bearing+'°'};
        }
      }
    }
    return found;
  }
  const result={id:data.id,lat,lon,locate,building,entrance,cells,rails,platforms,roof,paved,volumes,hasBridges,refreshDeck:(deck:BridgeDeck)=>updates.get(deck)!(),installed:localRegions.size,
    trees:data.trees,/** Square of 224 m of the survey: what stands in the streets is laid from it. */ square:(i:number,j:number)=>bins.get(i+j*65536),fittings:data.fittings??[],treesAt,rowsAt,hasParks:data.parks.length>0,hasOrchards:data.parks.some(p=>p.cover==='orchard'),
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
    if(d.hasBridges)d.volumes(x,z,radius,v=>{
      const top=v.peak??v.top;
      if(v.base<=ceiling&&(high===null||top>high))high=top;
    },true);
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

export function entranceHint(lat:number,lon:number,altitude:number,deck?:string){
  const indoors=deck==='inside'||deck==='steps';
  if(deck&&!indoors)return;
  let found:{distance:number;text:string}|undefined;
  for(const d of cityIndexes(lat,lon,60)){
    const {x,z}=d.locate(lat,lon);
    const hint=d.entrance(x,z,altitude,indoors);
    if(hint&&(!found||hint.distance<found.distance))found=hint;
  }
  return found?.text;
}
