import {Carving} from './regionalCarving';
import type {FloraId} from './regionalScenery';

const {sin,cos}=Math;
const bone=0xaf9f82,ash=0x493736,sun=0xf8982e,deep=0x162023,leaf=0x75943e,heart=0x81f1dc;
const sides=[-1,1];
function foliage(c:Carving,x:number,y:number,z:number,r:number){
  const n=c.fine?9:4;
  for(let i=0;i<n;i++){
    const a=2.4*i+x*3,z1=z+sin(a)*r*.69,x1=x+cos(a)*r*.69;
    c.stone(i%3?0x375323:0x5b782e,x1,y-.084*(i%3),z1,r*.48,r*.28,r*.44);
    if(c.fine)for(const d of sides){
      const s=a+.36*d;
      c.sweep(i%3?0x496523:leaf,[[x1,y-.056,z1,.016],
        [x1+.128*cos(s),y+.066-.022*(i%4),z1+.128*sin(s),.038],
        [x1+.211*cos(s),y-.065,z1+.211*sin(s),.002]]);
    }
  }
  c.stone(0x46602a,x,y+.07,z,r*.58,.078,r*.53);
}
function pillarTree(c:Carving,stand:boolean){
  if(stand){
    c.pillar(0x342d21,0,0,.172,.143,-.123,.915,.57);
    if(c.fine)for(let i=0;i<12;i++){
      const a=i*2.39,b=a+.34,x=cos(a),z=sin(a);
      c.sweep(i%2?0x493925:0x5a4a31,[[.399*x,-.034,.39*z,.027],[.158*cos(b),.167,.165*sin(b),.051],
        [.1*x,.468,.096*z,.032],[.114*cos(a-.3),.741,.121*sin(a-.3),.033],[.37*x,.796,.32*z,.024]]);
      if(i%3)c.sweep(0x47512d,[[.319*x,.768,.32*z,.012],[.275*x,.59,.276*z,.008],[.3*x,.46+.03*i,.3*z,.004]]);
    }
    foliage(c,0,.841,0,.299);
  }else{
    c.pillar(0x413b2b,0,0,.063,.052,-.066,.79,.43);
    foliage(c,0,.78,0,.397);
  }
}
function roots(c:Carving){
  c.stone(0x40321d,0,.24,.046,.163,.417,.17);
  for(let i=0;i<(c.fine?11:5);i++){
    const a=2.39*i,x=cos(a),z=sin(a),h=.67-.1*(i%3);
    c.sweep(i%2?0x373321:0x54462a,[[0,h*.93,0,.087],[x*.21,h,z*.206,.069],
      [x*.31,.33,z*.31,.036],[x*.43,-.116,z*.44,.027]]);
    if(c.fine){
      c.sweep(0x5e6131,[[x*.3,-.03,z*.3,.012],[x*.24,.38,z*.237,.021],[x*.38,.44,z*.37,.004]]);
      for(let j=0;j<3;j++)c.stone(heart,.249*x+.024*j,.117+.038*j,z*.26,.012,.02,.012,1.18);
    }
  }
}
function fungus(c:Carving){
  c.stone(0x443626,0,.01,0,.365,.13,.37);
  for(let i=0;i<(c.fine?9:4);i++){
    const r=i===0?.261:.144,h=i===0?.95:.76-.14*(i%4),a=i*2.39;
    const x=i?.243*cos(a):0,z=i?.21*sin(a):0;
    c.sweep(0x416051,[[x*.47,.019,z*.46,.061],[x*.69,h*.63,z*.73,.029],[x,h,z,.027]]);
    c.pillar(0x275557,x,z,.029,.03,h*.78,h,r/.03);
    c.pillar(0x40746d,x,z,r,r,h,h+.044,.34);
    if(c.fine)for(let k=0;k<8;k++){
      const u=x+r*cos(.785*k),v=z+r*sin(.785*k);
      c.sweep(0x47e2cf,[[x,h*.78,z,.007],[u,h-.007,v,.003]],.6);
      c.stone(heart,u,h,v,.009,.009,.009,1.37);
    }
  }
}
function seam(c:Carving,hot:boolean){
  const n=c.fine?12:5;
  for(let i=0;i<n;i++){
    const x=i/n-.5,z=x+.054*sin(i*3.13+n*.5),next=(i+1)/n-.5;
    const v=next+.054*sin((i+1)*3.13+n*.5);
    c.sweep(hot?0xff651a:0x0c4561,[[x,.051,z,.094],[next,.051,v,.089]],hot?1.9:.1);
    for(const s of sides){
      const y=hot?.051:.206;
      c.stone(hot?ash:0x6094b4,x-.062*s,y,z+.118*s,.149,.41+.25*cos(i),.132);
      if(c.fine)c.stone(hot?deep:0xc9eef8,x-.063*s,y+.239,z+.116*s,.124,.253,.122);
    }
  }
}
function volcanic(c:Carving){
  c.pillar(0x693c28,0,0,.54,.46,-.122,.585,.28);
  c.pillar(0xeb5b26,0,0,.143,.126,.52,.623,.77,0,2.1);
  for(let i=0;i<(c.fine?15:6);i++){
    const a=2.4*i,x=.188*cos(a),z=.188*sin(a),h=.093*(i%3);
    c.stone(i%4?0x884935:0xbd9453,x,.235+h,z,.136,.343,.142);
    if(c.fine)c.stone(i%3?ash:0xaa6745,2*x,.054,2*z,.117,.127,.123);
  }
}
function waystone(c:Carving,tall:boolean){
  const h=tall?.94:.67,d=tall?.17:.37;
  c.stone(0x3e3730,0,0,0,.495,.212,.431);
  c.pillar(0x4d4644,0,0,.37,.31,-.096,h,d/.37,tall?0:.1,0,.53);
  for(const s of sides){
    c.sweep(tall?bone:0x8c7858,[[s*.34,.062,.1,.041],[s*.238,h*.6,.156,.037],
      [s*.078,h*.82,.182,.027],[0,h,.157,.014]]);
    c.stone(0x67533d,s*.293,.1,.037,.14,.181,.22);
    if(c.fine&&tall){
      c.sweep(0x433832,[[s*.138,.67,.042,.118],[s*.136,.94,.037,.09],[s*.08,1.11,0,.015]]);
      for(let j=0;j<5;j++)c.sweep(0x897456,[[s*.05,.92-j*.04,.207,.008],[s*.22,1-j*.04,.169,.012]]);
    }
  }
  c.stone(sun,0,h*.76,.237,.035,.092,.032,1.08);
}

/** The same eroded gate survives as either a split lintel, a pair
 * of stumps reclaimed by foliage, or the whole arch. The two stone
 * bases are the two tangible parts of every state. */
function ruin(c:Carving,arch:boolean,stage:number){
  for(const s of sides){
    const x=arch?s*.367:s*.086,h=arch?(stage===1?s<0?.86:.455:s>0?.199:.32):s>0?.29:.48;
    const stone=arch?0x4d4e39:0x57524c;
    c.pillar(stone,x,0,.131,.161,-.157,h,.68,-x*.167);
    c.stone(arch?0x5b5948:0x6d6055,x,.058,0,.147,.145,.228);
    if(arch&&stage===1&&s<0){
      c.sweep(0x595344,[[x*.84,h*.78,0,.106],[x*.706,h,.032,.091],[-.182,h+.102,0,.078]]);
    }
    if(!arch)c.pillar(0x715944,x,.038,.112,.12,h*.52,h+.037,.84,s*.14);
    for(let i=0;i<(c.fine?9:2);i++){
      const a=i*2.39,y=i%2?h-.036:.152,d=.152*cos(a),z=.203*sin(a);
      c.stone(arch?i%3?0x552c5b:0x774870:stone,x+d,y,z,.129,.054,.107);
      if(!c.fine)continue;
      if(arch){
        c.sweep(0x6e3c66,[[x,y-.024,z,.014],[x+d,y+.103,z,.034],[x+1.54*d,y+.163,z+.072,.001]]);
        c.stone(0xe379ff,x+d,y+.103,z,.012,.014,.013,.73);
      }else c.stone(bone,x+d,.088,z,.054,.031,.083);
    }
  }
}
export function naturalModel(art:FloraId,fine:boolean,stage=0){
  const c=new Carving(fine);
  if(stage)ruin(c,art==='reserve-stone-arch',stage);
  else switch(art){
    case 'ash-lava-fissure':case 'ice-crevasse':seam(c,art==='ash-lava-fissure');break;
    case 'jungle-pillar-tree':case 'jungle-canopy-crown':pillarTree(c,art==='jungle-pillar-tree');break;
    case 'marsh-root-island':roots(c);break;
    case 'bioluminescent-fungi':fungus(c);break;
    case 'ancient-hunt-obelisk':case 'ceremonial-waystone':waystone(c,art==='ancient-hunt-obelisk');break;
    case 'thermal-vent':volcanic(c);break;
    case 'glass-spire-cluster':
      for(let i=0;i<(fine?9:4);i++){
        const x=i?.25*cos(2.4*i):.02,z=i?.197*sin(2.4*i):-.025,h=i?.78-(i%3)*.153:1;
        c.pillar(i%2?0x493122:0x544235,x,z,.137,.14,-.121,h,.029,x*.84);
        if(fine){
          c.stone(0x946035,x,.086,z,.14,.12,.17);
          c.sweep(0xe99833,[[x-.047,.07,z+.103,.017],[x+.037,.228,z+.092,.009],
            [x*1.52,h*.62,z+.062,.003]],.83);
        }
      }
      break;
    case 'reserve-stone-arch':
      c.sweep(0x5c573c,[[-.39,-.07,0,.129],[-.37,.47,.02,.104],[-.243,.719,0,.137],
        [0,.83,0,.157],[.278,.72,-.01,.108],[.37,.47,.023,.121],[.39,-.079,0,.111]]);
      if(fine)for(let i=0;i<18;i++){
        const a=i/17*Math.PI,x=.407*cos(a),y=.861*sin(a);
        c.stone(i%3?0x685f46:0x6a7645,x,y,.048*sin(a*9),.121,.122,.153);
        c.stone(0x637237,x,y+.095,.117,.052,.044,.077);
      }
      break;
    case 'coast-tidal-rock':case 'storm-basalt-ridge':case 'talus-slope':
      for(let i=0;i<(fine?13:5);i++){
        const x=.38*cos(2.39*i),z=.26*sin(2.39*i),h=i===0?.81:.13+.59*cos(i)**2;
        if(art==='storm-basalt-ridge')c.pillar(i%2?0x38414f:0x454954,x,z,.147,.14,-.136,h,.52,.085);
        else c.stone(i%3?0x494943:0x303435,x,.09,z,.182,h*.52,.184);
        if(art==='coast-tidal-rock'&&fine)c.stone(i%2?0x204951:0x486351,x,.166,z,.177,.058,.165);
      }
      break;
  }
  const g=c.build(art,false);
  if(stage)g.userData.broken=stage;
  if(stage)(g.children[0] as import('three').Mesh).geometry.scale(1,art==='reserve-stone-arch'?stage===2?.49:.84:.4,1);
  return g;
}
