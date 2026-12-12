import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs/promises';
import {inspectCurrentCatalogue20261203,loadCurrentCatalogue20261203,currentCatalogueTree20261203,nativeRuntimePins20261208} from '../scripts/materialize-current-prop-catalogue-20261203.mjs';

function fixture(count){
 const specs=Array.from({length:800},(_,index)=>{
  const stem='fixture-'+String(index).padStart(3,'0');
  return{id:'environment-prop-v19-jungle-plt-'+stem,
   masterPath:'art-source/v19/biome-decor/jungle/plt/masters/'+stem+'-chroma.webp',
   runtimePath:'public/game/assets/v19/biome-decor/jungle/plt/'+stem+'.webp',
   runtimeUrl:'/game/assets/v19/biome-decor/jungle/plt/'+stem+'.webp'};
 });
 const tree=new Map(),availableRuntimeIds=specs.slice(0,count).map(row=>row.id);
 for(const [index,spec]of specs.slice(0,count).entries())for(const file of [spec.masterPath,spec.runtimePath])
  tree.set(file,{mode:'100644',type:'blob',id:(index+1).toString(16).padStart(40,'0')});
 return{specs,availableRuntimeIds,tree};
}
test('the official native snapshot mounts every declared original and additive source without rewriting historical pins',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 const native=JSON.parse(await fs.readFile(new URL('../docs/v113-runtime-public-inputs.json',import.meta.url),'utf8'));
 const before=JSON.stringify(native),pins=nativeRuntimePins20261208(native,currentCatalogueTree20261203(root));
 const expectedPins=new Map();
 for(const row of [...native.originalRuntimeInputs,...native.assets,...native.provenance]){
  const previous=expectedPins.get(row.path);
  if(previous)assert.deepEqual(row,previous,'Conflicting native pin: '+row.path);
  else expectedPins.set(row.path,row);
  assert.deepEqual(pins.get(row.path),row,'Every declared native record retains its exact bytes and SHA-256: '+row.path);
 }
 assert.equal(pins.size,expectedPins.size);
 // Exact preserved prefix from public commit 455b76f5327291f5b05d4f60d91d3c4fe3e5279b,
 // docs/v113-runtime-public-inputs.json blob 24386f51125a8787ce73b024a877aad36a1fd6b9.
 // Later native PNG pins are additive; they do not replace these original records.
 const historicalPins=native.originalRuntimeInputs.slice(0,676);
 assert.equal(historicalPins.length,676);
 const canonicalHistoricalPins=JSON.stringify(historicalPins.map(({path,bytes,sha256})=>({path,bytes,sha256}))
  .sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0));
 assert.equal(createHash('sha256').update(canonicalHistoricalPins).digest('hex'),
  '628f134a4b8a453d7bab2a4fa337d51fffa2b57c88cde400c1029887e17810f0','The exact 676 historical native pins remain unchanged');
 const cntlip=native.originalRuntimeInputs.find(row=>row.path==='public/game/homeworld/city-v1/cntlip-service.webp');
 assert(cntlip,'The native Cnt’lip service is part of the original snapshot');
 assert.deepEqual(pins.get(cntlip.path),cntlip);
 assert.deepEqual(new Set(pins.keys()),new Set([...native.runtimeAssets,...native.assets.map(row=>row.path),...native.provenance.map(row=>row.path)]));
 assert.equal(JSON.stringify(native),before,'Materialization may not rewrite the original byte pins');
});
test('native snapshot materialization rejects unpinned, duplicated and nonregular inputs before mounting files',()=>{
 const file='public/game/fixture.webp',pin={path:file,bytes:12,sha256:'a'.repeat(64)};
 const native={schemaVersion:1,release:'V113',runtimeAssets:[file],originalRuntimeInputs:[pin],assets:[],provenance:[]};
 const tree=new Map([[file,{mode:'100644',type:'blob',id:'b'.repeat(40)}]]);
 assert.equal(nativeRuntimePins20261208(native,tree).size,1);
 assert.throws(()=>nativeRuntimePins20261208({...native,originalRuntimeInputs:[]},tree),/exact pin/);
 assert.throws(()=>nativeRuntimePins20261208({...native,runtimeAssets:[file,file]},tree),/Duplicate native runtime/);
 assert.throws(()=>nativeRuntimePins20261208({...native,assets:[pin]},tree),/Duplicate native source/);
 assert.throws(()=>nativeRuntimePins20261208({...native,provenance:[{...pin,path:'../outside.webp'}]},tree),/Unsafe native provenance/);
 assert.throws(()=>nativeRuntimePins20261208(native,new Map()),/Missing regular native/);
 assert.throws(()=>nativeRuntimePins20261208(native,new Map([[file,{mode:'120000',type:'blob',id:'b'.repeat(40)}]])),/Missing regular native/);
});
test('real current catalogue exports equal the complete regular HEAD pairs without a dated admission count',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 const {api}=await loadCurrentCatalogue20261203(root);
 const result=inspectCurrentCatalogue20261203({specs:api.ENVIRONMENT_PROP_SPECS,availableRuntimeIds:api.ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS,tree:currentCatalogueTree20261203(root)});
 assert.equal(result.specs,800);assert.equal(result.paths,1600);
 assert.equal(result.completePairs,api.ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS.length);
 assert.equal(result.admittedPaths.length,result.completePairs*2);
 assert(result.entries.every(row=>row.available===row.complete));
});
test('historical, intermediate and complete projections retain their own exact regular pairs',()=>{
 for(const count of [464,542,800]){
  const source=fixture(count),result=inspectCurrentCatalogue20261203(source);
  assert.equal(result.declaredAvailable,count);assert.equal(result.completePairs,count);
  assert.equal(result.incompleteOrAbsentPairs,800-count);assert.equal(result.admittedPaths.length,count*2);
 }
});
test('sparse absence cannot silently enlarge or reduce production availability',()=>{
 const missingMaster=fixture(542);missingMaster.tree.delete(missingMaster.specs[0].masterPath);
 assert.throws(()=>inspectCurrentCatalogue20261203(missingMaster),/availability must equal/);
 const missingRuntime=fixture(542);missingRuntime.tree.delete(missingRuntime.specs[0].runtimePath);
 assert.throws(()=>inspectCurrentCatalogue20261203(missingRuntime),/availability must equal/);
 const unadmittedComplete=fixture(542);unadmittedComplete.availableRuntimeIds.shift();
 assert.throws(()=>inspectCurrentCatalogue20261203(unadmittedComplete),/availability must equal/);
 const admittedAbsent=fixture(542);admittedAbsent.availableRuntimeIds.push(admittedAbsent.specs[799].id);
 assert.throws(()=>inspectCurrentCatalogue20261203(admittedAbsent),/availability must equal/);
});
test('foreign IDs, aliased paths and nonregular Git leaves cannot be admitted',()=>{
 const duplicate=fixture(800);duplicate.availableRuntimeIds.push(duplicate.availableRuntimeIds[0]);
 assert.throws(()=>inspectCurrentCatalogue20261203(duplicate),/Duplicate admitted/);
 const unknown=fixture(800);unknown.availableRuntimeIds.push('outside-the-catalogue');
 assert.throws(()=>inspectCurrentCatalogue20261203(unknown),/Unknown production/);
 const reused=fixture(800);reused.specs[1].masterPath=reused.specs[0].masterPath;
 assert.throws(()=>inspectCurrentCatalogue20261203(reused),/Aliased catalogue path/);
 for(const entry of [{mode:'120000',type:'blob',id:'a'.repeat(40)},{mode:'160000',type:'commit',id:'a'.repeat(40)}]){
  const source=fixture(800);source.tree.set(source.specs[0].runtimePath,entry);
  assert.throws(()=>inspectCurrentCatalogue20261203(source),/regular tracked blob/);
 }
});
test('traversal, external paths, PNG/master confusion and mismatched runtime URLs are rejected',()=>{
 for(const modify of [
  row=>{row.masterPath='art-source/v19/biome-decor/../foreign.webp';},
  row=>{row.masterPath='art-source/v19/biome-decor/jungle/source.png';},
  row=>{row.runtimePath='https://invalid.example/fixture.webp';},
  row=>{row.runtimeUrl='/game/assets/v19/biome-decor/other.webp';},
 ]){
  const source=fixture(800);modify(source.specs[0]);assert.throws(()=>inspectCurrentCatalogue20261203(source));
 }
});

test('the official declaration includes exactly the reviewed 1859 current asset inputs without deleting earlier inputs',async()=>{
 const root=new URL('../',import.meta.url),{api}=await loadCurrentCatalogue20261203(fileURLToPath(root));
 const registry=JSON.parse(await fs.readFile(new URL('docs/qa/biome-decor-source-png-inputs-20261203.json',root),'utf8'));
 const declaration=JSON.parse(await fs.readFile(new URL('scripts/runtime-v113-inputs.json',root),'utf8'));
 assert.equal(registry.files.length,258);
 const expected=new Set([...api.ENVIRONMENT_PROP_SPECS.flatMap(row=>[row.masterPath,row.runtimePath]),...registry.files.map(row=>row.path),registry.manifest.path]);
 assert.equal(expected.size,1859);
 const declared=new Set(declaration.sourceInputs);
 assert.equal(declared.size,declaration.sourceInputs.length);
 for(const file of expected)assert(declared.has(file),'Missing official current input: '+file);
 assert(declared.has('docs/qa/biome-decor-source-png-inputs-20261203.json'));
});
