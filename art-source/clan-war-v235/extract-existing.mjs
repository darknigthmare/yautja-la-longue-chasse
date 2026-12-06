/** Packaging only: every output pixel comes from a documented source rectangle.
 * No resizing, recolouring, alpha alteration, mirroring or generated poses. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const root=process.cwd();
const native=JSON.parse(await fs.readFile(path.join(root,'app/game/data/clanWarUnitSprites.json'),'utf8'));
const motion=JSON.parse(await fs.readFile(path.join(root,'app/game/data/clanWarAssaultArtV234.json'),'utf8'));
const output=path.join(root,'public/game/clan-war/v235/units');
await fs.mkdir(output,{recursive:true});
const entries=[],audit=[];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function cut(src,rect,name,pivot){
 const input=path.join(root,'public',src.replace(/^\//,''));
 const [left,top,width,height]=rect;
 const pixels=await sharp(input).extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
 const target=path.join(output,name+'.png');
 await sharp(input).extract({left,top,width,height}).png().toFile(target);
 const encoded=await fs.readFile(target),actual=await sharp(target).ensureAlpha().raw().toBuffer();
 if(!actual.equals(pixels))throw new Error('Crop changed source pixels: '+name);
 let transparent=0,visible=0;for(let i=3;i<actual.length;i+=4){if(actual[i]===0)transparent++;if(actual[i]>16)visible++;}
 if(!visible)throw new Error('Empty frame: '+name);
 audit.push({src,rect,output:path.relative(root,target),sha256:sha(encoded),sourcePixelsSha256:sha(pixels),runtimePixelsSha256:sha(actual),transparentPixels:transparent,visiblePixels:visible,pixelsUnchanged:true});
 return {src:'/game/clan-war/v235/units/'+name+'.png',width,height,rect:[0,0,width,height],pivot};
}
// Prefer the already-generated V234 identity to the older fixed portrait.
for(const entry of motion.entries){
 const frames=[];
 for(let i=0;i<entry.frames.length;i++){
  const frame=entry.frames[i];frames.push(await cut(entry.src,frame.rect,`${entry.unitId.toLowerCase()}-${entry.facing}-${entry.motion}-${String(i+1).padStart(2,'0')}-v234`,frame.pivot));
 }
 entries.push({unitId:entry.unitId,facing:entry.facing,motion:entry.motion,fps:entry.fps,referenceBodyHeight:motion.referenceBodyHeight,provenance:'generated-v234-masked',frames});
}
for(const entry of native.entries){
 const frame=await cut(entry.src,entry.sourceRect,`${entry.unitId.toLowerCase()}-${entry.facing}-static-native`,entry.groundPivot);
 entries.push({unitId:entry.unitId,facing:entry.facing,motion:'idle',fps:1,referenceBodyHeight:native.referenceBodyHeight,provenance:'authored-static-native',frames:[frame]});
}
await fs.writeFile(path.join(root,'app/game/data/clanWarIndependentArtV235.json'),JSON.stringify({schema:'yautja.clan-war-independent-art.v235',humanArtValidated:false,canonCertified:false,generatedNewPoses:0,entries},null,2)+'\n');
await fs.writeFile(path.join(root,'art-source/clan-war-v235/existing-extraction-audit.json'),JSON.stringify({schema:'yautja.clan-war-extraction-audit.v235',operation:'exact-rectangle-crop',generatedNewPoses:0,files:audit},null,2)+'\n');
console.log(JSON.stringify({extractedFiles:audit.length,entries:entries.length,pixelsUnchanged:audit.every(row=>row.pixelsUnchanged)}));
