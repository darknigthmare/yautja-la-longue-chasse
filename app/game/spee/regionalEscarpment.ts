import {Carving} from './regionalCarving';
import type {VistaId} from './regionalScenery';

const {sin,cos}=Math;
const iron=0x32353b,basalt=0x3f3533,bronze=0x916334,stone=0x615247,bone=0xb9a78a,
  sand=0xb8612f,cliff=0x824225,green=0x4c7b42,moss=0x57834a,sign=0xffa442;
const sides=[-1,1];
function vault(c:Carving,hot:boolean){
  const tone=hot?basalt:cliff,cap=hot?0x603e34:sand;
  c.sweep(tone,[[-.399,-.34,0,.118],[-.395,.39,.02,.105],[-.32,.68,0,.123],
    [-.18,.87,-.014,.102],[.035,.909,.013,.087],[.262,.814,.06,.113],
    [.354,.63,0,.076],[.391,.334,0,.134],[.396,-.31,0,.113]]);
  for(const s of sides){
    c.pillar(cap,s*.395,0,.12,.167,-.254,.34,.694,-s*.014);
    c.pillar(tone,s*.388,0,.086,.181,.28,.67,.67,-s*.045);
    if(c.fine)for(let i=0;i<11;i++){
      const y=.068*i+.021,h=.117-.063*y;
      c.stone(i%3?cap:tone,s*(.388-y*y*.112),y,.101*sin(i),h,.069,.176);
      if(hot&&i%2)c.stone(i%4===1?sign:0xff621d,s*(.381-y*y*.105),y,.248,.021,.015,.013,1.03);
    }
  }
  if(c.fine)for(let i=0;i<18;i++){
    const a=3.14*(.151+.69*i/17),x=.37*cos(a),y=.409+.5*sin(a);
    c.stone(i%3?tone:cap,x,y,.04*sin(i),.068,.093,.198);
    if(hot)c.pillar(0x352c2c,x,.08*cos(i),.002,.003,y-.195+.095*cos(i),y-.036,13);
    else c.stone(0xd38941,x,y+.047,.06,.059,.042,.149);
  }
  if(hot){
    c.box(bronze,0,.812,.183,.32,.053,.038);
    for(let i=0;i<9;i++)c.box(i%2?stone:bronze,(i-4)*.033,.747,.19,.021,.124,.021);
  }
}
function forest(c:Carving){
  for(const s of sides){
    const x=s*.326;
    c.pillar(0x423e2a,x,0,.083,.162,-.265,.776,.71,s*.017);
    c.pillar(0x5c693f,x,0,.084,.162,.72,.873,1.54);
    const n=c.fine?22:5;
    for(let i=0;i<n;i++){
      const a=i*2.39,x1=cos(a),z=sin(a),h=.805+.037*(i%4);
      c.stone(i%3?0x2d5423:green,x+.108*x1,h,.147*z,.085,.064,.123);
      if(c.fine){
        c.sweep(i%3?0x49432b:0x56522e,[[x+.12*x1,-.078,.212*z,.021],
          [x+.057*x1,.346,.111*z,.013],[x+.059*x1,.689,.143*z,.021],[x+.138*x1,h,.201*z,.018]]);
        c.sweep(moss,[[x+.17*x1,h,.17*z,.009],[x+.163*x1,h-.127,.167*z,.004],[x+.163*x1,h-.238-.066*cos(i),.18*z,.002]]);
      }
    }
  }
  for(const s of sides){
    const z=s*.069;
    c.sweep(0x493729,[[-.325,.651,z,.009],[-.16,.592,z,.008],[0,.568,z,.009],[.16,.592,z,.008],[.325,.651,z,.009]]);
    if(c.fine)for(let i=-16;i<=16;i++){
      const x=i*.016,h=.57+.76*x*x;
      c.sweep(bone,[[x,h,z,.0026],[x,h-.097,z,.002]]);
      if(s>0)c.box(0x806339,x,h-.095,0,.014,.006,.173);
    }
  }
}
function strata(c:Carving,ice:boolean,dark:boolean){
  const face=ice?0x6094b9:dark?0x374051:0x683629;
  const shade=ice?0xaaceda:dark?0x4e5e70:0x874631;
  const rim=ice?0xe0f3ff:dark?0x8892a4:0xad6a48;
  const n=c.fine?22:7;
  for(let i=0;i<n;i++){
    const a=i*2.4,r=i===0?0:.18+.17*(i%4)/3,x=r*cos(a),z=r*sin(a);
    const h=(i===0?1:ice?.639+.19*sin(i):dark?.551+.291*cos(i):.707+.161*cos(i))*(1.015-.19*r);
    const w=i===0?.261:.124+.04*sin(a);
    c.pillar(i%3?face:shade,x,z,w,w,-.3,h,ice?.43:dark?.157:.91,ice?.074:0,0,a);
    c.pillar(rim,x+(ice?.069:0),z,w*(ice?.53:dark?.2:.963),w*(ice?.53:dark?.18:.94),h-.042,h+.045,ice?.67:dark?.245:.951,0,0,a);
    if(c.fine&&!ice&&!dark)for(let j=1;j<=4;j++){
      const y=h*j/5;
      c.pillar(j%2?shade:rim,x,z,w*1.059,w*1.071,y-.042,y,.968,0,0,a);
      if(j===3)c.pillar(0xf65022,x,z,w*1.064,w*1.073,y-.013,y,.978,0,1.66,a);
    }
  }
  if(ice&&c.fine)for(let i=0;i<25;i++){
    const x=(i-14)*.007,z=.411-.029*sin(i*.735);
    c.pillar(i%3?0xb7e6fb:0x8bc1ed,x,z,.015,.028,.1+.03*Math.abs(i-11),.577+.035*cos(i*.49),.61,.011,.078);
    c.stone(0xdce9f1,x,.095,z,.042,.097,.083);
  }
}
function coast(c:Carving){
  const roots=[-.443,-.305,-.153,0,.149,.303,.44];
  for(const [i,x] of roots.entries()){
    const s=i<4?1:-1,h=.609+.432*cos(x*3.23);
    c.sweep(i%2?bone:0x998462,[[x,-.21,0,.041],[x+.015*s,h*.369,-.141,.036],
      [x+.019*s,h*.61,-.098,.029],[x+.036*s,h*.811,.014,.021],
      [x+.044*s,h*.95,.187,.013],[x+.058*s,h,.421,.002]]);
    if(c.fine)for(let j=0;j<4;j++){
      c.stone(j%2?0x696151:0x5c655d,x+.016*cos(j),.068*j-.04,.087*sin(j)-.016*j,.052,.098,.173);
      c.stone(0xe3d2b7,x+.023*s,.61*h+j*.023,-.067+j*.012,.029-j*.001,.007,.041);
    }
  }
}

function fortification(c:Carving,dam:boolean){
  for(const x of dam?[-.46,-.23,0,.23,.46]:[-.422,0,.422]){
    const w=dam?.064:.118,tone=dam?0x7d8470:iron;
    c.box(tone,x,.273,0,w,1.08,.32);
    c.box(dam?0x648f7f:0x54465b,x,.025,0,w*1.35,.324,.43);
    c.box(dam?0x57534b:0x936741,x,.763,0,w*1.28,.157,.43);
    if(c.fine)for(const s of sides){
      c.box(dam?0x3d4d40:0x181c25,x,.445,.182*s,w*.31,.496,.09);
      c.box(dam?0x59dcca:0xd068f2,x,.423,.234*s,w*.095,.291,.037,.961);
    }
    if(dam&&x<.45)c.sweep(tone,[[x,.355,0,.013],[x+.038,.663,0,.023],
      [x+.112,.761,0,.028],[x+.19,.664,0,.026],[x+.23,.355,0,.013]]);
    if(!dam){
      c.pillar(0x362a38,x,0,w*.45,.174,.82,1.19,.049);
      c.stone(0xfc86db,x,.923,.147,.011,.085,.035,1.3);
      if(c.fine)for(let i=0;i<13;i++){
        c.stone(i%3?0x5b3060:0x462450,x+.064*cos(i*2.39),.311+.054*sin(i),.278*sin(i*2.39),.037,.078,.152);
      }
    }
  }
  c.box(dam?0x567565:0x554456,0,.833,0,.999,.146,.551);
  if(dam){
    c.box(0x239890,0,.918,0,.97,.033,.401,.57);
    for(const s of sides)c.box(stone,0,.95,.243*s,.993,.074,.054);
    if(c.fine)for(let i=-16;i<17;i++)c.stone(0x3f6344,.03*i,.81,.288,.021,.097,.045);
  }else if(c.fine)for(let i=-12;i<=12;i++){
    c.box(i%2?iron:0x483a4f,.03*i,.789,0,.023,.174,.628);
    c.box(0xb77fca,.03*i,.781,.319,.009,.071,.036,.55);
  }
}
function tower(c:Carving){
  c.box(stone,0,.182,0,.669,.729,.574);
  for(let i=0;i<4;i++){
    const x=(i%2-.5)*.49,z=(i<2?1:-1)*.231,h=.799+.084*cos(4*i);
    c.pillar(i%2?0x776451:0x605141,x,z,.157,.174,.222,h,.717);
    c.stone(bone,x,h,z,.129,.072,.126);
    if(c.fine)for(let j=0;j<7;j++){
      c.box(0x4b4036,x,.298+.073*j,z,.248,.021,.241);
      c.box(0x9e845e,x,.285+.073*j,z,.287,.009,.269);
    }
  }
  for(const s of sides)c.sweep(0x8e795d,[[0,.723,-.01,.087],[s*.213,.8,-.01,.069],[s*.361,1,0,.012]]);
  c.box(0x514539,0,.237,.008,.927,.117,.829);
  c.box(bronze,0,.501,0,.89,.059,.831);
  if(c.fine)for(let i=-2;i<=2;i++)c.box(sign,i*.064,.408,.31,.017,.106,.056,.67);
}
export function escarpment(art:VistaId,fine:boolean){
  const c=new Carving(fine);
  switch(art){
    case 'vitrail':case 'grotte':vault(c,art==='grotte');break;
    case 'mesa':case 'sérac':case 'éperon':strata(c,art==='sérac',art==='éperon');break;
    case 'fanons':coast(c);break;
    case 'beffroi':tower(c);break;
    case 'canopée':forest(c);break;
    case 'aqueduc':case 'rempart':fortification(c,art==='aqueduc');break;
  }
  return c.build(art,true);
}
