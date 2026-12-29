import areas from './data/countries.json' with {type:'json'};
import survey from './data/aerial.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import {mapBytes} from './mapCache.ts';

export const countryCredit=areas.credit;
export const openImages=survey.records;
export type CameraSource={id:string;name:string;zoom:number;credit:string;link:string;url:string};
export const orthophotoServices:Partial<Record<string,CameraSource>>={
  AUT:{id:'AUT',name:'basemap.at',zoom:18,credit:'Orthofoto · basemap.at · CC BY 4.0',link:'https://basemap.at/',
    url:'https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/$z/$y/$x.jpeg'},
  NLD:{id:'NLD',name:'PDOK',zoom:20,credit:'Luchtfoto Actueel Ortho HR · Beeldmateriaal Nederland, PDOK · CC BY 4.0',link:'https://www.pdok.nl/introductie/-/article/luchtfoto',
    url:'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/$z/$x/$y.jpeg'},
  CHE:{id:'CHE',name:'SWISSIMAGE',zoom:18,credit:'Office fédéral de topographie · ©swisstopo',link:'https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices',
    url:'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/$z/$x/$y.jpeg'},
  ESP:{id:'ESP',name:'PNOA',zoom:18,credit:'Ortofoto del PNOA · © Instituto Geográfico Nacional de España · CC BY 4.0',link:'https://www.ign.es/web/ign/portal/politica-datos',
    url:'https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&FORMAT=image%2Fjpeg&TILEMATRIX=$z&TILECOL=$x&TILEROW=$y'},
  FRA:{id:'FRA',name:'BD ORTHO',zoom:19,credit:'© IGN France · BD ORTHO® · Licence ouverte 2.0',link:'https://geoservices.ign.fr/bdortho',
    url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image%2Fjpeg&TILEMATRIX=$z&TILECOL=$x&TILEROW=$y'},
  USA:{id:'USA',name:'USGS',zoom:16,credit:'USDA, USGS The National Map · Orthoimagery',link:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer',
    url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/$z/$y/$x'},
};
export function photoURL(a:CameraSource,x:number,y:number,z:number){
  return a.url.replace('$z',String(z)).replace('$x',String(x)).replace('$y',String(y));
}

/** The row list is searched without materialising a 1.8 GB raster. The
 * names are approximate geographic labels only, never coast or physics. */
export function countryAt(data:DataView,lat:number,lon:number){
  if(data.byteLength!==areas.raw||!Number.isFinite(lat+lon)||Math.abs(lat)>90)return;
  const x=Math.floor((180+wrapLongitude(lon))*areas.width/360);
  const y=Math.min(areas.height-1,Math.floor((90-lat)*areas.height/180));
  const table=4*(areas.height+1);
  let lo=data.getUint32(4*y,true),hi=data.getUint32(4*y+4,true);
  if(lo>=hi||table+4*hi>areas.raw)return;
  while(lo+1<hi){
    const mid=(lo+hi)>>1;
    if(data.getUint16(table+4*mid,true)<=x)lo=mid;
    else hi=mid;
  }
  const id=data.getUint16(table+4*lo+2,true);
  if(!id||!areas.regions[id])return;
  const [code,name]=areas.regions[id];
  return {code,name};
}

function hexId(data:DataView,start:number){
  let key='';
  for(let i=0;i<12;i++)key+=data.getUint8(start+i).toString(16).padStart(2,'0');
  return key;
}

/** One sorted 1° grid for all OIN footprints. A first pass by bbox
 * chooses the best ground sampling near the centre, subject to patch
 * width. The provider can still return a transparent corner or a gap. */
export function openPhotoAt(data:DataView,lat:number,longitude:number,width:number):CameraSource|undefined{
  if(data.byteLength!==survey.raw||!Number.isFinite(lat+longitude+width)||Math.abs(lat)>=85||width<=0)return;
  const lon=wrapLongitude(longitude),key=(Math.floor(lat)+90)*360+Math.floor(lon)+180;
  let lo=0,hi=survey.cells;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(data.getUint16(8*mid,true)<key)lo=mid+1;else hi=mid;
  }
  if(lo===survey.cells||data.getUint16(8*lo,true)!==key)return;
  const offset=data.getUint32(8*lo+4,true),end=offset+data.getUint16(8*lo+2,true);
  if(end>survey.indices)return;
  const table=8*survey.cells,list=table+2*survey.indices;
  const x=lon*1e7,y=lat*1e7,c=Math.cos(lat*Math.PI/180);
  let best=Infinity,at=-1;
  for(let i=offset;i<end;i++){
    const idx=data.getUint16(table+i*2,true);
    if(idx>=survey.records)continue;
    const k=list+idx*45;
    const ew=c*Math.min(x-data.getInt32(k,true),data.getInt32(k+8,true)-x);
    const ns=Math.min(y-data.getInt32(k+4,true),data.getInt32(k+12,true)-y);
    const edge=Math.min(ew,ns)*.01112;
    if(edge<Math.min(16,width*.24))continue;
    const gsd=data.getUint16(k+17,true)*.001;
    if(!gsd||gsd>=8)continue;
    // Prefer a complete medium-resolution photo over one clipped corner.
    const rank=Math.max(width/1024,gsd)*(1+Math.min(6,width/(edge*4)))*Math.pow(.985,data.getUint8(k+16));
    if(rank<best){best=rank;at=k;}
  }
  if(at<0)return;
  const folder=hexId(data,at+21),image=hexId(data,at+33),layer=data.getUint16(at+19,true);
  const gsd=data.getUint16(at+17,true)*.001,year=data.getUint8(at+16);
  const zoom=Math.max(15,Math.min(21,Math.round(Math.log2(156543.033928*c/gsd))));
  // Only short hexadecimal identifiers are interpreted as data. Both
  // hostnames are fixed to the OIN service and its public bucket.
  return {id:folder+layer+'-'+image,name:'OpenAerialMap'+(year?' '+(year+1900):''),zoom,
    credit:survey.credit,link:survey.source,
    url:'https://titiler.hotosm.org/cog/tiles/WebMercatorQuad/$z/$x/$y@1x?url=https://oin-hotosm-temp.s3.us-east-1.amazonaws.com/'+folder+'/'+layer+'/'+image+'.tif'};
}

type Sheet=Pick<typeof survey,'file'|'size'|'sha256'|'raw'>;
async function decode(file:Sheet,signal:AbortSignal){
  const packed=await reliefBytes(file,signal);
  const stream=packed.stream().pipeThrough(new DecompressionStream('deflate'),{signal});
  const data=await mapBytes(stream,file.raw);
  signal.throwIfAborted();
  if(data.byteLength!==file.raw)throw Error('Catalogue aérien incomplet');
  return new DataView(data.buffer,data.byteOffset,data.byteLength);
}

export function geographicIndex(read=decode){
  let countries:DataView|undefined,open:DataView|undefined;
  let countryError=false,photoError=false,current:AbortController|undefined;
  let version=0;
  async function load(meta:Sheet){
    const ctrl=new AbortController();current=ctrl;
    try{
      const data=await read(meta,ctrl.signal);
      if(ctrl.signal.aborted)return;
      if(meta===areas)countries=data;else open=data;
      version++;
    }catch{
      if(ctrl.signal.aborted)return;
      if(meta===areas)countryError=true;else photoError=true;
    }finally{if(current===ctrl)current=undefined;}
  }
  const locate=(lat:number,lon:number)=>countries?countryAt(countries,lat,lon):undefined;
  function update(lat:number,lon:number,width:number,photos:boolean){
    if(current||!(width>0&&width<800000))return;
    if(!countries&&!countryError)void load(areas);
    else if(photos&&width<4200&&!open&&!photoError&&!orthophotoServices[locate(lat,lon)?.code??''])void load(survey);
  }
  function release(){
    current?.abort();current=undefined;
    countries=open=undefined;photoError=countryError=false;version++;
  }
  function best(lat:number,lon:number,width:number){
    const code=locate(lat,lon)?.code;
    const national=code?orthophotoServices[code]:undefined;
    return national??(open?openPhotoAt(open,lat,lon,width):undefined);
  }
  return {locate,best,release,update,version:()=>version};
}
export const geography=geographicIndex();
export function updateGeography(lat:number,lon:number,width:number,photos:boolean){
  if(hasReliefFiles())geography.update(lat,lon,width,photos);
}
