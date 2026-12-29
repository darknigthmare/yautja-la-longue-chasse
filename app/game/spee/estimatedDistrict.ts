import {fabric,type BlockSample} from './earthFabric.ts';
import {WGS84} from './geo.ts';
import {mappedDistrict} from './planetObstacles.ts';
import {surfacePoint} from './planetSurface.ts';
import type {Survey} from './streamedRegions.ts';
import {worldCover} from './worldCover.ts';

export type StreetCell={x:number;y:number;z:number;key:string};
export type FabricSource={at:(lat:number,lon:number)=>BlockSample|undefined};
type Spot={lat:number;lon:number};
type Corner=Spot & {x:number;z:number;ground?:number};
type Lot=Survey['buildings'][number];
type Road=Survey['roads'][number];
const rad=Math.PI/180,tiles=16384;
const longitude=(x:number)=>x*360/tiles-180;
const latitude=(y:number)=>Math.atan(Math.sinh(Math.PI*(1-2*y/tiles)))/rad;
export const midpoint=(t:StreetCell)=>({lat:latitude(t.y+.5),lon:longitude(t.x+.5)});

function random(x:number,y:number){
  let seed=Math.imul(x,0x6ab8b493)^Math.imul(y,0x32a3aff1);
  return ()=>{
    seed=(seed+0x9e3779b9)|0;
    let h=Math.imul(seed^seed>>>16,0x7feb352d);
    h=Math.imul(h^h>>>15,0x846ca68b);
    return ((h^h>>>16)>>>0)/4294967296;
  };
}
function terrain(p:Spot){
  const a=surfacePoint(p.lat,p.lon);
  return a.wet||a.shore<4?NaN:a.height;
}
const outside=(p:Spot,margin:number)=>mappedDistrict(p.lat,p.lon,margin);
function covered(p:Spot){
  const land=worldCover.at(p.lat,p.lon);
  return land===10||land===70||land===80||land===90||land===95;
}

export function* buildDistrict(t:StreetCell,source:FabricSource=fabric,
  ground=terrain,known=outside,protectedLand=covered):Generator<void,Survey|undefined>{
  if(t.z!==14)return;
  const centre=midpoint(t),w=longitude(t.x),e=longitude(t.x+1),s=latitude(t.y+1),n=latitude(t.y);
  const a=centre.lat*rad,r=1-WGS84.e2*Math.sin(a)**2;
  const east=WGS84.a*rad*Math.cos(a)/Math.sqrt(r),south=WGS84.a*rad*(1-WGS84.e2)/r**1.5;
  const width=east*(e-w),depth=south*(n-s);
  // A block spans about 75 m on the ellipsoid, including north of 70°.
  const count=Math.max(4,Math.min(32,Math.round(width/76)));
  const blocks=new Uint8Array(count**2),corners:Corner[]=[];
  const data:Survey={id:'wsf/'+t.key,name:'Quartier reconstitué',date:'2017–2019',origin:[centre.lon,centre.lat],
    bounds:[w,s,e,n],buildings:[],trees:[],water:[],parks:[],roads:[]};
  const seed=random(t.x,t.y),alpha=6.28*seed(),beta=6.28*seed(),k=Math.min(1,count/16);
  // The perimeter stays on the vector tile cut. An adjoining real street
  // survey can replace its own square without cutting one of these walls.
  function node(i:number,j:number):Corner{
    const id=j*(count+1)+i;
    if(corners[id])return corners[id];
    let u=i/count,v=j/count;
    if(i>0&&i<count&&j>0&&j<count){
      const noise=random(t.x*32+i,t.y*32+j);
      const envelope=k*Math.min(1,i*.41,j*.41,(count-i)*.41,(count-j)*.41);
      u+=envelope*(.68*Math.sin(.33*j+alpha)+.25*Math.sin(.56*i+beta)+.09*(noise()-.5))/count;
      v+=envelope*(.66*Math.cos(.38*i+beta)+.19*Math.sin(.7*j+alpha)+.09*(noise()-.5))/count;
    }
    return corners[id]={lon:w+(e-w)*u,lat:n-(n-s)*v,x:u*width,z:v*depth};
  }
  const altitude=(p:Corner)=>p.ground??=ground(p);
  const avenue=(i:number,j:number,along:boolean)=>
    ((along?t.y*count+j:t.x*count+i)+(along?3:2))%6===0;
  // Minimum separation of opposite sides of a convex quadrilateral.
  const inset=(a:Corner,b:Corner,c:Corner,d:Corner)=>{
    const u=b.x-a.x,v=b.z-a.z;
    return Math.min(u*(c.z-a.z)-v*(c.x-a.x),u*(d.z-a.z)-v*(d.x-a.x))/Math.hypot(u,v);
  };
  const major=10.4,minor=5.8;
  const setback=(a:boolean)=>(a?major:minor)/2+1.85;
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    if(i%4===0)yield;
    const a=node(i,j),b=node(i+1,j),c=node(i+1,j+1),d=node(i,j+1);
    const mid={lat:(a.lat+b.lat+c.lat+d.lat)*.25,lon:(a.lon+b.lon+c.lon+d.lon)*.25};
    const shot=source.at(mid.lat,mid.lon);
    if(!shot||shot.fraction<=0)continue;
    const draw=random(t.x*32+i,t.y*32+j);
    // Aggregate isolated farmsteads in proportion to measured cover.
    const share=Math.max(1.65,shot.fraction);
    if(draw()*share>shot.fraction||known(mid,100)||protectedLand(mid))continue;
    const z=ground(mid);
    if(!Number.isFinite(z))continue;
    const rise=Math.max(...[a,b,c,d].map(p=>Math.abs(altitude(p)-z)));
    if(!Number.isFinite(rise)||rise>13)continue;
    const across=Math.min(inset(d,a,b,c),inset(b,c,d,a));
    const deep=Math.min(inset(a,b,c,d),inset(c,d,a,b));
    if(across<27||deep<27)continue;
    const l=setback(avenue(i,j,false))/across,r=1-setback(avenue(i+1,j,false))/across;
    const top=setback(avenue(i,j,true))/deep,bottom=1-setback(avenue(i,j+1,true))/deep;
    const land=(r-l)*(bottom-top),fill=Math.min(.99,share/100/land);
    const at=(u:number,v:number)=>[
      (a.lon+(b.lon-a.lon)*u)*(1-v)+(d.lon+(c.lon-d.lon)*u)*v,
      (a.lat+(b.lat-a.lat)*u)*(1-v)+(d.lat+(c.lat-d.lat)*u)*v,
    ];
    const box=(x:number,y:number,u:number,v:number)=>[at(x,y),at(u,y),at(u,v),at(x,v)];
    const id=data.id+'/'+j+'/'+i;
    let built=0;
    function place(ring:number[][],holes?:number[][][]){
      // Vary storeys around the local satellite mean. Never label this as
      // an observed roof. Its plan, doorway and finishes are also inferred.
      const typical=shot!.height||(share>20?10.2:5.7);
      const expected=typical*(.78+.44*draw()),levels=Math.max(1,Math.round(expected/3.2));
      const pitch=!holes&&levels<=3&&draw()<.44;
      const roofHeight=pitch?1.12+draw():0;
      const height=Math.round(100*(levels*(3.04+.29*draw())+roofHeight))/100;
      const lot:Lot={id:id+'/'+built++,ring,levels,height,estimated:true};
      if(holes)lot.holes=holes;
      if(pitch){lot.roofShape=draw()<.44?'gabled':'hipped';lot.roofHeight=roofHeight;}
      else if(levels>=10&&draw()<.54)lot.material='glass';
      data.buildings.push(lot);
    }
    if(fill>.44&&fill<.94&&across>49&&deep>49&&rise<3.6&&draw()<.21){
      const gap=Math.sqrt(1-fill),mx=(r+l)/2,my=(top+bottom)/2;
      const dx=(r-l)*gap/2,dy=(bottom-top)*gap/2;
      place(box(l,top,r,bottom),[box(mx-dx,my-dy,mx+dx,my+dy).reverse()]);
    }else{
      const demand=share<4?1:share<11?2:share<24?3:4;
      const long=across>deep;
      const single=draw()<(shot.height>24?.5:.18);
      const cols=single||demand===1||across<46?1:long||demand>=3?2:1;
      const rows=single||demand===1||deep<46?1:!long||demand>=3?2:1;
      const u=(r-l)/cols,v=(bottom-top)/rows;
      const xmax=1-(cols===2?1.25:0)/(u*across),ymax=1-(rows===2?1.25:0)/(v*deep);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const sx=Math.min(xmax,Math.max(fill/ymax,Math.sqrt(fill)*(.76+draw()*.48)));
        const sy=Math.min(ymax,fill/sx);
        const dx=(xmax-sx)*draw(),dy=(ymax-sy)*draw();
        const x0=l+u*(x+dx+(xmax<1?(1-xmax)*x:0)),y0=top+v*(y+dy+(ymax<1?(1-ymax)*y:0));
        place(box(x0,y0,x0+u*sx,y0+v*sy));
      }
    }
    blocks[j*count+i]=share<6?1:share<17?2:3;
  }
  if(!data.buildings.length)return;
  // One owner per edge. A scattered hamlet gets lanes, not a city grid.
  function connect(i:number,j:number,along:boolean,lots:number){
    const a=node(i,j),b=node(i+(along?1:0),j+(along?0:1));
    const big=avenue(i,j,along)&&lots>1;
    const mid={lat:(a.lat+b.lat)*.5,lon:(a.lon+b.lon)*.5};
    if(protectedLand(mid)||!Number.isFinite(ground(mid)))return;
    if(Math.abs(altitude(a)-altitude(b))>Math.hypot(a.x-b.x,a.z-b.z)*.2)return;
    const road:Road={line:[[a.lon,a.lat],[b.lon,b.lat]],id:data.id+(along?'/e':'/s')+i+'/'+j,
      width:big?major:lots===1?3.5:minor,kind:big?'secondary':lots===1?'service':'residential'};
    data.roads.push(road);
  }
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    if(i%8===0)yield;
    const ix=j*count+i,block=blocks[ix],north=j?blocks[ix-count]:0,west=i?blocks[ix-1]:0;
    const up=Math.max(block,north),left=Math.max(block,west);
    if(up>=2||block===1)connect(i,j,true,up);
    if(left>=2||west===1&&block===1)connect(i,j,false,left);
  }
  return data;
}
