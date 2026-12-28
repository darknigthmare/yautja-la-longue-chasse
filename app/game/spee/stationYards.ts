import {glaze,valleys} from './trainSheds.ts';
import type {Survey} from './planetObstacles.ts';


type Ring=readonly (readonly number[])[];
const inRing=(x:number,y:number,ring:Ring)=>{
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside;}
  return inside;
};
const boxOf=(ring:Ring)=>{let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;for(const [x,y] of ring){w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);n=Math.max(n,y);}return [w,s,e,n] as const;};
/** Height under the roof of a platform, and under a hall the trains run into. */
const headroom={canopy:3.9,hall:6.4} as const;

/** What stands by the tracks: only a platform beside a rail is high, the long roof over it
 * is a canopy on posts, and a building the trains run into is open below. */
export function* stationYards(survey:Survey):Generator<void,void>{
  const rails=survey.roads.filter(r=>r.kind==='rail'||r.kind==='metro'||r.kind==='siding');
  const platforms=(survey.squares??[]).filter(s=>s.kind==='platform');
  if(!rails.length){for(const s of platforms)s.kind='square';return;}
  const ky=111320,kx=ky*Math.cos(survey.origin[1]*Math.PI/180),side=60,[west,south]=survey.bounds;
  const cells=new Map<number,number[][]>(),cell=(x:number,y:number)=>Math.floor((x-west)*kx/side)*4096+Math.floor((y-south)*ky/side);
  for(const {line} of rails)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],parts=Math.max(1,Math.ceil(Math.hypot((c-a)*kx,(d-b)*ky)/5));
    for(let k=0;k<parts;k++){const p=[a+(c-a)*(k+.5)/parts,b+(d-b)*(k+.5)/parts],key=cell(p[0],p[1]),list=cells.get(key);if(list)list.push(p);else cells.set(key,[p]);}
  }
  yield;
  function* near([w,s,e,n]:readonly number[],margin:number){
    for(let x=w-margin/kx;x<e+margin/kx+side/kx;x+=side/kx)for(let y=s-margin/ky;y<n+margin/ky+side/ky;y+=side/ky){const list=cells.get(cell(x,y));if(list)yield* list;}
  }
  let count=0;
  for(const s of platforms){
    if(++count%8===0)yield;
    let beside=false;
    for(const p of near(boxOf(s.ring),9)){
      if(s.ring.some((b,i)=>{const a=s.ring[(i||s.ring.length)-1],dx=(b[0]-a[0])*kx,dy=(b[1]-a[1])*ky,u=(p[0]-a[0])*kx,v=(p[1]-a[1])*ky,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,(u*dx+v*dy)/l)):0;return Math.hypot(u-t*dx,v-t*dy)<7;})){beside=true;break;}
    }
    if(!beside)s.kind='square';
  }
  const decks=platforms.filter(s=>s.kind==='platform').map(s=>({ring:s.ring,box:boxOf(s.ring)}));
  const posts:Survey['buildings']=[];
  const post=(x:number,y:number,height:number)=>{
    if(posts.length>=600)return;
    const u=.17/kx,v=.17/ky;
    posts.push({id:'station/poteau-'+posts.length,ring:[[x-u,y-v],[x+u,y-v],[x+u,y+v],[x-u,y+v]],height,ruin:true,closed:true,material:'concrete',wallColor:'#5d6266',roofColor:'#5d6266'} as Survey['buildings'][number]);
  };
  // The parts cut away from a hall are read in their turn, and keep a flat roof.
  const parts=new Set<unknown>(),keep=(part:Survey['buildings'][number])=>{parts.add(part);survey.buildings.push(part);};
  for(const b of survey.buildings){
    if(++count%256===0)yield;
    if(b.minHeight||b.hidden)continue;
    const box=boxOf(b.ring),long=Math.hypot((box[2]-box[0])*kx,(box[3]-box[1])*ky);
    if(long<14)continue;
    // Its longest axis: the two corners farthest apart.
    let from=b.ring[0],to=from,far=0;
    for(const p of [from,undefined])for(const q of b.ring){const o=p??to,d=Math.hypot((q[0]-o[0])*kx,(q[1]-o[1])*ky);if(d>far){far=d;from=o;to=q;}}
    const inner=Array.from({length:9},(_,i)=>[from[0]+(to[0]-from[0])*(i+1)/10,from[1]+(to[1]-from[1])*(i+1)/10]).filter(([x,y])=>inRing(x,y,b.ring));
    const deck=inner.length>=5&&decks.find(d=>box[0]<d.box[2]&&box[2]>d.box[0]&&box[1]<d.box[3]&&box[3]>d.box[1]&&inner.filter(([x,y])=>inRing(x,y,d.ring)).length>=inner.length*.7);
    if(deck){
      Object.assign(b,{ruin:true,closed:true,minHeight:headroom.canopy,height:headroom.canopy+.45,material:'concrete',wallColor:'#6b7074',roofColor:'#8d9294',roofShape:'flat'});
      delete b.roofHeight;delete b.levels;delete b.sacred;
      const n=Math.max(2,Math.round(far/9));
      const ux=-(to[1]-from[1])*ky/far/kx,uy=(to[0]-from[0])*kx/far/ky;
      for(let i=0;i<n;i++){
        // Half way between both edges, not on the diagonal.
        const t=(i+.5)/n,x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t;let low=NaN,high=NaN;
        for(let d=-12;d<=12;d+=.5)if(inRing(x+ux*d,y+uy*d,b.ring)){if(Number.isNaN(low))low=d;high=d;}
        if(!Number.isNaN(low))post(x+ux*(low+high)/2,y+uy*(low+high)/2,headroom.canopy);
      }
      continue;
    }
    let under=0;
    for(const [x,y] of near(box,0))if(x>box[0]&&x<box[2]&&y>box[1]&&y<box[3]&&inRing(x,y,b.ring))under++;
    if(under*5<18)continue;
    if(!parts.has(b)&&glaze(b,survey,headroom.hall,keep))for(const [x,y] of valleys(b)){
      let clear=inRing(x,y,b.ring);for(const p of near([x,y,x,y],2.3))if(Math.hypot((p[0]-x)*kx,(p[1]-y)*ky)<2.3){clear=false;break;}
      if(clear)post(x,y,headroom.hall);
    }else{
      if(b.height<headroom.hall+3)b.height=headroom.hall+3;
      b.minHeight=headroom.hall;b.closed=true;
    }
    for(let i=0;i<b.ring.length;i++){
      const a=b.ring[i],c=b.ring[(i+1)%b.ring.length],length=Math.hypot((c[0]-a[0])*kx,(c[1]-a[1])*ky),n=Math.floor(length/10);
      for(let k=0;k<=n;k++){
        const x=a[0]+(c[0]-a[0])*k/(n+1),y=a[1]+(c[1]-a[1])*k/(n+1);
        let clear=true;for(const p of near([x,y,x,y],3))if(Math.hypot((p[0]-x)*kx,(p[1]-y)*ky)<3){clear=false;break;}
        if(clear)post(x,y,headroom.hall);
      }
    }
  }
  // Some stations are surveyed twice, floor by floor: the highest vault stays.
  const vaulted=survey.buildings.filter(b=>b.shed),lost=new Set(vaulted.filter(b=>vaulted.some(o=>{
    if(o===b||o.height<b.height||o.height===b.height&&vaulted.indexOf(o)>vaulted.indexOf(b))return false;
    const [w,s,e,n]=boxOf(b.ring);return inRing((w+e)/2,(s+n)/2,o.ring);
  })));
  if(lost.size)survey.buildings=survey.buildings.filter(b=>!lost.has(b));
  survey.buildings.push(...posts);
}
