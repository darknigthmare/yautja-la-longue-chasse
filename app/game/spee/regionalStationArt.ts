import * as T from 'three';
import {Masonry} from './regionalMasonry';
import {block} from './Panels';
import {byRegion,type RegionId} from './regionalLand';
import type {Station} from './regionalStations';

type Point=[number,number,number];
const sides=[-1,1],{PI,sin,cos}=Math;
const iron=0x493f3a,stone=0x56493f,basalt=0x302c2c,black=0x171718,
  bronze=0x966d42,dull=0x715235,gold=0xd09c5f,pale=0xcaad85,fire=0xff9949,
  brass=0xb98251,ice=0xc8d7e1,leather=0x603524,water=0x26c6ba;
const ground:Record<RegionId,number>={
  'ash-marches':0x634436,'thermal-caves':0x614d44,'leviathan-coast':0x445556,
  'glass-desert':0x9a6445,'first-city-ruins':0x715b47,'forbidden-reserve':0x474834,
  'storm-chain':0x3c4452,'pillar-jungle':0x534930,'luminous-marshes':0x354643,'cold-crown':0x536278,
};
function curl(m:Masonry,path:Point[],tint:number,r:number,end:number){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),n=10,c=curve.computeFrenetFrames(n,false);
  const pts=curve.getSpacedPoints(n).map((p,i)=>{
    const radius=r+(end-r)*i/n;
    return Array.from({length:7},(_,j):Point=>{
      const a=j*PI*2/7;
      return p.clone().addScaledVector(c.normals[i],radius*cos(a)).addScaledVector(c.binormals[i],radius*sin(a)).toArray();
    });
  });
  m.metal.loft(tint,pts);
}
function hoop(m:Masonry,x:number,y:number,z:number,r:number,a=0,tone=brass){
  m.metal.add(new T.TorusGeometry(r,.037,5,20).rotateX(a),tone,x,y,z);
}

function sigil(m:Masonry,x:number,y:number,z:number,color:number,r=.43){
  hoop(m,x,y,z,r,0,gold);
  for(const s of sides){
    m.metal.beam(color,[x,y+r*.73,z],[x+s*r*.69,y-r*.31,z],r*.14,true);
    m.metal.beam(gold,[x,y-r*.86,z],[x+s*r*.68,y-r*.3,z],r*.104);
  }
  m.metal.box(black,x,y,z,r*.21,r*.56,r*.14);
}
function truss(m:Masonry,z:number,w:number,h:number,side:number){
  for(const s of sides){
    m.post(iron,s*w,z,.29,.45,.22,h,.7,-s*side);
    m.metal.beam(brass,[s*(w-side),h,z+.14],[s*(w-side*.1),h*.46,z+.28],.105);
    m.metal.box(dull,s*w,.52,z,.47,.34,.57);
  }
}
function steps(m:Masonry,tone:number){
  for(let i=0;i<3;i++){
    const z=.42+.207*i;
    m.box(tone,0,.24-i*.07,z,1.71-i*.12,.32-i*.064,.44);
    m.metal.box(dull,0,.382-i*.102,z+.174,1.7-i*.12,.044,.069);
  }
}
function horn(m:Masonry,s:number,y:number,r:number){
  curl(m,[[s*1.41,.4,.34],[s*1.68,y*.56,.31],[s*1.3,y*.85,.18],[s*.41,y,.09]],pale,r,.012);
  for(const h of [.73,.91,1.06])
    m.metal.add(new T.CylinderGeometry(r*.99,r*1.04,.076,8).rotateZ(-s*.27),dull,s*(1.428+.15*h),h,.335);
}
function growth(m:Masonry,h:number,s:number,long:boolean){
  for(let i=0;i<3;i++){
    const x=(1.03+.25*i)*s;
    curl(m,[[x,.12,.62],[s*(1.31+.15*i),h*.4,.47],[s*1.6,h*.82,-.1],[s*(1.26-.29*i),h,-.34]],i===1?0x594226:0x493523,.145,.05);
  }
  const rng=(i:number)=>Math.sin(i*2.7+.3);
  for(let i=0;i<13;i++){
    const a=PI*.62+rng(i)*.85,b=.45+i*.58;
    const d=long?.64:.43;
    const blade=new T.OctahedronGeometry(1).scale(.092,.044,d).rotateX(-PI/2-a).rotateY(b);
    m.metal.add(blade,i%2?0x647135:0x364425,s*1.5+d*sin(a)*sin(b),h+d*cos(a),-.19+d*sin(a)*cos(b));
  }
}
function poles(m:Masonry,shade:number){
  for(const s of sides){
    m.post(iron,s*1.52,-.43,.22,.3,.2,2.77,.74);
    m.post(shade,s*1.52,-.43,.32,.38,2.5,3.54,.02);
    for(const y of [2.4,2.51,2.71])m.metal.box(brass,s*1.52,y,-.43,.36,.069,.41);
  }
}
function hearth(m:Masonry,x:number,z:number){
  m.metal.add(new T.CylinderGeometry(.421,.31,.535,10),bronze,x,.61,z);
  for(const y of [.42,.59,.78])hoop(m,x,y,z,.382,PI/2,iron);
  for(let i=0;i<6;i++)m.metal.add(new T.IcosahedronGeometry(.156,0).scale(.65,.94+.78*sin(i*2.3),.69),
    i%2?fire:0xffdd85,x+.219*cos(i),.931,z+.219*sin(i),true);
}

function chest(m:Masonry,id:RegionId,base:number,accent:number){
  const n=m.metal;
  m.box(base,0,.81,.02,3.54,1.28,1.71);
  for(const s of sides){
    m.box(basalt,s*1.52,.23,0,.49,.42,1.87);
    n.box(bronze,s*1.5,.394,.91,.26,.23,.043);
    n.box(iron,s*1.66,1.47,.05,.22,.21,1.94);
    hoop(m,1.82*s,1.11,0,.241,0,pale);
  }
  for(let i=0;i<9;i++){
    const a=PI*i/8,h=1.48+.55*sin(a),z=.877*cos(a);
    n.add(block(3.43,.167,.41).rotateX(-PI/2-a),i%2?base:stone,0,h,z);
    for(const j of [0,-1.23,1.23])
      n.add(block(j?.16:.37,.177,.42).rotateX(-PI/2-a),j?bronze:brass,j,h+.061*sin(a),z+.061*cos(a));
  }
  for(const s of sides){
    n.box(dull,1.22*s,.851,0,.167,1.26,1.93);
    n.beam(brass,[.7*s,1.4,1.018],[.37*s,.537,1.018],.097);
    n.box(s===1?black:basalt,s*1.53,.929,.904,.21,.56,.052);
    for(let i=0;i<3;i++)n.box(accent,s*1.53,.797+i*.103,.942,.13,.051,.041,i===1);
  }
  n.box(black,0,1.051,.911,.739,.783,.23);
  sigil(m,0,1.071,1.049,accent,.282);
  if(id==='cold-crown'){
    for(let i=0;i<13;i++)m.box(ice,i*.274-1.6,2.13,.14*sin(i),.483,.075+.049*cos(i),1.2+.22*Math.sin(1.7*i));
  }else if(id==='pillar-jungle'||id==='luminous-marshes'||id==='forbidden-reserve'){
    for(const s of sides){
      curl(m,[[s*1.8,.12,1.019],[s*1.4,.74,1.04],[s*1.06,1.7,1.02],[s*.89,2.168,0],[s*1.29,1.52,-.96]],leather,.082,.041);
      for(let j=0;j<7;j++){
        n.beam(0x9a8b56,[s*(.55+j*.17),.64,.954],[s*(1.09+j*.12),1.39,.956],.03);
      }
    }
  }else if(id==='leviathan-coast'){
    for(const s of sides)curl(m,[[1.81*s,.41,1.002],[1.37*s,.583,1.09],[1.23*s,1.21,.98],[.99*s,1.36,-.94]],pale,.082,.054);
  }
}

function vista(m:Masonry,id:RegionId,base:number,accent:number){
  const n=m.metal;
  m.post(base,0,-.117,2.66,1.54,.21,1.46,.827);
  for(const s of sides){
    m.post(dull,s*1.01,.44,.33,.41,.19,1.6,.68,-.304*s);
    n.beam(gold,[s*1.182,.16,.79],[s*.724,1.47,.657],.053);
  }
  const slant=id==='first-city-ruins'||id==='luminous-marshes'||id==='thermal-caves';
  const survey=!slant&&(id==='ash-marches'||id==='leviathan-coast'||id==='pillar-jungle'||id==='storm-chain');
  const top=(color:number,w:number,h:number,t:number,y:number,d=1.63)=>
    n.add(block(w,h,d).rotateX(t),color,0,y,0);
  top(bronze,2.68,.176,slant?.505:0,1.69);
  top(black,2.32,.066,slant?.505:0,1.802,1.48);
  for(let i=0;i<3;i++)hoop(m,0,1.863,.034,.41+.131*i,PI/2+(slant?.505:0),i===2?gold:brass);
  if(survey||id==='glass-desert'){
    for(const s of sides)n.beam(brass,[s*.34,1.83,.41],[0,2.68,-.02],.085);
    n.beam(dull,[.08,1.83,-.47],[0,2.68,-.02],.094);
    // Axis towards the opposite horizon. Brass sleeves straddle the pivot.
    for(const [z,l,r,col] of [[-.527,.535,.179,dull],[.089,1.074,.133,black],[.62,.49,.238,bronze],[.867,.026,.148,accent]]){
      const shape=new T.CylinderGeometry(r,.92*r,l,10).rotateX(PI/2-.16);
      n.add(shape,col,0,2.68+z*.16,z,col===accent);
    }
    for(const z of [-.72,-.423,.38,.55,.759])hoop(m,0,2.68+.16*z,z,z<0?.16:.24,-.16,brass);
  }
  if(id==='cold-crown'||id==='leviathan-coast'){
    horn(m,-1,3.28,.182);if(id==='cold-crown')horn(m,1,3.28,.182);
  }else if(id==='storm-chain')poles(m,bronze);
  else if(id==='luminous-marshes'||id==='pillar-jungle')growth(m,1.9,-1,true);
  else if(id==='forbidden-reserve')truss(m,-.6,1.42,3.07,.23);
  else if(id==='thermal-caves'){
    n.add(new T.CylinderGeometry(1.02,.92,.16,14).rotateX(PI*.5),bronze,0,2.669,-.654);
    sigil(m,0,2.702,-.505,accent,.8);
  }
  for(let k=0;k<8;k++){
    const a=k*PI/4;
    n.box(k%2===0?accent:pale,cos(a)*.663,1.881-sin(a)*(slant?.34:0),.64*sin(a),.068,.052,.082,true);
  }
}

function archive(m:Masonry,id:RegionId,base:number,accent:number){
  const n=m.metal,three=id==='cold-crown'||id==='leviathan-coast';
  m.post(base,0,-.33,1.93,1.11,.16,3.54,.684);
  m.post(bronze,0,-.38,1.661,1.044,3.21,4.52,.083,.32);
  truss(m,-.09,1.061,three?2.54:3.64,.325);
  m.post(black,0,.203,1.643,.154,.53,3.32,.68);
  for(const s of sides){
    n.beam(brass,[s*.36,3.836,.08],[s*.86,1.08,.369],.079);
    n.beam(iron,[s*1.17,.29,.573],[s*.8,1.411,.392],.192);
    if(three){
      m.post(base,s*1.159,.27,.68,.715,.36,2.29,.523,-s*.05);
      n.box(id==='cold-crown'?ice:brass,s*1.119,2.31,.27,.395,.13,.416);
    }
  }
  if(id==='first-city-ruins'){
    for(let i=0;i<3;i++)sigil(m,0,1.051+i*.842,.397,accent,.317);
  }else{
    sigil(m,0,2.635,.39,accent,.44);
    // Each line is a separate sunk plate, with the station's seal above.
    for(let i=0;i<4;i++){
      const y=.86+i*.321;
      n.box(dull,0,y,.328,1.11,.295,.084);
      for(let j=0;j<7;j++){
        const rising=(i+j*3)%4===0;
        n.beam(rising?accent:basalt,[j*.129-.44,y-.074,.378],[j*.129-.367,y+(rising?.081:-.016),.382],.029,rising);
      }
    }
  }
  if(id==='cold-crown'){
    for(let i=0;i<4;i++)m.metal.add(new T.IcosahedronGeometry(.39).scale(.86,.43,1.3),ice,(i-1)*.36,3.85+.28*sin(i),-.3);
  }else if(id==='pillar-jungle'||id==='luminous-marshes')growth(m,3.04,-1,false);
  else if(id==='storm-chain'||id==='glass-desert'){
    for(const s of sides){
      n.beam(dull,[.46*s,3.31,.37],[.46*s,2.34,.42],.031);
      m.post(pale,s*.46,.42,.12,.1,1.66,2.36,.2,.054*s);
    }
  }else if(id==='ash-marches')hearth(m,0,.74);
  else if(id==='forbidden-reserve')poles(m,iron);
}

function awning(m:Masonry,id:RegionId,tint:number){
  const side=id==='glass-desert'?-.53:id==='cold-crown'?-.36:.094;
  // Ribs, raised central seam and the lower tensile hem. Each panel has
  // a shallow camber rather than a single quad.
  const at=(u:number,v:number):Point=>[u*1.892,
    3.18+u*side-.51*u*u-.32*v*v+.085*cos(u*8.6),.972*v];
  for(let i=0;i<12;i++){
    const u=i/6-1,q=u+1/6;
    m.metal.loft(i===0||i===11?dull:tint,[-1,-.56,0,.54,1].map(v=>{
      const a=at(u,v),b=at(q,v);
      return [[a[0],a[1]-.064,a[2]],[b[0],b[1]-.064,b[2]],b,a];
    }));
    if(i%3===0)for(let k=0;k<4;k++)m.metal.beam(bronze,at(u,k*.5-1),at(u,k*.5-.5),.048);
    if(i%2===0){
      const [x,y,z]=at(q,1);
      m.post(i%4?leather:bronze,x,z,.024,.044,y-.23*Math.abs(cos(q*15))-.109,y,7);
    }
  }
  for(const s of sides){
    m.metal.beam(brass,[s*1.666,.29,.712],at(.853*s,.865),.094);
    for(const v of [-1,1])m.metal.beam(dull,[s*1.424,1.934,v*.47],at(.85*s,v),.069);
  }
}
function camp(m:Masonry,id:RegionId,base:number,accent:number){
  const n=m.metal;
  steps(m,base);
  if(id==='storm-chain'||id==='thermal-caves'){
    m.post(base,0,-.26,3.433,1.766,.16,.89,.947);
    n.add(new T.CylinderGeometry(1.34,1.37,.114,16),iron,0,.923,-.28);
    if(id==='storm-chain'){
      poles(m,bronze);
      m.post(iron,0,-.34,.32,.32,.96,4.21,.221,0,0,true);
      for(const h of [1.32,2.64,2.91])hoop(m,0,h,-.34,.187,PI*.5);
    }else{
      n.add(new T.CylinderGeometry(1.13,1.126,.04,24),0xb46937,0,.987,-.28,true);
      for(const s of sides)for(let i=0;i<2;i++){
        const y=.522+.231*i;
        curl(m,[[s*1.386,y,-.35],[s*1.654,y,.634],[s*1.22,y,.87],[s*.89,y,.893]],iron,.122,.113);
      }
      hoop(m,0,.811,.674,.412);
      for(let i=0;i<6;i++)n.beam(brass,[0,.811,.673],[cos(i*PI/3)*.417,.811+sin(i*PI/3)*.416,.673],.059);
      truss(m,-1.032,1.063,1.841,.113);
    }
    return;
  }
  m.box(base,0,1.348,-.863,3.15,2.36,.35);
  m.box(black,0,1.22,-.632,2.37,1.87,.213);
  truss(m,.047,1.481,2.63,.337);
  m.box(dull,0,.448,-.287,2.399,.324,.705);
  if(id==='ash-marches'||id==='first-city-ruins'||id==='forbidden-reserve'){
    const hot=id==='ash-marches';
    m.post(iron,0,-.449,3.28,1.22,2.171,3.239,.463);
    for(const s of sides){
      m.post(base,s*1.487,-.254,.553,1.454,.33,3.263,.132,-s*.749);
      n.beam(dull,[s*1.139,2.231,.326],[s*.251,2.8,.386],.141);
    }
    if(hot){
      hearth(m,0,.318);
      for(let i=0;i<7;i++)n.add(new T.IcosahedronGeometry(.17),fire,sin(i*2.7)*.619,.701,cos(i)*.143,true);
      m.post(basalt,-.347,-.65,1.43,.95,2.74,4.17,.229,.378);
    }else if(id==='forbidden-reserve'){
      for(const s of sides)for(let i=0;i<2;i++)m.post(bronze,s*(1.16-i*.263),.465,.111,.14,.21,2.348);
      growth(m,2.714,-1,false);
    }else{
      sigil(m,0,1.754,-.412,accent,.596);
      for(let j=0;j<3;j++)n.box(brass,0,.768+j*.091,-.488,2.12,.038,.057);
    }
    return;
  }
  if(id==='leviathan-coast'){
    for(const s of sides)horn(m,s,3.876,.343);
    m.post(dull,0,-.321,2.31,1.48,2.27,3.38,.29);
    sigil(m,0,1.7,-.371,accent,.513);
  }else{
    const cold=id==='cold-crown',marsh=id==='luminous-marshes';
    awning(m,id,cold?0x59423d:marsh?0x594335:id==='glass-desert'?0xc88243:leather);
    hearth(m,cold?1.071:-.98,-.024);
    if(marsh||id==='pillar-jungle'){
      growth(m,2.946,-1,true);
      for(let j=0;j<8;j++)n.add(new T.IcosahedronGeometry(.083,1),marsh?water:accent,1.253+sin(j)*.41,.349+.17*cos(j*3),.901,true);
    }
    if(cold){
      for(const s of sides){
        m.post(base,s*1.70,.22,.711,1.207,.11,2.61,.337,-s*.34);
        m.post(ice,s*1.36,.22,.417,.661,2.49,2.965,.11,-s*.014);
      }
    }
  }
}

/** The V232/236 billboards establish widths and silhouettes, not hidden
 * volume. Fit each hand-built 3D interpretation to its measured shelf
 * and keep the terrain, culling and medium-distance proxy in agreement. */
export function stationModel(s:Station){
  const m=new Masonry(),id=s.site.region,base=ground[id],accent=parseInt(byRegion.get(id)!.r.accent.slice(1),16);
  m.post(basalt,0,0,3.911,2.127,0,.191,.944);
  m.box(base,0,.193,0,3.62,.206,1.976);
  switch(s.site.kind){
    case 'camp':camp(m,id,base,accent);break;
    case 'vista':vista(m,id,base,accent);break;
    case 'archive':archive(m,id,base,accent);break;
    case 'cache':chest(m,id,base,accent);break;
  }
  const g=m.build(s.site.label);
  const a=new T.Box3().setFromObject(g),p=a.getCenter(new T.Vector3()),d=a.getSize(new T.Vector3());
  for(const node of g.children as T.Mesh[]){
    node.geometry.translate(-p.x,-a.min.y,-p.z);
    node.geometry.scale(s.width/d.x,s.height/d.y,s.depth/d.z);
  }
  return g;
}

/** One low-poly mesh per type, reused across regions and tinted in place. */
export function stationProxy(kind:Station['site']['kind']){
  const m=new Masonry(),p=m.cheap;
  const camp=kind==='camp',box=kind==='cache',watch=kind==='vista';
  m.plate(0xb7b0aa,0,.061,0,1,.122,.993);
  m.plate(0x95877d,0,.47,-.091,box?.87:camp?.73:.51,.74,.743);
  if(watch){
    m.plate(0xe4c390,0,.713,0,.83,.08,.729);
    p.beam(brass,[.19,.836,-.23],[-.09,.92,.28],.133);
  }else if(camp){
    for(const s of sides)p.beam(0xf4deae,[.46*s,.724,.201],[0,.943,.201],.124);
    m.plate(0xffbf85,0,.36,.328,.26,.23,.119);
  }else m.plate(0xd0b897,0,.88,-.08,box?.91:.389,.204,.674);
  return m.build('Relais · au loin');
}
export function stationLight(){
  return new T.Group().add(new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff})));
}
