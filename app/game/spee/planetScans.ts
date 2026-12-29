import * as T from 'three';
import {decodeGlbScan,maxGlbBytes,type ScanTile} from './scanGlb.ts';
import {earthBudget} from './earthBudget.ts';
import {buildScanContacts,publishContacts,clearContacts} from './planetScanContacts.ts';
import {wrapLongitude} from './geo.ts';
import {groundECEF,geoid} from './earthDatum.ts';
import {advanceGeo} from './planetGeodesy.ts';
import {tangent,type Chart} from './planetGrid.ts';
import type {PlanetFrame} from './planetFrame.ts';

type Patch={lat:number;lon:number;altitude:number;point:T.Vector3;files:Map<number,File>};
type Tile={patch:Patch;file:File;distance:number};
type Active=NonNullable<Awaited<ReturnType<typeof buildScanContacts>>>;
type Ready={contacts:Active;mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial[]>;bytes:number;basis:T.Matrix4;vertical?:number;chart?:Chart;dispose:()=>void};
const MiB=1024**2;
const maxFile=4*MiB;
const number='(-?\\d+(?:\\.\\d+)?)';
const filename=new RegExp('^'+number+'_'+number+'_'+number+'_([012])\\.(?:ply|glb)$','i');

// A file contributes only a reference and an ECEF anchor until we get close.
// ENU in a PLY, east/up/south in Blender's default +Y up glTF export.
export function scanIndex(files:ArrayLike<File>){
  const patches=new Map<string,Patch>();
  let total=0,glb=0;
  for(let i=0;i<files.length;i++){
    const file=files[i];
    if(!/\.(?:ply|glb)$/i.test(file.name))continue;
    const binary=/\.glb$/i.test(file.name);if(binary)glb++;
    const match=filename.exec(file.name);
    if(!match)throw RangeError('Nom attendu · latitude_longitude_altitude_niveau.ply ou .glb');
    const [,lat,longitude,altitude,lod]=match.map(Number);
    if(Math.abs(lat)>90||Math.abs(longitude)>180||altitude< -500||altitude>9000)
      throw RangeError('Position invalide · '+file.name);
    if(file.size<64||file.size>(binary?maxGlbBytes:maxFile))throw RangeError('Relevé invalide ou trop lourd · PLY 4 Mio, GLB 8 Mio · '+file.name);
    if(++total>4096)throw RangeError('Sélectionne au plus 4 096 fichiers.');
    const lon=wrapLongitude(longitude),id=[lat,lon,altitude].join('/');
    let patch=patches.get(id);
    if(!patch){
      const p=groundECEF({lat,lon,altitude});
      patch={lat,lon,altitude,point:new T.Vector3(p.x,p.y,p.z),files:new Map()};
      patches.set(id,patch);
    }
    if(patch.files.has(lod))throw RangeError('Niveau en double · '+file.name);
    patch.files.set(lod,file);
  }
  if(!total)throw RangeError('Aucun relevé PLY ou GLB trouvé.');
  return {patches:[...patches.values()],total,glb};
}

let selection={patches:[] as Patch[],total:0,glb:0};
const rejected=new Set<File>();
export function selectScans(files:ArrayLike<File>|null){
  selection=files?scanIndex(files):{patches:[],total:0,glb:0};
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
  const offset=new Map<string,number>(),wide=new Set<string>();
  let stride=0;
  for(const property of lines.slice(3,-2)){
    const [,type,key]=property.split(' ');
    if(!/^property (?:float|float32|double|float64|uchar|uint8) \w+$/.test(property)||offset.has(key))invalid();
    const isByte=type==='uchar'||type==='uint8';
    if((isByte&&['x','y','z'].includes(key))||(!isByte&&['red','green','blue'].includes(key)))invalid();
    offset.set(key,stride);
    if(type==='double'||type==='float64')wide.add(key);
    stride+=isByte?1:wide.has(key)?8:4;
  }
  const channels=['x','y','z','red','green','blue'];
  // A quad uses four additional bytes and emits one additional triangle.
  // Infer the exact upper bound before allocating and check per face too.
  const quads=(buffer.byteLength-at-stride*vertices-13*faces)/4;
  if(channels.some(key=>!offset.has(key))||stride>80||quads<0||!Number.isInteger(quads)||quads>faces||faces+quads>131072)invalid();
  const [x,y,z,r,g,b]=channels.map(key=>offset.get(key)!);
  const position=new Float32Array(3*vertices),color=new Float32Array(3*vertices);
  const indices=new Uint16Array(3*(faces+quads));
  const view=new DataView(buffer);
  const coordinate=(k:number,name:string)=>wide.has(name)?view.getFloat64(at+k,true):view.getFloat32(at+k,true);
  for(let i=0;i<vertices;i++,at+=stride){
    if(!(i%4096)){if(i)await pause();if(stale())return;}
    const X=coordinate(x,'x'),Y=coordinate(y,'y'),Z=coordinate(z,'z');
    if(!(X*X+Y*Y+Z*Z<=512**2))invalid();
    position[i*3]=X;position[i*3+1]=Z;position[i*3+2]=-Y;
    color[i*3]=linear[view.getUint8(at+r)];
    color[i*3+1]=linear[view.getUint8(at+g)];
    color[i*3+2]=linear[view.getUint8(at+b)];
  }
  let written=0;
  const ac=new T.Vector3(),bd=new T.Vector3(),normal=new T.Vector3();
  const arm=new T.Vector3(),cross=new T.Vector3(),anchor=new T.Vector3();
  const vector=(v:T.Vector3,end:number,start:number)=>v.fromArray(position,3*end).sub(anchor.fromArray(position,3*start));
  const side=(axis:T.Vector3,end:number,start:number)=>cross.crossVectors(axis,vector(arm,end,start)).dot(normal);
  const batch=quads?2048:8192;
  for(let i=0;i<faces;i++){
    if(!(i%batch)){if(i)await pause();if(stale())return;}
    if(at>=buffer.byteLength)invalid();
    const n=view.getUint8(at++);
    if((n!==3&&n!==4)||at+4*n>buffer.byteLength||written+(n-2)*3>indices.length)invalid();
    const first=written;
    for(let j=0;j<n;j++,at+=4){
      const k=view.getUint32(at,true);
      if(k>=vertices)invalid();
      if(j===3){
        const a=indices[first],b=indices[first+1],c=indices[first+2];
        // Reject folded, degenerate and self-intersecting quads. Never
        // create a collision surface across a missing photogrammetry seam.
        normal.crossVectors(vector(ac,c,a),vector(bd,k,b));
        if(side(ac,b,a)>=0||side(ac,k,a)<=0||side(bd,a,b)<=0||side(bd,c,b)>=0)invalid();
        indices[written++]=a;indices[written++]=c;
      }
      indices[written++]=k;
    }
  }
  if(at!==buffer.byteLength||written!==indices.length)invalid();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('color',new T.BufferAttribute(color,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  geometry.computeBoundingSphere();
  return {geometry,bytes:position.byteLength+color.byteLength+indices.byteLength};
}

async function readPatch(file:File,data:ArrayBuffer,stale:()=>boolean,edge:number):Promise<ScanTile|undefined>{
  if(/\.glb$/i.test(file.name))return decodeGlbScan(data,stale,edge);
  const decoded=await decodeScan(data,stale);
  if(!decoded)return;
  const {geometry,bytes}=decoded;
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true});
  // A geometry using a material array needs a group even for a single PLY.
  geometry.addGroup(0,geometry.index!.count,0);
  return {geometry,materials:[material],bytes,dispose:()=>{geometry.dispose();material.dispose();}};
}

export class SurveyMeshes {
  readonly root=new T.Group();
  readonly stats={resident:0,bytes:0,drawn:0,loading:false,collisionFaces:0,predicted:0,reused:0};
  private readonly cache=new Map<File,Ready>();
  private source=selection;
  private queue:Tile[]=[];
  private ahead:Tile[]=[];
  private deferred=new Set<File>();
  private readonly hidden=new Set<File>();
  private predicted=new T.Vector3(Infinity,0,0);
  private anchor=new T.Vector3(Infinity,0,0);
  private generation=0;
  private retry=false;
  private evict(file:File){
    const {mesh,bytes,dispose}=this.cache.get(file)!;
    this.stats.bytes-=bytes;
    this.root.remove(mesh);
    dispose();
    this.cache.delete(file);this.hidden.delete(file);
    this.stats.resident=this.cache.size;
  }
  private async prepare(tile:Tile){
    const {patch,file}=tile;
    const generation=this.generation;
    const stale=()=>selection!==this.source||generation!==this.generation||!this.ahead.some(t=>t.file===file)&&!this.queue.some(t=>t.file===file);
    this.stats.loading=true;
    let decoded:ScanTile|undefined;
    try{
      const data=await file.arrayBuffer();
      if(stale())return;
      // Bound the sum of decoded textures, GPU mip chains, geometry
      // and contact BVHs. Plain PLY keeps its original 20 MiB envelope.
      const small=earthBudget.limited,capacity=(selection.glb?(small?48:112):20)*MiB;
      const single=selection.patches.length===1;
      const edge=small?512:single?2048:1024;
      decoded=await readPatch(file,data,stale,edge);
      if(!decoded)return;
      const {geometry}=decoded;
      const contacts=await buildScanContacts(patch,geometry.attributes.position.array as Float32Array,
        geometry.index!.array as Uint16Array,stale);
      if(!contacts||stale())return;
      const bytes=decoded.bytes+contacts.bytes;
      while(this.cache.size>=8||this.stats.bytes+bytes>capacity){
        // Keep the visible fallback and its contacts until the next complete
        // frame. Five full patches plus one replacement fit in the budget.
        const spare=[...this.cache.keys()].filter(f=>!this.cache.get(f)!.mesh.visible&&!this.queue.some(t=>t.file===f));
        const victim=spare.find(f=>!this.ahead.some(t=>t.file===f))??
          (this.queue.some(t=>t.file===file)?spare[0]:undefined);
        if(!victim){this.deferred.add(file);return;}
        this.evict(victim);
      }
      const mesh=new T.Mesh(geometry,decoded.materials);
      mesh.name='Relevé · '+file.name;
      mesh.matrixAutoUpdate=false;
      mesh.visible=false;
      const basis=tangent(patch.lat,patch.lon).matrix.setPosition(patch.point);
      this.cache.set(file,{mesh,bytes,basis,contacts,dispose:decoded.dispose});
      decoded=undefined;
      this.stats.bytes+=bytes;
      this.stats.resident=this.cache.size;
      // Predictive reads prepare both a mesh and its collision index. Neither
      // is eligible for display or contact until this exact LOD is requested.
      if(this.ahead.some(t=>t.file===file)){this.hidden.add(file);this.stats.predicted++;}
      this.root.add(mesh);
    }catch{
      if(!stale()){rejected.add(file);this.retry=true;}
    }finally{decoded?.dispose();this.stats.loading=false;}
  }
  update(f:PlanetFrame,chart:Chart){
    this.stats.drawn=0;
    if(this.source!==selection||f.agl>3000){
      if(this.source!==selection||this.cache.size||this.queue.length||this.ahead.length)this.dispose();
      this.source=selection;
    }
    if(!selection.total||f.agl>3000)return;
    const pos=groundECEF(f),eye=new T.Vector3(pos.x,pos.y,pos.z);
    const speed=f.speed||0,vertical=f.vertical||0;
    const dt=Math.min(2.5,1100/Math.max(1,Math.hypot(speed,vertical)));
    const lead=Math.hypot(speed,vertical)*dt>40;
    const future=lead?groundECEF({...advanceGeo(f,f.course??f.heading??0,speed*dt),altitude:f.altitude+vertical*dt}):pos;
    const target=new T.Vector3(future.x,future.y,future.z);
    if(this.retry||this.anchor.distanceToSquared(eye)>16**2||this.predicted.distanceToSquared(target)>64**2||!lead&&this.ahead.length){
      this.predicted.copy(target);
      this.ahead=[];this.deferred.clear();
      this.retry=false;
      this.anchor.copy(eye);
      const queue:Tile[]=[],predictions:Tile[]=[];
      const motion=target.clone().sub(eye),delta=new T.Vector3();
      const length2=motion.lengthSq();
      for(const patch of selection.patches){
        const distance=patch.point.distanceTo(eye);
        // Rank by the closest approach to the swept path, so a high
        // speed pass still finds a fine tile halfway to the projected end.
        if(lead&&length2>0){
          delta.subVectors(patch.point,eye);
          const t=T.MathUtils.clamp(delta.dot(motion)/length2,0,1);
          const ahead=delta.addScaledVector(motion,-t).length();
          if(ahead<Math.min(1850,distance-24)){
            const level=ahead<270?2:ahead<810?1:0;
            const file=[level,1,0,2].map(n=>patch.files.get(n)).find(file=>file&&!rejected.has(file));
            if(file)predictions.push({patch,distance:ahead+80*t,file});
          }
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
      }
      // Three speculative slots leave priority to five requested sites.
      // A stale direction cannot publish either contacts or geometry.
      this.ahead=predictions.sort((a,b)=>a.distance-b.distance).filter(t=>
        !this.queue.some(q=>q.file===t.file)).slice(0,3);
    }
    if(!this.stats.loading){
      const missing=(tile:Tile)=>!this.cache.has(tile.file)&&!this.deferred.has(tile.file);
      const next=this.queue.find(missing)??this.ahead.find(missing);
      if(next)void this.prepare(next);
    }
    const set:Active[]=[];
    this.stats.collisionFaces=0;
    for(const {mesh} of this.cache.values())mesh.visible=false;
    for(const tile of this.queue){
      const active=this.cache.get(tile.file)??[...tile.patch.files.values()].map(file=>this.hidden.has(file)?undefined:this.cache.get(file)).find(Boolean);
      if(!active)continue;
      const mesh=active.mesh;
      if(active.vertical!==geoid.revision()){
        tile.patch.point.copy(groundECEF(tile.patch));
        active.basis.setPosition(tile.patch.point);
        active.vertical=geoid.revision();active.chart=undefined;
      }
      if(active.chart!==chart){
        mesh.matrix.multiplyMatrices(chart.inverse,active.basis);
        active.chart=chart;
        mesh.matrixWorldNeedsUpdate=true;
      }
      const distance=tile.patch.point.distanceTo(eye);
      const opacity=1-T.MathUtils.smoothstep(distance,1450,1850);
      mesh.visible=opacity>0;
      for(const m of mesh.material){m.opacity=opacity;m.color.setHex(f.thermal?0x234860:0xffffff);}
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
    this.queue=[];this.ahead=[];this.hidden.clear();this.deferred.clear();
    this.anchor.set(Infinity,0,0);
    for(const file of this.cache.keys())this.evict(file);
    this.stats.drawn=0;
  }
}
