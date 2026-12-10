'use client';

/* eslint-disable @next/next/no-img-element -- unchanged native source and measured support */
import {useState,type CSSProperties,type ReactNode} from 'react';
import {homeworldNpcKeyV84} from './systems/homeworldNpcVariantsV84';
import {homeworldClanNpcSourceV115} from './systems/homeworldClanCastingV115';
import {homeworldIdleBreathV1} from './homeworldRigMotionV1';

/** An explicit stationary casting binds one civic host to its own clan.
 * Source drawings retain their original pose and orientation. The measured
 * body height sets scale; weapon bounds do not move or resize the actor.
 * The owning scene controls visibility and only requests its current host. */
export default function HomeworldClanNpcSpriteV115({
 npcId,regionId,facing=1,height,moving=false,preserveNativeMotion=false,style,children,seconds,reducedMotion=false,
}:{
 npcId:string;regionId:string;facing?:-1|1;height?:number;moving?:boolean;
 preserveNativeMotion?:boolean;style?:CSSProperties;children?:ReactNode;seconds?:number;reducedMotion?:boolean;
}){
 const [failedSource,setFailedSource]=useState<string|null>(null);
 const key=homeworldNpcKeyV84(npcId,regionId),source=homeworldClanNpcSourceV115(key,regionId);
 if(moving||preserveNativeMotion||!source||source.src===failedSource)return <>{children}</>;
 const bodyHeight=height??source.heightWorld,scale=bodyHeight/source.bodyHeightPixels;
 if(!Number.isFinite(scale)||scale<=0)return <>{children}</>;
 return <img
  data-homeworld-clan-npc-v115={source.id}
  data-homeworld-npc-identity-v115={key}
  data-homeworld-npc-clan-v115={source.clanId}
  data-homeworld-npc-role-v115={source.role}
  data-native-source={source.src}
  data-native-sha256={source.sha256}
  data-native-clip="idle" data-native-frame="0"
  data-idle-motion-v251={seconds === undefined ? undefined : "single-drawing-breath"}
  data-native-animation-status={source.motionStatus}
  data-native-facing={source.nativeFacing}
  data-display-facing={source.nativeFacing}
  data-requested-facing={facing}
  data-actor-moving={false}
  data-native-body-height-v115={source.bodyHeightPixels}
  data-native-sole-y-v115={source.soleY}
  src={source.src} alt="" aria-hidden="true" draggable={false}
  width={source.sourceWidth} height={source.sourceHeight} decoding="async"
  onError={()=>setFailedSource(source.src)}
  style={{
   position:'absolute',maxWidth:'none',pointerEvents:'none',userSelect:'none',
   left:-source.pivot.x*scale,top:-source.pivot.y*scale,
   width:source.sourceWidth*scale,height:source.sourceHeight*scale,
   transform:seconds === undefined ? undefined : `scaleY(${homeworldIdleBreathV1(seconds,key,reducedMotion)})`,
   transformOrigin:seconds === undefined ? undefined : `${source.pivot.x*scale}px ${source.pivot.y*scale}px`,
   ...style,
  }}
 />;
}
