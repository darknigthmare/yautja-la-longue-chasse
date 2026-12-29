import { wrapLongitude } from './geo.ts';

// Address one degree by its south-west corner, one window by tenths of a
// degree. Neighbouring windows overlap by 2/3 so sampling stays continuous
// under the player during normal flight.
export const demKey = (south:number,west:number) => (south+90)*360+wrapLongitude(west)+180;
type SurveyFile = { file:File; intervals:number };
export type DemCrop = {
  x:number; y:number; width:number; height:number; posts:Int16Array; distances?:Uint8Array;
};
export type DemWindow = { x:number; y:number; grids:Map<number,{intervals:number;crop:DemCrop}>; bytes:number };
type Request = { x:number;y:number; files:Map<number,SurveyFile> };

export function hgtAt(lat:number,lon:number){
  if(!Number.isFinite(lat)||Math.abs(lat)>=90||!Number.isFinite(lon))return null;
  const south=Math.floor(lat),west=Math.floor(wrapLongitude(lon));
  return (south<0?'S':'N')+String(Math.abs(south)).padStart(2,'0')+
    (west<0?'W':'E')+String(Math.abs(west)).padStart(3,'0')+'.hgt';
}

export function indexHGT(files:ArrayLike<File>) {
  const index = new Map<number,SurveyFile>();
  for (let i=0;i<files.length;i++) {
    const file = files[i];
    if (!/\.hgt$/i.test(file.name)) continue;
    const match = /^([NS])(\d{2})([EW])(\d{3})\.hgt$/i.exec(file.name);
    if (!match) throw new RangeError('Nom de dalle incorrect. Exemple attendu N43E007.hgt.');
    const south = +match[2] * (match[1].toUpperCase()==='N'?1:-1);
    const west = +match[4] * (match[3].toUpperCase()==='E'?1:-1);
    if (south < -90 || south > 89 || west < -180 || west > 179) throw new RangeError(file.name+' hors de la Terre.');
    const intervals = Math.sqrt(file.size/2)-1;
    if (intervals!==1200 && intervals!==3600 && intervals!==7200) throw new RangeError(file.name+' doit contenir 1 201, 3 601 ou 7 201 points par côté.');
    const id = demKey(south,west);
    if (index.has(id)) throw new RangeError('Deux dalles couvrent '+file.name.slice(0,7)+'. Garde une seule résolution.');
    index.set(id,{file,intervals});
  }
  if (!index.size) throw new RangeError('Aucune dalle .hgt brute trouvée. Décompresse les archives avant la sélection.');
  return index;
}

// A rectangle can straddle two meridians and two parallels at most. Keep
// longitudes unwrapped until indexing the file so 179°E and 180°W join.
function neighbours({x,y,files}:Request) {
  const found:{south:number;west:number;tile:SurveyFile}[]=[];
  for(let south=Math.floor((y-1)/10);south<=Math.floor((y+1)/10);south++) {
    for(let west=Math.floor((x-1)/10);west<=Math.floor((x+1)/10);west++) {
      const tile=files.get(demKey(south,west));
      if(tile) found.push({south,west,tile});
    }
  }
  return found;
}

// Truncated Manhattan distance to the nearest missing post, shared by
// the small permanent blocks and the live file reader. A void-free region
// needs no mask. The source rows stay in place during interpolation.
export function demDistances(posts:Int16Array|Float32Array,width:number,halo:number){
  if(!posts.includes(-32768))return;
  const mask=new Uint8Array(posts.length);
  for(let i=0;i<posts.length;i++){
    mask[i]=posts[i]===-32768?0:Math.min(halo,
      i%width?mask[i-1]+1:halo,i>=width?mask[i-width]+1:halo);
  }
  for(let i=posts.length-1;i>=0;i--){
    mask[i]=Math.min(mask[i],(i+1)%width?mask[i+1]+1:halo,i+width<posts.length?mask[i+width]+1:halo);
  }
  return mask;
}

async function cropHGT(request:Request,south:number,west:number,tile:SurveyFile,halo:number,stale:()=>boolean) {
  const {file,intervals:n}=tile;
  const step = n/10;
  const x = Math.max(0,(request.x-1-west*10)*step-halo);
  const y = Math.max(0,((south+1)*10-request.y-2)*step-halo);
  const width = Math.min(n,(request.x+2-west*10)*step+halo)-x+1;
  const height = Math.min(n,((south+1)*10-request.y+1)*step+halo)-y+1;
  const posts = new Int16Array(width*height);
  // Read only row ranges intersecting the window. One read in flight at a
  // time, below 1 MiB even on 7201-wide rasters. Never retain a whole HGT.
  const batch=Math.min(128,Math.floor(524288/(n+1)));
  for(let row=0;row<height;row+=batch) {
    const rows=Math.min(batch,height-row);
    const offset=((y+row)*(n+1)+x)*2;
    const bytes=((rows-1)*(n+1)+width)*2;
    const data=new DataView(await file.slice(offset,offset+bytes).arrayBuffer());
    if(stale()) return;
    if(data.byteLength!==bytes) throw new RangeError('Lecture HGT incomplète');
    for(let j=0;j<rows;j++) {
      const from=j*(n+1)*2,to=(row+j)*width;
      for(let i=0;i<width;i++){
        const value=data.getInt16(from+2*i,false);
        posts[to+i]=value>=-12000&&value<=9500?value:-32768;
      }
    }
  }
  return {x,y,width,height,posts,distances:demDistances(posts,width,halo)};
}

export type DemPosition={lat:number;lon:number;agl:number;onFoot:boolean;landing:boolean;preload?:boolean};
export function createDemStream(halo:number) {
  let files=new Map<number,SurveyFile>();
  let request:Request|undefined;
  let ready:DemWindow|null|undefined;
  let loading=false,errors=0;
  let revision=0,bytes=0,active=0;

  async function load(current:Request) {
    const result:DemWindow={x:current.x,y:current.y,grids:new Map(),bytes:0};
    const stale=()=>current!==request;
    try {
      for(const {south,west,tile} of neighbours(current)){
        if(stale())return;
        try {
          const crop=await cropHGT(current,south,west,tile,halo,stale);
          if(crop) {
            result.grids.set(demKey(south,west),{intervals:tile.intervals,crop});
            result.bytes+=crop.posts.byteLength+(crop.distances?.byteLength??0);
          }
        } catch {
          if(!stale())errors++;
        }
      }
      if(!stale())ready=result.grids.size?result:null;
    } finally {
      loading=false;
    }
  }

  function select(selection:ArrayLike<File>|null){
    const next=selection?indexHGT(selection):new Map<number,SurveyFile>();
    files=next;
    errors=0;
    request=undefined;
    ready=null;
  }

  // The host commits a completed window between simulation steps. A failed
  // or superseded read can never change the relief halfway through a frame.
  function update(p:DemPosition):DemWindow|null|undefined {
    if(p.onFoot||p.landing)return;
    const x=Math.floor(wrapLongitude(p.lon)*10), y=Math.min(899,Math.floor(p.lat*10));
    if(!files.size||p.agl>110000) {
      request=undefined;
      ready=active?null:undefined;
    } else if(!request||request.x!==x||request.y!==y) {
      request={x,y,files};
      ready=undefined;
      if(!neighbours(request).length)ready=null;
      else if(!loading) { loading=true;void load(request); }
      else request=undefined; // Wait for the superseded read to release its buffer.
    }
    const result=ready;
    ready=undefined;
    if(result===undefined||(!active&&!result))return;
    active=result?.grids.size??0;
    bytes=result?.bytes??0;
    revision++;
    return result;
  }

  return {select,update,
    status:()=>({total:files.size,active,bytes,loading,pending:ready!==undefined,errors}),
    revision:()=>revision};
}
