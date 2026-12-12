/** Controlled native Canvas proof of the five registered hanging death cells.
 * Does not replace a played hunt, browser/audio validation or artistic review.
 * Requires an existing skia-canvas installation; no dependency is installed. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describeSuspendedCorpseV270,drawSuspendedCorpseV270} from '../app/game/systems/huntRitualPresentationV270.ts';
import {huntBloodProfileV270} from '../app/game/systems/huntBloodV270.ts';
import {resolveHuntSuspendedSourceV283,drawHuntSuspendedSourceBodyV283} from '../app/game/systems/huntSuspendedSourceV283.ts';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(process.env.HUNT_SUSPENDED_V283_OUTPUT??resolve(root,'production/hunt-feedback-v283-reprise/suspension-native'));
const require=createRequire(import.meta.url);
function enginePath(){
  if(process.env.HUNT_NODE_CANVAS_MODULE)return require.resolve(process.env.HUNT_NODE_CANVAS_MODULE);
  try{return require.resolve('skia-canvas');}catch{
    const runtimeRequire=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
      ?createRequire(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'runtime-probe.cjs')):require;
    return createRequire(runtimeRequire.resolve('@oai/artifact-tool')).resolve('skia-canvas');
  }
}
const {Canvas,loadImage}=require(enginePath());
const canvas=new Canvas(1200,820);canvas.gpu=false;
const context=canvas.getContext('2d');
const species=['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker'];
const kinds=['human','human','beast','yautja','beast'];
const removals=[['head','limb'],['head','hand'],['head','bone'],['head','hand'],[]];
const report={createdAt:new Date().toISOString(),base:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  scope:'15 controlled native Canvas poses, five exact source death cells, same ground/native scale. Zoom 2x for inspection.',
  limits:['Not a played hunt or browser acceptance run.','No new character texture or artistic 1:1 approval.',
    'Curled source anatomy is rotated around inspected ankles, not reconstructed behind occluding limbs.'],
  sourceSha256:{},assets:[],poses:[]};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const path of ['app/game/systems/huntSuspendedSourceV283.ts','app/game/systems/huntRitualPresentationV270.ts',
  'app/game/systems/huntCorpseSourceMasksV282.ts','app/game/systems/huntCorpseSourceFragmentsV283.ts',
  'app/game/systems/huntCorpseSourceFallbackV283.ts',
  'scripts/qa-hunt-suspended-source-v283.mjs'])report.sourceSha256[path]=hash(await readFile(resolve(root,path)));
context.fillStyle='#0e1518';context.fillRect(0,0,1200,820);
context.font='20px sans-serif';context.fillStyle='#edf1e9';context.fillText('V283 · Carcasses source suspendues · rendu natif × 2',24,31);
context.font='13px sans-serif';context.fillStyle='#adb8b3';
context.fillText('Repos · oscillation amortie · prélèvements conservés — pixels et échelle du corps au sol',24,54);
for(let column=0;column<species.length;column++){
  const speciesId=species[column];
  const makePose=elapsed=>describeSuspendedCorpseV270({corpse:{id:'one-body',erased:false,x:60,y:100,
    supportId:'fixed-hook',hangingAt:{x:60,y:18},defeatedAt:0,suspendedAtV270:12},width:64,height:104,elapsed});
  const nominal=resolveHuntSuspendedSourceV283({speciesId,width:64,height:104,pose:makePose(12)});
  const registration=nominal.registration;
  const bytes=execFileSync('git',['show','HEAD:public'+registration.imageSrc],{cwd:root,maxBuffer:8*1024*1024});
  assert.equal(hash(bytes),registration.sha256);
  const image=await loadImage(bytes);
  assert.equal(image.width,registration.imageWidth);assert.equal(image.height,registration.imageHeight);
  report.assets.push({speciesId,path:registration.imageSrc,sha256:hash(bytes),width:image.width,height:image.height});
  for(let row=0;row<3;row++){
    const elapsed=row===0?12:12.42,pose=makePose(elapsed);
    const frame=resolveHuntSuspendedSourceV283({speciesId,width:64,height:104,pose});
    context.save();context.translate(column*240+10,row*246+72);
    context.fillStyle='#182125';context.fillRect(0,0,220,232);
    context.font='12px sans-serif';context.fillStyle='#dee5dd';context.fillText(speciesId,10,19);
    context.font='11px sans-serif';context.fillStyle='#9eafa5';
    context.fillText(['Repos','Oscillation','Après prélèvement'][row],10,35);
    context.translate(-10,30);context.scale(2,2);
    const removedPartIds=row===2?removals[column]:[];
    drawSuspendedCorpseV270(context,pose,{kind:kinds[column],flayed:false,
      bodyBounds:frame.bounds,profile:huntBloodProfileV270({kind:kinds[column],archetype:speciesId}),
      drawBody(ctx){assert.equal(drawHuntSuspendedSourceBodyV283(ctx,image,frame,{imageSrc:registration.imageSrc,
        imageWidth:image.width,imageHeight:image.height,removedPartIds,skullRemoved:removedPartIds.includes('head')}),true);}});
    context.restore();
    report.poses.push({speciesId,elapsed,removedPartIds,sourceScale:frame.sourceScale,bodyAngle:frame.bodyAngle,
      headCutPoint:frame.headCutPoint,bracePoint:frame.bracePoint,torsoCutPoint:frame.torsoCutPoint,bounds:frame.bounds,fragments:frame.fragments});
  }
}
await mkdir(output,{recursive:true});
const png=await canvas.toBuffer('png');await writeFile(resolve(output,'source-carcasses.png'),png);
report.image={path:'source-carcasses.png',sha256:hash(png),width:canvas.width,height:canvas.height};
await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,poses:report.poses.length,assets:report.assets.length,imageSha256:report.image.sha256}));
