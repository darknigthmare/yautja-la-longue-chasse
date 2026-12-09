#!/usr/bin/env node
/** Export new artwork without replacing earlier generation receipts. */
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sourcePath='art-source/predator-badlands/continuation-20261209/generation.json';
const source=JSON.parse(await readFile(path.join(root,sourcePath),'utf8'));
const check=process.argv.includes('--check'), digest=b=>createHash('sha256').update(b).digest('hex');
const packId='badlands-continuation-20261209',label='Badlands · pièces indépendantes';
const base='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/';
async function save(name,bytes){const target=path.join(root,name);if(check){if(!(await readFile(target)).equals(bytes))throw Error('Export périmé: '+name);}else{await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);}}
const json=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
const sprites=[],assets=[];
for(const item of source.assets){
  if(item.humanArtValidated||item.fidelityValidated||item.isOfficialReference)throw Error('Statut artistique invalide');
  const original=await readFile(path.join(root,item.master)),meta=await sharp(original).metadata();
  const {data,info}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=0,clear=0,border=0,x1=info.width,y1=info.height,x2=0,y2=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const a=data[(y*info.width+x)*info.channels+info.channels-1];if(a===0)clear++;if(a>16){visible++;x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x+1);y2=Math.max(y2,y+1);if(x===0||y===0||x===info.width-1||y===info.height-1)border++;}}
  if(!meta.hasAlpha||!visible||!clear||border)throw Error('Sprite vide, opaque ou coupé: '+item.id);
  const bytes=await sharp(original).resize({width:1024,height:1024,fit:'inside',withoutEnlargement:true}).webp({quality:92,alphaQuality:100}).toBuffer();
  const out=await sharp(bytes).metadata(),sx=out.width/meta.width,sy=out.height/meta.height;
  const frameRect=[Math.floor(x1*sx),Math.floor(y1*sy),Math.ceil(x2*sx)-Math.floor(x1*sx),Math.ceil(y2*sy)-Math.floor(y1*sy)];
  const runtimePath='sprite-sheets/'+item.id+'.webp';
  await save('dlc/predator-badlands/runtime/'+runtimePath,bytes);
  const entry={...item,path:'/'+item.master.slice(7),width:meta.width,height:meta.height,bytes:original.length,sha256:digest(original),inspection:{visiblePixels:visible,transparentPixels:clear,borderPixelsAbove16:border,visibleBounds:[x1,y1,x2,y2]},runtime:{path:runtimePath,width:out.width,height:out.height,bytes:bytes.length,sha256:digest(bytes),frameRect}};
  sprites.push(entry);
  assets.push({id:packId+':'+item.id,identityId:packId+':'+item.id,label:item.label,packId,packLabel:label,version:'2026-12-09',priority:276,preferredVersion:false,kind:item.kind,groupId:packId,groupLabel:label,role:item.id,roleLabel:item.label,lifeStage:'',regionId:'badlands',morphotypeId:'',masked:'',src:entry.path,width:meta.width,height:meta.height,bytes:original.length,sha256:entry.sha256,sourceArchive:'Captures finales fournies · 9 décembre 2026',insideArchive:null,sourcePath:item.master,sourceStatus:source.status,producerStatus:source.status,pose:'Objet indépendant · vue latérale',motionStatus:'single-pose-static',canonicalFidelity:'not-certified-1-to-1',sourceNote:item.notes,supersedesIdentityId:'',supersededByIdentityId:'',selectionPolicy:'historical-draft-review-only',runtimeUse:'source-library-review',standaloneRuntimeConnected:true,rigReady:false,animationReady:false,humanArtValidated:false,sourceReferences:[base+sourcePath,base+'docs/BADLANDS_SCREEN_REFERENCES_20261209.md']});
}
await save('dlc/predator-badlands/runtime/continuation-sprites-20261209.json',json({schema:1,sourceManifest:sourcePath,status:source.status,sprites}));
await save('app/game/data/badlandsContinuationAssets20261209.json',json({schema:1,date:'2026-12-09',summary:{selectedPngs:assets.length,humanArtValidated:false},packs:[{id:packId,label,version:'2026-12-09',priority:276,archive:'Générations depuis captures finales',insideArchive:null,sha256:'',pngEntriesImported:assets.length,recordEntries:assets.length,status:source.status}],assets}));
console.log(`${check?'Verified':'Exported'} ${assets.length} Badlands continuation sprite(s).`);
