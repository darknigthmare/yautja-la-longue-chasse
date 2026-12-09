import {YautjaVocalAudio} from '../../app/game/systems/yautjaVocalAudio';
import {GameSceneAudio} from '../../app/game/systems/sceneAudio';

const rate=24000;
function rig(duration=1.2) {
  const context=new OfflineAudioContext(2,Math.ceil(duration*rate),rate),effects=context.createGain();effects.connect(context.destination);
  const samples=new Map<string,AudioBuffer>();let enabled=true;
  const owner={graph:()=>enabled?{context:context as unknown as AudioContext,effects}:null,sample:(id:string)=>samples.get(id)??null,unlock:async()=>{enabled=true;}};
  return{context,effects,owner,samples,setEnabled(value:boolean){enabled=value;}};
}
function rms(buffer:AudioBuffer,channel:number,from:number,to:number){const samples=buffer.getChannelData(channel);let sum=0;const start=Math.round(from*rate),end=Math.min(samples.length,Math.round(to*rate));for(let i=start;i<end;i++)sum+=samples[i]*samples[i];return Math.sqrt(sum/Math.max(1,end-start));}
function sample(context:OfflineAudioContext){const buffer=context.createBuffer(1,rate,rate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.sin(i/rate*2*Math.PI*440)*(.12+.6*i/data.length);return buffer;}
function wav(buffer:AudioBuffer){const bytes=new Uint8Array(44+buffer.length*4),v=new DataView(bytes.buffer);const text=(at:number,t:string)=>{for(let i=0;i<t.length;i++)v.setUint8(at+i,t.charCodeAt(i));};text(0,'RIFF');v.setUint32(4,bytes.length-8,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,bytes.length-44,true);for(let i=0;i<buffer.length;i++)for(let c=0;c<2;c++)v.setInt16(44+(i*2+c)*2,Math.round(Math.max(-1,Math.min(1,buffer.getChannelData(c)[i]))*32767),true);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}

const qa={
  async spatial(){
    const records=[];
    for(const pan of [-1,0,1]){
      const r=rig(),voice=new YautjaVocalAudio(r.owner);r.samples.set('yautja-growl-01',sample(r.context));
      const receipt=voice.cue('growl',{variant:0,gain:.5,pan});const buffer=await r.context.startRendering();
      records.push({pan,left:rms(buffer,0,.1,.4),right:rms(buffer,1,.1,.4),source:receipt?.source,expired:receipt?.time()===null});voice.dispose();
    }
    return records;
  },
  async move(){
    const r=rig(),voice=new YautjaVocalAudio(r.owner);r.samples.set('yautja-growl-01',sample(r.context));
    voice.cue('growl',{gain:.8,pan:-1,variant:0});
    const suspended=r.context.suspend(.25),rendered=r.context.startRendering();await suspended;
    voice.setSpatial(.2,1);await r.context.resume();const buffer=await rendered;
    const result={before:[rms(buffer,0,.1,.2),rms(buffer,1,.1,.2)],after:[rms(buffer,0,.4,.5),rms(buffer,1,.4,.5)]};voice.dispose();return result;
  },
  async offset(){
    const results=[];
    for(const offsetSeconds of [0,.25]){
      const r=rig(),voice=new YautjaVocalAudio(r.owner);r.samples.set('yautja-growl-02',sample(r.context));
      const receipt=voice.cue('growl',{variant:1,offsetSeconds});const initial=receipt?.time(),buffer=await r.context.startRendering();
      results.push({offsetSeconds,initial,duration:receipt?.duration,variant:receipt?.variant,source:receipt?.source,
        aligned:rms(buffer,0,.35-offsetSeconds,.55-offsetSeconds),tail:rms(buffer,0,1-offsetSeconds+.05,1.15),expired:receipt?.time()===null});voice.dispose();
    }
    return results;
  },
  async noReplay(){
    const r=rig(),voice=new GameSceneAudio(r.owner);r.setEnabled(false);const accepted=voice.play({tones:[{frequency:400,duration:.3}]});
    voice.unlock();await Promise.resolve();const buffer=await r.context.startRendering();voice.dispose();return{accepted,left:rms(buffer,0,0,1),right:rms(buffer,1,0,1)};
  },
  async synthesis(){
    const r=rig(2),voice=new YautjaVocalAudio(r.owner);const receipt=voice.cue('growl',{variant:1,gain:.65,pan:-.75,offsetSeconds:.1});
    const initial=receipt?.time(),suspended=r.context.suspend(.55),rendered=r.context.startRendering();await suspended;voice.setSpatial(.3,.75);await r.context.resume();
    const buffer=await rendered;const result={source:receipt?.source,initial,duration:receipt?.duration,expired:receipt?.time()===null,
      left:rms(buffer,0,.02,.4),right:rms(buffer,1,.02,.4),wave:wav(buffer)};voice.dispose();return result;
  }
};
(window as unknown as {yautjaAudioQA:typeof qa}).yautjaAudioQA=qa;
