import {copernicusLevel,copernicusStep as step,voidHeight as missing,type SurveyCell,type SurveySlice} from './copernicus.ts';
import {demDistances} from './planetDemWindow.ts';
import {wrapLongitude} from './geo.ts';
import type {DemDetail} from './planetDEM.ts';

const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
const lcm=(a:number,b:number)=>a*b/gcd(a,b);
export type SurveyPiece={part:SurveySlice;values:Float32Array};

/** Superimpose all native lattices without moving any post. At a boundary
 * the least common multiple is at most 7200 columns/degree. Fill only the
 * intermediate samples between two valid measured endpoints. An actual
 * missing row or a failed download remains absent. */
export function surfaceGrid(cell:SurveyCell,tiles:SurveyPiece[]){
  if(!tiles.length)return;
  let n=1,m=1,coarse=0;
  for(const {part:p} of tiles){
    n=lcm(n,p.n);m=lcm(m,p.m);
    if(p.level===90)coarse++;
  }
  const pad=6;
  const x=Math.floor(cell.x*step*n)-pad,y=Math.floor(cell.y*step*m)-pad;
  const width=Math.ceil((cell.x+2)*step*n)+pad-x+1;
  const height=Math.ceil((cell.y+2)*step*m)+pad-y+1;
  const data=new Float32Array(width*height).fill(missing);
  function bridge(k:number,span:number,delta:number){
    const a=data[k],b=data[k+span*delta];
    if(a===missing||b===missing)return;
    for(let i=1;i<span;i++)data[k+i*delta]=a+(b-a)*i/span;
  }
  for(const {part:p,values} of tiles){
    const u=n/p.n,v=m/p.m;
    const offset=(p.y*v-y)*width+p.x*u-x;
    for(let j=0;j<p.height;j++){
      const row=offset+j*width*v;
      if(u===1)data.set(values.subarray(j*p.width,(j+1)*p.width),row);
      else for(let i=0;i<p.width;i++)data[row+i*u]=values[j*p.width+i];
    }
  }
  for(const {part:p} of tiles){
    const u=n/p.n,v=m/p.m;
    if(u===1)continue;
    const offset=(p.y*v-y)*width+p.x*u-x;
    for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++)bridge(offset+j*width*v+i*u,u,1);
  }
  for(const {part:p} of tiles){
    const v=m/p.m;
    if(v===1)continue;
    const u=n/p.n,offset=(p.y*v-y)*width+p.x*u-x;
    for(let j=0;j<p.height;j++)for(let i=0;i<p.width*u;i++)bridge(offset+j*width*v+i,v,width);
  }
  const fade=Math.min(14,Math.max(3,Math.floor((width-2*pad)/5)));
  const distances=demDistances(data,width,fade)!; // the padding is always empty
  return {x,y,width,height,n,m,centre:(x+.5*width)/n-180,data,distances,fade,
    bytes:data.byteLength+distances.byteLength,count:tiles.length,coarse,key:cell.key};
}
export type SurveyGrid=NonNullable<ReturnType<typeof surfaceGrid>>;

export function surveyHeight(grid:SurveyGrid,lat:number,lon:number):DemDetail|null{
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return null;
  const v=(90-lat)*grid.m-grid.y;
  if(v<0||v>=grid.height-1)return null;
  const u=wrapLongitude(lon-grid.centre)*grid.n+.5*grid.width;
  if(u<0||u>=grid.width-1)return null;
  const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j;
  let level=0,count=0,confidence=0;
  for(let b=0;b<2;b++)for(let a=0;a<2;a++){
    const k=(j+b)*grid.width+i+a;
    if(grid.data[k]===missing)continue;
    const w=(b?fy:1-fy)*(a?fx:1-fx);
    count+=w;level+=grid.data[k]*w;confidence+=grid.distances[k]*w;
  }
  if(count<1e-8||confidence<1e-8)return null;
  const t=confidence/grid.fade;
  const coarse=grid.coarse===grid.count||grid.coarse>0&&copernicusLevel(Math.floor(lat),Math.floor(lon))===90;
  return {height:level/count,weight:t>=1?1:t*t*(3-2*t),
    source:coarse?'Copernicus GLO-90':'Copernicus GLO-30',resolutionM:coarse?93:31};
}
