import * as T from 'three';
import {buildScanContacts,publishContacts,clearContacts} from './planetScanContacts.ts';
import {geoToECEF,wrapLongitude} from './geo.ts';
import {advanceGeo} from './planetGeodesy.ts';
import {tangent,type Chart} from './planetGrid.ts';
import type {PlanetFrame} from './planetFrame.ts';

type Patch={lat:number;lon:number;altitude:number;point:T.Vector3;files:Map<number,File>};
type Tile={patch:Patch;file:File;distance:number};
type Active=NonNullable<Awaited<ReturnType<typeof buildScanContacts>>>;
type Ready={contacts:Active;mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;bytes:number;basis:T.Matrix4;chart?:Chart};
const MiB=1024**2;
const maxFile=4*MiB,capacity=20*MiB;
const number='(-?\\d+(?:\\.\\d+)?)';
const filename=new RegExp('^'+number+'_'+number+'_'+number+'_([012])\\.ply$','i');

// A file contributes only a reference and an ECEF anchor until we get close.
// X/Y/Z in a tile are east/north/up in metres, relative to the filename.
export function scanIndex(files:ArrayLike<File>){
  const patches=new Map<string,Patch>();
  let total=0;
  for(let i=0;i<files.length;i++){
    const file=files[i];
    if(!/\.ply$/i.test(file.name))continue;
    const match=filename.exec(file.name);
    if(!match)throw RangeError('Nom attendu · latitude_longitude_altitude_niveau.ply');
    const [,lat,longitude,altitude,lod]=match.map(Number);
    if(Math.abs(lat)>90||Math.abs(longitude)>180||altitude< -500||altitude>9000)
      throw RangeError('Position invalide · '+file.name);
    if(file.size<64||file.size>maxFile)throw RangeError('Fichier PLY invalide ou supérieur à 4 Mio · '+file.name);
    if(++total>4096)throw RangeError('Sélectionne au plus 4 096 fichiers PLY.');
    const lon=wrapLongitude(longitude),id=[lat,lon,altitude].join('/');
    let patch=patches.get(id);
    if(!patch){
      const p=geoToECEF({lat,lon,altitude});
      patch={lat,lon,altitude,point:new T.Vector3(p.x,p.y,p.z),files:new Map()};
      patches.set(id,patch);
    }
    if(patch.files.has(lod))throw RangeError('Niveau en double · '+file.name);
    patch.files.set(lod,file);
  }
  if(!total)throw RangeError('Aucun relevé PLY trouvé.');
  return {patches:[...patches.values()],total};
}

let selection={patches:[] as Patch[],total:0};
const rejected=new Set<File>();
export function selectScans(files:ArrayLike<File>|null){
  selection=files?scanIndex(files):{patches:[],total:0};
  rejected.clear();clearContacts();
}
export const scanStatus=()=>({files:selection.total,sites:selection.patches.length,errors:rejected.size});

const linear=Float32Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(
  new T.Color(i/255,0,0),T.SRGBColorSpace).r);
const pause=()=>new Promise<void>(resolve=>setTimeout(resolve,0));

// Accept a bounded subset of binary PLY, never an embedded script, URL or
// texture. Reject malformed counts and truncated data before allocating.
export async function decodeScan(buffer:ArrayBuffer,stale:()=>boolean=()=>false){
  const invalid=()=>{throw RangeError('PLY binaire ENU triangulé avec couleurs RVB attendu.');};
  if(buffer.byteLength>maxFile)invalid();
  const header=new TextDecoder('latin1').decode(buffer.slice(0,4096));
  const stop=/^end_header\r?\n/m.exec(header);
  if(!stop)throw RangeError('En-tête PLY invalide.');
  let at=stop.index+stop[0].length;
  const lines=header.slice(0,stop.index).split(/\r?\n/).map(s=>s.trim())
    .filter(s=>s&&!/^(comment|obj_info)\s/.test(s));
  if(lines[0]!=='ply'||lines[1]!=='format binary_little_endian 1.0')invalid();
  const vertices=Number(/^element vertex (\d+)$/.exec(lines[2])?.[1]);
  const faces=Number(/^element face (\d+)$/.exec(lines.at(-2)!)?.[1]);
  if(!(vertices>=3&&vertices<=65535&&faces>=1&&faces<=131072)||
    !/^property list (?:uchar|uint8) (?:int|uint|int32|uint32) vertex_indices$/.test(lines.at(-1)!))invalid();
  const offset=new Map<string,number>();
  let stride=0;
  for(const property of lines.slice(3,-2)){
    const [,type,key]=property.split(' ');
    if(!/^property (?:float|float32|uchar|uint8) \w+$/.test(property)||offset.has(key))invalid();
    const isByte=type==='uchar'||type==='uint8';
    if((isByte&&['x','y','z'].includes(key))||(!isByte&&['red','green','blue'].includes(key)))invalid();
    offset.set(key,stride);
    stride+=isByte?1:4;
  }
  const channels=['x','y','z','red','green','blue'];
  if(channels.some(key=>!offset.has(key))||stride>64||at+stride*vertices+13*faces!==buffer.byteLength)invalid();
  const [x,y,z,r,g,b]=channels.map(key=>offset.get(key)!);
  const position=new Float32Array(3*vertices),color=new Float32Array(3*vertices);
  const indices=new Uint16Array(3*faces);
  const view=new DataView(buffer);
  for(let i=0;i<vertices;i++,at+=stride){
    if(!(i%4096)){if(i)await pause();if(stale())return;}
    const X=view.getFloat32(at+x,true),Y=view.getFloat32(at+y,true),Z=view.getFloat32(at+z,true);
    if(!(X*X+Y*Y+Z*Z<=512**2))invalid();
    position[i*3]=X;position[i*3+1]=Z;position[i*3+2]=-Y;
    color[i*3]=linear[view.getUint8(at+r)];
    color[i*3+1]=linear[view.getUint8(at+g)];
    color[i*3+2]=linear[view.getUint8(at+b)];
  }
  for(let i=0;i<faces;i++){
    if(!(i%8192)){if(i)await pause();if(stale())return;}
    if(view.getUint8(at++)!==3)invalid();
    for(let j=0;j<3;j++,at+=4){
      const k=view.getUint32(at,true);
      if(k>=vertices)invalid();
      indices[i*3+j]=k;
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('color',new T.BufferAttribute(color,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  geometry.computeBoundingSphere();
  return {geometry,bytes:position.byteLength+color.byteLength+indices.byteLength};
}

export class SurveyMeshes {
  readonly root=new T.Group();
  readonly stats={resident:0,bytes:0,drawn:0,loading:false,collisionFaces:0,predicted:0,reused:0};
  private readonly cache=new Map<File,Ready>();
  private source=selection;
  private queue:Tile[]=[];
  private ahead?:Tile;
  private readonly hidden=new Set<File>();
  private predicted=new T.Vector3(Infinity,0,0);
  private anchor=new T.Vector3(Infinity,0,0);
  private generation=0;
  private retry=false;
  private evict(file:File){
    const {mesh,bytes}=this.cache.get(file)!;
    this.stats.bytes-=bytes;
    this.root.remove(mesh);
    mesh.geometry.dispose();mesh.material.dispose();
    this.cache.delete(file);this.hidden.delete(file);
    this.stats.resident=this.cache.size;
  }
  private async prepare(tile:Tile){
    const {patch,file}=tile;
    const generation=this.generation;
    const stale=()=>selection!==this.source||generation!==this.generation||this.ahead?.file!==file&&!this.queue.some(t=>t.file===file);
    this.stats.loading=true;
    try{
      const data=await file.arrayBuffer();
      if(stale())return;
      const decoded=await decodeScan(data,stale);
      if(!decoded)return;
      const {geometry}=decoded;
      const contacts=await buildScanContacts(patch,geometry.attributes.position.array as Float32Array,
        geometry.index!.array as Uint16Array,stale);
      if(!contacts||stale()){geometry.dispose();return;}
      const bytes=decoded.bytes+contacts.bytes;
      while(this.cache.size>=8||this.stats.bytes+bytes>capacity){
        // Keep the visible fallback and its contacts until the next complete
        // frame. Five full patches plus one replacement fit in the budget.
        const victim=[...this.cache.keys()].find(f=>!this.cache.get(f)!.mesh.visible&&!this.queue.some(t=>t.file===f));
        if(!victim){geometry.dispose();return;}
        this.evict(victim);
      }
      const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true}));
      mesh.name='Relevé · '+file.name;
      mesh.matrixAutoUpdate=false;
      mesh.visible=false;
      const basis=tangent(patch.lat,patch.lon).matrix.setPosition(patch.point);
      this.cache.set(file,{mesh,bytes,basis,contacts});
      this.stats.bytes+=bytes;
      this.stats.resident=this.cache.size;
      // Predictive reads prepare both a mesh and its collision index. Neither
      // is eligible for display or contact until this exact LOD is requested.
      if(this.ahead?.file===file){this.hidden.add(file);this.stats.predicted++;}
      this.root.add(mesh);
    }catch{
      if(!stale()){rejected.add(file);this.retry=true;}
    }finally{this.stats.loading=false;}
  }
  update(f:PlanetFrame,chart:Chart){
    this.stats.drawn=0;
    if(this.source!==selection||f.agl>3000){
      if(this.source!==selection||this.cache.size||this.queue.length||this.ahead)this.dispose();
      this.source=selection;
    }
    if(!selection.total||f.agl>3000)return;
    const pos=geoToECEF(f),eye=new T.Vector3(pos.x,pos.y,pos.z);
    const speed=f.speed||0,vertical=f.vertical||0;
    const dt=Math.min(2.5,1100/Math.max(1,Math.hypot(speed,vertical)));
    const lead=Math.hypot(speed,vertical)*dt>40;
    const future=lead?geoToECEF({...advanceGeo(f,f.course??f.heading??0,speed*dt),altitude:f.altitude+vertical*dt}):pos;
    const target=new T.Vector3(future.x,future.y,future.z);
    if(this.retry||this.anchor.distanceToSquared(eye)>16**2||this.predicted.distanceToSquared(target)>64**2||!lead&&this.ahead){
      this.predicted.copy(target);
      this.ahead=undefined;
      this.retry=false;
      this.anchor.copy(eye);
      const queue:Tile[]=[];
      for(const patch of selection.patches){
        const distance=patch.point.distanceTo(eye);
        // One speculative file behind all current requests. Obey the same
        // eight-file limit, byte budget and single asynchronous decoder.
        const ahead=target.distanceTo(patch.point);
        if(lead&&ahead<Math.min(1850,distance-24,this.ahead?.distance??Infinity)){
          const level=ahead<270?2:ahead<810?1:0;
          const file=[level,1,0,2].map(n=>patch.files.get(n)).find(file=>file&&!rejected.has(file));
          const current=distance<270?2:distance<810?1:0;
          if(file&&(distance>2100||level>current))this.ahead={patch,distance:ahead,file};
        }
        if(distance>2100)continue;
        const old=this.queue.find(t=>t.patch===patch);
        const level=distance<(old&&old.file===patch.files.get(2)?320:270)?2:
          distance<(old&&old.file===patch.files.get(1)?910:810)?1:0;
        const file=[level,1,0,2].map(n=>patch.files.get(n)).find(file=>file&&!rejected.has(file));
        if(file)queue.push({patch,distance,file});
      }
      this.queue=queue.sort((a,b)=>a.distance-b.distance).slice(0,5);
      for(const {file} of this.queue){
        if(this.hidden.delete(file))this.stats.reused++;
        if(this.ahead?.file===file)this.ahead=undefined;
      }
    }
    if(!this.stats.loading){
      const next=this.queue.find(tile=>!this.cache.has(tile.file))??
        (this.ahead&&!this.cache.has(this.ahead.file)?this.ahead:undefined);
      if(next)void this.prepare(next);
    }
    const set:Active[]=[];
    this.stats.collisionFaces=0;
    for(const {mesh} of this.cache.values())mesh.visible=false;
    for(const tile of this.queue){
      const active=this.cache.get(tile.file)??[...tile.patch.files.values()].map(file=>this.hidden.has(file)?undefined:this.cache.get(file)).find(Boolean);
      if(!active)continue;
      const mesh=active.mesh;
      if(active.chart!==chart){
        mesh.matrix.multiplyMatrices(chart.inverse,active.basis);
        active.chart=chart;
        mesh.matrixWorldNeedsUpdate=true;
      }
      const distance=tile.patch.point.distanceTo(eye);
      mesh.material.opacity=1-T.MathUtils.smoothstep(distance,1450,1850);
      mesh.visible=mesh.material.opacity>0;
      mesh.material.color.setHex(f.thermal?0x234860:0xffffff);
      if(mesh.visible){
        this.stats.drawn++;
        set.push(active.contacts);
        this.stats.collisionFaces+=active.contacts.count;
      }
    }
    publishContacts(this,set);
  }
  dispose(){
    this.generation++;
    publishContacts(this,[]);this.stats.collisionFaces=0;
    this.queue=[];this.ahead=undefined;this.hidden.clear();
    this.anchor.set(Infinity,0,0);
    for(const file of this.cache.keys())this.evict(file);
    this.stats.drawn=0;
  }
}
