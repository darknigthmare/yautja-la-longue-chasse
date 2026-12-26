import {attachTies,surveyNetwork,connected,sideDistance,joinArches,linkDistance,shoulderBlocked,galleryMove,gallerySample,galleryLength,galleryLocal,GALLERY_WIDTH,RAMP,reachOf,volumeDistance,type Gallery} from './gallery';
import {V,add,mul,sub,norm,dot,cross,unit,clamp,seedOf,type StarNode} from './starCatalog';
import type {Vec3} from './solar';
import {makeRelief,octave,riverBed,spatialHash} from './exoRelief';
import {countryOf} from './exoReserve';
import {identityOf} from './exoIdentity';
import {cityField,cityLocal,levelled,roofAt} from './exoCityPlan';
export {spatialHash};

export type ExoPoint={lat:number;lon:number};
/** Ground kept free of plants: 16 m around a ruin, less around a halt. */
export type ExoClearing=ExoPoint&{clear?:number};
export const clearingKey=(list:readonly ExoClearing[])=>list.map(c=>c.lat+','+c.lon).join('|');
export type ExoGallery=ExoPoint&Pick<Gallery,'heading'|'sections'|'blocked'|'volume'|'link'|'slide'|'wings'|'ties'>&{system:string;body:string};
export type ExoDig=ExoPoint&{system:string;body:string;depth:number};
export const CUT_RADIUS=4.2;
const rad=Math.PI/180;
export const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

/** Body-fixed east, outward normal and north. All distances are metres. */
export function surfaceFrame(p:ExoPoint){
  const a=p.lat*rad,b=p.lon*rad;
  const up=V(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b));
  const east=V(Math.cos(b),0,-Math.sin(b));
  return {east,up,north:cross(up,east)};
}
export const surfacePoint=(d:Vec3)=>({
  lat:Math.atan2(d.y,Math.hypot(d.x,d.z))/rad,lon:Math.atan2(d.x,d.z)/rad,
});

/** Parallel transport avoids switching the pilot's left and right at a pole. */
export function travel(p:ExoPoint,bearing:number,metres:number,radius:number){
  const {up,north,east}=surfaceFrame(p),a=metres/radius;
  const along=add(mul(north,Math.cos(bearing)),east,Math.sin(bearing));
  const next=surfacePoint(add(mul(up,Math.cos(a)),along,Math.sin(a)));
  const f=surfaceFrame(next),dir=add(mul(along,Math.cos(a)),up,-Math.sin(a));
  return {...next,turn:wrap(Math.atan2(dot(dir,f.east),dot(dir,f.north))-bearing)};
}
export function rangeTo(origin:ExoPoint,target:ExoPoint,radius:number){
  const frame=surfaceFrame(origin),v=surfaceFrame(target).up;
  const d=sub(v,frame.up);
  return {distance:2*radius*Math.asin(Math.min(1,norm(d)/2)),
    bearing:Math.atan2(dot(d,frame.east),dot(d,frame.north))};
}

/** Rotate around the axis and tilt in the same order as the orbital globe (ZXY). */
export function rotateBody(v:Vec3,b:StarNode,time:number,inverse=false){
  const t=b.tilt,w=time*2*Math.PI/b.spin;
  const x=(p:Vec3,a:number)=>V(p.x,p.y*Math.cos(a)-p.z*Math.sin(a),p.y*Math.sin(a)+p.z*Math.cos(a));
  const y=(p:Vec3,a:number)=>V(p.x*Math.cos(a)+p.z*Math.sin(a),p.y,p.z*Math.cos(a)-p.x*Math.sin(a));
  return inverse?y(x(v,-t),-w):x(y(v,w),t);
}

// A tunnel belongs to a geographic entrance, never to the transient render
// chart. Projection onto that entrance's tangent plane works at both poles.
export function galleryFrame(site:ExoGallery,radius:number,other?:ExoGallery,draw=false,all?:readonly ExoGallery[]){
  const axes=surfaceFrame(site),origin=mul(axes.up,radius);
  const local:Gallery={x:0,z:0,heading:site.heading,sections:site.sections,blocked:site.blocked,volume:site.volume,link:site.link,slide:site.slide,wings:site.wings,ties:site.ties};
  function project(p:ExoPoint){
    const delta=sub(mul(surfaceFrame(p).up,radius),origin);
    return {x:dot(delta,axes.east),z:-dot(delta,axes.north),range:norm(delta)};
  }
  function relative(target:ExoGallery){
    if(!target||target.system!==site.system||target.body!==site.body)return;
    const base=project(target);
    if(base.range>=165)return;
    const tip=project(travel(target,target.heading,1,radius));
    return {...target,x:base.x,z:base.z,heading:Math.atan2(tip.x-base.x,base.z-tip.z)};
  }
  if(other){
    const peer=relative(other);
    if(peer)local.junction=joinArches(local,peer,draw);
  }
  const tied=!all||attachTies(local,all.indexOf(site),i=>relative(all[i]));
  const length=reachOf(local),arch=galleryLength(local);
  function distance(p:ExoPoint,ownBridge=false){
    const {x,z,range}=project(p);
    if(range>length+2000)return range-length;
    const {d,t}=galleryLocal(local,x,z);
    return Math.min(Math.hypot(d-clamp(d,0,arch),t),sideDistance(local,d,t),ownBridge?Infinity:linkDistance(local,d,t),volumeDistance(local,d,t));
  }
  function opening(x:number,y:number,z:number){
    const delta=V(x-origin.x,y-origin.y,z-origin.z);
    if(dot(delta,delta)>((local.wings?length:RAMP)+GALLERY_WIDTH)**2)return false;
    return gallerySample(local,dot(delta,axes.east),-dot(delta,axes.north)).open;
  }
  return {site,local,length,project,distance,opening,relative,tied};
}

/** One continuous 3D field sampled on a sphere. No UV seam, polar cap or
 * world-size height map. Digs use short chords to retain centimetre precision. */
export function makeTerrain(body:StarNode,digs:readonly ExoDig[]=[],system?:string,
  galleries:readonly ExoGallery[]=[]){
  const seed=seedOf(body.id),radius=body.radius;
  const rugged=body.biome==='volcano'?1.5:body.biome==='ice'||body.biome==='desert'?.75:1;
  const holes=digs.filter(d=>d.body===body.id&&(!system||d.system===system))
    .map(d=>({...mul(surfaceFrame(d).up,radius),depth:d.depth}));
  const passages=galleries.filter(g=>g.body===body.id&&(!system||g.system===system))
    .map(g=>g.link===undefined?galleryFrame(g,radius):
      galleryFrame(g,radius,galleries[g.link],galleries.indexOf(g)<g.link,galleries));
  if(passages.some(g=>g.local.ties))surveyNetwork(new Map(passages.map(g=>[galleries.indexOf(g.site),g.local])));
  function opening(x:number,y:number,z:number){
    return passages.some(g=>g.opening(x,y,z));
  }
  function openAt(p:ExoPoint){
    if(!passages.length)return false;
    const a=mul(surfaceFrame(p).up,radius);
    return opening(a.x,a.y,a.z);
  }
  function passage(p:ExoPoint&{floor?:number},underground=false){
    for(const g of passages){
      const {x,z,range}=g.project(p);
      if(range>g.length+GALLERY_WIDTH)continue;
      const at=gallerySample(g.local,x,z,underground,g.local.volume&&p.floor!==undefined?p.floor-sample(p):undefined);
      if(at.underground||at.open)return {...at,site:g.site,local:g.local};
    }
    return null;
  }
  function cut(x:number,y:number,z:number){
    let depth=0;
    for(const h of holes){
      const dx=x-h.x;
      if(Math.abs(dx)>=CUT_RADIUS)continue;
      const r2=(dx*dx+(y-h.y)**2+(z-h.z)**2)/CUT_RADIUS**2;
      if(r2<1)depth=Math.max(depth,h.depth*(1-r2)**2);
    }
    return depth;
  }
  const swell=octave(seed,7300),hill=octave(seed+1,720),knoll=octave(seed+2,91),lump=octave(seed+3,17),clod=octave(seed+4,3.8);
  const relief=makeRelief(body.biome,seed,identityOf(body));
  // Water lies smooth: no clod shows through it.
  const calm=(s:number)=>{const d=Math.abs(s);return d>=2?1:d<=.9?.08:.08+.92*(d-.9)/1.1;};
  /** `far` leaves out what is smaller than a cell of the distant mesh. */
  const country=countryOf(body.id);
  const stream=(x:number,y:number,z:number)=>{
    if(country){const p=country.local(x,y,z);if(p.far<country.edge)return country.stream(p.x,p.z);}
    return relief.stream(x,y,z);
  };
  function raw(x:number,y:number,z:number,far=false){
    if(!country)return natural(x,y,z,far);
    const p=country.local(x,y,z),w=country.weight(p.far);
    if(!w)return natural(x,y,z,far);
    // The river of the plan is dug by the same rule as any other.
    const s=country.stream(p.x,p.z),h=country.height(p.x,p.z,knoll(x,y,z)*16,far?0:lump(x,y,z)*1.8+clod(x,y,z)*.21)-riverBed(s);
    return w===1?h:h*w+natural(x,y,z,far)*(1-w);
  }
  function natural(x:number,y:number,z:number,far:boolean){
    return relief.height(x,y,z,rugged*(swell(x,y,z)*940+hill(x,y,z)*125+knoll(x,y,z)*16))+
      (far?0:rugged*(lump(x,y,z)*1.8+clod(x,y,z)*.21)*calm(relief.stream(x,y,z)));
  }
  const cities=cityField(body,(x,y,z)=>raw(x,y,z,true),stream);
  // An advanced people levels the ground it builds on.
  const base=(x:number,y:number,z:number,far=false)=>levelled(cities.at(x,y,z),radius,x,y,z,()=>raw(x,y,z,far));
  const sample=(p:ExoPoint)=>{
    const {x,y,z}=mul(surfaceFrame(p).up,radius);
    return base(x,y,z)-cut(x,y,z);
  };
  /** What stands under the feet: the ground, or the roof built over it. */
  const footing=(p:ExoPoint)=>{
    const v=mul(surfaceFrame(p).up,radius);
    if(country){const q=country.local(v.x,v.y,v.z);if(q.far<country.edge)return base(v.x,v.y,v.z)-cut(v.x,v.y,v.z)+country.top(q.x,q.z);}
    if(!cities.lived)return sample(p);
    const c=cities.at(v.x,v.y,v.z),h=base(v.x,v.y,v.z)-cut(v.x,v.y,v.z);
    if(!c)return h;
    const {x,z}=cityLocal(c,v);
    return x*x+z*z<c.radius*c.radius?h+roofAt(c,x,z):h;
  };
  /** Is the point inside a city, or closer to its edge than the margin? */
  const builtOver=(p:ExoPoint,margin=0)=>{const c=cityAt(p);return !!c&&c.distance<c.city.radius+margin;};
  /** Ground that already belongs to someone: nothing wild settles there. */
  const taken=(p:ExoPoint,margin=0)=>{
    if(country){const v=mul(surfaceFrame(p).up,radius);if(country.local(v.x,v.y,v.z).far<country.edge+margin)return true;}
    return builtOver(p,margin);
  };
  const cityAt=(p:ExoPoint)=>{
    if(!cities.lived)return null;
    const v=mul(surfaceFrame(p).up,radius),c=cities.at(v.x,v.y,v.z);
    return c&&{city:c,...cityLocal(c,v),distance:Math.hypot(v.x-c.up.x*radius,v.y-c.up.y*radius,v.z-c.up.z*radius)};
  };
  function step(from:ExoPoint&{floor?:number},to:ExoPoint,below=false){
    // Crossing the seam between the two tangent charts must not trigger
    // either end wall. Shoulders still have to clear the receiving arch.
    if(below){
      const a=passage(from,true);
      if(a?.local.junction&&a.underground){
        const q=passage(to,true);
        if(q?.underground&&(q.site===a.site||connected(a.local,galleries.indexOf(q.site))))
          return {allowed:!shoulderBlocked(q.local,q.d,q.t,q.floor),underground:true,height:sample(to)+q.floor};
      }
    }
    for(const g of passages){
      const a=g.project(from);
      if(a.range>g.length+GALLERY_WIDTH+1)continue;
      const b=g.project(to);
      const move=galleryMove(g.local,a.x,a.z,b.x,b.z,below,g.local.volume&&from.floor!==undefined?from.floor-sample(from):undefined);
      if(!move.allowed||move.underground||move.floor!==0){
        return {allowed:move.allowed,underground:move.underground,height:sample(to)+move.floor};
      }
    }
    return {allowed:true,underground:false,height:footing(to)};
  }
  return {radius,seed,base,wild:relief.wild,stream,province:relief.province,cut,sample,footing,cities,cityAt,builtOver,taken,country,passages,opening,openAt,passage,step};
}
export type ExoTerrain=ReturnType<typeof makeTerrain>;
export function plantSite(x:number,y:number,z:number,radius:number){
  return mul(unit(V(x,y,z)),radius);
}
export const shadeSoil=(height:number)=>clamp(.45+height/790,.03,1);
