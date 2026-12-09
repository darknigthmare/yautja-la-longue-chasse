#!/usr/bin/env node
/** Export the screen-derived Badlands delivery without changing historical art. */
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),sharp=require('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const runtime=path.join(root,'dlc/predator-badlands/runtime');
const sourcePath='art-source/predator-badlands/screen-20261209/generation.json';
const sourceBrowser='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-screen-fidelity-20261209/';
const source=JSON.parse(await readFile(path.join(root,sourcePath),'utf8'));
const check=process.argv.includes('--check'),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
async function save(file,bytes){
 if(check){let old;try{old=await readFile(file);}catch{}if(!old?.equals(bytes))throw new Error(`Stale or missing export: ${path.relative(root,file)}`);}
 else{await mkdir(path.dirname(file),{recursive:true});await writeFile(file,bytes);}
}
function alphaReport(raw,info){
 let min=255,max=0,zeros=0,border=0,x1=info.width,y1=info.height,x2=-1,y2=-1;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  const a=raw[(y*info.width+x)*info.channels+info.channels-1];min=Math.min(min,a);max=Math.max(max,a);if(!a)zeros++;
  if(a>16){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);if(x===0||y===0||x===info.width-1||y===info.height-1)border++;}
 }
 return{alphaMin:min,alphaMax:max,alphaZeroPixels:zeros,visibleBoundsAlphaAbove16:x2>=0?[x1,y1,x2+1,y2+1]:null,opaqueBorderPixelsAlphaAbove16:border};
}
const sprites=[],backdrops=[],native=[];
const packId='badlands-screen-20261209',packLabel='Badlands · captures finales du 9 décembre';
const seen=new Set();
for(const item of source.assets){
 if(seen.has(item.id)||!/^\/game\/badlands-screen-20261209\/[a-z0-9-]+\.png$/.test(item.path))throw new Error(`Invalid source: ${item.id}`);
 seen.add(item.id);
 const original=await readFile(path.join(root,'public',item.path));
 const meta=await sharp(original).metadata(),isSprite=item.type==='sprite';
 if(!isSprite&&item.type!=='background')throw new Error(`Unknown type: ${item.type}`);
 const {data,info}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const inspection={visuallyInspected:true,...alphaReport(data,info),humanArtReview:'pending',exactFrameMatchCertified:false};
 if(isSprite&&(!meta.hasAlpha||inspection.alphaMin!==0||inspection.alphaMax<=16||inspection.opaqueBorderPixelsAlphaAbove16))throw new Error(`Empty, opaque or clipped sprite: ${item.id}`);
 const maxDimension=isSprite?1024:1920;
 const exported=await sharp(original).resize({width:maxDimension,height:maxDimension,fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100}).toBuffer();
 const exportMeta=await sharp(exported).metadata();
 const exportPath=`${isSprite?'sprite-sheets':'backdrops'}/${item.id}.webp`;
 await save(path.join(runtime,exportPath),exported);
 const entry={...item,width:meta.width,height:meta.height,bytes:original.length,sha256:sha(original),inspection,
  runtime:{path:exportPath,width:exportMeta.width,height:exportMeta.height,bytes:exported.length,sha256:sha(exported),format:'webp',export:{maxDimension,quality:90,alphaQuality:100}}};
 (isSprite?sprites:backdrops).push(entry);
 const id=`${packId}:${item.id}`;
 native.push({id,identityId:id,label:item.label,packId,packLabel,version:'2026-12-09',priority:270,preferredVersion:false,kind:item.kind,
  groupId:packId,groupLabel:packLabel,role:item.id,roleLabel:item.label,lifeStage:'',regionId:'badlands',morphotypeId:'',masked:'',
  src:item.path,width:meta.width,height:meta.height,bytes:original.length,sha256:sha(original),sourceArchive:'Production depuis captures finales · 9 décembre 2026',insideArchive:null,
  sourcePath:'public'+item.path,sourceStatus:'generated-review-pending',producerStatus:'generated-review-pending',pose:isSprite?'Vue unique isolée':'Panorama de scène adapté',motionStatus:'single-pose-static',canonicalFidelity:'not-certified-1-to-1',
  sourceNote:item.notes+' Reconstruction à revoir ; fidélité exacte et rig natif non certifiés.',supersedesIdentityId:'',supersededByIdentityId:'',
  nativeNature:isSprite?'generated-native-rgba':'generated-native-background',selectionPolicy:'historical-draft-review-only',runtimeUse:'source-library-review',
  sourceReferences:[sourceBrowser+'docs/BADLANDS_SCREEN_REFERENCES_20261209.md',sourceBrowser+sourcePath],sourceReferenceBasis:item.screenReferenceIds.join(', '),
  standaloneAssetId:item.id,standaloneRuntimeConnected:true,rigReady:false,animationReady:false,humanArtValidated:false});
}
const envelope={version:1,generatedAt:source.generatedAt,status:source.status,sourceManifest:sourcePath};
await save(path.join(runtime,'screen-sprites-20261209.json'),json({...envelope,sprites,notGenerated:source.notGenerated}));
await save(path.join(runtime,'screen-backdrops-20261209.json'),json({...envelope,backdrops}));
await save(path.join(root,'app/game/data/badlandsScreenAssets20261209.json'),json({schema:'yautja.badlands-screen-assets.20261209.v1',date:source.generatedAt,
 summary:{selectedPngs:native.length,sprites:sprites.length,backdrops:backdrops.length,humanArtValidated:false,nativeGameplayConnected:false,standaloneGameplayConnected:true},
 packs:[{id:packId,label:packLabel,version:'2026-12-09',priority:270,archive:'Captures finales fournies · adaptations générées',insideArchive:null,sha256:'',pngEntriesImported:native.length,recordEntries:native.length,status:'generated-review-pending'}],assets:native}));
console.log(`${check?'Verified':'Exported'} ${sprites.length} sprites, ${backdrops.length} backdrop and ${native.length} native review records; no human art approval implied.`);
