import * as T from 'three';
import {fieldSight} from './fieldSight';
import {courseScenery} from './LaneScenery';
import {Panels} from './Panels';
import {CAMP_OFFSET,fieldBand,fieldX,riseAt,type FieldLayout} from './fieldLayout';
import {clad} from './matter';

const {PI,sin,cos}=Math;
const bone=0xddc3a2,metal=0x45535b,black=0x1f292c,mint=0x50f5dd,amber=0xffac55;
type Tone=[rock:number,under:number,frond:number,light:number];
const tint:Record<FieldLayout['terrain'],Tone>={
  canopy:[0x544538,0x325759,0x71b26a,0xb7ffe0],savanna:[0x855640,0x59462f,0xbb9537,0xffdc83],
  karst:[0xa0a797,0x505054,0x73c1bc,0xc0e0fc],'ice-shelf':[0xa7d7e9,0x4583a6,0xccecf9,0x72ecff],
  basalt:[0x3c393e,0x292e3d,0x863c23,0xff663d],marsh:[0x524847,0x236260,0x77ab48,0xb2ef81],
  dunes:[0xb88255,0x714450,0xe9ae70,0xffbd63],tidal:[0x576a78,0x3a7276,0xcb7368,0x67edeb],
  fungal:[0x493850,0x543263,0xd3588f,0xff92cf],ruins:[0x777055,0x4c4947,0xab8063,0xf5c080],
  storm:[0x4b516b,0x372d4b,0x77a4c4,0xb289f4],industrial:[0x504446,0x45495b,0xb6923a,0xffc857],
};
type Part=FieldLayout['boxes'][number];
type Pt=[number,number,number];
const circle=(p:Panels,x:number,y:number,z:number,r:number,w:number,c:number,n=32)=>{
  p.add(new T.RingGeometry(r-w,r,n).rotateX(-PI/2),c,x,y,z,true);
};
const cube=(p:Panels,c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false)=>
  p.add(new T.BoxGeometry(w,h,d),c,x,y,z,lit);
function apron(p:Panels,x:number,z:number,far:boolean){
  circle(p,x,.073,z,9,far?.32:.115,mint);
  if(far)return;
  circle(p,x,.07,z,8.52,.045,0x57958b);
  for(let i=0;i<48;i++){
    const angle=i*PI/24,a=cos(angle),b=sin(angle);
    const line=new T.BoxGeometry(i%4?.29:1,.045,.086).rotateY(-angle);
    p.add(line,i%4?0x89ae95:amber,x+8.05*a,.065,z+8.05*b,true);
  }
  for(const s of [-1,1]){
    p.beam(bone,[x-4,.055,z+s*4],[x+4,.055,z+s*4],.066,true);
    p.beam(amber,[x+3,.078,z+s*2],[x+5,.078,z],.085,true);
  }
  circle(p,x,.043,z,2,.08,0x719489);
}
function pillar(p:Panels,b:Part,y:number){
  const {x,z,w,h,d}=b;
  p.box(black,x,y+h*.5,z,w*.78,h,d*.72);
  for(const sign of [-1,1]){
    p.box(metal,x+sign*w*.41,y+h*.51,z,w*.17,h*.98,d);
    p.box(mint,x+sign*w*.51,y+h*.75,z,.032,h*.27,d*.11,true);
    p.box(amber,x,y+h*.88,z+sign*d*.39,w*.48,h*.063,.027,true);
  }
  for(let i=0;i<4;i++){
    const u=.062+i*.153;
    p.box(i===2?bone:metal,x,y+u*h,z,w,i===0?h*.124:.097,d);
  }
  for(let i=0;i<3;i++)p.box(amber,x-w*.51,y+h*(.47+i*.047),z,.024,.044,d*(.86-i*.18),true);
  p.box(black,x,y+h-.08,z,w,.16,d);
}
function ridge(p:Panels,b:Part,y:number,t:Tone,kind:FieldLayout['terrain']){
  const {x,z,w,h,d}=b;
  const jagged=kind==='ice-shelf'||kind==='storm'||kind==='basalt'||kind==='karst';
  const shaped=kind==='ruins'||kind==='industrial';
  const sign=Math.sign(z);
  if(shaped){
    cube(p,t[1],x,y+h*.5,z,w*.92,h,d*.94);
    for(let i=0;i<6;i++)p.box(i===0?t[2]:t[0],x,y+h*(i+.48)/6,z,w,h*.15,d);
    for(const s of [-1,1])p.box(t[3],x+s*w*.32,y+h*.55,z-sign*d*.504,.072,h*.52,.034,true);
    return;
  }
  for(let i=0;i<5;i++){
    const m=i*.25,f=1-Math.abs(m-.5)*1.21;
    const rings:Pt[][]=[];
    const coords=[0,.29,.76,1];
    for(const [j,l] of coords.entries()){
      const c=1-.5*l*l,tip=j===3&&jagged?.08:c;
      const mid=x+(m-.5)*w*.77+sin(m*20+x)*w*.12*l;
      rings.push(Array.from({length:6},(_,k)=>{
        const a=-k*PI/3;
        return [mid+tip*w*.222*cos(a),y+f*h*l-.12*(1-l),z+d*(tip*.43*sin(a)+l*.085*sign)] as Pt;
      }));
    }
    p.loft(i%2?t[1]:t[0],rings);
    if(jagged&&(i===1||i===3))p.beam(t[3],rings[0][sign>0?1:4],rings[2][sign>0?1:4],.037,true);
  }
}
function plant(p:Panels,b:Part,y:number,t:Tone,kind:FieldLayout['terrain']){
  const {x,z,w,h}=b;
  const fungus=kind==='fungal',rooted=kind==='marsh',coral=kind==='tidal';
  const bark=coral?t[2]:t[1],leaf=kind==='savanna'?2.65:2.08;
  p.add(new T.CylinderGeometry(.24*w,.44*w,h,8),bark,x,y+h*.5,z);
  for(let i=0;i<6;i++){
    const a=PI*i/3,c=cos(a),s=sin(a);
    const r=w*(rooted?1.67:.86);
    p.beam(bark,[x,y+h*(rooted?.48:.23),z],[x+r*c,y-.22,z+s*r],w*.26);
    if(fungus){
      const size=i===0?2.16:w*(.76-.057*i),v=i===0?h:h*(.95-i*.105);
      const u=i?.49:0;
      p.add(new T.SphereGeometry(size,10,5,0,PI*2,0,1.78).scale(1,.49,1),t[2],x+c*u,y+v,z+s*u);
      circle(p,x+c*u,y+v-size*.075,z+s*u,size,.082,t[3],14);
      continue;
    }
    const a0:Pt=[x,y+h*.64,z],a1:Pt=[x+c*w,y+h*(.84+i*.021),z+s*w];
    const a2:Pt=[x+c*w*leaf,y+h*(1+.082*sin(i*3)),z+s*w*leaf];
    p.beam(bark,a0,a1,w*.26);p.beam(bark,a1,a2,w*.13);
    if(coral){
      p.beam(t[2],a2,[a2[0]+c*.29,a2[1]+h*.24,a2[2]+s*.31],.21);
      p.add(new T.IcosahedronGeometry(.15),t[3],a2[0],a2[1]+.07,a2[2],true);
    }else{
      const k=kind==='savanna'?.44:.97;
      p.add(new T.IcosahedronGeometry(1,1).scale(w*1.41,k,w*1.24).rotateY(a),i%2?t[2]:bark,...a2);
      for(let j=0;j<4;j++){
        const angle=a+.38*j;
        p.add(new T.OctahedronGeometry(1).scale(.32,.23,w*1.23).rotateX(.28*j).rotateY(angle),
          t[2],a2[0]+.43*c,a2[1]-.12*j,a2[2]+.43*s);
      }
    }
  }
}
function vault(p:Panels,u:FieldLayout,t:Tone,far:boolean){
  if(!u.roof)return;
  const {x0,x1,half,top,bottom}=u.roof,x=(x0+x1)/2;
  cube(p,t[1],x,(top+bottom)/2,0,x1-x0,top-bottom,half*2);
  if(far)return;
  for(let a=x0+2;a<x1;a+=4){
    const len=Math.min(3.84,(x1-a)*2);
    p.box(t[0],a,top+.1,0,len,.42,half*2.15);
    p.box(t[1],a,bottom-.04,0,len,.11,half*1.98);
    for(const s of [-1,1]){
      const z=half*s;
      p.beam(metal,[a,bottom-1.6,z],[a,bottom,s*(half-1.86)],.35);
      p.box(t[3],a,bottom-.11,s*3.4,len*.68,.086,.093,true);
      p.box(black,a,bottom-.08,s*3.4,len*.83,.139,.24);
      p.box(mint,a,bottom-.15,s*3.4,len*.58,.07,.07,true);
    }
  }
  for(const s of [-1,1]){
    const z=2.92*s;
    p.box(black,x0-.33,bottom*.5,z,.17,bottom,.27);
    p.box(mint,x0-.44,bottom*.5,z,.083,bottom*.93,.04,true);
    p.beam(amber,[x0-.12,bottom-.44,s*2.98],[x0-.12,bottom-.12,s*1.48],.132,true);
  }
  // Light wells remain solid, even when the head is at their edge.
  p.box(t[3],x0-.095,bottom+.69,0,.068,.14,5.75,true);
  p.box(t[0],x0-.06,top-.24,0,.33,.31,2*half);
}
function waymarks(p:Panels,u:FieldLayout,t:Tone){
  const v=u.survey!;
  const floor=(x:number,z:number)=>riseAt(v,x,z);
  for(const z of [-fieldBand,fieldBand]){
    const color=z<0?mint:amber;
    for(const [x0,z0,x1,z1] of [[v.fork,0,v.evidence,z],[v.evidence,z,v.bridge,z],[v.bridge,z,v.landmark,0]]){
      const count=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.77);
      for(let i=0;i<count;i++){
        const a=i/count,b=(i+.28)/count;
        const x=x0+(x1-x0)*a,z=z0+(z1-z0)*a,x2=x0+(x1-x0)*b,z2=z0+(z1-z0)*b;
        p.beam(color,[x,floor(x,z)+.07,z],[x2,floor(x2,z2)+.07,z2],.062,true);
      }
    }
    const x=v.evidence,y=floor(x,z);
    for(let i=0;i<5;i++){
      const s=i%2===0?1:-1;
      const stone=new T.IcosahedronGeometry(.125+i*.012).scale(1,.38,.68);
      p.add(stone,t[i%2],x+(i-2)*.44,y+.08,z+s*.24);
      for(let j=0;j<3;j++)
        p.add(new T.OctahedronGeometry(.067).scale(1.38,.69,.66),t[3],x+(i-2)*.44+.18,y+.079,z+s*.24+(j-1)*.119,true);
    }
  }
  // Camps, intake meter and the counterweight of the survey gantry.
  for(const x of [fieldX(790)+1.62,v.landmark]){
    const high=x===v.landmark?4.7:3.64;
    p.box(metal,x,high,0,.61,.225,5.78);
    p.box(mint,x-.32,high,0,.04,.06,3.8,true);
    p.box(amber,x+.32,high,0,.04,.05,4,true);
    for(const s of [-1,1]){
      p.beam(metal,[x,high-.85,2.52*s],[x,high,1.65*s],.19);
      p.box(black,x,high+.11,s*2.38,.89,.24,.71);
    }
    circle(p,x,.047,0,1.38,.042,mint,12);
  }
  p.box(amber,v.cache-.489,.45,1.86,.02,.063,.57,true);
  p.box(metal,v.cache,.81,1.86,.99,.064,.81);
  for(const s of [-1,1]){
    p.box(black,v.cache+s*.28,.43,1.86,.085,.81,.85);
    p.box(mint,v.cache+s*.28,.84,1.86,.027,.02,.37,true);
  }
}
function fieldPaint(u:FieldLayout,far:boolean){
  const p=new Panels(),v=u.survey,t=tint[u.terrain];
  apron(p,0,0,far);
  if(u.lanes){
    courseScenery(p,u,u.lanes,t,far);
    return p.build('Voies de chasse · '+u.id);
  }
  if(v)apron(p,CAMP_OFFSET.x,CAMP_OFFSET.z,far);
  for(const b of u.boxes){
    const {x,z,w,d,h,kind}=b,y=kind==='rib'||kind==='wall'?0:riseAt(v,x,z);
    if(far){
      if(kind==='trunk'){
        p.add(new T.CylinderGeometry(w*.22,w*.47,h,5),t[1],x,y+h*.5,z);
        const k=u.terrain==='fungal'?1.26:u.terrain==='savanna'?2.78:2.16;
        p.add(new T.IcosahedronGeometry(1).scale(w*k,Math.min(h*.29,w),w*k),t[2],x,y+h*.94,z);
      }else if(kind==='ridge'&&u.terrain!=='industrial'&&u.terrain!=='ruins'){
        p.add(new T.IcosahedronGeometry(1).scale(w*.61,h*.83,d*.59),t[0],x,y+h*.36,z);
      }else if(kind!=='rib'&&kind!=='block'){
        cube(p,kind==='post'?metal:t[0],x,y+h*.5,z,w,h,d);
        if(kind==='post')cube(p,mint,x,y+h*.81,z,w+.023,.22,d+.021,true);
      }
    }else if(kind==='post')pillar(p,b,y);
    else if(kind==='ridge')ridge(p,b,y,t,u.terrain);
    else if(kind==='trunk')plant(p,b,y,t,u.terrain);
    else if(kind==='wall'){
      cube(p,t[1],x,y+h*.5,z,w,h,d);
      for(let i=0;i<5;i++){
        const q=i*.198+.1;
        p.box(i%2?t[1]:t[0],x,y+h*q,z,w+.026,h*.188,d+.028);
      }
    }else if(kind==='rib'){
      p.box(t[0],x,y+h*.5,z,w,h,d);
      p.box(t[3],x,y+h*.47,z-Math.sign(z)*d*.55,.116,h*.74,.053,true);
    }else{
      p.box(kind==='block'?bone:t[0],x,y+h*.5,z,w,h,d);
      p.box(amber,x,y+h*.77,z,w+.027,.053,d+.023,true);
    }
  }
  vault(p,u,t,far);
  if(v&&far){
    for(const x of [fieldX(790)+1.62,v.landmark])
      cube(p,mint,x,x===v.landmark?4.7:3.64,0,.61,.18,5.78,true);
  }
  if(v&&!far)waymarks(p,u,t);
  return p.build('Relais · '+u.id);
}

export function fieldParts(u:FieldLayout){
  return fieldPaint(u,false).children.map(o=>{
    const mesh=o as T.Mesh<T.BufferGeometry,T.Material>;
    if(mesh.geometry.getAttribute('normal'))fieldSight(mesh.geometry);
    mesh.material.dispose();return mesh.geometry;
  });
}
export function fieldArt(u:FieldLayout,parts?:T.BufferGeometry[]){
  if(!parts)return fieldPaint(u,true);
  const object=new T.Group();
  object.name='Étape · '+u.id;
  for(const g of parts){
    const lit=!g.getAttribute('normal');
    // Panels keeps the emissive buffer last, including on an empty apron.
    object.add(new T.Mesh(g,lit||g===parts.at(-1)?
      new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):
      clad(new T.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:u.lanes?.09:.18}),'pebble',u.lanes?1.31:.63,u.lanes?.143:.32)));
  }
  return object;
}
