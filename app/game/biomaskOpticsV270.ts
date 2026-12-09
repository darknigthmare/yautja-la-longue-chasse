import { YAUTJA_MASK_FLASH_DURATION_V267, yautjaMaskFlashV267, yautjaMaskHasLensesV267 } from "./biomaskStealthEffectsV267.ts";

export type YautjaMaskFlashCauseV270="manual"|"activation"|"scan"|"weapon";
export interface YautjaMaskFlashEventV270 {readonly maskId:string;readonly at:number;readonly cause:YautjaMaskFlashCauseV270}
export interface YautjaMaskOpticsV270 {
  /** Bind before requesting a flash; binding alone never creates an activation event. */
  bind(input:{maskId:string|null|undefined;worn:boolean;now:number}):void;
  flash(input:{now:number;cause:YautjaMaskFlashCauseV270;automatic?:boolean}):boolean;
  /** Source events keep their local presentation anchor. Tokens must retain a stable `at`. */
  adopt(input:{token:string|number;at:number;now:number;cause?:YautjaMaskFlashCauseV270}):boolean;
  sample(input:Omit<Parameters<typeof yautjaMaskFlashV267>[0],"maskId"|"firedAt">):number;
  /** Cancel the pulse without resetting the actor cooldown or remote-event watermark. */
  clear():void;
  readonly event:YautjaMaskFlashEventV270|null;
  readonly firedAt:number|null;
}
export const YAUTJA_MASK_FLASH_COOLDOWN_V270=.18;

/** Transient per-actor optics: events belong to one worn mask and one local timeline. */
export function createYautjaMaskOpticsV270():YautjaMaskOpticsV270 {
  let maskId:string|null=null,worn=false,lastNow:number|undefined,lastFlashAt:number|undefined,event:YautjaMaskFlashEventV270|null=null;
  let lastAdoptToken:string|number|undefined,newestAdoptAt:number|undefined;
  const clear=()=>{event=null;};
  const resetClock=()=>{clear();lastFlashAt=undefined;};
  const advance=(now:number)=>{
    if(!Number.isFinite(now)||now<0){resetClock();lastNow=undefined;return false;}
    if(lastNow!==undefined&&now<lastNow)resetClock();
    lastNow=now;
    if(event&&now-event.at>=YAUTJA_MASK_FLASH_DURATION_V267)event=null;
    return true;
  };
  return {
    bind(input){
      const nextId=typeof input.maskId==="string"?input.maskId:null;
      if(nextId!==maskId||input.worn!==worn)clear();
      maskId=nextId;worn=input.worn;advance(input.now);
      if(!worn||!yautjaMaskHasLensesV267(maskId))clear();
    },
    flash(input){
      if(!advance(input.now)||!worn||!yautjaMaskHasLensesV267(maskId)||
        (input.cause!=="manual"&&input.automatic===false)||
        (lastFlashAt!==undefined&&input.now-lastFlashAt<YAUTJA_MASK_FLASH_COOLDOWN_V270))return false;
      event=Object.freeze({maskId:maskId!,at:input.now,cause:input.cause});lastFlashAt=input.now;return true;
    },
    adopt(input){
      const validClock=advance(input.now);
      if(input.token===lastAdoptToken)return false;
      lastAdoptToken=input.token;
      const validAnchor=Number.isFinite(input.at)&&input.at>=0;
      const newer=validAnchor&&(newestAdoptAt===undefined||input.at>newestAdoptAt);
      // Remember rejected events too: absence, pause and later snapshots cannot replay them.
      if(validAnchor)newestAdoptAt=Math.max(newestAdoptAt??input.at,input.at);
      if(!validClock||!newer||!worn||!yautjaMaskHasLensesV267(maskId))return false;
      const age=input.now-input.at;
      if(age<0||age>=YAUTJA_MASK_FLASH_DURATION_V267)return false;
      event=Object.freeze({maskId:maskId!,at:input.at,cause:input.cause??"manual"});lastFlashAt=input.at;return true;
    },
    sample(input){
      if(!advance(input.now)||!worn)return 0;
      if(input.automatic===false&&event?.cause!=="manual")clear();
      return yautjaMaskFlashV267({...input,maskId,firedAt:event?.at});
    },
    clear,
    get event(){return event;},
    get firedAt(){return event?.at??null;},
  };
}
