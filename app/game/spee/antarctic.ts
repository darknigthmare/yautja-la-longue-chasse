import atlas from './data/antarctica.json' with {type:'json'};
import {earthPages} from './earthRelief2022.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import type {DemPosition} from './planetDemWindow.ts';
import {pageRange,unpackPage,type PolarView,type PolarWindow} from './antarcticRaster.ts';
import {cellSize,cellCount,pageCount,pageSize,pole,maxPolarBytes,polarGrid,
  createPolarLookup,decodePolarPage,type PolarPage,type PolarSample} from './antarcticGrid.ts';

const {fine,coarse}=atlas;
const general:Record<number,string>=coarse.pages;
const media:Record<number,{file:string;size:number;sha256:string;raw:number}>=fine.pages;
const iceRows:Record<number,string>=atlas.heights.rows;
const generalBase=atob(coarse.defaults),localBase=atob(fine.defaults);
const cells=cellCount**2;
export const scar={
  title:atlas.credit,edition:atlas.edition,date:atlas.published,license:atlas.license,
  high:'https://doi.org/'+fine.doi,medium:'https://doi.org/'+coarse.doi,
};
const layers=['Mer','Terre','Plateforme glaciaire','','Langue glaciaire','','','','Glace en contact avec le fond'];
export function iceKind(code:number){
  return layers[code]??'';
}
function read(id:number,signal:AbortSignal){
  const info=media[id];
  return reliefBytes(info,signal).then(b=>decodePolarPage(b,info.raw,signal));
}
function near(p:DemPosition){
  if(p.lat>=-59||p.agl>225000&&!p.preload)return [];
  const {x,y}=polarGrid(p.lat,p.lon);
  const a=(x+pole)/pageSize,b=(y+pole)/pageSize;
  const west=Math.floor(a-.5),south=Math.floor(b-.5);
  const wanted:number[]=[];
  for(let j=south;j<=south+1;j++)for(let i=west;i<=west+1;i++){
    if(i>=0&&i<pageCount&&j>=0&&j<pageCount)wanted.push(j*pageCount+i);
  }
  const d=(id:number)=>(id%pageCount+.5-a)**2+(Math.floor(id/pageCount)+.5-b)**2;
  return wanted.sort((i,j)=>d(i)-d(j));
}

function iceRow(text:string){
  const row=new Uint16Array(pageCount*cellCount/2);
  if(!text)return row;
  const s=atob(text),word=(i:number)=>s.charCodeAt(i)+256*s.charCodeAt(i+1);
  let i=0;
  while(i<s.length){
    const l=word(i),r=word(i+2);i+=4;
    if(l>=r||r>row.length||i+2*(r-l)>s.length)throw Error('Profil glaciaire incomplet');
    for(let x=l;x<r;x++,i+=2)row[x]=word(i);
  }
  return row;
}

/** Medium survey everywhere. Up to four original-resolution coastline
 * sectors near the pilot. Both retain native EPSG:3031 coordinates. */
export function createAntarctica(load=read){
  const previous=new Map<number,PolarPage>(),rows=new Map<number,Uint16Array>();
  const lookup=createPolarLookup();
  const actual=earthPages(load,cells,maxPolarBytes,id=>!!media[id],near);
  const scratch:PolarSample={code:0,shore:0,fine:false};
  let revision=0,active=false;
  function base(id:number){
    const known=previous.get(id);
    if(known)return known;
    if(!general[id])return;
    if(previous.size>=48)previous.delete(previous.keys().next().value!);
    const p=unpackPage(general[id]);
    previous.set(id,p);
    return p;
  }
  function page(id:number,detail:boolean){
    return detail&&media[id]?actual.page(id)??base(id):detail?undefined:base(id);
  }
  /** Only send the visible footprint to the painter. Never transfer
   * ownership of the collision data, which the pilot still needs. */
  function window(frame:PolarView,detail:boolean):PolarWindow{
    const {west,east,bottom,top}=pageRange(frame);
    const local:PolarWindow['local']={},packed:PolarWindow['packed']={};
    const defaults=new Uint8Array(pageCount**2);
    for(let j=bottom;j<=top;j++)for(let i=west;i<=east;i++){
      const id=j*pageCount+i;
      const p=detail&&media[id]?actual.page(id):undefined;
      const fine=detail&&(!media[id]||!!p);
      if(p)local[id]=p;
      else if(!fine&&general[id])packed[id]=general[id];
      else defaults[id]=(fine?localBase:generalBase).charCodeAt(id);
    }
    return {local,packed,defaults};
  }
  function row(j:number){
    let h=rows.get(j);
    if(!h){
      if(rows.size>=24)rows.delete(rows.keys().next().value!);
      rows.set(j,h=iceRow(iceRows[j]));
    }
    return h;
  }
  function height(x:number,y:number){
    const a=(x+pole)/(cellSize*2)-.5,b=(y+pole)/(cellSize*2)-.5;
    const i=Math.floor(a),j=Math.floor(b),fx=a-i,fy=b-j;
    let h=0,w=0;
    for(let n=0;n<2;n++){
      const values=row(j+n);
      for(let m=0;m<2;m++){
        const level=values[i+m];
        if(!level)continue;
        const t=(n?fy:1-fy)*(m?fx:1-fx);
        h+=level*t;w+=t;
      }
    }
    return w?h/w:undefined;
  }
  function locate(x:number,y:number,scale:number,detail:boolean,out:PolarSample){
    const i=Math.floor((x+pole)/pageSize),j=Math.floor((y+pole)/pageSize);
    if(i<0||i>=pageCount||j<0||j>=pageCount){
      out.code=0;out.shore=-6000;out.fine=false;return;
    }
    const id=j*pageCount+i;
    const p=page(id,detail);
    out.fine=detail&&(!media[id]||!!actual.page(id));
    if(!p){
      out.code=(out.fine?localBase:generalBase).charCodeAt(id);
      out.shore=out.code?6000:-6000;
      return;
    }
    const a=x+pole-i*pageSize,b=y+pole-j*pageSize;
    const u=Math.floor(a/cellSize),v=Math.floor(b/cellSize);
    lookup.query(p,out.fine?id+pageCount**2:id,v*cellCount+u,
      (a-(u+.5)*cellSize)*10,(b-(v+.5)*cellSize)*10,scale,out);
  }
  function sample(lat:number,lon:number,detail=true){
    if(!(lat< -60&&lat>=-90)||!Number.isFinite(lon))return;
    const {x,y,scale}=polarGrid(lat,lon);
    locate(x,y,scale,detail,scratch);
    return {...scratch,elevation:scratch.code>1?height(x,y):undefined};
  }
  function update(p:DemPosition,now?:number){
    if(p.onFoot||p.landing)return false;
    if(p.lat>=-58||p.agl>270000&&!p.preload){
      if(active||previous.size||rows.size)return close();
      return false;
    }
    active=true;
    if(!actual.update(p,now))return false;
    revision++;
    return true;
  }
  function close(){
    const changed=actual.hasData();
    active=false;actual.close();previous.clear();lookup.clear();rows.clear();
    if(changed)revision++;
    return changed;
  }
  function status(){
    let resident=0;
    for(const entry of previous.values())resident+=entry.byteLength;
    return {...actual.status(),resident,profileRows:rows.size,...lookup.status()};
  }
  return {sample,locate,window,close,update,status,page,revision:()=>revision,hasData:actual.hasData};
}
export const antarctica=createAntarctica();
export const updateAntarctica=(p:DemPosition)=>hasReliefFiles()&&antarctica.update(p);
