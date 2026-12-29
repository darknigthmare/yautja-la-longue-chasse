import {WGS84,wrapLongitude} from './geo.ts';
import {groundDetail,terrainRevision,type DemDetail} from './planetDEM.ts';
import {altimetry} from './earthDatum.ts';
import {planetHeight,RELIEF_SOURCE,RELIEF_STEP_DEG} from './planetRelief.ts';
import type {LatLon} from './planetGeodesy.ts';

// RG carries a signed height (biased by 12 km), BA the two gradients used
// by the globe. Work on the actual source grid and let the satellite layer
// keep its native resolution. No new sampler is needed in the globe shader.
export const atlasWidth=257;
const halo=atlasWidth+2,centre=atlasWidth>>1,rad=Math.PI/180;
type Position=LatLon&{span:number};
type Chart=LatLon&{dx:number;dy:number;resolution:number;sample:number;source:string;revision:number};
export type Topography=Chart&{pixels:Uint8Array};
type Job=Chart&{at:number;heights:Float32Array;pixels:Uint8Array};
type Read=(lat:number,lon:number)=>DemDetail|null;

/** Use the same point as the course marker. The chart may display its
 * centre while the selected point remains elsewhere. At sea the surface
 * is the water plane, not the height of the seabed. */
export function pinSurvey(p:LatLon,msl:number,iceFallback=false){
  const sample=groundDetail(p.lat,p.lon);
  const local=sample&&sample.weight>0?sample:undefined;
  const mixed=!!local&&local.weight<1;
  if(iceFallback&&(!local||local.height<=0))return {...altimetry({...p,altitude:msl}),
    mixed:false,crest:undefined,source:'NOAA ETOPO 2022 · glace',resolution:4000};
  return {...altimetry({...p,altitude:msl}),mixed,crest:local?.crest,source:local?.source??RELIEF_SOURCE,
    resolution:local?.resolutionM??Math.round(111132*RELIEF_STEP_DEG)};
}
const clampLat=(n:number)=>Math.min(90,Math.max(-90,n));
function grid(lat:number){
  const phi=lat*rad;
  const q=1-WGS84.e2*Math.sin(phi)**2,n=WGS84.a/Math.sqrt(q);
  return {x:n*rad*Math.cos(phi),y:n*rad*(1-WGS84.e2)/q};
}

/** Projection des normales WGS84 dans le repère du centre de la feuille.
 * La caméra est projetée ici en double précision. Le fragment ne soustrait
 * donc jamais deux longitudes presque égales pour dessiner une courbe. */
export function surveyFrame(p:LatLon,eye:{x:number;y:number;z:number}){
  const phi=p.lat*rad,lambda=p.lon*rad;
  const c=Math.cos(phi),s=Math.sin(phi),a=Math.cos(lambda),b=Math.sin(lambda);
  const polar=WGS84.a**2/WGS84.b**2;
  const axes=[-b,a,0,-s*a,-s*b,c*polar,c*a,c*b,s*polar] as const;
  const offset=(i:number)=>(axes[i]*eye.x+axes[i+1]*eye.y+axes[i+2]*eye.z)/WGS84.a;
  return {axes,eye:[offset(0),offset(3),offset(6)] as const,c,s};
}

function prepare(p:Position,d:DemDetail,revision:number):Chart{
  const {lat}=p,lon=wrapLongitude(p.lon);
  const metres=grid(lat);
  // Limit rebuilds during a continuous zoom. At least half the map is a
  // guard band. Do not spend samples on a fictitious sub-source precision.
  const level=2**Math.ceil(Math.log2(Math.max(.01,2.1*p.span/atlasWidth)));
  const sample=Math.max(level,d.resolutionM);
  const dx=Math.min(360/(atlasWidth-1),sample/Math.max(.00001,metres.x));
  return {lat,lon,dx,dy:sample/metres.y,source:d.source,resolution:d.resolutionM,revision,sample};
}

function contains(a:Chart,b:LatLon,threshold:number){
  return Math.abs(wrapLongitude(b.lon-a.lon))<=threshold*a.dx*atlasWidth&&
    Math.abs(b.lat-a.lat)<=threshold*a.dy*atlasWidth;
}
function current(a:Chart|undefined,b:Chart){
  return !!a&&a.revision===b.revision&&a.source===b.source&&
    Math.abs(a.sample-b.sample)<.02*b.sample&&contains(a,b,.136);
}

function height(read:Read,lat:number,lon:number){
  const d=read(lat,lon);
  if(d?.weight===1)return d.height;
  const fallback=planetHeight(lat,lon);
  return d?fallback+(d.height-fallback)*d.weight:fallback;
}

const slope=(v:number)=>Math.max(0,Math.min(255,Math.round(128+v*127)));

// A single extra post on each side keeps the normals valid through 180°.
// Longitude is periodic, and the pole is a single point at every meridian.
function rows(j:Job,row:number,read:Read){
  const y=clampLat(j.lat+(centre+1-row)*j.dy);
  const h=j.heights,first=row*halo;
  if(Math.abs(y)===90)h.fill(height(read,y,0),first,first+halo);
  else for(let i=0;i<halo;i++){
    const x=wrapLongitude(j.lon+(i-centre-1)*j.dx);
    h[first+i]=height(read,y,x);
  }
  if(row<2)return;
  const m=grid(clampLat(j.lat+(centre+2-row)*j.dy));
  const dx=m.x*j.dx,dy=m.y*j.dy;
  for(let i=0,k=(row-2)*atlasWidth*4;i<atlasWidth;i++){
    const at=first-halo+1+i;
    const value=Math.round(Math.max(-12000,Math.min(12000,h[at])))+12000;
    j.pixels[k++]=value>>8;
    j.pixels[k++]=value&255;
    // Octets B et A · composantes est et nord de la normale unitaire.
    // Deux fois la maille entre les deux voisins du gradient central.
    const east=dx>.001?(h[at-1]-h[at+1])/(2*dx):0;
    const north=(h[at+halo]-h[at-halo])/(2*dy);
    const inverse=1/Math.sqrt(1+east*east+north*north);
    j.pixels[k++]=slope(east*inverse);
    j.pixels[k++]=slope(north*inverse);
  }
}

/** Build only complete surveys. While one is cooking the camera can still
 * use the previous texture or the permanently resident 5′ parent map. */
export function atlasRelief(read:Read=groundDetail,revision=terrainRevision,clock=()=>performance.now()){
  let live:Topography|undefined,pending:Job|undefined;
  let staged:Chart|undefined,launch=0,cancelled=0,steps=0,completed=0;
  let spare:Uint8Array|undefined,workspace:Float32Array|undefined;
  function cancel(){
    if(pending){cancelled++;spare=pending.pixels;pending=undefined;}
    staged=undefined;
  }
  function close(){cancel();live=workspace=spare=undefined;}
  function status(){
    const bytes=(live?.pixels.byteLength??0)+(spare?.byteLength??0)+
      (pending?.pixels.byteLength??0)+(workspace?.byteLength??0);
    return {steps,cancelled,completed,bytes,loading:!!staged||!!pending,rows:pending?.at??0,
      source:live?.source,resolution:live?.resolution,sample:live?.sample};
  }
  function update(p:Position,budget=1.6){
    if(!(p.span>0&&p.span<=460000&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon))){
      close();return;
    }
    const hit=read(p.lat,p.lon);
    if(!hit||!hit.weight){cancel();return;}
    const chart=prepare(p,hit,revision());
    if(current(live,chart)){cancel();return live;}
    const fallback=live&&contains(live,p,.28)&&live.sample*4>=chart.sample?live:undefined;
    const start=clock();
    if(!current(pending??staged,chart)){
      cancel();staged=chart;launch=start+110;
    }
    if(start<launch||budget<=0)return fallback;
    if(!pending){
      workspace??=new Float32Array(halo**2);
      pending={...chart,heights:workspace,at:0,pixels:spare??new Uint8Array(atlasWidth**2*4)};
      spare=undefined;staged=undefined;
    }
    // A strict row cap also bounds work if the host clock is quantised.
    steps++;
    for(let i=0;i<24;i++){
      rows(pending,pending.at++,read);
      if(pending.at===halo){
        const {lat,lon,dx,dy,source,resolution,sample,revision,pixels}=pending;
        spare=live?.pixels;
        live={lat,lon,dx,dy,source,resolution,sample,revision,pixels};
        completed++;pending=undefined;
        return live;
      }
      if(clock()-start>=budget)break;
    }
    return fallback;
  }
  return {update,status,close};
}
