import type {Point} from './FieldSculpt';
import {Anatomy,flanks,type Build} from './TrailAnatomy';

const {PI,sin,cos}=Math;

/** The excavator rolls short, overlapping fans of shell. The pelagic
 * animal carries a sail, two lateral fins and a line of photophores. */
export function shell(build:Build,sea:boolean){
  const c=sea?
    {flesh:0x263552,back:0x192640,belly:0x475576,plate:0x38558a,bone:0xc2e2e8,light:0x7deaff}:
    {flesh:0x6a4940,back:0x362936,belly:0x7f6252,plate:0xba8971,bone:0xe9c995,light:0xfbb664};
  const s=new Anatomy(c,build),b=s.body,y=sea?.507:.37;
  const neck=s.hinge([.229,y+.097,0],b),jaw=s.hinge([.49,y+.021,0],neck);
  s.ball(b,c.belly,[-.058,y-.052,0],[.462,.191,.212]);
  s.ball(b,c.flesh,[-.048,y+.032,0],[.473,sea?.272:.22,.298],.12,18);
  for(const z of flanks){
    s.leg(b,[-.316,sea?.46:.34,z*.168],z,z>0?0:PI,.83);
    s.leg(b,[.172,y,z*.212],z,z>0?PI:0,1.14,!sea);
    if(!sea){
      s.leg(b,[-.05,.322,z*.177],z,z>0?1.32:4.31,.84,true);
      const hand=s.hinge([.32,.279,z*.347],b);
      for(let i=0;i<3;i++){
        const w=z*(.359+i*.051),base:Point=[.348,.243,w];
        s.scale(hand,c.plate,[.462,.175,w],[.188,.046,.039],-.31);
        s.rod(hand,c.bone,base,[.681-.05*i,.039,w+.094*z],.052,.001);
      }
      s.moves.push(a=>{hand.bone.rotation.z=.14*sin(a.gait+z*2)*a.stride+.44*a.warn-.34*a.strike;});
    }
  }
  s.tail(b,[-.39,y,0],sea?.467:.614,.167,!sea);
  const count=sea?6:9;
  for(let i=0;i<count;i++){
    const u=i/(count-1),x=-.57+.774*u,arch=sin(u*2.7),v=y+.029+.247*arch;
    const plate=s.hinge([x,v-.092,0],b);
    s.scale(plate,c.back,[x,v,0],[.203,.082,.146],-.43);
    s.scale(plate,sea?c.flesh:c.plate,[x-.01,v+.019,0],[.187,.077,.131],-.476);
    if(!sea)s.scale(plate,0xd5a38b,[x-.036,v+.063,0],[.126,.04,.021],-.41);
    for(const z of flanks){
      const offset=x+.045*arch;
      s.scale(plate,c.back,[offset,v-.099,.195*z*arch],[.183,.087,.124],-.39,-.79*z,-.29*z);
      s.scale(plate,i%2?c.plate:sea?c.flesh:0xaa7960,[offset-.006,v-.088,z*.224*arch],
        [.164,.072,.118],-.41,-.81*z,-.25*z);
      if(sea)s.ball(plate,c.light,[x,v-.128,z*.294*arch],[.034,.014,.024],.28);
    }
    s.moves.push(a=>{
      plate.bone.rotation.z=-(.13+.16*arch)*a.warn+.055*cos(a.clock*4-u*6)*(1-a.down);
    });
  }
  if(sea){
    const sail=s.hinge([.1,.782,0],b);
    const base:Point=[.202,.744,0],rays:Point[]=[
      [.329,.811,0],[.157,1.063,.023],[-.081,1.27,0],[-.033,1.133,-.012],[-.045,1.034,0],
      [-.143,.935,.017],[-.256,.835,0],[-.368,.768,0]
    ];
    s.web(sail,c.plate,base,rays);
    for(const [i,p] of rays.entries()){
      s.rod(sail,i<3?c.back:c.flesh,base,p,i<3?.043:.021,.006);
      if(i<rays.length-1)s.rod(sail,i===1?c.light:c.back,p,rays[i+1],.012,.003);
    }
    for(const z of flanks){
      const pivot:Point=[.157,.757,.189*z],fin=s.hinge(pivot,b);
      const fan:Point[]=[[.06,.953,.268*z],[-.516,1.033,.744*z],[-.445,.934,.613*z],
        [-.337,.805,.578*z],[-.42,.755,.53*z],[-.276,.681,.426*z],[-.113,.592,.32*z]];
      s.web(fin,c.flesh,pivot,fan);
      for(let i=0;i<fan.length-1;i++){
        s.rod(fin,c.back,pivot,fan[i],i<2?.04:.018,.006);
        s.rod(fin,i===1?c.light:c.plate,fan[i],fan[i+1],.012,.01);
      }
      for(let i=0;i<6;i++)s.ball(fin,c.light,[.071-i*.054,.811+i*.021,z*(.26+i*.043)],
        [.013+.003*i,.009,.017],.481);
      s.moves.push(a=>{
        fin.bone.rotation.x=z*(.18*sin(a.clock*3.1)+.63*a.warn-.8*a.strike+.58*a.down);
        sail.bone.rotation.x=.064*sin(a.clock*2.1);
      });
    }
  }
  s.ball(neck,c.flesh,[.355,y+.087,0],[.277,.18,.211],-.31,16);
  s.ball(neck,c.back,[.529,y+.044,0],[.233,.166,.167],-.17,16);
  s.scale(neck,c.plate,[.549,y+.103,0],[.257,.118,.181],-.216);
  s.ball(neck,sea?c.flesh:c.plate,[.702,y+.014,0],[.109,.061,.142],-.21);
  s.ball(jaw,c.belly,[.626,y-.077,0],[.182,.058,.118]);
  s.ball(jaw,0x522934,[.636,y-.051,0],[.145,.044,.116]);
  s.teeth(neck,[.559,y-.012,0],.219,.047,10);
  for(const z of flanks){
    s.ball(neck,c.back,[.612,y+.064,z*.144],[.083,.062,.025],-.37);
    s.ball(neck,sea?c.light:0x311a14,[.642,y+.064,z*.178],[.046,.021,.014],-.32);
    s.ball(neck,sea?0xcdeafe:c.light,[.659,y+.063,z*.185],[.015,.009,.012],-.32);
    s.scale(neck,sea?c.plate:c.bone,[.547,y+.126,z*.155],[.158,.032,.065],-.411,-.58*z);
    if(!sea){
      const hinge=s.hinge([.531,y-.053,z*.141],neck);
      s.scale(hinge,0x9b624b,[.627,y-.086,z*.181],[.163,.044,.047],-.12);
      s.rod(hinge,c.bone,[.735,y-.09,z*.177],[.843,y+.022,z*.129],.046,.003);
      s.rod(hinge,c.bone,[.704,y-.07,z*.174],[.742,y-.003,z*.143],.026,.001);
      s.moves.push(a=>{hinge.bone.rotation.y=z*(.109-.428*a.warn+.21*a.strike);});
    }
    for(let i=0;i<4;i++){
      const x=.254+.074*i;
      if(sea){
        s.rod(neck,c.back,[x,y+.05,z*.185],[x-.091,y+.161,z*.22],.022,.003);
        s.scale(neck,c.light,[x+.041,y+.135,z*.174],[.03,.013,.022],-.36);
      }else s.scale(neck,c.plate,[x,y+.184,z*.119],[.131,.064,.082],-(.64-i*.082),-z*.6);
    }
  }
  s.moves.push(a=>{
    const f=1-a.down;
    const sway=.013*sin(a.clock*2.5);
    neck.bone.rotation.z=(sway+.34*a.warn-.247*a.strike)*f-.36*a.down;
    jaw.bone.rotation.z=-.064-.55*a.warn-.12*a.strike-.18*a.down;
    b.bone.rotation.set(f*.057*a.stride*sin(a.gait),.038*cos(a.clock*2.1),
      f*(.174*a.hurt+.115*a.warn-.199*a.strike+(a.breach?.pitch??Math.min(.24,a.lift*.063))));
    b.bone.position.y=.5+f*(sway+.021*a.stride*sin(2*a.gait))-(sea?.26:.171)*a.down;
  });
  return s.rig(sea?.32:.17,sea?'length':'tail');
}
