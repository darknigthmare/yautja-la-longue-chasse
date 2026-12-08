#!/usr/bin/env node
/** Current HEAD V19 admission. The dated 20261120 helper and historical pins stay unchanged. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const OUTPUT='outputs/qa-asset-raccords-20261120';
const DECLARATION='scripts/runtime-v113-inputs.json';
const NATIVE_DECLARATION='docs/v113-runtime-public-inputs.json';
const PNG_REGISTRY='docs/qa/biome-decor-source-png-inputs-20261203.json';
const PNG_REGISTRY_BLOB='f5a0a88e41742a6807abb2b2b0957bd92c945e01';
const local=file=>typeof file==='string'&&/^[A-Za-z0-9._/-]+$/.test(file)&&!path.isAbsolute(file)&&file.split('/').every(part=>part&&part!=='.'&&part!=='..');
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const blob=raw=>createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
const git=(root,args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']}).trim();
/** The official snapshot verifies these original bytes, so a sparse checkout
 * must mount their complete declared set before invoking that snapshot. */
export function nativeRuntimePins20261208(native,tree){
 assert(native?.schemaVersion===1&&native.release==='V113');
 for(const key of ['runtimeAssets','originalRuntimeInputs','assets','provenance'])assert(Array.isArray(native[key]),key);
 const runtime=new Set(native.runtimeAssets);assert.equal(runtime.size,native.runtimeAssets.length,'Duplicate native runtime path');
 const originals=new Map();
 for(const row of native.originalRuntimeInputs){
  assert(local(row.path)&&row.path.startsWith('public/')&&runtime.has(row.path),'Unexpected original native input');
  assert(!originals.has(row.path),'Duplicate original native pin');originals.set(row.path,row);
 }
 assert.equal(originals.size,runtime.size,'Every original native runtime path needs its exact pin');
 const pins=new Map(originals);
 for(const [kind,rows]of [['asset',native.assets],['provenance',native.provenance]])for(const row of rows){
  assert(local(row.path)&&(kind==='asset'?row.path.startsWith('public/'):
   row.path.startsWith('art-source/v113/')||row.path.startsWith('docs/suivi-production/v113')),'Unsafe native provenance path');
  assert(!pins.has(row.path),'Duplicate native source path');pins.set(row.path,row);
 }
 for(const [file,row]of pins){
  assert(Number.isSafeInteger(row.bytes)&&row.bytes>0&&/^[a-f0-9]{64}$/.test(row.sha256),'Invalid native byte pin: '+file);
  const entry=tree.get(file);assert(entry&&entry.type==='blob'&&['100644','100755'].includes(entry.mode),'Missing regular native Git leaf: '+file);
 }
 return pins;
}
export function currentCatalogueTree20261203(root=ROOT){
 const commit=git(root,['rev-parse','HEAD']);
 const rows=git(root,['ls-tree','-r','-z','--full-tree',commit]).split('\0').filter(Boolean).map(line=>{
  const at=line.indexOf('\t'),[mode,type,id]=line.slice(0,at).split(' ');
  return[line.slice(at+1),{mode,type,id}];
 });
 return new Map(rows);
}
/** Compare every candidate with actual regular Git leaves before sparse files are mounted. */
export function inspectCurrentCatalogue20261203({specs,availableRuntimeIds,tree}){
 assert(Array.isArray(specs)&&specs.length===800,'The existing V19 catalogue must retain its 800 candidates');
 assert(Array.isArray(availableRuntimeIds)&&tree instanceof Map);
 const ids=new Set(specs.map(row=>row.id)),available=new Set(availableRuntimeIds);
 assert.equal(ids.size,specs.length,'Duplicate catalogue ID');
 assert.equal(available.size,availableRuntimeIds.length,'Duplicate admitted ID');
 for(const id of available)assert(ids.has(id),'Unknown production availability ID: '+id);
 const paths=new Set(),presence=[],admittedPaths=[];
 for(const spec of specs){
  assert(typeof spec.id==='string'&&spec.id.length>0&&spec.id.length<=256);
  assert(spec.masterPath.includes('/masters/')&&spec.masterPath.endsWith('-chroma.webp'),'The canonical source is the catalogue master WEBP');
  assert.equal(spec.runtimeUrl,spec.runtimePath.slice('public'.length),'Runtime URL differs from its declared current leaf');
  const fields=[['master',spec.masterPath,'art-source/v19/biome-decor/'],['runtime',spec.runtimePath,'public/game/assets/v19/biome-decor/']];
  const pair={id:spec.id,available:available.has(spec.id)};
  for(const [role,file,prefix]of fields){
   assert(local(file)&&file.startsWith(prefix)&&file.endsWith('.webp'),'Unsafe '+role+' catalogue path: '+file);
   assert(!paths.has(file),'Aliased catalogue path: '+file);paths.add(file);
   const entry=tree.get(file);
   if(entry)assert(entry.type==='blob'&&['100644','100755'].includes(entry.mode)&&/^[a-f0-9]{40}$/.test(entry.id),'A catalogue leaf must be a regular tracked blob: '+file);
   pair[role]={path:file,mode:entry?.mode??null,gitBlob:entry?.id??null};
  }
  pair.complete=Boolean(pair.master.gitBlob&&pair.runtime.gitBlob);
  assert.equal(pair.available,pair.complete,'Production availability must equal the complete regular HEAD pairs: '+spec.id);
  if(pair.available)admittedPaths.push(spec.masterPath,spec.runtimePath);
  presence.push(pair);
 }
 assert.equal(paths.size,1600);
 assert.equal(admittedPaths.length,available.size*2);
 return{specs:specs.length,paths:paths.size,declaredAvailable:available.size,completePairs:presence.filter(row=>row.complete).length,
  incompleteOrAbsentPairs:presence.filter(row=>!row.complete).length,admittedPaths:[...admittedPaths].sort(),entries:presence};
}
export async function loadCurrentCatalogue20261203(root=ROOT){
 const {build}=await import('esbuild');
 const result=await build({absWorkingDir:root,stdin:{contents:"export {ENVIRONMENT_PROP_SPECS} from './app/game/environmentPropCatalogue'; export {ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS} from './app/game/environmentPropAvailabilityData'; export {HOMEWORLD_PASSAGE_BRIDGE_V67,HOMEWORLD_PASSAGES_V67} from './app/game/systems/homeworldPassageV67'; export {HOMEWORLD_REGIONS_V68,REGION_FAUNA_ART_V68} from './app/game/systems/homeworldRegionsV68'; export {gauntletRigSpriteV139} from './app/game/systems/gauntletRigSpritesV139';",resolveDir:root,loader:'ts'},
  bundle:true,platform:'node',format:'esm',write:false,metafile:true,logLevel:'silent'});
 const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
 const sourceFiles=Object.keys(result.metafile.inputs).filter(file=>file!=='<stdin>').sort();
 assert(sourceFiles.length>0&&sourceFiles.every(file=>local(file)&&!file.startsWith('node_modules/')),'Only tracked repository source may define this projection');
 return{api,sourceFiles};
}
async function fingerprint(root,file,tree){
 assert(local(file));
 const absolute=path.join(root,file),entry=tree.get(file),stat=await fs.lstat(absolute);
 assert(entry&&entry.type==='blob'&&['100644','100755'].includes(entry.mode),'Missing regular HEAD blob: '+file);
 assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=64*1024*1024,'Invalid current input: '+file);
 assert.equal(await fs.realpath(absolute),absolute,'Input traverses a symlink: '+file);
 const raw=await fs.readFile(absolute),record={path:file,mode:entry.mode,bytes:raw.length,sha256:sha(raw),gitBlob:blob(raw)};
 assert.equal(record.gitBlob,entry.id,'Mounted input differs from HEAD: '+file);
 return record;
}
export async function materializeCurrentCatalogue20261203(root=ROOT){
 root=await fs.realpath(root);
 const sourceCommit=git(root,['rev-parse','HEAD']),sourceAppTree=git(root,['rev-parse','HEAD:app']);
 assert.match(sourceCommit,/^[a-f0-9]{40}$/);assert.match(sourceAppTree,/^[a-f0-9]{40}$/);
 for(const key of ['SOURCE_COMMIT','ASSET_RACCORDS_SOURCE_COMMIT','ENVIRONMENT_PROP_RACCORD_SOURCE_COMMIT'])if(process.env[key])assert.equal(process.env[key],sourceCommit,'Source pin differs: '+key);
 assert.equal(git(root,['config','--bool','--default','false','--get','core.sparseCheckoutCone']),'false','Non-cone sparse checkout required');
 const tree=currentCatalogueTree20261203(root),{api,sourceFiles}=await loadCurrentCatalogue20261203(root);
 const nativeDeclarationBefore=await fingerprint(root,NATIVE_DECLARATION,tree);
 const nativeDeclaration=JSON.parse(await fs.readFile(path.join(root,NATIVE_DECLARATION),'utf8'));
 const nativePins=nativeRuntimePins20261208(nativeDeclaration,tree);
 const sourceBefore=await Promise.all(sourceFiles.map(file=>fingerprint(root,file,tree)));
 const inspected=inspectCurrentCatalogue20261203({specs:api.ENVIRONMENT_PROP_SPECS,availableRuntimeIds:api.ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS,tree});
 execFileSync('git',['sparse-checkout','add','--stdin'],{cwd:root,input:'/'+PNG_REGISTRY+'\n',stdio:['pipe','inherit','inherit']});
 const pngRegistryBefore=await fingerprint(root,PNG_REGISTRY,tree);assert.equal(pngRegistryBefore.gitBlob,PNG_REGISTRY_BLOB,'Reviewed PNG registry changed');
 const pngRegistry=JSON.parse(await fs.readFile(path.join(root,PNG_REGISTRY),'utf8'));
 assert(pngRegistry.files.length===258&&pngRegistry.totalFiles===258,'The reviewed original batch contains exactly 258 PNGs');
 const originalPins=new Map();
 for(const row of pngRegistry.files){
  assert(local(row.path)&&row.path.startsWith('art-source/v19/biome-decor/batches/2026-12-03-complements/sources/')&&row.path.endsWith('.png'));
  assert(!originalPins.has(row.path)&&Number.isSafeInteger(row.bytes)&&row.bytes>0&&row.mode==='100644'&&/^[a-f0-9]{40}$/.test(row.gitBlob)&&/^[a-f0-9]{64}$/.test(row.sha256Declared));
  originalPins.set(row.path,row);
 }
 const batch=pngRegistry.manifest;assert.equal(batch.path,'art-source/v19/biome-decor/batches/2026-12-03-complements/manifest.json');
 assert.equal(batch.gitBlob,'f03964ad0e95754f7ba14455adf3c171d3bd7ead');originalPins.set(batch.path,batch);
 const currentInputPaths=[...new Set([...inspected.admittedPaths,...originalPins.keys()])].sort();
 assert.equal(currentInputPaths.length,1859,'The composed current source must contain 800 master/runtime pairs and 259 original-batch inputs');
 const declarationBefore=await fingerprint(root,DECLARATION,tree),declaration=JSON.parse(await fs.readFile(path.join(root,DECLARATION),'utf8'));
 assert(declaration.schemaVersion===1&&declaration.release==='V113'&&Array.isArray(declaration.sourceInputs));
 const declared=new Set(declaration.sourceInputs);assert.equal(declared.size,declaration.sourceInputs.length);
 for(const file of [...currentInputPaths,PNG_REGISTRY])assert(declared.has(file),'Current catalogue leaf is absent from official snapshot declaration: '+file);
 const nativeUrls=[api.HOMEWORLD_PASSAGE_BRIDGE_V67.src,...Object.values(api.HOMEWORLD_PASSAGES_V67).map(row=>row.panorama),
  ...Object.values(api.HOMEWORLD_REGIONS_V68).map(row=>row.panorama),...Object.values(api.REGION_FAUNA_ART_V68).map(row=>row.src)];
 for(const id of ['city-hunter','jungle-hunter'])for(const part of ['base','lid'])nativeUrls.push(api.gauntletRigSpriteV139(id,part));
 const nativePaths=nativeUrls.map(url=>{assert(typeof url==='string'&&url.startsWith('/game/'));const file='public'+url;assert(local(file));return file;});
 const files=[...new Set([...currentInputPaths,...nativePaths,...nativePins.keys()])].sort();
 for(const file of files){const entry=tree.get(file);assert(entry&&entry.type==='blob'&&['100644','100755'].includes(entry.mode),'Missing native HEAD input: '+file);}
 execFileSync('git',['sparse-checkout','add','--stdin'],{cwd:root,input:files.map(file=>'/'+file).join('\n')+'\n',stdio:['pipe','inherit','inherit']});
 const entries=[];for(const file of files){
  const row=await fingerprint(root,file,tree),pin=originalPins.get(file);
  if(pin){assert.equal(row.gitBlob,pin.gitBlob,'Original batch HEAD pin changed: '+file);assert.equal(row.mode,pin.mode);assert.equal(row.bytes,pin.bytes);if(pin.sha256Declared)assert.equal(row.sha256,pin.sha256Declared,'Original PNG metadata differs: '+file);}
  const nativePin=nativePins.get(file);
  if(nativePin){assert.equal(row.bytes,nativePin.bytes,'Original V113 native size changed: '+file);assert.equal(row.sha256,nativePin.sha256,'Original V113 native bytes changed: '+file);}
  entries.push(row);
 }
 const actual=new Map(entries.map(row=>[row.path,row])),specs=new Map(api.ENVIRONMENT_PROP_SPECS.map(row=>[row.id,row]));
 const batchData=JSON.parse(await fs.readFile(path.join(root,batch.path),'utf8'));
 assert(batchData.schemaVersion===1&&batchData.packVersion===19&&batchData.count===258&&batchData.assets.length===258);
 const seenOriginals=new Set();
 for(const row of batchData.assets){
  const spec=specs.get(row.id),pin=originalPins.get(row.source?.path);assert(spec&&pin&&pin.id===row.id&&!seenOriginals.has(row.id));seenOriginals.add(row.id);
  assert.equal(row.master.path,spec.masterPath);assert.equal(row.runtime.path,spec.runtimePath);
  for(const entry of [row.source,row.master,row.runtime]){const mounted=actual.get(entry.path);assert(mounted,'Batch leaf was not materialized');assert.equal(mounted.bytes,entry.bytes);assert.equal(mounted.sha256,entry.sha256,'Batch digest differs: '+entry.path);}
 }
 assert.equal(seenOriginals.size,258);
 const sourceAfter=await Promise.all(sourceFiles.map(file=>fingerprint(root,file,tree)));
 assert.deepEqual(sourceAfter,sourceBefore,'Projection sources changed during materialization');
 assert.deepEqual(await fingerprint(root,DECLARATION,tree),declarationBefore,'Snapshot declaration changed during materialization');
 assert.deepEqual(await fingerprint(root,PNG_REGISTRY,tree),pngRegistryBefore,'PNG registry changed during materialization');
 assert.deepEqual(await fingerprint(root,NATIVE_DECLARATION,tree),nativeDeclarationBefore,'Original V113 native declaration changed during materialization');
 assert.equal(git(root,['rev-parse','HEAD']),sourceCommit);assert.equal(git(root,['rev-parse','HEAD:app']),sourceAppTree);
 const out=path.join(root,OUTPUT);await fs.mkdir(out,{recursive:true});
 const outStat=await fs.lstat(out);assert(outStat.isDirectory()&&!outStat.isSymbolicLink()&&await fs.realpath(out)===out);
 const presence={schemaVersion:1,schema:'yautja.current-v19-catalogue-presence.v1',sourceCommit,sourceAppTree,
  scope:'All 800 current V19 candidates are compared with 1600 exact master-WEBP/runtime-WEBP Git leaves. The production projection must equal complete regular pairs; sparse absence is never treated as missing production art. Original generation PNGs and artistic review remain separate.',
  ...inspected};
 const materialization={schemaVersion:1,schema:'yautja.current-v19-materialization.v1',status:'PASS',sourceCommit,sourceAppTree,
  scope:'Exact currently declared master/runtime pairs and unchanged adjacent native scene inputs, materialized before the official snapshot. No new availability, pixel changes, substitutes, historical pin changes or artistic approval.',
  files:entries.length,bytes:entries.reduce((sum,row)=>sum+row.bytes,0),substituteAssets:false,immutablePublicPinsVerified:0,humanArtReview:false,canonCertified:false,
  v113NativePinsVerified:nativePins.size,v113NativeDeclaration:nativeDeclarationBefore,
  declaredPairs:inspected.declaredAvailable,declaredPairFiles:inspected.admittedPaths.length,currentCatalogueInputs:currentInputPaths.length,originalPngFiles:258,batchManifest:actual.get(batch.path),pngRegistry:pngRegistryBefore,declaration:declarationBefore,sourceBefore,sourceAfter,entries};
 for(const [name,value]of [['catalogue-presence.json',presence],['materialization-catalogue.json',materialization],['current-catalogue-inputs-20261203.json',materialization]])
  await fs.writeFile(path.join(out,name),JSON.stringify(value,null,2)+'\n');
 console.log(JSON.stringify({status:'PASS',sourceCommit,sourceAppTree,declaredPairs:inspected.declaredAvailable,declaredPairFiles:inspected.admittedPaths.length,currentCatalogueInputs:1859,originalPngFiles:258,files:entries.length,bytes:materialization.bytes,sourceInputsUnchanged:true,substituteAssets:false}));
 return{presence,materialization};
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 assert.equal(process.argv.length,2,'No unreviewed path or count override is supported');
 await materializeCurrentCatalogue20261203();
}
