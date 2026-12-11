import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const require=createRequire(process.cwd()+'/package.json');
const {build,stop}=require('esbuild');
const old=execFileSync('git',['show','HEAD:app/game/isles/islesRemoteAudioV270.ts'],{encoding:'utf8'});
const bundled=await build({stdin:{contents:`export * from './app/game/isles/islesRemoteAudioV270';`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',plugins:[{name:'existing-source',setup(b){
  b.onLoad({filter:/islesRemoteAudioV270\.ts$/},()=>({contents:old,loader:'ts'}));}}]});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));stop();
let now=1000,blocked=false;
const values=[];
const audio=m.createIslesRemoteAudioV270({nowMs:()=>now,occlusion:()=>({gain:blocked?.32:1,lowpassHz:blocked?1100:null}),
 createChannel:()=>({cue(cue,options){values.push({...options});return{cue,source:'synth',duration:2.1,startedAt:1.1,time:()=>now/1000-1.1};},
  setSpatial(gain,pan,lowpassHz){values.push({gain,pan,lowpassHz});},stop(){},dispose(){}})});
const peer={id:'peer',state:{x:9,y:0,z:3,health:100},presentation:{session:'baseline-native-peer',revision:1,frame:{maskWorn:true},ageMs:0,fresh:true},
 vocal:{session:'baseline-native-peer',revision:1,seq:0,voice:null}};
const update=()=>audio.update({nowMs:now,listener:{x:1,y:0,z:3,yaw:0},peers:[peer]});
update();now=1100;peer.vocal={...peer.vocal,seq:1,voice:{seq:1,cue:'roar',duration:2.1,variant:0,maskClosed:true,startedAt:1.1}};update();
const clear=values.at(-1);blocked=true;now=1200;update();const wall=values.at(-1);
console.log(JSON.stringify({sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),clear,wall,
 observed:'Existing dispatcher ignores world obstruction; gain is unchanged and no lowpass reaches the channel.'},null,2));
assert.ok(wall.gain<clear.gain,'a wall should attenuate the existing voice');
