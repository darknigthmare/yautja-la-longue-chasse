/** Read-only reproduction of queued pose ingestion; no application mutation. */
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=await build({stdin:{contents:'export * from "./app/game/isles/islesHunterPresentationV269";export * from "./app/game/isles/islesVocalProtocolV270";',resolveDir:root,loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent'});
const M=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const appearance={presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',skinId:'ochre-mottle',biomaskId:'jungle',dreadStyleId:'classic',dreadTintId:'obsidian',armorStyleId:'classic',armorTintId:'bronze',trophyAdornmentId:'skull-spine',laserColorId:'crimson'};
const profile=M.buildIslesHunterAppearanceV269({appearance,loadout:{armorId:'hunter',weaponIds:['wristblades','plasma-caster'],gearIds:['audio-decoy','motion-sensor']},gauntletVariantId:'jungle-hunter'});assert.ok(profile);
const session='burst-proof-v271',members=[{id:'a',presentationSession:session}];
const poses=M.createIslesPresentationStoreV269(),vocals=M.createIslesVocalStoreV270(id=>poses.clock(id));poses.sync(members);vocals.sync(members);
assert.equal(poses.appearance('a',{v:1,session,revision:1,profile},0),true);
const frame={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:true,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakProfile:'classic-1987',cloakAmount:0};
const pose=(seq,t)=>({v:1,session,revision:1,seq,t,frame});
const voice=(seq,t)=>({v:1,session,revision:1,seq,t,action:'start',cue:'roar',variant:1,duration:2.1,maskClosed:true});
assert.equal(poses.presentation('a',pose(1,0),0),true);
const olderAccepted=poses.presentation('a',pose(2,.1),900);
const newerAccepted=poses.presentation('a',pose(3,.89),901);
const stale=poses.view('a',902);
const firstVoiceAccepted=vocals.receive('a',voice(1,.895),902),firstVoice=vocals.view('a',902);
const laterPoseAccepted=poses.presentation('a',pose(4,.92),930);
const laterVoiceAccepted=vocals.receive('a',voice(2,.929),932);
const report={schema:1,createdAt:new Date().toISOString(),diagnosticOnly:true,
  scope:'Real production presentation/vocal stores. Established zero clock offset, older and newer valid poses delivered one millisecond apart after a receiver stall.',
  observed:{olderAccepted,newerAccepted,firstView:{receivedAt:stale.receivedAt,ageMs:stale.ageMs,fresh:stale.fresh},firstVoiceAccepted,firstVoice,laterPoseAccepted,laterVoiceAccepted},
  sourceSha256:{},limitations:['This deterministic reproduction establishes the packet-burst behavior, not retrospective causality of a particular browser timeout.']};
for(const file of ['app/game/isles/islesHunterPresentationV269.ts','app/game/isles/islesVocalProtocolV270.ts','scripts/diagnose-isles-presentation-burst-v271.mjs'])report.sourceSha256[file]=createHash('sha256').update(await readFile(resolve(root,file))).digest('hex');
const folder=resolve(root,'production/continuity-20261208-v271/isles/admission-diagnostic');await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'presentation-burst.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.observed,null,2));
