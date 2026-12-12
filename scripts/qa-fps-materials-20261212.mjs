/**
 * Compare the same static FPS renderer inputs in Chromium against the parent
 * revision. Reuse the shipped fixture, including its drawImage spy, duplicate
 * frame check and suppression control. No game state, interaction or art approval.
 *
 * node scripts/qa-fps-materials-20261212.mjs [--before] [--save=qa]
 * FPS_MODELS=comma-separated-model-identifiers adds extra catalogue cases.
 * Without --save a diagnostic run writes to a fresh temp dir. --save requires
 * the full v2 set, every expected mapping and a fresh output directory.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir='production/fps-materials-20261212';
const script='scripts/qa-fps-materials-20261212.mjs';
const fixture='tests/browser/fps-reference-20261212.fixture.tsx';
const base='0332dcdfbfc5d1f993d9569f13a147b2b9fed5b8';
const beforeOnly=process.argv.includes('--before');
const save=process.argv.find(s=>s.startsWith('--save='))?.slice(7);
if(save!==undefined) assert.match(save,/^[a-z0-9][a-z0-9-]*$/);
const output=save?path.join(root,dir,save):await mkdtemp(path.join(tmpdir(),'llc-fps-'));
if(save) {
  await mkdir(path.join(root,dir),{recursive:true});
  await mkdir(output); // require a new path, preserving previous evidence
}
console.log('Output',output);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:40*1024*1024});
const read=relative=>readFile(path.join(root,relative));
const gitFiles=new Map(git('ls-tree','-rz',base,'--',fixture,'app/game','public/assets','public/game/assets','public/game/amengi-v1','package.json','package-lock.json')
  .toString().split('\0').filter(Boolean).map(line=>{const [info,file]=line.split('\t');return [file,info.split(' ')[2]];}));
const formats={'reference-4x3':[640,480],desktop:[1280,720],'portrait-tall':[390,844]};
const families=['classic','avp','feral'];
const cases=[
  ['weapon:rifle','Burner de Broken Tusk','rifle'],
  ['weapon:plasma-caster','Commande du canon','wrist-computer','charge'],
  ['weapon:wristblades','Lames de poignet','wristblades','idle','extended'],
  ['weapon:wristblades','Médicomp','medicomp','heal','extended'],
  ['weapon:combistick','Combistick'],['weapon:smart-disc','Disque'],['weapon:sword','Épée'],['gear:netgun','Lance-filet'],
  ['model:ahab-engineer-gun','Ahab'],['model:wolf-plasma-pistol-avpr','Wolf'],
  ['model:net-gun-phg','Lance-filet PHG'],['model:scarface-spear-gun','Scarface'],
  ['weapon:spear-gun','Feral · Bolter'],
];
for(const id of process.env.FPS_MODELS?.split(',')??[]){
  assert.match(id,/^[a-z0-9-]+$/);
  if(!cases.some(([key])=>key==='model:'+id)) cases.push(['model:'+id,id]);
}
const report={schema:1,baseline:base,head:git('rev-parse','HEAD').toString().trim(),scriptSha256:sha(await read(script)),fixture,
  scope:'Static, identical renderer inputs only. Includes neither gameplay, actions accepted by a host nor artistic certification.',
  startedAt:new Date().toISOString(),formats,families,cases,runs:{},sheets:[],errors:[],passed:false};
const manifestPath=dir+'/generated-assets.json';
const registryPath='app/game/data/fpsReferenceViewmodelsV1.json';
const newArt=new Map();
const expectedArt={0:['burner','rifle'],8:['ahab','rifle'],9:['wolf','rifle'],10:['net','netgun'],11:['scarface','rifle']};
const optionalArt={4:['combi','combistick'],5:['disc','smart-disc'],6:['sword','sword'],7:['netgun','netgun'],12:['bolter','rifle']};
const materialPath=(family,suffix)=>'/game/assets/fps/materials-v2/'+family+'-'+suffix+'.png';
async function prepareManifest(){
  let bytes;
  try {bytes=await read(manifestPath);}
  catch(error){if(!save&&error.code==='ENOENT')return;throw error;}
  report.manifestSha256=sha(bytes);
  for(const entry of JSON.parse(bytes).entries){
    assert.match(entry.src,/^\/game\/assets\/fps\/materials-v2\/[a-zA-Z0-9._/-]+$/);
    assert.ok(!newArt.has(entry.src));
    newArt.set(entry.src,entry);
  }
  const registry=await read(registryPath);
  report.registrySha256=sha(registry);
  const entries=JSON.parse(registry).entries;
  report.registeredIds=entries.map(e=>e.id).sort();
  for(const [index,[suffix,mode]] of Object.entries(optionalArt)){
    const active=families.some(family=>{
      const src=materialPath(family,suffix);
      return newArt.has(src)||entries.some(e=>e.src===src);
    });
    if(active)expectedArt[index]=[suffix,mode];
  }
  report.expectedArt=expectedArt;
  if(!save)return;
  const digests=new Set();
  for(const family of families)for(const [suffix,mode] of Object.values(expectedArt)){
    const src=materialPath(family,suffix);
    assert.ok(newArt.has(src),'Missing new art '+src);
    const matches=entries.filter(e=>e.src===src);
    assert.equal(matches.length,1,src);
    assert.equal(matches[0].family,family,src);
    assert.equal(matches[0].mode,mode,src);
    assert.equal(matches[0].sourceSha256,newArt.get(src).sha256,src);
    digests.add(newArt.get(src).sha256);
  }
  assert.equal(digests.size,families.length*Object.keys(expectedArt).length,'Duplicate art source');
}
const sheets=new Map();
function inspect(sample,expectedMode,expectedSource){
  const {width:w,height:h,foreground:f,resolved,paintReceipt,draws}=sample;
  assert.ok(resolved);
  if(sample.selected.startsWith('model:'))assert.equal(resolved.modelId,sample.selected.slice(6));
  else assert.equal(resolved.id,sample.selected.split(':')[1]);
  assert.deepEqual([w,h],formats[sample.format]);
  assert.ok(sample.assets.every(a=>a.ready));
  assert.equal(sample.sameFrameControl.differentPixels,0);
  assert.ok(sample.foregroundPixelDifference.pixels>0,'Expected visible foreground or distinct native item pixels');
  if(expectedMode)assert.equal(f?.mode,expectedMode);
  if(expectedSource)assert.equal(f?.src,expectedSource);
  if(f){
    assert.equal(f.framingStatus,'ready','Unresolved foreground');
    assert.equal(paintReceipt.foregroundDrawn,true);
    assert.equal(paintReceipt.foregroundSrc,f.src);
    assert.equal(paintReceipt.foregroundId,f.id);
    assert.ok(draws.length>0&&draws.every(draw=>draw.src===f.src),'Avoid rendering extra hands over the composite');
    assert.ok(draws.some(draw=>draw.crop.every((v,i)=>v===f.crop[i])));
    assert.deepEqual([...f.sourceVisualIds].sort(),[...resolved.visualIds].sort());
    assert.equal(f.hands.length,2);
    assert.deepEqual(f.hands.map(h=>h.side).sort(),['left','right']);
    if(f.sourceBore){
      const {boreRear:a,muzzle:b,aimPixels:t}=f;
      const along=(t.x-b.x)*(b.x-a.x)+(t.y-b.y)*(b.y-a.y);
      const across=(t.x-b.x)*(b.y-a.y)-(t.y-b.y)*(b.x-a.x);
      assert.ok(along>0&&Math.abs(across)<1e-5,'Projected rifle direction differs from aim');
    }
    const margin=8*Math.min(w/390,h/520)-1e-5;
    for(const {side,grip,cutBoundary:cut} of f.hands){
      assert.ok(grip.x>0&&grip.x<w&&grip.y>0&&grip.y<h,side+' grip outside');
      assert.ok(cut.length>=2&&(cut.every(p=>p.y>h+margin)||cut.every(p=>p.x< -margin)||cut.every(p=>p.x>w+margin)),side+' arm cut');
    }
    if(f.mode==='wrist-computer')assert.equal(sample.hud.bar?.ratio,.75);
  } else {
    assert.equal(paintReceipt.foregroundDrawn,false);
    assert.ok(draws.some(draw=>sample.itemLayouts.some(layout=>layout.src===draw.src||
      draw.src.startsWith('/assets/modular-weapons/'+layout.id+'/'))),'Expected native object draw');
  }
}
async function render(browser,phase){
  const baseline=phase==='before',sources={},loaded=new Map(),assets={},changed={};
  const run=report.runs[phase]={changed,assets,checks:[]};
  async function source(file){
    const pinned=gitFiles.get(file);
    const bytes=await read(file);
    // Installed npm modules are common to both runs, with the lockfile pinned.
    if(!file.startsWith('node_modules/')&&blob(bytes)!==pinned){
      if(baseline) {
        assert.ok(pinned,'Source missing from baseline '+file);
        const original=git('cat-file','blob',pinned);
        assert.equal(blob(original),pinned);
        return original;
      }
      changed[file]=sha(bytes);
    }
    return bytes;
  }
  for(const file of ['package-lock.json','package.json']){
    const bytes=await read(file);assert.equal(blob(bytes),gitFiles.get(file));sources[file]=sha(bytes);
  }
  const bundle=await build({absWorkingDir:root,entryPoints:[fixture],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',jsx:'automatic',
    define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent',plugins:[{name:'pin-inputs',setup(builder){
      builder.onLoad({filter:/\.(?:tsx?|jsx?|mjs|json)$/},async({path:p})=>{
        const file=path.relative(root,p),bytes=await source(file);
        sources[file]=sha(bytes);
        return {contents:bytes,resolveDir:path.dirname(p),loader:path.extname(p).slice(1).replace(/^mjs$/,'js')};
      });
    }}]});
  assert.equal(bundle.outputFiles.length,1);
  if(!baseline&&report.registrySha256)assert.equal(sources[registryPath],report.registrySha256);
  run.bundleSha256=sha(bundle.outputFiles[0].contents);
  run.sourceCount=Object.keys(sources).length;
  run.sourceDigest=sha(JSON.stringify(Object.entries(sources).sort()));
  const page=await browser.newPage({viewport:{width:1400,height:1000},deviceScaleFactor:1});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>report.errors.push(String(e)));
  // A virtual origin handles only this fixture and the public images it selects.
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),src=url.pathname;
    try{
      assert.equal(url.origin,'http://fps.test');
      if(src==='/')return await route.fulfill({contentType:'text/html;charset=utf-8',body:'<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><link rel="icon" href="data:,"><div id="root"></div><script type="module" src="/render.js"></script></html>'});
      if(src==='/render.js')return await route.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)});
      assert.match(src,/^\/(game|assets)\/[a-zA-Z0-9._/-]+\.(?:png|webp)$/);
      assert.ok(!src.split('/').includes('..'));
      if(!loaded.has(src))loaded.set(src,(async()=>{
        const file='public'+src,bytes=await source(file);
        const expected=baseline?null:newArt.get(src);
        const metadata=await sharp(bytes).metadata();
        if(expected){
          assert.deepEqual([sha(bytes),bytes.length,metadata.width,metadata.height],[expected.sha256,expected.bytes,expected.width,expected.height],src);
        } else assert.equal(blob(bytes),gitFiles.get(file),'Unregistered art '+src);
        assets[src]=sha(bytes);
        return bytes;
      })());
      await route.fulfill({contentType:src.endsWith('png')?'image/png':'image/webp',body:await loaded.get(src)});
    }catch(error){report.errors.push(String(error));await route.abort();}
  });
  await page.goto('http://fps.test/');
  await page.waitForFunction(()=>window.__fpsReferenceGallery?.snapshot());
  const choose=async(name,value)=>{const box=page.getByRole('combobox',{name,exact:true});if(await box.inputValue()!==value)await box.selectOption(value);};
  for(const family of families){
    await choose('Famille anatomique',family);
    for(const format of Object.keys(formats)){
      await choose('Format technique',format);
      for(const [index,[key,,mode,action='idle',state='default']] of cases.entries()){
        await choose('Équipement technique',key);
        await choose('État visuel natif',state);
        await choose('Pose illustrative',action);
        const requested={selected:key,requestedState:state,family,format,action};
        await page.waitForFunction(expect=>{
          const s=window.__fpsReferenceGallery.snapshot();
          return s&&(s.error||Object.entries(expect).every(([k,v])=>s[k]===v));
        },requested);
        const {sample,data}=await page.evaluate(()=>{
          const sample=window.__fpsReferenceGallery.snapshot();
          return {sample,data:document.querySelector('[data-fps-reference-canvas]').toDataURL('image/png')};
        });
        const bytes=Buffer.from(data.split(',')[1],'base64');
        try {
          assert.ok(!sample.error,sample.error);
          const [suffix,requiredMode]=(!baseline&&save&&expectedArt[index])||[];
          inspect(sample,requiredMode??mode,suffix?materialPath(family,suffix):null);
          if(key==='weapon:sword')assert.equal(sample.resolved.modelId,'golden-angel-sword');
          if(key==='weapon:spear-gun')assert.equal(sample.resolved.modelId,'feral-spear-gun-neca');
          const sources=[...new Set(sample.draws.map(d=>d.src))];
          for(const src of sources)assert.ok(assets[src],'Painted image was not served: '+src);
          const f=sample.foreground;
          run.checks.push({family,format,index,model:sample.resolved.modelId,visualIds:sample.resolved.visualIds,
            foreground:f?.id??null,sources,repeatDifference:sample.sameFrameControl.differentPixels,
            ...(f?{scale:f.transform.scale,grips:f.hands.map(h=>[h.grip.x,h.grip.y])}:{}),
            visiblePixels:sample.foregroundPixelDifference.pixels,bounds:sample.foregroundPixelDifference.bounds,sha256:sha(bytes)});
          if(format==='reference-4x3')sheets.set([phase,family,index].join('/'),bytes);
        }catch(error){report.errors.push({phase,...requested,error:String(error)});}
      }
    }
    console.log(phase,family,run.checks.length,'frames,',report.errors.length,'errors');
  }
  await page.close();
  assert.equal(run.checks.length,cases.length*families.length*Object.keys(formats).length);
  if(!baseline){
    for(const [file,digest] of Object.entries(sources))assert.equal(sha(await read(file)),digest,'Changed during capture '+file);
    for(const [src,digest] of Object.entries(assets))assert.equal(sha(await read('public'+src)),digest,'Changed during capture '+src);
    if(report.manifestSha256)assert.equal(sha(await read(manifestPath)),report.manifestSha256);
  }
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
report.browserVersion=browser.version();
try {
  await render(browser,'before');
  if(!beforeOnly){
    await prepareManifest();
    await render(browser,'after');
    const before=report.runs.before.checks,after=report.runs.after.checks;
    assert.equal(before.length,after.length);
    for(const [i,row] of after.entries()){
      const other=before[i];
      for(const field of ['index','family','format','model','visualIds'])assert.deepEqual(row[field],other[field]);
      // This is a byte comparison only. Decoding can produce small pixel
      // differences even on unchanged sources across distinct browser pages.
      row.pngBytesDiffer=row.sha256!==other.sha256;
    }
    report.paintedNewSources=[...new Set(after.flatMap(row=>row.sources.filter(src=>newArt.has(src))))].sort();
    report.paintedIds=[...new Set(after.map(row=>row.foreground).filter(Boolean))].sort();
    if(save){
      assert.equal(report.paintedNewSources.length,newArt.size,'Loaded but unpainted art');
      assert.deepEqual(report.paintedIds,report.registeredIds,'Missing registered view');
      for(const id of report.registeredIds)
        assert.deepEqual([...new Set(after.filter(row=>row.foreground===id).map(row=>row.format))].sort(),Object.keys(formats).sort(),id);
    }
    await writeSheets();
  }
  assert.equal(sha(await read(script)),report.scriptSha256);
  report.passed=report.errors.length===0;
} catch(error){report.errors.push(error.stack);}
finally{
  await browser.close();
  report.finishedAt=new Date().toISOString();
  await writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(!report.passed){console.error(report.errors.slice(0,8));process.exitCode=1;}
}
async function writeSheets(){
  const familyLabels={classic:'Classic',avp:'AvP',feral:'Feral'};
  const titles=['Les quatre poses','Autres équipements','Variantes de l’arsenal'];
  for(const family of families)for(let start=0;start<cases.length;start+=start===8?5:4){
    // Full-size source captures. Empty borders and labels are outside the picture.
    if(start===4&&family!=='classic'&&!Object.keys(optionalArt).some(key=>expectedArt[key]))continue;
    const rows=cases.slice(start,start+(start===8?5:4));
    const group=Math.floor(start/4);
    const width=1336,top=122,pitch=534,height=top+pitch*rows.length+8;
    const labels=[],images=[],sourceHashes=[];
    const title=(x,y,size,fill,weight,text)=>labels.push(
      '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+weight+'">'+text+'</text>');
    title(20,40,28,'#edf3ed',700,(titles[group]??'Autres variantes')+' · '+familyLabels[family]);
    title(20,70,17,'#9bafa8',400,'La Longue Chasse   /   Rendu FPS sur fond neutre   /   640 × 480');
    title(20,109,20,'#b8c2bf',600,'AVANT');
    title(676,109,20,'#ffe0ab',600,'APRÈS');
    for(const [offset,[,name]] of rows.entries()){
      const y=top+offset*pitch;
      for(const [column,phase] of ['before','after'].entries()){
        const index=start+offset,input=sheets.get([phase,family,index].join('/'));
        assert.ok(input);
        images.push({input,top:y,left:column?676:20});
        sourceHashes.push({phase,index,sha256:sha(input)});
      }
      title(20,y+512,19,'#ecddbe',600,name);
    }
    const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#0c1415"/><g font-family="DejaVu Sans">'+labels.join('')+'</g></svg>');
    const file=family+'-'+(group+1)+'.png';
    const bytes=await sharp(svg).composite(images).png().toBuffer();
    await writeFile(path.join(output,file),bytes);
    report.sheets.push({file,family,format:'reference-4x3',sourceHashes,sha256:sha(bytes)});
  }
}
