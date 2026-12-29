import catalog from './data/copernicus.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';
import {mapSurvey} from './mapCache.ts';

/** WorldCRS84Quad has two root tiles, not one. At level 12 even a 1″
 * north-south step has at least one pixel centre per post. The server
 * returns nearest neighbours, which are *not* distinct measurements. */
const zoom=12,size=256,rows=1<<zoom,cols=rows*2,pixels=size*size;
export const copernicusStep=180/rows;
export const voidHeight=-32768;
export const coverage={fine:catalog.glo30.tiles,additional:catalog.fallback.length};
const coarse=new Set(catalog.fallback);
const mask=atob(catalog.cover);
const base='https://planetarycomputer.microsoft.com/api/data/v1/collections/cop-dem-glo-';
const pad=(n:number,width:number)=>String(Math.abs(n)).padStart(width,'0');

export function copernicusLevel(south:number,west:number):30|90|0{
  if(!Number.isInteger(south)||!Number.isInteger(west)||south< -90||south>=90)return 0;
  const i=(south+90)*360+wrapLongitude(west)+180;
  return mask.charCodeAt(i>>3)&(1<<(i&7))?30:coarse.has(i)?90:0;
}
export function longitudePosts(south:number){
  const a=Math.abs(south+.5);
  return a<50?3600:a<60?2400:a<70?1800:a<80?1200:a<85?720:360;
}
export type SurveySlice={
  url:string;tileX:number;tileY:number;level:30|90;south:number;west:number;
  n:number;m:number;x:number;y:number;width:number;height:number;
};
const post=(tile:number,pixel:number,n:number)=>Math.round((tile+(pixel+.5)/size)*copernicusStep*n);

function slice(tx:number,ty:number,south:number,west:number):SurveySlice|undefined{
  const level=copernicusLevel(south,west);
  // A post at ±180° is supplied from column 0. Asking an item at
  // −180° to render in WorldCRS84Quad column 8191 returns HTTP 424.
  if(!level||Math.floor(tx/cols)!==Math.floor((west+180)/360))return;
  // PixelIsPoint. North and west are included. East and south belong
  // to the neighbouring source. Keep x unwrapped across the dateline.
  const n=longitudePosts(south)*30/level,m=3600*30/level;
  const x=Math.max((west+180)*n,post(tx,0,n)),y=Math.max((89-south)*m,post(ty,0,m));
  const width=Math.min((west+181)*n,post(tx,size-1,n)+1)-x;
  const height=Math.min((90-south)*m,post(ty,size-1,m)+1)-y;
  if(width<=0||height<=0)return;
  const lon=wrapLongitude(west),col=(tx+cols)%cols;
  const name='Copernicus_DSM_COG_'+(level===30?'10_':'30_')+
    (south<0?'S':'N')+pad(south,2)+'_00_'+(lon<0?'W':'E')+pad(lon,3)+'_00_DEM';
  const url=base+level+'/items/'+name+'/tiles/WorldCRS84Quad/'+zoom+'/'+col+'/'+ty+'@1x.npy?assets=data';
  return {url,tileX:tx,tileY:ty,level,south,west,n,m,x,y,width,height};
}
export function surveyCell(lat:number,lon:number){
  if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon))return;
  const column=(wrapLongitude(lon)+180)/copernicusStep,v=(90-lat)/copernicusStep;
  // A single unwrapped window serves both sides of 180°. Avoid aliasing
  // (-1, row) with the previous row's last column in the cache.
  const u=column<.5?column+cols:column;
  const x=Math.floor(u-.5),y=Math.max(0,Math.min(rows-2,Math.floor(v-.5)));
  return {x,y,u,v,key:y*cols+x};
}
export type SurveyCell=NonNullable<ReturnType<typeof surveyCell>>;
export function surveyPlan(c:SurveyCell){
  const parts:SurveySlice[]=[];
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
    const i=c.x+dx,j=c.y+dy;
    const west=i*copernicusStep-180,north=90-j*copernicusStep;
    // Include neighbours whose closest post can still reach this tile.
    for(let s=Math.floor(north-copernicusStep-.001);s<=Math.floor(north+.001);s++){
      for(let w=Math.floor(west-.005);w<=Math.floor(west+copernicusStep+.005);w++){
        const part=slice(i,j,s,w);
        if(part)parts.push(part);
      }
    }
  }
  const rank=(s:SurveySlice)=>Math.hypot((s.x+s.width*.5)/s.n-c.u*copernicusStep,(s.y+s.height*.5)/s.m-c.v*copernicusStep);
  parts.sort((a,b)=>rank(a)-rank(b));
  return parts;
}

const maxSize=8*pixels+512;
const header=/^\{\s*'descr':\s*'<f4',\s*'fortran_order':\s*False,\s*'shape':\s*\(2,\s*256,\s*256\),\s*\} *\n$/;
const valid=(v:number)=>v>=-700&&v<=9000;
const bad=()=>RangeError('Matrice Copernicus incorrecte');
const little=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
/** Accept just the numeric, two-plane little-endian v1 format of this
 * service. Never evaluate header data or follow dimensions from the file. */
export function decodeSurvey(p:SurveySlice,bytes:Uint8Array){
  if(bytes.length<10||bytes.length>maxSize)throw bad();
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const at=10+data.getUint16(8,true);
  if(data.getUint32(0)!==0x934e554d||data.getUint32(4)!==0x50590100||at<16||at>512||
    at+8*pixels!==bytes.length||!header.test(new TextDecoder().decode(bytes.subarray(10,at))))throw bad();
  const out=new Float32Array(p.width*p.height).fill(voidHeight);
  const columns=new Int16Array(size);
  for(let i=0;i<size;i++)columns[i]=post(p.tileX,i,p.n)-p.x;
  let found=0;
  for(let j=0;j<size;j++){
    const y=post(p.tileY,j,p.m)-p.y;
    for(let i=0;i<size;i++){
      const index=(j*size+i)*4+at,flag=data.getFloat32(index+4*pixels,true);
      if(flag===0)continue;
      if(flag!==255)throw bad();
      const x=columns[i],h=data.getFloat32(index,true);
      if(!valid(h))throw bad();
      if(x<0||x>=p.width||y<0||y>=p.height)continue;
      const k=y*p.width+x;
      if(out[k]===voidHeight){out[k]=h;found++;}
      else if(out[k]!==h)throw bad(); // Unsupported sampling convention.
    }
  }
  if(!found)throw bad();
  return out;
}

export async function readSurvey(p:SurveySlice,signal:AbortSignal,
  unpack:(part:SurveySlice,bytes:Uint8Array)=>Promise<Float32Array>|Float32Array=decodeSurvey){
  const key=p.url+'&spee-posts-v1='+(little?'le':'be');
  const body=await mapSurvey(p.url,key,signal,maxSize,p.width*p.height*4,
    async bytes=>new Uint8Array((await unpack(p,bytes)).buffer as ArrayBuffer),
    b=>{
      const values=new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);
      let count=0;
      for(const h of values)if(valid(h))count++;else if(h!==voidHeight)return false;
      return count>0;
    });
  return new Float32Array(body.buffer,body.byteOffset,body.byteLength/4);
}
