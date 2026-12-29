import {WGS84} from './geo.ts';
import {mapBytes} from './mapCache.ts';

export const pageCount=96,cellCount=32;
export const cellSize=2000,pageSize=cellCount*cellSize;
export const pole=pageCount*pageSize*.5;
const cells=cellCount*cellCount;
const centre=cellSize*.5,deg=Math.PI/180;
const e=Math.sqrt(WGS84.e2);
const second=(a:number)=>1-e*a;
function tangent(phi:number,sin:number){
  return Math.tan(Math.PI/4+phi*.5)*(second(sin)/second(-sin))**(.5*e);
}
const standard=-71*deg,sine=Math.sin(standard);
const factor=WGS84.a*Math.cos(standard)/Math.sqrt(1-WGS84.e2*sine*sine)/tangent(standard,sine);

/** EPSG:3031. x points to 90°E, y to Greenwich, and the pole is a
 * single point even when the heading crosses 180°. Coordinates in metres. */
export function polarRadius(lat:number){
  const phi=lat*deg;
  return factor*tangent(phi,Math.sin(phi));
}
export function polarGrid(lat:number,lon:number){
  const phi=lat*deg,lambda=lon*deg,s=Math.sin(phi),c=Math.cos(phi);
  const r=factor*tangent(phi,s);
  const scale=c>1e-8?r*Math.sqrt(1-WGS84.e2*s*s)/(WGS84.a*c):.97276901289;
  return {x:r*Math.sin(lambda),y:r*Math.cos(lambda),scale};
}

export type PolarSample={code:number;shore:number;fine:boolean};
// Decimetres within a cell. Match the sub-decimetre offset of the ray
// origins used by the generator so a vertex can never equal an origin.
const sx=.31415926535,sy=.27182818284;
const bins=64;
const band=(x:number)=>Math.max(0,Math.min(bins-1,Math.floor((x+centre*10)*(bins/(cellSize*10)))));
type Region={reference:Uint8Array;offsets:Uint32Array;x:Int16Array;y:Int16Array;u:Int16Array;v:Int16Array;kind:Uint8Array};
const invalid=()=>new RangeError('Secteur de côte antarctique invalide');
const little=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
export const maxPolarBytes=3100000;

/** Packed columns let even the most irregular coasts share the original
 * decoded buffer. No allocation proportional to the number of segments. */
export function polarPage(raw:Uint8Array){
  if(raw.byteLength>maxPolarBytes-5200||raw.byteLength<6)throw invalid();
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  const runs=view.getUint16(0,true);
  const start=2+4*runs;
  if(!runs||runs>cells||start>raw.length)throw invalid();
  const offsets=new Uint32Array(cells+1),reference=new Uint8Array(cells);
  let index=0,edges=0;
  for(let i=0;i<runs;i++){
    const header=view.getUint16(2+i*4,true),count=view.getUint16(4+i*4,true);
    const end=header>>4;
    if(end<index||end>=cells||count&&end!==index)throw invalid();
    reference.fill(header&15,index,end+1);
    offsets.fill(edges,index,end+1);
    edges+=count;
    index=end+1;
  }
  if(index!==cells||start+edges*9!==raw.length)throw invalid();
  offsets[cells]=edges;
  function column(n:number){
    const first=start+n*edges*2;
    if(little&&raw.byteOffset%2===0)return new Int16Array(raw.buffer,raw.byteOffset+first,edges);
    const result=new Int16Array(edges);
    for(let i=0;i<edges;i++)result[i]=view.getInt16(first+i*2,true);
    return result;
  }
  return {reference,offsets,x:column(0),y:column(1),u:column(2),v:column(3),
    kind:raw.subarray(start+edges*8),length:cells,
    byteLength:raw.byteLength+reference.byteLength+offsets.byteLength};
}
export type PolarPage=ReturnType<typeof polarPage>;

export async function decodePolarPage(blob:Blob,expected:number,signal:AbortSignal){
  if(!Number.isInteger(expected)||expected<6||expected>maxPolarBytes-5200)throw invalid();
  signal.throwIfAborted();
  const raw=await mapBytes(blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal}),expected);
  signal.throwIfAborted();
  if(raw.length!==expected)throw invalid();
  return polarPage(raw);
}

type Fan={
  row:number[][];vertical:number[];front:number[][];cost:number;
};
// A busy 2 km cell can contain thousands of very short rock edges.
// Index only the cells actually visited. Restrict distance tests to
// front segments, never the grounding lines of adjoining polygons.
const stride=10,halo=1500;
const block=(n:number)=>Math.max(0,Math.min(stride-1,Math.floor((n+centre*10)*stride/(cellSize*10))));
function partition(p:Region,a:number,b:number):Fan{
  const row=Array.from({length:bins},():number[]=>[]),vertical:number[]=[];
  const front=Array.from({length:stride*stride},():number[]=>[]);
  let cost=0;
  for(let i=a;i<b;i++){
    const x=p.x[i],y=p.y[i],u=x+p.u[i],v=y+p.v[i];
    if((x>sx)!==(u>sx)){vertical.push(i);cost++;}
    const lo=Math.min(y,v),hi=Math.max(y,v);
    if(y!==v)for(let k=band(lo);k<=band(hi);k++){row[k].push(i);cost++;}
    if(p.kind[i]&(p.kind[i]-1))continue;
    const left=block(Math.min(x,u)-halo),right=block(Math.max(x,u)+halo);
    const top=block(hi+halo);
    for(let j=block(lo-halo);j<=top;j++)for(let k=left;k<=right;k++){
      front[j*stride+k].push(i);cost++;
    }
  }
  return {row,vertical,front,cost};
}
function horizontal(p:Region,i:number,x:number,y:number){
  const a=p.y[i],b=a+p.v[i];
  if((a>y)===(b>y))return 0;
  const cut=p.x[i]+(y-a)*p.u[i]/p.v[i];
  return (cut>x)!==(cut>sx)?p.kind[i]:0;
}
function vertical(p:Region,i:number,y:number){
  const a=p.x[i],b=a+p.u[i];
  if((a>sx)===(b>sx))return 0;
  const cut=p.y[i]+(sx-a)*p.v[i]/p.u[i];
  return (cut>y)!==(cut>sy)?p.kind[i]:0;
}
function nearer(p:Region,i:number,x:number,y:number,d2:number){
  const a=x-p.x[i],b=y-p.y[i],dx=p.u[i],dy=p.v[i];
  const t=Math.max(0,Math.min(1,(a*dx+b*dy)/(dx*dx+dy*dy||1)));
  return Math.min(d2,(a-t*dx)**2+(b-t*dy)**2);
}
export function createPolarLookup(){
  const fans=new Map<number,Fan>();
  let total=0;
  function get(p:Region,id:number,k:number){
    const hit=fans.get(id);
    if(hit)return hit;
    const index=partition(p,p.offsets[k],p.offsets[k+1]);
    while(fans.size&&(fans.size>=72||total+index.cost>480000)){
      const first=fans.keys().next().value!;
      total-=fans.get(first)!.cost;
      fans.delete(first);
    }
    total+=index.cost;
    fans.set(id,index);
    return index;
  }
  /** A two-leg parity walk per point, including island holes. An edge
   * shared by two polygons toggles both bits in a single crossing. */
  function query(p:Region,id:number,k:number,x:number,y:number,scale:number,out:PolarSample){
    let code=p.reference[k],d2=halo*halo;
    const a=p.offsets[k],b=p.offsets[k+1];
    if(b-a<=54){
      for(let i=a;i<b;i++){
        code^=vertical(p,i,y)^horizontal(p,i,x,y);
        if(scale&&!(p.kind[i]&(p.kind[i]-1)))d2=nearer(p,i,x,y,d2);
      }
    }else{
      const fan=get(p,id*cells+k,k);
      for(const i of fan.vertical)code^=vertical(p,i,y);
      for(const i of fan.row[band(y)])code^=horizontal(p,i,x,y);
      if(scale)for(const i of fan.front[block(y)*stride+block(x)])d2=nearer(p,i,x,y,d2);
    }
    out.code=code;
    if(scale){
      const meters=Math.sqrt(d2)/10/scale;
      // Preserve a smooth signed shore near the edge. Farther away only
      // the sign is used, with the same 6 km cap as the global coastline.
      const distance=meters<=110?Math.max(.0001,meters):Math.min(6000,110+5890*((meters-110)/20)**2);
      out.shore=code?distance:-distance;
    }
  }
  function clear(){fans.clear();total=0;}
  return {query,clear,status:()=>({cells:fans.size,links:total})};
}
