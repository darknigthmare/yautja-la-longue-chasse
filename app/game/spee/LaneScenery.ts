import * as T from 'three';
import type {Panels} from './Panels';
import type {FieldLayout} from './fieldLayout';
import {shoreHeight,type Lanes,type Handhold,type Deck} from './fieldLanes';

const {sin,cos,PI}=Math;
type Tone=readonly [number,number,number,number];
type Point=[number,number,number];
const slab=(p:Panels,c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false)=>
  p.add(new T.BoxGeometry(w,h,d),c,x,y,z,lit);
function beam(p:Panels,c:number,from:Point,to:Point,r:number,lit=false){
  const axis=new T.Vector3(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
  const beam=new T.CylinderGeometry(r*.71,r,axis.length(),5,1,true);
  beam.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  p.add(beam,c,(from[0]+to[0])*.5,(from[1]+to[1])*.5,(from[2]+to[2])*.5,lit);
}
/** Faceted stratification, keeping the top exactly level on a walkable ledge. */
function shelf(p:Panels,c:number,x:number,y:number,z:number,w:number,h:number,d:number,jag:number){
  const geometry=new T.CylinderGeometry(.54,.43,h,10,2).scale(w,1,d);
  const a=geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
    const u=a.getX(i),v=a.getY(i),f=a.getZ(i);
    const k=sin(x*2+u*5.2+f*4.2+v*1.7);
    a.setXYZ(i,u*(1+jag*k),v===Math.fround(h*.5)?v:v-h*jag*(.53+.48*k),f*(1+.72*jag*k));
  }
  geometry.computeVertexNormals();
  p.add(geometry,c,x,y-h*.5,z);
}
function bridge(p:Panels,a:Deck,t:Tone,far:boolean){
  const {x,y,z,w,h,d,source}=a,m=source.material;
  const metal=m==='metal'||m==='ruin'||m==='obsidian',wood=m==='root'||m==='mycelium';
  const base=metal?m==='metal'?0x586371:t[0]:wood?t[1]:m==='ice'?0x8ab4c3:t[0];
  if(far){
    if(w>2.2||y>4.5)slab(p,base,x,y-h*.5,z,w,h,d);
    return;
  }
  if(metal){
    slab(p,base,x,y-h*.52,z,w,h*.96,d);
    const n=Math.max(2,Math.ceil(w/1.26));
    for(let i=0;i<n;i++)slab(p,i%4?t[1]:t[0],x+w*((i+.5)/n-.5),y-.036,z,w/n-.022,.072,d-.048);
  }else if(wood){
    const n=5;
    for(let i=0;i<n;i++){
      const log=new T.CylinderGeometry(.52,.49,w*(1-.016*cos(i*3+x)),7).scale(d/n,1,h).rotateZ(PI/2).rotateX(PI/2);
      p.add(log,i%3?t[1]:t[0],x,y-.45*h,z+((i+.5)/n-.5)*d);
    }
  }else{
    shelf(p,base,x,y,z,w,h,d,.051);
    shelf(p,t[1],x+.061,y-h*.44,z,w*.97,h*.83,d*.91,.15);
  }
  for(const s of [-1,1]){
    const f=z+s*d*.48;
    if(metal)slab(p,0x293638,x,y-h*.72,f,w,.16,.13);
    for(const k of [-1,1]){
      const u=x+w*.42*k;
      if(wood)beam(p,t[0],[u,y+.04,f],[u,y-.84*h,z],.05);
      slab(p,t[3],u,y-h*.34,f,.32,.052,.059,true);
      if(!metal)for(let j=0;j<4;j++){
        const a=j*PI*.53;
        const geo=new T.OctahedronGeometry().scale(.09,.043,.47).rotateX(.23*j+.12).rotateY(a);
        p.add(geo,j%2?t[2]:t[1],u+.33*sin(a),y-.12-.149*j,f+.25*cos(a));
      }
    }
  }
}
function line(p:Panels,g:Handhold,t:Tone,far:boolean,l:Lanes){
  const {x,h,y,z,w,source}=g,k=source.kind;
  const wood=k==='tree'||k==='vine',cord=k==='rope'||k==='vine'||k==='chain',ladder=k==='ladder';
  const c=wood?t[1]:k==='ice-wall'?0x92cada:k==='chain'?0x918989:t[0];
  // Handholds stand on the far edge. The shoulder stays on the near
  // face when the saved grip point is at the centre of its lane.
  const pad=cord?.14:ladder?.46:.49+Math.min(.6,w*.34),f=z-pad;
  if(far){
    if(!cord)beam(p,c,[x,y-h,f],[x,y,f],Math.max(.26,w*.4));
    return;
  }
  if(ladder){
    for(const s of [-1,1])slab(p,0x9b8778,x+s*.42,y-.5*h,f,.079,h,.105);
    const n=Math.max(3,Math.floor(h/.36));
    for(let i=0;i<n;i++)slab(p,0x645c57,x,y-(i+.55)/n*h,f,.89,.053,.085);
  }else if(cord){
    // Leave the moving strand to the instanced ropes of the near view.
    const tip:Point=[x,y+.05,z];
    const branch=l.grips.find(v=>Math.abs(v.z-z)<.1&&Math.abs(v.x-x)<4.03&&v!==g&&v.y>=y-1.6);
    if(branch&&branch.x<x)beam(p,c,[branch.x,branch.y+.21,z-.175],tip,.14);
    else if(!branch){
      const rock=shoreHeight(l,x-.35,z-1.8);
      beam(p,t[1],[x-.35,rock-.1,z-1.8],[x-.35,y+.38,z-1.8],.29);
      beam(p,c,[x-.35,y+.38,z-1.8],tip,.2);
    }
    p.add(new T.CylinderGeometry(.16,.13,.36,7),c,x,y,z);
  }else{
    const r=Math.max(.31,Math.min(w*.5,.92));
    if(k==='tree'){
      p.add(new T.CylinderGeometry(r*.59,r,h+.73,9),c,x,y-h*.5+.15,f);
      for(let j=0;j<4;j++){
        const a=PI*j/2+x*.96;
        const end:Point=[x+cos(a)*(r+1.65),y+.77+.17*j,f+sin(a)*(r+1.79)];
        beam(p,c,[x,y-h*(.18+.032*j),f],end,r*.4);
        p.add(new T.IcosahedronGeometry(1).scale(1.58,.65,1.77),j%2?t[2]:t[1],...end);
      }
    }else{
      const geo=new T.CylinderGeometry(r*.8,r,h+.16,6).scale(1,1,.69);
      p.add(geo,c,x,y-h*.5,f);
    }
    const n=Math.floor(h/.64);
    for(let i=0;i<n;i++)slab(p,i%3?t[0]:t[2],x+sin(i*4.5)*.16,y-i*.64-.23,z-.38,.28,.09,.28);
  }
  p.add(new T.CylinderGeometry(.13,.13,.11,6),t[3],x,y-.26,f+.08,true);
}
function grove(p:Panels,b:FieldLayout['boxes'][number],ground:number,t:Tone,u:FieldLayout,far:boolean){
  const {x,z,w,d,h,kind}=b;
  if(kind==='stay'){
    const head=ground+h;
    const deck=u.lanes!.decks.find(v=>Math.abs(v.y-head)<.001&&Math.abs(v.x-x)<=v.w*.13+.001&&Math.abs(v.z-z)<v.d*.4)!;
    const side=Math.sign(z-deck.z),anchor=ground+Math.max(.21,h-1.6);
    const wood=deck.source.material==='root'||deck.source.material==='mycelium';
    const c=wood?t[1]:t[0];
    p.add(new T.CylinderGeometry(w*.43,w*.59,h+.12,far?3:6,1,true),c,x,ground+h*.5-.09,z);
    if(!far){
      for(const s of [-1,1])beam(p,c,[x,anchor,z],
        [deck.x+deck.w*.37*s,head-deck.h*.5,deck.z-deck.d*.25*side],w*.26);
    }
    return;
  }
  if(kind==='cover'){
    // The full-height silhouette is used by line of sight.
    slab(p,t[1],x,ground+h*.5,z,w,h,d);
    if(!far){
      const n=h>2.4?5:3;
      for(let k=0;k<n;k++)slab(p,k===n-1?t[0]:t[1],x+.046*sin(k),ground+h*(k+.5)/n,z,w+.14,h*.95/n,d+.16);
      for(const sign of [-1,1])slab(p,0xc09865,x+sign*w*.39,ground+h*.73,z,.083,.061,d+.185,true);
    }
    return;
  }
  if(far){
    if(kind==='trunk'){
      p.add(new T.ConeGeometry(.46*w,h,3,1,true),t[1],x,ground+h*.5,z);
      p.add(new T.OctahedronGeometry().scale(1.78*w,h*.22,1.81*w),t[2],x,ground+h*.9,z);
    }else p.add(new T.OctahedronGeometry().scale(.74*w,h*.86,.64*d),t[0],x,ground+h*.32,z);
    return;
  }
  if(kind==='trunk'){
    const fungus=u.terrain==='fungal',coral=u.terrain==='tidal';
    p.add(new T.CylinderGeometry(w*.21,w*.48,h+.6,7),t[1],x,ground+h*.5-.3,z);
    const branches=5;
    for(let j=0;j<branches;j++){
      const a=j*2.39+x,reach=w*(2.34+.48*cos(x+j));
      const u=x+reach*cos(a),f=z+reach*sin(a),v=ground+h*(.97-j*.084);
      beam(p,t[1],[x,ground+h*(.64-j*.056),z],[u,v,f],.174*w);
      if(fungus)p.add(new T.SphereGeometry(w*1.29,8,4,0,PI*2,0,1.63).scale(1,.54,1),t[2],u,v,f);
      else if(coral){
        beam(p,t[2],[u,v,f],[u+.31,v+h*.19,f+.26],.15*w);
        p.add(new T.OctahedronGeometry(.22),t[3],u+.31,v+h*.19,f+.26,true);
      }else p.add(new T.IcosahedronGeometry(1).scale(1.74*w,.78,1.35*w),j%2?t[2]:t[1],u,v,f);
      beam(p,t[1],[x,ground+.23*h,z],[x+w*cos(a),ground-.28,z+w*sin(a)],w*.28);
    }
    return;
  }
  const basalt=u.terrain==='basalt',ruin=u.terrain==='ruins',dune=u.terrain==='dunes';
  for(let i=0;i<4;i++){
    const b=i+1,c=i===0?t[0]:t[1],a=x+i*2.4,r=i?.39*w:.61*w;
    const rise=h*(i?.46+.31*cos(a*i):1),u=x+(i?cos(a)*.51*w:0),f=z+(i?sin(a)*.47*d:0);
    if(ruin)slab(p,i%2?t[0]:c,u,ground+rise*.45,f,r,rise*1.1,r*.84);
    else if(dune)shelf(p,i%2?c:t[0],x,ground+h*b*.25,z,w*(1.3-.1*i),h*.37,d*(1.27-.1*i),.145);
    else {
      const column=new T.CylinderGeometry(basalt?r*.56:r*.11,r*.69,rise*1.29,basalt?6:5);
      column.rotateZ(.18*cos(a)).rotateY(a);
      p.add(column,c,u,ground+rise*.39,f);
    }
  }
}
export function courseScenery(p:Panels,u:FieldLayout,l:Lanes,t:Tone,far:boolean){
  for(const b of u.boxes)grove(p,b,shoreHeight(l,b.x,b.z),t,u,far);
  for(const a of l.decks)bridge(p,a,t,far);
  for(const g of l.grips)line(p,g,t,far,l);
}
