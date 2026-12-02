type Point={readonly x:number;readonly y:number};
type Edge={readonly id:string;readonly a:Point;readonly b:Point};
type Floor={readonly polygon:readonly Point[]};
type Boundary={a:Point;b:Point};
export interface HomeworldFoundationFace {
 readonly id:string;readonly edgeId:string;readonly top:readonly [Point,Point];
 readonly polygon:readonly [Point,Point,Point,Point];
}
const EPSILON=1e-7;
const atY=(line:Boundary,x:number)=>line.a.y+(line.b.y-line.a.y)*(x-line.a.x)/(line.b.x-line.a.x);

/** A foundation starts at its measured paving edge and ends at the FIRST
 * visible paving beneath it. Keeping a full quad behind a floor mask would
 * let the same wall reappear below the pavement as a detached strip.
 *
 * Inputs are already projected with their own physical floor elevation.
 * This only compiles visible faces; it grants no terrain or collision. */
export function homeworldFoundationFaces(edge:Edge,paintedFloors:readonly Floor[],drop:number):readonly HomeworldFoundationFace[] {
 if(!Number.isFinite(drop)||drop<=EPSILON||Math.abs(edge.b.x-edge.a.x)<=EPSILON)return[];
 const left=Math.min(edge.a.x,edge.b.x),right=Math.max(edge.a.x,edge.b.x),topAt=(x:number)=>atY(edge,x);
 const topMin=Math.min(edge.a.y,edge.b.y),bottomMax=Math.max(edge.a.y,edge.b.y)+drop;
 const floors=paintedFloors.filter(floor=>{
  const xs=floor.polygon.map(p=>p.x),ys=floor.polygon.map(p=>p.y);
  return Math.max(...xs)>left&&Math.min(...xs)<right&&Math.max(...ys)>=topMin&&Math.min(...ys)<=bottomMax;
 });
 const boundaries=floors.flatMap(floor=>floor.polygon.map((a,i)=>({a,b:floor.polygon[(i+1)%floor.polygon.length]}))).filter(line=>
  Math.max(line.a.x,line.b.x)>=left&&Math.min(line.a.x,line.b.x)<=right);
 const cuts=[left,right];
 const add=(x:number)=>{if(x>left+EPSILON&&x<right-EPSILON)cuts.push(x);};
 for(const line of boundaries){
  add(line.a.x);add(line.b.x);
  for(const shift of [0,drop]){
   const da=line.a.y-topAt(line.a.x)-shift,db=line.b.y-topAt(line.b.x)-shift;
   if(da*db<0)add(line.a.x+(line.b.x-line.a.x)*da/(da-db));
  }
 }
 // The first blocking edge can change where two paving boundaries cross.
 // Split there too, otherwise a midpoint-only choice can leave a wedge.
 for(let i=0;i<boundaries.length;i++)for(let j=i+1;j<boundaries.length;j++){
  const a=boundaries[i],b=boundaries[j];
  if(Math.max(left,Math.min(a.a.x,a.b.x),Math.min(b.a.x,b.b.x))>=Math.min(right,Math.max(a.a.x,a.b.x),Math.max(b.a.x,b.b.x)))continue;
  const ax=a.b.x-a.a.x,ay=a.b.y-a.a.y,bx=b.b.x-b.a.x,by=b.b.y-b.a.y,den=ax*by-ay*bx;
  if(Math.abs(den)<=EPSILON)continue;
  const dx=b.a.x-a.a.x,dy=b.a.y-a.a.y,t=(dx*by-dy*bx)/den,u=(dx*ay-dy*ax)/den;
  if(t>0&&t<1&&u>0&&u<1)add(a.a.x+ax*t);
 }
 const xs=cuts.sort((a,b)=>a-b).filter((x,i,rows)=>!i||x-rows[i-1]>EPSILON);
 const result:HomeworldFoundationFace[]=[];
 for(let i=1;i<xs.length;i++){
  const x1=xs[i-1],x2=xs[i],middle=(x1+x2)/2,top=topAt(middle);
  let blocker:Boundary|null=null,height=drop,hidden=false;
  for(const floor of floors){
   const crossings=floor.polygon.flatMap((a,index)=>{
    const b=floor.polygon[(index+1)%floor.polygon.length];
    return (a.x>middle)===(b.x>middle)?[]:[{a,b}];
   }).sort((a,b)=>atY(a,middle)-atY(b,middle));
   for(let j=0;j+1<crossings.length;j+=2){
    const upper=atY(crossings[j],middle),lower=atY(crossings[j+1],middle);
    // A floor ending AT our top owns this edge; it does not hide its wall.
    if(lower<=top+EPSILON)continue;
    if(upper<=top+EPSILON){hidden=true;break;}
    if(upper-top<height){height=upper-top;blocker=crossings[j];}
   }
   if(hidden)break;
  }
  if(hidden||height<=EPSILON)continue;
  const a={x:x1,y:topAt(x1)},b={x:x2,y:topAt(x2)};
  const depthAt=(x:number)=>blocker?Math.max(0,Math.min(drop,atY(blocker,x)-topAt(x))):drop;
  const oriented=edge.a.x<=edge.b.x?[a,b] as const:[b,a] as const;
  const [from,to]=oriented;
  result.push({id:edge.id+':face-'+i,edgeId:edge.id,top:oriented,
   polygon:[from,to,{x:to.x,y:to.y+depthAt(to.x)},{x:from.x,y:from.y+depthAt(from.x)}]});
 }
 return result;
}
