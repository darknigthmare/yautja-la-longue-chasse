#!/usr/bin/env node
/** Deterministic production-client observation, not a browser or network-speed proof. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,relative,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'production/continuity-20261208-v272/vocal-onset-diagnostic');
const hashes={},sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const compiled=await build({absWorkingDir:root,stdin:{contents:'export * from "./app/game/isles/islesHunterPresentationV269"; export * from "./app/game/isles/islesRealtimeV1";',resolveDir:root,loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',
  plugins:[{name:'capture-sources',setup(b){b.onLoad({filter:/\.(?:ts|json)$/},async args=>{if(!args.path.startsWith(root)||args.path.includes('node_modules'))return;const bytes=await readFile(args.path);hashes[relative(root,args.path)]=sha(bytes);return{contents:bytes,loader:extname(args.path).slice(1)};});}}]});
for(const path of ['scripts/diagnose-isles-vocal-onset-v272.mjs','app/game/IslesModeV1.tsx'])hashes[path]=sha(await readFile(resolve(root,path)));
const M=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
function hub(){const sockets=[],presence=new Map();const deliver=(socket,frame)=>socket.onmessage?.({data:JSON.stringify(frame)});
  return{open(){const s={readyState:1,topic:null,key:null,sent:[],onopen:null,onmessage:null,onclose:null,onerror:null,
    send(raw){const f=JSON.parse(raw);this.sent.push(f);if(f.event==='phx_join'){this.topic=f.topic;this.key=f.payload.config.presence.key;deliver(this,{topic:f.topic,event:'phx_reply',ref:f.ref,payload:{status:'ok'}});}
      else if(f.event==='presence'){presence.set(this.key,{metas:[f.payload.payload]});deliver(this,{topic:this.topic,event:'presence_state',payload:Object.fromEntries(presence)});for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'presence_diff',payload:{joins:{[this.key]:presence.get(this.key)},leaves:{}}});}
      else if(f.event==='broadcast')for(const other of sockets)if(other!==this&&other.topic===this.topic&&other.readyState===1)deliver(other,{topic:this.topic,event:'broadcast',payload:f.payload});},
    close(){this.readyState=3;presence.delete(this.key);this.onclose?.();}};sockets.push(s);queueMicrotask(()=>s.onopen?.());return s;},sockets};}
const appearance={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'skull-spine',laserColorId:'crimson'};
const profile=M.buildIslesHunterAppearanceV269({appearance,loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});assert.ok(profile);
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const voice={action:'start',cue:'growl',variant:0,duration:1.6,maskClosed:true};
const clocks={a:10000,b:2000},h=hub(),clients=[];
const make=id=>{const client=M.createIslesRealtimeClientV1({projectUrl:'https://example.supabase.co',publishableKey:'diagnostic',code:'K7M2QX',id,name:id,clock:()=>clocks[id],open:()=>h.open(),setInterval:()=>0,clearInterval:()=>{}});clients.push(client);return client;};
const report={schema:1,createdAt:new Date().toISOString(),scope:'Actual Realtime clients and production presentation/vocal stores over a deterministic in-memory transport, with different monotonic clock origins. Not actual network latency, Web Audio or browser rendering.',sourceSha256:hashes,observations:[]};
try{
  const a=make('a'),b=make('b');await new Promise(resolve=>setTimeout(resolve,0));
  assert.ok(a.sendAppearance(profile));assert.ok(a.sendPresentation(frame));
  clocks.a+=900;clocks.b+=900;
  const oldPose=b.presentation('a');assert.equal(oldPose.ageMs,900);assert.equal(oldPose.fresh,false);
  const sent=a.sendVocal(voice),missed=b.vocal('a');assert.equal(sent,true);assert.equal(missed.voice,null);
  assert.ok(a.sendPresentation(frame));const afterPose=b.vocal('a');assert.equal(b.presentation('a').fresh,true);assert.equal(afterPose.voice,null);
  report.observations.push({name:'fresh voice before the due pose is consumed on a stale presentation and cannot be revived by the later pose',sourceNow:clocks.a,observerNow:clocks.b,oldPoseAgeMs:oldPose.ageMs,eventSent:sent,voiceAfterSend:missed,voiceAfterPose:afterPose});
  clocks.a+=900;clocks.b+=900;
  const refreshed=a.sendPresentation(frame);assert.equal(refreshed,true);assert.equal(a.sendVocal(voice),true);
  const admitted=b.vocal('a');assert.ok(admitted.voice);assert.equal(admitted.voice.startedAt,3.8);
  report.observations.push({name:'control: refresh a due real pose before the new actual vocal event',poseSent:refreshed,poseAgeMs:b.presentation('a').ageMs,voice:admitted});
  clocks.a+=10;clocks.b+=10;
  assert.equal(a.sendPresentation(frame),false,'the existing 75ms pose cadence still applies');assert.ok(a.sendVocal(voice));assert.ok(b.vocal('a').voice);
  report.observations.push({name:'control: a recent paced pose remains sufficient, without bypassing the transport cadence',poseSendAccepted:false,poseAgeMs:b.presentation('a').ageMs,voice:b.vocal('a')});
  clocks.a+=900;clocks.b+=900;
  assert.equal(a.sendVocal({action:'stop'}),true);assert.equal(b.vocal('a').voice,null);
  report.observations.push({name:'stop remains immediate even when the last pose is stale',poseAgeMs:b.presentation('a').ageMs,voice:b.vocal('a')});
  report.status='OBSERVED';
}catch(error){report.status='FAIL';report.error=String(error.stack??error);process.exitCode=1;}
finally{for(const client of clients)client.close();report.changedDuringRun=[];for(const [path,hash]of Object.entries(hashes))if(sha(await readFile(resolve(root,path)))!==hash)report.changedDuringRun.push(path);assert.deepEqual(report.changedDuringRun,[]);await mkdir(out,{recursive:true});await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({status:report.status,observations:report.observations,sourceCount:Object.keys(hashes).length,output:out},null,2));
