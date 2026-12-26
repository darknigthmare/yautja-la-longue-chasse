import type {ShipLife} from './shipLife';
import type {HullWalk} from './hullWalk';
import type {ShipPart} from './starDamage';
import type {SpeeState,Controls} from './simulation';

// Distances along the sliding lifeline, in metres. In rail mode p.x is
// signed arc length, p.z is cross-track displacement, not a world offset.
export type Side=-1|1;
export type Rail={side:Side;medic:number;tow:boolean;anchor?:number};
export const shortLine=4;
export const railLine=(p:HullWalk)=>Math.hypot(p.x-(p.rail?.anchor??p.x),p.y,p.z);
export function burn(p:HullWalk,c:Controls,right:number,along:number,dt:number){
  const k=4.8*dt/Math.max(1,Math.hypot(right,c.lift,along));
  p.vx+=right*k;p.vy+=c.lift*k;p.vz+=along*k;
  const speed=Math.hypot(p.vx,p.vy,p.vz);
  const damp=Math.min(1,7/Math.max(.001,speed))*(c.sprint?Math.max(0,1-7*dt):1);
  p.vx*=damp;p.vy*=damp;p.vz*=damp;
}
export const railName=(side:Side)=>side<0?'Bâbord':'Tribord';
export const stranded=(side:Side)=>side<0?46:63;
export const recovered=(h:ShipLife,side:Side)=>!!((h.recovered??0)&(side<0?1:2));
export const workTime=3;
export const socket=(side:Side,i:number):ShipPart=>i===1?
  side<0?'gunPort':'gunStarboard':side<0?'port':'starboard';
export const railPost=(side:Side,i:number)=>i===0?stranded(side):i===1?92:152;
const bit=(side:Side,i:number)=>1<<((side<0?0:2)+i-1);
export const checkedSocket=(h:ShipLife,side:Side,i:number)=>!!((h.flanks??0)&bit(side,i));

// Cross-section at carrier z=120 m. The two maintenance ways clear the
// command ribs, turn over the pressure hull, then land on the two wings.
// A Hermite profile gives a continuous normal at each change of slope.
export const dorsalHeight=81.4;
const profile=[
  [0,dorsalHeight,0],[20,dorsalHeight,0],[37,84.6,0],[46,77,-.7],[56,70.5,-.88],
  [65,62.2,-.4],[83,56.2,-.38],[97,48.9,-.68],[106,40.5,-1.23],
  [119,24.5,-.39],[126,23,0],[148,23,0],
];
function crossSection(x:number){
  let i=1;
  while(i<profile.length-1&&profile[i][0]<x)i++;
  const [a,y,m]=profile[i-1],[b,v,n]=profile[i],d=b-a,t=(x-a)/d;
  return y+(v-y)*t*t*(3-2*t)+d*t*(1-t)*((1-t)*m-t*n)-dorsalHeight;
}
const knots=[{x:0,y:0,s:0,a:0}];
for(let x=.5;x<=148;x+=.5){
  const y=crossSection(x),prev=knots.at(-1)!;
  const s=prev.s+Math.hypot(.5,y-prev.y);
  const a=Math.atan((crossSection(x+.01)-crossSection(x-.01))/.02);
  knots.push({x,y,s,a});
}
export const railEnd=knots.at(-1)!.s-1.6;
export const railSurface=knots;
export function railPose(x:number){
  const side=Math.sign(x),s=Math.abs(x);
  let lo=0,hi=knots.length-1;
  while(hi-lo>1){
    const i=(hi+lo)>>1;
    if(knots[i].s<=s)lo=i;else hi=i;
  }
  const a=knots[lo],b=knots[hi],t=(s-a.s)/(b.s-a.s);
  return {x:side*(a.x+.5*t),y:a.y+(b.y-a.y)*t,angle:side*(a.a+(b.a-a.a)*t)};
}
export const railFloor=(x:number)=>crossSection(Math.min(148,Math.abs(x)));
export function railContact(p:HullWalk){
  const side=p.rail!.side;
  for(let i=0;i<3;i++)if(Math.abs(side*p.x-railPost(side,i))<1.85)return i;
  return -1;
}
const returnSpeed=6.5;
// Reserve for the more distant of the two carriages. During a tow the
// rescuer uses the powered track on recall, leaving eight seconds in hand.
export const airReserve=(p:HullWalk)=>8+Math.max(Math.hypot(p.x,p.y,p.z),p.rail?.medic??0)/returnSpeed;
const radius=(x:number)=>Math.max(.7,1.6-Math.abs(x)*.1);
function canUnclip(h:ShipLife,r:Rail){
  return !r.tow&&!recovered(h,r.side)&&r.medic===stranded(r.side);
}
export function validRail(p:HullWalk,h:ShipLife){
  const r=p.rail;
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==3+Number(r.anchor!==undefined)||
     (r.side!==-1&&r.side!==1)||typeof r.tow!=='boolean'||!Number.isFinite(r.medic)||
     r.medic<0||r.medic>stranded(r.side)||r.tow&&r.medic===0||
     recovered(h,r.side)&&(r.medic!==0||r.tow))return false;
  const i=p.check;
  if(r.anchor!==undefined){
    if(p.boots||p.reel||!Number.isFinite(r.anchor)||r.anchor*r.side< -1.6||
       r.anchor*r.side>railEnd||railLine(p)>shortLine+.0001)return false;
  }else if(!p.reel&&!p.boots)return false;
  return p.x*r.side>=-1.6&&p.x*r.side<=railEnd&&Math.abs(p.z)<=radius(p.x)+1e-6&&
    p.y<=shortLine&&(p.reel||p.air>airReserve(p))&&
    (i===null?p.progress===0:p.boots&&i>=0&&i===railContact(p)&&p.progress>=0&&p.progress<workTime&&
      (i===0?canUnclip(h,r):!checkedSocket(h,r.side,i)));
}
export function clipRail(s:SpeeState,side:Side){
  const p=s.hullWalk!;
  if(p.rail||!p.boots||Math.hypot(p.x,p.z)>=1.6)return 'Rejoins la trappe avec les semelles verrouillées';
  if(p.air<30)return 'Refais le plein au caisson';
  p.rail={side,medic:0,tow:false};
  p.vx=p.vz=0;p.z=Math.max(-radius(p.x),Math.min(radius(p.x),p.z));
  s.yaw=side*Math.PI/2;s.pitch=-.22;
  return railName(side)+' · longe sur rail. Avance vers le premier anneau.';
}
export function interactOnRail(s:SpeeState,repair?:(part?:ShipPart)=>string|undefined){
  const p=s.hullWalk!,h=s.shipLife!,r=p.rail!,side=r.side;
  if(!p.boots)return 'Verrouille les semelles avant d’intervenir';
  if(Math.abs(p.x)<1.6){
    if(r.medic>0)return 'Rappelle les deux chariots avec R';
    delete p.rail;
    p.vx=p.vz=0;
    return 'Longe centrale verrouillée';
  }
  const i=railContact(p);
  if(i<0)return 'Approche-toi de l’anneau';
  if(Math.hypot(p.vx,p.vz)>.35)return 'Immobilise-toi sur le rail';
  if(i===0){
    if(!canUnclip(h,r))return recovered(h,side)||r.tow?'Secours effectué':'Attends le secouriste';
  }else if(checkedSocket(h,side,i)){
    if(!h.patches)return 'Renfort requis aux machines';
    const part=repair?.(socket(side,i));
    if(!part)return 'Aucune intervention disponible';
    h.patches--;h.repairs++;
    return part+' · restauré à 100 %';
  }
  if(p.check===null){p.check=i;p.progress=0;}
  return i===0?'Déverrouillage du harnais':'Contrôle de la prise';
}
export function stepRail(p:HullWalk,h:ShipLife,c:Controls,yaw:number,dt:number){
  const r=p.rail!,side=r.side;
  if(!recovered(h,side)){
    if(r.tow||p.reel){
      r.medic=Math.max(0,r.medic-(p.reel?returnSpeed:4)*dt);
      if(r.tow&&r.medic===0){
        h.recovered=(h.recovered??0)|(side<0?1:2);
        r.tow=false;
      }
    }else r.medic=Math.min(stranded(side),r.medic+5.5*dt);
  }
  if(p.reel){
    const length=Math.hypot(p.x,p.y,p.z);
    if(length<=returnSpeed*dt+.03){
      p.x=p.y=p.z=p.vx=p.vy=p.vz=0;
      return r.medic===0;
    }
    p.vx=-returnSpeed*p.x/length;p.vz=-returnSpeed*p.z/length;p.vy=-returnSpeed*p.y/length;
  }else if(!p.boots){
    burn(p,c,c.forward*Math.sin(yaw)+c.right*Math.cos(yaw),
      -c.forward*Math.cos(yaw)+c.right*Math.sin(yaw),dt);
  }else{
    const k=(c.sprint?6:4)/Math.max(1,Math.hypot(c.forward,c.right));
    p.vx=k*(c.forward*Math.sin(yaw)+c.right*Math.cos(yaw));
    p.vz=k*(-c.forward*Math.cos(yaw)+c.right*Math.sin(yaw));
  }
  // A cardinal heading should stay on its centreline. Canonicalise
  // signed zero too, so pausing and importing preserves velocity exactly.
  if(Math.abs(p.vx)<1e-12)p.vx=0;
  if(Math.abs(p.vy)<1e-12)p.vy=0;
  if(Math.abs(p.vz)<1e-12)p.vz=0;
  p.y+=p.vy*dt;
  if(p.y<0){p.y=0;p.vy=0;}
  const next=p.x+p.vx*dt;
  p.x=side*Math.max(-1.6,Math.min(railEnd,next*side));
  if(p.x!==next)p.vx=0;
  const z=p.z+p.vz*dt;
  p.z=Math.max(-radius(p.x),Math.min(radius(p.x),z));
  if(p.z!==z)p.vz=0;
  if(r.anchor!==undefined){
    const len=railLine(p);
    if(len>shortLine){
      const a=(p.x-r.anchor)/len,b=p.y/len,d=p.z/len;
      const out=Math.max(0,a*p.vx+b*p.vy+d*p.vz);
      p.x=r.anchor+a*shortLine;p.y=b*shortLine;
      p.z=Math.max(-radius(p.x),Math.min(radius(p.x),d*shortLine));
      p.vx-=out*a;p.vy-=out*b;p.vz-=out*d;
    }
  }
  if(p.check!==null){
    const i=p.check;
    if(railContact(p)!==i||Math.hypot(p.vx,p.vz)>.35){p.check=null;p.progress=0;}
    else if((p.progress+=dt)>=workTime-1e-8){
      if(i===0)r.tow=true;
      else h.flanks=(h.flanks??0)|bit(side,i);
      p.check=null;p.progress=0;
    }
  }
  return false;
}
