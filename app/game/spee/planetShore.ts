import data from './data/planetShore.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';

type Outline={bbox:number[];rings:Int32Array[]};
let polygons:Outline[]|undefined;

/** Lossless delta decoding in source microdegrees, shared with the orbital
 * canvas. The 1:50M shapes remain available for old savegames. */
export function worldOutlines():readonly Outline[]{
  if(polygons)return polygons;
  const raw=atob(data.data);
  let offset=0;
  function integer(){
    let n=0,s=0;
    for(;;){
      const b=raw.charCodeAt(offset++);
      n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  function delta(){
    const n=integer();
    return n>>>1^-(n&1);
  }
  const result:Outline[]=[];
  for(let i=0;i<data.polygons;i++){
    const count=integer(),rings:Int32Array[]=[];
    const bbox=[180e6,90e6,-180e6,-90e6];
    for(let k=0;k<count;k++){
      const ring=new Int32Array(integer()*2);
      let x=0,y=0;
      for(let j=0;j<ring.length;j+=2){
        x+=ring[j]=delta();y+=ring[j+1]=delta();
        bbox[0]=Math.min(bbox[0],x);bbox[1]=Math.min(bbox[1],y);
        bbox[2]=Math.max(bbox[2],x);bbox[3]=Math.max(bbox[3],y);
      }
      rings.push(ring);
    }
    result.push({bbox,rings});
  }
  if(offset!==raw.length)throw new Error('Données de rivage incomplètes');
  return polygons=result;
}

const rows=720,cols=1440,range=.052;
const stripe=(y:number)=>Math.floor((90+y)*64);
const row=(y:number)=>Math.floor((90+y)*4);
const col=(x:number)=>Math.floor((180+x)*4);
const cos=(y:number)=>Math.max(.15,Math.cos(y*Math.PI/180));

// Natural Earth clips the same coast independently at -180° and +180°.
// The six cut intervals disagree by up to 1,384 microdegrees in latitude.
// Cancel shared interior vertices to retain just the endpoints, then pair
// them in geographic order. Raw deltas and orbital outlines stay untouched.
function dateLine(outlines:readonly Outline[]){
  const sides=[new Set<number>(),new Set<number>()];
  for(const {bbox,rings} of outlines) {
    if(bbox[0]>-180e6&&bbox[2]<180e6)continue;
    for(const ring of rings){
      let x=ring[0],y=ring[1];
      for(let j=2;j<ring.length;j+=2){
        if(Math.abs(x)===180e6&&ring[j]===0){
          const side=sides[Number(x>0)];
          for(const v of [y,y+ring[j+1]]) if(!side.delete(v))side.add(v);
        }
        x+=ring[j];y+=ring[j+1];
      }
    }
  }
  const [west,east]=sides.map(side=>[...side].sort((a,b)=>a-b));
  const paired=new Map<number,number>();
  if(west.length!==east.length)throw new Error('Bords du rivage non appariés');
  for(let i=0;i<west.length;i++){
    if(Math.abs(west[i]-east[i])>2000)throw new Error('Décalage excessif du rivage à 180°');
    const mean=(west[i]+east[i])/2;
    paired.set(west[i],mean);paired.set(east[i],mean);
  }
  return (x:number,y:number)=>(Math.abs(x)===180e6?(paired.get(y)??y):y)/1e6;
}

function build(){
  const raster=new Int8Array(rows*cols).fill(-1);
  const stripes:number[][]=Array.from({length:rows*16},()=>[]);
  const nearby=new Map<number,number[]>();
  const edges=new Float64Array(4*data.segments);
  const outlines=worldOutlines(),latitude=dateLine(outlines);
  let n=0;
  for(const polygon of outlines)for(const ring of polygon.rings){
    let u=ring[0],v=ring[1];
    for(let j=2;j<ring.length;j+=2){
      const x=u/1e6,y=latitude(u,v);
      u+=ring[j];v+=ring[j+1];
      const b=u/1e6,c=latitude(u,v);
      const lo=Math.min(y,c),hi=Math.max(y,c);
      const id=n;
      edges[n++]=x;edges[n++]=y;edges[n++]=b;edges[n++]=c;
      if(y!==c)for(let k=stripe(lo);k<=stripe(hi);k++)stripes[k]?.push(id);
      // Longitude wrap and the south pole are polygon closures, not beaches.
      if((x===b&&Math.abs(x)===180)||hi===-90)continue;
      const pad=range/cos(Math.max(Math.abs(lo),Math.abs(hi))+range);
      const west=col(Math.min(x,b)-pad),east=col(Math.max(x,b)+pad);
      const top=Math.min(rows-1,row(hi+range));
      for(let k=Math.max(0,row(lo-range));k<=top;k++)for(let l=west;l<=east;l++){
        const cell=k*cols+(cols+l)%cols;
        const list=nearby.get(cell);
        if(list)list.push(id);else nearby.set(cell,[id]);
      }
    }
  }
  for(let k=0;k<rows;k++){
    const y=(k+.5)/4-90,xs:number[]=[];
    for(const i of stripes[stripe(y)]) {
      const a=edges[i+1],b=edges[i+3];
      if((a>y)!==(b>y))xs.push(edges[i]+(edges[i+2]-edges[i])*(y-a)/(b-a));
    }
    xs.sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i+=2){
      const first=Math.max(0,Math.ceil((xs[i-1]+180)*4-.5));
      const last=Math.min(cols,Math.ceil((xs[i]+180)*4-.5));
      raster.fill(1,k*cols+first,k*cols+last);
    }
  }
  for(const key of nearby.keys())raster[key]=0;
  return {raster,stripes,nearby,edges};
}
let world:ReturnType<typeof build>|undefined;
/** Normalized distance to the marine coast. Positive on land. Caller
 * supplies a validated latitude. Both representations of 180° agree. */
export function marineMargin(lat:number,lon:number){
  if(lon< -180||lon>=180)lon=wrapLongitude(lon);
  if(lat>=89.99)return -1;
  if(lat<=-89.99)return 1;
  const {raster,stripes,nearby,edges}=world??=build();
  const cell=row(lat)*cols+Math.min(cols-1,col(lon));
  if(raster[cell])return raster[cell];
  let hit=false;
  for(const i of stripes[stripe(lat)]){
    const y=edges[i+1],b=edges[i+3];
    if((y>lat)!==(b>lat)&&lon<edges[i]+(edges[i+2]-edges[i])*(lat-y)/(b-y))hit=!hit;
  }
  const scale=cos(lat);
  let d=range*range;
  for(const i of nearby.get(cell)!){
    const x=edges[i],y=edges[i+1];
    const b=lat-y,v=edges[i+3]-y;
    if((b<0&&b<v||b>0&&b>v)&&Math.min(b*b,(b-v)**2)>=d)continue;
    const a=scale*wrapLongitude(lon-x),u=scale*(edges[i+2]-x);
    const t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v||1)));
    d=Math.min(d,(a-u*t)**2+(b-v*t)**2);
  }
  return (hit?1:-1)*Math.max(1e-8,Math.sqrt(d)/range);
}
