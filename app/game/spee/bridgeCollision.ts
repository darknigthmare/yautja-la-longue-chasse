import type { BridgePoint as Point, Pier, Station } from './bridge.ts';

// Each rendered triangle defines a vertical prism. Its base and top are
// parallel sloping planes. Sections can have a transverse slope at the ends.
function prism(a:Point,b:Point,c:Point,low:number,high:number) {
  const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
  const det=bx*cz-bz*cx;
  const dx=((b.y-a.y)*cz-(c.y-a.y)*bz)/det;
  const dz=((c.y-a.y)*bx-(b.y-a.y)*cx)/det;
  const slope=Math.hypot(dx,dz);
  const xMin=Math.min(a.x,b.x,c.x), xMax=Math.max(a.x,b.x,c.x);
  const zMin=Math.min(a.z,b.z,c.z), zMax=Math.max(a.z,b.z,c.z);
  const yMin=Math.min(a.y,b.y,c.y), yMax=Math.max(a.y,b.y,c.y);
  const edges=[a,b,c].map((p,i)=>{
    const q=[b,c,a][i], x=q.x-p.x,z=q.z-p.z;
    return {p,x,z,squared:x*x+z*z};
  });
  const sign=Math.sign(det);
  const plane=(x:number,z:number)=>a.y+dx*(x-a.x)+dz*(z-a.z);

  // The closest horizontal point also gives a stable contact height on
  // a narrow rail when the centre of a walking cylinder overhangs its side.
  function sample(x:number,z:number,r:number) {
    if(x<xMin-r || x>xMax+r || z<zMin-r || z>zMax+r) return;
    let distance2=Infinity, contactY=0;
    for(const edge of edges) {
      const px=x-edge.p.x,pz=z-edge.p.z;
      if(sign*(edge.x*pz-edge.z*px)>=-1e-8) continue;
      if(!r) return;
      const t=Math.max(0,Math.min(1,(px*edge.x+pz*edge.z)/edge.squared));
      const ex=edge.p.x+t*edge.x,ez=edge.p.z+t*edge.z;
      const d=(ex-x)**2+(ez-z)**2;
      if(d<distance2) {distance2=d;contactY=plane(ex,ez);}
    }
    const y=plane(x,z);
    if(distance2===Infinity) {distance2=0;contactY=y;}
    if(distance2>r*r) return;
    // Conservative envelope of the slope within the requested disc. Do
    // not use this maximum as a contact height for the walker.
    return {distance2,contactY:contactY+high,lower:Math.max(yMin,y-r*slope)+low,
      upper:Math.min(yMax,y+r*slope)+high};
  }

  // Clip against five half spaces. A thin rail can otherwise disappear
  // between the discrete ray samples used for far terrain and buildings.
  function occludes(a:Point,b:Point) {
    let enter=0,leave=1;
    function clip(start:number,end:number) {
      if(start<0 && end<0) return false;
      if(start<0) enter=Math.max(enter,start/(start-end));
      if(end<0) leave=Math.min(leave,start/(start-end));
      return enter<=leave;
    }
    const ay=a.y-plane(a.x,a.z),by=b.y-plane(b.x,b.z);
    if(!clip(ay-low,by-low)||!clip(high-ay,high-by)) return false;
    for(const e of edges) {
      const side=(p:Point)=>sign*(e.x*(p.z-e.p.z)-e.z*(p.x-e.p.x));
      if(!clip(side(a),side(b))) return false;
    }
    return true;
  }
  return {sample,occludes};
}

function pierOccludes(p:Pier,a:Point,b:Point) {
  if(Math.max(a.y,b.y)<p.bottom||Math.min(a.y,b.y)>p.top) return false;
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
  let lo=0,hi=1;
  if(dy) {
    const t0=(p.bottom-a.y)/dy,t1=(p.top-a.y)/dy;
    lo=Math.max(0,Math.min(t0,t1));
    hi=Math.min(1,Math.max(t0,t1));
  }
  const along=((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1);
  const t=Math.min(hi,Math.max(lo,along));
  return (a.x+t*dx-p.x)**2+(a.z+t*dz-p.z)**2<=p.radius**2;
}

export function bridgeSolids(points:readonly Station[],piers:readonly Pier[],width:number,
  thickness:number,railWidth:number,railHeight:number) {
  const half=width/2;
  const side=(s:Station,d:number)=>({x:s.x+d*s.nx,y:s.y+d*s.ny,z:s.z+d*s.nz});
  function strip(right:number,left:number,base:number,top:number) {
    const faces=[];
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      const ar=side(a,right),al=side(a,left),br=side(b,right),bl=side(b,left);
      faces.push(prism(ar,al,bl,base,top),prism(ar,bl,br,base,top));
    }
    return faces;
  }
  const deck=strip(-half,half,-thickness,0);
  const rails=[...strip(-half,-half+railWidth,0,railHeight),...strip(half-railWidth,half,0,railHeight)];
  const solids=[...deck,...rails];
  function surface(faces:typeof deck,x:number,z:number,r:number) {
    let d=Infinity,h=-Infinity;
    for (const face of faces) {
      const contact=face.sample(x,z,r);
      if(contact && contact.distance2<d) {
        d=contact.distance2; h=contact.contactY;
        if(!d) break;
      }
    }
    return h;
  }
  const deckY=(x:number,z:number,r=0)=>surface(deck,x,z,r);
  const pierHit=(p:Pier,x:number,z:number,r:number)=>(x-p.x)**2+(z-p.z)**2<=(r+p.radius)**2;
  function top(x:number,z:number,r=0) {
    let value=-Infinity;
    for(const face of solids) {
      const contact=face.sample(x,z,r);
      if(contact) value=Math.max(value,contact.upper);
    }
    for(const p of piers) if(pierHit(p,x,z,r)) value=Math.max(value,p.top);
    return value;
  }
  function ceiling(x:number,z:number,y:number,r=.34) {
    let value=Infinity;
    for (const faces of [deck,rails]) {
      // Disregard the surface supporting the walker. At the top of a
      // sloping deck the uphill edge of the disc is higher than its centre.
      if(y>=surface(faces,x,z,r)-1e-6) continue;
      for (const face of faces) {
        const contact=face.sample(x,z,r);
        if(contact) value=Math.min(value,Math.max(y,contact.lower));
      }
    }
    for(const p of piers) if(y<p.top && pierHit(p,x,z,r)) value=Math.min(value,Math.max(y,p.bottom));
    return value;
  }
  function intersects(x:number,z:number,y:number,r=0,height=0) {
    return solids.some(face=>{
      const c=face.sample(x,z,r);
      return c && y<c.upper && y+height>=c.lower;
    })||piers.some(p=>y<p.top && y+height>=p.bottom && pierHit(p,x,z,r));
  }
  function blocked(x:number,z:number,y:number) {
    if(piers.some(p=>y<p.top&&y+1.9>=p.bottom&&pierHit(p,x,z,.34))) return true;
    for(const faces of [deck,rails]) {
      const floor=surface(faces,x,z,.34);
      if(y>=floor-1e-6) continue;
      if(faces.some(face=>{
        const c=face.sample(x,z,.34);
        return c && y+1.9>=c.lower;
      })) return true;
    }
    return false;
  }
  function floor(x:number,z:number,y:number) {
    const rail=surface(rails,x,z,.34);
    if(y>=rail-.36 && rail!==-Infinity) return rail;
    const base=deckY(x,z,.34);
    return y>=base-.36?base:-Infinity;
  }
  function onDeck(x:number,z:number,y:number) {
    const base=deckY(x,z,.34);
    return base!==-Infinity && y>=base-.08;
  }
  function occludes(a:Point,b:Point) {
    return solids.some(face=>face.occludes(a,b)) || piers.some(p=>pierOccludes(p,a,b));
  }
  return {top,ceiling,intersects,blocked,floor,onDeck,occludes,deckY};
}
