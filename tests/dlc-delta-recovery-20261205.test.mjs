import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const directory='production/dlc-delta-recovery-20261205/';
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const blob=value=>createHash('sha1').update(`blob ${value.length}\0`).update(value).digest('hex');
const rts=read('app/game/data/rtsV242SourceRecovery20261205.json');
const lot=read('app/game/data/archiveRecoveredCustomisationPr257Lot13.json');
const receipt=read(directory+'manifest.json');
const audit=read(directory+'producer/rts-v242/art-source/clan-war-v242/art-extraction-audit.json');
const generation=read(directory+'producer/rts-v242/art-source/clan-war-v242/generation-prompts.json');
const bodies=read(directory+'producer/lot13/app/game/data/producedBodyStudies.json');
const arsenal=read(directory+'producer/lot13/app/game/data/producedArsenal.json');
const integrity=read(directory+'image-integrity.json');
const assets=[...rts.assets,...lot.assets];

test('71 selected images and their provenance preserve the pinned native Git bytes',()=>{
 assert.equal(rts.sourceDelivery.commit,'009c81d9b7de0b621eb12cb4933600f6e1c44703');
 assert.equal(lot.sourceDelivery.commit,'f00bf1bae2ece08ede1d08aafee3474b5228ea6b');
 assert.equal(assets.length,71);
 assert.equal(new Set(assets.map(asset=>asset.sha256)).size,71);
 assert.equal(assets.reduce((total,asset)=>total+asset.bytes,0),52_256_613);
 for(const entry of receipt.publishedFiles){
  const raw=fs.readFileSync(entry.path);
  assert.equal(raw.length,entry.bytes,entry.path);
  assert.equal(digest(raw),entry.sha256,entry.path);
  assert.equal(blob(raw),entry.gitBlobSha,entry.path);
 }
 for(const asset of assets){
  const raw=fs.readFileSync(asset.installedSourcePath);
  assert.equal(raw.length,asset.bytes,asset.id);
  assert.equal(digest(raw),asset.sha256,asset.id);
  assert.equal(blob(raw),asset.sourceGitBlob,asset.id);
  assert(raw.equals(fs.readFileSync(asset.sourcePath)),asset.id);
  assert.equal(raw.readUInt32BE(16),asset.width,asset.id);
  assert.equal(raw.readUInt32BE(20),asset.height,asset.id);
 }
});

test('the recovery selects the producer outputs and excludes rejected or missing images',()=>{
 assert.deepEqual(rts.assets.map(asset=>asset.sourcePath).sort(),[...audit.sources,...audit.frames].map(row=>row.file).sort());
 assert.equal(audit.sources.length,16);
 assert.equal(audit.frames.length,52);
 for(const row of receipt.selected.filter(row=>row.sourceCommit===rts.sourceDelivery.commit)){
  const source=[...audit.sources,...audit.frames].find(source=>source.file===row.sourcePath);
  assert.deepEqual(row.producerRecord,source);
  assert.equal(generation.jobs.find(job=>job.id===source.jobId).retainedForRuntime,true);
 }
 assert.equal(receipt.excluded.length,2);
 for(const row of receipt.excluded){
  assert.equal(row.selected,false);
  assert.equal(row.copied,false);
  if(row.sourcePath){
   assert(!assets.some(asset=>asset.sourcePath===row.sourcePath));
   assert(!fs.existsSync(row.sourcePath),'rejected U16 source is not installed');
  }else assert.equal(row.sourceAssetId,'classic-balanced-jungle-equipped-three-quarter-lot13');
 }
 const policies=new Map(bodies.studyPolicies.map(row=>[row.studyId,row]));
 for(const asset of lot.assets){
  const source=[...bodies.assets,...arsenal.assets].find(row=>row.id===asset.sourceAssetId);
  assert(source);
  assert.equal(asset.sha256,source.sha256);
  assert.equal(asset.src,source.src);
  assert.equal(policies.get(source.studyId)?.disposition.startsWith('archived-')??false,false);
 }
 assert.deepEqual(bodies.assets.find(row=>row.id==='classic-balanced-alpha-equipped-front-lot13').profileIds,['alpha-neca-founder']);
});

test('every source decodes transparently and all 52 extracted rectangles preserve RGBA samples',async()=>{
 assert.equal(integrity.status,'PASS');
 assert.equal(integrity.images.length,71);
 assert.equal(integrity.decodedCropChecks.length,52);
 for(const asset of assets){
  const image=await sharp(asset.installedSourcePath).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([image.info.width,image.info.height,image.info.channels],[asset.width,asset.height,4]);
  let zero=0,visible=0;
  for(let offset=3;offset<image.data.length;offset+=4){if(image.data[offset]===0)zero++;if(image.data[offset]>=8)visible++;}
  const check=integrity.images.find(row=>row.path===asset.installedSourcePath);
  assert(zero>0&&visible>0,asset.id);
  assert.equal(zero,check.alphaZeroPixels,asset.id);
  assert.equal(visible,check.meaningfulPixels,asset.id);
 }
 for(const frame of audit.frames){
  const[left,top,width,height]=frame.sourceRect;
  const source=await sharp(frame.source).extract({left,top,width,height}).raw().toBuffer();
  const decoded=await sharp(frame.file).raw().toBuffer();
  assert(decoded.equals(source),frame.file);
  assert.equal(digest(decoded),frame.rawPixelSha256,frame.file);
  const selected=receipt.selected.find(row=>row.sourcePath===frame.file);
  assert.deepEqual(selected.producerRecord.pivot,frame.pivot);
  assert.deepEqual(selected.producerRecord.cargoAnchor,frame.cargoAnchor);
 }
});

test('each extracted image opens the matching original and producer references have real Git targets',()=>{
 const refs=new Map(receipt.referenceGitTree.map(row=>[row.path,row]));
 let rejectedOriginLinks=0;
 for(const asset of rts.assets){
  if(asset.sourceImageRole==='runtime-image'){
   const frame=audit.frames.find(row=>row.file===asset.sourcePath);
   const source=audit.sources.find(row=>row.file===frame.source);
   const ref=asset.sourceReferences[0];
   assert.equal(ref.sourcePath,source.file);
   assert.equal(ref.sha256,source.sha256);
   assert.equal(digest(fs.readFileSync('public'+ref.src)),source.sha256);
   assert.equal(ref.publicationUrl,`https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${rts.sourceDelivery.commit}/${source.file}`);
  }else{
   const source=audit.sources.find(row=>row.file===asset.sourcePath);
   assert.deepEqual(asset.sourceReferences,source.references.map(ref=>`https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${rts.sourceDelivery.commit}/${ref.path}`));
   for(const ref of source.references){
    assert.equal(refs.get(ref.path)?.type,'blob',ref.path);
    assert.match(refs.get(ref.path).sha,/^[a-f0-9]{40}$/);
    if(receipt.excluded.some(row=>row.sourcePath===ref.path)){
     rejectedOriginLinks++;
     assert(asset.sourceLimits.some(limit=>limit.includes('essai gauche écarté')));
    }
   }
  }
 }
 assert.equal(rejectedOriginLinks,1,'the correction keeps provenance to its excluded attempt');
});

test('the complete historical catalogue, preferences, order, packs and codex remain identical',()=>{
 const baseline=read(directory+'baseline-registry.json');
 const loader=homeworldSceneSsrV78();
 const library=loader.load('app/game/systems/recentSpriteLibraryV85.ts');
 const codex=loader.load('app/game/systems/recentSpriteCodexV85.ts');
 const ids=new Set(baseline.assets.ids),packs=new Set(baseline.packs.ids);
 const retained=library.RECENT_SPRITE_ASSETS_V85.filter(asset=>ids.has(asset.id));
 const retainedPreferred=library.RECENT_SPRITE_PREFERRED_V85.filter(asset=>ids.has(asset.id));
 const retainedPacks=library.RECENT_SPRITE_LIBRARY_V85.packs.filter(pack=>packs.has(pack.id));
 const retainedCodex=codex.RECENT_SPRITE_CODEX_V85.filter(record=>ids.has(record.source.id));
 for(const[key,records]of[['assets',retained],['preferred',retainedPreferred],['packs',retainedPacks],['codex',retainedCodex]]){
  assert.equal(records.length,baseline[key].count,key);
  assert.equal(digest(JSON.stringify(records)),baseline[key].sha256,key+' complete ordered records');
 }
 assert.equal(baseline.assets.count,3086);
 assert.equal(baseline.preferred.count,2712);
 assert.equal(baseline.packs.count,75);
 assert.equal(new Set(library.RECENT_SPRITE_ASSETS_V85.map(asset=>asset.id)).size,library.RECENT_SPRITE_ASSETS_V85.length);
});

test('both packs are reachable without exposing source frames as playable Yautja bodies',()=>{
 const loader=homeworldSceneSsrV78();
 const library=loader.load('app/game/systems/recentSpriteLibraryV85.ts');
 const html=loader.render('app/game/RecentSpriteLibraryV85.tsx',{onClose:()=>{}});
 for(const marker of ['rts-v242-sources','customisation-pr257-lot13'])assert(html.includes(`data-recovered-pack="${marker}"`));
 for(const manifest of [rts,lot]){
  const actual=library.RECENT_SPRITE_ASSETS_V85.filter(asset=>asset.packId===manifest.packs[0].id);
  assert.deepEqual(actual,manifest.assets);
  assert.equal(library.recentSpritePreferredCountV85(manifest.packs[0].id),manifest.assets.length);
  for(const asset of actual){
   assert.equal(library.findImportedYautjaArtV85({assetId:asset.id,includeHistorical:true}),null);
   assert.equal(asset.runtimeUse,'source-library-review');
   assert.equal(asset.motionStatus,'single-pose-static');
   assert.equal(asset.humanArtValidated,false);
   assert.equal(asset.canonCertified,false);
   assert.equal(asset.animationReady,false);
   assert.equal(asset.rigReady,false);
   for(const key of ['binding','registration','pivot','profileIds','matchWithoutProfile'])assert.equal(Object.hasOwn(asset,key),false);
  }
 }
 assert.equal(lot.summary.gameplayMergedFromPr257,false);
 assert.equal(rts.summary.externalGameplayImported,false);
});
