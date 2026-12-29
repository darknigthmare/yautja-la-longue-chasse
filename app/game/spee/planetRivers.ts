import index from './data/riverDirectory.json' with {type:'json'};
import {spatialDirectory} from './spatialDirectory.ts';
import data from './data/planetRivers.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';

// These are gameplay widths in metres by cartographic rank, not channel surveys.
const widths=[600,600,390,250,150,108,76,54,38,28,20];
const reach=350,rows=1440,cols=2880,rad=Math.PI/180;
const names:Record<string,string>={Amazonas:'Amazone',Danube:'Danube',Rhine:'Rhin',Nile:'Nil',Ganges:'Gange',
  Yangtze:'Yangtsé',Thames:'Tamise',Mekong:'Mékong',Rhône:'Rhône',Rhone:'Rhône',Danubio:'Danube',Tiber:'Tibre'};
const column=(x:number)=>Math.min(cols-1,Math.floor((x+180)*8));
const row=(y:number)=>Math.min(rows-1,Math.floor((y+90)*8));

// The regional directory keeps delta chains at source precision. Only a
// degree's 8×8 buckets are rebuilt, from the same metres and ranks as the
// global survey. A stable ordinal also de-duplicates cross-border reaches.
const routes=spatialDirectory(index,data,true,cell=>{
  const lines=new Float64Array(4*cell.edges),owners=new Uint16Array(cell.edges),ordinals=new Uint32Array(cell.edges);
  const buckets:number[][]=Array.from({length:64},()=>[]);
  const i0=(cell.west+180)*8,j0=(cell.south+90)*8;
  cell.walk((x,y,u,v,f,id,slot)=>{
    const a=x/1e5,b=y/1e5,dx=wrapLongitude(u/1e5-a),dy=v/1e5-b;
    lines[slot*4]=a;lines[slot*4+1]=b;lines[slot*4+2]=dx;lines[slot*4+3]=dy;
    owners[slot]=f;ordinals[slot]=id;
    const pad=(widths[+data.features[f][1]]*.5+reach)/110000;
    const margin=pad/Math.max(.05,Math.cos((Math.max(Math.abs(b),Math.abs(v/1e5))+pad)*rad));
    const first=Math.floor((180+Math.min(a,a+dx)-margin)*8),last=Math.floor((180+Math.max(a,a+dx)+margin)*8);
    const top=Math.min(j0+7,row(Math.max(b,b+dy)+pad));
    for(let r=Math.max(j0,row(Math.min(b,b+dy)-pad));r<=top;r++)for(let k=first;k<=last;k++){
      const w=(k+cols)%cols-i0;
      if(w>=0&&w<8)buckets[(r-j0)*8+w].push(slot);
    }
  });
  return {lines,owners,ordinals,buckets};
});
export const riverStatus=routes.status;
export const clearRivers=routes.clear;
/** Closest bank, with negative distances inside. Orientation follows the
 * source polyline and is not necessarily the downstream hydrological axis. */
export function riverBank(lat:number,lon:number){
  if(!Number.isFinite(lat)||Math.abs(lat)>90)throw new RangeError('Latitude terrestre invalide');
  lon=wrapLongitude(lon);
  const j=row(lat),i=column(lon);
  const {lines,owners,buckets}=routes.at(j>>3,i>>3);
  const list=buckets[(j&7)*8+(i&7)];
  if(!list.length)return null;
  let best=reach,index=-1,flow=0,width=0,lateral=0,axisLat=0,axisLon=0;
  const c=Math.cos(lat*rad),s=1-.00669437999014*(1-c*c);
  const east=111319.49079327358*c/Math.sqrt(s),north=110574.27582159436/(s*Math.sqrt(s));
  for(const id of list){
    const i=id*4,a=lines[i],b=lines[i+1];
    const x=east*wrapLongitude(lon-a),y=north*(lat-b);
    const u=east*lines[i+2],v=north*lines[i+3];
    const t=Math.max(0,Math.min(1,(x*u+y*v)/(u*u+v*v||1)));
    const dx=x-u*t,dy=y-v*t,ds=dx*dx+dy*dy;
    const owner=owners[id],w=widths[+data.features[owner][1]];
    if(best+w*.5<=0||ds>=(best+w*.5)**2)continue;
    const d=Math.sqrt(ds);
    best=d-w*.5;index=owner;flow=Math.atan2(u,v);width=w;
    lateral=(x*v-y*u<0?-1:1)*d;
    axisLat=b+t*lines[i+3];axisLon=wrapLongitude(a+t*lines[i+2]);
  }
  if(index<0)return null;
  const original=String(data.features[index][0]);
  return {name:names[original]||original||'Cours d’eau',distance:best,flow,width,lateral,axisLat,axisLon};
}

/** Iterate the same geographic segments and model widths as riverBank.
 * Longitudes are unwrapped around the requested viewport. */
export function visitRiverSegments(west:number,south:number,east:number,north:number,
  visit:(x:number,y:number,dx:number,dy:number,width:number)=>void){
  const first=Math.floor((180+west)*8),last=Math.min(first+cols-1,Math.floor((180+east)*8));
  const seen=new Set<number>(),center=(west+east)/2;
  for(let j=Math.max(0,row(south));j<=row(north);j++)for(let i=first;i<=last;i++){
    const x=(i%cols+cols)%cols;
    const {lines,owners,buckets,ordinals}=routes.at(j>>3,x>>3);
    const list=buckets[(j&7)*8+(x&7)];
    for(const id of list){
      if(seen.has(ordinals[id]))continue;
      seen.add(ordinals[id]);
      const k=id*4;
      visit(center+wrapLongitude(lines[k]-center),lines[k+1],lines[k+2],lines[k+3],widths[+data.features[owners[id]][1]]);
    }
  }
}
