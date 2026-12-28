/** Excavated passage in metres. X east, Z south, positive heading clockwise
 * from north. The ramp and tunnel occupy a second walkable layer under the
 * surface. Geology and rendering are supplied by the host world. */
import {voxelSample,validVolume,volumeBounds,editVolume,type Volume} from './voxel.ts';
/** Only the reciprocal gallery indices are persisted. Geometry in the
 * tangent frame is rebuilt after projection or reload. */
// A crosscut stores reciprocal rib numbers. Projected rails and distances
// are transient, like the existing head-on junction.
export type Tie=[rib:number,peer:number,end:number];
export type Cross={rib:number;peer:number;end:number;draw:boolean;length:number;
  gap:number;shift:number;offset:number;scale:number;escape?:number};
export type Junction={crosses?:Cross[];farCrosses?:Cross[];accesses?:number;loops?:number;gap:number;offset:number;sin:number;cos:number;draw:boolean;length:number;exit:number;farWings?:number[]};
export const LINK_PITCH=.7,LINK_GAP=9,LINK_MAX=30;
export type Gallery={ties?:Tie[];link?:number;wings?:number[];slide?:number;junction?:Junction;x:number;z:number;heading:number;sections:number;blocked:boolean;volume?:Volume};
export const GALLERY_WIDTH=2.4; // half width
export const RAMP=12;
export const SECTION=7;
export const MAX_SECTIONS=6;
export const DEPTH=5.2;
export const GALLERY_LIMIT=16;
export const WALL_MARGIN=.39;
export const galleryLength=(g:Gallery)=>RAMP+SECTION*g.sections;
export const galleryFront=(g:Gallery)=>galleryLength(g)-(g.blocked?SECTION-2.25:0);

export function validGallery(g:Gallery){
  return !!g&&Number.isFinite(g.x)&&Number.isFinite(g.z)&&Number.isFinite(g.heading)&&
    Math.abs(g.heading)<=2*Math.PI&&typeof g.blocked==='boolean'&&
    Number.isInteger(g.sections)&&g.sections>=1&&g.sections<=MAX_SECTIONS&&
    (g.link===undefined||Number.isSafeInteger(g.link)&&g.link>=0&&!g.volume&&!g.blocked)&&
    (g.wings===undefined||g.link!==undefined&&Array.isArray(g.wings)&&g.wings.length>0&&g.wings.length<=2*g.sections&&
      new Set(g.wings).size===g.wings.length&&g.wings.every(n=>Number.isInteger(n)&&n!==0&&Math.abs(n)<=g.sections))&&
    (g.ties===undefined||g.link!==undefined&&Array.isArray(g.ties)&&g.ties.length>0&&g.ties.length<=2&&
      g.ties.every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger)&&a[0]!==0&&Math.abs(a[0])<=g.sections&&
        a[1]>=0&&a[1]!==g.link&&a[2]!==0&&Math.abs(a[2])<=MAX_SECTIONS&&!g.wings?.includes(a[0]))&&
      new Set(g.ties.map(a=>a[0])).size===g.ties.length)&&
    (g.slide===undefined||g.link!==undefined&&Number.isInteger(g.slide)&&g.slide>=1&&g.slide<=3)&&
    (g.volume===undefined||!g.blocked&&validVolume(g.volume));
}
export function extendGallery(g:Gallery){
  if(g.link!==undefined||g.volume||g.blocked||g.sections>=MAX_SECTIONS)return false;
  g.sections++;
  g.blocked=g.sections===3||g.sections===5;
  return true;
}
export function galleryLocal(g:Gallery,x:number,z:number){
  const u=Math.sin(g.heading),v=Math.cos(g.heading);
  return {d:(x-g.x)*u-(z-g.z)*v,t:(x-g.x)*v+(z-g.z)*u};
}
export function galleryWorld(g:Gallery,d:number,t:number){
  const u=Math.sin(g.heading),v=Math.cos(g.heading);
  return {x:g.x+d*u+t*v,z:g.z-d*v+t*u};
}

// Join opposing arches. Each end retains its own heading, which matters
// alongside a polar crossing or a non-axial approach from a second ramp.
export function joinArches(a:Gallery,b:Gallery,draw:boolean):Junction|undefined{
  if(a.blocked||b.blocked||a.volume||b.volume)return;
  const tip=galleryWorld(b,galleryLength(b),0),q=galleryLocal(a,tip.x,tip.z);
  const gap=q.d-galleryLength(a),offset=q.t,length=Math.hypot(gap,offset);
  const cos=-Math.cos(b.heading-a.heading),sin=-Math.sin(b.heading-a.heading);
  // Walled, convex bridge. Both bores must face the gap within 20 degrees.
  if(!Number.isFinite(length)||length<5.4||length>LINK_MAX||gap<length*.94||gap*cos+offset*sin<length*.94)return;
  return {gap,offset,sin,cos,length,draw,exit:galleryLength(b),farWings:b.wings};
}
// A signed section number identifies the wall and the rib. The side
// entrance is derived in metres from the parent, including after a rebase.
export const SIDE_REACH=GALLERY_WIDTH+RAMP+SECTION;
export const ribCentre=(n:number)=>RAMP+(Math.abs(n)-.5)*SECTION;
export const accessCount=(g:Gallery)=>1+(g.wings?.length??0);
export const networkCount=(g:Gallery)=>g.junction?.accesses??(accessCount(g)+(g.junction?1+(g.junction.farWings?.length??0):0));
export function sideRamp(g:Gallery,n:number):Gallery{
  const side=Math.sign(n);
  return {...galleryWorld(g,ribCentre(n),side*SIDE_REACH),heading:g.heading-side*Math.PI/2,sections:1,blocked:false};
}
export function sideDistance(g:Gallery,d:number,t:number,entrances=false){
  let nearest=Infinity;
  if(g.wings)for(const n of g.wings){
    const y=t*Math.sign(n);
    nearest=Math.min(nearest,Math.hypot(d-ribCentre(n),Math.max(0,y-SIDE_REACH,SIDE_REACH-(entrances?RAMP:RAMP+SECTION)-y)));
  }
  if(!entrances)for(const c of g.junction?.crosses??[]){
    const u=Math.max(0,Math.min(1,(Math.sign(c.rib)*t-GALLERY_WIDTH)/c.gap));
    nearest=Math.min(nearest,Math.hypot(d-ribCentre(c.rib)-u*c.offset,t*Math.sign(c.rib)-GALLERY_WIDTH-u*c.gap));
  }
  return nearest;
}
export function sideTarget(g:Gallery,d:number,t:number,yaw:number){
  const aim=Math.sin(yaw-g.heading),rib=Math.floor((d-RAMP)/SECTION)+1;
  if(!g.junction||Math.abs(aim)<.65||Math.abs(t)>GALLERY_WIDTH||rib<1||rib>g.sections||Math.abs(d-ribCentre(rib))>2.65)return;
  const n=rib*Math.sign(aim);
  if(!g.wings?.includes(n)&&!g.ties?.some(q=>q[0]===n))return n;
}
export const SLIDE_HALF=.78;
export function slideAt(g:Gallery,n=g.slide){
  return n&&g.junction?galleryLength(g)+g.junction.length*n/4:Infinity;
}
export function slideTarget(g:Gallery,d:number,t:number,yaw:number){
  if(g.slide||!g.junction||Math.abs(t)>GALLERY_WIDTH)return;
  const j=g.junction,axis=g.heading+Math.atan2(j.offset,j.gap);
  const aim=Math.cos(yaw-axis);
  if(Math.abs(aim)<.64)return;
  let best=Infinity,which:number|undefined;
  for(const n of [1,2,3]){
    const distance=(slideAt(g,n)-d)*Math.sign(aim);
    if(distance<1.85||distance>8)continue;
    const deviation=Math.abs(distance-4);
    if(deviation<best){best=deviation;which=n;}
  }
  return which;
}
export function sharedEdit(g:Gallery,d:number,t:number,yaw:number,action:'collapse'|'clear'|'branch'){
  if(!g.junction)return 'Raccord indisponible';
  if(action==='branch'){
    const n=sideTarget(g,d,t,yaw);
    if(!n)return 'Vise une paroi libre entre deux arceaux ambrés';
    return {wing:n};
  }
  if(action==='clear'){
    if(!g.slide)return 'Aucun éboulement dans le raccord';
    if(Math.abs(d-slideAt(g))>5||Math.abs(t)>GALLERY_WIDTH)return 'Approche à moins de 5 m des gravats';
    return {slide:0};
  }
  if(g.slide)return 'Déblaye le premier éboulement avant de reprendre';
  const n=slideTarget(g,d,t,yaw);
  if(!n)return 'Vise le raccord cyan à une distance de 2 à 8 m';
  return {slide:n};
}
export function withSlide<G extends {slide?:number}>(site:G,n:number){
  const next={...site};
  if(n)next.slide=n;
  else delete next.slide;
  return next;
}
export const reciprocalSlide=(a:{slide?:number},b:{slide?:number})=>
  a.slide===undefined?b.slide===undefined:b.slide===4-a.slide;
export function bridgePoint(g:Gallery,u:number,t:number){
  const j=g.junction!;
  return {d:galleryLength(g)+u*(j.gap-j.sin*t),t:t+u*(j.offset+(j.cos-1)*t)};
}
function bridgeSample(g:Gallery,d:number,t:number){
  const j=g.junction!,start=galleryLength(g),x=d-start;
  if(x<0||(x-j.gap)*j.cos+(t-j.offset)*j.sin>.001)return;
  // Inverse of the ruled strip used by GalleryMesh. At any u the two
  // rails are exactly the left and right sides of the collision section.
  let lo=0,hi=1;
  for(let i=0;i<16;i++){
    const u=(lo+hi)/2,side=(t-u*j.offset)/(1+u*(j.cos-1));
    if(u*(j.gap-j.sin*side)<x)lo=u;else hi=u;
  }
  const u=(lo+hi)/2,side=(t-u*j.offset)/(1+u*(j.cos-1));
  if(Math.abs(side)>=GALLERY_WIDTH||Math.abs(start+u*j.length-slideAt(g))<SLIDE_HALF)return;
  return {d:start+u*j.length,t:side,open:false,underground:true,floor:-DEPTH,ceiling:tunnelRoof(side)};
}
export function linkDistance(g:Gallery,d:number,t:number){
  const j=g.junction;
  if(!j)return Infinity;
  const x=d-galleryLength(g);
  const u=Math.max(0,Math.min(1,(x*j.gap+t*j.offset)/(j.length*j.length)));
  return Math.hypot(x-u*j.gap,t-u*j.offset);
}
export function exitDistance(g:Gallery,d:number,t=0){
  const j=g.junction!,total=galleryLength(g)+j.length+j.exit;
  const barrier=slideAt(g),own=d<barrier,far=!g.slide||d>barrier;
  const lateral=(g.wings||g.ties)&&Math.abs(t)>GALLERY_WIDTH?Math.abs(t):0;
  let best=Math.min(own?d+lateral:Infinity,far?total-d+lateral:Infinity);
  if(own&&g.wings)for(const n of g.wings){
    const dx=Math.abs(d-ribCentre(n)),towards=Math.sign(n)*t;
    best=Math.min(best,dx<GALLERY_WIDTH&&towards>0?SIDE_REACH-towards:SIDE_REACH+dx+lateral);
  }
  if(far)for(const c of j.farCrosses??[])best=Math.min(best,total-d-ribCentre(c.rib)+(c.escape??Infinity)+lateral);
  if(own)for(const c of j.crosses??[]){
    const dx=Math.abs(d-ribCentre(c.rib)),towards=Math.sign(c.rib)*t;
    best=Math.min(best,(c.escape??Infinity)+(dx<GALLERY_WIDTH&&towards>0?-towards:dx+lateral));
  }
  if(far&&j.farWings)for(const n of j.farWings)best=Math.min(best,total-d-ribCentre(n)+SIDE_REACH+lateral);
  return Math.max(0,best);
}

// Keep d and t in the parent frame throughout a turn. Only the ramp
// inclination and the depth of the surface lip need a side coordinate.
export function alongRamp(g:Gallery,d:number,t:number){
  return g.wings&&Math.abs(t)>=GALLERY_WIDTH&&g.wings.some(n=>t*n>0&&Math.abs(d-ribCentre(n))<=GALLERY_WIDTH+1)?
    SIDE_REACH-Math.abs(t):d;
}

export function rampFloor(d:number){
  const r=Math.max(0,Math.min(1,d/RAMP));
  return -DEPTH*r*r*(3-2*r);
}
export function tunnelRoof(t:number){
  return -DEPTH+3.5-1.08*(t/GALLERY_WIDTH)**2;
}

/** Heights are offsets from the original terrain at (x,z). A surveyor
 * standing on top of a tunnel remains above the roof until using the ramp. */
export function gallerySample(g:Gallery,x:number,z:number,underground=false,y=-DEPTH){
  const {d,t}=galleryLocal(g,x,z);
  if(underground&&g.junction?.crosses&&Math.abs(t)>=GALLERY_WIDTH)for(const c of g.junction.crosses){
    const sample=crossSample(c,d,t);
    if(sample)return sample;
  }
  if(g.wings&&Math.abs(t)>=GALLERY_WIDTH)for(const n of g.wings){
    const s=d-ribCentre(n),along=SIDE_REACH-Math.abs(t);
    if(n*t<=0||Math.abs(s)>=GALLERY_WIDTH||along<=0)continue;
    const open=along<RAMP,below=!open&&underground;
    return {d,t,open,underground:below,floor:open||below?rampFloor(along):0,ceiling:below?Math.min(tunnelRoof(s),tunnelRoof(GALLERY_WIDTH)+(Math.abs(t)-GALLERY_WIDTH)*.75):Infinity};
  }
  if(underground&&g.junction&&d>=galleryLength(g)){
    const bridge=bridgeSample(g,d,t);
    if(bridge)return bridge;
  }
  if(underground&&g.volume&&d>=galleryLength(g)){
    const cell=voxelSample(g.volume,d-galleryLength(g),t,y);
    return {d,t,open:false,underground:!!cell,floor:cell?.floor??0,ceiling:cell?.ceiling??Infinity};
  }
  const within=Math.abs(t)<GALLERY_WIDTH;
  const open=within&&d>0&&d<RAMP;
  const below=within&&underground&&d>=RAMP&&d<=galleryFront(g);
  return {d,t,open,underground:below,floor:open||below?rampFloor(d):0,
    ceiling:below?tunnelRoof(t):Infinity};
}

/** Walk substeps. Only axial passage through the portal switches layers.
 * Moving across the top of a closed roof never drops the actor through it.
 * A shoulder margin prevents contact with the tapered sides and rubble. */
export function galleryMove(g:Gallery,x:number,z:number,nextX:number,nextZ:number,underground:boolean,y=-DEPTH){
  const a=gallerySample(g,x,z,underground,y);
  const b=gallerySample(g,nextX,nextZ,a.open||a.underground,a.underground?a.floor:y);
  const inside=a.open||a.underground,enter=b.open||b.underground;
  const da=alongRamp(g,a.d,a.t),db=alongRamp(g,b.d,b.t);
  const lip=inside!==enter&&Math.max(da,db)>.91;
  const wall=b.open&&shoulderBlocked(g,b.d,b.t,b.floor)&&db>.91;
  const back=b.underground&&(shoulderBlocked(g,b.d,b.t,b.floor)||Math.abs(b.floor-a.floor)>.36);
  const allowed=!(lip||wall||back);
  const at=allowed?b:a;
  return {allowed,underground:at.underground,floor:at.floor,ceiling:at.ceiling};
}

export function shoulderBlocked(g:Gallery,d:number,t:number,y:number){
  const reach=galleryLength(g);
  if(g.junction){
    if(Math.abs(d-slideAt(g))<SLIDE_HALF+WALL_MARGIN)return true;
    if(Math.abs(t)<=GALLERY_WIDTH-WALL_MARGIN)return false;
    if(g.junction.crosses?.some(c=>c.rib*t>0&&Math.abs(d-ribCentre(c.rib))<=GALLERY_WIDTH-WALL_MARGIN))return false;
    return !g.wings?.some(n=>t*n>0&&Math.abs(d-ribCentre(n))<=GALLERY_WIDTH-WALL_MARGIN);
  }
  if(!g.volume||d<reach-WALL_MARGIN)return Math.abs(t)>GALLERY_WIDTH-WALL_MARGIN||d>galleryFront(g)-WALL_MARGIN;
  for(let i=0;i<8;i++){
    const u=d-reach+WALL_MARGIN*Math.cos(i*Math.PI/4),v=t+WALL_MARGIN*Math.sin(i*Math.PI/4);
    if(u<0){
      if(Math.abs(v)>=GALLERY_WIDTH||Math.abs(y+DEPTH)>.36)return true;
    }else{
      const at=voxelSample(g.volume,u,v,y);
      if(!at||at.ceiling<y+2||at.floor>y+.36)return true;
    }
  }
  return false;
}
export function reachOf(g:Gallery){
  if(!g.volume){
    let length=galleryLength(g)+(g.junction?.length??0);
    for(const c of g.junction?.crosses??[])length=Math.max(length,Math.hypot(ribCentre(c.rib)+c.offset,c.gap+GALLERY_WIDTH));
    return g.wings?Math.max(length,Math.hypot(galleryLength(g),SIDE_REACH)):length;
  }
  const b=volumeBounds(g.volume);
  return Math.hypot(galleryLength(g)+b.length,Math.max(-b.left,b.right));
}
/** Conservative footprint in the gallery tangent frame. */
export function volumeDistance(g:Gallery,d:number,t:number){
  if(!g.volume)return Infinity;
  const b=volumeBounds(g.volume),start=galleryLength(g);
  return Math.hypot(Math.max(0,start-d,d-start-b.length),Math.max(0,b.left-t,t-b.right));
}
export type VolumeAction='carve'|'collapse'|'clear';
export function drillGallery(g:Gallery,p:{d:number;t:number;floor:number},yaw:number,pitch:number,
  action:VolumeAction,seed:number){
  if(g.link!==undefined)return 'Galeries déjà reliées';
  if(g.blocked)return 'Déblaye les gravats avant de percer';
  return editVolume(g.volume,{d:p.d-galleryLength(g),t:p.t,floor:p.floor,yaw:yaw-g.heading,pitch},seed,action);
}

// Crosscuts connect two rib windows directly, entirely beneath the surface.
// Both ends share the same ruled-strip geometry, even for skewed headings.
export function crossPoint(c:Cross,u:number,side:number){
  return {d:ribCentre(c.rib)+side+u*(c.offset+side*(c.scale-1)),
    t:Math.sign(c.rib)*(GALLERY_WIDTH+u*(c.gap+c.shift*side))};
}
export function crossRoof(c:Cross,u:number,side:number){
  return Math.min(tunnelRoof(side),tunnelRoof(GALLERY_WIDTH)+Math.min(u,1-u)*c.gap*.75);
}
function crossSample(c:Cross,d:number,t:number){
  const x=t*Math.sign(c.rib)-GALLERY_WIDTH,y=d-ribCentre(c.rib);
  if(x<0||x>(c.gap+GALLERY_WIDTH*Math.abs(c.shift))*.501||Math.abs(y)>GALLERY_WIDTH+Math.abs(c.offset))return;
  // Fixed-point inversion stays bounded by the slope limits below.
  let u=x/c.gap,side=y;
  for(let i=0;i<5;i++){
    side=(y-u*c.offset)/(1+u*(c.scale-1));
    u=x/(c.gap+c.shift*side);
  }
  if(Math.abs(side)>=GALLERY_WIDTH||u>.5001)return;
  // Each half reports its own parent coordinates. The two charts overlap
  // by a few millimetres at the centre, eliminating polar rounding seams.
  return {d:ribCentre(c.rib)+side,t:Math.sign(c.rib)*(GALLERY_WIDTH+u*c.length),
    open:false,underground:true,floor:-DEPTH,ceiling:crossRoof(c,u,side)};
}
export function tieGeometry(a:Gallery,b:Gallery,[rib,peer,end]:Tie,draw:boolean):Cross|undefined{
  const side=Math.sign(rib);
  const position=(delta:number)=>{
    const p=galleryWorld(b,ribCentre(end)+delta,GALLERY_WIDTH*Math.sign(end));
    return galleryLocal(a,p.x,p.z);
  };
  const centre=position(0),edge=position(-side*Math.sign(end));
  const gap=centre.t*side-GALLERY_WIDTH,offset=centre.d-ribCentre(rib);
  const shift=side*(edge.t-centre.t),scale=edge.d-centre.d;
  const length=Math.hypot(gap,offset);
  if(!Number.isFinite(length)||gap<6||length>40||scale<.98||Math.abs(offset)>gap*.28||
    Math.abs(offset*scale+gap*shift)>length*.28)return;
  return {rib,peer,end,draw,length,gap,offset,scale,shift};
}
export function targetTie(g:Gallery,rib:number,candidates:Iterable<[number,Gallery]>){
  let tie:Tie|undefined,best=Infinity;
  for(const [index,b] of candidates){
    if(b.link===undefined||index===g.link||b.ties?.length===2)continue;
    for(let n=1;n<=b.sections;n++)for(const end of [n,-n]){
      if(b.wings?.includes(end)||b.ties?.some(a=>a[0]===end))continue;
      const t:Tie=[rib,index,end],c=tieGeometry(g,b,t,true);
      if(!c||c.length>=best)continue;
      best=c.length;tie=t;
    }
  }
  return tie;
}
export function addTie<T extends {ties?:Tie[]}>(g:T,tie:Tie):T{
  return {...g,ties:[...g.ties??[],tie]};
}
// Build only on the local, projected copy. Reject a half-written crossing,
// a duplicate wall or a link into a neighbouring body before accepting it.
export function attachTies(g:Gallery,index:number,project:(k:number)=>Gallery|undefined){
  if(!g.ties)return true;
  if(!g.junction)return false;
  const crosses:Cross[]=[];
  for(const tie of g.ties){
    const [rib,peer,end]=tie,b=project(peer);
    if(!b||peer===index||!b.ties?.some(([n,i,k])=>n===end&&i===index&&k===rib))return false;
    const c=tieGeometry(g,b,tie,index<peer);
    if(!c)return false;
    crosses.push(c);
  }
  g.junction.crosses=crosses;
  return true;
}
export function connected(g:Gallery,index:number){
  return g.link===index||!!g.junction?.crosses?.some(c=>c.peer===index);
}

// Nodes are the rib centres, with a connection to the last arch. Compute
// escape distances once per layout, never by scanning paths each walk step.
export function surveyNetwork(rows:Map<number,Gallery>){
  if(![...rows.values()].some(g=>g.junction?.crosses))return;
  const done=new Set<number>();
  for(const [root,g] of rows){
    if(!g.junction?.crosses||done.has(root))continue;
    let accesses=0,edges=0;
    const group=new Set([root]);
    for(const i of group){
      const a=rows.get(i)!;
      done.add(i);accesses+=accessCount(a);
      if(a.junction&&!a.slide&&rows.has(a.link!)){a.junction.farCrosses=rows.get(a.link!)?.junction?.crosses;group.add(a.link!);edges++;}
      for(const c of a.junction?.crosses??[])if(rows.has(c.peer)){group.add(c.peer);edges++;}
    }
    const dist=new Map<Cross,number>();
    for(const i of group){
      const a=rows.get(i)!,j=a.junction!;
      j.accesses=accesses;j.loops=Math.max(0,edges/2-group.size+1);
      for(const c of j.crosses??[])dist.set(c,exitDistance(a,ribCentre(c.rib)));
    }
    // Relax paths through other crosscuts, including detours around a
    // collapsed central arch. Positive edge costs bound the work.
    for(let pass=0;pass<=dist.size;pass++){
      let improved=false;
      for(const c of dist.keys()){
        const back=rows.get(c.peer)!.junction!.crosses?.find(q=>q.rib===c.end);
        if(back)c.escape=2*GALLERY_WIDTH+c.length+dist.get(back)!;
      }
      for(const c of dist.keys()){
        const b=rows.get(c.peer)!,j=b.junction!;
        const back=j.crosses?.find(q=>q.rib===c.end);
        if(!back)continue;
        for(const q of j.crosses??[]){
          const step=Math.abs(ribCentre(q.rib)-ribCentre(c.end))+(q.escape??Infinity);
          if(step<dist.get(back)!){dist.set(back,step);improved=true;}
        }
        if(!b.slide)for(const q of rows.get(b.link!)?.junction?.crosses??[]){
          const step=galleryLength(b)-ribCentre(c.end)+j.length+j.exit-ribCentre(q.rib)+(q.escape??Infinity);
          if(step<dist.get(back)!){dist.set(back,step);improved=true;}
        }
      }
      if(!improved)break;
    }
  }
}
