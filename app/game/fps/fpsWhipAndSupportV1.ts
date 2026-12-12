import type { FpsArsenalVisualV1 } from "./fpsArsenalV1";
import type { FpsHandsFrameV1, FpsHandsLayoutV1, FpsHandsPointV1, FpsHandsPortV1 } from "./fpsHandsV1";
import type { ModularWeaponPart, solveModularWeapon } from "../modularWeapons";

type Camera = FpsHandsLayoutV1["camera"];
type Point = FpsHandsPointV1;
type SourcePoint = (x:number,y:number)=>Point;
type Wrist = { anchor:readonly [number,number,number]; roll:number };
type SolvedPart = ReturnType<typeof solveModularWeapon>[number];

/** The clocks are the host's accepted swing and the existing stabilizer timer.
 * The pose has no inventory, targeting or combat side effects. */
export interface FpsWhipAndSupportPoseV1 {
  id:string;
  phase:"rest"|"windup"|"extend"|"hold"|"return";
  left:Wrist;
  right:Wrist;
  axis:Point;
  length:number;
  base?:Point;
  deployment:number;
  chain?:{phase:number;amplitude:number;depth:number};
}

const unit=(n:number)=>Number.isFinite(n)?Math.min(1,Math.max(0,n)):0;
const ease=(t:number,a:number,b:number)=>{
  const u=unit((t-a)/(b-a));
  return u*u*(3-2*u);
};
const pulse=(t:number,a:number,b:number,c:number)=>ease(t,a,b)*(1-ease(t,b,c));
const normal=(x:number,y:number,z:number):Point=>{
  const length=Math.hypot(x,y,z)||1;
  return {x:x/length,y:y/length,z:z/length};
};
const wrist=(x:number,above:number,z:number,roll:number):Wrist=>({anchor:[x,above,z],roll});

// Keep the socket on the shoulder edge and the open top of these five
// independent support illustrations above the frame, away from either palm.
const supports:Readonly<Record<string,Readonly<{
  span:number; edge:number; drop:number; rest:number; raised:number; duration:number;
}>>>={
  "jungle-articulated-arm":     {span:.38,edge:.020,drop:.33,rest:.02,raised:.18,duration:.46},
  "wolf-articulated-arm":       {span:.37,edge:.025,drop:.35,rest:.05,raised:.29,duration:.31},
  "scar-articulated-arm-avp":   {span:.35,edge:.014,drop:.31,rest:.01,raised:.23,duration:.38},
  "celtic-articulated-arm-avp": {span:.29,edge:.010,drop:.27,rest:.18,raised:.32,duration:.52},
  "chopper-articulated-arm-avp":{span:.32,edge:.016,drop:.29,rest:.14,raised:.34,duration:.41},
};

function supportPose(id:string,camera:Camera,state:FpsHandsFrameV1["stabilizer"]):FpsWhipAndSupportPoseV1 {
  const {span,edge,drop,rest,raised,duration}=supports[id];
  const remaining=state?.modelId===id&&Number.isFinite(state.remainingSeconds)&&state.remainingSeconds>0&&state.remainingSeconds<=8
    ?state.remainingSeconds:0;
  const elapsed=8-remaining,lift=ease(elapsed,0,duration),release=ease(remaining,0,duration);
  const deployment=lift*release,settle=pulse(elapsed,0,duration,duration+.24);
  const {width,height,focal}=camera,s=Math.min(height,.75*width);
  const z=.68-.055*deployment;
  const base={x:((edge+.025*deployment)*s-width*.5)*z/focal,y:(height*.53-(drop-.02*deployment)*s)*z/focal,z};
  return {
    id,phase:!remaining?"rest":lift<1?"extend":release<1?"return":"hold",
    left:wrist(-.36+.055*settle,.14+.045*settle,.82-.06*settle,.12-.11*settle),
    right:wrist(.36-.02*settle,.15+.015*settle,.80,.16),
    base,length:span,deployment,
    axis:{x:rest+(raised-rest)*deployment+.03*settle,y:1,z:.13-.06*deployment},
  };
}

export function fpsWhipAndSupportPoseV1(visual:FpsArsenalVisualV1,frame:FpsHandsFrameV1,camera:Camera):FpsWhipAndSupportPoseV1|null {
  const id=visual.id;
  if(visual.registration.anchor==="articulated-arm"&&Object.hasOwn(supports,id))return supportPose(id,camera,frame.stabilizer);
  const wolf=id==="wolf-chain-whip-avpr",oni=id==="oni-chain-whip-phg",clan=id==="clan-leader-tentacle-neca";
  const coiled=id==="dek-razor-grass-whip-coiled-neca",extended=id==="dek-razor-grass-whip-extended-neca";
  if(!wolf&&!oni&&!clan&&!coiled&&!extended)return null;
  const t=unit(frame.attack),crest=clan?.53:oni?.42:wolf?.46:.49;
  const wind=pulse(t,0,.18,.38),reach=pulse(t,.17,crest,.86),lag=pulse(t,.32,.61,.97),back=pulse(t,.56,.77,1);
  const phase=t===0||t===1?"rest":t<.18?"windup":t<=crest?"extend":"return";
  if(oni||clan){
    // Both are mounted. The free hand withdraws while the left wrist turns.
    // Oni only has a sheathed illustration, so it remains one rigid piece.
    return {
      id,phase,deployment:1,
      left:wrist(-.24-.045*wind+.125*reach,.23+.03*wind+.06*reach-.02*back,.72-.04*wind+.14*reach,.12-.20*wind+.17*lag),
      right:wrist(.36+.05*reach,.14-.035*reach,.82+.04*lag,.16+.08*reach),
      length:clan?.78:.51,
      axis:clan?{x:.86-.14*reach,y:.42+.28*wind-.19*lag,z:.34+.34*reach}
        :{x:.81-.25*reach,y:.53+.23*wind-.29*lag,z:.29+.54*reach},
      ...(clan?{chain:{phase:.17+t,amplitude:.53*lag+.18*wind,depth:.087*lag}}:{}),
    };
  }
  const left=wrist(-.36+.035*wind-.04*reach,.14+.025*wind-.03*reach,.81+.05*reach,.12+.07*wind);
  const right=wrist(.34+.045*wind-.17*reach-.05*back,(extended?.23:.20)+.046*wind+.06*reach-.02*back,
    .73-.05*wind+.165*reach,.12+.19*wind-.12*reach-.08*back);
  if(wolf)return {
    id,phase,left,right,deployment:1,length:.89,
    axis:{x:-.28+.32*wind-.68*lag,y:.88-.55*reach-.31*back,z:.56+.19*reach},
    chain:{phase:.04+1.1*t,amplitude:.50*lag+.23*wind,depth:.12*lag},
  };
  return {
    id,phase,left,right,deployment:1,length:coiled?.34:.47,
    axis:{x:.11+.14*wind+.20*reach+.12*back,y:.97-.23*reach,z:.19+.57*reach},
  };
}

/** Each original master and all its parts share one orthonormal source plane.
 * The two Dek handles point in different directions in their own artwork.
 * Only the extended one is reflected to bring the loop inboard. */
export function fpsWhipAndSupportPlaneV1(pose:FpsWhipAndSupportPoseV1,visual:FpsArsenalVisualV1,camera:Camera,
  left:FpsHandsPortV1,right:FpsHandsPortV1):{sourcePoint:SourcePoint;mirrored:boolean} {
  const mounted=visual.registration.anchor==="wrist-gauntlet";
  const origin=pose.base??(mounted?left.wrist:right.grip),p=visual.pivot,b=visual.bounds;
  const size=pose.length*(mounted?left.fitScale:pose.base?1:right.fitScale)/(pose.base?b.height:Math.max(b.width,b.height));
  const portrait=camera.focal/(camera.focal+.47*Math.max(0,camera.height-camera.width*.75));
  const f=normal(pose.axis.x,pose.axis.y,pose.axis.z*portrait),v=normal(f.y,-f.x,0);
  const mirrored=pose.id==="dek-razor-grass-whip-extended-neca",coiled=pose.id==="dek-razor-grass-whip-coiled-neca";
  const sourcePoint=(x:number,y:number)=>{
    const dx=(x-p.x)*size,dy=(y-p.y)*size;
    const along=pose.base||mirrored?-dy:coiled?-dx:dx;
    const across=pose.base?dx:mirrored?-dx:coiled?-dy:dy;
    return {x:origin.x+f.x*along+v.x*across,y:origin.y+f.y*along+v.y*across,z:origin.z+f.z*along};
  };
  return {sourcePoint,mirrored};
}

/** Bend each link in depth after the native in-plane joints have been solved.
 * Rotate child before parent about their shared, already transformed pivots.
 * This keeps every length and hinge contact exact throughout the return. */
export function fpsChainDepthV1(pose:FpsWhipAndSupportPoseV1,solved:readonly SolvedPart[],sourcePoint:SourcePoint){
  const chain=pose.chain;
  if(!chain?.depth)return null;
  const a=sourcePoint(0,0),b=sourcePoint(0,1),axis=normal(b.x-a.x,b.y-a.y,b.z-a.z);
  const joints=new Map<string,(p:Point)=>Point>();
  const indexById=new Map(solved.map(({part},i)=>[part.id,i]));
  const joint=(part:ModularWeaponPart):((p:Point)=>Point)=>{
    const known=joints.get(part.id);
    if(known)return known;
    const index=indexById.get(part.id)!,matrix=solved[index].masterMatrix,{x,y}=part.pivot;
    const pivot=sourcePoint(matrix.a*x+matrix.c*y+matrix.e,matrix.b*x+matrix.d*y+matrix.f);
    const angle=part.joint.type==="chain"?chain.depth*Math.sin(2*Math.PI*chain.phase-index*.71):0;
    const c=Math.cos(angle),s=Math.sin(angle);
    const parent=part.parentId?joint(solved[indexById.get(part.parentId)!].part):null;
    const rotate=(p:Point):Point=>{
      const x=p.x-pivot.x,y=p.y-pivot.y,z=p.z-pivot.z;
      const d=(axis.x*x+axis.y*y+axis.z*z)*(1-c);
      const q={
        x:pivot.x+x*c+(axis.y*z-axis.z*y)*s+axis.x*d,
        y:pivot.y+y*c+(axis.z*x-axis.x*z)*s+axis.y*d,
        z:pivot.z+z*c+(axis.x*y-axis.y*x)*s+axis.z*d,
      };
      return parent?parent(q):q;
    };
    joints.set(part.id,rotate);
    return rotate;
  };
  return (part:ModularWeaponPart,p:Point)=>joint(part)(p);
}
