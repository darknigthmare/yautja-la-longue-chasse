import index from './data/coastDirectory.json' with {type:'json'};
import {spatialDirectory} from './spatialDirectory.ts';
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

const range=.052;
const cos=(y:number)=>Math.max(.15,Math.cos(y*Math.PI/180));
const paired=new Map(index.repair.map(([a,b])=>[a,b]));
const latitude=(x:number,y:number)=>(Math.abs(x)===180e6?(paired.get(y)??y):y)/1e6;

const shore=spatialDirectory(index,data,false,cell=>{
  const stripes:number[][]=Array.from({length:64},()=>[]);
  const nearby:number[][]=Array.from({length:16},()=>[]);
  const edges=new Float64Array(4*cell.edges);
  const {hit,flips,south,west}=cell;
  const row=(y:number)=>Math.floor((y-south)*4);
  const col=(x:number)=>Math.floor((x-west)*4);
  cell.walk((u,v,s,t,_owner,_ordinal,slot)=>{
    const x=u/1e6,y=latitude(u,v),b=s/1e6,c=latitude(s,t);
    const lo=Math.min(y,c),hi=Math.max(y,c);
    const id=slot*4;
    edges[id]=x;edges[id+1]=y;edges[id+2]=b;edges[id+3]=c;
    if(y!==c&&hi>=south&&lo<=south+1){
      const first=Math.max(0,Math.floor((lo-south)*64)),last=Math.min(63,Math.floor((hi-south)*64));
      for(let k=first;k<=last;k++)stripes[k].push(id);
    }
    // Meridian and pole closures count for parity, never as beaches.
    if((x===b&&Math.abs(x)===180)||hi===-90)return;
    const pad=range/cos(Math.max(Math.abs(lo),Math.abs(hi))+range);
    const shift=360*Math.round((west+.5-(b+x)/2)/360);
    const left=Math.max(0,col(Math.min(x,b)+shift-pad)),right=Math.min(3,col(Math.max(x,b)+shift+pad));
    const top=Math.min(3,row(hi+range));
    for(let k=Math.max(0,row(lo-range));k<=top;k++)for(let l=left;l<=right;l++)nearby[k*4+l].push(id);
  });
  const sign=new Int8Array(16);
  return {hit,flips,edges,nearby,stripes,sign,west,south};
});
export const coastStatus=shore.status;
export const clearCoast=shore.clear;

/** Normalized distance to the marine coast. Positive on land. Caller
 * supplies a validated latitude. Both representations of 180° agree. */
export function marineMargin(lat:number,lon:number){
  if(lon< -180||lon>=180)lon=wrapLongitude(lon);
  if(lat>=89.99)return -1;
  if(lat<=-89.99)return 1;
  const p=shore.at(Math.floor(lat)+90,Math.floor(lon)+180);
  const dy=lat-p.south;
  const cell=Math.min(3,Math.floor(dy*4))*4+Math.min(3,Math.floor((lon-p.west)*4));
  if(p.sign[cell])return p.sign[cell];
  let hit=p.hit;
  const edges=p.edges;
  for(const z of p.flips){if(z>lat)break;hit=!hit;}
  for(const i of p.stripes[Math.min(63,Math.floor(dy*64))]){
    const y=edges[i+1],b=edges[i+3];
    if((y>lat)!==(b>lat)&&lon<edges[i]+(edges[i+2]-edges[i])*(lat-y)/(b-y))hit=!hit;
  }
  const list=p.nearby[cell];
  if(!list.length)return p.sign[cell]=hit?1:-1;
  const scale=cos(lat);
  let d=range*range;
  for(const i of list){
    const x=edges[i],y=edges[i+1],b=lat-y,v=edges[i+3]-y;
    if((b<0&&b<v||b>0&&b>v)&&Math.min(b*b,(b-v)**2)>=d)continue;
    const a=scale*wrapLongitude(lon-x),u=scale*(edges[i+2]-x);
    const t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v||1)));
    d=Math.min(d,(a-u*t)**2+(b-v*t)**2);
  }
  return (hit?1:-1)*Math.max(1e-8,Math.sqrt(d)/range);
}
