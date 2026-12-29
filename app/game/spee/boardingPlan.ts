/** Plan of a damaged courier. All lengths are metres in its own frame.
 * The visible bulkheads, collision, visor plan and navigation share it.
 * The stern points to +Z. The airlock and the crew deck lie at y=0. */
export type DeckPoint={x:number;z:number};
export type DeckBox=DeckPoint&{w:number;d:number;height:number};
export type Appliance='cell'|'pressure'|'tow'|'sentry'|'crew'|'record'|'airlock'|'radio'|'charts'|'seal';
export type ApplianceSite=DeckPoint&{kind:Appliance;title:string};
export const consoles:readonly ApplianceSite[]=[
  {kind:'airlock',x:0,z:17.65,title:'Sas arrière'},
  {kind:'cell',x:-7.38,z:11,title:'Bus de secours'},
  {kind:'pressure',x:7.38,z:11,title:'Compresseur'},
  {kind:'tow',x:-7.38,z:4,title:'Anneau de remorque'},
  {kind:'sentry',x:6.96,z:4,title:'Liaison des sentinelles'},
  {kind:'radio',x:-4.6,z:13.12,title:'Fragment radio'},
  {kind:'charts',x:-5.86,z:1.04,title:'Carte de vol'},
  {kind:'seal',x:-6.9,z:-5,title:'Sceau du courrier'},
  {kind:'crew',x:6.85,z:-4,title:'Civière'},
  {kind:'record',x:0,z:-13.55,title:'Enregistreur'},
];
export const siteOf=(k:Appliance)=>consoles.find(o=>o.kind===k)!;
export const partitions:DeckBox[]=[],fixtures:DeckBox[]=[];
const wall=(x:number,z:number,w:number,d:number)=>partitions.push({x,z,w,d,height:3.64});
const solid=(x:number,z:number,w:number,d:number,height:number)=>fixtures.push({x,z,w,d,height});
const thick=.26;
wall(0,-15,17,thick);wall(0,18.55,4.6,thick);
for(const s of [-1,1]){
  wall(8.44*s,-.5,thick,29.3);
  wall(2.24*s,16.3,thick,4.66);
  wall(5.34*s,14,6.2,thick);
  for(const z of [-8,0,8])wall(5.37*s,z,6.14,thick);
  wall(s*1.72,-8,1.14,thick);
  wall(s*1.72,14,1.14,thick);
  for(const [from,to] of [[-8,-5.24],[-2.76,2.77],[5.23,9.78],[12.22,14]]){
    wall(s*2.35,(from+to)/2,thick,to-from);
  }
  solid(6.96*s,-12.1,1.32,3.8,1.26);
  solid(4.5*s,-9.6,1.1,1.48,1.25);
  solid(1.69*s,16.95,.49,1.72,2.72);
  solid(5.75*s,8.94,1.6,.89,1.76);
}
solid(3.82,1.28,1.52,1.12,2.15);
solid(5.16,6.79,1.98,1.1,1.36);
solid(-5.3,-1.22,2.12,1,1.44);
solid(-4.52,6.88,2.51,1.18,1.64);
solid(4.88,-6.69,1.7,.86,1.6);
for(const a of consoles){
  if(a.kind==='airlock')continue;
  const [w,d,height]=a.kind==='crew'?[1.3,2.72,1.06]:
    a.kind==='record'?[3.5,1.24,1.06]:
    a.kind==='charts'||a.kind==='radio'?[1.26,1,1.08]:
    a.kind==='seal'?[1.2,1.42,1.15]:[1.23,2.18,1.96];
  solid(a.x,a.z,w,d,height);
}
export const obstacles=[...partitions,...fixtures];
export const securityDoor:DeckBox={x:0,z:-8,w:2.31,d:.275,height:3.54};
export function roomAt({x,z}:DeckPoint){
  return z>=14?'Sas arrière':z<-8?'Passerelle':Math.abs(x)<2.35?'Coursive':
    z>8?x<0?'Machines':'Pompes':z>0?x<0?'Treuil':'Contrôle':x<0?'Archives':'Infirmerie';
}
export const dist=(a:DeckPoint,b:DeckPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export type Door={open:boolean};
function over(x:number,z:number,b:DeckBox,r:number){
  return Math.abs(x-b.x)<b.w*.5+r&&Math.abs(z-b.z)<b.d*.5+r;
}
export function fits(d:Door,x:number,z:number,r=.35){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!(Math.abs(x)<=8.45&&z>=-15&&z<=18.55)||z>14&&Math.abs(x)>2.24)return false;
  if(!d.open&&(z<-8||over(x,z,securityDoor,r)))return false;
  for(const b of obstacles)if(over(x,z,b,r))return false;
  return true;
}
/** Foot collision with sliding along both axes. Displacement is subdivided
 * independently of frame time so even a sprint cannot cross a closed panel. */
export function slide(d:Door,p:DeckPoint,dx:number,dz:number){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
  for(let i=0;i<n;i++){
    if(fits(d,p.x+dx/n,p.z))p.x+=dx/n;
    if(fits(d,p.x,p.z+dz/n))p.z+=dz/n;
  }
}
function clip(a:DeckPoint,dx:number,dz:number,b:DeckBox,r:number){
  const x=b.x-a.x,z=b.z-a.z,w=b.w*.5+r,h=b.d*.5+r;
  if(Math.abs(dx)<1e-8&&Math.abs(x)>w||Math.abs(dz)<1e-8&&Math.abs(z)>h)return false;
  const x0=dx?(x-w)/dx:-Infinity,x1=dx?(x+w)/dx:Infinity;
  const z0=dz?(z-h)/dz:-Infinity,z1=dz?(z+h)/dz:Infinity;
  return Math.max(0,Math.min(x0,x1),Math.min(z0,z1))<=Math.min(1,Math.max(x0,x1),Math.max(z0,z1));
}
/** A low crate stops feet, while a shoulder beam can pass above it. */
export function visible(d:Door,a:DeckPoint,b:DeckPoint,r=0,height=1.38){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(!d.open&&clip(a,dx,dz,securityDoor,r))return false;
  for(const o of obstacles)if(o.height>=height&&clip(a,dx,dz,o,r))return false;
  return true;
}
export const clearWalk=(d:Door,a:DeckPoint,b:DeckPoint)=>visible(d,a,b,.349,0);
const across=33,rows=67;
const point=(i:number)=>({x:(i%across)*.5-8,z:Math.floor(i/across)*.5-14.5});
type Node=DeckPoint&{index:number;edges:number[]};
type Field={nodes:Node[];at:(Node|undefined)[];next:Int16Array;queue:Int16Array;goal:number};
const fields=new Map<boolean,Field>();
function field(d:Door){
  const cached=fields.get(d.open);if(cached)return cached;
  const n=across*rows;
  const at=Array.from({length:n},(_,i):Node|undefined=>{
    const p=point(i);
    if(fits(d,p.x,p.z))return {...p,index:i,edges:[]};
  });
  const nodes=at.filter((v):v is Node=>!!v);
  for(const o of nodes)for(const step of [1,-1,across,-across,across-1,across+1,-across-1,-across+1]){
    const b=at[o.index+step];
    if(b&&Math.abs(b.x-o.x)<1&&clearWalk(d,o,b))o.edges.push(b.index);
  }
  const f={nodes,at,next:new Int16Array(n),queue:new Int16Array(n),goal:-1};
  fields.set(d.open,f);
  return f;
}
function cell(f:Field,d:Door,p:DeckPoint){
  const index=Math.round((p.z+14.5)*2)*across+Math.round((p.x+8)*2);
  let picked:Node|undefined,least=9;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    const c=f.at[index+a+b*across];
    if(!c)continue;
    const k=(c.x-p.x)**2+(c.z-p.z)**2;
    if(k<least&&clearWalk(d,p,c)){picked=c;least=k;}
  }
  return picked;
}
/** The two walkable graphs differ by the bridge bulkhead. Reuse an
 * integer flow field while the party is walking to the same half-metre cell. */
export function deckNext(d:Door,from:DeckPoint,to:DeckPoint):DeckPoint|undefined{
  if(clearWalk(d,from,to))return to;
  const f=field(d),dest=cell(f,d,to);
  let pos=cell(f,d,from);
  if(!pos||!dest)return;
  if(f.goal!==dest.index){
    f.next.fill(-1);f.goal=dest.index;f.next[dest.index]=dest.index;
    let end=0;
    f.queue[end++]=dest.index;
    for(let start=0;start<end;start++){
      const n=f.at[f.queue[start]]!;
      for(const i of n.edges)if(f.next[i]<0){f.next[i]=n.index;f.queue[end++]=i;}
    }
  }
  if(f.next[pos.index]<0)return;
  for(let n=0;n<12&&pos.index!==dest.index;n++){
    const next:Node=f.at[f.next[pos.index]]!;
    if(!clearWalk(d,from,next))break;
    pos=next;
  }
  return pos;
}
export function follow(d:Door,p:DeckPoint,to:DeckPoint,pace:number){
  const q=deckNext(d,p,to);
  if(!q)return;
  const dx=q.x-p.x,dz=q.z-p.z,t=Math.min(1,pace/(Math.hypot(dx,dz)||1));
  slide(d,p,dx*t,dz*t);
  return Math.atan2(dx,-dz);
}

/** A standing location in front of a unit, never in the unit itself. */
export function stationFor(kind:Appliance):DeckPoint{
  const {x,z}=siteOf(kind);
  if(kind==='airlock')return {x:0,z:16.68};
  if(kind==='record'||kind==='charts')return {x,z:z+1.35};
  if(kind==='radio')return {x,z:z-1.36};
  return {x:x-1.44*Math.sign(x),z};
}
