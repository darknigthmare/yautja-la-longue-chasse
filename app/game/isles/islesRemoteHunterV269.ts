import type {ModularHunterCanvasFrame} from "../HuntCanvas";
import {solvePredatorLeapRig} from "../hunterLeapPose";
import type {IslesHunterPresentationViewV269} from "./islesHunterPresentationV269";
import type {IslesViewEntityV1} from "./islesSceneV1";
import type {YautjaVocalReceipt} from "../systems/yautjaVocalAudio";
import {YAUTJA_MASK_FLASH_DURATION_V267} from "../biomaskStealthEffectsV267";
import {biomaskOnlineV1, biomaskWornV1} from "../systems/biomaskLifecycleV1";
import {islesBiomaskEntryCanvasStateV1, ISLES_BIOMASK_PIXELS_PER_METRE_V1} from "./islesBiomaskV1";

/** Observer-local presentation. Network cosmetics never grant damage, gear, vision,
 * movement or inventory; the existing transport remains owner of world position. */
export interface IslesRemoteHunterInputV269 {
  id: string;
  state: {x:number;y:number;z:number;facing:number;cloaked:boolean;health?:number};
  presentation: IslesHunterPresentationViewV269 | null;
  nowMs: number;
  seconds: number;
  yaw: number;
  /** Observer's current terrain. A piece left elsewhere has no local billboard. */
  world?: string;
  paused?:boolean;
  vocalReceipt?:YautjaVocalReceipt|null;
  /** V270 start/stop events own the voice; a stale V269 pose must not restart it. */
  vocalManaged?:boolean;
}
/** `flashShown`: the current flash token already reached one built (drawn) frame.
 * `lastNowMs`: observer clock of this peer's previous built frame, or null.
 * `flashFresh`: the view counts as fresh for optics on this frame (see islesRemoteOpticsFreshV269). */
interface EventTimes {session:string;revision:number;flashToken:number|null;flashAt:number;flashShown:boolean;lastNowMs:number|null;flashFresh:boolean;faceSeq:number;faceAt:number|null;deadAtMs:number|null}

/** Guaranteed presentation of a remote mask flash (pure, observer-local).
 * The pulse keeps its source anchor `flashAt` (seconds, observer clock) and
 * lasts YAUTJA_MASK_FLASH_DURATION_V267. At a normal frame rate a frame always
 * lands inside that window and nothing changes. At a very low frame rate
 * (software GPU, overloaded machine) the window can open and close between two
 * built frames, so the cue would never be drawn. When the window overlapped the
 * interval since the previous built frame (`prevS`) and this token was never
 * presented, the pulse is re-anchored once so that this frame samples its peak:
 * the window effectively ends at max(flashAt + duration, first presenting frame).
 * Returns the anchor to present, unchanged when no rescue applies. Inactive
 * optics, invalid anchors and already presented tokens are never rescued. */
export function islesRemoteFlashAnchorV269(input:{flashAt:number;shown:boolean;nowS:number;prevS:number|null;opticsActive:boolean}):number {
  const {flashAt,shown,nowS,opticsActive}=input,duration=YAUTJA_MASK_FLASH_DURATION_V267;
  if(!opticsActive||shown||!Number.isFinite(flashAt)||flashAt<0||!Number.isFinite(nowS)||input.prevS===null||!Number.isFinite(input.prevS))return flashAt;
  const age=nowS-flashAt,prevS=Math.min(nowS,input.prevS);
  return age>=duration&&flashAt+duration>prevS?nowS-duration/2:flashAt;
}
/** Freshness of a remote view for one-shot optical cues (pure).
 * Pose and motion use `fresh` (packet younger than freshMs). An observer that
 * builds a frame only every ~2 s (software GPU) always sees packets older than
 * freshMs, so a flash would be consumed as stale before any draw. A packet
 * received strictly after this peer's previous built frame is new to this observer and
 * stays eligible; a peer that went silent before that frame does not. */
export function islesRemoteOpticsFreshV269(input:{fresh:boolean;receivedAt:number;prevNowMs:number|null}):boolean {
  if(input.fresh)return true;
  return input.prevNowMs!==null&&Number.isFinite(input.prevNowMs)&&Number.isFinite(input.receivedAt)&&input.receivedAt>input.prevNowMs;
}
function renderRemote(input:IslesRemoteHunterInputV269,times:EventTimes|null):IslesViewEntityV1 {
  const {id,state,presentation:view,seconds,yaw}=input;
  const entity:IslesViewEntityV1={id:"remote:"+id,kind:"yautja",x:state.x,y:state.y,z:state.z,facing:state.facing,
    cloaked:state.cloaked,opacity:(state.health??1)>0?1:.3,alive:(state.health??1)>0,deadFor:times?.deadAtMs==null?0:Math.max(0,(input.nowMs-times.deadAtMs)/1000),color:"#8fb0a0"};
  if(!view)return entity;
  const frame=view.frame, fresh=view.fresh&&!!frame, facing=Math.sin(state.facing-yaw)>=0?1:-1;
  const mask=view.biomask?.snapshot, physical=mask?.item?.mask;
  const age=mask?.paused?0:Math.max(0,Math.min(.25,view.ageMs/1000));
  const active=!input.paused&&!mask?.paused&&(state.health??1)>0;
  const output:ModularHunterCanvasFrame={seconds,paused:mask?.paused??input.paused,pose:fresh?frame!.pose:"idle",phase:fresh?frame!.phase+age*(frame!.pose==="run"?1.8:.25):0,
    speed:fresh?frame!.speed*40:0,verticalVelocity:fresh?frame!.verticalVelocity*40:0,facing,
    maskWorn:mask?biomaskWornV1(physical):frame?.maskWorn??!!view.profile.appearance.biomaskId,weaponSlot:frame?.weaponSlot??0,
    ...(mask?{biomaskV1:islesBiomaskEntryCanvasStateV1(mask.item,state,yaw),drawGroundBiomaskV1:false}:{}),
    weaponChargeSeconds:fresh?frame?.weaponChargeSeconds??0:0,weaponHeat:frame?.weaponHeat??0,plasmaHeat:frame?.plasmaHeat??0,
    crossboltLoaded:fresh&&frame?.crossboltLoaded===true,
    aiming:fresh?frame!.aiming:false,aimAngle:frame?.aimAngle??0,bladeExtension:fresh?frame!.bladeExtension:0,
    maskFlashAt:active&&(fresh||!!times?.flashFresh)&&(!mask||biomaskOnlineV1(physical))?times?.flashAt??-100:-100,
    maskFlashNow:input.nowMs/1000,
    faceCue:active&&fresh&&!input.vocalManaged&&view.faceCue&&times?.faceAt!=null?{cue:view.faceCue.cue==="breath"?"idle":view.faceCue.cue,at:times.faceAt}:undefined,
    vocalReceipt:active&&fresh?input.vocalReceipt:undefined,
    faceIntent:{gaze:fresh&&frame?.aiming?{x:Math.cos(frame.aimAngle)*.7,y:Math.sin(frame.aimAngle)*.7,weight:1}:null,
      exertion:fresh?Math.min(1,Math.max(frame!.speed/10,Math.abs(frame!.verticalVelocity)/17.5)):0}};
  if(fresh&&frame?.leap)output.rigFrame=solvePredatorLeapRig({pose:"idle",worldX:64,worldY:70,scale:1,facing,
    verticalVelocity:frame.verticalVelocity*40},{...frame.leap,elapsedSeconds:frame.leap.elapsedSeconds+age,requiresRelease:true});
  entity.hunterKit=view.profile;entity.hunterKitKey=`${id}:${view.session}:${view.revision}`;entity.hunterFrame=output;
  entity.signature={material:"yautja",alive:(state.health??1)>0,deadFor:entity.deadFor,mud:frame?.mud};
  entity.cloakProfile=frame?.cloakProfile;
  // The wire carries the current optical amount, not the sender's game-clock epoch.
  // Sampling from this local origin also remains continuous during room clock sync.
  entity.cloakFromAmount=frame?.cloakAmount??(state.cloaked?1:0);
  entity.cloakChangedAt=seconds-age;
  entity.cloakRupture="manual";
  return entity;
}

/** Facial fallback clips keep a stable simulation anchor. Optics use the source
 * event mapped to the observer's monotonic clock, independently of capped steps. */
export function createIslesRemoteHuntersV269() {
  const events=new Map<string,EventTimes>();
  const entity=(input:IslesRemoteHunterInputV269):IslesViewEntityV1=>{
      const {presentation:view,id,seconds,nowMs}=input;
      let state=events.get(id)??null;
      if(view){
        if(!state||state.session!==view.session||state.revision!==view.revision){
          if(!state&&events.size>=7)return renderRemote({...input,presentation:null},null);
          state={session:view.session,revision:view.revision,flashToken:null,flashAt:-100,flashShown:false,lastNowMs:null,flashFresh:false,faceSeq:0,faceAt:null,deadAtMs:null};events.set(id,state);
        }
        // A second build at the same observer instant keeps that frame's verdict.
        if(state.lastNowMs===null||nowMs!==state.lastNowMs)state.flashFresh=islesRemoteOpticsFreshV269({fresh:view.fresh,receivedAt:view.receivedAt,prevNowMs:state.lastNowMs});
        else state.flashFresh=state.flashFresh||view.fresh;
        const opticsActive=!input.paused&&!view.biomask?.snapshot.paused&&(input.state.health??1)>0&&state.flashFresh&&
          (view.biomask?biomaskOnlineV1(view.biomask.snapshot.item?.mask):!!view.frame?.maskWorn);
        if(view.maskFlashAt!==null&&view.maskFlashAt!==state.flashToken){
          state.flashToken=view.maskFlashAt;state.flashAt=opticsActive?view.maskFlashAt:-100;state.flashShown=false;
        }
        // A token received and expired between two slow frames is still drawn once.
        state.flashAt=islesRemoteFlashAnchorV269({flashAt:state.flashAt,shown:state.flashShown,nowS:nowMs/1000,
          prevS:state.lastNowMs===null?null:state.lastNowMs/1000,opticsActive});
        const flashAge=nowMs/1000-state.flashAt;
        // Consume inactive or expired events permanently, including while paused
        // or unmasked; a later fresh frame cannot restart the same source pulse.
        if(!opticsActive||!Number.isFinite(flashAge)||flashAge<0||flashAge>=YAUTJA_MASK_FLASH_DURATION_V267)state.flashAt=-100;
        else state.flashShown=true;
        const faceActive=!input.paused&&(input.state.health??1)>0&&view.fresh&&!!view.frame;
        if(view.faceCue&&view.faceCue.seq!==state.faceSeq){
          state.faceSeq=view.faceCue.seq;
          state.faceAt=faceActive?seconds-Math.max(0,nowMs/1000-view.faceCue.at):null;
        }
        // The legacy silent face has the same one-shot ownership as optics:
        // an interrupted/expired event stays consumed when the observer returns.
        if(!faceActive||!view.faceCue)state.faceAt=null;
      }
      else if(state)state.faceAt=null;
      if(state)state.deadAtMs=(input.state.health??1)>0?null:state.deadAtMs??nowMs;
      if(state&&Number.isFinite(nowMs))state.lastNowMs=nowMs;
      return renderRemote(input,state);
  };
  return {
    entity,
    /** Read-only scene objects. Recovery commands always stay in the local
     * owner session; remote entities deliberately expose no interaction. */
    entities(input:IslesRemoteHunterInputV269):IslesViewEntityV1[] {
      const hunter=entity(input),view=input.presentation,mask=view?.biomask?.snapshot,item=mask?.item;
      if(!hunter.hunterKit||!view||!mask||!item?.mask.ground||item.mask.location!=="ground"||
        item.world!==(input.world??mask.world)||item.elevation===null)return [hunter];
      const point={x:item.mask.ground.x/ISLES_BIOMASK_PIXELS_PER_METRE_V1,y:item.elevation,z:item.mask.ground.y/ISLES_BIOMASK_PIXELS_PER_METRE_V1};
      const ground:IslesViewEntityV1={id:`remote-biomask:${input.id}`,kind:"biomask",...point,facing:0,
        biomaskOwnerId:hunter.id,hunterKit:view.profile,hunterKitKey:hunter.hunterKitKey,
        ...(item.mask.groundMotionV6?{biomaskMotionV6:{...item.mask.groundMotionV6}}:{}),
        signature:{material:"metal",heat:.08,electrical:0,predtech:0},
        hunterFrame:{seconds:input.seconds,paused:mask.paused,pose:"idle",facing:1,maskWorn:false,biomaskObjectOnlyV1:true,
          biomaskV1:islesBiomaskEntryCanvasStateV1(item,point,input.yaw,true)}};
      return [hunter,ground];
    },
    retain(ids:Iterable<string>){const keep=new Set(ids);for(const id of events.keys())if(!keep.has(id))events.delete(id);},
    clear(){events.clear();},
    size(){return events.size;},
  };
}
