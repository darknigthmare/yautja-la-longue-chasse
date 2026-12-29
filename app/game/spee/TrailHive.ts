import type {Point} from './FieldSculpt';
import {Anatomy,flanks,type Build} from './TrailAnatomy';

const {PI,sin,cos}=Math;

/** The visible crown is a fan of fruiting bodies, opening out
 * progressively as the colony calls up its spores. */
export function hive(build:Build){
  const c={flesh:0x742947,back:0x361f38,belly:0x9a4958,plate:0xd29093,bone:0xe9bab3,light:0xff99bd};
  const s=new Anatomy(c,build),b=s.body;
  s.ball(b,c.back,[-.16,.486,0],[.244,.174,.213],.3);
  s.ball(b,0x52273c,[.03,.627,0],[.282,.203,.212],.54,16);
  s.ball(b,c.back,[.123,.726,0],[.241,.208,.269],.16,16);
  for(const z of flanks){
    s.leg(b,[-.186,.437,z*.161],z,z>0?0:PI,1.12);
    for(let i=0;i<6;i++){
      const v=i/5,at:Point=[-.109+v*.211,.395+v*.271,z*(.113+.078*v)];
      s.scale(b,i%2?c.flesh:c.belly,at,[.132,.044,.032],-.26+v*.33,z*.43);
      s.rod(b,c.plate,[at[0]-.059,at[1],at[2]],at,.012,.007);
    }
    const a:Point=[.093,.724,.218*z],k:Point=[-.073,.438,.388*z],m:Point=[.318,.211,.429*z];
    const upper=s.hinge(a,b),elbow=s.hinge(k,upper),hand=s.hinge(m,elbow);
    s.rod(upper,c.flesh,a,k,.106,.067,11);
    s.ball(upper,c.back,a,[.144,.15,.113],-.51);
    s.ball(upper,c.belly,[.047,.564,.322*z],[.082,.159,.079],-.57);
    s.rod(elbow,c.flesh,k,m,.09,.055,12);
    for(let i=0;i<3;i++){
      const start:Point=[k[0],k[1]+i*.029,k[2]+.057*z];
      const end:Point=[m[0],m[1]+i*.018,m[2]+.041*z];
      s.rod(elbow,i===1?c.plate:c.belly,start,end,.019,.009);
      s.scale(upper,c.plate,[-.022-i*.034,.709-i*.072,z*.328],[.098,.041,.046],.65);
    }
    s.ball(hand,c.belly,m,[.079,.07,.111],-.25);
    for(let i=-1;i<=2;i++){
      const x=.394-.025*Math.abs(i),w=z*.418+i*.058;
      const start:Point=[.324,.216,w],joint:Point=[x+.056,.142,w+.032*i];
      const tip:Point=[x+.124,.056,w+.051*i];
      s.rod(hand,c.flesh,start,joint,.03,.021);s.ball(hand,c.belly,joint,[.031,.031,.031]);
      s.rod(hand,c.back,joint,tip,.029,.019);
      s.rod(hand,0x130e21,tip,[x+.101,.011,w+.056*i],.021,.001);
    }
    s.moves.push(a=>{
      const phase=a.gait+z*1.57,power=sin(phase)*a.stride*(1-a.down);
      upper.bone.rotation.z=.35*power+.77*a.warn-.52*a.strike+.53*a.down;
      upper.bone.rotation.x=-z*(.41*a.warn+.76*a.down);
      elbow.bone.rotation.z=-.29*power+.7*a.strike-.15*a.warn;
      hand.bone.rotation.z=.31*Math.max(0,cos(phase))*a.stride-.56*a.warn;
    });
  }
  const neck=s.hinge([.176,.75,0],b),jaw=s.hinge([.296,.652,0],neck);
  s.ball(neck,c.flesh,[.271,.748,0],[.197,.158,.157],-.31);
  s.ball(jaw,c.belly,[.363,.624,0],[.103,.036,.094],-.33);
  s.ball(neck,0x160b1c,[.396,.683,0],[.075,.079,.114],-.42);
  s.teeth(neck,[.388,.711,0],.083,.041,6);
  for(const z of flanks){
    s.scale(neck,c.plate,[.342,.789,.089*z],[.152,.06,.073],-.69,-z*.24);
    s.ball(neck,0x1e1120,[.377,.744,.108*z],[.056,.023,.019],-.17);
    s.ball(neck,c.light,[.401,.748,.12*z],[.014,.01,.009]);
    for(let i=0;i<4;i++){
      const near:Point=[.29,.681-i*.018,.118*z];
      const mid:Point=[.248-i*.03,.528,.144*z],w=s.hinge(near,neck);
      s.rod(w,c.flesh,near,mid,.016,.009);
      s.rod(w,c.plate,mid,[.28-i*.043,.386+i*.026,.109*z],.009,.001);
      s.moves.push(a=>{w.bone.rotation.z=.26*sin(a.clock*2.7+.61*i+z);});
    }
  }
  for(let i=0;i<25;i++){
    const u=i*.618*PI*2,r=.22*Math.sqrt((i+.5)/25);
    const at:Point=[-.142+.73*r*cos(u),.656+r*sin(u),.813*r*cos(u+1.57)*cos(u*3)];
    const size=.078+.026*sin(19*i);
    s.ball(b,i%4?c.back:0x553a55,at,[size*1.21,size,size],.28,8);
  }
  for(let i=0;i<5;i++)for(let k=-2;k<=2;k++){
    const z=k*.087,v=i*.187;
    const at:Point=[.378-.51*v,.814+.094*sin(v*4.2)-.018*k*k,z];
    const j=s.hinge(at,i<2?neck:b);
    const y=at[1],x=at[0];
    s.scale(j,k%2?c.plate:0xe0a1a1,[x-.051,y+.071,z],[.153,.051,.056],
      -.83+.389*v,-.183*k,-k*.087);
    s.scale(j,c.bone,[x-.058,y+.099,z],[.127,.023,.016],-.89+.37*v,-.164*k,-k*.101);
    s.moves.push(a=>{
      const open=(a.warn*.66+a.phase*.14+.082*cos(a.clock*2.8+v*6+k))*(1-a.down);
      j.bone.rotation.z=-.44*open+.47*a.down;
      j.bone.rotation.x=k*.25*open;
    });
  }
  s.moves.push(a=>{
    b.bone.position.y=.5+.023*cos(a.clock*2.2)+.02*sin(a.gait*2)*a.stride-.218*a.down;
    b.bone.rotation.z=.107*a.hurt+.16*a.warn-.17*a.strike-.68*a.down;
    neck.bone.rotation.set(.114*sin(1.63*a.clock),.086*cos(2*a.clock),.32*a.warn-.16*a.strike);
    jaw.bone.rotation.z=-.15-.1*sin(a.clock*4.18)-.56*a.warn;
  });
  return s.rig(.065);
}
