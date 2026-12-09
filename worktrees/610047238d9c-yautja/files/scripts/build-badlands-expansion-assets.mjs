#!/usr/bin/env node
/** Deterministic exports of the Badlands expansion; preserve all previous receipts. */
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url),sharp=require('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const runtime=path.join(root,'dlc/predator-badlands/runtime');
const sourcePath='art-source/predator-badlands/expansion-20261209/generation.json';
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
const packId='badlands-expansion-20261209',packLabel='Badlands · extension jouable et références de production';
const seen=new Set(),referenceIds=new Set(source.productionReferences.map(item=>item.id));
for(const item of source.assets){
 if(seen.has(item.id)||!/^\/game\/badlands-expansion-20261209\/[a-z0-9-]+\.png$/.test(item.path))throw new Error(`Invalid source: ${item.id}`);
 if(item.status!=='generated-review-pending'||item.humanArtValidated||item.fidelityValidated||item.isOfficialReference)throw new Error(`Unreviewed art cannot claim approval: ${item.id}`);
 for(const ref of item.productionReferenceIds)if(!referenceIds.has(ref))throw new Error(`Unknown production reference: ${ref}`);
 for(const input of item.referenceInputs){
  if(input.referenceId){const ref=source.productionReferences.find(entry=>entry.id===input.referenceId);if(!ref||ref.sha256!==input.sha256)throw new Error(`Reference mismatch: ${item.id}`);}
  else{if(!input.sourcePath?.startsWith('public/game/')||input.sourcePath.includes('..'))throw new Error(`Invalid previous asset reference: ${item.id}`);if(sha(await readFile(path.join(root,input.sourcePath)))!==input.sha256)throw new Error(`Changed previous asset reference: ${input.sourcePath}`);}
 }
 seen.add(item.id);
 const original=await readFile(path.join(root,'public',item.path));
 const meta=await sharp(original).metadata(),isSprite=item.type==='sprite';
 if(!isSprite&&item.type!=='background')throw new Error(`Unknown type: ${item.type}`);
 const {data,info}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const inspection={...item.inspection,...alphaReport(data,info)};
 if(isSprite&&(!meta.hasAlpha||inspection.alphaMin!==0||inspection.alphaMax<=16||inspection.opaqueBorderPixelsAlphaAbove16))throw new Error(`Empty, opaque or clipped sprite: ${item.id}`);
 const maxDimension=isSprite?1024:1920;
 const exported=await sharp(original).resize({width:maxDimension,height:maxDimension,fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100}).toBuffer();
 const exportMeta=await sharp(exported).metadata();
 const exportPath=`${isSprite?'sprite-sheets':'backdrops'}/${item.id}.webp`;
 await save(path.join(runtime,exportPath),exported);
 const entry={...item,width:meta.width,height:meta.height,bytes:original.length,sha256:sha(original),inspection,
  runtime:{path:exportPath,width:exportMeta.width,height:exportMeta.height,bytes:exported.length,sha256:sha(exported),format:'webp',export:{maxDimension,quality:90,alphaQuality:100}}};
 (isSprite?sprites:backdrops).push(entry);
 const id=`${packId}:${item.id}`,nativeConsumers=item.nativeConsumers??[],nativeConnected=nativeConsumers.length>0;
 native.push({id,identityId:id,label:item.label,packId,packLabel,version:'2026-12-09',priority:275,preferredVersion:false,kind:item.kind,
  groupId:packId,groupLabel:packLabel,role:item.id,roleLabel:item.label,lifeStage:'',regionId:'badlands',morphotypeId:'',masked:'',
  src:item.path,width:meta.width,height:meta.height,bytes:original.length,sha256:sha(original),sourceArchive:'Production et poses adaptées · 9 décembre 2026',insideArchive:null,
  sourcePath:'public'+item.path,sourceStatus:'generated-review-pending',producerStatus:'generated-review-pending',pose:isSprite?'Pose clé ou objet indépendant':'Fond sans objets interactifs',
  motionStatus:'single-pose-static',canonicalFidelity:'not-certified-1-to-1',sourceNote:item.notes+' Art provisoire ; fidélité exacte et rig natif non certifiés.',supersedesIdentityId:'',supersededByIdentityId:'',
  nativeNature:isSprite?'generated-native-rgba':'generated-native-background',selectionPolicy:nativeConnected?'provisional-gameplay-art':'historical-draft-review-only',
  runtimeUse:nativeConnected?'base-game-provisional-art':'source-library-review',nativeGameplayConnected:nativeConnected,nativeConsumers,
  sourceReferences:[sourceBrowser+'docs/BADLANDS_EXPANSION_REFERENCES_20261209.md',sourceBrowser+sourcePath],sourceReferenceBasis:item.productionReferenceIds.length?item.productionReferenceIds.join(', '):item.referenceInputs.map(ref=>ref.sourcePath).join(', '),
  standaloneAssetId:item.id,standaloneRuntimeConnected:true,rigReady:false,animationReady:false,humanArtValidated:false});
}
const envelope={version:1,generatedAt:source.generatedAt,status:source.status,sourceManifest:sourcePath,productionReferences:source.productionReferences};
await save(path.join(runtime,'expansion-sprites-20261209.json'),json({...envelope,sprites,notGenerated:source.notGenerated}));
await save(path.join(runtime,'expansion-backdrops-20261209.json'),json({...envelope,backdrops}));
await save(path.join(root,'app/game/data/badlandsExpansionAssets20261209.json'),json({schema:'yautja.badlands-expansion-assets.20261209.v1',date:source.generatedAt,
 summary:{selectedPngs:native.length,sprites:sprites.length,backdrops:backdrops.length,humanArtValidated:false,nativeGameplayAssets:native.filter(item=>item.nativeGameplayConnected).length,nativeGameplayConnected:native.some(item=>item.nativeGameplayConnected),standaloneGameplayConnected:true},
 packs:[{id:packId,label:packLabel,version:'2026-12-09',priority:275,archive:'Références de production · adaptations générées',insideArchive:null,sha256:'',pngEntriesImported:native.length,recordEntries:native.length,status:'generated-review-pending'}],assets:native}));
console.log(`${check?'Verified':'Exported'} ${sprites.length} sprites, ${backdrops.length} backdrops and ${native.length} native records; ${native.filter(item=>item.nativeGameplayConnected).length} native gameplay consumers; no human art approval implied.`);
