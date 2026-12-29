import * as T from 'three';
import {provinceOf} from './regionalHouse';
import {Panels,block} from './Panels';
import {type Fixture,roomLayout} from './civicFixtures';
import {METRE as U} from './civicDoors';
import {clad} from './matter';
import {gateWidth,gateHeight,portal} from './CivicGates';
import {homeworldInteriorTrophySlotsV64,type HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';
import {convoyCast,trophyCast} from './TrophyWall';
import type {ExoTake,ExoTrophy} from './exoTrophies';

const bronze=0x9e7547,gold=0xd2a365,steel=0x586365,obsidian=0x1b2025,black=0x100f10,
  stone=0x4e4b46,edge=0x756049,copper=0x9c5034,hide=0x613732,cloth=0x7d2220,ivory=0xd5c4a4,fire=0xffbc65,light=0xa3f9e3;
const {sin,cos,PI}=Math;
const both=[-1,1];
/** Rooms keep the front support of their plan drawings. Surfaces are made
 * locally for the active room, in metres. Only two batches per finish. */
export function furnitureHeight(kind:string){
  switch(kind){
    case 'wall':return 3.37;
    case 'clothing-rack':case 'storage-locker':case 'cargo-rack-right':return 2.45;
    case 'clan-banner':return 2.97;
    case 'rack-lateral':return 1.94;
    case 'ceremonial-seat':return 2.74;
    case 'stone-bench':case 'bench':case 'bench-left':return .68;
    case 'training-gong':return 2.8;
    case 'resin-lantern':return 2.05;
    case 'treatment-couch':case 'rest-cot':return .89;
    case 'convoy-crates':case 'chest-diagonal':return .94;
    case 'sealed-jars':return .78;
    case 'evidence':return 1.68;
    case 'maintenance-console-right':case 'console':return 1.64;
    default:return 1.07;
  }
}
function fitting(m:Panels,f:Fixture,accent:number,hasBedding=false){
  const k=f.kind,x=(f.left+f.right)*U/2,z=(f.top+f.bottom)*U/2,
    w=(f.right-f.left)*U,d=(f.bottom-f.top)*U,h=furnitureHeight(k);
  const box=(tone:number,y:number,width:number,high:number,deep:number,u=0,v=0,lit=false)=>m.box(tone,x+u,y,z+v,width,high,deep,lit);
  const disk=(tone:number,y:number,r:number,deep:number,top=r,u=0,v=0,lit=false)=>
    m.add(new T.CylinderGeometry(top,r,deep,12),tone,x+u,y,z+v,lit);
  const marks=(u:number,y:number,v:number,tone=light,size=.1)=>{
    for(let i=0;i<3;i++)box(tone,y,size*(.37+i*.15),size*.69,.027,u+(i-1)*size,v,true);
  };
  if(k==='wall'){
    box(stone,h/2,w,h,d);
    for(const y of [.13,1.08,h*.89,h])box(y===1.08?bronze:edge,y,w+.05,y===1.08?.044:.16,d+.05);
    for(const s of both){
      const u=w>d?s*(w/2-.022):0,v=w>d?0:s*(d/2-.022);
      box(obsidian,h*.5,(w>d?.12:w)+.08,h+.17,(w>d?d:.12)+.08,u,v);
      box(gold,h*.5,(w>d?.07:w)+.097,h-.08,(w>d?d:.07)+.097,u,v);
      box(accent,h*.69,(w>d?.024:w)+.11,.45,(w>d?d:.024)+.11,u,v,true);
    }
    const a=w>d?w:d,n=Math.floor(a/.74);
    for(let i=0;i<n;i++){
      const t=a*((i+.5)/n-.5);
      box(i%2?edge:stone,1.91,w>d?a/n-.06:w+.022,1.45,w>d?d+.022:a/n-.06,w>d?t:0,w>d?0:t);
    }
  }else if(k==='resin-lantern'){
    const a=Math.min(w,d)*.45;
    disk(black,.14,a,.28,a*.86);disk(bronze,.36,a*.81,.24,a*.43);
    disk(obsidian,.83,a*.42,.72,a*.3);disk(gold,1.28,a*.37,.21,a*.95);
    disk(fire,1.62,a*.8,.52,a*.67,0,0,true);disk(edge,1.92,a,.11,a*.77);disk(bronze,2,a*.6,.09,.028);
    for(let i=0;i<6;i++)box(gold,1.63,.036,.59,.036,sin(i*PI/3)*a*.79,cos(i*PI/3)*a*.79);
  }else if(k==='sealed-jars'){
    const a=Math.min(w*.183,d*.45);
    for(const i of [-1,0,1]){
      const u=i*w*.305,rad=i?a*.79:a;
      disk(i?hide:copper,h*.33,rad*.66,h*.56,rad,u);disk(i?edge:bronze,h*.69,rad,h*.16,rad*.55,u);
      disk(i?obsidian:gold,h*.89,rad*.62,h*.23,rad*.51,u);disk(gold,h*.55,rad*1.04,.037,rad*1.04,u);
    }
  }else if(k==='training-gong'){
    const r=Math.min(w*.38,1.02);
    box(obsidian,.11,w,.22,d);
    for(const s of both)box(bronze,h*.5,.135,h,d*.47,s*w*.446);
    box(edge,h-.08,w,.17,d*.86);
    m.add(new T.CylinderGeometry(r*.96,r,.08,24).rotateX(PI/2),bronze,x,h*.55,z);
    for(const a of [.28,.57,.97])m.add(new T.TorusGeometry(a*r,.042,6,24),a<.6?gold:obsidian,x,h*.55,z+.039);
    for(const s of both)m.beam(steel,[x+s*r*.47,h*.55+r*.86,z],[x+s*r*.56,h-.11,z],.05);
    m.add(new T.SphereGeometry(r*.19,12,8),copper,x,h*.55,z);
  }else if(k==='clan-banner'){
    box(obsidian,.084,w,.17,d);disk(gold,h*.49,.052,h,.041);
    box(bronze,h-.22,w,.085,.089);
    const n=14;
    for(let i=0;i<n;i++){
      const y=h-.25-i*.144,u=Math.cos(i*.32)*.062;
      box(cloth,y,w*(.85-(i>9?.09*(i-9):0)),.154,.047,0,u+.103);
      for(const s of both)box(gold,y,.029,.154,.028,s*w*(.28+sin(i*.28)*.1),u+.135);
    }
    for(let i=0;i<3;i++)for(const s of both)m.beam(ivory,[x,h-.6-.24*i,z+.202],[x+s*w*.2,h-.81-.24*i,z+.202],.043);
  }else if(k==='storage-locker'||k==='clothing-rack'||k==='rack-lateral'||k==='cargo-rack-right'){
    box(obsidian,.087,w,.175,d);
    box(edge,h-.134,w,.24,d);box(black,h/2,w*.91,h*.87,d*.13,0,-d*.42);
    for(const s of both)box(bronze,h*.48,w*.098,h*.90,d*.91,s*w*.44);
    if(k==='clothing-rack'){
      for(let i=0;i<5;i++){
        const u=(i-2)*w*.15,y=h*(.55+.05*sin(i));
        box(i===1?cloth:i%2?hide:steel,y,w*.18,h*.56,d*.33,u);
        box(bronze,h*.65,w*.136,.13,d*.52,u);
        m.add(block(w*.11,.43,d*.66).rotateZ(.31),gold,x+u,h*.73,z);
      }
    }else{
      for(let i=0;i<3;i++){
        box(steel,h*(.12+i*.26),w*.86,.068,d*.95);
        for(const s of both)box(i===1?edge:hide,h*(.251+i*.25),w*.33,h*.181,d*.85,s*w*.19);
      }
      marks(0,h*.95,d*.51);
    }
  }else if(k==='convoy-crates'||k==='chest-diagonal'){
    box(obsidian,h/2,w*.94,h*.94,d*.95);
    box(k==='convoy-crates'?steel:hide,h*.45,w*.88,h*.63,d);
    box(edge,h*.9,w,h*.2,d);
    for(const s of both){
      box(bronze,h/2,w*.074,h+.038,d+.042,s*w*.32);
      box(gold,h*.48,w*.084,.09,d+.077,s*w*.32);
    }
    box(gold,h*.66,w*.18,.22,.11,0,d*.5);marks(0,h*.66,d*.56,fire,.046);
  }else if(k==='stone-bench'||k==='bench'||k==='bench-left'||k==='treatment-couch'||k==='rest-cot'||k==='ceremonial-seat'){
    const bed=k==='treatment-couch'||k==='rest-cot',chair=k==='ceremonial-seat',y=chair?.77:h;
    box(stone,y*.5,w*.8,y*.83,d*.76);box(bronze,y*.78,w*.9,.061,d*.92);
    box(bed?0x688984:chair?cloth:hide,y*.93,w,.17,d);
    for(const s of both)box(edge,y*.51,w*.096,y,d*.88,w*.42*s);
    if(bed){
      if(!hasBedding)box(ivory,y+.084,w*.19,.13,d*.79,-w*.386);
      box(light,y*.76,w*.58,.053,d+.019,0,0,true);
    }else if(chair){
      box(stone,h/2,w*.81,h,d*.23,0,-d*.38);
      box(bronze,h*.6,w*.52,h*.72,d*.19,0,-d*.23);
      box(black,h*.58,w*.46,h*.64,d*.19,0,-d*.19);
      for(const s of both){
        box(edge,1,w*.12,.34,d,s*w*.398);
        disk(gold,1.78,w*.049,1.85,.004,s*w*.381,-d*.35);
      }
    }
  }else{
    desk(m,f,x,z,w,d,h,accent);
  }
}
function desk(m:Panels,f:Fixture,x:number,z:number,w:number,d:number,h:number,accent:number){
  const k=f.kind,proof=k==='evidence',console=k.includes('console'),y=proof?1.12:console?1.08:h;
  if(f.path){
    const path=new T.Shape(f.path.map(v=>new T.Vector2(v.x*U,-v.y*U)));
    m.add(new T.ExtrudeGeometry(path,{depth:y-.12,bevelEnabled:false}).rotateX(-PI*.5),edge,0,.03,0);
    m.add(new T.ExtrudeGeometry(path,{depth:.085,bevelEnabled:false}).rotateX(-PI*.5),bronze,0,y-.09,0);
  }else{
    m.box(stone,x,y*.42,z,w*.84,y*.83,d*.78);
    for(const s of both)m.box(bronze,x+s*w*.34,y*.45,z,w*.11,y*.89,d*.9);
    m.box(edge,x,y-.131,z,w-.051,.067,d-.064);
    m.box(k==='meal-table'?bronze:steel,x,y-.048,z,w,.099,d);
  }
  if(proof){
    m.box(black,x,y+.05,z,w*.83,.09,d*.88);
    // Dark cradle below the cheek arches. A broken red seal interrupts two bars.
    m.add(convoyCast().rotateY(Math.PI-.26).rotateX(-.103).scale(.745,.73,.604),ivory,x-.046,y+.405,z-.219);
    for(const s of both){
      m.beam(bronze,[x+s*.18,y+.067,z-.11],[x+s*.121,y+.421,z-.20],.072);
      m.beam(gold,[x+s*.105,y+.317,z-.027],[x+s*.24,y+.219,z+.099],.038);
      m.beam(fire,[x+s*.183,y+.081,z+.196],[x+s*.292,y+.151,z+.195],.026,true);
      m.add(new T.TorusGeometry(.043,.008,5,12),bronze,x+s*.296,y+.089,z+.149);
    }
    m.box(gold,x,1.02,z+d/2,.27,.198,.066);
    m.box(black,x,1.02,z+d/2+.034,.23,.157,.026);
    for(let i=0;i<3;i++)m.box(i?fire:0xe94325,x+(i-1)*.056,1.02+i*.006,z+d/2+.057,.022,i?.10:.056,.02,true);
    m.beam(0xf34c1e,[x-.09,.974,z+d/2+.053],[x-.053,1,z+d/2+.053],.016,true);
  }else if(console){
    const ang=-.54,cy=y+.24,v=z-d*.19;
    m.add(block(w*.94,.59,.19).rotateX(ang),bronze,x,cy,v);
    m.add(block(w*.75,.47,.093).rotateX(ang),obsidian,x,cy+.045,v+.115);
    for(let i=0;i<6;i++)m.add(block(.09,.051,.041).rotateX(ang),accent,x+w*(.028*i-.22),cy+.121,v+.161,true);
    for(let i=0;i<4;i++)m.box(i===2?fire:accent,x+w*(.08*i-.24),y+.018,z+d*.33,.064,.043,d*.14,true);
  }else if(k==='meal-table'){
    for(let j=0;j<3;j++){
      const u=x+w*(j-1)*.29;
      m.add(new T.CylinderGeometry(d*.168,d*.093,.063,12),bronze,u,y+.038,z);
      m.add(new T.CylinderGeometry(.061,.049,.19,8),copper,u,y+.097,z-d*.29);
      m.add(new T.CylinderGeometry(.067,.067,.027,8),gold,u,y+.18,z-d*.29);
    }
  }else if(k==='register-desk'){
    for(let j=0;j<3;j++)m.add(block(.37,.042,.25).rotateY(-.1*j),j===2?ivory:bronze,x+.23,y+.023+.041*j,z);
    m.add(new T.CylinderGeometry(.097,.11,.25,8),edge,x-.28,y+.124,z);
    m.add(new T.CylinderGeometry(.104,.104,.045,8),accent,x-.28,y+.24,z,true);
  }else{
    for(let j=0;j<3;j++){
      const u=x+w*(j-1)*.14;
      m.add(block(.079,.075,d*.55).rotateY(-.28),edge,u,y+.05,z);
      m.add(block(.13,.185,d*.17).rotateY(-.28),bronze,u+.065,y+.081,z-d*.17);
    }
  }
}

export function chamberHeight(r:Room){return r.monumentLayoutV81?8.85:r.kind==='domestic'?4.02:5.25;}
export function roomMetal(r:Room){
  const q=provinceOf(r);if(q)return q.accent;
  if(r.monumentLayoutV81)return 0xffc767;
  if(r.buildingId==='clan-lodge'||r.buildingId==='memory-vault')return 0x79f6fc;
  if(r.buildingId==='pit-gate'||r.buildingId==='deep-forge')return 0xff6533;
  return r.kind==='domestic'?0xffc479:light;
}
function walls(shell:Panels,metal:Panels,w:number,d:number,h:number,accent:number){
  // The ten units at the room edge are solid. Bulky relief is recessed into it.
  for(const s of both){
    const x0=s*(w/2-.034)+w*.5,z0=s*(d/2-.034)+d*.5;
    shell.box(obsidian,x0,h/2,d*.5,.34,h+.21,d+.31);
    shell.box(obsidian,w*.5,h/2,z0,w+.3,h+.21,.34);
    const cap=Math.ceil(w/1.94),led=Math.ceil(d/1.94);
    for(let i=0;i<cap;i++){
      const x=w*(i+.5)/cap;
      shell.box(i%2?stone:0x504b47,x,h*.51,z0,w/cap-.029,h*.96,.399);
      metal.box(edge,x,.31,z0,w/cap-.069,.48,.477);
      if(i)metal.box(steel,i*w/cap,h*.52,z0,.13,h*.98,.502);
      for(const y of [.22,h-.42])metal.box(bronze,x,y,z0,w/cap-.033,.062,.543);
      if(i%2)metal.box(accent,x,h*.79,z0,w/cap*.52,.034,.456,true);
    }
    for(let i=0;i<led;i++){
      const z=d*(i+.5)/led;
      shell.box(i%2?0x49453f:0x594e43,x0,h*.51,z,.396,h*.96,d/led-.027);
      metal.box(edge,x0,.31,z,.476,.48,d/led-.054);
      if(i){
        metal.box(steel,x0,h*.52,d*i/led,.506,h*.99,.19);
        metal.box(bronze,x0,1.37,d*i/led,.533,.77,.13);
      }
      metal.box(black,x0,h*.58,z,.421,.196,d/led*.44);
      metal.box(fire,x0,h*.58,z,.432,.052,d/led*.39,true);
      for(const y of [.22,h-.42])metal.box(bronze,x0,y,z,.537,.062,d/led-.033);
    }
    const a=w/Math.ceil(w/1.94),b=d/Math.ceil(d/1.94);
    for(let i=0;i<Math.ceil(w/1.94);i++){
      const x=(i+.5)*a;
      for(let j=0;j<5;j++){
        const u=(j-2)*.13;
        metal.box(j===2?gold:bronze,x+u,h-.66,z0,.064,.45-.1*Math.abs(j-2),.49);
      }
    }
    for(let i=0;i<Math.ceil(d/1.94);i++)
      metal.box(bronze,x0,.84,(i+.5)*b,.465,.038,b-.09);
  }
  shell.box(black,w/2,h+.13,d/2,w+.07,.31,d+.07);
  const c=Math.max(2,Math.round(d/2.71));
  for(let i=0;i<c;i++){
    const z=d*(i+.5)/c;
    shell.box(0x443832,w/2,h-.07,z,w,.25,.41);
    metal.box(bronze,w/2,h-.21,z,w,.095,.15);
    for(const s of both){
      const x=w*(s===1?1:0),p=Math.min(w*.2,1.42);
      shell.beam(stone,[x,h-p,z],[x-p*s,h,z],.41);
      metal.beam(gold,[x,h-p-.07,z],[x-p*s,h-.07,z],.355);
      metal.box(accent,x-p*s,h-.253,z,.59,.04,.16,true);
    }
  }
}
function seal(m:Panels,x:number,y:number,z:number,r:number,accent:number){
  m.add(new T.CylinderGeometry(r,r,.12,12).rotateX(PI/2),bronze,x,y,z);
  m.add(new T.CylinderGeometry(.88*r,.88*r,.15,12).rotateX(PI/2),black,x,y,z);
  for(const size of [.61,.91])m.add(new T.TorusGeometry(size*r,.023,6,24),gold,x,y,z+.09);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    m.add(block(.05*r,.16*r,.045).rotateZ(-a),i%3?bronze:accent,x+sin(a)*.74*r,y+cos(a)*.74*r,z+.083,i%3===0);
  }
  for(const s of both)for(const v of [.32,.107,-.106])
    m.beam(accent,[x,y+v*r,z+.108],[x+.33*s*r,y+(v-.296)*r,z+.108],.046*r,true);
}
/** Stone blocks are tilted along the seams with a shader, sunken beneath
 * the inlaid path. A small occlusion field belongs only to this floor. */
function paving(r:Room,w:number,d:number){
  const n=192,shade=new Uint8Array(n*n);
  shade.fill(255);
  const mark=(x:number,z:number,a:number,b:number,intensity:number)=>{
    const l=Math.max(0,Math.floor((x-a-1)*n/w)),t=Math.max(0,Math.floor((z-b-1)*n/d));
    const u=Math.min(n,Math.ceil((x+a+1)*n/w)),v=Math.min(n,Math.ceil((z+b+1)*n/d));
    for(let i=t;i<v;i++)for(let j=l;j<u;j++){
      const dx=Math.max(0,Math.abs((j+.5)*w/n-x)-a),dz=Math.max(0,Math.abs((i+.5)*d/n-z)-b);
      shade[n*i+j]=Math.min(shade[n*i+j],255*(1-intensity*Math.exp(-4.52*(dx*dx+dz*dz))));
    }
  };
  const {objects,people}=roomLayout(r);
  for(const a of objects)if(a.solid)mark((a.left+a.right)*U/2,(a.top+a.bottom)*U/2,(a.right-a.left)*U/2,(a.bottom-a.top)*U/2,.83);
  for(const p of people)mark(p.x*U,p.y*U,.13,.06,.79);
  for(const s of [0,1]){mark(w*s,d*.5,.1,d,.82);mark(w*.5,d*s,w,.1,.82);}
  const occlusion=new T.DataTexture(shade,n,n,T.RedFormat);
  occlusion.magFilter=occlusion.minFilter=T.LinearFilter;occlusion.needsUpdate=true;
  const g=new T.PlaneGeometry(w,d).rotateX(-PI*.5).translate(w/2,0,d/2);
  const m=clad(new T.MeshStandardMaterial({color:0x787068,metalness:.18,roughness:.63}),'pebble',.86,.19,.31);
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-civic-floor-2';
  m.onBeforeCompile=(shader,renderer)=>{
    prev(shader,renderer);
    shader.uniforms.contactMap={value:occlusion};shader.uniforms.span={value:new T.Vector2(w,d)};
    shader.fragmentShader='uniform sampler2D contactMap;uniform vec2 span;\n'+shader.fragmentShader
      .replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
      vec2 pF=mPos.xz,stF=pF/span;
      vec2 cellF=pF/vec2(1.37,.96);
      cellF.x+=mod(floor(cellF.y),2.)*.5;
      vec2 edgeF=(.5-abs(fract(cellF)-.5))*vec2(1.37,.96);
      float lipF=min(edgeF.x,edgeF.y);
      float linesF=smoothstep(.002,.012+fwidth(lipF),lipF);
      float grainF=fract(sin(dot(floor(cellF),vec2(17.37,61.83)))*18371.);
      diffuseColor.rgb*=mix(.55,.93,grainF)*mix(.19,1.,linesF);
      diffuseColor.rgb*=texture2D(contactMap,stF).r;
      float borderF=min(min(pF.x,span.x-pF.x),min(pF.y,span.y-pF.y));
      float ribbonF=min(abs(borderF-.51),abs(borderF-.61));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.21,.076),.73*(1.-smoothstep(.007,.012+fwidth(borderF),ribbonF)));
      `)
      .replace('#include <lights_fragment_begin>',`
      vec2 uvF=fract(cellF)-.5;
      vec3 tiltF=vec3(uvF.x*(1.-smoothstep(.008,.025,edgeF.x)),0.,uvF.y*(1.-smoothstep(.008,.025,edgeF.y)));
      normal=normalize(normal+mat3(viewMatrix)*tiltF*.47);
      #include <lights_fragment_begin>`);
  };
  m.addEventListener('dispose',()=>occlusion.dispose());
  return new T.Mesh(g,m);
}
export function displayed(takes:readonly ExoTake[]){
  return takes.filter((t):t is ExoTrophy=>t.takenJd!==null)
    .sort((a,b)=>b.value-a.value||a.tick-b.tick).slice(0,8);
}

export function chamberArt(r:Room,takes:readonly ExoTake[]){
  const w=r.width*U,d=r.depth*U,h=chamberHeight(r),accent=roomMetal(r);
  const m=new Panels(),s=new Panels(),objects=roomLayout(r).objects;
  walls(s,m,w,d,h,accent);
  const hasBedding=!!provinceOf(r)?.home;
  for(const o of objects)fitting(m,o,accent,hasBedding);
  const gate=portal();gate.position.set(r.exit.x*U,0,d-.47);
  for(const sign of both){
    m.box(bronze,gate.position.x+sign*(gateWidth*.5+.35),1.69,d-.29,.25,3.56,.54);
    m.box(light,gate.position.x+sign*(gateWidth*.5+.35),2.07,d-.59,.074,1.21,.057,true);
  }
  m.box(steel,gate.position.x,gateHeight+.23,d-.3,gateWidth+1.16,.22,.52);
  m.box(light,gate.position.x,.012,r.exit.y*U,gateWidth,.02,.057,true);
  for(const sign of both)m.beam(light,[gate.position.x,.01,r.exit.y*U-.13],[gate.position.x+sign*.22,.01,r.exit.y*U-.46],.021,true);
  const q=provinceOf(r);
  if(q){
    const x=w*.5,edge=d*.327;
    for(const sign of both){
      m.beam(accent,[x,.025,edge+.88],[x+.25*sign,.025,edge+1.12],.028,true);
      // The three bands of a territory are repeated at either side of
      // the hearth. The short metal ribbons identify individual houses.
      const u=x+sign*3.89;
      m.box(bronze,u,h-.27,.47,1.8,.076,.084);
      for(let j=0;j<20;j++){
        const y=h-.345-j*.146;
        const z=.475+.038*Math.cos(1.09*j+q.model);
        const length=1.38-Math.max(j-14,0)*.15;
        m.box(q.model%2?obsidian:cloth,u,y,z,length,.16,.12);
        for(let i=0;i<3;i++){
          const bit=((q.district+1)>>i)&1,tilt=(bit?1:-1)*Math.abs(j-9)*.026;
          if(j<4||j>15)continue;
          m.box(j===6||j===12?accent:gold,u+(i-1)*.34+tilt,y,z+.064,.083,.15,.037,j===6||j===12);
        }
      }
      for(let j=0;j<4;j++)if((q.model+1)>>j&1)m.box(accent,u-.3+.2*j,h-.48,.6,.076,.154,.034,true);
    }
    const a=objects.find(o=>o.id==='interior-station')!,z=(a.bottom+a.top)*.5*U;
    if(q.role==='forge'){
      m.add(new T.CylinderGeometry(.41,.32,.13,10),obsidian,x,1.129,z);
      m.add(new T.CylinderGeometry(.34,.28,.036,10),0xff7840,x,1.194,z,true);
      for(const sign of both){
        m.beam(steel,[x+sign*.26,1.18,z-.24],[x+sign*.51,1.86,z-.24],.073);
        m.beam(bronze,[x+sign*.5,1.8,z-.24],[x+sign*.224,1.92,z-.24],.06);
        m.add(new T.CylinderGeometry(.052,.13,.21,10),gold,x+sign*.217,1.86,z-.24);
        m.beam(fire,[x+sign*.218,1.85,z-.24],[x+sign*.113,1.27,z],.007,true);
      }
    }
  }
  const sockets=homeworldInteriorTrophySlotsV64(r);
  if(sockets.length){
    const proofs=displayed(takes);
    sockets.forEach((v,i)=>{
      const x=v.x*U,y=v.elevation*U,a=v.width*U,b=v.height*U;
      m.box(bronze,x,y,.26,a,b,.2);
      m.box(obsidian,x,y,.364,a-.116,b-.098,.105);
      if(!proofs[i])return;
      m.add(trophyCast(proofs[i]).rotateY(PI),ivory,x,y,.416);
      m.box(proofs[i].value>0?fire:cloth,x,y-.54,.42,a*.52,.06,.03,true);
    });
  }else if(r.monumentLayoutV81){
    seal(m,w*.5,h*.62,.43,1.99,accent);
    for(const sign of both){
      const x=w*.5+sign*3.2;
      for(let j=0;j<20;j++){
        m.box(cloth,x,h-1.08-j*.26,.56+.064*Math.sin(j),1.4-Math.max(j-14,0)*.13,.284,.17);
        m.box(bronze,x,h-1.08-j*.26,.645+.064*Math.sin(j),.068,.28,.036);
      }
    }
  }else seal(m,w*.5,h*.64,.315,r.kind==='domestic'?.68:1.04,accent);
  for(const v of r.points){
    const x=v.x*U,z=v.y*U;
    for(const e of both){
      m.beam(fire,[x,.025,z+.79],[x+e*.26,.025,z+.55],.024,true);
      m.beam(gold,[x+e*.36,.025,z+.29],[x+e*.46,.025,z-.05],.034);
    }
  }
  const basalt=s.build('Basalte',{metalness:.07,roughness:.78});
  for(const mesh of basalt.children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[])clad(mesh.material,'pebble',.63,.43,.48);
  const scene=new T.Group();
  scene.add(basalt,paving(r,w,d),gate,m.build('Ouvrages',{metalness:.28,roughness:.56}));
  return scene;
}
