import { GameSceneAudio, type SceneAudioOwner, type SceneAudioSound } from "./sceneAudio.ts";
import { YAUTJA_SYNTH_CLICK_ACCENTS_V285 } from "./yautjaVocalTimingV285.ts";
export type YautjaVocalCue = "click" | "growl" | "roar" | "pain" | "breath";
type VocalOwner = SceneAudioOwner & { sampleHash?: (id: string) => string | undefined };
// Only these offline renders were authored against the shared V285 accents.
// A different recording in the same slot retains the generic facial curve.
const timedClicks = new Set([
  "f874d82413fb827cfcb9b84498378c6efae90198b7eba71dd15c054f761946f6",
  "abd39b5ce7b7dba424acf91192997449a84560e9dc313f3052c949d91d588d7f",
  "bc42dcd5a722f1484929a1772adf1bdf1d56371169010915752b03fb54fac6b9",
  "e1892f8876fa4a9322ed8ecaaf230823b29441ab0e3794f99516965a9ddabd55",
]);
export interface YautjaVocalReceipt {
  clickTiming?: "v285";
  cue:YautjaVocalCue;startedAt:number;duration:number;source:"synth"|"recording";
  /** Selected take, not a random seed that another actor may change. */
  variant?:number;
  /** Audio-clock seconds; null after stop, pre-emption, pause or disposal. */
  time:()=>number|null;
}
export interface YautjaVocalOptions {
  maskClosed?:boolean;variant?:number;gain?:number;pan?:number;offsetSeconds?:number;
  /** Optional world obstruction; null bypasses it without changing authored mask or vocal layers. */
  lowpassHz?:number|null;
}
export const YAUTJA_VOCAL_PRESETS = {
  click:{duration:1.1,priority:1,cooldown:.3},growl:{duration:1.6,priority:2,cooldown:.5},
  roar:{duration:2.1,priority:3,cooldown:.75},pain:{duration:.75,priority:4,cooldown:.24},breath:{duration:1.4,priority:0,cooldown:1.5},
} as const;
/** Optional slots, intentionally no URLs. Only an actually loaded project recording can be selected. */
export const YAUTJA_VOCAL_RECORDING_SLOTS = Object.fromEntries((Object.keys(YAUTJA_VOCAL_PRESETS) as YautjaVocalCue[]).map(cue=>[cue,[1,2,3].map(n=>`yautja-${cue}-${String(n).padStart(2,"0")}`)])) as Record<YautjaVocalCue,string[]>;

/** Original layered synthesis for audition, never represented as a film voice recording. */
export function yautjaVocalSynthesis(cue:YautjaVocalCue,maskClosed=false,variant=0):SceneAudioSound {
  const pitch=1+(((Math.trunc(variant)%3)+3)%3-1)*.045;
  const cutoff=maskClosed?1050:3400,gain=maskClosed?.84:1;
  if(cue==="click")return{
    tones:YAUTJA_SYNTH_CLICK_ACCENTS_V285.map(({delay,toneDuration},i)=>({frequency:(185+i*26)*pitch,endFrequency:(125+i*12)*pitch,delay,duration:toneDuration,gain:.05*gain,type:"triangle" as const,filterFrequency:cutoff})),
    noises:YAUTJA_SYNTH_CLICK_ACCENTS_V285.map(({delay,noiseDuration},i)=>({delay,duration:noiseDuration,gain:.055*gain,filterType:"bandpass" as const,filterFrequency:Math.min(cutoff,1450+i*190),endFilterFrequency:620})),
  };
  if(cue==="breath")return{noises:[{duration:1.32,gain:.032*gain,filterType:"bandpass",filterFrequency:maskClosed?430:750,endFilterFrequency:310}],tones:[{frequency:69*pitch,endFrequency:61*pitch,duration:.95,gain:.012*gain,type:"sine",filterFrequency:400}]};
  const roar=cue==="roar",pain=cue==="pain",duration=YAUTJA_VOCAL_PRESETS[cue].duration-.09;
  const fundamental=(roar?74:pain?143:91)*pitch;
  return{
    tones:[
      {frequency:fundamental,endFrequency:fundamental*(pain?.55:.66),duration,gain:(roar?.12:.082)*gain,type:"sawtooth",filterFrequency:Math.min(cutoff,roar?1450:880)},
      {frequency:fundamental*1.52,endFrequency:fundamental*.95,delay:.025,duration:duration*.91,gain:.046*gain,type:"triangle",filterFrequency:Math.min(cutoff,1700)},
      {frequency:fundamental*.49,endFrequency:fundamental*.39,delay:.04,duration:duration*.94,gain:.026*gain,type:"sine",filterFrequency:340},
      {frequency:fundamental*3.1,endFrequency:fundamental*1.7,delay:duration*.12,duration:duration*.55,gain:.016*gain,type:"triangle",filterFrequency:cutoff},
    ],
    noises:[{duration:duration*.97,gain:(roar?.085:.052)*gain,filterType:"bandpass",filterFrequency:Math.min(cutoff,pain?1500:1150),endFilterFrequency:430},
      {delay:duration*.18,duration:duration*.6,gain:.028*gain,filterType:"lowpass",filterFrequency:maskClosed?450:720,endFilterFrequency:180}],
  };
}

/** The GameAudio bus owns this channel and its lifetime. No extra AudioContext or delayed one-shot. */
export class YautjaVocalAudio extends GameSceneAudio {
  private readonly vocalOwner:VocalOwner;
  private token=0;
  private active:{cue:YautjaVocalCue;until:number;token:number}|null=null;
  private last=new Map<YautjaVocalCue,number>();
  private variant=0;
  private dead=false;
  private maskClosed=false;
  constructor(owner:VocalOwner){super(owner);this.vocalOwner=owner;}
  /** Equipment follows the current actor, without requesting another voice or
   * replacing the receipt that owns its facial animation. Open Feral masks use false. */
  setMaskClosed(closed:boolean):void {
    if(this.dead||this.maskClosed===closed)return;
    this.maskClosed=closed;
    this.setVoiceFilter(closed?.84:1,closed?1050:null);
  }
  cue(cue:YautjaVocalCue,options:YautjaVocalOptions={}):YautjaVocalReceipt|null {
    if(this.dead||!Object.hasOwn(YAUTJA_VOCAL_PRESETS,cue))return null;
    const offset=options.offsetSeconds??0;
    if(!Number.isFinite(offset)||offset<0)return null;
    const graph=this.vocalOwner.graph();if(!graph)return null;
    const context=graph.context,now=context.currentTime,preset=YAUTJA_VOCAL_PRESETS[cue];
    if(!Number.isFinite(now)||now<0)return null;
    if(this.active&&!this.isPlaying())this.active=null;
    if(this.active&&this.active.until>now&&YAUTJA_VOCAL_PRESETS[this.active.cue].priority>preset.priority)return null;
    const last=this.last.get(cue);if(last!==undefined&&now-last<preset.cooldown)return null;
    const rawTake=options.variant??this.variant++;
    const take=Number.isFinite(rawTake)?((Math.trunc(rawTake)%3)+3)%3:0;
    const candidates=YAUTJA_VOCAL_RECORDING_SLOTS[cue];
    let selected:{id:string;duration:number;variant:number}|null=null;
    for(let i=0;i<candidates.length;i++){
      const id=candidates[(take+i)%candidates.length],buffer=this.vocalOwner.sample?.(id);
      if(!buffer||!Number.isFinite(buffer.duration)||buffer.duration<=0)continue;
      selected={id,duration:buffer.duration,variant:(take+i)%candidates.length};break;
    }
    // Prefer a numbered take, then the common cue while its variants stream in.
    if(!selected){
      const id="yautja-"+cue,buffer=this.vocalOwner.sample?.(id);
      if(buffer && Number.isFinite(buffer.duration) && buffer.duration>0)
        selected={id,duration:buffer.duration,variant:take};
    }
    if(offset>=(selected?.duration??preset.duration))return null;
    if(options.maskClosed!==undefined)this.setMaskClosed(options.maskClosed);
    super.stop();const token=++this.token;
    if(options.gain!==undefined||options.pan!==undefined||options.lowpassHz!==undefined)
      this.setSpatial(options.gain??1,options.pan??0,options.lowpassHz);
    let source:"synth"|"recording"="synth",duration:number=preset.duration,played=false,variant=take;
    if(selected){
      played=this.playRecorded(selected.id,{gain:1,pan:0,lowpassHz:12000,preserveEnvelope:true,offsetSeconds:offset});
      if(played){source="recording";duration=selected.duration;variant=selected.variant;}
    }
    // Keep source articulation intact; the live mask filters the owned output.
    if(!played)played=this.play(yautjaVocalSynthesis(cue,false,take),{offsetSeconds:offset});
    if(!played)return null;
    this.last.set(cue,now);this.active={cue,until:now+duration-offset,token};
    let expired=false,lastAge=offset;
    const timed = cue === "click" && source === "recording" && selected &&
      timedClicks.has(this.vocalOwner.sampleHash?.(selected.id) ?? "");
    return {cue,startedAt:now-offset,duration,source,variant,...(timed ? {clickTiming: "v285" as const} : {}),time:()=>{
      const age=context.currentTime-now+offset;
      if(expired||this.dead||this.token!==token||!this.active||!this.isPlaying()||this.vocalOwner.graph()?.context!==context||
        !Number.isFinite(age)||age<lastAge||age>=duration){expired=true;return null;}
      lastAge=age;return age;
    }};
  }
  override stop():void{super.stop();this.token+=1;this.active=null;this.last.clear();}
  override dispose():void{if(this.dead)return;this.dead=true;super.dispose();}
}
export type YautjaVocalFactory = () => YautjaVocalAudio | null;
