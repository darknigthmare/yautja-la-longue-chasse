import type {Point} from './FieldSculpt';
import {Anatomy,flanks,type Build} from './TrailAnatomy';

const {PI,sin,cos}=Math;

/** The prismatic heart pulses in its gimbal. The segmented guard
 * presents the outer face of the shield before the resonant burst. */
export function guardian(build:Build){
  const c={flesh:0x303739,back:0x19252c,belly:0x474e51,plate:0x978465,bone:0xd9bf84,light:0xffb538};
  const s=new Anatomy(c,build),b=s.body;
  const pelvis=s.hinge([0,.479,0],b),chest=s.hinge([0,.706,0],b);
  s.block(pelvis,c.back,[0,.457,0],[.236,.145,.284]);
  s.block(pelvis,c.plate,[.069,.491,0],[.181,.08,.314],-.21);
  for(let i=0;i<5;i++){
    s.block(chest,i%2?c.belly:c.flesh,[.012,.508+.032*i,0],[.23+i*.02,.04,.205+i*.021],.05);
    s.rod(chest,c.plate,[.138+i*.009,.547+.032*i,-.064],[.138+i*.009,.547+.032*i,.064],.011,.011,4);
  }
  s.block(chest,c.flesh,[0,.704,0],[.322,.183,.464],-.163);
  s.block(chest,c.plate,[.088,.726,0],[.219,.178,.428],-.148);
  for(const z of flanks){
    s.block(chest,c.back,[.173,.721,z*.127],[.095,.035,.211],.11,.02,.66*z);
    s.block(chest,c.bone,[.186,.735,z*.157],[.064,.022,.128],.11,.02,.66*z);
    s.block(chest,c.flesh,[-.175,.743,z*.084],[.104,.26,.134],.264);
    for(let i=0;i<4;i++)s.block(chest,c.plate,[-.209,.683+i*.04,z*.084],[.061,.012,.101],.264);
  }
  const pivot:Point=[.194,.696,0],gem=s.hinge(pivot,chest);
  for(let n=0;n<3;n++)s.block(chest,[c.bone,c.back,c.plate][n],[.174+.014*n,.696,0],
    [.09,.182-.034*n,.182-.034*n],0,0,PI/4);
  s.block(gem,c.light,[.228,.696,0],[.077,.091,.091],0,0,PI/4);
  s.block(gem,0xffefb8,[.246,.696,0],[.061,.048,.048],0,0,PI/4);
  const visor=s.hinge([.067,.817,0],chest);
  s.block(visor,c.back,[.064,.862,0],[.171,.166,.142],-.18);
  s.block(visor,c.plate,[.079,.921,0],[.194,.061,.165],-.27);
  s.block(visor,c.plate,[.138,.825,0],[.108,.066,.081],-.62);
  for(const z of flanks){
    s.rod(visor,c.light,[.163,.873,.011*z],[.126,.886,.085*z],.009,.013);
    s.block(visor,c.plate,[.107,.855,z*.075],[.061,.086,.031],-.39,.236*z);
    s.rod(visor,c.bone,[.048,.91,.06*z],[-.086,1.016,.134*z],.04,.002,5);
    const hip=s.hinge([0,.451,.086*z],pelvis);
    const knee=s.hinge([.065,.272,.124*z],hip),foot=s.hinge([-.012,.079,.153*z],knee);
    s.rod(hip,c.back,[0,.45,.086*z],[.065,.271,.124*z],.071,.058,9);
    s.block(hip,c.plate,[.035,.373,z*.146],[.161,.179,.124],.246,0,.2*z);
    s.block(hip,c.belly,[.08,.389,z*.197],[.076,.134,.064],.246,0,.2*z);
    s.rod(knee,c.plate,[.065,.272,.085*z],[.065,.272,.182*z],.062,.062,9);
    s.block(knee,c.flesh,[.032,.176,.141*z],[.121,.179,.126],-.36);
    s.block(knee,c.plate,[.073,.176,.141*z],[.093,.165,.14],-.36);
    s.block(knee,c.back,[.089,.179,.201*z],[.049,.135,.022],-.36);
    s.block(knee,c.bone,[.097,.179,.208*z],[.011,.119,.018],-.36);
    s.block(foot,c.flesh,[.046,.055,.157*z],[.242,.119,.144],-.107);
    for(const i of [-1,0,1])s.block(foot,c.plate,[.131,.034,z*.156+i*.046],[.101,.054,.041],-.16);
    const shoulder=s.hinge([0,.739,z*.232],chest),elbow=s.hinge([.028,.523,z*.324],shoulder);
    s.rod(shoulder,c.back,[0,.747,z*.236],[.028,.523,z*.324],.074,.085,9);
    s.block(shoulder,c.plate,[-.017,.783,z*.254],[.279,.146,.204],.152,0,.32*z);
    s.block(shoulder,c.bone,[.008,.849,z*.244],[.178,.044,.166],.152,0,.32*z);
    s.block(shoulder,c.belly,[-.017,.787,z*.336],[.195,.078,.073],.152,0,.32*z);
    for(let i=0;i<4;i++)s.block(shoulder,c.plate,[.022,.565+.04*i,z*(.308-.016*i)],
      [.161,.029,.167],0,0,.36*z);
    s.rod(elbow,c.belly,[.028,.536,z*.324],[.113,.296,z*.354],.088,.071);
    s.block(elbow,c.plate,[.077,.414,z*.352],[.183,.178,.182],.34);
    s.block(elbow,c.back,[.094,.409,z*.42],[.088,.116,.067],.34);
    s.block(elbow,c.bone,[.108,.407,z*.451],[.021,.096,.011],.34);
    for(let i=-1;i<=1;i++){
      const v=.353*z+i*.048;
      s.rod(elbow,c.plate,[.097,.322,v],[.151,.248,v],.026,.018,6);
      s.rod(elbow,c.flesh,[.151,.248,v],[.209,.262,v],.018,.013,6);
    }
    if(z>0){
      const o=s.hinge([.19,.41,.35],elbow);
      for(let i=0;i<3;i++){
        s.block(o,[c.back,c.plate,c.flesh][i],[.218+.023*i,.451,.348],
          [.106,.53-i*.041,.331-i*.044],-.105,.24);
      }
      for(const k of flanks){
        for(const y of [.293,.397,.502,.608]){
          const a=.326-y*.11,d=.348+k*.087;
          const path:Point[]=[[a,y-.032,d-.012*k],[a,y+.022,d-.012*k],[a,y+.022,d+.022*k],[a,y,d+.022*k]];
          for(let i=0;i<3;i++)s.rod(o,c.bone,path[i],path[i+1],.005,.005,4);
        }
      }
      s.block(o,c.plate,[.305,.45,.335],[.039,.271,.084],-.12,.24);
      s.block(o,c.light,[.33,.45,.337],[.012,.079,.079],0,.24,.787);
      s.moves.push(a=>{o.bone.rotation.z=-.823*a.warn+.21*a.strike;});
    }
    s.moves.push(a=>{
      const phase=a.gait+(z>0?PI:0),swing=a.stride*sin(phase)*(1-a.down),step=a.stride*Math.max(0,cos(phase));
      hip.bone.rotation.z=.51*swing+.38*step+.94*a.down;
      knee.bone.rotation.z=-.84*step-1.026*a.down;
      foot.bone.rotation.z=-.48*swing+.5*step;
      shoulder.bone.rotation.z=-.34*swing+(z>0?.73:.51)*a.warn+(z<0?1.52:-.08)*a.strike-.54*a.down;
      elbow.bone.rotation.z=.21*a.warn+.13*a.strike;
    });
  }
  s.moves.push(a=>{
    b.bone.position.y=.5+.011*a.stride*cos(a.gait*2)-.233*a.down;
    chest.bone.rotation.z=.081*a.hurt+.061*a.warn-.219*a.strike-.892*a.down;
    chest.bone.rotation.y=.095*sin(a.gait)*a.stride-.51*a.warn+.436*a.strike;
    visor.bone.rotation.y=-.67*chest.bone.rotation.y+.113*sin(a.clock*1.6)*(1-a.down);
    gem.bone.scale.setScalar((1-a.down)*(.96+.069*sin(a.clock*8)+.22*a.warn)+.002);
  });
  return s.rig(.63,'front');
}
