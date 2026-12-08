import { GameSceneAudio, type SceneAudioOwner, type SceneAudioSound } from "./sceneAudio.ts";
export type YautjaVocalCue = "click" | "growl" | "roar" | "pain" | "breath";
export interface YautjaVocalReceipt {
  cue:YautjaVocalCue;startedAt:number;duration:number;source:"synth"|"recording";
  /** Audio-clock seconds; null after stop, pre-emption, pause or disposal. */
  time:()=>number|null;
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
    tones:[0,.16,.37,.67].map((delay,i)=>({frequency:(185+i*26)*pitch,endFrequency:(125+i*12)*pitch,delay,duration:.10+(i%2)*.025,gain:.05*gain,type:"triangle" as const,filterFrequency:cutoff})),
    noises:[0,.16,.37,.67].map((delay,i)=>({delay,duration:.073,gain:.055*gain,filterType:"bandpass" as const,filterFrequency:Math.min(cutoff,1450+i*190),endFilterFrequency:620})),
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
  private readonly vocalOwner:SceneAudioOwner;
  private token=0;
  private active:{cue:YautjaVocalCue;until:number;token:number}|null=null;
  private last=new Map<YautjaVocalCue,number>();
  private variant=0;
  private dead=false;
  constructor(owner:SceneAudioOwner){super(owner);this.vocalOwner=owner;}
  cue(cue:YautjaVocalCue,options:{maskClosed?:boolean;variant?:number}={}):YautjaVocalReceipt|null {
    if(this.dead)return null;
    const graph=this.vocalOwner.graph();if(!graph)return null;
    const now=graph.context.currentTime,preset=YAUTJA_VOCAL_PRESETS[cue];
    if(this.active&&this.active.until>now&&YAUTJA_VOCAL_PRESETS[this.active.cue].priority>preset.priority)return null;
    const last=this.last.get(cue);if(last!==undefined&&now-last<preset.cooldown)return null;
    super.stop();const token=++this.token;
    const take=((Math.trunc(options.variant??this.variant++)%3)+3)%3;
    const candidates=YAUTJA_VOCAL_RECORDING_SLOTS[cue];
    let source:"synth"|"recording"="synth",duration:number=preset.duration,played=false;
    for(let i=0;i<candidates.length;i++){
      const id=candidates[(take+i)%candidates.length],buffer=this.vocalOwner.sample?.(id);
      if(!buffer||buffer.duration<=0)continue;
      played=this.playRecorded(id,{gain:options.maskClosed?.84:1,pan:0,lowpassHz:options.maskClosed?1050:12000,preserveEnvelope:true});
      if(played){source="recording";duration=buffer.duration;break;}
    }
    if(!played)played=this.play(yautjaVocalSynthesis(cue,options.maskClosed,take));
    if(!played)return null;
    this.last.set(cue,now);this.active={cue,until:now+duration,token};
    return {cue,startedAt:now,duration,source,time:()=>this.dead||this.token!==token||!this.active?null:Math.max(0,graph.context.currentTime-now)};
  }
  override stop():void{super.stop();this.token+=1;this.active=null;this.last.clear();}
  override dispose():void{if(this.dead)return;this.dead=true;super.dispose();}
}
export type YautjaVocalFactory = () => YautjaVocalAudio | null;
