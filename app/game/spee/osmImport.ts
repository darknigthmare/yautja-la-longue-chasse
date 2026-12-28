// Local-only input. Rebuild every object from public geometry fields so that
// uploader details, address tags, external markup and arbitrary keys never persist.
import {publicDoor,crossingType,type Crossing,streetStyle,type StreetStyle,buildingStyle,coverKind,type BuildingStyle,type Cover} from './osmStyles.ts';
type XY = number[];
type Shape = { id: string; ring: XY[]; holes?: XY[][] };
type Road = StreetStyle & { id: string; line: XY[]; width: number; kind: string; widthSource?: string; bridge?: boolean };
type Building = Shape & BuildingStyle & { height: number; heightSource?: string };
type Row = Record<string, unknown>;
export type OSMExtract = {
  id: string; name: string; file: string;
  source: string; attribution: string; licence: string; licenceUrl: string; attributionUrl: string;
  date: string; crs: string; url?: string; sourceSha256?: string;
  bounds: XY; origin: XY; buildings: Building[]; parks: (Shape & {cover?:Cover})[];
  water: (Shape & { kind?: string })[]; roads: Road[]; coast: { id: string; line: XY[] }[]; trees: XY[];
};
export const OSM_MAX_BYTES = 8 * 1024 * 1024;
const limits = {buildings:3000, roads:5000, parks:300, water:300, coast:5000, trees:2000};
const licence = {
  source:'OpenStreetMap', attribution:'© OpenStreetMap contributors', licence:'ODbL-1.0',
  licenceUrl:'https://opendatacommons.org/licenses/odbl/1-0/',
  attributionUrl:'https://www.openstreetmap.org/copyright', crs:'OGC:CRS84',
};
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Import OSM · '+detail);
}
function row(item: unknown): Row {
  check(item && typeof item==='object' && !Array.isArray(item), 'Objet manquant ou invalide.');
  return item as Row;
}
function list(value: unknown, min: number, max: number): unknown[] {
  check(Array.isArray(value) && value.length>=min && value.length<=max, 'Nombre de points ou d’objets hors limites.');
  return value;
}
function number(value: unknown, min: number, max: number) {
  check(typeof value==='number' && Number.isFinite(value) && value>=min && value<=max, 'Coordonnée ou dimension invalide.');
  return value;
}
function date(value: unknown) {
  if (value==='inconnue') return value;
  check(typeof value==='string' && /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?)?$/.test(value) &&
    value.length<=40 && Number.isFinite(Date.parse(value)) &&
    new Date(value.slice(0,10)).toISOString().slice(0,10)===value.slice(0,10), 'Date de l’extrait invalide.');
  return value;
}
function frame(value: unknown) {
  const b=list(value,4,4);
  const w=number(b[0],-180,180), s=number(b[1],-89,89), e=number(b[2],-180,180), n=number(b[3],-89,89);
  const mx=111320*Math.cos((n+s)*Math.PI/360), my=111320;
  const width=(e-w)*mx, height=(n-s)*my;
  check(width>=40 && height>=40 && width<=2800 && height<=2800 && Math.max(width,height)<=12*Math.min(width,height),
    'Cadre attendu de 40 à 2 800 m par côté, sans traverser l’antéméridien.');
  function point(value: unknown): XY {
    const p=list(value,2,2);
    return [number(p[0],w,e),number(p[1],s,n)];
  }
  return {bounds:[w,s,e,n],point,mx,my};
}

const same = (a: XY,b: XY) => a[0]===b[0] && a[1]===b[1];
const cross = (a: XY,b: XY,c: XY) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function intersects(a: XY,b: XY,c: XY,d: XY) {
  return Math.max(a[0],b[0])>=Math.min(c[0],d[0]) && Math.min(a[0],b[0])<=Math.max(c[0],d[0]) &&
    Math.max(a[1],b[1])>=Math.min(c[1],d[1]) && Math.min(a[1],b[1])<=Math.max(c[1],d[1]) &&
    cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0;
}
function inside(p: XY, ring: XY[]) {
  let yes=false;
  for (let i=1;i<ring.length;i++) {
    const a=ring[i-1], b=ring[i];
    if ((a[1]>p[1])!==(b[1]>p[1]) && (p[0]-a[0])<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])) yes=!yes;
  }
  return yes;
}
function signedArea2(points: XY[]) {
  let area=0;
  for (let i=2;i<points.length;i++) area+=cross(points[0],points[i-1],points[i]);
  return area;
}
function validateRings(rings: XY[][]) {
  for (const [k,r] of rings.entries()) {
    check(same(r[0],r[r.length-1]) && Math.abs(signedArea2(r))>1e-14, 'Contour ouvert ou sans aire.');
    for (let i=1;i<r.length;i++) {
      const a=r[i-1], b=r[i], c=r[i+1]??r[1];
      check(cross(a,b,c)!==0 || (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0, 'Contour replié.');
      for (let j=i+2;j<r.length;j++) {
        if (i===1 && j===r.length-1) continue;
        check(!intersects(a,b,r[j-1],r[j]), 'Contour auto-intersecté.');
      }
    }
    for (let j=0;j<k;j++) {
      const other=rings[j];
      check(j===0 ? inside(r[0],other) : !inside(r[0],other) && !inside(other[0],r),
        'Cour extérieure ou imbriquée.');
      for (let a=1;a<r.length;a++) for (let b=1;b<other.length;b++) {
        check(!intersects(r[a-1],r[a],other[b-1],other[b]), 'Cour croisant un contour.');
      }
    }
  }
}

function normalize(raw: Row): OSMExtract {
  check(raw.source===licence.source && raw.licence===licence.licence && raw.attribution===licence.attribution &&
    raw.crs===licence.crs, 'Source OpenStreetMap, attribution, ODbL 1.0 et CRS84 requis.');
  const id=raw.id, name=raw.name;
  check(typeof id==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length<=48 &&
    id!=='sources' && typeof name==='string' && name.trim() && name.length<=96 &&
    !/[<>\p{C}]/u.test(name), 'Nom ou identifiant de secteur invalide.');
  const {bounds,point,mx,my}=frame(raw.bounds);
  const origin=point(raw.origin);
  check(origin[0]>bounds[0] && origin[0]<bounds[2] && origin[1]>bounds[1] && origin[1]<bounds[3],
    'Origine hors de l’intérieur de l’emprise.');
  let pointsLeft=80000, comparisons=4_000_000, cells=220000;
  function line(value: unknown, closed: boolean) {
    const entries=list(value,closed?4:2,closed?1024:2048);
    pointsLeft-=entries.length;
    check(pointsLeft>=0, 'Plus de 80 000 sommets.');
    const path=entries.map(point);
    for(let i=1;i<path.length;i++) check(!same(path[i-1],path[i]), 'Sommets consécutifs dupliqués.');
    return path;
  }
  function shape(v: Row,key: string): Shape {
    const ring=line(v.ring,true);
    const holes=(v.holes===undefined?[]:list(v.holes,0,24)).map(h=>line(h,true));
    const rings=[ring,...holes];
    const vertices=rings.reduce((n,r)=>n+r.length,0);
    comparisons-=vertices**2;
    const x=ring.map(p=>p[0]), z=ring.map(p=>p[1]);
    // Bound the broad-phase index cost even for a small file of very large polygons.
    cells-=(3+Math.ceil((Math.max(...x)-Math.min(...x))*mx/32))*(3+Math.ceil((Math.max(...z)-Math.min(...z))*my/32));
    check(comparisons>=0 && cells>=0,'Contours trop complexes pour ce secteur.');
    validateRings(rings);
    return holes.length?{id:key,ring,holes}:{id:key,ring};
  }
  function read<T>(layer: Exclude<keyof typeof limits,'trees'>, fn:(v:Row,key:string)=>T) {
    const seen=new Set<string>();
    return list(raw[layer],0,limits[layer]).map(item=>{
      const obj=row(item), key=obj.id;
      check(typeof key==='string' && /^(?:[wr]-?\d+(?:\.\d+){0,2}|sea\d+\.\d+)$/.test(key) &&
        key.length<=48 && !seen.has(key), 'Identifiant géométrique invalide ou dupliqué.');
      seen.add(key);
      return fn(obj,key);
    });
  }
  const buildings=read('buildings',(v,key)=>{
    check(v.heightSource==='height'||v.heightSource==='estimate'||v.heightSource==='levels','Provenance de hauteur manquante.');
    const height=number(v.height,.1,1000);
    const outline=shape(v,key),style=buildingStyle(k=>v[k],height);
    if(v.publicDoor!==undefined&&!style.closed){
      const index=number(v.publicDoor,0,outline.ring.length-2);
      check(Number.isInteger(index),'Sommet de la porte publique invalide.');
      style.publicDoor=index;
    }
    return {...outline,height,heightSource:v.heightSource,...style};
  });
  const roads=read('roads',(v,key)=>{
    check(typeof v.kind==='string' && /^[a-z][a-z_]{0,31}$/.test(v.kind) &&
      (v.widthSource==='width'||v.widthSource==='estimate'),'Type ou largeur de voie invalide.');
    const path=line(v.line,false),style=streetStyle(k=>v[k],v.bridge===true);
    if(v.crossings!==undefined){
      let last=-1;
      style.crossings=list(v.crossings,1,path.length).map(x=>{
        const [index,kind]=list(x,2,2);
        const j=number(index,0,path.length-1);
        check(Number.isInteger(j)&&j>last&&(kind==='marked'||kind==='lights'||kind==='signal'||kind==='stop'),'Passage piéton invalide.');
        last=j;
        return [j,kind];
      });
    }
    return {id:key,line:path,kind:v.kind,width:number(v.width,.1,80),widthSource:v.widthSource,
      ...style,...(v.bridge===true?{bridge:true}:{})};
  });
  const parks=read('parks',(v,key)=>{
    const cover=coverKind(v.cover);
    return {...shape(v,key),...(cover?{cover}:{})};
  });
  const water=read('water',(v,key)=>({...shape(v,key),...(v.kind==='sea'?{kind:'sea'}:{})}));
  const coast=read('coast',(v,key)=>({id:key,line:line(v.line,false)}));
  check(!coast.length || water.some(w=>w.kind==='sea'),'Littoral sans polygone de mer.');
  const trees=list(raw.trees,0,limits.trees).map(point);
  check(buildings.length+roads.length+parks.length>0, 'Aucune voie, empreinte bâtie ou surface verte exploitable.');
  const result:OSMExtract={...licence,id,name:name.trim(),date:date(raw.date),bounds,origin,
    file:id==='monaco'?'osm.json':'osm-'+id+'.json',buildings,roads,parks,water,coast,trees};
  if(raw.sourceSha256!==undefined){
    check(typeof raw.sourceSha256==='string' && /^[a-f0-9]{64}$/.test(raw.sourceSha256),'Empreinte de source invalide.');
    result.sourceSha256=raw.sourceSha256;
  }
  if(raw.url!==undefined){
    check(typeof raw.url==='string' && raw.url.length<=512 && URL.canParse(raw.url),'Adresse source invalide.');
    const u=new URL(raw.url);
    check(u.protocol==='https:' && !u.username && !u.password && !u.search && !u.hash,'Adresse source non publique.');
    result.url=u.href;
  }
  return result;
}

const widths: Record<string,number> = {
  motorway:9,primary:8,secondary:7,tertiary:6,service:3.5,footway:1.8,path:1.4,steps:1.5,
  cycleway:2.5,pedestrian:4,track:3,living_street:4,
};
function measure(text: string | undefined) {
  const match=text?.trim().match(/^([0-9]+(?:[.,][0-9]+)?)\s*m?$/);
  return match?Number(match[1].replace(',','.')):undefined;
}

// Clip only line segments. A road leaving and re-entering the window must
// remain two pieces, never an invented segment across the gap.
function clipped(path: XY[], [w,s,e,n]: XY) {
  const pieces: XY[][]=[];
  let current: XY[]=[];
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1], dx=path[i][0]-x, dy=path[i][1]-y;
    let lo=0, hi=1;
    for(const [p,q] of [[-dx,x-w],[dx,e-x],[-dy,y-s],[dy,n-y]]){
      if(p<0) lo=Math.max(lo,q/p);
      else if(p>0) hi=Math.min(hi,q/p);
      else if(q<0) hi=-1;
    }
    if(lo>=hi) {current=[];continue;}
    const at=(t:number)=>[Math.max(w,Math.min(e,x+t*dx)),Math.max(s,Math.min(n,y+t*dy))];
    const a=lo===0?path[i-1]:at(lo), b=hi===1?path[i]:at(hi);
    if(same(a,b)) continue;
    if(!current.length || !same(current[current.length-1],a)){
      current=[a];pieces.push(current);
    }
    current.push(b);
    if(hi<1) current=[];
  }
  return pieces;
}

function xml(text: string, filename: string): Row {
  check(typeof DOMParser!=='undefined','Le navigateur doit prendre en charge les fichiers XML.');
  const cleaned=text.replace(/^<\?xml\s+[^?<>]*\?>/i,'').replace(/<!--(?:[^-]|-(?!-))*-->/g,'');
  check(!/<!|<\?|\bxmlns\s*[:=]/i.test(cleaned),'Déclarations ou espaces de noms XML non pris en charge.');
  let count=0;
  for(const match of cleaned.matchAll(/<([^\s/>]*)/g)) {
    check(++count<=260000 && /^(?:osm|bounds|node|way|nd|tag|relation|member|note|meta|)$/.test(match[1]),
      'XML trop complexe ou élément non pris en charge.');
  }
  const doc=new DOMParser().parseFromString(cleaned,'application/xml'), root=doc.documentElement;
  check(!doc.querySelector('parsererror') && root.tagName==='osm' && root.getAttribute('version')==='0.6',
    'Fichier .osm XML 0.6 attendu.');
  const elements=Array.from(root.children);
  const boxes=elements.filter(el=>el.tagName==='bounds');
  check(boxes.length===1 && elements.length<=65000,'Une emprise bounds et au plus 65 000 éléments sont requis.');
  function decimal(el:Element,key:string) {
    const value=el.getAttribute(key);
    check(value && /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value), 'Coordonnée XML absente ou invalide.');
    return Number(value);
  }
  const {bounds,mx,my}=frame(['minlon','minlat','maxlon','maxlat'].map(k=>decimal(boxes[0],k)));
  const [w,s,e,n]=bounds;
  const inBounds=([x,y]:XY)=>x>=w && x<=e && y>=s && y<=n;
  const origin=[(w+e)/2,(s+n)/2];
  const nodes=new Map<string,XY>(), ways=new Set<string>();
  const layers:Record<keyof typeof limits, unknown[]>={buildings:[],roads:[],parks:[],coast:[],trees:[],water:[]};
  function add(layer:keyof typeof limits, object:unknown) {
    check(layers[layer].length<limits[layer], 'Trop d’objets dans la couche '+layer+'.');
    layers[layer].push(object);
  }
  function ref(el:Element,key='id') {
    const value=el.getAttribute(key);
    check(value && /^-?[1-9]\d{0,17}$/.test(value),'Identifiant OSM manquant ou invalide.');
    return value;
  }
  function tags(el:Element) {
    const allowed=/^(?:entrance|access|maxspeed|crossing|crossing:signals|crossing:markings|natural|highway|waterway|landuse|leisure|location|tunnel|area|bridge|bridge:clearance|ele|oneway|building|building:(?:levels|material|colou?r)|roof:(?:shape|height|colou?r)|min_height|height|width|type)$/;
    const values:Record<string,string>=Object.create(null);
    for(const tag of el.children){
      const key=tag.getAttribute('k');
      if(tag.tagName==='tag' && key && allowed.test(key)) {
        const value=tag.getAttribute('v');
        check(value && value.length<=80 && !Object.hasOwn(values,key), 'Tag OSM ambigu ou invalide.');
        values[key]=value;
      }
    }
    return values;
  }
  const doors=new Set<XY>(),privateDoors=new Set<XY>(),pedestrians=new Map<XY,Crossing>();
  for(const el of elements){
    if(el.tagName!=='node') continue;
    const id=ref(el);
    check(!nodes.has(id) && nodes.size<50000, 'Nœud dupliqué ou plus de 50 000 nœuds.');
    const pt=[number(decimal(el,'lon'),-180,180),number(decimal(el,'lat'),-90,90)];
    nodes.set(id,pt);
    if(!inBounds(pt))continue;
    const t=tags(el),get=(k:string)=>t[k];
    if(t.natural==='tree')add('trees',pt);
    if(publicDoor(get))doors.add(pt);
    else if(t.entrance)privateDoors.add(pt);
    const crossing=crossingType(get);
    if(crossing)pedestrians.set(pt,crossing);
  }
  for(const el of elements){
    if(el.tagName!=='way' && el.tagName!=='relation') continue;
    const t=tags(el);
    check(t.natural!=='coastline','Préparer le littoral et les bassins avec spee-osm-import.py.');
    const building=t.building && !['no','construction','ruins'].includes(t.building) && t.location!=='underground';
    const water=t.natural==='water' || t.waterway==='riverbank' || ['reservoir','basin'].includes(t.landuse) || t.leisure==='swimming_pool';
    const cover=coverKind(t.landuse)??coverKind(t.natural)??coverKind(t.leisure);
    const park=cover||t.leisure==='nature_reserve';
    if(el.tagName==='relation'){
      check(t.type!=='multipolygon' || !(building||water||park),'Préparer les multipolygones XML avec spee-osm-import.py.');
      continue;
    }
    const key='w'+ref(el);
    check(!ways.has(key) && ways.size<10000, 'Voie dupliquée ou plus de 10 000 voies.');
    ways.add(key);
    const road=t.highway && t.area!=='yes' && (!t.tunnel || t.tunnel==='no') &&
      !['construction','proposed','services','rest_area'].includes(t.highway);
    if(!(building||water||park||road)) continue;
    const path:XY[]=[];
    for(const nd of el.children){
      if(nd.tagName!=='nd') continue;
      const p=nodes.get(ref(nd,'ref'));
      check(p,'Nœud de voie manquant. Exporter les voies avec tous leurs nœuds.');
      check(path.length<2048,'Voie XML trop complexe.');
      if(!path.length || !same(path[path.length-1],p)) path.push(p);
    }
    check(path.length>=2,'Voie sans tracé exploitable.');
    if(road){
      const width=measure(t.width);
      for(const [i,line] of clipped(path,bounds).entries()){
        const crossings:[number,Crossing][]=[];
        line.forEach((p,j)=>{const kind=pedestrians.get(p);if(kind)crossings.push([j,kind]);});
        add('roads',{id:key+'.'+i,line,kind:t.highway,...crossings.length&&{crossings},width:width??(Object.hasOwn(widths,t.highway)?widths[t.highway]:5),
          ...streetStyle(k=>t[k],!!t.bridge&&t.bridge!=='no'),widthSource:width===undefined?'estimate':'width',bridge:!!t.bridge && t.bridge!=='no'});
      }
    }
    if(!(building||water||park) || !path.every(inBounds)) continue;
    if(!same(path[0],path[path.length-1])) {
      check(!building && !water,'Le contour du bâtiment ou du plan d’eau est ouvert.');
      continue;
    }
    const outline={id:key+'.0.0',ring:path};
    if(building){
      const height=measure(t.height), levels=measure(t['building:levels']);
      const area=Math.abs(signedArea2(path))*.5*mx*my;
      const estimate=area<40?3:area<100?6:area<240?10:15;
      const total=height??(levels===undefined?estimate:levels*3);
      const style=buildingStyle(k=>t[k],total),index=path.findIndex(p=>doors.has(p));
      if(!style.closed&&index>=0)style.publicDoor=index;
      else if(path.some(p=>privateDoors.has(p)))style.closed=true;
      add('buildings',{...outline,height:total,...style,
        heightSource:height!==undefined?'height':levels!==undefined?'levels':'estimate'});
    } else add(water?'water':'parks',water||!cover?outline:{...outline,cover});
  }
  const title=filename.split(/[\\/]/).pop()?.replace(/\.(?:osm|xml)$/i,'').trim();
  const name=title && /^[\p{L}\p{N} _.'’()-]{1,60}$/u.test(title)?title:'Secteur OSM';
  const base=elements.find(el=>el.tagName==='meta')?.getAttribute('osm_base');
  // Local display ID only. The persistent map ID is computed from all retained data by the depot.
  const id='local-'+bounds.map(value=>Math.round((value+180)*1e7).toString(36)).join('-');
  return {...licence,id,name,bounds,origin,date:base||'inconnue',...layers};
}

export function readOSM(text: string, filename: string): OSMExtract {
  check(typeof text==='string' && text.length<=OSM_MAX_BYTES && new TextEncoder().encode(text).length<=OSM_MAX_BYTES,
    'Fichier limité à 8 Mio.');
  check(typeof filename==='string' && filename.length<=256 && /\.(osm|xml|json)$/i.test(filename),
    'Choisir un fichier .osm ou JSON SPEE.');
  const input=text.trim();
  check(input && !input.includes('\u0000'),'Fichier vide ou binaire.');
  if(/\.(?:osm|xml)$/i.test(filename)) return normalize(xml(input,filename));
  let raw: unknown;
  try {raw=JSON.parse(input);} catch {throw new Error('Import OSM · JSON illisible.');}
  return normalize(row(raw));
}
