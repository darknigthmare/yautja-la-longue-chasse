import type {Survey} from './streamedRegions.ts';
import catalogue from './data/earthSheds.json' with {type:'json'};

type Point=[number,number];type House=Survey['buildings'][number];
/** The vaulted glass roof of a station: heading of its tracks (radians from east to north), number of naves side by side,
 * height of the foot of the vaults, share of the arc that is glazed, colours of the iron and of the closed part. */
export type Shed={axis:number;spans:number;foot:number;glass:number;iron:string;clad:string;
  /** Sides of the outline made by the edge of a tile: no screen closes them. */ seams?:number[];
  /** Ends of the axis and width of the hall, when a tile holds but a part of it. */ whole?:{ring:Point[]};
  /** The same, laid on the ground by `planetObstacles`. */ frame?:{x:number;z:number}[]};
type Known={name:string;axis?:number[][];near?:number[];width?:number;spans?:number;crown?:number;iron?:string;clad?:string;glass?:number;whole?:boolean};
const known=catalogue.known as Known[],{standard,lands}=catalogue,KY=111320;

const inside=(x:number,y:number,ring:readonly (readonly number[])[])=>{
  let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))hit=!hit;}return hit;
};
/** What is left of an outline on one side of a line. */
function cut(ring:Point[],side:(p:Point)=>number){
  const out:Point[]=[];
  ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length],a=side(p),b=side(q);if(a>=0)out.push(p);if(a>=0!==b>=0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});
  return out;
}
/** Shares of an outline seen along the tracks: `u` across them, `v` along. */
const frame=(axis:number,[lon,lat]:Point)=>{
  const kx=KY*Math.cos(lat*Math.PI/180),c=Math.cos(axis),s=Math.sin(axis);
  return {to:([x,y]:readonly number[]):Point=>{const p=(x-lon)*kx,q=(y-lat)*KY;return [q*c-p*s,p*c+q*s];},from:(u:number,v:number):Point=>[lon+(v*c-u*s)/kx,lat+(u*c+v*s)/KY]};
};
const spread=(list:number[])=>[Math.min(...list),Math.max(...list)] as const;

/** Glazes a hall the trains run into, when its shape and its country allow it. `add` receives the parts cut away from a hall
 * whose survey runs together with its neighbours. Returns false when the hall keeps its flat roof. */
export function glaze(hall:House,survey:Survey,foot:number,add:(b:House)=>void):boolean{
  const origin=hall.ring[0] as Point,kx=KY*Math.cos(origin[1]*Math.PI/180);
  if(!lands.some(([w,s,e,n])=>origin[0]>w&&origin[0]<e&&origin[1]>s&&origin[1]<n)||hall.holes?.length)return false;
  const middle=(k:Known):Point=>k.axis?[(k.axis[0][1]+k.axis[1][1])/2,(k.axis[0][0]+k.axis[1][0])/2]:[k.near![1],k.near![0]];
  const heart=hall.ring.reduce((s,p)=>[s[0]+p[0]/hall.ring.length,s[1]+p[1]/hall.ring.length],[0,0]);
  const rect=(k:Known)=>{const [[a,b],[c,d]]=k.axis!,axis=Math.atan2((c-a)*KY,(d-b)*kx);return {axis,f:frame(axis,middle(k)),half:k.width!/2,reach:Math.hypot((c-a)*KY,(d-b)*kx)/2};};
  const entry=known.find(k=>{const [x,y]=middle(k);if(k.whole){const {f,half,reach}=rect(k),[u,v]=f.to(heart);return Math.abs(u)<half*.8&&Math.abs(v)<reach;}return k.near?Math.hypot((x-origin[0])*kx,(y-origin[1])*KY)<k.near[2]:inside(x,y,hall.ring);});
  // Two headings that differ by half a turn are one: average twice the angle.
  let cos=0,sin=0,total=0;
  for(const {kind,line} of survey.roads)if(kind==='rail'||kind==='siding')for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],p=(c-a)*kx,q=(d-b)*KY,whole=Math.hypot(p,q),parts=Math.max(1,Math.ceil(whole/6)),t=2*Math.atan2(q,p);
    let under=0;for(let k=0;k<parts;k++)if(inside(a+(c-a)*(k+.5)/parts,b+(d-b)*(k+.5)/parts,hall.ring))under++;
    const l=whole*under/parts;cos+=l*Math.cos(t);sin+=l*Math.sin(t);total+=l;
  }
  if(total<120||Math.hypot(cos,sin)<total*.965)return false;
  let axis=Math.atan2(sin,cos)/2,crown=entry?.crown;
  let whole:Shed['whole'];
  if(entry?.axis){
    const {f,half,reach,axis:exact}=rect(entry),ring=hall.ring as Point[],corners=[f.from(-half,-reach),f.from(half,-reach),f.from(half,reach),f.from(-half,reach)];axis=exact;
    if(entry.whole)whole={ring:corners};else{
    const across=(k:number)=>(p:Point)=>f.to(p)[0]*k-half,along=(k:number)=>(p:Point)=>f.to(p)[1]*k-reach,within=(p:Point)=>reach-Math.abs(f.to(p)[1]);
    for(const [i,part] of [cut(ring,along(1)),cut(ring,along(-1)),...[1,-1].map(k=>cut(cut(cut(ring,p=>reach-f.to(p)[1]),p=>reach+f.to(p)[1]),across(k)))].entries())
      if(part.length>2&&part.some(p=>i<2?Math.abs(f.to(p)[1])>reach+4:Math.abs(f.to(p)[0])>half+4&&within(p)>-1))add({...hall,id:hall.id+'/'+i,ring:part});
    hall.ring=corners;}
  }
  const f=frame(axis,hall.ring[0] as Point),flat=hall.ring.map(p=>f.to(p)),[u0,u1]=body(flat),[v0,v1]=spread(flat.map(p=>p[1])),width=u1-u0,long=v1-v0;
  let area=0;flat.forEach((p,i)=>{const q=flat[(i+1)%flat.length];area+=p[0]*q[1]-q[0]*p[1];});
  if(!whole&&(width<12||width>240||long<45||Math.abs(area)/2<width*long*.72))return false;
  // The edge of a tile that runs along the tracks has cut a nave in two: half a vault would lean on nothing.
  const [w,s,e,n]=survey.bounds,edges=[([x]:readonly number[])=>Math.abs(x-w)*kx<1,([x]:readonly number[])=>Math.abs(x-e)*kx<1,([,y]:readonly number[])=>Math.abs(y-s)*KY<1,([,y]:readonly number[])=>Math.abs(y-n)*KY<1];
  const seams=hall.clipped?hall.ring.flatMap((p,i)=>edges.some(on=>on(p)&&on(hall.ring[(i+1)%hall.ring.length]))?[i]:[]):[];
  if(!whole&&hall.clipped&&Math.min(Math.abs(Math.cos(axis)),Math.abs(Math.sin(axis)))<.2){
    const upright=Math.abs(Math.sin(axis))>.9;
    if(hall.ring.some(([x,y])=>upright?Math.min(Math.abs(x-w),Math.abs(x-e))*kx<1:Math.min(Math.abs(y-s),Math.abs(y-n))*KY<1))return false;
  }
  const spans=entry?.spans??(width<=standard.single?1:Math.round(width/standard.span)),nave=width/spans,usual=standard.foot+standard.slope*nave;
  if(!crown)crown=spans===1&&hall.height>12&&hall.height<usual*1.7?hall.height:usual;
  Object.assign(hall,{hidden:true,closed:true,minHeight:foot,height:Math.max(foot+2,crown),
    shed:{axis,spans,foot,glass:entry?.glass??standard.glass,iron:entry?.iron??standard.iron,clad:entry?.clad??standard.clad,...seams.length?{seams}:{},...whole?{whole}:{}}});
  delete hall.roofShape;delete hall.roofHeight;delete hall.levels;
  return true;
}

/** From wall to wall: the small bays that jut out of the sides of an outline (`u` across, `v` along) do not count. */
function body(flat:Point[]):[number,number]{
  const [u0,u1]=spread(flat.map(p=>p[0])),[v0,v1]=spread(flat.map(p=>p[1]));
  const full=(u:number)=>{const hits:number[]=[];flat.forEach(([a,b],i)=>{const [c,d]=flat[(i+1)%flat.length];if((a>u)!==(c>u))hits.push(b+(d-b)*(u-a)/(c-a));});
    hits.sort((a,b)=>a-b);let long=0;for(let i=1;i<hits.length;i+=2)long+=hits[i]-hits[i-1];return long>(v1-v0)*.5;};
  let a=u0,b=u1;const most=(u1-u0)*.25;
  while(a<u0+most&&!full(a+.05))a+=.25;while(b>u1-most&&!full(b-.05))b-=.25;
  return a<u0+most&&b>u1-most?[a,b]:[u0,u1];
}

/** Lines between two naves, where they need columns. */
export function* valleys({ring,shed}:House):Generator<Point>{
  if(!shed||shed.spans<2||shed.whole)return;
  const f=frame(shed.axis,ring[0] as Point),flat=ring.map(p=>f.to(p)),[u0,u1]=body(flat),[v0,v1]=spread(flat.map(p=>p[1]));
  for(let i=1;i<shed.spans;i++)for(let v=v0+5;v<v1;v+=10)yield f.from(u0+(u1-u0)*i/shed.spans,v);
}

/** The vaults over the projected outline (x east, z south): their frame and their height above the foot. */
export function vaults(ring:readonly {x:number;z:number}[],shed:Shed,height:number){
  const c=Math.cos(shed.axis),s=Math.sin(shed.axis),across=(x:number,z:number)=>-z*c-x*s,along=(x:number,z:number)=>x*c-z*s;
  const [u0,u1]=body((shed.frame??ring).map((p):Point=>[across(p.x,p.z),along(p.x,p.z)])),nave=(u1-u0)/shed.spans,rise=height-shed.foot;
  const curve=(t:number)=>rise*Math.max(0,1-t*t)**.68;
  return {u0,u1,nave,rise,across,along,curve,
    place:(u:number,v:number)=>({x:v*c-u*s,z:-u*c-v*s}),
    at(x:number,z:number){const k=Math.max(0,Math.min(shed.spans-1e-6,(across(x,z)-u0)/nave)),t=(k%1)*2-1;return {height:curve(t),grade:Math.abs(curve(Math.min(1,t+.02))-curve(Math.max(-1,t-.02)))/(.02*nave)};}};
}
