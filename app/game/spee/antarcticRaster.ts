import {polarRadius,polarGrid,cellSize,cellCount,pageCount,pageSize,pole,
  polarPage,createPolarLookup,type PolarPage} from './antarcticGrid.ts';

const rad=Math.PI/180;
const palette=new Uint32Array(new Uint8Array([
  0,0,0,255,255,255,255,255,255,0,0,255,
]).buffer);

export type PolarView={lat:number;lon:number;span:number;size:number;latitudeSpan?:number};
export type PolarWindow={
  defaults:Uint8Array;
  local:Record<number,PolarPage>;
  packed:Record<number,string>;
};
export type PolarRequest={id:number;frame:PolarView;data:PolarWindow};
export type PolarImage={first:number;size:number;buffer:Uint8ClampedArray<ArrayBuffer>};
export type PolarResult={id:number;image?:PolarImage};

/** Tight bounding box of an annulus sector, including the four possible
 * interior extrema. Crossing the geographic date line needs no special case. */
export function pageRange({lat,lon,span,latitudeSpan=span}:PolarView){
  const south=polarRadius(Math.max(-90,lat-latitudeSpan/2));
  const north=polarRadius(Math.min(-60,lat+latitudeSpan/2));
  const left=lon-span/2,right=lon+span/2;
  let west=pageCount,east=-1,top=-1,bottom=pageCount;
  const col=(x:number)=>Math.floor((x+pole)/pageSize);
  function include(a:number){
    const s=Math.sin(a*rad),c=Math.cos(a*rad);
    west=Math.min(west,col(s*south),col(s*north));
    east=Math.max(east,col(s*south),col(s*north));
    bottom=Math.min(bottom,col(c*south),col(c*north));
    top=Math.max(top,col(c*south),col(c*north));
  }
  include(left);include(right);
  for(let i=Math.ceil(left/90);i<=Math.floor(right/90);i++)include(i*90);
  return {west:Math.max(west,0),bottom:Math.max(bottom,0),
    east:Math.min(pageCount-1,east),top:Math.min(pageCount-1,top)};
}
export function unpackPage(text:string){
  const raw=atob(text),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return polarPage(bytes);
}

/** Red is perennial ice, white land and black water. The worker visits
 * small rectangular blocks so that a jagged cell is indexed only once.
 * A uniform page or cell can be filled without another parity query. */
export function polarRaster({lat,lon,span,size,latitudeSpan}:PolarView,data:PolarWindow){
  const h=latitudeSpan??span,north=lat+h*.5,west=lon-span*.5;
  // A close polar view uses the blue channel as a signed distance field.
  // Keep the entire blend within the tested 110 m distance halo.
  const metric=latitudeSpan!==undefined;
  const scale=metric&&size>48?polarGrid(lat,0).scale:0;
  const range=Math.min(105,h*111694*1.75/size);
  const bytes=new Uint8Array([0,0,0,255]);
  const word=new Uint32Array(bytes.buffer);
  const ice=metric?new Uint32Array(new Uint8Array([255,0,255,255]).buffer)[0]:palette[2];
  const tint=(code:number)=>code>1?ice:palette[code];
  const first=Math.max(0,Math.floor((north+60)*size/h+.5));
  const end=Math.min(size,Math.ceil((north+90)*size/h-.5));
  if(first>=end)return;
  const cos=new Float64Array(size),sin=new Float64Array(size);
  const buffer=new Uint8ClampedArray((end-first)*size*4);
  const pixels=new Uint32Array(buffer.buffer),radii=new Float64Array(end-first);
  for(let i=0;i<size;i++){
    const a=rad*(west+(i+.5)*span/size);
    cos[i]=Math.cos(a);sin[i]=Math.sin(a);
  }
  for(let k=0;k<radii.length;k++)radii[k]=polarRadius(north-(k+first+.5)*h/size);
  const pages={...data.local},lookup=createPolarLookup();
  const out={code:0,shore:0,fine:false};
  let l=0,r=0,b=0,t=0,paint=0;
  function color(x:number,y:number){
    if(x>=l&&x<r&&y>=b&&y<t)return paint;
    const i=Math.floor(x/pageSize),j=Math.floor(y/pageSize);
    if(i<0||i>=pageCount||j<0||j>=pageCount)return palette[0];
    const id=j*pageCount+i;
    let page=pages[id];
    if(!page&&data.packed[id])page=pages[id]=unpackPage(data.packed[id]);
    if(!page){
      l=i*pageSize;r=l+pageSize;b=j*pageSize;t=b+pageSize;
      return paint=tint(data.defaults[id]);
    }
    const u=Math.floor(x/cellSize),v=Math.floor(y/cellSize);
    const k=(v%cellCount)*cellCount+(u%cellCount);
    if(page.offsets[k]===page.offsets[k+1]){
      l=u*cellSize;r=l+cellSize;b=v*cellSize;t=b+cellSize;
      return paint=tint(page.reference[k]);
    }
    lookup.query(page,id,k,(x-(u+.5)*cellSize)*10,(y-(v+.5)*cellSize)*10,scale,out);
    const value=tint(out.code);
    if(!scale||Math.abs(out.shore)>=range)return value;
    word[0]=value;
    bytes[2]=Math.round(127.5+127.5*out.shore/range);
    return word[0];
  }
  let x=0,y=0;
  function draw(blocks:number){
    while(y<radii.length&&blocks-->0){
      const right=Math.min(size,x+16),bottom=Math.min(radii.length,y+16);
      for(let j=y;j<bottom;j++){
        const radius=radii[j];
        let k=j*size+x;
        for(let i=x;i<right;i++){
          pixels[k++]=color(radius*sin[i]+pole,radius*cos[i]+pole);
        }
      }
      x=right;
      if(x===size){x=0;y=bottom;}
    }
    return y===radii.length;
  }
  return {draw,image:{first,size,buffer}};
}
