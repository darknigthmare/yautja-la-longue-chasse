import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';
import { CITY_SUPPORT_V261 } from '../scripts/lib/modular-city-support-v261.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const sharpPath=createRequire(import.meta.url).resolve('sharp');
const owner='production/modular-weapons-20261207';
const snapshotPath=owner+'/existing-catalogue.json';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const writeJson=async(file,value)=>{await mkdir(join(file,'..'),{recursive:true});await writeFile(file,JSON.stringify(value,null,2)+'\n');};

async function fixture(t) {
  const directory=await mkdtemp(join(tmpdir(),'yautja-existing-catalogue-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  await mkdir(join(directory,'scripts','lib'),{recursive:true});
  for(const name of ['lib/modular-city-support-v261.mjs','build-modular-weapons.mjs','build-produced-arsenal-manifest.py'])
    await copyFile(join(root,'scripts',name),join(directory,'scripts',name));
  // The actual compiler always appends City after the authored fixture kits.
  // Provide its original receipts and PNGs even for deliberately invalid specs.
  const city=JSON.parse(await readFile(join(root,CITY_SUPPORT_V261.recordsPath),'utf8'));
  for(const name of [CITY_SUPPORT_V261.recordsPath,CITY_SUPPORT_V261.extractionPath,
    ...[city.asset,...city.kit.parts].map(record=>'public'+record.src)]) {
    await mkdir(join(directory,name,'..'),{recursive:true});
    await copyFile(join(root,name),join(directory,name));
  }
  const assets=[], originalBytes=new Map();
  for(const [index,id] of ['historic-sheath','historic-sword-open','historic-sword-folded'].entries()) {
    // Tiny deterministic test pixels, including a translucent fringe. These are
    // fixtures for the real extraction compiler, not replacement game artwork.
    const raw=Buffer.alloc(12*8*4);
    for(let y=1;y<=6;y++)for(let x=2;x<=9;x++){
      const offset=(y*12+x)*4;raw[offset]=70+index*30;raw[offset+1]=x*20;raw[offset+2]=y*30;raw[offset+3]=255;
    }
    raw.set([34,56,78,20],(3*12+1)*4);
    const bytes=await sharp(raw,{raw:{width:12,height:8,channels:4}}).png().toBuffer();
    const src='/assets/produced-arsenal/'+id+'.png';
    await mkdir(join(directory,'public/assets/produced-arsenal'),{recursive:true});
    await writeFile(join(directory,'public'+src),bytes);originalBytes.set(id,bytes);
    assets.push({id,src,width:12,height:8,bounds:{x:2,y:1,width:8,height:6},pivot:{x:6,y:4},
      pivotStatus:'historical-inspected-pivot',registration:{anchor:index?'hand-grip':'companion',
        rigPivot:{x:218,y:229},longSideRigPx:120,rotationDegrees:0,status:'working-placement'},
      sha256:digest(bytes),bytes:bytes.length,referenceIds:['historic-reference'],sourceUrls:['https://example.test/historic-reference'],
      revisionOf:index?'historic-source-v1':null,artStatus:'generated-unvalidated',canonicalFidelity:'not-certified-1-to-1',
      retentionProbe:{edition:'historical',values:[index,'unchanged']}});
  }
  const entry={id:'historic-sword',label:'Historical sword',family:'sword',character:'Test fixture',
    binding:{kind:'weapon',id:'sword'},referenceIds:['historic-reference'],sourceUrls:['https://example.test/historic-reference'],
    defaultAssetId:'historic-sword-open',visuals:[{assetId:'historic-sheath',role:'sheath',state:'default'},
      {assetId:'historic-sword-open',role:'main',state:'extended'},{assetId:'historic-sword-folded',role:'main',state:'folded'}],
    grouping:'weapon-with-companions',note:'Historical note and all unknown metadata must survive.',
    artStatus:'generated-unvalidated',canonicalFidelity:'not-certified-1-to-1',balanceSource:'la-longue-chasse-game-design',
    retentionProbe:{edition:'historical',values:['not-a-new-inventory-item']}};
  const catalogue={schemaVersion:1,assets,entries:[entry]};
  const weapons=assets.slice(1).map(asset=>({id:asset.id,modelId:entry.id,catalogueSource:snapshotPath,
    label:'Working kit label may differ',family:'sword',character:entry.character,binding:'sword',source:'public'+asset.src,
    sourceUrls:asset.sourceUrls,pivot:asset.pivot,registration:asset.registration,
    state:entry.visuals.find(view=>view.assetId===asset.id).state,note:'Extraction only',
    parts:[{id:'edge',label:'Edge',pivot:{x:6,y:4},region:{type:'rect',x:2,y:1,width:4,height:6},role:'blade'},
      {id:'body',label:'Body',pivot:{x:6,y:4},region:{type:'remainder'},role:'body'}]}));
  const spec={schemaVersion:1,weapons};
  await writeJson(join(directory,snapshotPath),catalogue);
  await writeJson(join(directory,owner,'spec.json'),spec);
  await writeJson(join(directory,'baseline.json'),catalogue);
  await writeJson(join(directory,'app/game/data/producedArsenal.json'),catalogue);
  return {directory,catalogue,spec,originalBytes};
}

function compile(f,check=false) {
  return spawnSync(process.execPath,[join(f.directory,'scripts/build-modular-weapons.mjs'),...(check?['--check']:[])],
    {encoding:'utf8',env:{...process.env,YAUTJA_WEAPON_SHARP:sharpPath},maxBuffer:2*1024*1024});
}
function merge(f,twice=false) {
  const code=`import importlib.util,json,sys
from pathlib import Path
root=Path(sys.argv[1])
spec=importlib.util.spec_from_file_location('builder',root/'scripts/build-produced-arsenal-manifest.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
result=m.include_modular_weapon_arsenal(json.loads((root/'baseline.json').read_text()),root)
if sys.argv[2]=='twice': result=m.include_modular_weapon_arsenal(result,root)
print(json.dumps(result,ensure_ascii=False))`;
  return spawnSync('python3',['-c',code,f.directory,twice?'twice':'once'],{encoding:'utf8',maxBuffer:2*1024*1024});
}
async function readJson(f,relative){return JSON.parse(await readFile(join(f.directory,relative),'utf8'));}
async function fixtureKits(f){
  const installed=await readJson(f,'app/game/data/modularWeaponKits.json');
  const city=await readJson(f,CITY_SUPPORT_V261.recordsPath);
  assert.deepEqual(installed.kits.at(-1),city.kit,'the pinned City kit must be installed intact and last');
  assert.equal(installed.kits.filter(k=>k.id===city.kit.id).length,1);
  // Only the extraction performed by this fixture owns the historical test PNGs.
  return {...installed,kits:installed.kits.slice(0,-1)};
}
function succeeds(result){assert.equal(result.status,0,result.stderr||result.stdout);}

async function runtime(catalogue,kits) {
  const bundle=await build({stdin:{contents:`export * from './app/game/producedArsenal.ts';
    export * from './app/game/modularWeapons.ts';
    export {defaultSave,exportSave,parseSaveImport} from './app/game/save.ts';
    export {WEAPONS,GEAR} from './app/game/data.ts';`,resolveDir:root,loader:'ts'},bundle:true,write:false,
    format:'esm',platform:'node',target:'es2022',logLevel:'silent',plugins:[{name:'fixture-manifests',setup(b){
      b.onLoad({filter:/app\/game\/data\/producedArsenal\.json$/},()=>({contents:JSON.stringify(catalogue),loader:'json'}));
      b.onLoad({filter:/app\/game\/data\/modularWeaponKits\.json$/},()=>({contents:JSON.stringify(kits),loader:'json'}));
    }}]});
  return import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
}

test('the real extraction and catalogue merge retain one historical model, its companion and native bytes across two kits',async t=>{
  const f=await fixture(t);succeeds(compile(f));succeeds(compile(f,true));
  const compiled=await readJson(f,owner+'/compiled-arsenal.json');
  assert.deepEqual(compiled,f.catalogue,'every historical field, including unrelated metadata, is retained verbatim');
  const kits=await fixtureKits(f);
  assert.equal(kits.kits.length,2);
  assert.deepEqual(kits.kits.map(k=>[k.id,k.modelId,k.visualId]),[
    ['historic-sword-open','historic-sword','historic-sword-open'],['historic-sword-folded','historic-sword','historic-sword-folded']]);
  for(const asset of f.catalogue.assets)
    assert.ok((await readFile(join(f.directory,'public'+asset.src))).equals(f.originalBytes.get(asset.id)),asset.id+' bytes unchanged');
  const merged=merge(f,true);succeeds(merged);
  assert.deepEqual(JSON.parse(merged.stdout),f.catalogue,'both initial and repeated merges retain the old objects and order');
  const m=await runtime(JSON.parse(merged.stdout),kits);
  assert.equal(m.MODULAR_WEAPON_KITS.length,2);
  const supplemental=JSON.parse(await readFile(join(root,'app/game/data/spidermanSkinnerArsenalV1.json'),'utf8'));
  assert.deepEqual(m.PRODUCED_ARSENAL.map(item=>item.id).sort(),
    ['historic-sword',...supplemental.entries.map(item=>item.id)].sort());
  for(const kit of m.MODULAR_WEAPON_KITS){
    const {data:master}=await sharp(f.originalBytes.get(kit.visualId)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const restored=Buffer.alloc(master.length),owners=new Set();
    for(const {part,matrix} of m.solveModularWeapon(kit)){
      assert.deepEqual(matrix,{a:1,b:0,c:0,d:1,e:part.sourceRect.x,f:part.sourceRect.y});
      const bytes=await readFile(join(f.directory,'public'+part.src));assert.equal(digest(bytes),part.sha256);
      const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
        const from=(y*info.width+x)*4;if(!data[from+3])continue;
        const pixel=(y+part.sourceRect.y)*kit.width+x+part.sourceRect.x;
        assert.equal(owners.has(pixel),false,'each native visible pixel has one owner');owners.add(pixel);
        data.copy(restored,pixel*4,from,from+4);
      }
    }
    assert.ok(restored.equals(master),'native opaque and translucent pixels recompose exactly');
  }
});

test('equipping and the real campaign export/import preserve model identity while each state selects its own kit',async t=>{
  const f=await fixture(t);succeeds(compile(f));const merged=merge(f);succeeds(merged);
  const m=await runtime(JSON.parse(merged.stdout),await fixtureKits(f));
  const save=m.defaultSave('2026-12-08T12:00:00Z');
  save.inventory.unlockedWeaponIds=m.WEAPONS.map(w=>w.id);save.inventory.unlockedGearIds=m.GEAR.map(g=>g.id);
  const equipped=m.equipProducedArsenal(save,'historic-sword');assert.equal(equipped.ok,true);
  assert.strictEqual(equipped.save.inventory,save.inventory,'a kit never grants or replaces inventory');
  assert.equal(equipped.save.appearance.producedArsenalSelections.sword,'historic-sword');
  assert.equal(m.equipProducedArsenal(save,'historic-sword-open').failure,'unknown-item','the image is not another weapon');
  const imported=m.parseSaveImport(m.exportSave(equipped.save));assert.equal(imported.failure,null);
  assert.equal(imported.save.appearance.producedArsenalSelections.sword,'historic-sword');
  assert.deepEqual(imported.save.loadout.weaponIds,equipped.save.loadout.weaponIds);
  for(const [state,visualId] of [['extended','historic-sword-open'],['folded','historic-sword-folded']]){
    const visual=m.producedArsenalVisualFor(imported.save.appearance,'sword',state);
    assert.equal(visual.id,visualId);assert.equal(m.modularWeaponKit(visual.id).modelId,'historic-sword');
  }
  assert.equal(m.producedArsenalById('historic-sword').visuals.filter(v=>v.role==='sheath').length,1);
});

test('reuse rejects changed native bytes, geometry, pivots, registration and ambiguous catalogue ownership',async t=>{
  const cases=[
    ['sha',f=>{f.catalogue.assets[1].sha256='0'.repeat(64);},/Catalogue asset bytes differ/],
    ['dimensions',f=>{f.catalogue.assets[1].width++;},/Catalogue asset dimensions differ/],
    ['bounds',f=>{f.catalogue.assets[1].bounds.width--;},/Catalogue asset bounds differ/],
    ['pivot',f=>{f.spec.weapons[0].pivot={x:5,y:4};},/Catalogue pivot\/registration differs/],
    ['registration',f=>{f.spec.weapons[0].registration={...f.spec.weapons[0].registration,longSideRigPx:121};},/Catalogue pivot\/registration differs/],
    ['muzzle',f=>{f.spec.weapons[0].muzzle={x:10,y:4};},/Catalogue pivot\/registration differs/],
    ['missing companion',f=>{f.catalogue.assets.shift();},/Ambiguous\/missing catalogue view/],
    ['duplicate asset',f=>{f.catalogue.assets.push(structuredClone(f.catalogue.assets[0]));},/Ambiguous\/invalid catalogue asset/],
    ['duplicate model',f=>{f.catalogue.entries.push(structuredClone(f.catalogue.entries[0]));},/Ambiguous\/invalid catalogue entry/],
    ['duplicate view ownership',f=>{f.catalogue.entries[0].visuals.push({...f.catalogue.entries[0].visuals[1]});},/Ambiguous\/missing catalogue view/],
    ['unknown model',f=>{f.spec.weapons[0].modelId='not-in-the-snapshot';},/Missing\/mismatched catalogue identity/],
    ['wrong state',f=>{f.spec.weapons[0].state='folded';},/Ambiguous\/missing catalogue view/],
    ['duplicate kit',f=>{f.spec.weapons.push(structuredClone(f.spec.weapons[0]));},/Invalid\/duplicate weapon/],
  ];
  for(const [name,mutate,error] of cases){
    const f=await fixture(t);mutate(f);
    await writeJson(join(f.directory,snapshotPath),f.catalogue);await writeJson(join(f.directory,owner,'spec.json'),f.spec);
    const result=compile(f);assert.notEqual(result.status,0,name);assert.match(result.stderr,error,name);
    for(const [id,bytes] of f.originalBytes)
      assert.ok((await readFile(join(f.directory,'public/assets/produced-arsenal/'+id+'.png'))).equals(bytes),name+': no master rewrite on failure');
  }
});

test('two valid source snapshots cannot give the same compiled model or companion divergent metadata',async t=>{
  for(const kind of ['entry','asset']){
    const f=await fixture(t),other=structuredClone(f.catalogue),otherPath=owner+'/other-catalogue.json';
    if(kind==='entry')other.entries[0].note='Divergent historical note';
    else other.assets[0].retentionProbe.edition='Divergent companion metadata';
    f.spec.weapons[1].catalogueSource=otherPath;
    await writeJson(join(f.directory,otherPath),other);await writeJson(join(f.directory,owner,'spec.json'),f.spec);
    const result=compile(f);assert.notEqual(result.status,0);assert.match(result.stderr,new RegExp('Divergent compiled '+kind));
  }
});

test('a later independent identity cannot overwrite the PNG of a reused historical companion before a collision is rejected',async t=>{
  const f=await fixture(t),claim={...f.spec.weapons[0],id:'historic-sheath'};
  delete claim.modelId;delete claim.catalogueSource;
  f.spec.weapons=[f.spec.weapons[0],claim];
  await writeJson(join(f.directory,owner,'spec.json'),f.spec);
  const result=compile(f);assert.notEqual(result.status,0);assert.match(result.stderr,/Divergent compiled asset/);
  assert.ok((await readFile(join(f.directory,'public/assets/produced-arsenal/historic-sheath.png'))).equals(f.originalBytes.get('historic-sheath')),
    'the conflicting non-reuse path must fail before rewriting the historical PNG');
});

test('the historical merge refuses record divergence, duplicate compiled identities and a stale source snapshot',async t=>{
  for(const kind of ['entry','asset','duplicate','stale']){
    const f=await fixture(t);succeeds(compile(f));
    const compiled=await readJson(f,owner+'/compiled-arsenal.json');
    if(kind==='entry')compiled.entries[0].note='This must never overwrite the historical record';
    if(kind==='asset')compiled.assets[0].registration.longSideRigPx++;
    if(kind==='duplicate')compiled.assets.push({...compiled.assets[0]});
    await writeJson(join(f.directory,owner,'compiled-arsenal.json'),compiled);
    if(kind==='stale')await writeFile(join(f.directory,snapshotPath),JSON.stringify(f.catalogue));
    const result=merge(f);assert.notEqual(result.status,0);
    assert.match(result.stderr,kind==='stale'?/Stale modular-weapon catalogue verification/:
      kind==='duplicate'?/Duplicate compiled modular assets/:/Divergent historical modular/);
    assert.deepEqual(await readJson(f,'app/game/data/producedArsenal.json'),f.catalogue,'merging never writes into the installed catalogue');
  }
});

test('the runtime accepts distinct model identities but rejects duplicate visual ownership and invalid model IDs',async t=>{
  const f=await fixture(t);succeeds(compile(f));const raw=await fixtureKits(f);
  const m=await runtime(f.catalogue,raw);assert.equal(m.compileModularWeaponKits(raw).length,2);
  for(const modelId of ['',null,'../historic-sword',42]){
    const bad=structuredClone(raw.kits[0]);bad.modelId=modelId;
    assert.equal(m.compileModularWeaponKits({schemaVersion:1,kits:[bad]}).length,0);
  }
  const duplicate=structuredClone(raw.kits[0]);duplicate.id='different-kit-claiming-the-same-visual';
  assert.equal(m.compileModularWeaponKits({schemaVersion:1,kits:[raw.kits[0],duplicate]}).length,0,
    'ambiguous visual ownership invalidates both claims');
});

test('the non-reuse path still creates an independent model and deterministic outputs without reading a catalogue source',async t=>{
  const f=await fixture(t),legacy={...f.spec.weapons[0],id:'independent-sword'};
  delete legacy.modelId;delete legacy.catalogueSource;
  f.spec.weapons=[legacy];await writeJson(join(f.directory,owner,'spec.json'),f.spec);
  await rm(join(f.directory,snapshotPath));
  succeeds(compile(f));succeeds(compile(f,true));
  const compiled=await readJson(f,owner+'/compiled-arsenal.json'),kits=await fixtureKits(f);
  assert.equal(compiled.entries.length,1);assert.equal(compiled.entries[0].id,'independent-sword');
  assert.equal(kits.kits[0].modelId,'independent-sword');assert.equal(kits.kits[0].visualId,'independent-sword');
  assert.equal(compiled.assets[0].sha256,digest(f.originalBytes.get('historic-sword-open')));
  assert.equal((await readJson(f,owner+'/verification.json')).catalogueSources,undefined,'legacy receipt shape is unchanged');
});
