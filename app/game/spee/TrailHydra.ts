import {Anatomy,flanks,type Build} from './TrailAnatomy';
import type {Point} from './FieldSculpt';
import {HYDRA_HEADS,hydraHeadForAttack} from '../systems/hydraHeads';

const {PI,sin,cos}=Math;

/** Each jaw and its gular sac belong to the same neck as the
 * corresponding attack. Retraction follows the persisted head vitals. */
export function hydra(build:Build){
  const c={flesh:0x293a38,back:0x273431,belly:0x516353,plate:0x415547,light:0x4cfed5,bone:0xc2b394};
  const s=new Anatomy(c,build),b=s.body;
  s.ball(b,c.belly,[-.04,.389,0],[.445,.171,.229]);
  s.ball(b,c.flesh,[-.027,.469,0],[.462,.221,.275],.1,18);
  for(const z of flanks)for(const front of flanks){
    s.leg(b,[.243*front,.46+front*.04,z*.19],z,z+front===0?0:PI,front>0?1.13:.94);
  }
  s.tail(b,[-.36,.44,0],.504,.138,true);
  for(let i=0;i<8;i++){
    const x=-.412+.082*i,y=.605+.091*sin(.42*i);
    s.rod(b,c.plate,[x,y,0],[x-.119,y+.13*(1-.056*i),.004],.044,.002);
    for(const z of flanks){
      s.scale(b,i%2?c.plate:c.back,[x,y-.041,z*.117],[.143,.056,.099],-.17,z*-.49);
      s.scale(b,c.back,[x+.06,y-.109,z*.211],[.096,.045,.086],.03,-z*.95);
    }
  }
  for(const [i,id] of HYDRA_HEADS.entries()){
    const side=i===0?0:i===1?1:-1,tint=[0x4af0c3,0xe6a24f,0xace55b][i];
    const x=side?.38:.46,y=side?.683:.856,z=side*.382;
    const base:Point=[.217,.537,side*.126],mid:Point=[x-.058,y-.085,z*.76],pivot:Point=[x,y,z];
    const throat=s.hinge(base,b),upper=s.hinge(mid,throat);
    s.ball(throat,c.back,base,[.162,.151,.146]);
    s.rod(throat,c.back,base,mid,.142,.098,11);
    s.ball(upper,c.flesh,mid,[.119,.116,.112]);
    s.rod(upper,c.belly,mid,pivot,.113,.1,10);
    const head=s.hinge(pivot,upper),jaw=s.hinge([x+.081,y-.018,z],head);
    s.ball(head,c.flesh,[x+.068,y+.045,z],[.162,.111,.118],-.16,14);
    s.ball(head,c.plate,[x+.193,y+.036,z],[.172,.057,.091],-.099,13);
    s.ball(jaw,c.belly,[x+.201,y-.045,z],[.149,.033,.081]);
    s.ball(jaw,0x4a2d29,[x+.206,y-.022,z],[.126,.013,.072]);
    s.teeth(head,[x+.17,y+.013,z],.154,.032,7);
    for(const k of flanks){
      s.ball(head,c.bone,[x+.312,y+.064,z+k*.036],[.022,.013,.012]);
      s.scale(head,c.plate,[x+.082,y+.123,z+k*.076],[.137,.034,.049],-.4,-k*.42);
      s.ball(head,0x12251e,[x+.151,y+.082,z+k*.084],[.048,.042,.026]);
      s.ball(head,tint,[x+.164,y+.083,z+k*.105],[.029,.017,.007],-.17);
      s.ball(head,0x21342c,[x+.171,y+.085,z+k*.112],[.004,.016,.004]);
      s.ball(upper,0x0d2923,[x+.021,y-.081,z+k*.068],[.081,.102,.056]);
      s.ball(upper,i===2?0x5da546:0x197e7e,[x+.03,y-.08,z+k*.082],[.072,.09,.056]);
      s.ball(upper,tint,[x+.053,y-.043,z+k*.129],[.022,.017,.006]);
      for(let t=0;t<3;t++){
        const a=x+t*.047;
        s.rod(head,c.plate,[a,y+.1,z+k*.056],[a-.13,y+.19-t*.026,z+k*.159],.042,.002);
        s.ball(head,c.belly,[a+.09,y+.051,z+k*.09],[.025,.016,.021]);
      }
    }
    s.moves.push(a=>{
      const alive=!a.heads||a.heads[id]>0;
      throat.bone.scale.setScalar(alive?1:.001);
      const turn=a.attack&&hydraHeadForAttack(a.attack)===id;
      const wind=turn?a.warn:0,bite=turn?a.strike:0;
      throat.bone.rotation.z=(.1*sin(a.clock*2.35+2*i)+.35*wind-.52*bite)*(1-a.down)-.83*a.down;
      upper.bone.rotation.y=.176*sin(a.clock*1.83+i)+side*.09;
      head.bone.rotation.set(.061*cos(a.clock*1.602+i),-side*.25,-.11*sin(a.clock*2.35+2*i)-.29*wind+.43*bite);
      jaw.bone.rotation.z=-.106-.11*(1+sin(a.clock*2.6+i))-.53*wind+.094*bite;
    });
  }
  s.moves.push(a=>{
    b.bone.position.y=.5+.011*sin(2*a.clock)+.017*a.stride*sin(2*a.gait)-.269*a.down;
    b.bone.rotation.set(.07*a.stride*sin(a.gait),0,.1*a.hurt+.061*a.warn);
  });
  return s.rig(.22);
}
