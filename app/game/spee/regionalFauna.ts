import * as T from 'three';
import {REGION_FAUNA_ART_V68 as art,type HomeworldRegionStateV68} from '../systems/homeworldRegionsV68';
import {U,type RegionId} from './regionalLand';
import {Panels} from './Panels';
import {clad} from './matter';

type Part=[number,number,number];
type Skin=[number,number,number,number];
type Pose={time:number;stride:number;walk:number;rise:number;lower:number;wind:number};
type Move=(p:Pose)=>void;
type Gesture=HomeworldRegionStateV68['fauna']['phase'];
const both=[-1,1],{PI,sin,cos,hypot,sqrt,atan2}=Math;
const bone=0xe7d5a5,black=0x1d1521;
/** Frame 0 of each 256 × 192 V68 ecology strip at 40% alpha. Measure
 * only the unoccluded silhouette. Shellback faces us, so its horizontal
 * span is the width. The unseen depth and gait are an interpretation. */
export const silhouettes:Partial<Record<RegionId,[number,number]>>={
  'ash-marches':[176,123],'storm-chain':[226,130],'luminous-marshes':[215,113],
  'cold-crown':[224,120],'pillar-jungle':[219,121],'leviathan-coast':[162,174],'glass-desert':[224,122],
};
const colours:Partial<Record<RegionId,Skin>>={
  'ash-marches':[0x382932,0x514041,0xbe875e,0xff6826],
  'storm-chain':[0x392737,0x693e3b,0xb36a48,0xffac41],
  'luminous-marshes':[0x244538,0x397467,0xd3b866,0xbde960],
  'cold-crown':[0x8397b3,0xe8f5ff,0xd6e7f8,0x95ecff],
  'pillar-jungle':[0x202c2f,0x404c32,0xc0ad63,0xffd66c],
  'leviathan-coast':[0x382536,0x595573,0xbe7271,0xff4537],
  'glass-desert':[0x634436,0xa27b56,0xf2c98a,0xffd363],
};
function joint(m:Panels,id:string){
  const g=m.build(id,{metalness:.055,roughness:.65});
  for(const a of g.children as T.Mesh[]){
    if(a.material instanceof T.MeshStandardMaterial)clad(a.material,'hide',.76*U,.51,.5);
    a.castShadow=a.receiveShadow=true;
  }
  return g;
}
let oval:T.BufferGeometry|undefined;
function mass(m:Panels,c:number,x:number,y:number,z:number,a:number,b:number,d:number,tilt=0,light=false){
  oval??=new T.BufferGeometry().copy(new T.SphereGeometry(1,12,8)).deleteAttribute('uv');
  const geo=oval.clone().applyMatrix4(new T.Matrix4().makeRotationZ(tilt).scale(new T.Vector3(a,b,d)));
  m.add(geo,c,x,y,z,light);
}
/** Tapered ridged sweeps for tendons, horns and teeth. No flat sprites. */
function sweep(m:Panels,tone:number,path:Part[],start:number,tip=.12,grain=0){
  const n=path.length===2?3:Math.min(32,path.length*3);
  const c=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
  // Parametric sampling avoids rebuilding a 200-point arc length
  // table for each short tooth. Transport a frame along the centreline.
  const path3=Array.from({length:n+1},(_,i)=>c.getPoint(i/n));
  const tube=new T.BufferGeometry(),verts=new Float32Array((n+1)*21),ix:number[]=[];
  const tangent=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<=n;i++){
    const t=i/n,origin=path3[i];
    tangent.subVectors(path3[Math.min(i+1,n)],path3[Math.max(0,i-1)]).normalize();
    if(!i){if(Math.abs(tangent.z)<.93)a.set(0,0,1);else a.set(1,0,0);}
    b.crossVectors(tangent,a).normalize();
    a.crossVectors(b,tangent);
    const r=(start*(1-t)+tip*t)*(1+grain*(i%2-.5));
    for(let j=0;j<7;j++){
      const index=i*7+j,other=i*7+(j+1)%7,u=j*2*PI/7;
      v.copy(origin).addScaledVector(a,r*cos(u)).addScaledVector(b,r*sin(u)).toArray(verts,index*3);
      if(i)ix.push(index-7,other-7,index,index,other-7,other);
    }
  }
  tube.setAttribute('position',new T.BufferAttribute(verts,3));
  tube.setIndex(ix);
  tube.computeVertexNormals();m.add(tube,tone,0,0,0);
}
function* face(id:RegionId,col:Skin,out:T.Group,moves:Move[],x:number,y:number,r:number){
  const [leather,armor,horn,eye]=col;
  const ram=id==='ash-marches',ice=id==='cold-crown',glass=id==='glass-desert';
  const m=new Panels(),jaw=new Panels();
  mass(m,leather,-20,1,0,25,18,17,.24);
  mass(m,armor,-25,9,0,22,10,16,.21);
  mass(m,leather,-40,-3,0,13,9,11,.17);
  mass(m,armor,-39,1,0,15,7,10,.21);
  mass(m,black,-50,-6,0,4,3.8,9,.31);
  mass(jaw,leather,-15,0,0,18,5,11,.05);
  mass(jaw,black,-18,3.4,0,15,2,9);
  for(const s of both){
    mass(m,black,-35,2,s*12,6,5,4,.34);
    mass(m,eye,-36,3,s*14,3,2,1.94,.34,true);
    mass(m,armor,-29,9,s*13,14,4.3,5,.31);
    mass(m,armor,-16,1,s*14,9,10,5,.52);
    for(let j=0;j<5;j++){
      const bx=-48+j*4.4,z=s*(7+j*.87);
      const h=!ram&&j===2?(ice||glass?9:22):3+j*.31;
      sweep(m,bone,[[bx,-5,z],[bx-2,-6-h*.65,z+s],[bx+1,-6-h,z]],h>7?2.54:1.52);
    }
    sweep(m,horn,[[-43,7,s*7],[-28,14,s*13],[-8,16,s*9]],2.72);
    yield;
    if(ram){
      const curl:Part[]=[];
      for(let j=0;j<=19;j++){
        const a=j*.318,p=29-.85*j;
        curl.push([-12+p*sin(a),-1+p*cos(a),s*(12+1.09*j)]);
      }
      sweep(m,horn,curl,9.3,.24,.14);
      for(let j=1;j<16;j++){
        const p=9.4-j*.398;mass(m,j%2?0x86543a:0xbf8963,...curl[j],p,p,p);
      }
    }else if(!glass){
      for(let j=0;j<3;j++)sweep(m,ice?armor:horn,
        [[-19,9-j*9,s*11],[-8,17-j*10,s*19],[6,ice?21-j*12:24-j*5,s*24]],6.5);
    }else{
      for(let j=0;j<3;j++)mass(m,horn,-34+10*j,13+2*j,0,11,5,17,.16);
    }
  }
  yield;
  const head=joint(m,'Tête'),chin=joint(jaw,'Mâchoire');
  head.position.set(x,y,0);head.scale.setScalar(r);
  chin.position.set(-15,-12,0);head.add(chin);out.add(head);
  moves.push(({time,lower,wind})=>{
    head.rotation.z=(ram?.24:.012)+lower*.43+wind*.21+.029*sin(time*2.7);
    head.rotation.y=.095*sin(.81*time)*(1-wind);
    chin.rotation.z=.106+.094*(1+sin(time*2.9))+wind*.29;
  });
}
function paws(out:T.Group,moves:Move[],col:Skin,x:number,y:number,z:number,w:number,back:boolean,index:number,hoof=false){
  const [skin,plate,horn]=col,side=Math.sign(z),bend=back?-1:1;
  const upper=new Panels(),shin=new Panels(),foot=new Panels(),span=y*.568;
  mass(upper,skin,0,-span*.35,0,w*1.28,span*.88,w);
  mass(upper,plate,0,-span*.16,side*.36*w,w*1.11,span*.741,w*.91);
  sweep(upper,skin,[[0,-span*.5,0],[0,-span,0]],w*.95,w*.63);
  mass(shin,plate,0,0,0,w*.71,w*.75,w*.743);
  sweep(shin,skin,[[0,0,0],[1,-span*.3,0],[0,-span,0]],w*.68,w*.36);
  for(let j=0;j<3;j++)mass(shin,plate,0,-span*(.16+.194*j),side*w*.19,w*(.72-.11*j),span*.17,w*(.58-.08*j),.18);
  mass(foot,hoof?black:skin,-1,5,0,w*.97,5,w*.77);
  for(let j=-1;j<=1;j++){
    const v=j*w*.432;
    if(hoof)mass(foot,j?plate:skin,-w*.33,3.9,v,w*.7,3.91,w*.32);
    else sweep(foot,horn,[[-w*.53,5,v],[-w,4,v*1.1],[-1.32*w,.18,v*1.16]],2.38);
  }
  const a=joint(upper,'Cuisse'),b=joint(shin,'Jambe'),c=joint(foot,hoof?'Sabot':'Griffes');
  out.add(a,b,c);
  // Two equal segments meet a planted foot. As the animal lowers its
  // head, the knees flex instead of sinking below the visible ground.
  moves.push(({stride,walk,rise,lower})=>{
    const f=stride+(side<0?PI:0)+index*2.59;
    const hx=x,hy=y+rise-lower*(back?1:6);
    const px=x-bend*w*.55-sin(f)*span*.73*walk,py=Math.max(0,cos(f))*walk*span*.42;
    const dx=px-hx,dy=py+5-hy,d=hypot(dx,dy);
    const across=bend*sqrt(Math.max(0,span*span-d*d*.25))/d;
    const kx=hx+dx*.5-dy*across,ky=hy+dy*.5+dx*across;
    a.position.set(hx,hy,z);a.rotation.z=atan2(kx-hx,hy-ky);
    b.position.set(kx,ky,z);b.rotation.z=atan2(px-kx,ky-py-5);
    c.position.set(px,py,z);c.rotation.z=walk*.38*Math.max(0,cos(f));
  });
}
function* four(id:RegionId,col:Skin,out:T.Group,trunk:Panels,moves:Move[],top:T.Group){
  const [skin,plate,horn,lava]=col,ram=id==='ash-marches',cat=id==='cold-crown',wing=id==='storm-chain';
  const width=ram?30:22,b=ram?71:59;
  mass(trunk,skin,0,b,0,55,width+1,width,.05);
  mass(trunk,skin,-29,b+4,0,28,width+4,width*1.14);
  mass(trunk,plate,30,b-1,0,26,width*.92,width*.92);
  mass(trunk,skin,-47,b+5,0,28,width*.77,width*.78,.16);
  for(let j=0;j<10;j++){
    if(j%3===0)yield;
    const x=-45+j*9.36,h=b+width-2+6*cos((x+14)*.038);
    mass(trunk,plate,x,h,0,12,ram?11:7.6,14,j*.036);
    for(const s of both){
      const edge=s*(j%2?1.14:.89)*width;
      if(ram){
        const y=b+width*.48+4*sin(j);
        mass(trunk,j%2?0x3d3638:plate,x,y,edge*.76,11,14,8,.35);
        if(j%2)sweep(trunk,lava,[[x-5,y+9,edge*.76],[x+2,y,edge*.97],[x-3,y-9,edge*.91]],1.25,.25);
      }else if(j<7){
        const length=(cat?15:31)*(.43+.61*sin((j+1)*.49));
        sweep(trunk,cat?plate:skin,[[x,h,s*8],[x+7,h+length*.64,s*10],[x+length*.54,h+length,s*11]],5.8);
        sweep(trunk,cat?0xfefbff:horn,[[x-4,h,s*8],[x+3,h+length*.62,s*10],[x+length*.54,h+length,s*11]],1.7);
      }
    }
  }
  for(const s of both){
    yield;
    if(!wing)paws(out,moves,col,-34,b-6,s*width*.76,ram?13:10,false,0,ram);
    if(id==='pillar-jungle')paws(out,moves,col,0,b-13,s*18,7.85,false,1);
    yield;
    paws(out,moves,col,32,b-5,s*width*.743,ram?14:10,true,2,ram);
  }
  yield* face(id,col,top,moves,-46,b+6,ram?1.06:.86);
  const tail=new Panels();
  if(ram)sweep(tail,plate,[[0,0,0],[12,-9,2],[13,-24,0]],6);
  else{
    sweep(tail,skin,[[0,0,0],[20,-7,4],[42,-24,7],[64,-31,10],[80,-24,19]],10.4,.51);
    for(let i=0;i<5;i++)mass(tail,plate,4+i*5,-1-2.2*i,4,8,7-i*.59,8-i*.8,-.4);
  }
  const g=joint(tail,'Queue');g.position.set(44,b+4,0);top.add(g);
  moves.push(p=>{g.rotation.y=sin(p.time*2.1)*.24;});
}

function* wings(top:T.Group,moves:Move[],col:Skin){
  for(const s of both){
    const m=new Panels(),a:Part=[0,0,0],b:Part=[12,51,58*s];
    sweep(m,col[0],[a,[-11,18,24*s],b],8,5);mass(m,col[2],...b,6,6,6);
    const tips:Part[]=[[-2,67,109*s],[39,63,153*s],[59,42,145*s],[76,24,112*s],[78,5,64*s],[53,-6,9*s]];
    for(let i=0;i<tips.length;i++){
      const p=tips[i];
      sweep(m,col[0],[b,[p[0]*.78,p[1]+4,p[2]*.94],p],4.8);
      sweep(m,col[2],[[b[0]+2,b[1]+3,b[2]],[p[0]*.78,p[1]+5,p[2]*.94],p],1.45);
      if(!i)continue;
      const geo=new T.BufferGeometry(),verts:number[]=[];
      const q=tips[i-1];
      for(const v of [b,q,p,b,p,q])verts.push(...v);
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
      m.add(geo,i%2?0x773727:0x9a4930,0,0,0);
    }
    yield;
    const g=joint(m,'Aile');top.add(g);g.position.set(-20,74,14*s);
    moves.push(({time})=>{g.rotation.x=s*(.11+.69*sin(3.21*time));g.rotation.y=s*.15*sin(3.21*time+1);});
  }
}
function* burrow(top:T.Group,moves:Move[],col:Skin){
  const [leather,armour,horn]=col;
  const path=new T.CatmullRomCurve3([
    new T.Vector3(-62,102,0),new T.Vector3(-37,72,-2),new T.Vector3(-11,27,0),
    new T.Vector3(59,19,4),new T.Vector3(104,11,-12),new T.Vector3(115,6,-34),
  ]);
  const v=new T.Vector3(),a=new T.Vector3();
  yield* face('glass-desert',col,top,moves,-52,99,1.08);
  for(let i=0;i<17;i++){
    if(i%3===1)yield;
    const u=i/16,w=1-Math.max(0,i-8)*.104;
    const m=new Panels();
    mass(m,leather,1,0,0,15,19*w,22*w);
    mass(m,armour,2,6*w,0,10,16*w,24*w);
    mass(m,0x563732,8,7*w,0,3,14*w,22*w);
    mass(m,i<2?horn:0xbf8e62,0,-12*w,0,8,7*w,16*w);
    if(i===4)for(const s of both){
      sweep(m,armour,[[5,-2,18*s],[9,-19,s*27],[0,-39,s*25],[-19,-45,s*23]],8,4);
      for(let j=0;j<3;j++)sweep(m,horn,[[-18,-43,s*(21+j*3)],[-24,-46,s*(20+j*3)],[-28,-49,s*(19+j*3)]],2.42);
    }
    const g=joint(m,'Anneau '+i);top.add(g);
    path.getPoint(u,v);path.getTangent(u,a);
    const [x,y,z]=v.toArray(),arc=atan2(a.y,a.x);
    moves.push(({time,walk,lower,rise})=>{
      const slither=4*walk*sin(time*4-i*.64)*w;
      g.position.set(x+slither,y-(i<5?lower*(5-i)*.54:rise),z+(2+11*walk)*sin(time*2.18-i*.57));
      g.rotation.set(0,.15*sin(time*2-i*.57),arc);
    });
  }
}
function* crab(id:RegionId,col:Skin,out:T.Group,trunk:Panels,moves:Move[],top:T.Group){
  const [skin,shell,rim,eye]=col,sea=id==='leviathan-coast';
  const w=sea?48:46,b=sea?87:50;
  mass(trunk,skin,0,b-10,0,w*1.36,w*.65,w);
  mass(trunk,shell,3,b+6,0,w*1.39,w*(sea?1.149:.94),w*1.06);
  for(let j=-3;j<=3;j++){
    yield;
    const x=j*16;
    for(let i=-2;i<=2;i++){
      const z=15*i,h=b+3+w*sqrt(Math.max(0,1-(x/65)**2-(z/52)**2));
      const m=sea?(j%2?0x62556b:0x59465a):(i%2?0x3f765a:0x427362);
      mass(trunk,j%3?m:shell,x,h,z,17,sea?16:9,14,-.16*j);
      if(!sea)mass(trunk,rim,x,h+6,z,3,3,3);
      if(sea&&(i+j)%3===0){
        const edge:Part=[x+7,h+23+10*cos(x+z),z+i*4];
        sweep(trunk,rim,[[x,h,z],edge],6.1,3.8);
        mass(trunk,black,...edge,3.6,2.1,3.6);
      }
    }
  }
  for(const s of both){
    sweep(trunk,rim,[[-58,b+7,s*28],[-30,b+9,s*46],[9,b+7,s*53],[45,b+4,s*43],[61,b+8,s*21]],2.54,2.54);
    for(let j=0;j<4;j++){
      yield;
      const m=new Panels(),x=-37+j*25,q=(j-1.6)*11;
      const knee:Part=[q,10,s*22],middle:Part=[q*1.46,-6,s*33];
      sweep(m,skin,[[0,0,0],knee,middle,[q*1.65,-b*.8,s*40]],10.7,2.3);
      mass(m,shell,...knee,11,13,11);
      sweep(m,rim,[knee,[q*1.39,7,s*31],middle],3.7,3.8);
      mass(m,shell,...middle,8,9,10);
      sweep(m,shell,[middle,[q*1.69,-b*.5,s*39],[q*1.55,-b*.8,s*38]],10,.87);
      const g=joint(m,'Patte '+j);out.add(g);
      moves.push(({stride,walk})=>{
        const phase=stride+j*2.4+s*1.7;
        g.position.set(x+sin(phase)*11*walk,b*.8+Math.max(0,cos(phase))*14*walk,s*34);
        g.rotation.y=s*.23*walk*sin(phase);
      });
    }
    yield;
    const m=new Panels();
    if(sea){
      for(let j=0;j<3;j++){
        mass(trunk,skin,-58+3*j,b-17*j,s*(8+10*j),8,7,9);
        mass(trunk,eye,-64+3*j,b-17*j,s*(8+10*j),3,4,4,0,true);
      }
      sweep(m,rim,[[0,0,0],[-13,-11,0],[-14,-28,-5*s]],7);
    }else{
      sweep(m,skin,[[0,0,0],[-19,-2,s*19],[-31,4,s*14]],12,13);
      mass(m,shell,-42,7,s*13,26,12,11,-.06);
      mass(m,rim,-49,-8,s*13,22,6,9,.02);
      for(let i=0;i<5;i++){
        const x=-29-6*i;
        sweep(m,bone,[[x,-6,s*13],[x,-1-i%2*4,s*13]],2.84);
      }
      mass(trunk,eye,-57,b-5,s*13,3,4,4,0,true);
    }
    const claw=joint(m,'Pince');top.add(claw);
    claw.position.set(sea?-51:-42,sea?b-8:b-10,s*(sea?12:25));
    moves.push(({time,lower,wind})=>{
      claw.rotation.y=s*(.07+.15*sin(3.47*time)+wind*.39);
      claw.rotation.z=.125*sin(2*time+s)+lower*.176;
    });
  }
}

/** Standalone rig in native units. Only the seven non-combat animals of
 * the V68 posts are instantiated. They yield no specimens or trophies. */
export function* buildAnimal(id:RegionId){
  const col=colours[id],size=silhouettes[id],rule=art[id];
  if(!col||!rule||!size)return;
  const root=new T.Group(),body=new T.Group(),top=new T.Group(),trunk=new Panels(),moves:Move[]=[];
  root.name=rule.name;root.add(body);body.add(top);
  const sea=id==='leviathan-coast',wing=id==='storm-chain';
  if(id==='glass-desert')yield* burrow(top,moves,col);
  else{
    if(sea||id==='luminous-marshes')yield* crab(id,col,body,trunk,moves,top);
    else yield* four(id,col,body,trunk,moves,top);
    if(wing)yield* wings(top,moves,col);
    yield;
    top.add(joint(trunk,'Corps'));
  }
  const act=(time:number,mode:Gesture,walk=0)=>{
    const wind=mode==='warning'?1:0,lower=mode==='recovery'?1:mode==='charge'?.67:wind*.55;
    const rise=sin(time*2.14)*1.12-lower*4+(wing?sin(3.21*time-1.27)*6:0);
    const pose:Pose={time,walk,rise,lower,wind,stride:time*14.12};
    top.position.y=rise;
    for(const move of moves)move(pose);
  };
  yield;
  act(0,'quiet');
  const box=new T.Box3().setFromObject(root,true),span=box.getSize(new T.Vector3());
  const scale=size[0]*U/(sea?span.z:span.x);
  body.scale.set(scale,size[1]*U/span.y,scale);
  body.position.set(-(box.max.x+box.min.x)*scale/2,-box.min.y*body.scale.y,-(box.max.z+box.min.z)*scale/2);
  root.updateMatrixWorld(true);
  return {root,act,air:rule.altitude*U,body};
}
