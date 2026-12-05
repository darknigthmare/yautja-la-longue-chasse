import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const directory='production/dlc-v182-recovery-20261205/';
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const manifest=read('app/game/data/phgV182ArchiveRecovery20261205.json');
const baseline=read(directory+'baseline.json');
const assets=manifest.assets;
const loader=homeworldSceneSsrV78();
const library=loader.load('app/game/systems/recentSpriteLibraryV85.ts');
const codex=loader.load('app/game/systems/recentSpriteCodexV85.ts');

test('all ten V182 gallery files match the immutable archived entries byte for byte',()=>{
 const program=`
import hashlib,io,json,zipfile
from pathlib import Path
archive_name='YAUTJA_PHG_V182_JOTUN_SHOCK_GAUNTLET_DRAFT.zip'
parts=[Path('art-source/phg-v182/archive')/(archive_name+'.part'+str(i).zfill(2)) for i in range(1,7)]
data=b''.join(p.read_bytes() for p in parts)
assert len(data)==3454724
assert hashlib.sha256(data).hexdigest()=='f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3'
manifest=json.loads(Path('app/game/data/phgV182ArchiveRecovery20261205.json').read_text())
with zipfile.ZipFile(io.BytesIO(data)) as archive:
 assert archive.testzip() is None
 assert len(archive.namelist())==13
 pngs={name for name in archive.namelist() if name.endswith('.png')}
 assert len(pngs)==10
 assert {row['archiveEntry'] for row in manifest['assets']}==pngs
 for row in manifest['assets']:
  original=archive.read(row['archiveEntry'])
  installed=Path(row['installedSourcePath']).read_bytes()
  assert installed==original,row['archiveEntry']
  assert len(installed)==row['bytes']
  assert hashlib.sha256(installed).hexdigest()==row['sha256']
  assert row['src']=='/'+row['installedSourcePath'].removeprefix('public/')
 original_preview=archive.read('sprites/shock-gauntlet-3q-draft-preview-384x256.png')
 assert original_preview==Path('public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png').read_bytes()
print('10 exact archived PNGs; immutable ZIP CRC and forge preview verified')
`;
 const result=spawnSync('python3',['-c',program],{encoding:'utf8',timeout:30_000});
 assert.equal(result.status,0,result.stderr||result.stdout);
 assert.match(result.stdout,/10 exact archived PNGs/);
});

test('the ten paths contain nine decoded RGBA images, with the original mask/phase duplicate explicit',async()=>{
 assert.equal(assets.length,10);
 assert.equal(new Set(assets.map(asset=>asset.sha256)).size,9);
 assert.equal(manifest.summary.originalConcepts,1);
 assert.equal(manifest.summary.derivativePngs,9);
 assert.equal(manifest.summary.archivePngEntries,10);
 assert.equal(manifest.summary.distinctPngContents,9);
 const mask=assets.find(asset=>asset.archiveEntry==='vfx/shock-gauntlet-emissive-red-mask-study.png');
 const phase=assets.find(asset=>asset.archiveEntry==='vfx/shock-gauntlet-light-pulse-phase-04.png');
 assert(mask&&phase);
 assert.notEqual(mask.id,phase.id);
 assert.equal(mask.sha256,phase.sha256);
 assert(fs.readFileSync(mask.installedSourcePath).equals(fs.readFileSync(phase.installedSourcePath)));
 for(const asset of assets){
  const raw=fs.readFileSync(asset.installedSourcePath);
  assert.equal(digest(raw),asset.sha256,asset.id);
  const image=await sharp(raw).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([image.info.width,image.info.height,image.info.channels],[asset.width,asset.height,4]);
  let transparent=0,visible=0;
  for(let i=3;i<image.data.length;i+=4){if(image.data[i]===0)transparent++;if(image.data[i]>=8)visible++;}
  assert(transparent>0&&visible>0,asset.id+' must contain visible pixels and real transparency');
 }
});

test('every existing source, preference, pack and codex record keeps its complete ordered baseline',()=>{
 const ids=new Set(baseline.assets.ids),packs=new Set(baseline.packs.ids);
 const projections={
  assets:library.RECENT_SPRITE_ASSETS_V85.filter(asset=>ids.has(asset.id)),
  preferred:library.RECENT_SPRITE_PREFERRED_V85.filter(asset=>ids.has(asset.id)),
  packs:library.RECENT_SPRITE_LIBRARY_V85.packs.filter(pack=>packs.has(pack.id)),
  codex:codex.RECENT_SPRITE_CODEX_V85.filter(record=>ids.has(record.source.id)),
 };
 for(const[key,records]of Object.entries(projections)){
  assert.equal(records.length,baseline[key].count,key);
  assert.equal(digest(JSON.stringify(records)),baseline[key].sha256,key+' complete ordered objects');
 }
 assert.equal(baseline.commit,'c452d231de2a7b9f6fc230d3723c43e55bad164e');
 assert.equal(baseline.assets.count,3158);
 assert.equal(baseline.preferred.count,2784);
 assert.equal(baseline.packs.count,78);
 // Project the immutable baseline in current order; unrelated later packs may
 // be added without changing any existing record or the exact V182 selection.
 const packIds=new Set(manifest.packs.map(pack=>pack.id));
 const added=library.RECENT_SPRITE_ASSETS_V85.filter(asset=>packIds.has(asset.packId));
 assert.deepEqual(added,assets);
 assert.deepEqual(codex.RECENT_SPRITE_CODEX_V85.filter(record=>packIds.has(record.source.packId)).map(record=>record.source),assets);
 assert.deepEqual(library.RECENT_SPRITE_LIBRARY_V85.packs.filter(pack=>packIds.has(pack.id)),manifest.packs);
 assert.equal(new Set(library.RECENT_SPRITE_ASSETS_V85.map(asset=>asset.id)).size,library.RECENT_SPRITE_ASSETS_V85.length);
 assert.equal(new Set(library.RECENT_SPRITE_LIBRARY_V85.packs.map(pack=>pack.id)).size,library.RECENT_SPRITE_LIBRARY_V85.packs.length);
 assert(assets.every(asset=>!ids.has(asset.id)));
 assert(manifest.packs.every(pack=>!packs.has(pack.id)));
 assert.equal(new Set(assets.map(asset=>asset.identityId)).size,10);
 assert(assets.every(asset=>!projections.assets.some(previous=>previous.identityId===asset.identityId)));
});

test('draft sources remain outside preference, character resolution and gameplay admission',()=>{
 assert.equal(library.recentSpritePreferredCountV85(manifest.packs[0].id),0);
 for(const asset of assets){
  assert.equal(asset.preferredVersion,false,asset.id);
  assert.equal(asset.selectionPolicy,'historical-draft-review-only');
  assert.equal(asset.runtimeUse,'source-library-review');
  assert.equal(asset.motionStatus,'single-pose-static');
  assert.equal(asset.canonicalFidelity,'not-certified-1-to-1');
  assert.equal(asset.humanArtValidated,false);
  assert.equal(asset.canonCertified,false);
  assert.equal(asset.rigReady,false);
  assert.equal(asset.animationReady,false);
  assert.equal(asset.gameplayIntegrated,false);
  for(const key of ['binding','registration','pivot','profileIds','matchWithoutProfile'])assert.equal(Object.hasOwn(asset,key),false);
  assert.equal(library.findImportedYautjaArtV85({assetId:asset.id,includeHistorical:true}),null);
  assert.equal(library.findImportedYautjaArtV85({identityId:asset.identityId,includeHistorical:true}),null);
  const record=codex.RECENT_SPRITE_CODEX_V85.find(record=>record.source.id===asset.id);
  assert(record);
  assert(record.constraints.some(text=>text.includes('Le détourage et les dérivations datent de la production initiale')));
  assert(!record.constraints.some(text=>text.startsWith('PNG natif')));
 }
});

test('each derivative compares to the same unaltered concept, without inventing independent parts or effects',()=>{
 const original=assets.find(asset=>asset.archiveEntry==='sprites/jotun-shock-gauntlet-original-3q-alpha-DRAFT.png');
 assert(original);
 const derivatives=assets.filter(asset=>asset!==original);
 assert.equal(derivatives.length,9);
 for(const derivative of derivatives){
  const comparisons=derivative.sourceReferences?.filter(reference=>typeof reference==='object')??[];
  assert.equal(comparisons.length,1,derivative.id);
  const reference=comparisons[0];
  assert.equal(reference.src,original.src);
  assert.equal(reference.sha256,original.sha256);
  assert.equal(reference.width,original.width);
  assert.equal(reference.height,original.height);
  assert.equal(digest(fs.readFileSync('public'+reference.src)),reference.sha256);
 }
 const html=loader.render('app/game/RecentSpriteLibraryV85.tsx',{onClose:()=>{}});
 assert(html.includes('data-recovered-pack="phg-v182-archive-sources"'));
 assert(html.includes('PHG V182 · Shock Gauntlet · archive provisoire'));
 assert(!html.includes(`data-selected-sprite-v85="${original.id}"`));
});
