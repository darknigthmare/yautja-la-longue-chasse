#!/usr/bin/env node
/** Source-preserving exports for the twenty authored Amengi, never animation or art approval. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sourcePath='art-source/amengi/20261209/generation.json';
const source=JSON.parse(await readFile(path.join(root,sourcePath),'utf8'));
const content=JSON.parse(await readFile(path.join(root,'docs/campagne/amengi/campaigns.json'),'utf8'));
const check=process.argv.includes('--check'),sha=b=>createHash('sha256').update(b).digest('hex');
const json=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const packId='amengi-20261209',label='Amengi · parias et ancien régime';
const base='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/';
async function save(name,bytes){const target=path.join(root,name);if(check){if(!(await readFile(target)).equals(bytes))throw Error('Export périmé: '+name);}else{await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);}}
const ids=new Set(),assets=[],runtime=[];
const families=source.appearanceFamilies??[{id:'badlands-statues',label:'Statues de Badlands',shortLabel:'Statues Badlands',description:'Reconstruction vivante depuis la statuaire du projet.',sourceIds:[]}];
const familyById=new Map(families.map(f=>[f.id,f]));
const familyCounts=Object.fromEntries(families.map(f=>[f.id,0]));
if(source.assets.length!==20||content.roster.length!==20)throw Error('Twenty individual Amengi are required.');
for(const item of source.assets){
  if(!/^AME-[PI](0[1-9]|10)$/.test(item.id)||ids.has(item.id))throw Error('Invalid or duplicate ID: '+item.id);
  if(item.humanArtValidated||item.fidelityValidated||item.animationReady)throw Error('Unreviewed single poses must retain their production status.');
  ids.add(item.id);
  const person=content.roster.find(p=>p.id===item.id);if(!person)throw Error('No narrative identity: '+item.id);
  const familyId=item.appearanceFamily??'badlands-statues',family=familyById.get(familyId);
  if(!family)throw Error('Unknown appearance reference family: '+item.id);
  if(source.revision>=2&&person.appearanceFamily!==familyId)throw Error('Narrative and image reference families disagree: '+item.id);
  familyCounts[familyId]++;
  const master='public/game/amengi-v1/'+item.id+'.png';if(item.master!==master)throw Error('Source path escaped its pack.');
  const bytes=await readFile(path.join(root,master)),meta=await sharp(bytes).metadata();
  if(item.sha256!==sha(bytes))throw Error('Original bytes changed: '+item.id);
  const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=0,clear=0,border=0,x1=info.width,y1=info.height,x2=0,y2=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const a=data[(y*info.width+x)*info.channels+info.channels-1];if(a===0)clear++;if(a>16){visible++;x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x+1);y2=Math.max(y2,y+1);if(x===0||y===0||x===info.width-1||y===info.height-1)border++;}}
  if(!meta.hasAlpha||!visible||!clear)throw Error('Empty or opaque sprite: '+item.id);
  const exported=await sharp(bytes).resize({width:768,height:1152,fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100}).toBuffer();
  const out=await sharp(exported).metadata(),runtimePath='public/game/amengi-v1/runtime/'+item.id+'.webp';
  await save(runtimePath,exported);
  const inspection={width:meta.width,height:meta.height,transparentPixels:clear,visiblePixels:visible,opaqueBorderPixelsAlphaAbove16:border,visibleBounds:[x1,y1,x2,y2],borderReviewRequired:border>0};
  let previous=null;
  if(item.previousVersion){
    const old=item.previousVersion;
    if(old.master!==`art-source/amengi/20261209/statue-first-pass/${item.id}.png`)throw Error('Unexpected history path: '+item.id);
    const prior=await readFile(path.join(root,old.master));
    if(sha(prior)!==old.sha256)throw Error('Previous original changed: '+item.id);
    const previousExport=await sharp(prior).resize({width:768,height:1152,fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100}).toBuffer();
    const previousPath=`public/game/amengi-v1/history/statue-first-pass/${item.id}.webp`;
    await save(previousPath,previousExport);
    previous={label:'Première interprétation statuaire',master:old.master,masterSha256:old.sha256,src:'/'+previousPath.slice(7),sha256:sha(previousExport),superseded:true};
  }
  runtime.push({id:item.id,name:person.name,era:person.era,disposition:person.disposition,appearanceFamily:familyId,appearanceFamilyLabel:family.label,appearanceFamilyShortLabel:family.shortLabel,sourceIds:item.sourceIds??family.sourceIds,previous,src:'/'+runtimePath.slice(7),master:'/'+master.slice(7),width:out.width,height:out.height,sha256:sha(exported),bytes:exported.length,inspection,status:'generated-review-pending',animationStatus:'single-pose-static',humanArtValidated:false,fidelityValidated:false});
  assets.push({id:packId+':'+item.id,identityId:packId+':'+item.id,label:person.name,packId,packLabel:label,version:'2026-12-09',priority:277,preferredVersion:false,kind:'npc',groupId:person.era==='present'?'amengi-paria':'amengi-regime',groupLabel:person.era==='present'?'Camps cachés · présent':'Domination Amengi · mémoire ancestrale',role:item.id,roleLabel:person.role,lifeStage:'adulte',regionId:'homeworld-desert-coast',morphotypeId:'amengi-'+familyId,appearanceFamily:familyId,appearanceFamilyLabel:family.label,masked:'no',src:'/'+master.slice(7),width:meta.width,height:meta.height,bytes:bytes.length,sha256:sha(bytes),sourceArchive:'Créations originales · statues Badlands, Boss Films et trophées Alpha NECA',insideArchive:null,sourcePath:master,sourceStatus:'generated-review-pending',producerStatus:'generated-review-pending',pose:'Corps entier · trois quarts droit · pose unique',motionStatus:'single-pose-static',canonicalFidelity:'not-certified-1-to-1',sourceNote:family.description+' '+(item.reviewNotes||'')+' Corps vivant original ; pose fixe et revue artistique en attente.',sourceReferenceBasis:family.label,supersedesIdentityId:'',supersededByIdentityId:'',canonicalSubject:'Amengi — interprétation originale',fullBody:true,bodyComposition:'single-individual',selectionPolicy:'historical-draft-review-only',runtimeUse:'source-library-review',nativeNature:'generated-native-rgba',nativeGameplayConnected:false,humanArtValidated:false,rigReady:false,animationReady:false,sourceReferences:[base+sourcePath,base+'docs/campagne/amengi/REVUE_APPARENCES_20261209.md',base+'docs/campagne/amengi/BIBLE_AMENGI.md'],sourceLimits:['Ces familles visuelles ne constituent pas des castes ou sous-espèces officielles.','Corps vivant et costume : création originale du projet.','Pose fixe ; aucune substitution automatique dans les rigs de personnages.'],previousVersion:previous,inspection});
}
if(source.revision>=2){
  if(familyCounts['badlands-statues']!==12||familyCounts['boss-films-1987']!==4||familyCounts['alpha-neca-remains']!==4)throw Error('Required appearance coverage is 12 statues + 4 Boss Films + 4 Alpha remains.');
  if(runtime.filter(a=>a.previous).length!==8)throw Error('Eight revised characters must retain their original source.');
}
const packs=[{id:packId,label,version:'2026-12-09',priority:277,archive:'Imagegen intégré · 20 créations originales',insideArchive:null,sha256:'',pngEntriesImported:20,recordEntries:20,status:'generated-review-pending'}];
await save('app/game/data/amengiSprites20261209.json',json({schema:'yautja.amengi-sprites.v1',date:'2026-12-09',summary:{selectedPngs:20,present:10,ancestral:10,singlePoses:20,animated:0,appearanceFamilies:familyCounts,revisedFromStatues:runtime.filter(a=>a.previous).length,humanArtValidated:false,nativeGameplayConnected:false},packs,assets}));
await save('public/game/amengi-v1/runtime/manifest.json',json({schema:'yautja.amengi-runtime-art.v1',sourceManifest:sourcePath,appearanceFamilies:families.map(f=>({...f,count:familyCounts[f.id]})),assets:runtime}));
console.log(`${check?'Verified':'Exported'} ${assets.length} individual Amengi, with unchanged PNG masters.`);
